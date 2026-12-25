// What the screen shows while the camera pans, against the finished exposure
// of the same view, on a real GPU. A frame gets about as many rays as a laptop
// can trace, one for 45 pixels, and paints half as many rows and columns as
// the screen has. Everything that carries a picture from frame to frame has to
// work for this: first surfaces, planned light, the memory, the mirrored view,
// the shifted points, the kept picture and the handover to and from a still.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {studio} from './frame-fixture.mjs'
import {shares} from '../dist/transport.js'
const W=768,H=512
const {room,frame,tick,visit,shown,device}=await studio({W,H,still:64})

// The two numbers and the evidence that alpha holds beside a colour.
async function ledger(){
  const d=device(),count=61440,U=GPUBufferUsage
  const module=d.createShaderModule({code:read('optics/ledger.wgsl','utf8')+`
@group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let code=id.x;let alpha=unpack2x16float(select(code+1024u,code+3072u,code>=30720u)).x;
 let book=ledgerOf(alpha);out[2u*code]=vec4f(book.n,book.left,alphaOf(book,vec3f(.5)));
 // Rounding by chance keeps the mean of what is between two steps.
 var sum=vec3f(0.);let want=Ledger(exp2(f32(code%53u)/20.-1.),vec2f(1.-f32(code%29u)/60.,1.-f32(code%31u)/70.));
 for(var i=0u;i<256u;i++){let b=ledgerOf(alphaOf(want,(vec3f(vec3u(i,(i*73u)%256u,(i*151u)%256u))+.5)/256.));sum+=vec3f(log2(b.n),b.left);}
 out[2u*code+1u]=vec4f(abs(sum/256.-vec3f(log2(want.n),want.left)),alpha);
}`})
  const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
  const out=d.createBuffer({size:32*count,usage:U.STORAGE|U.COPY_SRC}),back=d.createBuffer({size:32*count,usage:U.COPY_DST|U.MAP_READ})
  const cmd=d.createCommandEncoder(),pass=cmd.beginComputePass()
  pass.setPipeline(pipe);pass.setBindGroup(0,d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:out}}]}))
  pass.dispatchWorkgroups(count/64);pass.end();cmd.copyBufferToBuffer(out,0,back,0,32*count);d.queue.submit([cmd.finish()])
  await back.mapAsync(GPUMapMode.READ);const v=new Float32Array(back.getMappedRange())
  const codes=new Set()
  for(let i=0;i<count;i++){
    const [n,x,y,again]=v.subarray(8*i,8*i+4),[dn,dx,dy,alpha]=v.subarray(8*i+4,8*i+8)
    assert(Number.isFinite(alpha)&&again===alpha,`Code ${i}: ${alpha} came back as ${again}`);codes.add(alpha)
    assert(n>0&&x>.35&&x<=1&&y>.35&&y<=1,`Code ${i}: ${n} ${x} ${y}`)
    assert(dn<.02&&dx<.002&&dy<.002,`Rounding is biased: ${dn} ${dx} ${dy}`)
  }
  assert.equal(codes.size,count,'Two entries share a code')
  back.destroy();out.destroy()
}
const decibels=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4<3)sum+=((a[i]-b[i])/255)**2;return -10*Math.log10(sum/(.75*a.length))}
// How much fine structure of the exposure the picture shows: the slope of its
// differences between neighbours over those of the exposure.
const detail=(a,b)=>{let ab=0,bb=0;for(let i=0;i<a.length-4*W;i+=4)for(const o of [4,4*W]){const p=a[i+1]-a[i+o+1],q=b[i+1]-b[i+o+1];ab+=p*q;bb+=q*q}return ab/bb}
await ledger()
// Lowest values that still count as the same picture, with some room below
// what was measured on an Apple M4.
for(const [key,name,hour,least] of [['paris','Étoile',15,{pan:28,sharp:.5,on:32.8}],['tokyo','Shibuya',20.5,{pan:24.2,sharp:.47,on:29}]]){
  const {home,ready}=await visit(key,name,hour),view=yaw=>({...home,yaw:home.yaw+yaw})
  // Plants close to the lens have a kernel of their own. The pan may need both.
  for(const yaw of [-1,-.234,0])await ready(view(yaw))
  const pinned=()=>{if(room.rays){room.rays.paint(shares[4]);room.rays.pixels=room.rays.min=room.rays.max=Math.round(W*H/45)}}
  await frame(view(-1));pinned()
  let seen;do{seen=await frame(view(-1));pinned();await tick()}while(!seen.includes('persist / fragment'))
  for(let i=39;i>=0;i--){await frame(view(-.006*i));pinned()}
  assert(Math.abs(room.packed[1106]-shares[4])<1/H,'Painted at '+room.packed[1106]+' instead of '+shares[4])
  const moving=await shown()
  await frame(view(0),false);const still=await shown()
  await frame(view(.0004));const on=await shown()
  const pan=decibels(moving,still),next=decibels(on,still),sharp=detail(moving,still)
  console.log(key,'pan',pan.toFixed(2),'dB, detail',sharp.toFixed(2),'| first frame after the still',next.toFixed(2),'dB')
  if(process.env.SAVE)(await import('node:fs')).writeFileSync(`${process.env.SAVE}-${key}.raw`,Buffer.concat([moving,still,on]))
  assert(pan>least.pan,`${key}: a pan shows another picture than the still`)
  assert(sharp>least.sharp,`${key}: a pan loses the fine structure`)
  assert(next>least.on,`${key}: the still was not handed over`)
}
console.log('What is shown in motion is the picture that the exposure ends in.')
process.exit(0)
