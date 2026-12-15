"""Run the shipping WebGL fragment shaders in an EGL OpenGL ES 3 context.
Requires PyOpenGL and numpy. Each image is split across two accumulation passes.
"""
import os
os.environ.setdefault('PYOPENGL_PLATFORM','egl')
os.environ.setdefault('EGL_PLATFORM','surfaceless')
import OpenGL.EGL as e
import OpenGL.GL as gl
from OpenGL.GL.shaders import compileProgram,compileShader
from ctypes import byref,c_int
from pathlib import Path
import subprocess,tempfile,numpy as np
D=e.eglGetDisplay(e.EGL_DEFAULT_DISPLAY)
v1=c_int();v2=c_int();e.eglInitialize(D,byref(v1),byref(v2))
C=(e.EGLConfig*1)()
num=c_int()
e.eglChooseConfig(D,(e.EGLint*5)(e.EGL_SURFACE_TYPE,e.EGL_PBUFFER_BIT,e.EGL_RENDERABLE_TYPE,64,e.EGL_NONE),C,1,byref(num))
e.eglBindAPI(e.EGL_OPENGL_ES_API)
ctx=e.eglCreateContext(D,C[0],e.EGL_NO_CONTEXT,(e.EGLint*3)(e.EGL_CONTEXT_CLIENT_VERSION,3,e.EGL_NONE))
surface=e.eglCreatePbufferSurface(D,C[0],(e.EGLint*5)(e.EGL_WIDTH,128,e.EGL_HEIGHT,80,e.EGL_NONE))
e.eglMakeCurrent(D,surface,surface,ctx)
print(gl.glGetString(gl.GL_VERSION))
js=Path('dist/city-gl.js').read_text().split(chr(96))
vs=js[1]
def pipeline(frag):
    return compileProgram(compileShader(vs,gl.GL_VERTEX_SHADER),compileShader(frag,gl.GL_FRAGMENT_SHADER),validate=False)
matter=pipeline(Path('dist/matter.frag').read_text())
screen=pipeline(js[3])
resolve=pipeline(Path("dist/resolve.frag").read_text())
motion=pipeline(Path("dist/motion.frag").read_text())
prog=pipeline(Path('dist/street.frag').read_text())
gl.glUseProgram(prog)
ubo=gl.glGenBuffers(1);gl.glBindBuffer(gl.GL_UNIFORM_BUFFER,ubo)
gl.glUniformBlockBinding(prog,gl.glGetUniformBlockIndex(prog,'Settings'),0)
gl.glBindBufferBase(gl.GL_UNIFORM_BUFFER,0,ubo)
def bind(unit,t):
    gl.glActiveTexture(gl.GL_TEXTURE0+unit);gl.glBindTexture(gl.GL_TEXTURE_2D,t)
def texture(unit,size,data=None,integer=False):
    t=gl.glGenTextures(1)
    bind(unit,t)
    for f in [gl.GL_TEXTURE_MIN_FILTER,gl.GL_TEXTURE_MAG_FILTER]:
        gl.glTexParameteri(gl.GL_TEXTURE_2D,f,gl.GL_NEAREST)
    gl.glTexImage2D(gl.GL_TEXTURE_2D,0,gl.GL_R32UI if integer else gl.GL_RGBA32F,*size,0,gl.GL_RED_INTEGER if integer else gl.GL_RGBA,gl.GL_UNSIGNED_INT if integer else gl.GL_FLOAT,data)
    return t
w,h=128,80
gl.glViewport(0,0,w,h)
pair=[texture(3,(w,h)) for _ in range(2)]
gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,gl.glGenFramebuffers(1))
for i,name in enumerate(['geometryMap','actorMap','atlasMap','previous']):gl.glUniform1i(gl.glGetUniformLocation(prog,name),i)
for lens,edit in [(0,''),(5,''),(0,'edit'),(5,'edit'),(0,'alpine'),(0,'canyon'),(0,'quay'),(0,'fuji'),(0,'drop'),(0,'orbit')]:
  with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['node','tests/gpu-fixture.mjs',folder,'6',str(lens),'4',edit],check=True)
    path=Path(folder)
    params=np.fromfile(path/'2.bin',dtype='f')
    for i,slot in enumerate([0,1,4]):
        data=np.fromfile(path/(str(slot)+'.bin'),dtype='uint32' if slot==4 else 'f')
        row=1024*(1 if slot==4 else 4)
        data=np.pad(data,(0,(-len(data))%row))
        texture(i,(1024,len(data)//row),data,slot==4)
    for n in range(2):
        params[1024:1026]=[2*n,2]
        gl.glBufferData(gl.GL_UNIFORM_BUFFER,params.nbytes,params,gl.GL_DYNAMIC_DRAW)
        bind(3,pair[1-n])
        gl.glFramebufferTexture2D(gl.GL_FRAMEBUFFER,gl.GL_COLOR_ATTACHMENT0,gl.GL_TEXTURE_2D,pair[n],0)
        assert gl.glCheckFramebufferStatus(gl.GL_FRAMEBUFFER)==gl.GL_FRAMEBUFFER_COMPLETE
        gl.glDrawArrays(gl.GL_TRIANGLES,0,3)
    a=np.empty((h,w,4),'f')
    gl.glReadPixels(0,0,w,h,gl.GL_RGBA,gl.GL_FLOAT,a)
    ref=np.fromfile(path/'reference.bin',dtype='f').reshape(h,w,3)/4
    x=a[:,:,:3]/4
    err=np.abs(x.clip(0,1)-ref.clip(0,1)).mean()
    print('Street',edit,lens,'GL',x.mean(),'WASM',ref.mean(),'clipped MAE',err,flush=True)
    assert np.isfinite(x).all() and (a[:,:,3]==1).all() and err<.002
gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,0)
gl.glUseProgram(screen);bind(3,pair[1])
gl.glUniform1i(gl.glGetUniformLocation(screen,'imageMap'),3)
gl.glUniform4f(gl.glGetUniformLocation(screen,'grading'),1,0,0,0)
gl.glUniform1f(gl.glGetUniformLocation(screen,'samples'),4)
gl.glDrawArrays(gl.GL_TRIANGLES,0,3)
image=np.zeros((h,w,4),'uint8')
gl.glReadPixels(0,0,w,h,gl.GL_RGBA,gl.GL_UNSIGNED_BYTE,image)
assert 5<image[:,:,:3].mean()<240
print('Presentation pass OK')
# Same small target as the live display meter. The default frame remains
# readable only until the browser presents, so blit it before waiting.
meter=gl.glGenTextures(1)
bind(7,meter)
gl.glTexImage2D(gl.GL_TEXTURE_2D,0,gl.GL_RGBA8,256,192,0,gl.GL_RGBA,gl.GL_UNSIGNED_BYTE,None)
meter_target=gl.glGenFramebuffers(1)
gl.glBindFramebuffer(gl.GL_DRAW_FRAMEBUFFER,meter_target)
gl.glFramebufferTexture2D(gl.GL_DRAW_FRAMEBUFFER,gl.GL_COLOR_ATTACHMENT0,gl.GL_TEXTURE_2D,meter,0)
gl.glBlitFramebuffer(0,0,w,h,0,0,256,192,gl.GL_COLOR_BUFFER_BIT,gl.GL_NEAREST)
gl.glBindFramebuffer(gl.GL_DRAW_FRAMEBUFFER,0)
gl.glBindFramebuffer(gl.GL_READ_FRAMEBUFFER,meter_target)
small=np.zeros((192,256,4),'uint8')
gl.glReadPixels(0,0,256,192,gl.GL_RGBA,gl.GL_UNSIGNED_BYTE,small)
gl.glBindFramebuffer(gl.GL_READ_FRAMEBUFFER,0)
assert abs(image[:,:,:3].mean()-small[:,:,:3].mean())<3
print('WebGL histogram sampling OK')

# Render the live path with the two original half-precision output formats.
def target(unit,fmt):
 t=gl.glGenTextures(1);bind(unit,t)
 for k in [gl.GL_TEXTURE_MIN_FILTER,gl.GL_TEXTURE_MAG_FILTER]:
  gl.glTexParameteri(gl.GL_TEXTURE_2D,k,gl.GL_NEAREST)
 gl.glTexImage2D(gl.GL_TEXTURE_2D,0,fmt,w,h,0,gl.GL_RG if fmt==gl.GL_RG16F else gl.GL_RGBA,gl.GL_FLOAT,None)
 return t
def outputs(a,b):
 f=gl.glGenFramebuffers(1)
 gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,f)
 gl.glFramebufferTexture2D(gl.GL_FRAMEBUFFER,gl.GL_COLOR_ATTACHMENT0,gl.GL_TEXTURE_2D,a,0)
 gl.glFramebufferTexture2D(gl.GL_FRAMEBUFFER,gl.GL_COLOR_ATTACHMENT1,gl.GL_TEXTURE_2D,b,0)
 gl.glDrawBuffers(2,[gl.GL_COLOR_ATTACHMENT0,gl.GL_COLOR_ATTACHMENT1])
 assert gl.glCheckFramebufferStatus(gl.GL_FRAMEBUFFER)==gl.GL_FRAMEBUFFER_COMPLETE
 return f
guide=target(4,gl.GL_RGBA16F)
work=outputs(pair[0],guide)
history=[]
for i in range(2):
 c=target(5,gl.GL_RGBA16F);z=target(6,gl.GL_RG16F)
 history.append((outputs(c,z),c,z))
for pipe,units in [(resolve,['film','geom','oldFilm','oldGeom']),(motion,['imageMap','depthMap'])]:
 gl.glUseProgram(pipe)
 gl.glUniformBlockBinding(pipe,gl.glGetUniformBlockIndex(pipe,'Settings'),0)
 for i,name in enumerate(units):
  gl.glUniform1i(gl.glGetUniformLocation(pipe,name),(3 if pipe==resolve else 5)+i)
params[47]=0
params[1024:1033]=[0,1,1,1,0,0,0,0,1]
params[1033:1040]=[1,.11,-.14,w,h,0,0]
a,b=params[27:29]
s,c,t,v=np.sin(a),np.cos(a),np.sin(b),np.cos(b)
params[1040:1058]=[s*v,-t,c*v,c,0,-s,s*t,v,c*t]*2
params[1061]=max(w/params[45],h/params[46])*params[33]
for i in range(3):
 params[1039]=int(i>0)
 gl.glBufferData(gl.GL_UNIFORM_BUFFER,params.nbytes,params,gl.GL_DYNAMIC_DRAW)
 gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,work)
 gl.glUseProgram(prog);bind(3,pair[1]);gl.glDrawArrays(gl.GL_TRIANGLES,0,3)
 prior,output=history[1-i%2],history[i%2]
 gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,output[0]);gl.glUseProgram(resolve)
 bind(3,pair[0]);bind(4,guide);bind(5,prior[1]);bind(6,prior[2])
 gl.glDrawArrays(gl.GL_TRIANGLES,0,3)
 frame=np.empty((h,w,4),'f')
 gl.glReadPixels(0,0,w,h,gl.GL_RGBA,gl.GL_FLOAT,frame)
 assert np.isfinite(frame).all() and abs(frame[:,:,3].mean()-i-1)<.1
 gl.glBindFramebuffer(gl.GL_FRAMEBUFFER,0);gl.glUseProgram(motion)
 bind(5,output[1]);bind(6,output[2]);gl.glDrawArrays(gl.GL_TRIANGLES,0,3)
 gl.glReadPixels(0,0,w,h,gl.GL_RGBA,gl.GL_UNSIGNED_BYTE,image)
 assert 5<image[:,:,:3].mean()<240
print('WebGL temporal accumulation and motion preview passed')
