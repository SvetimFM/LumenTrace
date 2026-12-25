// How much of the sun a solid covers is a formula in a moving frame (sight.wgsl).
// Here it meets the solid itself: rays to every part of the sun's disc, from
// every part of the pixel, through the exact intersection of the same shader.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {rng} from '../dist/world.js'
import {tree} from '../dist/streets.js'
import {limb} from '../dist/solids.js'
import {hulls,hullTable} from '../dist/hull.js'
import {solid,facet,yard,yardFrame} from './finish-fixture.mjs'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals)
const gpu=create(['backend='+(process.env.DAWN_BACKEND||'vulkan')]),adapter=await gpu.requestAdapter(),device=await adapter.requestDevice()

const random=rng(4711),between=(a,b)=>a+(b-a)*random(),items=[],names=[]
const add=(name,q)=>{items.push(q);names.push(name)}
for(let i=0;i<48;i++){
 const p=[0,1,2].map(()=>between(-60,60)),r=10**between(-1.2,.4),turn={yaw:between(-3,3),tilt:between(-1.5,1.5)}
 add('box',solid(...p,7,r,r*between(.3,4),r*between(.3,3),turn))
 add('column',solid(...p,22,r,r*10**between(-.5,1.3),r,{...turn,code:i%3}))
 add('cone',solid(...p,22,r,r*10**between(-.4,1),r*between(.6,1.5),{...turn,code:i%3+4*Math.floor(between(8,64))}))
 const [A,B,C]=[0,1,2].map(()=>p.map(v=>v+2*r*between(-1,1)));add('facet',facet(A,B,C))
}
for(let i=0;i<48;i++){
 const p=[0,1,2].map(()=>between(-60,60)),r=10**between(-1.2,.4),turn={yaw:between(-3,3),tilt:between(-1.5,1.5)}
 add('limb',solid(...p,24,r,r*10**between(-.2,1.1),r*between(.6,1.5),{...turn,code:limb(i%3,i%4?.7*random():0,i%5?random():0)}))
 const row=hulls[i%hulls.length]
 add('hull',solid(...p,25,r,r*between(.4,2),r*between(.6,4),{...turn,code:row.id}))
}
const s=yard({az:.7,alt:.6}),frame=yardFrame(s,items),scene=frame.geometry,points=400,rays=256
// Every solid by its place in the tree, and its node.
const nodes=new Map();for(let j=0;j<scene[0];j++){const leaf=scene[11+8*j];if(leaf)nodes.set(leaf,j)}
const place=items.map(q=>{for(const leaf of nodes.keys())if(q.every((v,i)=>Math.fround(v)===scene[leaf+i]))return leaf;throw Error('lost a solid')})
const code=read('dist/sight.wgsl','utf8')+`
@group(0) @binding(20) var<storage,read> jobs:array<vec4u>;
@group(0) @binding(21) var<storage,read_write> found:array<vec2f>;
fn halton(i:u32,base:u32)->f32{var f=1.;var r=0.;var k=i;while(k>0u){f/=f32(base);r+=f*f32(k%base);k/=base;}return r;}
@compute @workgroup_size(8) fn measure(@builtin(global_invocation_id) id:vec3u){
 begin();
 let job=jobs[id.y];let k=job.x;let size=load4(k+1u,false).xyz;let kind=load4(k,false).w;
 var middle=load4(k,false).xyz;var reach=length(size);
 if(kind==21.){
   let c=vec3f(load4(k+2u,false).x,load4(k+3u,false).xy);let a=middle;
   middle=(a+size+c)/3.;reach=max(length(a-middle),max(length(size-middle),length(c-middle)));
 }
 let far=reach*exp2(1.+f32(id.y%5u));
 let right=normalize(cross(sun,vec3f(0.,1.,0.)));let up=cross(right,sun);
 let blur=reach+far*sunRadius;let at=2.2*(vec2f(halton(id.x+1u,2u),halton(id.x+1u,3u))-.5)*blur;
 let p=middle-far*sun+right*at.x+up*at.y;
 // A pixel on some surface that the sun sees.
 let grain=reach*.03*f32(id.y%3u);
 spanX=grain*normalize(right+.3*sun);spanY=.6*grain*normalize(up-.5*sun+.2*right);
 casting=true;eclipsed=0.;beginVisibility();
 let one=leafQuery(p,sun,54000.,0,k,0.,false);
 let formula=min(1.,eclipsed);
 casting=false;var hits=0.;
 for(var i=1u;i<=${rays}u;i++){
   let r=sunRadius*sqrt(halton(i,2u));let a=6.2831853*halton(i,3u);
   let d=normalize(sun+r*(cos(a)*right+sin(a)*up));
   let q=p+(halton(i,5u)-.5)*spanX+(halton(i,7u)-.5)*spanY;
   hits+=select(0.,1.,leafQuery(q,d,54000.,0,job.y,0.,false).kind>=0);
 }
 found[id.y*${points}u+id.x]=vec2f(formula,hits/${rays}.);
}`
const module=device.createShaderModule({code}),info=await module.getCompilationInfo()
assert.deepEqual(info.messages.filter(m=>m.type==='error').map(m=>m.message),[])
const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'measure'}})
const buffer=(a,usage)=>{const b=device.createBuffer({size:Math.max(256,Math.ceil(a.byteLength/16)*16),usage:usage|GPUBufferUsage.COPY_DST});device.queue.writeBuffer(b,0,a);return b}
const jobs=new Uint32Array(4*items.length);place.forEach((leaf,i)=>jobs.set([leaf/4,nodes.get(leaf)],4*i))
const size=8*points*items.length,found=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
const back=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
const glass=buffer(new Float32Array([1,0,1,0]),GPUBufferUsage.UNIFORM)
// The table of the hulls, where a shader looks for it (optics/hull.py).
const hullAt=+code.match(/const hullAt=(\d+)u;/)[1],atlas=new Uint32Array(hullAt+hullTable().length);atlas.set(hullTable(),hullAt)
// The parameters may also be asked for as a uniform.
const fixed=new Float32Array(2048);fixed.set(frame.params.subarray(0,2048))
const all={0:buffer(scene,GPUBufferUsage.STORAGE),1:buffer(tree([]),GPUBufferUsage.STORAGE),2:buffer(frame.params,GPUBufferUsage.STORAGE),4:buffer(atlas,GPUBufferUsage.STORAGE),8:buffer(fixed,GPUBufferUsage.UNIFORM),14:glass,20:buffer(jobs,GPUBufferUsage.STORAGE),21:found}
const used=Object.keys(all).filter(b=>new RegExp('@binding\\('+b+'\\)').test(code))
device.pushErrorScope('validation')
const command=device.createCommandEncoder(),pass=command.beginComputePass()
pass.setPipeline(pipeline)
pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:used.map(b=>({binding:+b,resource:{buffer:all[b]}}))}))
pass.dispatchWorkgroups(points/8,items.length);pass.end()
command.copyBufferToBuffer(found,0,back,0,size);device.queue.submit([command.finish()])
assert.equal((await device.popErrorScope())?.message,undefined)
await back.mapAsync(GPUMapMode.READ)
const v=new Float32Array(back.getMappedRange().slice(0))
for(const name of new Set(names)){
 let sum=0,want=0,worst=0,total=0,n=0,soft=0
 items.forEach((_,i)=>{
   if(names[i]!==name)return
   let a=0,b=0
   for(let j=0;j<points;j++){
     const x=v[2*(i*points+j)],y=v[2*(i*points+j)+1];a+=x;b+=y;total+=Math.abs(x-y);n++;soft+=y>.02&&y<.98
   }
   sum+=a;want+=b;worst=Math.max(worst,Math.abs(a-b)/points)
 })
 console.log(name.padEnd(7),'covers',(sum/n).toFixed(4),'of the points, rays say',(want/n).toFixed(4)+', off by',(total/n).toFixed(4),'on average, worst solid',worst.toFixed(4)+', '+soft,'half in shadow')
 assert(soft>300&&want/n>.03,name+' has too few points in half shadow')
 assert(Math.abs(sum/want-1)<.03,name+' casts a shadow of the wrong size: '+sum/want)
 assert(total/n<.0045&&worst<.012,name+' is off by '+total/n+', worst '+worst)
}
console.log('Soft shadows passed')
process.exit(0)
