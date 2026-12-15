"""Compare split 12-band GPU exposures to a single four-sample WASM batch."""
from pathlib import Path
import os
import subprocess
import tempfile
import numpy as np
import wgpu

gpu = wgpu.gpu.request_adapter_sync().request_device_sync()
print(gpu.adapter.info)
usage = wgpu.BufferUsage.STORAGE | wgpu.BufferUsage.COPY_SRC | wgpu.BufferUsage.COPY_DST
w, h = 128, 80
for name, cases in [('studio', [(0, 0, ''), (0, 1, ''), (4, 0, '')]),
                    ('subject', [(7, 5, ''), (7, 0, 'wing'), (9, 0, '')]),
                    ('viewfinder', [(6, 0, 'edit'), (6, 5, 'edit')])]:
    source = '\n'.join(Path(f'dist/{k}.wgsl').read_text() for k in ('rays', name))
    module = gpu.create_shader_module(code=source)
    pipe = gpu.create_compute_pipeline(layout='auto', compute=dict(module=module, entry_point='main'))
    for scene, lens, variant in cases:
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['node', 'tests/gpu-fixture.mjs', tmp, str(scene), str(lens), '4', variant],
                           env=dict(os.environ, SPECTRAL_CAPTURE='1'), check=True)
            blocks = [Path(tmp, f'{i}.bin').read_bytes() if i != 3 else bytes(w*h*16)
                      for i in range(6 if name == 'studio' else 5)]
            assert np.frombuffer(blocks[2], 'f')[1099] == 1
            blocks.insert(5, bytes(w*h*8))
            buffers = [gpu.create_buffer_with_data(data=b, usage=usage) for b in blocks]
            group = gpu.create_bind_group(layout=pipe.get_bind_group_layout(0),
                entries=[dict(binding=i, resource=dict(buffer=b)) for i, b in enumerate(buffers)])
            for first, count in [(0, 1), (1, 3)]:
                gpu.queue.write_buffer(buffers[2], 1024*4, np.array([first, count], 'f'))
                cmd = gpu.create_command_encoder()
                computation = cmd.begin_compute_pass()
                computation.set_pipeline(pipe)
                computation.set_bind_group(0, group)
                computation.dispatch_workgroups(w//8, h//8)
                computation.end()
                gpu.queue.submit([cmd.finish()])
            image = np.frombuffer(gpu.queue.read_buffer(buffers[3]), 'f').reshape(h, w, 4)[:, :, :3]/4
            reference = np.fromfile(Path(tmp, 'reference.bin'), 'f').reshape(h, w, 3)/4
            error = np.abs(np.clip(image, 0, 1)-np.clip(reference, 0, 1)).mean()
            print(name, scene, lens, 'clipped linear MAE', error, flush=True)
            for pixels in (image, reference):
                assert np.isfinite(pixels).all() and pixels.min() >= 0 and pixels.max() > .01
            assert error < (.001 if variant == "wing" else .03)
            for b in buffers:
                b.destroy()
