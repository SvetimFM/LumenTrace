import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {chooseAdapter} from '../dist/gpu.js'
import {Darkroom,nativeSide} from '../dist/darkroom.js'
import {resolution,dimensions} from '../dist/exposure.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {sunAt,sunXY,aimSun,place,geometryKey,moveDepth,depthOf,moveOnScreen,setFinish} from '../dist/stage.js'
import {engine,generate,pack} from '../dist/world.js'
import {linkTo,restoreLink,route} from '../dist/share.js'

const dir='https://svetimfm.github.io/LumenTrace/'
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const city=()=>street('tokyo','Shibuya','2026-06-14',20.5)
const s=city()
for(const [mode,angle] of [[1,.3],[3,5],[4,-4],[5,-17]]){
 sunAt(s,mode)
 assert(Math.abs(s.alt*180/Math.PI-angle)<.25)
 assert(mode===1?s.hour<12:s.hour>12)
}
sunAt(s,2);assert(s.alt>1&&s.hour>10&&s.hour<14)
const high={...s,lat:78,lon:15}
assert(sunAt(high,4));assert(Number.isFinite(high.alt)&&high.alt>0)
aimSun(s,1024,450,805,120)
const [x,y,z]=sunXY(s,1024,450)
assert(Math.hypot(x-805,y-120)<1e-6&&z>0&&s.sunMode===6)
const geo=buildCity(s),obj=place(s,128,80)
e.upload(geo.static,moving(s,geo),read('dist/type.bin'));e.set(pack(s))
const hit=e.pick(64,40,128,80)
assert.equal(hit[0],0);assert(Math.abs(hit[1]-(depthOf(s,obj)-obj.r))<.002)
const key=geometryKey(s)
setFinish(obj,'Crystal');assert.equal(geometryKey(s),key)
moveDepth(s,obj,8);assert(Math.abs(depthOf(s,obj)-8)<1e-6)
moveOnScreen(s,obj,{...obj},18,-5,128,80)
assert.notEqual(geometryKey(s),key)
const lamp=place(s,128,80);lamp.gel=5;lamp.energy=4;lamp.form=2
assert.equal(pack(s)[53],1)
e.upload(null,moving(s,geo));e.set(pack(s))
const before=e.batch(128,80,0,80,0,2)
lamp.energy=0;e.set(pack(s))
const after=e.batch(128,80,0,80,0,2)
assert(before.every(Number.isFinite)&&before.reduce((v,x,i)=>v+Math.abs(x-after[i]),0)>5)
lamp.energy=4
const url=new URL(linkTo(s,dir)),r=route(url.search,'streets')
const again=restoreLink(city(),url.hash)
assert.equal(r.type,6);assert.equal(again.objects.length,2)
assert.deepEqual(again.objects.map(o=>o.material),['Crystal','Light'])
assert.equal(again.objects[1].energy,4);assert.equal(again.sunMode,6)
assert(Math.abs(again.az-s.az)<1e-5)
assert.equal(linkTo({...s,key:'private'},dir),null)
assert.equal(restoreLink(s,'#v=bad recipe'),s)
for(const type of [0,1,2,3,4,5,7,8,9,10]){
 const original=generate(type,12345)
 const link=new URL(linkTo(original,dir))
 const parsed=route(link.search,link.pathname.split('/').at(-1).split('.')[0]||'streets')
 assert.equal(parsed.type,type);assert.equal(parsed.seed,original.seed)
 const loaded=restoreLink(generate(type,12345),link.hash)
 assert.notEqual(loaded,original)
 assert.equal(loaded.type,type);assert.equal(loaded.objects.length,original.objects.length)
 assert(pack(loaded).every(Number.isFinite))
}
assert.equal(nativeSide(2048,840),2048)
assert.equal(nativeSide(1920,1080,2),3840)
for(const [w,h] of [[4096,4096],[1080,1920],[3840,2161],[8192,800],[390,844],[300,1024]]){
 const capacity=3840*2160
 const side=nativeSide(w,h,2,capacity),[a,b]=dimensions(w/h,side)
 assert(a*b<=capacity&&side<=3840)
}
let requested=[]
const g={label:'WebGPU',canPresent:true},gl={label:'WebGL 2',canPresent:true}
const adapter=await chooseAdapter({async requestAdapter(o){requested.push(o);return requested.length===1?{info:{isFallbackAdapter:true}}:g}})
assert.equal(adapter,g);assert.equal(requested[0].powerPreference,'high-performance')
await assert.rejects(chooseAdapter({async requestAdapter(){return null}}),/No usable/)
const room=Object.assign(Object.create(Darkroom.prototype),{scene:s,backend:'auto',gpu:g,cityGL:gl})
assert.equal(room.renderer(),g);g.lost=true
assert.equal(room.renderer(),gl);assert.equal(resolution(room,{}).device,gl)
assert.equal(room.renderer({type:7}),null)
g.lost=false;room.backend='gl';assert.equal(room.renderer(),gl);assert.equal(room.renderer({type:7}),g)
room.backend='cpu';assert(!room.renderer())
room.target=60;room.floor=1440;room.displaySide=2048;room.detail='detail'
room.adjust(1440,350,true);assert.equal(room.gpuSpeed,1440)
room.detail='native';room.gpuSpeed=2048;room.adjust(2048,2000,true);assert.equal(room.gpuSpeed,2048)
console.log('Sun solver, gestures, lamps, hit testing, shared scenes, device selection and native pixel limits passed.')
const {afterRain}=await import('../dist/after-rain.js')
const rain=afterRain(city())
const urlRain=new URL(linkTo(rain,dir))
assert.equal(urlRain.pathname,'/LumenTrace/after-rain.html')
assert(urlRain.href.length<2500)
const restored=restoreLink(afterRain(city()),urlRain.hash)
assert.equal(restored.objects.length,10)
assert.equal(pack(restored)[53],3)
assert.equal(restored.objects[0].material,'Crystal')
assert.equal(restored.focus,1.24)
assert.equal(restored.lens,52)
