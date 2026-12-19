import {instant,localClock,sunlightVector,pins,chartAt,chartRadius,pinAt,chartOffset} from './earth-navigation.js?v=40ca1b4d972e'
export {orbitView,sunlightVector} from './earth-navigation.js?v=40ca1b4d972e'
export {pier as surface} from './continuum.js?v=40ca1b4d972e'
import {coasts} from './earth-coast.js?v=40ca1b4d972e'
import {universe} from './continuum.js?v=40ca1b4d972e'
import {locationFrame} from './roam.js?v=40ca1b4d972e'
import {rng} from './world.js?v=40ca1b4d972e'

const {hypot,max,min}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export function clouds(s){
 const drift=((s.time||0)*(.05+(s.wind||0))*.0008)%512
 return {time:s.time,wind:s.wind,weather:s.weather,phase:rng(s.seed)()*300+(instant(s)/864e5%32)*.7+drift,amount:clamp(s.weather+.12*(s.rain||0))}
}
// Only request a local OSM patch when it is in view. Obsolete loads can
// finish in any order but only the latest active district may update the map.
export async function earthScene(s,signal,redraw=()=>{}){
 const atlas=await coasts()
 signal.throwIfAborted()
 const assets={atlas,chart:null}
 const cache=new Map()
 const utc=instant(s)
 let loading=null,active=null,failed=null,lastView,sourceMap,home,clock
 async function load(city,point){
   loading=city
   try{
     if(point){
       const {biomeAt,syntheticTile}=await import('./pin-terrain.js?v=40ca1b4d972e')
       const {lat,lon}=point
       const biome=await biomeAt(lat,lon)
       if(signal.aborted||loading!==city)return
       const seed=locationFrame(universe(s.seed,s),null,lat,lon).seed
       const g=syntheticTile({home:{...point,biome},seed})
       sourceMap=g;home={...point,biome};clock=localClock(utc,point)
       assets.chart={map:g,synthetic:true,settings:{...point,...clock,seed}}
     }else{
       if(!cache.has(city)){
         const asset=new URL('./locations/'+city+'.json',import.meta.url)
         cache.set(city,fetch(asset,{signal}).then(r=>r.json()))
       }
       const g=await cache.get(city)
       if(signal.aborted||loading!==city)return
       const pin=pins.find(p=>p.city===city)
       sourceMap=g;home=null;clock=localClock(utc,pin)
       assets.chart={map:g,settings:{...s,districts:undefined,lat:pin.lat,lon:pin.lon,...clock}}
     }
     active=city
   }catch(e){
     if(signal.aborted||loading!==city)return
     console.warn('Local chart unavailable',city,e);failed=city
   }
   loading=null;redraw()
 }
 return {
 get loadingChart(){return !!loading},
 film(){
   const {chart,synthetic}=lastView
   const chartState=!chart?0:chart===active?(synthetic?3:2):synthetic?0:1
   let district=null
   const [, ,f,h]=lastView.camera
   if(chartState>=2&&h<4&&lastView.distance<.68+h*Math.hypot(lastView.width,lastView.height)/(2*f)){
     const point=home||pins.find(p=>p.city===chart)
     const props={...s,...clock}
     const world=locationFrame(universe(s.seed,props),home?null:chart,point.lat,point.lon)
     const key=home?'terrain':chart
     district={key,map:sourceMap,home,world,edits:home?null:s.districts?.[key]}
   }
   return {view:lastView,chartState,district,assets,sun:sunlightVector(s),clouds:clouds(s),key:rng(s.seed)()*119}
 },
 prepare(view){
   const {camera:[,,f,h],width,height,pin,eye}=view
   if(h<2&&!pinAt(pin.lat,pin.lon)?.city&&chartAt(pin.lat,pin.lon).distance>=chartRadius){
     const [dx,dy]=chartOffset(pin.lat,pin.lon,eye.lat,eye.lon)
     const distance=hypot(dx,dy)
     if(distance<.62+h*Math.max(width,height)/f){
       view={...view,synthetic:true,chart:'terrain-'+pin.lat+','+pin.lon,centre:[dx,dy],distance}
     }
   }
   const {chart,distance,synthetic}=view
   if(chart&&distance<8&&h<18){
     view.groundSeed=locationFrame(universe(s.seed,s),synthetic?null:chart,pin.lat,pin.lon).seed
   }
   const near=h<4&&distance<1+h*Math.max(width,height)/f
   if(chart&&near&&active!==chart&&failed!==chart){if(loading!==chart)load(chart,synthetic?pin:null)}
   else loading=null
   lastView=view
   return !synthetic&&active&&chart===active&&near?active:null
 }}
}
