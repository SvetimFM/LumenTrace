"""Exercise live street rays and both motion passes on wgpu-py.
Set WIDTH=768 COMPARE=dist/motion to regenerate the comparison frames.
"""
import wgpu
from pathlib import Path
d=wgpu.gpu.request_adapter_sync().request_device_sync()
def create(name):
 m=d.create_shader_module(code=Path('dist/'+name+'.wgsl').read_text())
 formats=['rgba16float','rg16float'] if name=='resolve' else ['rgba8unorm']
 return d.create_render_pipeline(layout='auto',vertex=dict(module=m,entry_point='vertex'),fragment=dict(module=m,entry_point='fragment',targets=[dict(format=k) for k in formats]))
resolve=create('resolve')
motion=create('motion')
import tempfile,subprocess,numpy as np,os
scene=d.create_shader_module(code=Path('dist/rays.wgsl').read_text()+Path('dist/viewfinder.wgsl').read_text())
tracer=d.create_compute_pipeline(layout='auto',compute=dict(module=scene,entry_point='main'))
w=int(os.getenv('WIDTH',256));h=w*9//16
def texture(fmt):
 return d.create_texture(size=(w,h,1),format=fmt,usage=wgpu.TextureUsage.RENDER_ATTACHMENT|wgpu.TextureUsage.TEXTURE_BINDING|wgpu.TextureUsage.COPY_SRC)
def pixels(t,n=4,kind='e'):
 k=np.dtype(kind)
 return np.frombuffer(d.queue.read_texture(dict(texture=t),dict(bytes_per_row=w*n*k.itemsize),(w,h,1)),dtype=k).reshape(h,w,n).astype('f')
def group(pipe,args):
 return d.create_bind_group(layout=pipe.get_bind_group_layout(0),entries=[dict(binding=i,resource=a.create_view() if hasattr(a,'create_view') else dict(buffer=a,size=a.size)) for i,a in enumerate(args)])
def draw(cmd,pipe,args,outputs):
 p=cmd.begin_render_pass(color_attachments=[dict(view=t.create_view(),resolve_target=None,load_op='clear',store_op='store',clear_value=(0,0,0,0)) for t in outputs])
 p.set_pipeline(pipe);p.set_bind_group(0,group(pipe,args));p.draw(3);p.end()
def show(image,i):
 if os.getenv('OUT'):
  subprocess.run(['convert','-size',f'{w}x{h}','-depth','8','rgba:-',os.getenv('OUT')+str(i)+'.png'],input=image.astype('uint8').tobytes(),check=True)
def err(a):
 return abs(np.sqrt(a.clip(0,1))-np.sqrt(truth.clip(0,1))).mean()
with tempfile.TemporaryDirectory() as tmp:
 subprocess.run(['node','tests/temporal.mjs',tmp,str(w),str(h)],check=True)
 get=lambda name:(Path(tmp)/name).read_bytes()
 truth=np.frombuffer(get('truth'),'f').reshape(h,w,3)/16
 hist=[[texture('rgba16float'),texture('rg16float')] for _ in range(2)]
 screen=texture('rgba8unorm')
 bufs=[d.create_buffer_with_data(data=b,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_DST|wgpu.BufferUsage.COPY_SRC) for b in [get('static'),bytes(max(len(get('moving'+str(i))) for i in range(21))),get('params0'),bytes(w*h*16),get('atlas'),bytes(w*h*8)]]
 g=group(tracer,bufs)
 for i in range(21):
  params=get('params'+str(i))
  dims=np.frombuffer(params,'f')[1020:1022].astype(int)
  d.queue.write_buffer(bufs[1],0,get('moving'+str(i)))
  d.queue.write_buffer(bufs[2],0,params)
  cmd=d.create_command_encoder()
  p=cmd.begin_compute_pass();p.set_pipeline(tracer);p.set_bind_group(0,g);p.dispatch_workgroups(int(dims[0]+7)//8,int(dims[1]+7)//8);p.end()
  if i:
   prev=hist[1-i%2];out=hist[i%2]
   draw(cmd,resolve,[bufs[2],bufs[3],bufs[5],*prev],out)
   draw(cmd,motion,[bufs[2],*out],[screen])
  d.queue.submit([cmd.finish()])
  if not i:
   raw=np.frombuffer(d.queue.read_buffer(bufs[3]),'f').reshape(h,w,4)[:,:,:3]
   baseline=err(raw)
   continue
  if i in (1,11,19,20):
   c=pixels(out[0]);z=pixels(out[1],2)
   assert np.isfinite(c).all() and np.isfinite(z).all() and z[:,:,0].min()>0
   image=pixels(screen,4,'uint8')
   assert (image[:,:,3]==255).all() and 5<image[:,:,:3].mean()<240
   show(image,i)
   if i==19 and os.getenv('COMPARE'):
    export=Path(os.environ['COMPARE'])
    export.mkdir(parents=True,exist_ok=True)
    def save(frame,name):
     subprocess.run(['convert','-size',f'{w}x{h}','-depth','8','rgba:-','-alpha','off','-define','webp:lossless=true',str(export/(name+'.webp'))],input=frame.astype('uint8').tobytes(),check=True)
    save(image,'temporal')
   age=c[:,:,3]
   print('Frame',i,'confidence',age.mean(),'fresh %',100*(age==1).mean(),flush=True)
   if i==1:assert (age==1).all()
   if i==11:
    observed=err(c[:,:,:3])
    print('Static sqrt-clipped HDR MAE to 16 spp reference, single',baseline,'temporal',observed,flush=True)
    assert observed<baseline and age.mean()>2
   if i==19:
    assert (age==1).any() and age.mean()>1.4
    truth=np.frombuffer(get('walktruth'),'f').reshape(h,w,3)/16
    params=np.frombuffer(params,'f').copy()
    params[1033]=0
    d.queue.write_buffer(bufs[2],0,params)
    cmd=d.create_command_encoder()
    p=cmd.begin_compute_pass();p.set_pipeline(tracer);p.set_bind_group(0,g);p.dispatch_workgroups((w+7)//8,(h+7)//8);p.end()
    d.queue.submit([cmd.finish()])
    raw=np.frombuffer(d.queue.read_buffer(bufs[3]),'f').reshape(h,w,4)[:,:,:3]
    print('Walking sqrt-clipped HDR MAE to 16 spp reference, single',err(raw),'temporal',err(c[:,:,:3]),flush=True)
    assert err(c[:,:,:3])<err(raw)
    if os.getenv('COMPARE'):
     presenter=create('present')
     for name,picture in [('single',raw),('reference',truth)]:
      data=np.ones((h,w,4),'f');data[:,:,:3]=picture
      d.queue.write_buffer(bufs[3],0,data)
      cmd=d.create_command_encoder()
      draw(cmd,presenter,[bufs[3],bufs[2]],[screen]);d.queue.submit([cmd.finish()])
      save(pixels(screen,4,'uint8'),name)
    guides=np.frombuffer(d.queue.read_buffer(bufs[5]),'e').reshape(h,w,4)
    assert (np.abs(guides[:,:,2:])>.4).sum()>20
   if i==20:assert age.mean()>1.3
 # Force history tags to mismatch current geometry and require a complete reset.
 cmd=d.create_command_encoder()
 for t in out:
  clear=cmd.begin_render_pass(color_attachments=[dict(view=t.create_view(),resolve_target=None,load_op='clear',store_op='store',clear_value=(7,1900,1,10))]);clear.end()
 draw(cmd,resolve,[bufs[2],bufs[3],bufs[5],*out],prev)
 d.queue.submit([cmd.finish()])
 assert (pixels(prev[0])[:,:,3]==1).all()
 print('Disocclusion rejection, moving scene, adaptive resize and presentation passed')

