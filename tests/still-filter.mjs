// The picture at rest while its samples come in: dist/still.wgsl spreads what
// the samples say about the moving picture before them, as far as they scatter.
// First the filter itself, on a scene that is known: an edge, a grain, a soft
// light that the moving picture got wrong, and a wire that it did not see at all.
// Then the real controller and renderer: when the filter runs, that the last
// picture is the bare film, that no photograph passes through it, and that its
// memory is given back. DAWN_BACKEND=metal also draws and compares pixels.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {filtered} from './still-fixture.mjs'

const w=192,h=128,n=w*h
let state=7;const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/2**32
const truth=new Float32Array(4*n),prior=new Float32Array(4*n),wire=[]
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x,grain=x>w/2?.7+.6*((x*7+y*13)%5)/4:1,wall=x+.3*y<.6*w?.08:.8,thin=y===40+(x>>3)
  const soft=1+.6*Math.sin(x/31)*Math.cos(y/23)
  if(thin)wire.push(j)
  for(let c=0;c<3;c++){
    truth[4*j+c]=thin?[2.4,1.2,.5][c]:wall*grain*soft*[1,.9,.75][c]
    prior[4*j+c]=wall*grain*[.95,.9,.8][c]
  }
}
// Samples as a lamp behind a leaf gives them: often nothing, sometimes much.
// Each pixel adds up its own squared deviations, like settle() in rays.wgsl.
const film=new Float32Array(4*n),squares=new Float32Array(n),each=[2.857143,0]
function expose(){
  for(let j=0;j<n;j++){
    const lit=random()<.35?each[0]:each[1],k=film[4*j+3]++
    for(let c=0;c<3;c++){
      const v=truth[4*j+c]*(.3+.7*lit),delta=v-(k?film[4*j+c]/k:0)
      film[4*j+c]+=v;if(k)squares[j]+=delta*delta*k/(k+1)
    }
  }
}
const curve=v=>{v*=.78;return Math.max(0,Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)))**.455}
const decibels=(a,by=1,list=null)=>{
  let sum=0,count=0
  for(const j of list||Array(n).keys())for(let c=0;c<3;c++){sum+=(curve(a[4*j+c]/by)-curve(truth[4*j+c]))**2;count++}
  return -10*Math.log10(sum/count)
}
const mean=(a,by=1)=>{let sum=0;for(let j=0;j<n;j++)sum+=a[4*j]+a[4*j+1]+a[4*j+2];return sum/by/n/3}
// Without the filter the moving picture fades out over the first samples, and it has not
// seen the wire. The filter has to be better than that at every number of samples.
const [,fades]=read('dist/darkroom.js','utf8').match(/^const cover=(n=>.*)$/m),cover=new Function('return '+fades)()
const today=count=>{const a=cover(count);return film.map((v,i)=>(1-a)*v/count+a*prior[i])}
const rows=[]
for(let count=1;count<=256;count++){
  expose();if(count&count-1)continue
  const out=filtered({w,h,prior,film,squares}),bare=decibels(film,count),calm=decibels(out),light=mean(out)/mean(film,count)
  const now=today(count),kept=a=>wire.reduce((s,j)=>s+a[4*j],0)/wire.reduce((s,j)=>s+film[4*j],0)*count,share=kept(out)
  rows.push({samples:count,'bare dB':+bare.toFixed(2),'today dB':+decibels(now).toFixed(2),'calm dB':+calm.toFixed(2),light:+light.toFixed(4),'wire today':+kept(now).toFixed(3),wire:+share.toFixed(3),'wire dB':+(decibels(out,1,wire)-decibels(film,count,wire)).toFixed(2)})
  const last=filtered({w,h,prior,film,squares,share:0})
  for(let i=0;i<last.length;i+=4)for(let c=0;c<3;c++)assert(Math.abs(last[i+c]*count-film[i+c])<=film[i+c]*.001+1e-6,'The last picture is not the bare film')
}
console.table(rows)
if(process.env.SCAN)process.exit(0)
for(const r of rows){
  assert(r['calm dB']>r['bare dB']+(r.samples>1&&r.samples<9?6:0),`${r.samples} samples: ${r['bare dB']} dB become ${r['calm dB']} dB`)
  assert(Math.abs(r.light-1)<=.005,`${r.samples} samples: the filter makes ${r.light} of the light`)
  assert(r['calm dB']>=r['today dB'],`${r.samples} samples: ${r['calm dB']} dB, and ${r['today dB']} dB without the filter`)
  // As much of the wire as without the filter, or nine tenths of it.
  assert(r.wire>=Math.min(.9,r['wire today']),`${r.samples} samples: ${r.wire} of the light of the wire is left, and ${r['wire today']} without the filter`)
}

const {studio}=await import('./frame-fixture.mjs'),{generate,engine}=await import('../dist/world.js'),{sceneFrame}=await import('../dist/scene-frame.js'),{slideAt}=await import('./probe-fixture.mjs'),{stills}=await import('../dist/gpu.js')
const W=480,H=320,backend=process.env.DAWN_BACKEND||'null'
const {room,tracer,frame,tick,ready,asked,passes,draws,device}=await studio({W,H,backend,still:0})
const scene=generate(0),view=i=>({...scene,yaw:scene.yaw+.001*i}),calm=seen=>seen.filter(p=>p.startsWith('still / '))
await ready(scene)
let seen,i=0
// Switched off it costs nothing.
assert.equal(stills.calm,false);for(let k=0;k<3;k++){await frame(view(i));await tick()}
assert(!asked.some(label=>label.includes('still /')),'The filter is compiled though it is off')
stills.calm=true
do{seen=await frame(view(i));await tick()}while(!seen.includes('persist / restore')&&++i<20000)
// The filter compiles behind the first pictures.
for(let k=0;k<3000&&!asked.includes('Lumen · still / print');k++)await tick()
for(let k=0;k<50;k++)await tick()
assert.deepEqual(calm(seen),[],'The filter runs while the camera moves')
// A still whose number of samples is asked for does without the filter.
room.still=10;seen=await frame(view(i),false);room.still=0
assert(!calm(seen).length&&seen.includes('present'),'A still of ten samples is filtered')
await frame(view(++i))
// The bytes that the filter holds. The other pictures follow the pace of this
// machine, so their sum says nothing.
const alive=new Map(),make=device().createTexture.bind(device())
device().createTexture=o=>{
  const t=make(o),free=t.destroy.bind(t)
  if(/^Lumen · still /.test(o.label)){assert.equal(o.format,'rgba16float');alive.set(t,8*o.size[0]*o.size[1]);t.destroy=()=>{alive.delete(t);free()}}
  return t
}
const held=()=>[...alive.values()].reduce((a,b)=>a+b,0)
// Every sample of the still: the passes that follow it, and the memory held.
let steps=[],mark=0
const live=tracer.live
tracer.live=async(...given)=>{
  if(given[6]<=0)mark=passes.length
  const out=await live(...given)
  if(given[6]>=0)steps.push({passes:passes.slice(mark).map(p=>p.replace('Lumen · ','')),bytes:held()})
  mark=passes.length;return out
}
const order=['compare','steady',...Array(5).fill('spread'),'reveal','print'].map(p=>'still / '+p)
seen=await frame(view(i),false)
const spread=draws().filter(d=>d.pipe==='Lumen · still / spread').map(d=>d.from)
assert.deepEqual(spread.slice(0,10),[1,2,4,8,16,1,2,4,8,16],'Each round is twice as wide')
assert(steps.length>=16,`Only ${steps.length} samples`)
assert.deepEqual(calm(steps[0].passes),order,'The first sample is shown as it is')
assert(!steps[0].passes.includes('present')&&!steps[0].passes.includes('motion / carry'),'The first sample is shown twice')
const last=steps.at(-1)
assert(last.passes.includes('present')&&!calm(last.passes).length,`The last picture is filtered: ${last.passes}`)
assert(steps.every(s=>calm(s.passes).length?!s.passes.includes('present'):s.passes.includes('present')),'A sample is not shown')
// Three sheets of eight bytes per pixel, as long as the filter runs.
assert.equal(Math.max(...steps.map(s=>s.bytes)),3*8*W*H,'The memory of the filter');assert.equal(last.bytes,0,'The filter keeps memory after the last sample')
// Moving on, and a rest that is broken off, leave nothing behind.
await frame(view(++i));assert.equal(held(),0,'The filter keeps memory while the camera moves')
steps=[];room.update(view(i),false);while(!steps.length)await tick()
assert(held()>0);await frame(view(++i));assert.equal(held(),0,'A still that is broken off keeps memory')
// A photograph is the bare sum.
const {params,geometry,dynamic}=sceneFrame(view(i),{aspect:W/H})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')));lens.set(params)
passes.length=0
const photo=await tracer.photo(lens.prepare(),geometry,dynamic)
// The null device runs every pass and exposes nothing.
await photo.band(W,H,0,64,4,()=>{},()=>{}).catch(e=>{if(backend!=='null'||e.message!=='Incomplete exposure')throw e});photo.dispose()
assert(passes.length&&!passes.some(p=>p.includes('still /')),`A photograph passes through the filter: ${passes}`)
// What is on a slide is a measurement, and shows its noise.
const slide=slideAt(0,1.6e-4,{w:W,h:H}).scene
await ready(slide);for(let k=0;k<20;k++){await frame(slide);await tick()}
seen=await frame(slide,false);assert(!calm(seen).length&&seen.includes('present'),'A slide is filtered')
console.log('A still is clean from its first sample, and bare after its last.')
process.exit(0)
