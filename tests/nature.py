"""Compare wide and macro material probes through the actual WASM and WebGPU kernels."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run

import numpy as np
import wgpu

w, h, samples = 192, 128, 4
device = wgpu.gpu.request_adapter_sync().request_device_sync()
print(device.adapter.info)
source = "\n".join(Path(f"dist/{k}.wgsl").read_text() for k in ("rays", "viewfinder"))
module = device.create_shader_module(code=source)
pipe = device.create_compute_pipeline(layout="auto", compute=dict(module=module, entry_point="main"))
usage = wgpu.BufferUsage.STORAGE | wgpu.BufferUsage.COPY_SRC | wgpu.BufferUsage.COPY_DST
with TemporaryDirectory() as tmp:
    run(["node", "tests/nature.mjs"], env=dict(os.environ, NATURE_OUTPUT=tmp), check=True)
    for name in ("turf", "bark", "granite", "canopy", "macroBark", "macroBlade", "macroStone"):
        packet = [Path(tmp, f"{name}{i}.bin").read_bytes() for i in range(5)]
        reference = np.frombuffer(packet[3], "f").reshape(h, w, 3) / samples
        packet[3] = bytes(w * h * 16)
        packet.append(bytes(w * h * 8))
        buffers = [device.create_buffer_with_data(data=block, usage=usage) for block in packet]
        group = device.create_bind_group(layout=pipe.get_bind_group_layout(0),
            entries=[dict(binding=i, resource=dict(buffer=b, size=b.size)) for i, b in enumerate(buffers)])
        encoder = device.create_command_encoder()
        p = encoder.begin_compute_pass()
        p.set_pipeline(pipe)
        p.set_bind_group(0, group)
        p.dispatch_workgroups(w // 8, h // 8)
        p.end()
        device.queue.submit([encoder.finish()])
        image = np.frombuffer(device.queue.read_buffer(buffers[3]), "f").reshape(h, w, 4)[:, :, :3] / samples
        error = np.abs(np.clip(image, 0, 1) - np.clip(reference, 0, 1)).mean()
        print(f"{name} · clipped linear MAE {error:.7f}")
        assert np.isfinite(image).all() and error < .01
        for b in buffers:
            b.destroy()
