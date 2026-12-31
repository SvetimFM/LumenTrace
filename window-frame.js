import {horizon} from './earth-render.js?v=a24778a34563'
import {districtViews} from './district-views.js?v=a24778a34563'
import {actorFrame} from './actor-frame.js?v=a24778a34563'
import {streetEffects} from './street-effects.js?v=a24778a34563'
import {streetLights} from './stage.js?v=a24778a34563'
// A wet pane is local to its camera. The outer scene keeps the exact same
// map, material seed, solar direction, clock, props and actor acceleration
// structure as a normal district exposure. The cap index follows the
// resident planting nodes. Both remain visible to secondary rays.
import {wetSurface} from './rain-glass.js?v=a24778a34563'
import {pack} from './world.js?v=a24778a34563'
import {districtView,places,street,attach} from './streets.js?v=a24778a34563'
import {mapOf} from './years.js?v=a24778a34563'
import {fields,frameField,generateField} from './field.js?v=a24778a34563'
import {fieldDestination} from './stream.js?v=a24778a34563'
import {frameFor} from './light-field.js?v=a24778a34563'
import {plantingEyes} from './practical.js?v=a24778a34563'
import {frameBasis,lensCentre,toGarden,gardenVector,toDistrict,localPoint} from './spatial.js?v=a24778a34563'

export const windowFields=['quay','alpine','canyon','estuary']
export const hereWindow=3+windowFields.length
export function mountWindow(s,ground,city){
 const site=structuredClone({...ground,transit:undefined})
 // A new pane starts at this world instant. Its age is local to the
 // film of water, while a refracted actor keeps its original world time.
 s.epoch=ground.time||0
 s.time+=s.epoch
 s.paneSite=site
 s.lightField=hereWindow
 if(city?.key===site.key)districtViews.retain(mapOf(site),city)
 return s
}
const unused=new Float32Array(4)
let preset
// Use the district worker on cold opens. The synchronous path below also
// serves command-line renders, history and an already resident location.
export async function prepareWindow(s){
 const id=windowFields[s.lightField-3]
 if(!id)return
 const seed=s.worldSeed||fields.find(f=>f.id===id).seed
 if(!places.has([id,seed,0,0].join('/')))
   preset=await fieldDestination(id,seed,'2026-06-14')
}
function fieldOf(s){
 if(s.lightField===hereWindow)return s.paneSite
 const id=windowFields[s.lightField-3]
 const info=fields.find(f=>f.id===id)
 if(!info)throw RangeError('Unknown pane location')
 const seed=s.worldSeed||info.seed
 const key=[id,seed,0,0].join('/')
 if(preset?.key===key&&places.has(key))return preset
 if(!places.has(key))attach(key,generateField(id,seed))
 const site=frameField(street(key,info.name,'2026-06-14',info.hour,null,false),id)
 site.seed=seed
 return preset=site
}
// Physical parent of a pane hit. Expose both transforms to the site
// resolver so a moving or edited object remains in its own rest chart.
export function windowGround(s,base=fieldOf(s)){
 return {...base,time:s.epoch!=null?s.time:base.time+s.time,shutter:s.shutter,
   observedSite:s.inspect?.site?.district?s.inspect.site:base.observedSite}
}
export function paneBasis(ground){
 const [f,r,t]=frameBasis(ground),axes=[r,t,f]
 const anchor=lensCentre(ground).map((v,i)=>v+f[i]*.21)
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const local=v=>axes.map(a=>dot(a,v))
 const district=v=>f.map((_,i)=>v[0]*r[i]+v[1]*t[i]+v[2]*f[i])
 return {anchor,local,district,
   toPane:p=>local(p.map((x,i)=>x-anchor[i])),
   fromPane:p=>district(p).map((x,i)=>x+anchor[i])}
}
export function windowSample(s,hit){
 const ground=windowGround(s),p=hit.slice()
 if(hit.local){
   p.set(hit.local.slice(0,3),2)
   p.set(hit.local.slice(4,7),6)
 }
 if(hit.patch){
   // Across a transmission the local triple belongs to the winning
   // plant. Reconstruct the district sample for its material resolver.
   p.patch=hit.patch
   p.local=hit.local.slice(0,3)
   p.set(toDistrict(p.local,{anchor:localPoint(ground,hit.patch.anchor),heading:hit.patch.heading??0}),2)
   if(hit.part)p.part=hit.part
 }
 if(hit.flight)p.flight=hit.flight
 if(hit.actor)p.actor=hit.actor
 if(hit.actorRest)p.actorRest=hit.actorRest
 if(hit.instance!=null)p.instance=hit.instance
 return [ground,p]
}
// Plan the same set of instances for worker prefetch, picking and film.
// Use the actual entrance pupil as the observer. The bed remains owned
// by the district even when the attachment is tilted or translated.
export function paneContext(s){
 const base=fieldOf(s)
 const map=mapOf(base)
 if(!map)throw Error('The district behind the pane is unavailable')
 const ground=windowGround(s,base)
 const city=districtView(ground,undefined,map)
 const basis=paneBasis(base),target=basis.fromPane(lensCentre(s))
 const [x,y,z]=basis.district(frameBasis(s)[0])
 const scene={...ground,inspect:undefined,target,distance:0,
   lens:s.lens,sensor:s.sensor,yaw:Math.atan2(x,z),pitch:-Math.atan2(y,Math.hypot(x,z))}
 return {basis,base,ground,scene,city}
}
const capPackets=new WeakMap()
function includeSurface(geometry,params,caps){
 if(!geometry)return {detail:caps,vertices:unused}
 const {detail:nodes}=geometry
 const offset=nodes.length
 params[342]=offset
 let data=capPackets.get(nodes)
 if(data?.caps!==caps){
   const detail=new Float32Array(offset+caps.length)
   if(detail.length>5242880)throw RangeError('Combined pane and plant geometry is too large')
   detail.set(nodes)
   detail.set(caps,offset)
   data={caps,detail}
   capPackets.set(nodes,data)
 }
 return {...geometry,detail:data.detail}
}
export function windowFrame(s,quick,side,aspect=1.5,available=null,instant=false){
 const {ground,scene:eye,basis,base,city}=paneContext(s)
 const field=frameFor(eye,city,null,quick,side,aspect,available,instant)
 const {dynamic}=actorFrame(ground,city,quick&&!instant,field?.params)
 const params=streetEffects(ground,city,field?.params??streetLights(ground,pack(ground),city),dynamic),lens=pack(s)
 params.set(lens.subarray(1280,1324),1280)
 params[1327]=lens[1327]
 params.set(lens.subarray(1389,1395),1389)
 params[1]=13
 params[11]=lens[11]
 params.set(lens.subarray(27,37),27)
 params.set(lens.subarray(43,48),43)
 params.set(lens.subarray(1080,1084),1080)
 params.set(lens.subarray(1092,1164),1092)
 params.set(lens.subarray(48,61),320)
 params.set(lens.subarray(1562,1576),1562)
 params[331]=0 // every live path samples the aperture
 // Fix the pane to the world 21 cm ahead of the original entrance pupil.
 // Orbit, macro focus and a change in extension must not move the district.
 const {anchor,fromPane,district}=basis
 const frame=field?.geometry.frame
 if(frame){
   // A straight path through a parallel slab retains its original
   // pupil chart. These 24 pane-only words overlap garden previews'
   // head velocities, which never coexist with this attachment.
   params.set(params.subarray(plantingEyes,plantingEyes+24),344)
   params.set([eye.yaw,eye.pitch],556)
   // The bent pupil can move at every interface. Express its offset
   // relative to the fixed pane, independently for each planting.
   for(const [k,patch] of field.geometry.patches.entries()){
     const local=toGarden(anchor,{anchor:localPoint(ground,patch.anchor),heading:frame.heading})
     params.set(local,plantingEyes+3*k)
   }
 }
 if(params[1280]&&s.inspect.site.district){
   const plant=frame&&s.inspect.site.patch
   params[343]=+!!plant
   const point=fromPane(s.inspect.point)
   params.set(plant?toGarden(point,frame):point,1296)
   for(const i of [1299,1302,1305]){
     const axis=district(params.subarray(i,i+3))
     params.set(plant?gardenVector(axis,frame.heading):axis,i)
   }
 }
 params.set(lens.subarray(1328,1330),1328)
 if(lens[1329])params.set(lens.subarray(1336,1340),1336)
 params.set([1,...anchor,Math.cos(base.yaw),Math.sin(base.yaw),
    Math.cos(base.pitch),Math.sin(base.pitch),s.epoch??base.time],333)
 const d=s.inspect,b=d?.base,r=b?.through
 if(r)params.set(lens.subarray(1363,1366),1363)
 if(r&&(d.amount||d.panX||d.panY||(d.support??d.point).some((x,i)=>x!==r[10+i])||s.focus!==b.focus)){
   params.set([1,...r.slice(0,3),b.u+(d.panX||0),b.v+(d.panY||0),d.field/r[9],
     ...(d.support??d.point),...r.slice(3,6),
     ...(lens[1280]?lens.subarray(1299,1302):r.slice(6,9)),d.field],1342)
 }
 const geometry={source:city.static,...includeSurface(field?.geometry,params,wetSurface(s)),window:base.name||true}
 geometry.planet=horizon({...ground,target:fromPane(lensCentre(s))},aspect,params,s)
 return {geometry,dynamic,params}
}
