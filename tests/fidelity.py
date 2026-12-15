"""Exercise the WebGPU Auto preview, using the actual 16-pass street shader.

Run from the repository root with numpy and wgpu installed.
The saved photo pipeline and manual sample limits should ignore convergence.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
import numpy as np
import wgpu

device = wgpu.gpu.request_adapter_sync().request_device_sync()
print(device.adapter.info)
source = "\n".join(Path(f"dist/{name}.wgsl").read_text() for name in ("rays", "viewfinder"))
module = device.create_shader_module(code=source)
pipe = device.create_compute_pipeline(layout="auto", compute=dict(module=module, entry_point="main"))
width, height = 128, 80
with TemporaryDirectory() as tmp:
    run(["node", "tests/gpu-fixture.mjs", tmp, "6", "0", "16", "alpine"], check=True)
    blobs = [Path(tmp, f"{i}.bin").read_bytes() if i != 3 else bytes(width * height * 16) for i in range(5)]
blobs.append(bytes(width * height * 8))
usage = wgpu.BufferUsage
buffers = [device.create_buffer_with_data(data=blob, usage=usage.STORAGE | usage.COPY_SRC | usage.COPY_DST) for blob in blobs]
group = device.create_bind_group(layout=pipe.get_bind_group_layout(0),
    entries=[dict(binding=i, resource=dict(buffer=b, size=b.size)) for i, b in enumerate(buffers)])
params = np.frombuffer(blobs[2], "f").copy()
params[1027] = 1.

def render(adaptive, n):
    params[1082] = float(adaptive)
    for i in range(n):
        params[1024:1026] = i, 1
        device.queue.write_buffer(buffers[2], 0, params)
        cmd = device.create_command_encoder()
        p = cmd.begin_compute_pass()
        p.set_pipeline(pipe)
        p.set_bind_group(0, group)
        p.dispatch_workgroups(width // 8, height // 8)
        p.end()
        device.queue.submit([cmd.finish()])
    raw = np.frombuffer(device.queue.read_buffer(buffers[3]), "f").reshape(height, width, 4)
    assert np.isfinite(raw).all()
    return raw.copy()

auto = render(True, 16)
count = auto[:, :, 3:4]
assert np.isin(count, [8, 12, 16]).all() and count.min() == 8 and count.max() == 16
# A new frame must never inherit the previous guide flags, even at the same size.
assert (render(True, 1)[:, :, 3] == 1).all()
uniform = render(False, 16)
assert (uniform[:, :, 3] == 1).all()
a = auto[:, :, :3] / count
b = uniform[:, :, :3] / 16
error = np.abs(np.clip(a, 0, 1) - np.clip(b, 0, 1)).mean()
print(f"16 passes · {count.mean():.2f} mean spp · {100*(1-count.mean()/16):.1f}% fewer primary samples · clipped linear MAE {error:.6f}")
assert 0 <= error < .01 and count.mean() < 15.8
for b in buffers:
    b.destroy()
