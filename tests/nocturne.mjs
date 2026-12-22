// Run from the project root. Add --time for fixed, repeatable exposure timings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate,pack,engine} from '../dist/world.js';
import {cloth,buildDrape,COUNT,COLS,HZ,saveFrame,indices} from '../dist/drape.js';
import {frameSilk,touchSilk,pitchAt} from '../dist/nocturne.js';

if(process.argv.includes('--time')){
 const w=288,h=144,n=3;
 for(const [shutter,echo] of [[.008,0],[.5,0],[.5,1],[.5,2],[4,0],[4,2]]){
   const s=generate(10,14032);s.shutter=shutter;s.echo=echo;
   const sim=cloth(s);for(let i=0;i<288;i++)sim.tick(s);
   const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')));
   const m=buildDrape(s);e.upload(m.static,m.dynamic);e.set(pack(s));
   const time=performance.now(),image=e.batch(w,h,0,h,0,n);
   console.log({shutter,echo,ms:Math.round(performance.now()-time),mean:image.reduce((a,v)=>a+v,0)/image.length})
 }
 process.exit()
}
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')));
function render(s,n=2){
 const m=buildDrape(s);
 e.upload(m.static,m.dynamic,null,m.static.art);
 e.set(pack(s));
 let image=e.batch(130,64,0,64,0,n);
 assert(image.every(x=>Number.isFinite(x)&&x>=0));
 assert(image.some(x=>x>.5));
 return image
}
function mad(a,b){
 return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
}
function sweptCheck(m){
 const t=m.static,v=m.dynamic,stride=t[0]*8,n=t[3];
 assert.equal(t[1],4+n*stride);
 assert.equal(t[2],2*COUNT);
 assert.equal(v.length,COUNT*8*n);
 assert(t.length<=1440012&&v.length<=179204);
 for(let frame=0;frame<n;frame++){
   let leaves=0;
   const base=4+stride*frame;
   for(let j=0;j<t[0];j++){
     const i=base+8*j,o=t[i+7];assert(t[i+3]>j&&t[i+3]<=t[0]);
     if(o){
       leaves++;assert(o>=t[1]&&t[o+3]===38);
       for(let k=0;k<3;k++)for(let dim=0;dim<3;dim++){
         const value=v[(frame*COUNT+t[o+8+k])*8+dim];
         assert(value>=t[i+dim]&&value<=t[i+dim+4])
       }
     }else{
       for(const child of [i+8,base+t[i+11]*8]){
         for(let k=0;k<3;k++)assert(t[child+k]>=t[i+k]&&t[child+k+4]<=t[i+k+4])
       }
     }
   }
   assert.equal(leaves,indices.length/3)
 }
}
assert.equal(pitchAt(0).name,'D3');assert(pitchAt(1).hz>pitchAt(0).hz*5);
for(const [w,h] of [[1363,670],[393,540],[360,490],[844,220]]){
 const s=generate(10,14032);frameSilk(s,w,h);const a=cloth(s);
 const hand=touchSilk(s,w,h,.59*w,.61*h);
 assert.equal(hand.kind,'silk');
 const i=a.grab;hand.move(-65,80);for(let j=0;j<10;j++)a.tick(s);
 assert(Number.isFinite(hand.release()));assert.equal(a.grab,undefined);
 assert(i!==0&&i!==COLS*3);
 const mesh=buildDrape(s)
 e.upload(mesh.static,mesh.dynamic);e.set(pack(s))
 const tap=(x,y)=>{
   const hit=e.pick(x*w,y*h,w,h,true)
   const gesture=touchSilk(s,w,h,x*w,y*h).probe(hit)
   if(gesture.kind==='water')assert.deepEqual(s.rings.at(-1).slice(0,2),[hit[2],hit[4]])
   return gesture.kind
 }
 assert.equal(tap(.45,.96),'water')
 assert.equal(tap(.11,.13),'air')
}
const s=generate(10,14032);
const sim=cloth(s);
assert.deepEqual(sim.p,cloth(generate(10,14032)).p);
s.shutter=.5;sim.burst(2);
for(let i=0;i<326;i++){
 if(i%50===0){s.wind=i%2?.3:2.5;s.pin=(i/50)%3;sim.burst(1.4)}
 if(i%64===0)sim.splash(s,.5,.3,1.5);
 sim.tick(s);
 assert(sim.p.every((v,k)=>Number.isFinite(v)&&Math.abs(v)<12&&(k%3!==1||v>=.01799)));
 assert(s.rings.length<=8)
}
assert.notDeepEqual(sim.at(4),sim.p);
sweptCheck(buildDrape(s,true));sweptCheck(buildDrape(s));
s.rewind=36/HZ;
s.echo=2;
let shot=render(s);
const reopened=structuredClone(saveFrame(s));
assert.deepEqual(shot,render(reopened));
assert.equal(reopened.time,s.time-s.rewind);
assert.equal(reopened.rewind,0);
s.echo=1;const strobe=render(s);
s.echo=0;const continuous=render(s);
assert(mad(shot,strobe)>.001&&mad(strobe,continuous)>.001);
s.bounces=0;assert(mad(continuous,render(s))>.005);
s.bounces=10;s.photo='test';
sim.texture=new Uint8Array(4194304);for(let i=0;i<sim.texture.length;i+=4)sim.texture[i]=200;
const printed=render(s);assert(mad(continuous,printed)>.001);
delete s.photo;delete sim.texture;
assert.deepEqual(continuous,render(s));
assert.equal(e.pick(65,4,130,64)[0],-2);
assert.equal(e.pick(12,61,130,64)[0],-1);
for(const shutter of [1/8000,1/125,1/4,.5,2,4]){
 s.shutter=shutter;
 const m=buildDrape(s),restore=saveFrame(s);
 assert.deepEqual(buildDrape(restore).dynamic,m.dynamic);
 assert.deepEqual(render(restore,1),render(s,1))
}
console.log('Nocturne passed · motion history, gestures, swept bounds, shutter effects, transport, prints and scene restoration')
