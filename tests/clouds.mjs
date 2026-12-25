// The clouds over a street: how much of the sky they cover, what falls out of them, and
// whether they stand where the air says. Straight up through the real kernel, no city.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {cloudsOf,packClouds,cloudSlots} from '../dist/clouds.js'
import {conditions} from '../dist/weather.js'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const base=Object.assign(street('tokyo','Shibuya','2026-06-14',12),{rain:0,forecast:0,time:3,yaw:.4,pitch:-1.2,lens:16,target:[0,1.6,0],stop:16,ev:0})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')));lens.upload(tree([]),tree([]))
const w=96,h=64
function look(s,edit){
 const a=pack(s);packClouds(a,s);a[60]=0;edit?.(a);lens.set(a)
 return lens.batch(w,h,0,h,0,1).slice()
}
const none=a=>{a[cloudSlots]=0}
// The share of the pixels that a cloud changes, over several parts of the noise.
function covered(clouds,scene={}){
 let hit=0,all=0
 for(let i=0;i<8;i++){
   const s={...base,...scene,clouds,yaw:.8*i,time:300*i},a=look(s),b=look(s,none)
   for(let j=0;j<a.length;j+=3){all++;hit+=Math.abs(a[j]-b[j])+Math.abs(a[j+2]-b[j+2])>.04*(b[j]+b[j+2])}
 }
 return hit/all
}
// Observers count eighths of the sky, and one eighth is what two of them differ by.
const asked=[.1,.3,.5,.7,.95],found=asked.map(cover=>covered({cover}))
console.log('covered',asked.map((c,i)=>c+' '+found[i].toFixed(2)).join(', '))
for(const [i,c] of asked.entries())assert(Math.abs(found[i]-c)<.125,`a sky of ${c} shows ${found[i].toFixed(2)}`)

// Steady rain and snow fall out of a closed grey layer, whatever the day was like before.
const blue=p=>{let r=0,b=0;for(let i=0;i<p.length;i+=3){r+=p[i];b+=p[i+2]}return b/r}
const open=blue(look({...base,clouds:{cover:.01}}))
for(const [name,scene] of [['rain',{forecast:2}],['snow',{forecast:3}],['mist',{forecast:1,weatherStrength:1}]]){
 const s={...base,...scene},c=cloudsOf(s),share=covered(undefined,scene),b=blue(look(s))
 assert(share>.985,`${name} falls out of a sky that is ${share.toFixed(3)} closed`)
 assert(b<1.25&&b<.75*open,`${name}: a blue sky (${b.toFixed(2)}, the clear one ${open.toFixed(2)})`)
 assert(c.veil>.5,name+' leaves the sun its shadows')
 assert(c.base<1100,name+' comes from a low cloud')
}
// No rain is asked for where no cloud can rain, on any day of a year.
for(let d=0;d<365;d++)for(const scene of [{},{rain:.3},{rain:1},{forecast:2},{forecast:4}]){
 const s={...base,...scene,date:new Date(Date.UTC(2026,0,1+d)).toISOString().slice(0,10)},sky=conditions(s),c=cloudsOf(s,sky)
 if(Math.abs(sky.fall)>.1)assert(c.cover>.5&&c.depth>700&&/nimb/.test(c.kind),s.date+' rains out of '+c.kind)
 assert(c.base>=100&&c.base<4000&&c.cover>=0&&c.cover<=1)
}
console.log('Clouds cover what was asked for, and rain falls only out of those that can.')
