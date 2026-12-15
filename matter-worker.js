// Motion uses its low-latency scalar model. Settled frames trace paths in
// the common WASM core, using the same specimen functions as the preview.
import {microscopeRenderer} from './micro-pass.js?v=46610664ed1b'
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
 gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,await (await fetch('./matter.frag?v=46610664ed1b')).text()))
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
let gpu,cpu,cancelled=false
const pause=()=>new Promise(r=>setTimeout(r,0))
onmessage=async({data:m})=>{
 if(m.cancel){cancelled=true;return}
 cancelled=false
 try{
   if(m.module)cpu=microscopeRenderer(m.module)
   if(m.quality===1){
     if(gpu===undefined)gpu=await webgl().catch(()=>null)
     if(gpu)try{
       const bitmap=gpu(m)
       postMessage({bitmap,backend:'WebGL 2'},[bitmap]);return
     }catch{gpu=null}
   }
   const result=await cpu(m,()=>!cancelled,m.quality===2?pause:null)
   postMessage(result,result.pixels?[result.pixels.buffer]:[])
 }catch(e){postMessage({error:e.message})}
}
