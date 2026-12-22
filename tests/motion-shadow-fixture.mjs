// A canopy is above and behind a down-facing camera. It can only
// affect these rays by occluding the sun. Sample an odd-sized grid's
// central green pixel. The still blocks about 74% of its light.
import assert from 'node:assert/strict'
import {street,attach,tree} from '../dist/streets.js'
import {pack} from '../dist/world.js'
export async function movingShadow(pixel){
 attach('shadow',{lat:47.6,lon:-122.3,roads:[],buildings:[]})
 const s=Object.assign(street('shadow','Test'),{az:Math.PI,alt:Math.PI/4,sunMode:6,power:1,
   target:[0,.75,0],pitch:Math.PI/2,yaw:0,focus:.75,stop:16,lens:60,rain:0,weather:0,shutter:0,bounces:0})
 const ratios=[]
 for(const w of [63,799,801]){
   const value=mask=>pixel(s,pack(s),tree(mask?[[0,2,-2,7,.75,.1,.75,1,0,0,95,0,0,0,0,0]]:[]),tree([]),w,27)
   const bare=await value(false),cover=await value(true)
   assert(Number.isFinite(bare)&&bare>0&&cover>=0)
   ratios.push(cover/bare)
 }
 console.log('Moving shadow 63 / 799 / 801',ratios)
 assert(ratios.every(r=>r>.18&&r<.36),'off-camera shade disappeared from a moving grid')
 assert(Math.abs(ratios[1]-ratios[2])<.002)
 return ratios
}
