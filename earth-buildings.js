// Both the planet's chart and district geometry derive each building's
// material and missing height from its absolute half-metre grid address.
// Return the advanced random stream so later façade details stay stable.
import {rng} from './world.js?v=e4181a4310c5'
import {substances,substanceId} from './substance.js?v=e4181a4310c5'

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

// Eight bits a channel, as mappers write it, and the light it sends back. The
// whitest wall that is painted returns four fifths. Weather leaves no pure
// colours outside: what lies beyond the strength of brick and copper is drawn
// back towards it.
const plain=c=>[c>>16&255,c>>8&255,c&255].map(v=>{v/=255;return .8*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)})
export const rgbOf=c=>{
 const rgb=plain(c)
 const most=Math.max(...rgb),pure=most?1-Math.min(...rgb)/most:0,share=pure>.5?(.5+.6*(pure-.5))/pure:1
 return rgb.map(v=>most-(most-v)*share)
}
// Stone, brick, tiles and bare metal keep most of the colour that they have by
// nature, as it was measured. A mapper takes the blue of the sky on a roof of
// slate for its own, and a red from a list for that of old tiles. What is far
// from it is paint: a white house of brick is white.
const bare=new Set('brick-red brick-brown brick-stock concrete-cast concrete-block limestone sandstone brownstone granite-grey granite-red marble-white marble-dark travertine slate-cladding zinc lead aluminium stainless-steel corten copper-patina pantile plain-tile concrete-tile slate-roof bitumen roof-gravel thatch'.split(' ').map(substanceId))
export function inkOf(c,id){
 if(!bare.has(id))return rgbOf(c)
 const own=substances[id].rgb.map(Math.sqrt),k=Math.max(0,Math.min(1,2-4*Math.hypot(...plain(c).map((v,i)=>Math.sqrt(v)-own[i])))),share=.6*k*k*(3-2*k)
 return (share>0?plain(c):rgbOf(c)).map((v,i)=>((1-share)*Math.sqrt(v)+share*own[i])**2)
}
// What a roof looks like from above, eight bits a channel. A mapped building
// has its cover and maybe its colour, others show the tone of their lot.
const code=rgb=>rgb.reduce((n,v)=>n*256+Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)),0)
export function roofInk(f){
 if(f?.roofMaterial==null)return null
 if(f.roofColour!=null)return code(inkOf(f.roofColour,f.roofMaterial))
 return code(substances[f.roofMaterial].rgb)
}
export function flightLots(buildings,seed,city,lon,ox=0,oz=0){
 const region=buildingRegion(city,lon)
 return buildings.map(([h,p,base=0,tone,,f])=>{
   let x=0,z=0
   for(let j=0;j<p.length;j+=2){x+=p[j];z+=p[j+1]}
   const ax=Math.round((x*(2/p.length)+ox)*2),az=Math.round((z*(2/p.length)+oz)*2)
   const {height,paint,theme}=lotStyle(seed,region,ax,az,h,base,tone)
   return [f?h:height,p,base,paint,theme,roofInk(f)]
 }).sort((a,b)=>a[0]-b[0])
}
