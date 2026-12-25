import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {conditions} from '../dist/weather.js'
import {linkTo,restoreLink} from '../dist/share.js'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=Object.assign(street('tokyo','Shibuya','2026-06-14',14),{
  forecast:0,past:undefined,rain:0,weather:0,wind:1.2,time:12.25,weatherStrength:.9,target:[0,1.6,0],pitch:0,yaw:0
})
const off=pack(s)
assert.equal(off[60],0)
for(const forecast of [1,2,3,4,5,6]){
  const sky={...s,forecast}
  const copy=restoreLink(s,new URL(linkTo(sky,'https://example.org')).hash)
  assert.equal(copy.forecast,forecast)
  assert.equal(copy.weatherStrength,sky.weatherStrength)
  const a=conditions(sky)
  assert(a.haze>0&&a.haze<=1)
  if(forecast===4){
    // It comes and goes: within ten minutes there is a shower, and there is a gap.
    const falls=Array.from({length:60},(_,i)=>conditions({...sky,time:10*i}).fall)
    assert(Math.min(...falls)===0&&Math.max(...falls)>.3)
  }else assert.equal(Math.sign(a.fall),[0,0,1,-1,1,1,0][forecast])
  assert.deepEqual(pack({...sky,weatherStrength:0}),off)
  assert.deepEqual(pack(copy).slice(60,63),pack(sky).slice(60,63))
}
const e=engine(new WebAssembly.Module(read(process.env.WEATHER_WASM||'dist/lens.wasm')))
e.upload(tree([]),tree([]))
const render=a=>{e.set(a);return e.batch(144,96,0,96,0,2).slice()}
for(const forecast of [2,3]){
  const params=pack({...s,forecast})
  const dry=params.slice();dry[60]=0 // same sky, isolate the precipitation
  const rainy=render(params),clear=render(dry)
  const hits=rainy.filter((v,i)=>Math.abs(v-clear[i])>.005).length
  assert(rainy.every(Number.isFinite)&&hits>36&&hits<rainy.length*.5)
  const later=render(pack({...s,forecast,time:13}))
  assert.notDeepEqual(rainy,later)
  assert.deepEqual(rainy,render(params))
  console.log(forecast===2?'Rain':'Snow',hits,'changed film channels and deterministic replay')
}
// A wall 15 cm in front of the camera clips every visible fall layer.
e.upload(tree([[0,1.6,.15,7,2,2,.01,1,0,.5,90,0,0,0,0,1]]),tree([]))
const snow=pack({...s,forecast:3}),dry=snow.slice()
dry[60]=0
assert.deepEqual(render(snow),render(dry))
