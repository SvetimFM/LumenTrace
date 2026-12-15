"""Render the shipping WebGPU display and temporal presentation shaders.
Run with wgpu-py, numpy and a Vulkan or Metal adapter, including Mesa.
"""
from pathlib import Path
import numpy as np
import wgpu

device=wgpu.gpu.request_adapter_sync().request_device_sync()
w,h=192,128
Y,X=np.mgrid[:h,:w]
tone=lambda q:np.clip(q*(2.51*q+.03)/(q*(2.43*q+.59)+.14),0,1)**.455
gain=.7793*(1-1.06*(((X+.5)/w-.5)**2+((Y+.5)/h-.5)**2))
params=np.zeros(1280,dtype=np.float32)
params[4]=1
params[33:36]=[28,4,2]
params[1020:1030]=[w,h,0,h,0,1,1,1,0,0]
params[1036:1038]=[w,h]
params[1061]=2e5
U=wgpu.TextureUsage
B=wgpu.BufferUsage
settings=device.create_buffer(size=params.nbytes,usage=B.STORAGE|B.COPY_DST)
buffer=device.create_buffer(size=w*h*16,usage=B.STORAGE|B.COPY_DST)
target=device.create_texture(size=(w,h,1),format='rgba8unorm',usage=U.RENDER_ATTACHMENT|U.COPY_SRC)
def texture(fmt):
 return device.create_texture(size=(w,h,1),format=fmt,usage=U.TEXTURE_BINDING|U.COPY_DST)
film,geom=texture('rgba16float'),texture('rg16float')
def upload(t,data):
 device.queue.write_texture(dict(texture=t),data,dict(bytes_per_row=data.strides[0]),(w,h,1))
upload(geom,np.full((h,w,2),2,'e'))
def setup(name):
 module=device.create_shader_module(code=Path('dist/'+name+'.wgsl').read_text())
 pipeline=device.create_render_pipeline(layout='auto',vertex=dict(module=module,entry_point='vertex'),
    fragment=dict(module=module,entry_point='fragment',targets=[dict(format='rgba8unorm')]))
 bindings=[buffer,settings] if name=='present' else [settings,film,geom]
 group=device.create_bind_group(layout=pipeline.get_bind_group_layout(0),entries=[
   dict(binding=j,resource=b.create_view() if hasattr(b,'create_view') else dict(buffer=b,size=b.size))
   for j,b in enumerate(bindings)])
 def draw(data,strength,samples=1):
   color=np.repeat(data[:,:,None],4,axis=2).astype('f')
   color[:,:,3]=1
   if name=='present':
     color[:,:,:3]*=samples
     device.queue.write_buffer(buffer,0,color)
   else:upload(film,color.astype('e'))
   params[1083]=strength
   params[1024]=samples-1
   device.queue.write_buffer(settings,0,params)
   cmd=device.create_command_encoder()
   p=cmd.begin_render_pass(color_attachments=[dict(view=target.create_view(),load_op='clear',store_op='store',clear_value=(0,0,0,0))])
   p.set_pipeline(pipeline);p.set_bind_group(0,group);p.draw(3);p.end()
   device.queue.submit([cmd.finish()])
   return np.frombuffer(device.queue.read_texture(dict(texture=target),dict(bytes_per_row=w*4),(w,h,1)),np.uint8).reshape(h,w,4)[:,:,0]/255
 return draw

def compare(draw):
 # No additional contrast loss on one-pixel alternating patterns, an
 # isolated one-pixel diagonal, low-amplitude microtexture or straight edges.
 tests=[(X+Y)%2,X%2,X>89,X+Y==123,(X>29)&(Y>93),.25+.005*np.sin(X*.97+Y*1.58)]
 for grid in tests:
   view=grid*.77+.025
   a,b=draw(view,0),draw(view,1.35)
   assert np.array_equal(a[2:-2,2:-2],b[2:-2,2:-2])
 # 32 independent edge phases occupy adjacent scanlines of a slanted step.
 # Compare display output to area integration of input radiance.
 for low,high in [(.025,.54),(.002,1.8),(.22,1.2)]:
   error=np.zeros(3)
   for m in [7,17,27,31]:
     slope=m/32
     dist=(Y-h/2)*slope-(X-w/2)+.219
     source=np.where(dist>=0,high,low)
     z=np.clip(dist+(1+slope)*.5,0,1+slope)
     area=(z*z-np.maximum(z-slope,0)**2-np.maximum(z-1,0)**2)/(2*slope)
     reference=tone(gain*(low+area*(high-low)))
     for j,strength in enumerate([0,1,1.35]):
       out=draw(source,strength)
       error[j]+=np.mean((out-reference)[2:-2,2:-2]**2)
   print(f'Display RMS for radiance {low}-{high}',np.sqrt(error/4),flush=True)
   assert error[1]<error[0] and error[2]<error[0]
for name in ['present','motion']:
 print(name,flush=True)
 display=setup(name)
 compare(display)
 if name=='present':
   source=np.where(X+Y<160,.02,.92)
   assert np.array_equal(display(source,1.35,8),display(source,0,8))
