import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine} from '../dist/world.js'
import {saveFrame} from '../dist/drape.js'
import {buildSubject} from '../dist/subjects.js'
import {frameBasis} from '../dist/stage.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {Accumulator,focusAt,poseAt,sequence,align,grade,pfm,archive,shootSequence} from '../dist/bracket.js'

const near=(x,y)=>assert(Math.abs(x-y)<1e-6,`${x} and ${y} differ`)
const settings={count:5,n:3,side:48,near:.151,far:.163,duration:1.5,mode:'stack',
 mid:{pan:8,tilt:4,push:0,focus:.16},end:{pan:14,tilt:-4,push:.02,focus:.17},ease:true}
const macro=generate(9,9909)
const bracket=sequence(macro,settings)
assert.equal(bracket[0].focus,settings.near)
assert.equal(bracket.at(-1).focus,settings.far)
near(1/bracket[2].focus,(1/settings.near+1/settings.far)/2)
assert.equal(focusAt(2,999,.5),4)
assert.throws(()=>sequence(macro,{...settings,far:.15}),RangeError)
assert.throws(()=>sequence(macro,{...settings,count:0}),RangeError)
const eye=s=>s.target.map((p,i)=>p-frameBasis(s)[0][i]*s.distance)
const start=eye(macro),mid=eye({...macro,...poseAt(macro,settings,.5)}),end=eye({...macro,...poseAt(macro,settings,1)})
for(let i=0;i<3;i++){
 near(start[i],mid[i])
 near(end[i]-start[i],frameBasis(macro)[0][i]*.02)
}
const long={...settings,mode:'long'}
const timed=sequence(macro,long)
near(timed[0].at-timed[0].shutter/2,0)
near(timed.at(-1).at+timed.at(-1).shutter/2,long.duration)
near(sequence({type:10},long).at(-1).at,long.duration)

// Opposing sharp regions should each win against a blurred second plate.
const w=64,h=24,sharp=new Accumulator(w,h,true)
const region=left=>Float32Array.from({length:3*w*h},(_,i)=>{
 const x=Math.floor(i/3)%w
 return (x<32)===left?((x>>2)%2):.5
})
const l=region(true),r=region(false)
sharp.add(l);sharp.add(r)
const rgb=sharp.finish()
for(const x of [11,15,46,50])near(rgb[3*(12*w+x)],(x>>2)%2)
const mix=new Accumulator(w,h,false)
mix.add(l);mix.add(r)
const avg=mix.finish()
for(let i=0;i<avg.length;i++)near(avg[i],(l[i]+r[i])/2)
const checker=Float32Array.from({length:27},(_,i)=>i)
near(align(checker,3,3,.5)[0],6)
near(align(checker,3,3,.5)[12],12)
const raw=pfm({w:3,h:3,rgb:checker}),header='PF\n3 3\n-1.0\n'
assert.equal(new TextDecoder().decode(raw.slice(0,header.length)),header)
const values=new DataView(raw.buffer,header.length)
near(values.getFloat32(0,true),18);near(values.getFloat32(4*18,true),0)
const file=archive([['frame.pfm',raw]]),zip=new DataView(await file.arrayBuffer())
assert.equal(zip.getUint32(0,true),0x04034b50)
assert.equal(zip.getUint32(file.size-22,true),0x06054b50)
assert.equal(zip.getUint16(file.size-14,true),1)

// Run the shipping WASM transport through an in-process worker adapter.
const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const tracer=engine(module),atlas=readFileSync('dist/type.bin')
function darkroom(scene){
 const subject=scene.type===9?buildSubject(scene):null
 const worker={postMessage(data){tracer.set(data.pack)}}
 return {
   scene,team:[worker],aspect:1.6,rev:0,backend:'cpu',
   geometry:subject?.static,dynamic:subject?.dynamic,
   city:scene.type===6?buildCity(scene):null,
   lock(){assert(!this.exporting);this.exporting=true},
   unlock(){this.exporting=false},
   syncWorld(w,geo,dynamic){
     tracer.upload(geo?.source||geo,dynamic,atlas)
     if(geo?.traversal)tracer.setTraversal(geo.source.length,geo.traversal)
   },
   request(w,m){return {pixels:tracer.batch(m.w,m.h,m.y,m.rows,m.sample,m.batch)}}
 }
}
const room=darkroom(macro)
const shoot=async (r,p,signal=new AbortController().signal)=>{
 const before=structuredClone(r.scene)
 let updates=0
 const result=await shootSequence(r,saveFrame(r.scene),p,signal,()=>updates++,()=>{})
 assert(updates>0&&!r.exporting);assert.deepEqual(before,r.scene)
 assert(result.rgb.every(Number.isFinite)&&result.rgb.some(v=>v>.01))
 return result
}
const first=await shoot(room,settings)
assert.deepEqual(first.rgb,(await shoot(room,settings)).rgb)
assert.notDeepEqual(first.rgb,(await shoot(room,{...settings,mode:'motion'})).rgb)
const rawCopy=first.rgb.slice()
const proof=ev=>grade(first,{...macro,ev},new Uint8ClampedArray(first.w*first.h*4))
assert.notDeepEqual(proof(0),proof(-1))
assert.deepEqual(first.rgb,rawCopy)
const abort=new AbortController()
await assert.rejects(shootSequence(room,macro,settings,abort.signal,()=>abort.abort(),()=>{}),{name:'AbortError'})
assert(!room.exporting)
for(const kind of [0,7,10]){
 const base=saveFrame(generate(kind,9909))
 const test=darkroom(base)
 const a=await shoot(test,long)
 const b=await shoot(test,{...long,duration:.2})
 assert.notDeepEqual(a.rgb,b.rgb)
}
attach('seattle',JSON.parse(readFileSync('dist/locations/seattle.json')))
const city=darkroom(street('seattle','Seattle'))
const cityFirst=await shoot(city,long)
assert.deepEqual(cityFirst.rgb,(await shoot(city,long)).rgb)
console.log('Sequence optics, frozen focus stack, advancing simulations, linear grading, export, replay and cancellation passed.')
