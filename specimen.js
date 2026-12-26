import {displacement,materialPoint,moveSample,sampleName,putLattice,followCore,slideTicks,nanoOrigin} from './lattice.js?v=1f299a82ae99'
// An orthographic starting setup on a calibrated specimen. No camera,
// time source or renderer belongs to the slide. Keep dyadics in JS.
import {wingSite} from './wing-field.js?v=1f299a82ae99'
import {lotSeed} from './architecture.js?v=1f299a82ae99'
import {entryField,totalZoom,maxDepth,minimumField,specimenKey,shiftDepth,edgeOf,modelInfo,fieldOf,describeDepth,unitLabel,materialOf} from './matter-depth.js?v=1f299a82ae99'
import {wingFrame,wingLimit,constrainWing,wingGeometry,wingProjection,hindwing,wingPitch,wingSection} from './wing.js?v=1f299a82ae99'
import {wingStrip,wingId} from './continuum.js?v=1f299a82ae99'
import {generate} from './world.js?v=1f299a82ae99'
import {isModel} from './probe.js?v=1f299a82ae99'

// At a deep zoom, retain the exact high bits and convert only a local
// neighbourhood to floats. The camera can cross the usual 2^53 wall.
const fixed=(n,e)=>BigInt(Math.round(n*2**(33+e-Math.floor(e))))<<BigInt(Math.floor(e)-33)
export function move(m,dz,u=0,v=0,dx=0,dy=0){
 const z=Math.min(m.mode===8?wingLimit:Infinity,Math.max(0,m.z+dz)),bits=Math.max(m.bits,Math.ceil(z)+48)
 const shift=BigInt(bits-m.bits)
 for(const [k,p,d] of [['x',u,dx],['y',v,dy]]){
   m[k]=(m[k]<<shift)+fixed(p-d,bits-m.z)-fixed(p,bits-z)
 }
 m.z=z;m.bits=bits
 if(m.mode===8)constrainWing(m)
}
const axes=(m,u,v,w,h)=>m.mode===8?wingFrame(w,h,m).local(u,v):[u,v]
const span=m=>m.mode===8?wingPitch(hindwing(m))*.001:entryField(m)*2**edgeOf(m)*1e-9
function section(m,point){
 const wing=m.mode===8
 const pitch=span(m)
 const position=wing?wingProjection({...m,...point},1,1).slice(3,5).map(x=>x*.001*pitch):
   [point.x,point.y].map(x=>slideTicks(x,point.bits,entryField(m)*2**edgeOf(m)))
 const seed=m.seed%16777216
 const {model,selected,point:positionTicks}=materialPoint(materialOf(m),seed,position,m.sample)
 return {positionTicks,seed,selected,offset:displacement(model,m.sample)}
}
function differential(m,w,h){
 if(m.mode!==8)return [1,0,0,-1]
 const {theta}=wingFrame(w,h,m)
 const c=Math.cos(theta),s=Math.sin(theta)
 return [c,-s,-s,-c]
}
const ratio=m=>m.deep?m.deep.nm/m.deep.entry:1
// Historical slide centres can carry thousands of fractional bits.
// Keep the integral origin in ticks. Scale a short mantissa only after
// subtraction, including after a return to ordinary magnification.
function inTicks(d,bits){
 const tail=Math.max(0,Math.floor(bits)-112)
 return BigInt(Math.round(d*2**(bits-tail)))<<BigInt(tail)
}
function localValue(n,bits){
 const tail=Math.max(0,bits-112)
 return Number(n>>BigInt(tail))/2**(bits-tail)
}
const difference=(a,b,k)=>localValue(a[k]-(b[k]<<BigInt(a.bits-b.bits)),a.bits)
// Add only short displacements to the signed dyadic position. A gate
// can remain sub-pixel even if the old slide origin is far from zero.
function at(m,u,v,w,h){
 const q=m.deep&&m.pin?m.pin:m
 const bits=Math.max(q.bits,Math.ceil(totalZoom(m))+48)
 const [a,b]=axes(m,u+(m.deep?.x??0),v+(m.deep?.y??0),w,h)
 const correction=m.deep?section(m,q).offset:[0,0]
 const tick=(k,d)=>(q[k]<<BigInt(bits-q.bits))+inTicks(d*ratio(m),bits-m.z)+
   inTicks(correction[+(k==='y')]/span(m),bits)
 return {bits,x:tick('x',a),y:tick('y',b)}
}
// What the film shows of a slide: which one, the place under its middle, and
// where one film width to the right and one down lead from there, in widths of
// the slide at zoom z. Three of the slides move with their clock.
const alive=[3,4,6]
export function slideWindow(s,w,h){
 const m=s.specimen,k=ratio(m),across=axes(m,1,0,w,h),down=axes(m,0,1,w,h)
 return {slide:[m.mode,m.seed,+!!m.pupal,m.angle,m.view,materialOf(m),m.na,m.offset,m.incident].join(),
   clock:alive.includes(m.mode)?s.time:0,z:m.z,centre:at(m,0,0,w,h),frame:[across[0],down[0],across[1],down[1]].map(v=>v*k)}
}
// So where a point q of the film was in the last picture of the same slide, at
// A q + b, like windowStep in surface-frame.js for a place in the world.
export function slideStep(now,old){
 if(!now||!old||now.slide!==old.slide||now.clock!==old.clock)return null
 const [a,b,c,d]=old.frame,det=a*d-b*c,back=(x,y)=>[(d*x-b*y)/det,(a*y-c*x)/det]
 const bits=Math.max(now.centre.bits,old.centre.bits),tail=Math.max(0,Math.floor(bits-old.z)-112)
 const moved=k=>Number(((now.centre[k]<<BigInt(bits-now.centre.bits))-(old.centre[k]<<BigInt(bits-old.centre.bits)))>>BigInt(tail))*2**(tail+old.z-bits)
 const zoom=2**(old.z-now.z),[xx,xy,yx,yy]=now.frame.map(v=>v*zoom)
 const x=back(xx,yx),y=back(xy,yy),slide=back(moved('x'),moved('y')),A=[x[0],y[0],x[1],y[1]]
 // Nothing is left of a picture that lies elsewhere.
 return [...A,...slide].every(v=>Math.abs(v)<1e4)?{turned:false,A,b:slide,distances:[1,1]}:null
}
export function onSpecimen(m,point){
 if(m.mode!==8)return true
 const [,,,x,y]=wingProjection({...m,...point},1,1)
 const hind=hindwing(m)
 return x>=0&&x<999&&y>=wingSection(x,0,hind)-1e-8&&y<=wingSection(x,1,hind)+1e-8
}
function portable(point){
 const {x,y,bits}=point,trim=BigInt(Math.max(0,bits-128))
 return {x:x>>trim,y:y>>trim,bits:Math.min(128,bits)}
}
export function pickSpecimen(m,{x,y,w,h,core}){
 const side=Math.max(w,h)
 const u=(x-w/2)/side,v=(y-h/2)/side
 if(core&&!m.deep)throw Error('Zoom in below 30 µm first.')
 const selected=selectSpecimen(m,u,v,w,h,core)
 return selected?{u:m.anchor[0],v:m.anchor[1],selected}:{u,v,selected}
}
export function selectSpecimen(m,u,v,w,h,core=false){
 const point=at(m,u,v,w,h)
 if(!onSpecimen(m,point))return false
 if(m.deep){
   // Preserve the original optical support. An interior pick is a
   // signed displacement on it, even when the original link had no pin.
   const {nm,x,y}=m.deep
   const J=differential(m,w,h)
   let sample=moveSample(m.sample,J,nm*1e-9,u,-v,-x,y)
   if(core){
     const {selected}=section({...m,sample},m.pin??m)
     const lock=followCore(sample,selected,J,nm*1e-9,u,-v,w,h)
     u=lock.u;v=-lock.v;sample=lock.sample
   }
   if(m.mode===8)m.gateAspect??=w/h
   if(sample)m.sample=sample
   else delete m.sample
   m.pin??=portable(m)
   m.anchor=[u,v]
   Object.assign(m.deep,{x:-u,y:-v})
   return true
 }
 delete m.sample
 if(m.mode===8)m.gateAspect??=w/h
 // An old centre can retain more bits than the chosen patch needs.
 // Keep the exact slide and bound the separate, portable pick address.
 m.pin=m.z<64?portable(point):point
 m.anchor=[u,v]
 return true
}
// A mounted adult wing is surveyed in its parent world. Negative stops
// open its calibrated field rather than clamping to an entire wing.
// Independent historical teaching plates retain their original extent.
export const attachedWing=m=>m.mode===8&&!m.pupal&&m.continuum?.kind==='wing'&&m.continuum.seed===m.seed
export function minimumZoom(m,w,h){
 return attachedWing(m)?Math.log2(entryField(m,w,h)*2**edgeOf(m)/4e16):0
}
// Travel is the finite user-facing axis. The fixed-point operator above
// remains usable for decoding historical slides whose addresses ran deeper.
export function travelScale(m,dz,u=0,v=0,dx=0,dy=0,w=1200,h=820){
 const edge=edgeOf(m),entry=entryField(m,w,h),prior=totalZoom(m)
 if(!Number.isFinite(dz+u+v+dx+dy))return
 const limit=maxDepth(m,w,h)
 const z=prior+dz>=limit-1e-10?limit:Math.max(minimumZoom(m,w,h),prior+dz)
 if(z===prior&&!dx&&!dy)return
 const optical=Math.min(z,edge)-m.z
 if(!m.pin&&m.anchor&&!selectSpecimen(m,...m.anchor,w,h))return
 if(z<0&&!m.pin&&!selectSpecimen(m,u-dx,v-dy,w,h)&&!selectSpecimen(m,0,0,w,h))return
 if(!m.pin&&z>edge&&!m.deep&&(u||v)&&!selectSpecimen(m,u-dx,v-dy,w,h))return
 if(!m.pin&&m.deep&&(Math.abs(m.deep.x-dx)>.24||Math.abs(m.deep.y-dy)>.24))
   selectSpecimen(m,-m.deep.x,-m.deep.y,w,h)
 if(m.pin){
   // Retain the original hit through every subsequent wheel/keyframe.
   // Dragging changes its gate location without changing the site.
   const [a,b]=m.anchor
   const aim=[a+dx,b+dy].map(q=>Math.max(-2,Math.min(2,q)))
   const local=axes(m,...aim,w,h)
   const bits=Math.max(m.bits,Math.ceil(Math.min(z,edge))+48)
   m.bits=bits;m.z=Math.min(z,edge)
   for(const [i,k] of ['x','y'].entries()){
     const shift=BigInt(bits-m.pin.bits)
     const sub=m.sample?inTicks(Number(m.sample[i])/2**80/span(m),bits):0n
     m[k]=(m.pin[k]<<shift)+sub-inTicks(local[i],bits-m.z)
   }
   m.anchor=aim
   if(m.deep||z>edge){
     shiftDepth(m,z,entry)
     if(m.deep)Object.assign(m.deep,{x:-aim[0],y:-aim[1]})
   }
 }else{
   if(optical||(!m.deep&&z<=edge&&(dx||dy)))move(m,optical,...axes(m,u,v,w,h),...axes(m,dx,dy,w,h))
   if(m.deep||z>edge)shiftDepth(m,z,entry,dx,dy)
 }
 if(m.deep&&z===limit)m.deep.nm=minimumField
}
export function layers(m){
 // Keep the original specimen and its fine structure in register.
 // Only historical, out-of-range addresses need the old octave decoder.
 const octave=m.z<=edgeOf(m)?0:m.z/2
 const u=new Float32Array(19),band=Math.floor(octave),t=octave-band,fade=t*t*(3-2*t)
 const fine=m.mode>=4?.045:.22
 for(let i=0;i<3;i++){
   const n=band+i,e=n*2,local=k=>{
     const b=BigInt(m.bits-e)
     return Number(BigInt.asIntN(Number(b)+6,m[k])>>(b-32n))/2**32
   }
   u.set([local('x')*7,local('y')*7,7*2**(e-m.z),[(1-fine)*(1-fade),fine+(1-2*fine)*fade,fine*fade][i],lotSeed(m.seed,n,0)/4294967296],5*i)
 }
 const a=m.angle*Math.PI/180
 u.set([m.mode,Math.cos(a),Math.sin(a),m.seed/4294967296],15)
 return u
}
export function slideParams(m){
 const data=new Float32Array(20)
 data.set(layers(m))
 // Wing relief has its own chart instead of the three generic octaves.
 if(m.mode===8){
   data.fill(0,0,15)
   if(m.incident)data.set([1,...m.incident],0)
 }
 data[19]=m.time||0
 return data
}

const empty=new Float32Array(12)
export function specimenScene(m,detector={},mount){
 const specimen=structuredClone(m)
 return {...generate(11,m.seed),...detector,style:0,optic:0,type:11,seed:m.seed,objects:[],time:m.time||0,
   yaw:0,pitch:0,distance:0,focus:.2,lens:50,stop:1,ev:detector?.ev??0,auto:detector?.auto??true,
   shutter:detector?.shutter??1/250,wb:detector?.wb||5400,
   iso:detector?.iso||100,sensor:detector?.sensor||0,film:detector?.film||0,
   target:[0,0,0],continuum:m.continuum,specimen,...(mount?{mount}:{})}
}
export function specimenInfo(m,aspect){
 const width=fieldOf(m,aspect,1)
 const {name,atom,level,note,title}=describeDepth(m)
 const point=m.pin??(m.anchor?at(m,...m.anchor,aspect,1):m)
 const key=specimenKey(m,point)
 return modelInfo({field:width/1e9,unit:unitLabel(width),material:name,level,title,note,atom,
   ...sampleName(wingSite(m,point,false)?.id??[m.seed,m.mode,key].join('/'),m.sample),science:!!m.deep,model:!!m.deep&&m.view==='model'},m.sample,m.sample&&m.deep?section(m,point).selected:null)
}
export function specimenFrame(s,params,aspect){
 const m={...s.specimen,time:s.time}
 const wing=m.mode===8,ratio=m.deep?m.deep.nm/m.deep.entry:1
 const data=slideParams(m)
 // Below the last slide a drag moves the gate, and the relief with it.
 const centre=m.deep?at(m,0,0,aspect,1):null
 const dx=centre?difference(centre,m,'x'):0,dy=centre?difference(centre,m,'y'):0
 if(!wing&&m.deep)for(let k=2;k<15;k+=5){
   data[k-2]+=dx*data[k]*2**m.z;data[k-1]+=dy*data[k]*2**m.z
   data[k]*=ratio
 }
 params.set([11,m.seed&65535,m.seed>>>16,m.deep?.entry||0],1324)
 // The objective blurs what is out of its focus, and no photographic lens does.
 params[34]=1e30
 params.set(data,1344)
 if(wing){
   const p=wingProjection(m,aspect,1)
   p[2]*=Math.max(1,aspect)*ratio
   p[3]+=1000*dx;p[4]+=1000*dy
   params.set(p,1364)
   params[1370]=m.angle
   params[1371]=wingStrip(wingId(m.continuum))
 }
 // A probe needs the address of the surface at every stop. A drawing only
 // starts below the last slide.
 if(m.deep||!isModel(s)){
   const nm=fieldOf(m,aspect,1),point=m.pin??m
   const {x,y}=m.deep??{x:-(m.pin?m.anchor[0]:0),y:-(m.pin?m.anchor[1]:0)}
   const {positionTicks,seed,selected}=section(m,point)
   const J=differential(m,aspect,1)
   params.set([nm*1e-9,-x,y,materialOf(m),0,0,...J,
     seed,seed&65535,seed>>>16,data[16],data[17],m.mode],1280)
   params[1308]=1
   params[1311]=1/.56
   params.set(nanoOrigin(positionTicks,J,nm*1e-9,-x,y),1317)
   if(nm<451)putLattice(params,selected)
 }
 return {geometry:{source:wing?wingGeometry(hindwing(m)):empty},dynamic:null,params}
}
