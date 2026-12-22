// Local linearization of a picked surface. Coordinates on the terrain and
// on a prop are evaluated in double precision before crossing the ABI.
// The chart uses micrometres, the sensor uses metres and model fields use nm.
import {siteBasis,siteOwner,nameSite,metricChart} from './surface-site.js?v=2dd5bd0e76d4'
import {frameBasis} from './spatial.js?v=2dd5bd0e76d4'
import {nanoOrigin,nanoTicks,metric,displacement,putLattice,moveSample,followCore,screen} from './lattice.js?v=2dd5bd0e76d4'
import {sectionEntrance,scaleInfo} from './matter-depth.js?v=2dd5bd0e76d4'

const dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0)
const unit=v=>v.map(x=>x/(Math.hypot(...v)||1))
// Every octave divides 128 µm. Send a short signed residual to the
// device, plus integer tile and page. Neighbours carry across both.
function opticalOrigin(um,offset=0){
 const base=Math.round(um/128)
 const residual=um-128*base+offset
 const carry=Math.round(residual/128),tile=base+carry
 return [residual-128*carry,tile&65535,Math.floor(tile/65536)]
}
// The chart Jacobian takes an offset at the focal plane into the
// undeformed material. Its inverse projects a stored offset as the object
// moves. Keep all fine residuals off the absolute camera position.
function chart(s,site,basis=frameBasis(s)){
 const [axis,r,up]=basis
 const {n:normal,a,b,axes,metres}=siteBasis(s,site),n=unit(normal)
 const incidence=dot(n,axis)
 const projection=v=>v.map((x,i)=>x-axis[i]*dot(n,v)/(Math.sign(incidence||1)*Math.max(.14,Math.abs(incidence))))
 const x=projection(r),y=projection(up)
 const J=[dot(a,x),dot(b,x),dot(a,y),dot(b,y)]
 return {axis,n,a,b,incidence,axes,metres,J}
}
export function trackedInfo(s,d=s.inspect){
 const {site,field}=d||{}
 const selected=site?.sample&&field<sectionEntrance*1e-9?metricChart(s,site).selected:null
 return scaleInfo(d,selected)
}
export function surfaceGate(s,axes){
 const d=s.inspect,{site,base,field,panX=0,panY=0}=d
 const u=base.u+panX,v=base.v+panY
 if(!site||d.relay===0&&!site.sample)return [u,v]
 const basis=chart(s,site,axes)
 const {model}=metricChart(s,site,basis)
 const [x,y]=screen(basis.J,displacement(model,site.sample,d.relay))
 return [u-x/field,v-y/field]
}
// Once inside the illustrative probe the clicked section is finer than
// the district intersection. Extend its addressed chart, retaining its
// parent. A subsequent pick inside a molecule stays on the same model.
export function sectionPick(s,{x,y,w,h,core},pupil){
 const d=s.inspect
 if(!d?.site||!d.base?.field||!(d.field<sectionEntrance*1e-9))return null
 const {site,field,base}=d
 let u=(x-.5*w)/Math.max(w,h),v=(.5*h-y)/Math.max(w,h)
 const dx=u-base.u,dy=v-base.v,px=d.panX||0,py=d.panY||0
 const basis=chart(s,site),{n}=basis
 const J=pupil??basis.J
 let sample=moveSample(site.sample,J,field,dx,dy,px,py)
 if(core){
   const {selected}=metricChart(s,{...site,sample},basis)
   const lock=followCore(sample,selected,J,field,u,v,w,h)
   u=lock.u;v=lock.v;sample=lock.sample
 }
 const next=structuredClone(site)
 if(sample)next.sample=sample
 else delete next.sample
 nameSite(next)
 const {objects}=siteOwner(s,site)
 const index=site.object==null?-4:objects.findIndex((o,i)=>(o.entity??i)===site.object)
 const hit=[index,d.distance,...d.point,site.type,...n,site.theme,...(site.uv||[0,0])]
 hit.section={site:next,u,v}
 hit.meter=d.base.meter
 return hit
}
export function packSite(s,u,basis){
 const d=s.inspect
 if(!d?.site||!d.field||!d.base||d.field>.08)return
 const {base,site,field}=d
 u[1327]=sectionEntrance
 const frame=chart(s,site,basis)
 const {axis,n,a,b,incidence,J}=frame
 const {position,selected,index,pitch,model,point}=metricChart(s,site,frame)
 const [u0,v0]=position.map(x=>x*1e6)
 const offset=displacement(model,site.sample,d.relay)
 const [du,dv]=offset.map(x=>x*1e6)
 if(field<451e-9)putLattice(u,selected)
 // At a refracting boundary paneSetup supplies the actual inverse
 // projection. Do not approximate it using the unrefracted camera.
 if(base.through)u.set([1,...offset.map(x=>x/field)],1363)
 const [x0,ix,hx]=opticalOrigin(u0,du),[y0,iy,hy]=opticalOrigin(v0,dv)
 u.set([ix,hx,iy,hy,index,d.distance??s.focus],1389)
 const cx=base.u+(d.panX||0),cy=base.v+(d.panY||0)
 const anchor=d.relay==null||d.relay===1?point:position.map((q,i)=>metric(q)+metric(offset[i]))
 const angle=s.az??(s.lights?.[0]?.direction||0)*Math.PI/180
 const seed=site.seed
 u.set([field,cx,cy,site.material,
   x0,y0,...J,
   site.seed,seed&0xffff,seed>>>16,Math.cos(angle),Math.sin(angle),site.mode,
   ...d.point,...n,...a,...b,Math.max(.14,Math.abs(incidence)),dot(axis,a),dot(axis,b),
   2**(s.auto?-(d.meter||0):0),s.type<6&&index>=0?index:site.type,site.theme,...(site.uv||[0,0]),pitch,
   // A refracted pupil is fitted in the kernel, after the glass and
   // district share the same coordinates. Carry its support until then.
   ...(base.through?position.flatMap(q=>nanoTicks(metric(q))):nanoOrigin(anchor,J,field,cx,cy))],1280)
}
