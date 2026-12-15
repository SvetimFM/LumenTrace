"""Replay the actual WASM shadow probes with the linked WebGPU tracer."""
import os
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import numpy as np
import wgpu

device = wgpu.gpu.request_adapter_sync().request_device_sync()
print(device.adapter.info)
code = "\n".join(Path(f"dist/{key}.wgsl").read_text() for key in ("rays", "habitat"))
module = device.create_shader_module(code=code)
pipeline = device.create_compute_pipeline(layout="auto", compute=dict(module=module, entry_point="main"))
usage = wgpu.BufferUsage.STORAGE | wgpu.BufferUsage.COPY_SRC | wgpu.BufferUsage.COPY_DST


def expose(folder, name):
    packet = [Path(folder, f"{name}{i}.bin").read_bytes() if i != 5 else None for i in range(8)]
    params = np.frombuffer(packet[2], "f")
    w, h, _, _, _, n = params[1020:1026].astype(int)
    expected = np.frombuffer(packet[3], "f").reshape(h, w, 3) / n
    packet[3] = bytes(w * h * 16)
    packet[5] = bytes(w * h * 8)
    buffers = [device.create_buffer_with_data(data=block, usage=usage) for block in packet]
    group = device.create_bind_group(layout=pipeline.get_bind_group_layout(0),
        entries=[dict(binding=i, resource=dict(buffer=b, size=b.size)) for i, b in enumerate(buffers)])
    encoder = device.create_command_encoder()
    p = encoder.begin_compute_pass()
    p.set_pipeline(pipeline)
    p.set_bind_group(0, group)
    p.dispatch_workgroups((w + 7) // 8, (h + 7) // 8)
    p.end()
    device.queue.submit([encoder.finish()])
    image = np.frombuffer(device.queue.read_buffer(buffers[3]), "f").reshape(h, w, 4)[:, :, :3] / n
    error = np.abs(image - expected).mean()
    print(f"{name}: linear RGB MAE {error:.7f}")
    for b in buffers:
        b.destroy()
    assert np.isfinite(image).all() and error < .001
    return image


with TemporaryDirectory() as folder:
    run(["node", "tests/ground-shadow.mjs"], env=dict(os.environ, SHADOW_OUTPUT=folder), check=True)
    for light in ("sun", "lamp", "near"):
        bare = expose(folder, light + "-bare")
        shadow = expose(folder, light + "-local")
        if light == "near":
            assert np.array_equal(bare, shadow)
        else:
            assert shadow[:, 24:48, 1].mean() < .9 * bare[:, 24:48, 1].mean()
            district = expose(folder, light + "-district")
            assert np.abs(shadow - district).mean() < .001

    # Full Seattle geometry exercises the local vertex buffer for normal
    # mapping as well as the district visibility queries. Deformable plant
    # geometry must never index the unrelated traffic buffer for UV slopes.
    run(["node", "tests/light-field.mjs"], env=dict(os.environ, SHADOW_OUTPUT=folder), check=True)
    street = expose(folder, "street")
    garden = expose(folder, "garden")
    assert np.array_equal(street, garden), "The camera frame changed the WebGPU exposure"

    # Test the full hierarchy with eight independently addressed flower beds.
    run(["node", "tests/instances.mjs"], env=dict(os.environ, SHADOW_OUTPUT=folder), check=True)
    expose(folder, "eight")
