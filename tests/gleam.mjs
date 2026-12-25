// Rough metal in a moving frame. Every ray finds something else in it: the sky,
// a wall, the street. The memory of the frame has to take that for the image
// and not for a change. Whole frames of a slow pan on a real GPU. What names a
// substance also keeps the colour that it has in an exposure.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {tree} from '../dist/streets.js'
import {develop,engine} from '../dist/world.js'
import {History} from '../dist/temporal.js'
import {primaryTree} from '../dist/scene-frame.js'
import {substanceId} from '../dist/substance.js'
import {turned} from '../dist/solids.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
const W=480,H=300,problems=[]
Object.assign(globalThis,globals,{isSecureContext:true})
const dawn=globalThis.dawn=create(['backend='+(process.env.DAWN_BACKEND||'vulkan')]);let device,painted=0
Object.defineProperty(navigator,'gpu',{configurable:true,value:{getPreferredCanvasFormat:()=>'rgba8unorm',async requestAdapter(o){
 const a=globalThis.adapter=await dawn.requestAdapter(o)
 return {features:a.features,info:a.info,limits:a.limits,async requestDevice(q){
   device=await a.requestDevice(q)
   device.addEventListener('uncapturederror',e=>problems.push(e.error.message))
   const encoder=device.createCommandEncoder.bind(device)
   device.createCommandEncoder=o=>{
     const c=encoder(o),begin=c.beginRenderPass.bind(c)
     c.beginRenderPass=q=>{const pass=begin(q),set=pass.setPipeline.bind(pass);pass.setPipeline=p=>{if(p.label==='Lumen · sight / paint')painted++;set(p)};return pass}
     return c
   }
   return device
 }}
}}})
globalThis.fetch=async path=>new Response(read('dist/'+String(path).replace('./','').split('?')[0]))
const {gpuPreview,motionGrid}=await import('../dist/gpu.js')
let target
const canvas={width:W,height:H,getContext:()=>({configure(){},getCurrentTexture:()=>target??=device.createTexture({size:[W,H],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})})}
const atlas=read('dist/type.bin'),tracer=await gpuPreview(atlas,canvas,null,e=>problems.push(String(e))),lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
// A sheet of steel and a pipe of copper between two walls and the open sky.
const [steel,copper,brick,plaster]=['stainless-steel','copper','brick-red','plaster-smooth'].map(substanceId)
const items=[solid(0,1.6,7,7,1.9,1.4,.05,{id:steel,yaw:.3}),solid(0,.6,5.4,22,.16,1.5,.16,{id:copper,code:turned(1)}),
 solid(-2.9,1.5,6,7,.1,1.5,3,{id:brick}),solid(2.9,1.2,6,7,.1,1.2,3,{id:plaster})]
const s=yard({target:[0,1.4,6],distance:5,pitch:0,lens:32}),grid=[172,108]
async function shown(){
 const row=Math.ceil(W*4/256)*256,back=device.createBuffer({size:row*H,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),c=device.createCommandEncoder()
 c.copyTextureToBuffer({texture:target},{buffer:back,bytesPerRow:row},[W,H]);device.queue.submit([c.finish()]);await back.mapAsync(GPUMapMode.READ)
 const a=new Uint8Array(back.getMappedRange());return (x,y)=>[0,1,2].map(c=>a[y*row+4*x+c])
}
const history=new History()
for(let i=0,n=0;n<40;i++){
 assert(i<4000,'The painted frame never came')
 s.yaw=.0007*(n-40)
 const f=yardFrame(s,items),p=f.params
 p[1032]=3;p[1083]=1;p.set(grid,1020);history.write(p,s,W,H,tracer,16*n);p[1106]=1
 const [w,h]=motionGrid(p,grid,[W,H],'auto',Math.max(...grid)),was=painted
 await tracer.live(primaryTree(s,f.geometry,true),f.dynamic,p,w,h,s,-1,false,null);await device.queue.onSubmittedWorkDone()
 if(painted>was)n++;else await new Promise(r=>setTimeout(r,500))
}
assert.deepEqual(problems,[])
const moving=await shown()
// Which pixels are well inside of one of the four?
s.yaw=-.0007
const f=yardFrame(s,items);lens.upload(f.geometry,f.dynamic,atlas);lens.set(f.params)
const kind=(x,y)=>[steel,copper,brick,plaster].indexOf(lens.pick(x+.5,y+.5,W,H,true)[9]-200)
const parts=[[],[],[],[]]
for(let y=8;y<H-8;y+=3)for(let x=8;x<W-8;x+=3){const k=kind(x,y);if(k>=0&&[[-6,0],[6,0],[0,-6],[0,6]].every(([a,b])=>kind(x+a,y+b)===k))parts[k].push([x,y])}
assert(parts.every(p=>p.length>150),'something is out of the picture: '+parts.map(p=>p.length))
const luma=([r,g,b])=>.24*r+.68*g+.08*b
// The same view as an exposure, developed like the frame.
const film=new Float32Array(W*H*3),still=new Uint8ClampedArray(W*H*4),samples=32
for(let y=0;y<H;y+=100)film.set(lens.batch(W,H,y,100,0,samples),y*W*3)
develop(still,film,W,H,samples,s,0,H,false,true)
for(const [k,name] of ['steel','copper','brick','plaster'].entries()){
 const [here,there]=[moving,(x,y)=>still.subarray(4*(y*W+x),4*(y*W+x)+3)].map(at=>[0,1,2].map(c=>parts[k].reduce((t,[x,y])=>t+at(x,y)[c],0)/parts[k].length))
 console.log(name.padEnd(7),'in motion',here.map(v=>v.toFixed(1)).join(' ')+', exposed',there.map(v=>v.toFixed(1)).join(' '))
 assert(here.every((v,c)=>Math.abs(v-there[c])<6),name+' has another colour in motion')
}
for(const [k,name] of [[0,'steel'],[1,'copper']]){
 // Half the difference between a pixel and its neighbours, in steps of 255.
 let grain=0,mean=0
 for(const [x,y] of parts[k]){
   const here=luma(moving(x,y)),four=[[-1,0],[1,0],[0,-1],[0,1]].reduce((t,[a,b])=>t+luma(moving(x+a,y+b))/4,0)
   grain+=Math.abs(here-four);mean+=here
 }
 grain/=parts[k].length;mean/=parts[k].length
 console.log(name.padEnd(7),parts[k].length+' places, mean',mean.toFixed(1)+', from pixel to pixel',grain.toFixed(2))
 assert(mean>40&&mean<235,name+' is '+mean)
 assert(grain<2.2,name+' is grainy in motion: '+grain)
}
console.log('Metal in motion passed')
process.exit(0)
