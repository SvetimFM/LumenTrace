import {addressHit} from '../dist/surface-site.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine,pack} from '../dist/world.js'
import {buildSubject} from '../dist/subjects.js'
import {limitZoom,atFocal,focalAt,focalSteps,objective,imageScale} from '../dist/zoom.js'
import {opticalReadout} from '../dist/kit.js'
import {grove,seasonStop,portalPose,gateAt,crossedGate,worldID,worldDate,validSeed} from '../dist/journey.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {linkTo,restoreLink,route} from '../dist/share.js'
import {place} from '../dist/stage.js'
import {dayOfYear,dateFor,solarChart,monthFrame} from '../dist/calendar.js'
import {pavilion,pavilionMap,nearGate} from '../dist/pavilion.js'
import {barriers,move} from '../dist/walk.js'
const base='https://example.test/'
assert.equal(focalSteps.length,2395)
for(const f of focalSteps)assert.equal(focalAt(atFocal(f)),f)
assert.equal(limitZoom(0),6);assert.equal(limitZoom(50000),2400)
assert(Math.abs((atFocal(1200)-atFocal(600))-(atFocal(24)-atFocal(12)))<1e-12)
for(const n of [NaN,Infinity,-1,0,1.1,16000001])assert(!validSeed(n))
for(const n of [1,9413,16000000])assert(validSeed(n))
assert.equal(dateFor(2024,59),'2024-02-29')
for(let n=0;n<366;n++)assert.equal(dayOfYear(dateFor(2024,n)),n)
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const key='alpine'
attach(key,generateField(key,8322))
const lake=()=>frameField(street(key,'Mirror Lake','2026-10-18',13.5,null,false),key)
let s=grove(lake())
s.seed=s.worldSeed=8322
assert.equal(worldID(s),'grove')
assert.equal(worldID(grove(lake(),'blossom')),'blossom')
assert.equal(worldDate({field:'pavilion',worldDate:seasonStop('blossom').date,date:'2026-06-14'}),'2026-04-02')
const anchor={...s,date:'2024-01-31',sunMode:0}
assert.equal(monthFrame(anchor,1).date,'2024-02-29')
assert.equal(monthFrame(anchor,2).date,'2024-03-31')
assert.equal(monthFrame(anchor,12).date,anchor.date)
for(let i=0;i<12;i++)assert(Number.isFinite(monthFrame(anchor,i).alt))
assert.equal(addressHit(s,[-1,1,1,1,0,9,0,1,0,120]).seed,addressHit({...s,ox:192},[-1,1,-191,1,0,9,0,1,0,120]).seed)
const path=solarChart(s)
assert.equal(path.length,97);assert(path.every(Number.isFinite)&&Math.min(...path)<0&&Math.max(...path)>0)
assert.equal(s.hour,13.5)
const g=buildCity(s)
for(const t of [0,6,7,9]){
 const sample=t===6?s:generate(t,7707)
 sample.optic=0
 if(t===6)e.upload(g.static,moving(s,g),readFileSync('dist/type.bin'))
 else if(t>=7){const geo=buildSubject(sample);e.upload(geo.static,geo.dynamic)}
 for(const sensor of [0,2,4])for(const mm of [6,2400])for(const f of [t===9?.1:t===7?.38:1.6,1000]){
   Object.assign(sample,{sensor,lens:mm,focus:f})
   const a=pack(sample)
   assert.equal(a[33],mm)
   if(f===1000)assert(a[35]>1e6)
   assert(Object.values(opticalReadout(sample)).every(Number.isFinite))
   assert(objective(sample)<=mm&&imageScale(sample)<=20.00001)
   e.set(a)
   const frame=e.batch(24,16,0,16,0,2)
   assert(frame.every(v=>Number.isFinite(v)&&v>=0))
   const url=new URL(linkTo(sample,base))
   const restored=restoreLink(t===6?lake():generate(t,7707),url.hash)
   assert.equal(restored.lens,mm);assert.equal(restored.sensor,sensor)
   if(t===6){assert.equal(url.searchParams.get('spot'),'grove');assert.equal(url.searchParams.get('linkSeed'),'8322')}
 }
}
s=grove(lake(),'blossom')
s.rate=.25
const o=Object.assign(place(s,800,600),{form:7,gate:0,glowPower:2.8})
portalPose(s,o)
assert.equal(gateAt(s,800,600,400,300,[-2]),o)
assert.equal(gateAt(s,800,600,400,300,[7,1]),null)
assert.equal(gateAt(s,800,600,15,10,[-2]),null)
const p=Object.assign(place(s,800,600),{form:4,text:'СВЕТ',glowPower:1.625})
for(const includeText of [true,false]){
 const url=new URL(linkTo(s,base,{includeText})),r=restoreLink(lake(),url.hash)
 assert.equal(route(url.search,'alpine').date,s.date)
 assert.equal(r.objects[0].gate,0);assert.equal(r.objects[0].glowPower,2.8)
 assert.equal(r.rate,.25)
 assert.equal(r.objects[1].text===p.text,includeText)
}
const pos=d=>[o.x+Math.sin(o.angle)*d,o.y,o.z+Math.cos(o.angle)*d]
s.target=pos(.1)
assert.equal(crossedGate(s,pos(-.1)),o)
assert.equal(crossedGate(s,pos(.3)),null)
s.ox=576;o.x-=576
const link=new URL(linkTo(s,base))
assert.equal(route(link.search,'alpine').ox,576)
assert.equal(restoreLink(lake(),link.hash).objects[0].gate,0)
const map=attach('pavilion',pavilionMap(6)),hall=pavilion(street('pavilion','The Pavilion'))
const grid=barriers(buildCity(hall).static)
for(const gate of map.gates){
 const camera=[gate.x*.8,1.66,gate.z*.8]
 move(grid,camera,gate.x*.2,gate.z*.2)
 assert.equal(nearGate(camera[0],camera[2],map),gate.i)
}
console.log('Zoom round-trips, finite frames, leap year, solar path, portal occlusion and traversal, text privacy, streamed links and 18 Pavilion approaches passed.')
