import {grassSite,grassShear,grassPoint,grassNormal,grassGradient} from './meadow.js?v=a24778a34563'
import {hasFreeSurface,waterAt} from './water.js?v=a24778a34563'
import {flightPose,flightTag} from './flight.js?v=a24778a34563'
import {sampleName,materialPoint,displacement} from './lattice.js?v=a24778a34563'
import {windowGround,windowSample,paneBasis} from './window-frame.js?v=a24778a34563'
import {participant} from './streets.js?v=a24778a34563'
import {actorPose} from './actors.js?v=a24778a34563'
import {plantContact,chartAxes} from './plant-site.js?v=a24778a34563'
import {identify as plankter,cellFrame,cellTag} from './drop.js?v=a24778a34563'
import {localMaterial,staticTag} from './surface-material.js?v=a24778a34563'
import {capSite,capFrame} from './meniscus.js?v=a24778a34563'
import {clothAddress,clothFrame} from './drape.js?v=a24778a34563'
// A site has a persistent entity, a chart on the entity and a metric offset.
// No camera direction, sample count, tessellation index or cache key enters
// the address. See docs/convergence-plan.md for the nominal material models.
import {cell,digest,here,wingHit,beeWing,seedOf} from './continuum.js?v=a24778a34563'
import {districtParent,plantedScene,districtSample} from './light-field.js?v=a24778a34563'
import {wingAxes,wingPitch} from './wing.js?v=a24778a34563'
import {worldPoint,localPoint,districtVector,gardenVector,toDistrict,toGarden} from './spatial.js?v=a24778a34563'
import {subjectBase} from './subjects.js?v=a24778a34563'
import {pollinatorPose,pollinatorBasis} from './garden.js?v=a24778a34563'
import {identify} from './entity.js?v=a24778a34563'
export {identify}

const axes=['x','y','z']
const dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0)
const minus=(a,b)=>a.map((v,i)=>v-b[i])
export function materialFor(s,hit){
 if(hit.district&&(s.surround||s.type===13))return materialFor(...(s.surround?districtSample:windowSample)(s,hit))
 return localMaterial(s,hit)
}
function wingFrame(s,id){
 const base=subjectBase(s),f={}
 const time=s.time
 const origin=pollinatorPose(base,s.blooms?.points||base.rest,time,null,f)
 return {basis:pollinatorBasis(f,Math.sign(id)),origin}
}
const bedFrame=(s,patch)=>({anchor:localPoint(s,patch.anchor),heading:patch.heading??0})
function bedLocal(s,hit,point,normal){
 const patch=hit.patch
 const ground=s.type===7?districtParent(s):s
 const other=hit.parent||s.surround?.patch||patch
 const primary=bedFrame(ground,other),target=bedFrame(ground,patch)
 let local=hit.local?.slice(0,3)
 if(!local)local=s===ground?toGarden(point,primary):point
 // A linked pick supplies the unrounded contact in its own mesh.
 // Only legacy picks inferred from a camera point require a lift.
 if(!hit.local&&other.id!==patch.id)local=toGarden(toDistrict(local,primary),target)
 const n=gardenVector(normal,target.heading-(s===ground?0:primary.heading))
 const study=s.type===7&&other.id===patch.id?s:plantedScene({...ground,time:s.time},patch)
 return {study,local,n}
}
function inBed(s,site,resolve){
 const ground=s.type===7&&s.surround?districtParent(s):s
 const patch=site.patch
 const useLocal=!patch||s.type===7&&s.surround?.patch?.id===patch.id
 const study=useLocal?s:plantedScene({...ground,time:s.time},patch)
 const frame=resolve(study)
 if(!frame||useLocal)return frame
 const to=bedFrame(ground,patch)
 let origin=toDistrict(frame.origin??frame.point,to),heading=to.heading
 if(s.type===7){
   const from=bedFrame(ground,s.surround.patch)
   origin=toGarden(origin,from);heading-=from.heading
 }
 const lift=v=>districtVector(v,heading)
 if(frame.point)return {point:origin,n:lift(frame.n),a:lift(frame.a),b:lift(frame.b),axes:frame.axes,metres:frame.metres}
 return {origin,basis:frame.basis.map(lift)}
}
function frameForWing(s,site){
 return inBed(s,site,study=>wingFrame(study,site.wing))
}
function frameForPlant(s,site){
 return inBed(s,site,study=>plantContact(study,site.botany))
}
const transformed=(basis,v)=>basis[0].map((_,i)=>v.reduce((a,x,j)=>a+x*basis[j][i],0))
function trafficPose(s,actor){
 const body=participant(s,actor)
 if(body)return actorPose(s,body,actor[2],true)
}
export function siteOwner(s,site){
 if(!site.district)return s
 return s.surround?districtParent(s):s.type===13?windowGround(s):s
}
export function siteBasis(s,site){
 if(site.district&&s.type===13){
   const ground=windowGround(s)
   const {n,a,b,...chart}=siteBasis(ground,site),{local}=paneBasis(ground)
   return {...chart,n:local(n),a:local(a),b:local(b)}
 }
 if(site.district&&s.surround){
   const ground=districtParent(s),{patch}=s.surround
   const {n,a,b,...chart}=siteBasis(ground,site)
   return {...chart,n:gardenVector(n,patch.heading),a:gardenVector(a,patch.heading),b:gardenVector(b,patch.heading)}
 }
 if(site.water){
   const [x,,z]=localPoint(s,site.rest),axes=[[1,0,0],[0,0,1]]
   return {n:waterAt(s,x,z).normal,a:axes[0],b:axes[1],axes}
 }
 if(site.botany)return frameForPlant(s,site)
 if(site.drop!=null)return capFrame(s,site)
 if(s.type===10&&site.type===38)return clothFrame(s,site.rest)
 if(site.wing){
   const {basis}=frameForWing(s,site)
   const [x,y]=wingAxes(Math.abs(site.wing)===2),side=Math.sign(site.wing),p=Math.hypot(x,y)
   return {n:transformed(basis,site.restNormal),a:transformed(basis,[side*x/p,-y/p,0]),
     b:transformed(basis,[-side*y/p,-x/p,0])}
 }
 const angle=site.object!=null?s.objects.find((o,i)=>(o.entity??i)===site.object)?.angle||0:0
 const normal=site.restNormal||site.normal
 // A fixed chart on each dominant face. Adjacent points need the same
 // coordinates even when curvature changes their shading normals.
 const [a,b]=chartAxes(normal)
 if(grassSite(site)){
   const shear=grassShear(s)
   return {n:grassNormal(normal,shear),a:grassGradient(a,shear),b:grassGradient(b,shear),axes:[a,b]}
 }
 if(site.cell||site.actor||site.flight){
   const frame=site.cell?cellFrame(s,site):site.flight?flightPose(s,site.flight):trafficPose(s,site.actor)
   const axes=frame?.basis??frame?.axes
   if(axes)return {n:transformed(axes,normal),a:transformed(axes,a),b:transformed(axes,b),axes:[a,b]}
 }
 return {n:districtVector(normal,angle),a:districtVector(a,angle),b:districtVector(b,angle),axes:[a,b]}
}
export function addressHit(s,hit){
 if(hit.section)return structuredClone(hit.section.site)
 if(hit.district&&(s.surround||s.type===13)){
   const site=addressHit(...(s.surround?districtSample:windowSample)(s,hit))
   site.district=true
   return site
 }
 let world=here(s),kind=materialFor(s,hit)
 const point=Array.from(hit.slice(2,5)),normal=Array.from(hit.slice(6,9))
 const type=hit[5],theme=hit[9]||0,object=hit[0]>=0?s.objects?.[hit[0]]:null
 const wing=kind.mode===8?wingHit(hit[10],hit[11]):null
 const site={...kind,normal,type,theme}
 if(hit.tinted)site.tinted=true
 if(hit.style!=null)site.style=hit.style
 let rest=worldPoint(s,point),tag=['surface',type,theme,hit.patch?.id??0]
 if(hit.instance!=null){
   site.instance=hit.instance
   tag=staticTag(type,theme,hit.instance)
 }
 const swimmer=s.field==='drop'&&plankter(s,hit)
 if(hit.actor||hit.flight){
   const pose=hit.flight?flightPose(s,hit.flight):trafficPose(s,hit.actor)
   if(pose){
     const {basis,origin}=pose
     const v=minus(point,origin)
     rest=pose.address?.(v)??hit.actorRest?.slice()??basis.map(b=>dot(b,v))
     site.restNormal=basis.map(b=>dot(b,normal))
     if(hit.flight){
       site.flight=hit.flight.slice()
       tag=flightTag(site.flight)
     }else{
       site.actor=hit.actor.slice()
       tag=['commuter',...site.actor]
     }
   }
 }else if(grassSite(site)){
   const inverse=-grassShear(s)
   rest=grassPoint(rest,inverse)
   site.restNormal=grassNormal(normal,inverse)
 }else if(hasFreeSurface(s)&&(s.type<6?hit[0]===-1:type===4)){
   // The undeformed chart is the mean free surface. A wave changes y
   // and the geometric normal, never the material address or triangle.
   site.water=true
   site.restNormal=[0,1,0]
   rest[1]=0
   tag=['surface',type,0,0]
 }else if(swimmer){
   const {cell,restNormal}=swimmer
   Object.assign(site,{cell,restNormal})
   rest=swimmer.rest
   tag=cellTag(cell)
 }else if(s.type===13&&type===62){
   const cap=capSite(s,point)
   if(cap){
     Object.assign(site,cap)
     rest=cap.rest
     tag=['cap',site.drop]
   }
 }else if(s.type===10&&type===38){
   rest=clothAddress(hit[10],hit[11])
   tag=['cloth',0]
 }else if(object){
   site.object=object.entity??hit[0]
   tag=['prop',site.object]
   rest=hit.actorRest?hit.actorRest.map(x=>x/object.r):
     districtVector(point.map((x,i)=>(x-object[axes[i]])/object.r),-object.angle||0)
   site.restNormal=districtVector(normal,-object.angle||0)
 }else if((wing||hit.part)&&(s.type===7||s.type===9||hit.patch)){
   const linked=hit.patch&&(s.type===6||s.surround)
   const {study,local,n}=linked?bedLocal(s,hit,point,normal):{study:s,local:point,n:normal}
   if(linked){
     const {id,anchor,heading,waterfront}=hit.patch
     site.patch={id,anchor:[...anchor],heading,waterfront}
   }
   world=here(study)
   if(hit.part){
     const [group,part,u,v,z,shape]=hit.part
     site.botany=[group,part,u,v,z]
     const source=plantContact(study,site.botany,true)
     if(!source)throw Error('Plant contact outside the rest chart')
     site.type=shape;site.theme=0;site.rest=source.point;site.restNormal=source.n
     site.entity=digest(world.root,world.path,['plant',group,part])
     site.seed=seedOf(site.entity,kind.mode)
     return nameSite(site)
   }
   site.type=38;site.theme=0
   const {origin,basis}=wingFrame(study,wing.id)
   const v=minus(local,origin)
   site.restNormal=basis.map(b=>dot(b,n))
   rest=basis.map(b=>dot(b,v))
   site.wing=wing.id
   site.uv=[wing.x,wing.y]
   tag=['bee',0,wing.id]
 }
 site.rest=rest
 site.entity=digest(world.root,world.path,tag)
 site.seed=site.wing?beeWing(world,site.wing).seed:seedOf(site.entity,kind.mode)
 return nameSite(site)
}
export function nameSite(site){
 const {uv,rest}=site
 site.address=cell(uv?[...uv,0]:rest,uv?20:Math.min(28,Math.floor(Math.log2(Number.MAX_SAFE_INTEGER/Math.max(1,...rest.map(Math.abs))))-1))
 delete site.parent
 Object.assign(site,sampleName([site.entity,...site.address].join('/'),site.sample))
 return site
}
export function resolveSupport(s,site){
 if(site.district&&s.type===13){
   const ground=windowGround(s)
   const p=resolveSupport(ground,site)
   return p&&paneBasis(ground).toPane(p)
 }
 if(site.district&&s.surround){
   const ground=districtParent(s),{patch}=s.surround
   const p=resolveSupport(ground,site)
   return p&&toGarden(p,bedFrame(ground,patch))
 }
 if(site.actor||site.flight){
   const frame=site.flight?flightPose(s,site.flight):trafficPose(s,site.actor)
   if(!frame)return null
   return frame.position?.(site.rest)??transformed(frame.basis,site.rest).map((v,i)=>v+frame.origin[i])
 }
 if(site.water){
   const [x,,z]=localPoint(s,site.rest)
   return [x,waterAt(s,x,z).height,z]
 }
 if(grassSite(site))return localPoint(s,grassPoint(site.rest,grassShear(s)))
 if(site.botany)return frameForPlant(s,site)?.point??null
 if(site.cell)return cellFrame(s,site)?.point??null
 if(site.drop!=null)return capFrame(s,site)?.point??null
 if(s.type===10&&site.type===38)return clothFrame(s,site.rest).point
 if(site.object!=null){
   const o=s.objects.find((q,i)=>(q.entity??i)===site.object)
   if(!o)return null
   return districtVector(site.rest,o.angle||0).map((v,i)=>o[axes[i]]+o.r*v)
 }
 if(site.wing){
   const {origin,basis}=frameForWing(s,site)
   return origin.map((v,i)=>v+site.rest.reduce((a,x,j)=>a+x*basis[j][i],0))
 }
 return localPoint(s,site.rest)
}

// One undeformed metric chart serves both reflected light and the
// illustrative instrument. Resolve a single representative inside an
// unresolved optical hit. Later picks are exact offsets from that site.
export function metricChart(s,site,{axes,metres}=siteBasis(s,site)){
 const pitch=site.wing?wingPitch(Math.abs(site.wing)===2)*1000:0
 const owner=siteOwner(s,site)
 const index=site.object==null?-1:owner.objects.findIndex((o,i)=>(o.entity??i)===site.object)
 const length=index>=0?owner.objects[index].r:1
 const position=metres??(site.uv?site.uv.map(x=>x*pitch*1e-6):
   axes.map(axis=>dot(axis,site.rest)*length))
 return {position,index,pitch,...materialPoint(site.material,site.seed,position,site.sample)}
}
// The mesh hit is the origin of the local chart. Report the position
// of the selected material on its moving tangent plane, including the
// sub-pixel registration. The dual of the chart gradients maps physical
// displacements back into world metres even on a deformed triangle.
const cross=(v,w)=>v.map((x,i)=>v[(i+1)%3]*w[(i+2)%3]-v[(i+2)%3]*w[(i+1)%3])
export function resolveSite(s,site,origin=resolveSupport(s,site)){
 // A bare ray hit has not selected a finer point yet.
 if(!origin||!site.registered||site.seed==null)return origin
 const basis=siteBasis(s,site),{a,b,n}=basis
 const {model}=metricChart(s,site,basis)
 const [x,y]=displacement(model,site.sample)
 const u=cross(b,n),v=cross(n,a),det=dot(a,u)
 if(Math.abs(det)<1e-12)return origin
 return origin.map((q,i)=>q+(x*u[i]+y*v[i])/det)
}
