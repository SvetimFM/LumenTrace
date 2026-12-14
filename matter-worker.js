// The same scalar height and lighting program runs on WebGL 2 and WASM.
function shader(gl,type,code){
 const s=gl.createShader(type)
 gl.shaderSource(s,code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 return s
}
async function webgl(){
 const c=new OffscreenCanvas(1,1),gl=c.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)return null
 const p=gl.createProgram()
 const vert='#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'
 gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vert))
 gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,await (await fetch('./matter.frag?v=71b3b94dfedf')).text()))
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p)
 const u=gl.getUniformLocation(p,'params[0]'),f=gl.getUniformLocation(p,'frame')
 return ({w,h,data})=>{
   if(gl.isContextLost())throw Error('Surface device lost')
   if(c.width!==w||c.height!==h){c.width=w;c.height=h}
   gl.viewport(0,0,w,h);gl.uniform1fv(u,data);gl.uniform2f(f,w,h)
   gl.drawArrays(gl.TRIANGLES,0,3)
   return c.transferToImageBitmap()
 }
}
function software(module){
 const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
 const params=new Float32Array(a.memory.buffer,a.input(),19),pixels=new Float32Array(a.memory.buffer,a.output(),512*512*3)
 return ({w,h,data})=>{
   params.set(data)
   const rgba=new Uint8ClampedArray(w*h*4)
   for(let y=0;y<h;y+=48){
     let rows=Math.min(48,h-y)
     a.microscopic(w,h,y,rows)
     for(let j=y*w*4,i=0;i<w*rows*3;j+=4){
       rgba[j]=255*pixels[i++];rgba[j+1]=255*pixels[i++];rgba[j+2]=255*pixels[i++];rgba[j+3]=255
     }
   }
   return rgba
 }
}
let gpu,cpu
onmessage=async({data:m})=>{
 try{
   if(m.module){
     cpu=software(m.module)
     gpu=await webgl().catch(error=>{console.warn(error);return null})
   }
   if(gpu)try{
     const bitmap=gpu(m)
     postMessage({bitmap,backend:'WebGL 2'},[bitmap]);return
   }catch{gpu=null}
   const pixels=cpu(m)
   postMessage({pixels,backend:'WASM'},[pixels.buffer])
 }catch(e){postMessage({error:e.message})}
}
