"""Exercise the shipped WebGPU histogram against the presentation fragment."""
from pathlib import Path
import numpy as np, wgpu
device = wgpu.gpu.request_adapter_sync().request_device_sync()
source = Path('dist/present.wgsl').read_text()
module = device.create_shader_module(code=source)
display = device.create_render_pipeline(layout='auto',
    vertex={'module':module,'entry_point':'vertex'},
    fragment={'module':module,'entry_point':'fragment','targets':[{'format':'rgba8unorm'}]})
meter = device.create_compute_pipeline(layout='auto', compute={'module':module,'entry_point':'meter'})
w,h = 512,384
# The 256 x 192 sampling grid hits the odd pixels of this exact-sized frame.
image = np.random.default_rng(1729).uniform(0,3,(h,w,4)).astype('f')
params = np.zeros(1280,'f')
params[4] = -.14
params[1020:1022] = [w,h]
params[1025:1029] = [3,0,1.1,-.05]
buffers = [device.create_buffer_with_data(
    data=data,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_SRC|wgpu.BufferUsage.COPY_DST)
    for data in (image,params,bytes(512))]
target=device.create_texture(size=(w,h,1),format='rgba8unorm',
    usage=wgpu.TextureUsage.RENDER_ATTACHMENT|wgpu.TextureUsage.COPY_SRC)
def bind(p,n):
    return device.create_bind_group(layout=p.get_bind_group_layout(0),
        entries=[dict(binding=j, resource={'buffer':b,'size':b.size})
            for j,b in enumerate(buffers[:n])])
cmd=device.create_command_encoder()
draw=cmd.begin_render_pass(color_attachments=[dict(view=target.create_view(),
    resolve_target=None,load_op='clear',store_op='store',clear_value=(0,0,0,0))])
draw.set_pipeline(display)
draw.set_bind_group(0,bind(display,2))
draw.draw(3)
draw.end()
cmd.clear_buffer(buffers[2])
run=cmd.begin_compute_pass()
run.set_pipeline(meter)
run.set_bind_group(0,bind(meter,3))
run.dispatch_workgroups(32,24)
run.end()
device.queue.submit([cmd.finish()])
rgba=np.frombuffer(device.queue.read_texture({'texture':target},{'bytes_per_row':4*w},(w,h,1)),
                   np.uint8).reshape(h,w,4)
reference=np.bincount(np.floor((rgba[1::2,1::2,:3]@[.21,.72,.07])/2).ravel().astype(int),minlength=128)
measured=np.frombuffer(device.queue.read_buffer(buffers[2]),np.uint32)
assert measured.sum()==256*192
# Rounding near half-code boundaries may move a sample to an adjacent bin.
error=abs(np.cumsum(measured,dtype=float)-reference.cumsum()).sum()/measured.sum()
assert error < .01,error
print(f'{measured.sum()} GPU luminance samples, {error:.5f} bin mean distribution error, 512-byte readback.')
