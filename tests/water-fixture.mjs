import {object,generate} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {saveFrame} from '../dist/drape.js'
import {syntheticTile} from '../dist/pin-terrain.js'

// Keep the phase of the surface and the depth-dependent return observable
// in both parity runners. No mock tap or GPU-specific packing.
export const waterCases=['pool', 'pulse', 'basin', 'lamp', 'marine', 'flash']
export function waterSetup(id){
 if(id==='flash'){
   const scene=saveFrame(generate(10,8322))
   return {scene:{...scene,shutter:.125,echo:2,pitch:.26}}
 }
 if(id==='pulse'||id==='pool'){
   return {scene:{...generate(4,1558),wind:id==='pulse'?.08:1.15,shutter:.012,
     poolDepth:.19,time:2.14,ripples:id==='pulse'?[[.131,.16,1.8,1.3]]:[]}}
 }
 const key='water-'+id,home={lat:43.25,lon:-141.4,biome:'sea'}
 const water=[['lake',[-12,-12,12,-12,12,12,-12,12]]]
 attach(key,id==='marine'?syntheticTile({home,seed:8322}):{lat:47,lon:-122,green:[],buildings:[],roads:[],water})
 const scene=Object.assign(street(key,id,'2026-06-14',13,0,false),{target:[0,1,0],distance:0,
   pitch:.74,yaw:0,alt:.345,az:.97,people:0,traffic:0,wildlife:0,seed:8322,lens:42,wind:.36,
   time:2.16,shutter:.008,weather:.08,rain:.19,waves:1})
 if(id==='marine')Object.assign(scene,{target:[0,1.65,0],pitch:.09,alt:.115,az:.34,wind:.68})
 else{
   const lamp={...object(0,-.61,1.54,.24,1,'Porcelain',-.28),glowPower:id==='lamp'?2.3:0}
   scene.objects=[lamp,object(-.32,.08,1.22,.13,0,'Gold',0)]
   scene.ripples=[[.117,1.13,1.82,1.21]]
 }
 return {scene,city:buildCity(scene)}
}
