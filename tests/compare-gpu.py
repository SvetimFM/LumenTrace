"""Run from project root with numpy and wgpu-py installed."""
import wgpu, numpy as np, subprocess, tempfile
from pathlib import Path
d=wgpu.gpu.request_adapter_sync().request_device_sync()
print(d.adapter.info)
base=Path('dist/rays.wgsl').read_text()
display=d.create_shader_module(code=Path('dist/present.wgsl').read_text())
preview=d.create_render_pipeline(layout='auto',vertex=dict(module=display,entry_point='vertex'),fragment=dict(module=display,entry_point='fragment',targets=[dict(format='rgba8unorm')]))
def present(buffers):
  w,h=128,80
  surface=d.create_texture(size=(w,h,1),format="rgba8unorm",usage=wgpu.TextureUsage.RENDER_ATTACHMENT|wgpu.TextureUsage.COPY_SRC)
  group=d.create_bind_group(layout=preview.get_bind_group_layout(0),entries=[dict(binding=i,resource=dict(buffer=b,size=b.size)) for i,b in enumerate([buffers[3],buffers[2]])])
  d.queue.write_buffer(buffers[2],1027*4,np.array([1,0,0,0],dtype='f'))
  cmd=d.create_command_encoder()
  rp=cmd.begin_render_pass(color_attachments=[dict(view=surface.create_view(),resolve_target=None,load_op='clear',store_op='store',clear_value=(0,0,0,1))])
  rp.set_pipeline(preview);rp.set_bind_group(0,group);rp.draw(3);rp.end()
  d.queue.submit([cmd.finish()])
  image=np.frombuffer(d.queue.read_texture(dict(texture=surface),dict(bytes_per_row=w*4),(w,h,1)),dtype='uint8').reshape(h,w,4)
  assert (image[:,:,3]==255).all() and 5<image[:,:,:3].mean()<235
  surface.destroy()
  return image[:,:,:3].mean()
def create(name):
 m=d.create_shader_module(code=Path('dist/'+name+'.wgsl').read_text())
 formats=['rgba16float','rg16float'] if name=='resolve' else ['rgba8unorm']
 return d.create_render_pipeline(layout='auto',vertex=dict(module=m,entry_point='vertex'),fragment=dict(module=m,entry_point='fragment',targets=[dict(format=k) for k in formats]))
resolve=create('resolve')
motion=create('motion')
w,h=128,80
def texture(fmt):
 return d.create_texture(size=(w,h,1),format=fmt,usage=wgpu.TextureUsage.RENDER_ATTACHMENT|wgpu.TextureUsage.TEXTURE_BINDING|wgpu.TextureUsage.COPY_SRC)
def pixels(t,n=4,kind='e'):
 k=np.dtype(kind)
 return np.frombuffer(d.queue.read_texture(dict(texture=t),dict(bytes_per_row=w*n*k.itemsize),(w,h,1)),dtype=k).reshape(h,w,n).astype('f')
def make_group(pipe,args):
 return d.create_bind_group(layout=pipe.get_bind_group_layout(0),entries=[dict(binding=i,resource=a.create_view() if hasattr(a,'create_view') else dict(buffer=a,size=a.size)) for i,a in enumerate(args)])
def draw(cmd,pipe,args,outputs):
 p=cmd.begin_render_pass(color_attachments=[dict(view=t.create_view(),resolve_target=None,load_op='clear',store_op='store',clear_value=(0,0,0,0)) for t in outputs])
 p.set_pipeline(pipe);p.set_bind_group(0,make_group(pipe,args));p.draw(3);p.end()

def pool_kernels(module,buffers):
  counters=d.create_buffer(size=384*384*12,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_DST)
  def kernel(name,slots):
    p=d.create_compute_pipeline(layout="auto",compute=dict(module=module,entry_point=name))
    entries=[dict(binding=i,resource=dict(buffer=counters if i==7 else buffers[6 if i==8 else i])) for i in slots]
    return p,d.create_bind_group(layout=p.get_bind_group_layout(0),entries=entries)
  passes=[kernel('photons',[0,1,2,6,7]),kernel('filterLight',[7,8])]
  def apply(cmd):
    cmd.clear_buffer(counters)
    for p,g in passes:
      compute=cmd.begin_compute_pass()
      compute.set_pipeline(p);compute.set_bind_group(0,g);compute.dispatch_workgroups(48,48);compute.end()
  return apply

def live(src,pipe,bind,buffers):
  pool=pool_kernels(module,buffers) if mode==4 else None
  hist=[[texture('rgba16float'),texture('rg16float')] for _ in range(2)]
  screen=texture('rgba8unorm')
  for i in range(2):
    d.queue.write_buffer(buffers[2],0,(src/f'live{i}.bin').read_bytes())
    cmd=d.create_command_encoder()
    if pool:pool(cmd)
    p=cmd.begin_compute_pass()
    p.set_pipeline(pipe);p.set_bind_group(0,bind);p.dispatch_workgroups(16,10);p.end()
    draw(cmd,resolve,[buffers[2],buffers[3],buffers[5],*hist[1-i]],hist[i])
    draw(cmd,motion,[buffers[2],*hist[i]],[screen])
    d.queue.submit([cmd.finish()])
    if pool:
      flux=np.frombuffer(d.queue.read_buffer(buffers[6]),dtype="f").reshape(384,384,3)
      ref=np.fromfile(src/"5.bin",dtype="f").reshape(flux.shape)
      assert np.isfinite(flux).all() and flux.max()>1 and flux.mean()>.1
      ratio=flux.mean()/ref.mean()
      corr=np.corrcoef(flux.ravel(),ref.ravel())[0,1]
      print("Live pool flux / reference",ratio,"correlation",corr,flush=True)
      assert .9<ratio<1.1 and corr>.7
      if i==0:before=flux.copy()
      else:assert np.array_equal(before,flux)
    c,z=pixels(hist[i][0]),pixels(hist[i][1],2)
    assert np.isfinite(c).all() and np.isfinite(z).all()
    assert (z[:,:,0]>0).mean()>.25 and (z[:,:,1]>0).any()
    if i==0:assert (c[:,:,3]==1).all()
    else:
      age=c[:,:,3].mean()
      image=pixels(screen,4,'uint8')
      print('Live history',age,'brightness',image[:,:,:3].mean(),flush=True)
      assert age>1.01 and (image[:,:,3]==255).all() and image[:,:,:3].max()>15
  for t in [screen,*hist[0],*hist[1]]:t.destroy()
for name,scenes in [('subject',[(7,5),(8,0),(8,5),(9,0),(10,0),(10,5)]),('viewfinder',[(6,i) for i in range(6)]),('studio',[(i,0) for i in range(6)]+[(0,1)])]:
  module=d.create_shader_module(code=base+Path('dist/'+name+'.wgsl').read_text())
  pipe=d.create_compute_pipeline(layout='auto',compute={'module':module,'entry_point':'main'})
  for mode,lens,edit in [(i,j,'') for i,j in scenes]+([(6,0,'edit'),(6,5,'edit'),(6,0,'alpine'),(6,0,'canyon'),(6,0,'quay'),(6,0,'fuji'),(6,0,'drop'),(6,0,'orbit')] if name=='viewfinder' else []):
    with tempfile.TemporaryDirectory() as tmp:
      subprocess.run(['node','tests/gpu-fixture.mjs',tmp,str(mode),str(lens),'4',edit],check=True)
      src=Path(tmp)
      blobs=[None if mode<6 and i==4 else (src/(str(i)+'.bin')).read_bytes() if i!=3 else bytes(128*80*16) for i in range(5 if mode>=6 else 6)]
      blobs.insert(5,bytes(128*80*8))
      buffers=[None if data is None else d.create_buffer_with_data(data=data,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_SRC|wgpu.BufferUsage.COPY_DST) for data in blobs]
      group=d.create_bind_group(layout=pipe.get_bind_group_layout(0),entries=[dict(binding=i,resource=dict(buffer=b,size=b.size))for i,b in enumerate(buffers) if b is not None])
      means=[]
      for start in [0,2]:
        d.queue.write_buffer(buffers[2],1024*4,np.array([start,2],dtype='f'))
        cmd=d.create_command_encoder();p=cmd.begin_compute_pass();p.set_pipeline(pipe);p.set_bind_group(0,group);p.dispatch_workgroups(16,10);p.end()
        d.queue.submit([cmd.finish()])
        if mode>=6:means.append(present(buffers))
      if mode>=6:assert abs(means[0]-means[1])<8,means
      f=np.frombuffer(d.queue.read_buffer(buffers[3]),dtype='f').reshape(80,128,4)[:,:,:3]/4
      ref=np.fromfile(src/'reference.bin',dtype='f').reshape(f.shape)/4
      err=np.abs(np.clip(f,0,1)-np.clip(ref,0,1)).mean()
      print(mode,lens,edit,'mean',np.mean(f),'CPU',ref.mean(),'clipped MAE',err,flush=True)
      assert np.isfinite(f).all() and f.max()>.01 and err<.12
      live(src,pipe,group,buffers)
      for b in buffers:
        if b is not None:b.destroy()
