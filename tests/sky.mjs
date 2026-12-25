// The strip of the sky: what it says stands up there does, and "Show me" leads to a moment
// that has what it promises, on four places of the Earth.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {heavens} from '../dist/night.js'
import {wonders,present,sentence,moment,windOf} from '../dist/sky-panel.js'
import {street,attach} from '../dist/streets.js'
import {sunlight,spots} from '../dist/mapdata.js'
import {cloudsOf} from '../dist/clouds.js'

const deg=180/Math.PI,m=await heavens({stars:read('dist/stars.bin'),moon:read('dist/moon.bin')})
assert.deepEqual([0,90,180,270,-90,359].map(a=>windOf(a/deg)),['north','east','south','west','west','north'])
let found=0
for(const key of ['paris','tokyo','nyc','london'].filter(k=>spots.some(p=>p[1]===k))){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key,'2026-12-24',14);sunlight(s)
 assert(sentence(s).length>10)
 for(const q of present(s))assert(q.up>0&&Number.isFinite(q.az)&&q.name,key+': '+JSON.stringify(q))
 for(const w of wonders){
   const patch=w.find(s)
   if(!patch){console.log(key,'has no',w.id);continue}
   found++
   const c=Object.assign({...s},patch);sunlight(c)
   const [sun,moon]=m.bodies(c),alt=c.alt*deg,look=[Math.sin(c.yaw)*Math.cos(c.pitch),-Math.sin(c.pitch),Math.cos(c.yaw)*Math.cos(c.pitch)]
   const off=d=>Math.acos(Math.min(1,look[0]*d[0]+look[1]*d[1]+look[2]*d[2]))*deg
   if(w.id==='sunset')assert(alt>0&&alt<5&&off(sun.dir)<20,key+' sunset '+alt)
   if(w.id==='blue')assert(alt<-4.5&&alt>-7.5,key+' blue hour '+alt)
   if(w.id==='stars')assert(alt<-16&&moon.seen<.02,key+' stars '+alt)
   if(w.id==='moon')assert(moon.phase>.98&&alt<-6&&off(moon.dir)<12,key+' Moon '+moon.phase+' '+off(moon.dir))
   if(w.id==='rainbow')assert(alt>4&&alt<15&&cloudsOf(c).bow===1&&off(sun.dir)>120,key+' rainbow '+alt)
   if(w.id==='halo')assert(alt>14&&off(sun.dir)<3&&cloudsOf(c).halo>.5,key+' ring '+alt)
 }
}
assert(found>=18,'only '+found+' moments were found')
console.log(found,'moments found, and each has what it promises.')
