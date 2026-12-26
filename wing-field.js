import {plantingRig} from './practical.js?v=1f299a82ae99'
// Old links carry the rest UV of a wing. Mount the objective on that
// actual instance. Keep a recipe, never a frozen mesh or radiance map.
import {sameLocation,beeWing,garden,here,wingId,wingStrip,digest} from './continuum.js?v=1f299a82ae99'
import {advanceTo} from './clock.js?v=1f299a82ae99'
import {habitatFrame} from './roam.js?v=1f299a82ae99'
import {plantedScene} from './light-field.js?v=1f299a82ae99'
import {wingPoint} from './bee.js?v=1f299a82ae99'
import {wingProjection,irisOf} from './wing.js?v=1f299a82ae99'
import {siteBasis,resolveSupport,nameSite} from './surface-site.js?v=1f299a82ae99'
import {packSite,surfaceGate} from './surface-frame.js?v=1f299a82ae99'
import {fieldOf,entryField} from './matter-depth.js?v=1f299a82ae99'
import {districtVector} from './spatial.js?v=1f299a82ae99'

export function wingSource(room,m){
 if(m.mode!==8||m.continuum?.kind!=='wing')return null
 let s=room?.scene
 if(!s||s.type!==6&&s.type!==7||Math.abs((s.time||0)-(m.time||0))>.006)return null
 const id=wingId(m.continuum)
 const owns=w=>sameLocation(beeWing(w,id),m.continuum)
 let bed=0,patch
 if(s.type!==7||s.continuum?.kind!=='flower'||!owns(here(s))){
   const ground=s.type===6?s:s.surround?.ground
   const patches=room.geometry?.patches??room.city?.habitat?.patches
   if(!patches||!ground)return null
   bed=patches.findIndex(p=>owns(habitatFrame(ground,p)))
   if(bed<0)return null
   patch=structuredClone(patches[bed])
   s=ground
 }
 return {bed,strip:wingStrip(id),angle:m.referenceAngle??m.angle,seed:m.seed,patch,parent:structuredClone(s)}
}

export function wingSite(m,point,includeSample=true){
 if(m.mode!==8||m.pupal||m.continuum?.kind!=='wing')return null
 const body=garden(m.continuum),id=wingId(m.continuum)
 const [,,,x,y]=wingProjection({...m,...point},1,1)
 const entity=digest(body.root,body.path,['bee',0,id])
 return nameSite({seed:m.seed,entity,wing:id,type:38,mode:8,material:4,theme:0,
   ...(includeSample&&m.sample&&{sample:m.sample.slice()}),rest:wingPoint(id,x,y),restNormal:[0,0,1],uv:[x*.001,y*.001]})
}

const dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0)
const shift=(a,b,k)=>a.map((x,i)=>x+k*b[i])
const vector=(a,b,x,y)=>a.map((q,i)=>q*x+b[i]*y)

// Rotate the old microscope key about the posed specimen. Preserve
// the radius, power and position of the other lights and their blockers.
function aim(p,angle,n,point){
 if(!angle)return
 const linked=p[1084]>0,i=linked?plantingRig:64
 const origin=linked?[0,0,0]:point
 const v=origin.map((x,k)=>p[i+k]-x)
 const c=Math.cos(angle),s=Math.sin(angle)
 const tangent=n.map((x,k)=>n[(k+1)%3]*v[(k+2)%3]-n[(k+2)%3]*v[(k+1)%3])
 const ray=shift(vector(v,tangent,c,s),n,(1-c)*dot(n,v))
 p.set(shift(origin,ray,1),i)
 if(linked){
   const [x,y,z]=districtVector(ray,Math.atan2(p[1089],p[1088]))
   p[3]=Math.atan2(x,z);p[4]=Math.atan2(y,Math.hypot(x,z))
 }
}

// Orthographic entrance pupil on the same path-integrated parent. Both
// the host and the kernels work in garden metres at this point. The
// original chart's positive second axis points *down* the detector.
export function resolveObjective(s,aspect){
 const m=s.specimen,source=s.mount
 if(!source||m.mode!==8||m.pupal||source.seed!==m.seed||m.continuum?.kind!=='wing')return null
 const parent=advanceTo(structuredClone(source.parent),s.time)
 // Resolve this bed first, even if a different lens was active at the
 // original pick. Relative positions are in the selected bed's frame.
 if(source.patch)parent.inspect={site:{patch:source.patch},ratio:1}
 const study=source.patch?plantedScene(parent,source.patch):parent
 const site=wingSite(m,m.pin??m)
 const {a,b,n}=siteBasis(study,site),point=resolveSupport(study,site)
 const [c,t]=wingProjection(m,aspect,1)
 const axis=n.map(x=>-x),right=vector(a,b,c,-t),up=vector(a,b,-t,-c)
 const width=fieldOf(m,aspect,1)*1e-9
 const [u,v]=m.deep?[-m.deep.x,m.deep.y]:m.anchor?[m.anchor[0],-m.anchor[1]]:[0,0]
 // Move the entrance pupil from the telecentric limit to a finite
 // perspective over the first two stops outside the full planform.
 // The gates coincide at the specimen plane at every intermediate stop.
 const stop=Math.max(0,Math.min(1,-m.z/2))
 const perspective=stop*stop*(3-2*stop)
 const distance=.0014+perspective*width
 const inspect={point,site,base:{u,v},distance,field:width}
 const [gx,gy]=surfaceGate({...study,inspect},[axis,right,up])
 const eye=shift(shift(shift(point,n,distance),right,-gx*width),up,-gy*width)
 const camera={eye,basis:[axis,right,up],perspective,focus:distance,lens:36,na:irisOf(m,width),
    offset:m.offset||0,scale:distance/width}
 return {camera,inspect,study,parent}
}
export function mountObjective(s,objective,frame,aspect){
 const {geometry,dynamic,params:p}=frame,m=s.specimen
 const {camera:{eye,basis,perspective},inspect,study}=objective
 const {point,distance,field:width}=inspect
 if(s.mount.patch&&geometry.patches?.[0]?.id!==s.mount.patch.id)
   throw Error('The attached wing is outside the resident garden.')
 packSite({...study,inspect,az:m.angle*Math.PI/180},p,basis)
 aim(p,(m.angle-s.mount.angle)*Math.PI/180,basis[0].map(x=>-x),point)
 p[29]=0;p.set(eye,30)
 p.set([36,1e9,distance,s.shutter],33)
 p.set([36*width/distance,36*width/distance,0],45)
 p[1311]=1/.56
 p[1280]=width
 // A moving pupil over a metric parent retains the objective’s sample stream.
 p.set([1,m.seed&65535,m.seed>>>16],1324)
 p[1345]=perspective
 p[1327]=entryField(m,aspect,1)
 p[1328]=p[1329]=0
 p.set(basis.flat(),1336)
 return {geometry,dynamic,params:p}
}
