import {cityLimit,treeWords} from '../dist/budget.js'
import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,pack,formats,glass,filmScale,develop} from '../dist/world.js'
import {spots,sunlight,project,unproject,zone} from '../dist/mapdata.js'
import {street,attach,buildCity,moving,wander} from '../dist/streets.js'
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
e.upload(null,null,read('dist/type.bin'))
function render(s,w=96,h=54) {
  e.set(pack(s))
  e.render(w,h,0,h,0,1)
  const f=e.pixels.slice(0,w*h*3)
  assert(f.every(v=>v>=0&&Number.isFinite(v)), 'Invalid radiance')
  assert(f.some(v=>v>.01), 'Frame is dark')
  return f
}
for(const [name,key,lat,lon,hour] of spots){
  const [x,y]=unproject(...project(lat,lon))
  assert(Math.hypot(x-lat,y-lon)<1e-8)
  const g=attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
  assert.equal(g.lat,lat);assert.equal(g.lon,lon)
  const s=street(key,name,'2026-06-14',hour)
  assert.notEqual(zone(lat,lon),'UTC');assert(Number.isFinite(s.az+s.alt))
  assert.deepEqual(wander(s,772),wander(s,772));assert.notDeepEqual(wander(s,772),wander(s,773))
  const a=buildCity(s),b=moving(s,a)
  assert(a.static[0]>64&&a.static.length<=treeWords(cityLimit))
  checkActors(b)
  assert.deepEqual(b,moving(s,a))
  if(b.length>4)assert.notDeepEqual(b,moving({...s,time:18.1},a))
   // With nobody about, no animal either, only the doors of the nearest rooms can move, and the train below.
   assert.equal(moving({...s,people:0,traffic:0},{...a,rooms:[],station:null,roosts:null,habitat:null}).length,4)
  e.upload(a.static,b)
  let first=render(s)
  assert.deepEqual(first,render(s))
  const noon={...s,hour:12}
  sunlight(noon)
  assert.notDeepEqual(first,render(noon))
  assert.notDeepEqual(first,render({...s,rain:s.rain>.5?0:1}))
  assert.notDeepEqual(first,render({...s,sensor:1}))
  assert.deepEqual(street(key,name,s.date,hour,null,false).target.filter((_,i)=>i!==1),[0,0])
  if(key==='tokyo'){
    let fast={...s,time:18},slow={...fast,shutter:1}
    e.upload(null,moving(fast,a));const sharp=render(fast)
    e.upload(null,moving(slow,a));assert.notDeepEqual(sharp,render(slow))
    assert.equal(e.pick(48,42,96,54)[0],-4)
  }
  console.log(name,'ok',a.static[0],'nodes',b[0],'moving nodes')
}
const equator={lat:0,lon:0,date:'2026-03-20',hour:12}
sunlight(equator);assert(equator.alt>1.52)
const sea={lat:47.61,lon:-122.33,date:'2026-01-14',hour:12}
sunlight(sea);assert.equal(sea.offset,-8)
sea.date='2026-07-14';sunlight(sea);assert.equal(sea.offset,-7)
for(let sensor=0;sensor<formats.length;sensor++) {
  const s={...generate(),sensor,iso:1600}
  assert.equal(filmScale(s,360,240),filmScale(s,240,360))
  for(let optic=0;optic<glass.length;optic++){
    s.optic=optic;s.lens=glass[optic][1]||32;s.stop=5.6;s.focus=3.5
    const f=render(s,72,48),portrait=render(s,48,72)
    if(optic===4&&sensor===0)assert.equal(f[0],0)
    const img=new Uint8ClampedArray(72*48*4)
    develop(img,portrait,48,72,1,s)
    if(sensor===5)for(let i=0;i<img.length;i+=4)assert(img[i]===img[i+1]&&img[i]===img[i+2])
  }
}
console.log('Projection, solar time, motion, daylight, wet surfaces, 36 sensor/lens combinations in both orientations passed.')

const uniform=new Float32Array(120*72*3).fill(.09)
function flatField(sensor,iso){
  const data=new Uint8ClampedArray(120*72*4)
  develop(data,uniform,120,72,1,{...generate(),sensor,iso})
  const samples=[]
  for(let i=0;i<120*72;i++)if(i%120>=54&&i%120<=66&&Math.abs(Math.floor(i/120)-36)<=6)samples.push(data[i*4+1])
  const avg=samples.reduce((a,b)=>a+b)/samples.length
  return Math.sqrt(samples.reduce((a,v)=>a+(v-avg)**2,0)/samples.length)
}
assert(flatField(3,1600)>flatField(0,1600)*1.5)
assert(flatField(0,3200)>flatField(0,100)*1.5)
console.log('Flat-field noise increases with sensitivity and decreases with pixel area.')
