// Whoever crosses fresh snow leaves steps in it, one after another, and only as many as people came.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=Object.assign(street('tokyo','Shibuya','2026-01-14',12),{forecast:0,past:undefined,rain:0,wind:0,time:0,target:[0,1.6,0],pitch:1.35,yaw:0})
const e=engine(new WebAssembly.Module(read(process.env.WEATHER_WASM||'dist/lens.wasm'))),W=192,H=128
// A pavement of 20 metres and nothing on it.
e.upload(tree([[0,0,0,7,10,.04,10,1,0,.5,90,0,0,0,0,1]]),tree([]))
const render=(feet,depth=.12)=>{const a=pack(s);a.set([depth,.85,0,feet],2202);e.set(a);return e.batch(W,H,0,H,0,4).slice()}
const none=render(0),differ=a=>{let n=0;for(let i=0;i<W*H;i++)if([0,1,2].some(c=>Math.abs(a[3*i+c]-none[3*i+c])>.02*none[3*i+c]))n++;return n/(W*H)}
const few=differ(render(.2)),many=differ(render(.6))
assert(none.every(Number.isFinite))
assert(few>.004,'a few people leave steps: '+few.toFixed(4))
assert(many>1.5*few&&many<.7,'more people leave more: '+many.toFixed(4))
assert.deepEqual(render(.2),render(.2))
console.log(`Footprints: ${(100*few).toFixed(1)} % of the snow after a few people, ${(100*many).toFixed(1)} % after many`)
