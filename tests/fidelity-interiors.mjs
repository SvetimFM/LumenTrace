// Keep the Sun fixed to isolate emitted light in a test facade. Compare
// physical bays through the real lens.wasm path, including a tile handoff.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,tree} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'

const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
attach('interiors', {lat:47.6,lon:-122.34,roads:[],buildings:[]})
const s=street('interiors','Seattle','2026-06-12',19,0,false)
Object.assign(s,{seed:47611,alt:-.35,wind:0,rain:0,weather:0,fill:0,neon:1,stop:16,focus:24,lens:22,pitch:0})
const width=256,height=108
function frame(hour,date=s.date,ox=0,time=0,center=0){
 e.upload(tree([[center-ox,20,24,1,65,20,.105,1,0,.539,1,0,0,0,0,1]]),tree([]))
 e.set(pack({...s,hour,date,time,ox,target:[-ox,8.7,0]}))
 e.render(width,height,0,height,0,0)
 return e.pixels.slice(0,width*height*3)
}
const mean=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(x-(b?.[i]||0)),0)/a.length
const dusk=frame(20),sleep=frame(3.1),night=frame(23)
console.log('Occupied facade · 20h, 23h, 03h',mean(dusk),mean(night),mean(sleep),'tile error',mean(dusk,frame(20,s.date,192)))
assert(mean(dusk)>mean(night)&&mean(night)>mean(sleep))
assert(mean(dusk,frame(20,s.date,192))<.0001)
assert(mean(dusk,frame(20,s.date,0,0,4))<.0001)
assert(mean(frame(8),frame(8,'2026-06-13'))>.02,'Saturday morning schedules differ from Friday')
assert(mean(night,frame(23,'2026-06-13'))>.0001)
assert(mean(night,frame(22.5,s.date,0,1800))<.00001)
assert(mean(frame(24),frame(0,'2026-06-13'))<.00001)
assert(mean(frame(3),frame(2.99999))<.0001)
assert(mean(frame(18),frame(18.0001))<.0005)
assert(mean(frame(18),frame(19))>.002)
console.log('Shifted tile and shell, daily routines, elapsed clock, midnight and closing continuity passed.')
