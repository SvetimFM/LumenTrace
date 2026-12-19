import {instant,localClock,sunlightVector,pins,chartAt,chartRadius,pinAt,chartOffset} from './earth-navigation.js?v=85795f56c66f'
export {orbitView,sunlightVector} from './earth-navigation.js?v=85795f56c66f'
export {pier as surface} from './continuum.js?v=85795f56c66f'
import {coasts} from './earth-coast.js?v=85795f56c66f'
import {universe} from './continuum.js?v=85795f56c66f'
import {locationFrame} from './roam.js?v=85795f56c66f'
import {rng} from './world.js?v=85795f56c66f'

const {hypot,max,min}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export function clouds(s){
 const drift=((s.time||0)*(.05+(s.wind||0))*.0008)%512
 return {time:s.time,wind:s.wind,weather:s.weather,phase:rng(s.seed)()*300+(instant(s)/864e5%32)*.7+drift,amount:clamp(s.weather+.12*(s.rain||0))}
}
// Low altitude and landing share the same in-memory map request. Keep
// identifiers passed to the film workers independent of private coordinates.
function sameSite(a,b){
 return a&&b&&a.chart===b.chart&&(a.chart!=='terrain'||
   a.pin.lat===b.pin.lat&&a.pin.lon===b.pin.lon&&a.remote===b.remote)
}
export async function earthScene(source,signal,redraw=()=>{},resolve){
 const {localSite,...s}=source
 const atlas=await coasts()
 signal.throwIfAborted()
 const cache=new Map(),utc=instant(s)
 let pending,active,failed,lastView,loading
 function returning(pin){
   return localSite?.map&&Math.abs(pin.lat-s.lat)<1e-7&&Math.abs(pin.lon-s.lon)<1e-7
 }
 async function load(request){
   pending=request
   const {chart,pin,remote}=request,custom=chart==='terrain'
   const valid=()=>!signal.aborted&&pending===request
   const point=custom?pin:pins.find(p=>p.city===chart)
   const clock=localClock(utc,point)
   const match=returning(pin)&&localSite.match
   const world=match?.world||locationFrame(universe(s.seed,{...s,...clock}),custom?null:chart,point.lat,point.lon)
   function install(map,home=null,preview=false){
     if(!valid())return
     const settings={lat:point.lat,lon:point.lon,...clock,seed:world.seed,rootSeed:custom?world.seed:s.seed}
     const assets={atlas,chart:{map,settings,custom,synthetic:!!home}}
     active={...request,map,home,world,assets,edits:match?.edits}
     if(!preview)pending=null
     redraw()
   }
   try{
     if(match){install(localSite.map,localSite.home);return}
     if(custom){
       // On ascent the mapped tile may be rebased. Keep its own datum,
       // its procedural seed and every surveyed feature, even offline.
       if(returning(pin)){
         world.seed=localSite.seed
         install(localSite.map,localSite.home)
         return
       }
       // Start the map job first. While the district worker waits for
       // network I/O it can build the provisional terrain. Cached maps
       // win immediately and bypass the provisional build entirely.
       const {resolvePin,resolveTerrain,cachedPin}=await import('./stream.js?v=85795f56c66f')
       if(!valid())return
       const lookup=remote?resolve||resolvePin:cachedPin
       const upgrade=lookup(pin.lat,pin.lon)?.then(map=>{
         if(map)install(map)
       },()=>{})
       const {biomeAt}=await import('./pin-terrain.js?v=85795f56c66f')
       if(!valid())return
       const home={...pin,biome:await biomeAt(pin.lat,pin.lon)}
       if(!valid())return
       install(await resolveTerrain(home,world.seed),home,!!upgrade)
       await upgrade
       if(valid())pending=null
     }else{
       if(!cache.has(chart)){
         const asset=new URL('./locations/'+chart+'.json',import.meta.url)
         cache.set(chart,fetch(asset,{signal}).then(r=>r.json()))
       }
       install(await cache.get(chart))
     }
   }catch(e){
     if(!valid())return
     failed=request;pending=null
     if(!custom)console.warn('Local chart unavailable',chart,e)
     redraw()
   }
 }
 return {
 get loadingChart(){return !!pending&&!sameSite(pending,active)},
 get localCoverage(){
   if(lastView?.chart!=='terrain'||!sameSite(active,lastView))return null
   return active.home?'Simulated':active.map.noMap?'Elevation':'Local map'
 },
 // Preserve the optical axis after a short pan. Beyond the safe central
 // part of this tile the eye itself becomes the next landing point.
 get landingOffset(){
   return lastView?.chart==='terrain'&&lastView.distance<.13?lastView.centre:null
 },
 film(){
   const {chart}=lastView,custom=chart==='terrain',ready=sameSite(active,lastView)
   const chartState=!chart?0:ready?(custom?3:2):custom?0:1
   let district=null
   const [, ,f,h]=lastView.camera
   if(ready&&h<4&&lastView.distance<.68+h*hypot(lastView.width,lastView.height)/(2*f)){
     const {map,home,world}=active
     district={key:chart,map,home,world,edits:active.edits??(custom?null:s.districts?.[chart])}
   }
   return {view:lastView,chartState,district,assets:ready?active.assets:{atlas},sun:sunlightVector(s),clouds:clouds(s),key:rng(s.seed)()*119}
 },
 // A shot cannot use yesterday's chart while its own map is loading.
 // Offline camera paths may reuse cached tiles, but never initiate a
 // separate map-provider request for every point along a flight.
 async filmAt(view,stop){
   stop.throwIfAborted()
   this.prepare(view,false)
   if(pending){
     let cancel
     try{
       await Promise.race([loading,new Promise((_,reject)=>{
         cancel=()=>reject(stop.reason)
         stop.addEventListener('abort',cancel,{once:true})
       })])
     }finally{stop.removeEventListener('abort',cancel)}
   }
   stop.throwIfAborted()
   return this.film()
 },
 prepare(view,selected=false){
   const {camera:[,,f,h],width,height,pin,eye}=view
   // A film can own an exact ground tile, including rebased custom pins.
   // Keep its east/north origin at the handoff instead of resolving again.
   const match=returning(pin)&&localSite.match
   if(match&&h<4){
     const {chart,centre}=match
     view={...view,chart,centre,distance:hypot(...centre),remote:false}
   }else if(h<2&&!pinAt(pin.lat,pin.lon)?.city&&chartAt(pin.lat,pin.lon).distance>=chartRadius){
     const origin=returning(pin)?localSite.map:pin
     const centre=chartOffset(origin.lat,origin.lon,eye.lat,eye.lon)
     const distance=hypot(...centre)
     if(distance<.62+h*max(width,height)/f)view={...view,chart:'terrain',centre,distance,remote:selected&&!returning(pin)}
   }
   const {chart,distance}=view,custom=chart==='terrain'
   if(chart&&distance<8&&h<18){
     view.groundSeed=match||custom&&returning(pin)?localSite.seed:locationFrame(universe(s.seed,s),custom?null:chart,pin.lat,pin.lon).seed
   }
   lastView=view
   const near=h<4&&distance<1+h*max(width,height)/f
   if(pending&&(!chart||!near||!sameSite(pending,view))){
     // Do not strand an unfinished preview after a brief zoom out.
     if(sameSite(pending,active))active=null
     pending=null
   }
   if(chart&&near&&!sameSite(active,view)&&!pending&&!sameSite(failed,view))loading=load({chart,pin,remote:view.remote})
   return !custom&&near&&sameSite(active,view)?chart:null
 }}
}
