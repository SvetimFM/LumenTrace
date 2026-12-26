import {planetOffset} from './practical.js?v=1f299a82ae99'
import {frame,instant,localClock,sunlightVector,pins,chartAt,chartRadius,pinAt,chartOffset,surfaceRay} from './earth-navigation.js?v=1f299a82ae99'
export {orbitView,sunlightVector} from './earth-navigation.js?v=1f299a82ae99'
export {pier as surface} from './continuum.js?v=1f299a82ae99'
import {coasts,earthMasks} from './earth-coast.js?v=1f299a82ae99'
import {universe,here} from './continuum.js?v=1f299a82ae99'
import {locationFrame,groundPoint} from './roam.js?v=1f299a82ae99'
import {rng,filmScale} from './world.js?v=1f299a82ae99'
import {planetCamera} from './earth-film.js?v=1f299a82ae99'
import {terrestrial} from './earth-flight.js?v=1f299a82ae99'
import {surveyed,loadSurvey,surveyWithin,onSurvey,refineSurvey,weatherTurn,measuredDeck} from './earth-survey.js?v=1f299a82ae99'
import {deviceProfile,sparing} from './device.js?v=1f299a82ae99'
import {complete} from './facts.js?v=1f299a82ae99'
import {grounded,groundFor,groundUnder,groundSeen,onGround,placeGround} from './surroundings.js?v=1f299a82ae99'
import {realAir} from './air.js?v=1f299a82ae99'
import {cloudSlots} from './clouds.js?v=1f299a82ae99'
import {conditions,deckOf} from './weather.js?v=1f299a82ae99'

const {hypot,max,min}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export function clouds(s){
 const drift=((s.time||0)*(.05+(s.wind||0))*.0008)%512
 // Slot 23 of the pose is zero for the procedural planet, otherwise
 // one plus the rotation of the measured weather in turns.
 return {time:s.time,wind:s.wind,weather:s.weather,survey:surveyed()?1+weatherTurn(s.date,s.time,s.wind):0,phase:rng(s.seed)()*300+(instant(s)/864e5%32)*.7+drift,amount:clamp(s.weather+.12*(s.rain||0))}
}
// The camera can resolve a distant shore from a street. Supply the
// identical material, weather and world basis before the first pick.
// The terrain projection uses a unit sensor height. Slot 1327 remains
// available to a physical material section on the same ray.
// ground: that of the map around the pin, which may lie above its sea.
export function installHorizon(params,pose,height,site,surveyFrame,ground){
 params.set([12,+!!site,height,+!!surveyFrame,...pose],planetOffset)
 params[1156]=max(0,-(ground?.sea??0))
 params[1157]=+!!ground?.ocean
 const deck=params[planetOffset+52]=measuredDeck(pose)
 // The satellites know how much of the sky was covered, unless somebody has chosen the weather.
 if(deck&&params[cloudSlots+12])params[cloudSlots+1]=deck+.237*params[49]
 if(surveyFrame){
   const {rotation,anchor,origin}=surveyFrame
   params.set([...rotation,...anchor,...origin],planetOffset+37)
 }
}
// The land of the wider country is some 3 MB for each point of view.
const squareSide=()=>deviceProfile().tier==='compact'?512:1024
// What a view shows at nine points: latitude, longitude and how many metres of ground a
// pixel covers there, on a film of 1,400 rows.
export function groundOf(view){
 const {width,height,camera:[,,f,h]}=view,points=[]
 for(const y of [1,3,5])for(const x of [1,3,5]){
   const ray=surfaceRay(view,x*width/6,y*height/6)
   if(!ray)continue
   // How steeply the ray comes down, on the round Earth.
   const long=hypot(...ray.d),d=ray.depth*long/1000,fall=(h*(2*6371+h)-d*d)/(2*6371*d)
   points.push([ray.point.lat,ray.point.lon,1000*d*height/(1400*f)/Math.sqrt(max(.03,fall))])
 }
 return points
}
let asked=false
export function horizon(s,aspect,params,camera=s){
 if(!terrestrial(s)||!Number.isFinite(s.lat)||!Number.isFinite(s.lon))return
 // Whoever opens a street directly has not come by way of the globe. What
 // satellites saw of its surroundings then arrives after the first picture.
 if(!asked){asked=true;loadSurvey()}
 if(realAir(s))groundUnder(s.lat,s.lon,sparing()?0:squareSide());else groundFor(s.lat,s.lon)
 const world=here(s),source={...world,seed:world.root,lat:s.lat,lon:s.lon}
 const {lat,lon}=groundPoint(s)
 const [x,y,z]=s.target
 const view={basis:frame(lat,lon),camera:[aspect/2,.5,filmScale(camera,aspect,1),y*.001],
   width:aspect,height:1,centre:[x*.001,z*.001],yaw:s.yaw,groundSeed:s.seed}
 const pose=planetCamera(view,sunlightVector(source),clouds(source),rng(source.seed)()*119,source.seed,0,aspect,1)
 installHorizon(params,pose,1,true,null,s.ground)
 params[planetOffset+52]=deckOf(conditions(s))??params[planetOffset+52]
 const ground=grounded()
 placeGround(params,groundPoint({...s,target:[0,0,0]}),ground,s.date)
 return {atlas:earthMasks(),survey:surveyed(),ground}
}
// The local BVH can cover a resolved district far above the clouds.
// Cull against its physical footprint, independently of the render grid.
// A view wider than 2,500 km integrates a 600 m map into a subpixel
// even on a 4k film. Keep the map material for those rays.
function resolvesDistrict({width,height,camera:[,,f,h]}){
 return h*Math.max(width,height)/f<2500
}
function inReach(view){
 // Ray queries are bounded to 54 km sideways. Include oblique views
 // and off-screen contributors for glass and reflected light.
 return view.distance<54
}
// Low altitude and landing share the same in-memory map request. Keep
// identifiers passed to the film workers independent of private coordinates.
function sameSite(a,b){
 return a&&b&&a.chart===b.chart&&(a.chart!=='terrain'||
   a.pin.lat===b.pin.lat&&a.pin.lon===b.pin.lon&&a.remote===b.remote)
}
// Sharpen the globe to about ten kilometres once the first view is up. A
// phone keeps the base level, and the CPU tracer always uses that one.
function refineWhenIdle(signal){
 if(typeof window==='undefined'||!navigator.gpu)return
 const {tier,memory}=deviceProfile()
 if(tier!=='desktop'||memory&&memory<8||navigator.connection?.saveData)return
 const timer=setTimeout(refineSurvey,2500)
 signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
}
export async function earthScene(source,signal,redraw=()=>{},resolve){
 const s=source,{localSite}=source
 const [atlas]=await Promise.all([coasts(),surveyWithin(3500)])
 signal.throwIfAborted()
 onSurvey(redraw,signal)
 onGround(redraw,signal)
 refineWhenIdle(signal)
 const cache=new Map()
 let pending,active,failed,lastView,loading,localChart
 function returning(pin){
   return localSite?.map&&Math.abs(pin.lat-s.lat)<1e-7&&Math.abs(pin.lon-s.lon)<1e-7
 }
 async function load(request){
   pending=request
   const {chart,pin,remote}=request,custom=chart==='terrain'
   const valid=()=>!signal.aborted&&pending===request
   const point=custom?pin:pins.find(p=>p.city===chart)
   const world=locationFrame(universe(s.seed,s),custom?null:chart,point.lat,point.lon)
   function install(map,home=null,preview=false){
     if(!valid())return
     active={...request,map,home,point,world}
     if(!preview)pending=null
     redraw()
   }
   try{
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
       const {resolvePin,resolveTerrain,cachedPin}=await import('./stream.js?v=1f299a82ae99')
       if(!valid())return
       const lookup=remote?resolve||resolvePin:cachedPin
       const upgrade=lookup(pin.lat,pin.lon)?.then(map=>{
         if(map)install(map)
       },()=>{})
       const {biomeAt}=await import('./pin-terrain.js?v=1f299a82ae99')
       if(!valid())return
       const home={...pin,biome:await biomeAt(pin.lat,pin.lon)}
       if(!valid())return
       install(await resolveTerrain(home,world.seed),home,!!upgrade)
       await upgrade
       if(valid())pending=null
     }else{
       if(!cache.has(chart)){
         const asset=new URL('./locations/'+chart+'.json?v=1f299a82ae99',import.meta.url)
         cache.set(chart,fetch(asset,{signal}).then(r=>r.json()).then(complete))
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
   // The map is static. Date and time affect its shadows, biology and
   // the simulation, never the IDs of its buildings or planting.
   if(ready){
     const {map,home,point,world}=active
     const utc=instant(s)
     if(active.utc!==utc){
       active.utc=utc
       const clock=localClock(utc,point)
       // Keep the local time zone on chart data only. A canonical
       // address contains no extra location fields.
       world.date=clock.date;world.hour=clock.hour
       const settings={lat:point.lat,lon:point.lon,...clock,seed:world.seed,rootSeed:custom?world.seed:s.seed}
       active.assets={atlas,chart:{map,settings,custom,synthetic:!!home}}
     }
   }
   let district=null
   if(ready&&inReach(lastView)&&resolvesDistrict(lastView)){
     const {map,home,world}=active
     district={key:chart,map,home,world:{...world,time:s.time,weather:s.weather,rain:s.rain,wind:s.wind},edits:custom?null:s.districts?.[chart]}
   }
   return {view:lastView,chartState,district,assets:ready?active.assets:{atlas},sun:sunlightVector(s),clouds:clouds(s),key:rng(s.seed)()*119}
 },
 // A shot cannot use yesterday's chart while its own map is loading.
 // Offline camera paths may reuse cached tiles, but never initiate a
 // separate map-provider request for every point along a flight.
 async filmAt(view,stop,local){
   stop.throwIfAborted()
   if(local){
     // Returning over a known survey never triggers another network
     // request or chooses a different city from the eye's coordinates.
     const {map,scene}=local
     const key=scene.key
     const centre=[scene.target[0]*.001,scene.target[2]*.001]
     const groundSeed=scene.seed
     const close=resolvesDistrict(view),custom=!!(scene.home||scene.field||scene.privatePin||scene.overlook)
     if(localChart?.map!==map||localChart.settings.seed!==scene.seed){
       const {lat,lon,date,hour,seed}=scene
       localChart={map,custom,synthetic:!!scene.home,settings:{lat,lon,date,hour,seed,rootSeed:s.seed}}
     }
     return {local:scene,view:{...view,centre,chart:key,groundSeed},chartState:custom?3:2,
       district:close?{key,map,scene}:null,assets:{atlas,chart:localChart},
       sun:sunlightVector(s),clouds:clouds(s),key:rng(s.seed)()*119}
   }
   this.prepare(view,false)
   await this.ready(stop)
   return this.film()
 },
 async ready(stop){
   stop.throwIfAborted()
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
 },
 prepare(view,selected=false){
   const {camera:[,,,h],pin,eye}=view
   if(!pinAt(pin.lat,pin.lon)?.city&&chartAt(pin.lat,pin.lon).distance>=chartRadius){
     const origin=returning(pin)?localSite.map:pin
     const centre=chartOffset(origin.lat,origin.lon,eye.lat,eye.lon)
     const distance=hypot(...centre)
     // A new remote request still needs an explicit low-altitude
     // selection. A loaded map remains usable throughout an ascent.
     const same=active?.chart==='terrain'&&pin.lat===active.pin.lat&&pin.lon===active.pin.lon
     const retained=same&&!active.home&&active.remote
     if(distance<54&&(returning(pin)||resolvesDistrict(view)||same))
       view={...view,chart:'terrain',centre,distance,remote:!!(retained||h<2&&selected&&!returning(pin))}
   }
   const {chart}=view,custom=chart==='terrain'
   if(chart&&inReach(view)){
     view.groundSeed=custom&&returning(pin)?localSite.seed:locationFrame(universe(s.seed,s),custom?null:chart,pin.lat,pin.lon).seed
   }
   lastView=view
   const near=inReach(view)
   // From here on a pixel is smaller than the cells of the globe.
   if(h<9000&&!sparing())groundSeen(groundOf(view),chart&&near?pin:null,squareSide())
   if(pending&&(!chart||!near||!sameSite(pending,view))){
     // Do not strand an unfinished preview after a brief zoom out.
     if(sameSite(pending,active))active=null
     pending=null
   }
   if(chart&&near&&!sameSite(active,view)&&!pending&&!sameSite(failed,view))loading=load({chart,pin,remote:view.remote})
   return !custom&&near&&sameSite(active,view)?chart:null
 }}
}
