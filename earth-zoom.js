// A single flight axis on Earth, from the long edge of the planet to the
// eye of the local camera. No geocoding of tabletop or invented scenes.
import {ceiling,clearance,flightPose,transition} from './earth-flight.js?v=85795f56c66f'
import {orbitView,pins} from './earth-navigation.js?v=85795f56c66f'
import {filmScale} from './world.js?v=85795f56c66f'
import {here,pier} from './continuum.js?v=85795f56c66f'
import {groundPoint} from './roam.js?v=85795f56c66f'
import {frameBasis,lensCentre,localPoint,nadir,toDistrict} from './spatial.js?v=85795f56c66f'
import {heightAt} from './ground.js?v=85795f56c66f'
import {WIDE} from './zoom.js?v=85795f56c66f'

const mapped=s=>s?.type===6&&!s.field&&Number.isFinite(s.lat)&&
 Math.abs(s.lat)<=85&&Number.isFinite(s.lon)&&!!s.target

export const canOpenEarth=s=>mapped(s)||
 (s?.type===7&&!!s.surround?.patch&&mapped(s.surround.ground))

const wideAt=(s,w,h)=>.88*Math.min(w,h)/filmScale({sensor:s.sensor,lens:1},w,h)

// Positive logFactor is a pinch out / zoom in. Use the walker's collision
// and ceiling checks for all approaches. Arm the ascent immediately at the
// widest lens, even in the 1.62–8 m range before a normal E-key takeoff.
export function groundZoom(s,logFactor,walk,width,height,force=false){
 if(!mapped(s)||s.inspect||!Number.isFinite(logFactor)||!logFactor)return false
 const flying=!!s.landing?.flight
 if(!flying&&!force&&(s.optic||s.lens>WIDE||logFactor>0))return false
 const y=s.target[1],rest=clearance(s)
 const {target,yaw,pitch,lens,focus,stop,blades,optic,profile}=s
 const home=s.landing||{target:target.slice(),yaw,pitch,lens,focus,stop,blades,optic,profile}
 const step=Math.max(-.64,Math.min(.64,logFactor))
 const next=y+rest*Math.expm1(-step)
 if(walk.altitude(next))return 'orbit'
 // A pilot can drift over another roof. A blocked downward step is a
 // landing on that deck, not a reason to consume all later lens gestures.
 if(flying&&step>0&&s.landing?.flight&&s.target[1]>next+1e-6){
   s.landing.target=s.target.slice()
   s.landing.flight.rest=clearance(s)
   walk.altitude(s.target[1])
 }
 if(!flying&&!force&&s.target[1]>y&&rest>0){
   flightPose(s,s.target[1],yaw,Math.max(WIDE,wideAt(s,width,height)),home,rest)
   return 'takeoff'
 }
 return 'fly'
}

// Pin the map and world clock at exposure start. At a chart edge the active
// tile may be rebased or generated offline, so a fresh coordinate lookup
// would silently change the terrain, seed or user-placed objects.
export function earthOpening(scene,{width,height,module,map,signal,samples=1,coating=0}={}){
 if(!canOpenEarth(scene))return null
 if(![width,height,samples].every(x=>Number.isSafeInteger(x)&&x>0))throw RangeError('Invalid Earth exposure.')
 const s={...scene,target:[...scene.target]},eye=lensCentre(s)
 // A linked garden already traces the entire district. Keep the whole
 // move in that small coordinate system and rotate only the planetary yaw.
 // Pin the focus ray, then circle down to the actual petal-side camera.
 const flower=s.type===7
 const ground=flower?{...s.surround.ground,date:s.date,hour:s.hour,time:s.time,
   wind:s.wind,weather:s.weather,rain:s.rain}:s
 const patch=flower?s.surround.patch:null
 const heading=flower?patch.heading??pier.heading:0
 const radius=s.focus>0&&s.focus<8?s.focus:s.distance||.57
 const [forward]=frameBasis(s)
 const aim=eye.map((x,i)=>x+forward[i]*radius)
 const site=flower?toDistrict(aim,{anchor:localPoint(ground,patch.anchor),heading}):eye
 const pin=groundPoint({...ground,target:site})
 const chart=pins.find(p=>p.city===ground.key)?.city||'terrain'
 const world={...here(ground),seed:ground.seed}
 const {fill,neon,traffic,people,signs,wildlife,power}=ground
 const {film,wb,iso,sensor,ev}=s
 const edits={objects:structuredClone(ground.objects||[]),fill,neon,traffic,people,signs,wildlife,power}
 const localSite={map,home:ground.home,seed:ground.seed,match:{chart,world,edits,centre:[site[0]*.001,site[2]*.001]}}
 const source={...world,seed:world.root,...pin,localSite}
 const settings={seed:source.seed,type:12,film,wb,iso,sensor,ev,coating,raw:0,auto:true,stop:8,shutter:1/250}
 const base=flower?site[1]:heightAt(ground.ground,eye[0],eye[2])
 const range=flower?radius:Math.max(.001,eye[1]-base),top=Math.max(.001,ceiling-base)
 const wide=wideAt(s,width,height)
 const own=new AbortController()
 const stop=signal?AbortSignal.any([own.signal,signal]):own.signal
 let camera,planner,canvas,busy=false
 const limit=t=>Math.min(1,Math.max(0,t))
 const view=t=>orbitView({...pin,yaw:s.yaw+heading,progress:transition*limit(t)},width,height)
 // Ground positions are logarithmic in clearance, never in signed elevation.
 // Retain the exact sub-metre camera at the join to the next part of the film.
 function pose(t){
   t=limit(t)
   const next={...s,target:s.target.slice()}
   if(t===1)return next
   const eased=t*t*(3-2*t)
   const mix=(a,b)=>a+(b-a)*eased
   const h=top*(range/top)**t
   Object.assign(next,{pitch:mix(nadir,s.pitch),distance:0,
     target:[eye[0],base+h,eye[2]],lens:wide*(s.lens/wide)**eased,
     focus:Math.max(h*(1-eased),mix(0,s.focus)),stop:mix(8,s.stop),
     optic:0,profile:undefined,blades:0})
   if(flower){
     // Most of the altitude change is above the buildings. Keep looking
     // down until we can swing through the bed without a wide lateral arc.
     const turn=limit((t-.45)/.55)
     next.pitch=nadir+(s.pitch-nadir)*turn*turn*(3-2*turn)
     next.target=aim.slice()
     next.distance=next.focus=h
   }
   delete next.landing
   return next
 }
 async function render(t){
   stop.throwIfAborted()
   if(busy)throw Error('Read the previous Earth frame before advancing.')
   if(!map&&chart==='terrain')throw Error('The local map is required for this flight.')
   busy=true
   try{
     if(!planner){
       const [{earthScene},{earthCamera}]=await Promise.all([import('./earth-render.js?v=85795f56c66f'),import('./earth-camera.js?v=85795f56c66f')])
       stop.throwIfAborted()
       planner=await earthScene(source,stop)
       camera=earthCamera(null,planner,settings,null,null,()=>{},null,module)
       canvas=document.createElement('canvas')
       canvas.width=width;canvas.height=height
     }
     const film=await planner.filmAt(view(t),stop)
     const data=await camera.capture(film,{width,height,samples,signal:stop,raw:false})
     stop.throwIfAborted()
     canvas.getContext('2d',{alpha:false}).putImageData(new ImageData(data.image,width,height),0,0)
     return canvas
   }finally{busy=false}
 }
 function dispose(){
   own.abort()
   camera?.dispose()
   camera=planner=canvas=null
 }
 return {view,pose,render,dispose}
}
