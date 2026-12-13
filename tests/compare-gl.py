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
screen=pipeline(js[3])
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
for lens,edit in [(0,''),(5,''),(0,'edit'),(5,'edit')]:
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
