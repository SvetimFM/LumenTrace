// The strip of the sky: what it says stands up there does, and "Show me" leads to a moment
// that has what it promises, on four places of the Earth.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {heavens} from '../dist/night.js'
import {wonders,present,sentence,moment,windOf,say,wonderOf} from '../dist/sky-panel.js'
import {street,attach} from '../dist/streets.js'
import {sunlight,spots} from '../dist/mapdata.js'
import {cloudsOf} from '../dist/clouds.js'

const deg=180/Math.PI,m=await heavens({stars:read('dist/stars.bin'),moon:read('dist/moon.bin'),milky:read('dist/milkyway.bin')})
assert.deepEqual([0,90,180,270,-90,359].map(a=>windOf(a/deg)),['north','east','south','west','west','north'])
let found=0
for(const key of ['paris','tokyo','nyc','london'].filter(k=>spots.some(p=>p[1]===k))){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key,'2026-12-24',14);sunlight(s)
 assert(sentence(s).length>10)
 for(const q of present(s))assert(q.up>0&&Number.isFinite(q.az)&&q.name,key+': '+JSON.stringify(q))
 for(const w of wonders){
   const patch=w.find(s)
   // Whoever asks for something in the sky while it rains gets a dry one, but for the rainbow.
   if(patch&&w.id!=='rainbow')assert.equal(w.find({...s,forecast:3,rain:.8}).forecast,0,w.name+' in the rain')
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
// A sentence does the same as the strip, says what it did, and leaves alone what is not about the sky.
{
 attach('paris',JSON.parse(read('dist/locations/paris.json')))
 const s=street('paris','paris','2026-12-24',22);sunlight(s)
 const world={scene:()=>s,change:f=>f(s)},ask=text=>say(world,{text})
 const seen=present(s).find(q=>q.id!=='sun')
 assert.match(await ask('where is '+seen.name+'?'),/degrees up/);assert(Math.abs(Math.atan2(Math.sin(s.yaw-seen.az),Math.cos(s.yaw-seen.az)))<1e-6)
 assert.match(await ask('look at the sun'),/below the horizon/)
 await ask('overcast');assert(cloudsOf(s).cover>.98)
 assert.match(await ask('clear sky please'),/clear/);assert(cloudsOf(s).cover<.05)
 assert.match(await ask('show me the northern lights'),/2024/);assert.equal(s.date,'2024-05-10')
 assert.match(await ask('a rainbow'),/Rainbow/);assert.equal(cloudsOf(s).bow,1)
 assert.equal(await ask('ten chairs along the street'),undefined)
}
// The lamps of the town are out for stars, meteors and northern lights, and on again for whatever comes
// next. Nobody looks for them from the platform of a station.
{
 const {attach,street}=await import('../dist/streets.js'),{stationsOf,downsOf}=await import('../dist/platforms.js'),{onPlatform}=await import('../dist/metro.js'),{readFileSync}=await import('node:fs')
 const g=attach('paris',JSON.parse(readFileSync(new URL('../dist/locations/paris.json',import.meta.url)))),downs=downsOf(g),up=street('paris','paris')
 let scene={...up};const world={scene:()=>scene,city:()=>({downs,rooms:[]})},by=id=>wonders.find(w=>w.id===id)
 for(const id of ['stars','aurora']){
   scene={...up,neon:1};const found=by(id).find(scene);assert.equal(wonderOf(world,by(id),found).neon,0,id);assert.equal(wonderOf(world,by(id),found).target,undefined)
   scene={...up,...onPlatform(downs[0]),neon:1};assert(scene.target[1]<-5);assert(wonderOf(world,by(id),found).target[1]>1,id+' seen from a platform')
 }
 for(const id of ['sunset','blue']){scene={...up,neon:0};const w=by(id);assert.equal(wonderOf(world,w,w.find(scene)).neon,1,'a dark town after the stars');scene={...up,neon:.4};assert.equal(wonderOf(world,w,w.find(scene)).neon,undefined)}
}
