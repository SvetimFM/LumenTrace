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
for name,scenes in [('subject',[(7,5),(8,0),(8,5),(9,0),(10,0),(10,5)]),('viewfinder',[(6,i) for i in range(6)]),('studio',[(i,0) for i in range(6)]+[(0,1)])]:
  module=d.create_shader_module(code=base+Path('dist/'+name+'.wgsl').read_text())
  pipe=d.create_compute_pipeline(layout='auto',compute={'module':module,'entry_point':'main'})
  for mode,lens,edit in [(i,j,'') for i,j in scenes]+([(6,0,'edit'),(6,5,'edit')] if name=='viewfinder' else []):
    with tempfile.TemporaryDirectory() as tmp:
      subprocess.run(['node','tests/gpu-fixture.mjs',tmp,str(mode),str(lens),'4',edit],check=True)
      src=Path(tmp)
      buffers=[d.create_buffer_with_data(data=bytes(128*80*8) if i==5 and mode==6 else (src/(str(i)+'.bin')).read_bytes() if i!=3 else bytes(128*80*16),usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_SRC|wgpu.BufferUsage.COPY_DST) for i in range(5 if mode>=7 else 6)]
      group=d.create_bind_group(layout=pipe.get_bind_group_layout(0),entries=[dict(binding=i,resource=dict(buffer=b,size=b.size))for i,b in enumerate(buffers)])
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
      for b in buffers:b.destroy()
