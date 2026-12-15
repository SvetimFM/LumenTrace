"""A synthetic moving-view stress test. Repeatable noisy diffuse surface,
one-pixel bars, differently tagged silhouettes and a disocclusion."""
from pathlib import Path
import numpy as np
import wgpu

width,height=96,48
device=wgpu.gpu.request_adapter_sync().request_device_sync()
shader=device.create_shader_module(code=Path('dist/resolve.wgsl').read_text())
formats=['rgba16float','rg16float']
pipe=device.create_render_pipeline(layout='auto',vertex=dict(module=shader,entry_point='vertex'),
    fragment=dict(module=shader,entry_point='fragment',targets=[dict(format=f) for f in formats]))
usage=wgpu.TextureUsage
history=[[device.create_texture(size=(width,height,1),format=f,
    usage=usage.RENDER_ATTACHMENT|usage.TEXTURE_BINDING|usage.COPY_SRC) for f in formats] for _ in range(2)]
u=np.zeros(1280,'f')
u[1]=7
u[1020:1022]=width,height
u[1033:1040]=1,0,0,width,height,1/60,0
u[1040:1058]=[0,0,1,1,0,0,0,1,0]*2
u[1061]=120
u[1084]=2
film=np.ones((height,width,4),'f')
guides=np.zeros_like(film,dtype='e')
guides[:]=[2.,-131.,0.,0.] # district viewed through a macro lens
guides[:,48:]=[.4,1409.,0.,0.] # nearby blossom, head 1
arrays=[u,film,guides]
buffers=[device.create_buffer(size=a.nbytes,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_DST) for a in arrays]
rng=np.random.default_rng(8921)
target=np.zeros_like(film[:,:,:3])
target[:,:48]=[.36,.42,.48]
target[:,48:]=[.85,.2,.1]
target[:,51::2]=[.08,.08,.08]
def step(i):
    u[1039]=int(i>0)
    for a,b in zip(arrays,buffers):
        device.queue.write_buffer(b,0,a)
    old,new=history[1-i%2],history[i%2]
    bindings=[dict(buffer=b) for b in buffers]+[t.create_view() for t in old]
    bind=device.create_bind_group(layout=pipe.get_bind_group_layout(0),
        entries=[dict(binding=i,resource=b) for i,b in enumerate(bindings)])
    cmd=device.create_command_encoder()
    p=cmd.begin_render_pass(color_attachments=[dict(view=t.create_view(),load_op='clear',store_op='store',
        clear_value=(0,0,0,0),resolve_target=None) for t in new])
    p.set_pipeline(pipe);p.set_bind_group(0,bind);p.draw(3);p.end()
    device.queue.submit([cmd.finish()])
    rgb=device.queue.read_texture(dict(texture=new[0]),dict(bytes_per_row=8*width),(width,height,1))
    return np.frombuffer(rgb,'e').reshape(height,width,4).astype('f')
for i in range(12):
    film[:,:,:3]=target
    film[:,:48,:3]+=rng.normal(0,.021,(height,48,1))
    image=step(i)
    assert np.isfinite(image).all()
    if i==0:
        raw=np.std(film[:,:48,0])
        assert np.all(image[:,:,3]==1.)
noise=np.std(image[:,:48,0])
contrast=image[:,52::2,0].mean()-image[:,51:-1:2,0].mean()
assert noise<raw*.48
assert contrast>.74 and np.max(abs(image[:,48,:3]-target[:,48]))<.001
# Incorrectly reading district geometry at 130 as a flower velocity would
# throw away the previous frame. The linked z offset lives in slot 354.
u[130]=.2
image=step(12)
assert np.min(image[2:-2,50:-2,3])>2.
u[354]=.2
image=step(13)
assert np.max(image[2:-2,50:-2,3])==1.
# Reveal a surface behind the flower. The old color must be rejected.
guides[:,48:]=[5.,-131.,0.,0.]
film[:,48:,:3]=[.35,.55,.8]
image=step(14)
assert np.max(image[:,48:,3])==1.
assert np.max(abs(image[:,48:,:3]-film[:,48:,:3]))<.001
print(f'12-frame red-channel sigma {raw:.5f} to {noise:.5f}, bar contrast {contrast:.4f} / 0.77, linked motion and disocclusion passed.')
