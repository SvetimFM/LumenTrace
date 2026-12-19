// Both the planet's chart and district geometry derive each building's
// material and missing height from its absolute half-metre grid address.
// Return the advanced random stream so later façade details stay stable.
import {rng} from './world.js?v=217fbe275e73'

export function buildingRegion(city,lon){
 return city==='nyc'?1:city==='paris'||city==='venice'?2:city==='tokyo'||(lon>120&&lon<143)?3:0
}

export function lotStyle(seed,region,ax,az,height,base,tone){
 const random=rng((seed^Math.imul(ax,2246822519)^Math.imul(az,3266489917))>>>0)
 random();random()
 const paint=tone??random(),theme=Math.floor(7*random())
 if(height<=0)height=region===2?9+9*random():7+random()*(region===1?47:region===3?18:8)
 return {height:Math.max(height,base+2),paint,theme,random}
}

export function flightLots(buildings,seed,city,lon,ox=0,oz=0){
 const region=buildingRegion(city,lon)
 return buildings.map(([h,p,base=0,tone])=>{
   let x=0,z=0
   for(let j=0;j<p.length;j+=2){x+=p[j];z+=p[j+1]}
   const ax=Math.round((x*(2/p.length)+ox)*2),az=Math.round((z*(2/p.length)+oz)*2)
   const {height,paint,theme}=lotStyle(seed,region,ax,az,h,base,tone)
   return [height,p,base,paint,theme]
 }).sort((a,b)=>a[0]-b[0])
}
