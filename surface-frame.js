// Local linearization of a picked surface. Coordinates on the terrain and
// on a prop are evaluated in double precision before crossing the ABI.
// The chart uses micrometres, the sensor uses metres and model fields use nm.
import {siteBasis,siteOwner,nameSite,metricChart} from './surface-site.js?v=1f299a82ae99'
import {frameBasis} from './spatial.js?v=1f299a82ae99'
import {nanoOrigin,nanoTicks,metric,displacement,putLattice,moveSample,followCore,screen} from './lattice.js?v=1f299a82ae99'
import {sectionEntrance,scaleInfo} from './matter-depth.js?v=1f299a82ae99'
import {stageTurn,isModel} from './probe.js?v=1f299a82ae99'
import {secondChart} from './wing.js?v=1f299a82ae99'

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
function chart(s,site,basis=frameBasis(s),staged=true){
 const [axis,r,up]=basis
 const {n:normal,a,b,axes,metres}=siteBasis(s,site),n=unit(normal)
 const incidence=dot(n,axis)
 const projection=v=>v.map((x,i)=>x-axis[i]*dot(n,v)/(Math.sign(incidence||1)*Math.max(.14,Math.abs(incidence))))
 const x=projection(r),y=projection(up)
 const J=[dot(a,x),dot(b,x),dot(a,y),dot(b,y)]
 const flat={J,cosine:Math.max(.14,Math.abs(incidence)),lean:[dot(axis,a),dot(axis,b)]}
 return {axis,n,a,b,axes,metres,...(staged?stage(s,flat):flat)}
}
// Undo the foreshortening along the direction of the tilt, in the plane
// of the chart. The picked site is the pivot. A site behind glass keeps
// the refracted projection that its pane supplies.
function stage(s,flat){
 const {J,lean:[u,v]}=flat,{field,base}=s.inspect??{}
 const turn=isModel(s)||base?.through||!field?0:stageTurn(field),r=Math.hypot(u,v)
 if(!turn||!r)return flat
 const e=[u/r,v/r]
 const stretch=Math.hypot(e[0]*J[0]+e[1]*J[1],e[0]*J[2]+e[1]*J[3])
 const k=stretch**-turn-1
 const along=(a,b)=>{const d=k*(a*e[0]+b*e[1]);return [a+d*e[0],b+d*e[1]]}
 const left=Math.min(1,stretch**(turn-1)),side=Math.sqrt(1-left*left)
 return {J:[...along(J[0],J[1]),...along(J[2],J[3])],cosine:left,lean:[side*e[0],side*e[1]]}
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
 // The stage turns the specimen, never the camera that keeps it in place.
 const basis=chart(s,site,axes,false)
 const {model}=metricChart(s,site,basis)
 const [x,y]=screen(basis.J,displacement(model,site.sample,d.relay))
 return [u-x/field,v-y/field]
}
// What a picture of a tracked place shows. A point q of the film, in parts of
// its longer side from the middle and upwards, shows what lies field * J * (q -
// gate) away from the place, in its own plane. The direction of view stays, and
// the eye only comes closer and then stands still.
export function surfaceWindow(s){
 const d=s.inspect
 if(!d?.site||!d.base||!d.field||!d.distance||!d.support||d.base.through||s.optic)return null
 const {site,base,field,distance,panX=0,panY=0}=d,frame=chart(s,site)
 const [x,y]=screen(frame.J,displacement(metricChart(s,site,frame).model,site.sample,d.relay))
 const rest=base.offset?(1-(d.relay??1))/base.field:0,[ox,oy]=base.offset||[0,0]
 return {J:frame.J,axis:frame.axis,field,distance,support:Array.from(d.support),
   gate:[base.u+panX-x/field+rest*ox,base.v+panY-y/field+rest*oy]}
}
// So where a point of the film was in the last picture of the same place is
// known at any magnification: at A q + b, here with y downwards. Behind the
// plane of the place, at 1 + e times its distance, at (A q (1 + e) + b) / (1 +
// e'). If the view has turned, that only holds in this plane.
export function windowStep(now,old){
 if(!now||!old)return null
 const apart=Math.hypot(...now.support.map((x,i)=>x-old.support[i]))
 if(apart>.001*Math.min(now.field,old.field)+1e-13)return null
 const zoom=now.field/old.field,[a,b,c,d]=now.J
 const [xx,yx]=screen(old.J,[a,b]),[xy,yy]=screen(old.J,[c,d]),[u,v]=now.gate
 const turned=now.axis.reduce((sum,x,i)=>sum+x*old.axis[i],0)<1-1e-12
 return {turned,A:[zoom*xx,-zoom*xy,-zoom*yx,zoom*yy],
   b:[old.gate[0]-zoom*(xx*u+xy*v),zoom*(yx*u+yy*v)-old.gate[1]],distances:[now.distance,old.distance]}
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
 const {n,a,b,cosine,lean,J}=frame
 const {position,selected,index,model,point,pitch}=metricChart(s,site,frame)
 const [u0,v0]=position.map(x=>x*1e6)
 const offset=displacement(model,site.sample,d.relay)
 const [du,dv]=offset.map(x=>x*1e6)
 if(field<451e-9)putLattice(u,selected)
 // At a refracting boundary paneSetup supplies the actual inverse
 // projection. Do not approximate it using the unrefracted camera.
 if(base.through)u.set([1,...offset.map(x=>x/field)],1363)
 const [x0,ix,hx]=opticalOrigin(u0,du),[y0,iy,hy]=opticalOrigin(v0,dv)
 u.set([ix,hx,iy,hy,index,d.distance??s.focus],1389)
 // The rest chart of a wing holds its veins and hairs. Its unit is a
 // thousandth of the span, "pitch" is in micrometres for all of it.
 if(site.wing)u.set([pitch/1000,(u0+du)*1000/pitch,(v0+dv)*1000/pitch,Math.abs(site.wing)===2?secondChart:0],1366)
 const cx=base.u+(d.panX||0),cy=base.v+(d.panY||0)
 const anchor=d.relay==null||d.relay===1?point:position.map((q,i)=>metric(q)+metric(offset[i]))
 const angle=s.az??(s.lights?.[0]?.direction||0)*Math.PI/180
 const seed=site.seed
 u.set([field,cx,cy,site.material,
   x0,y0,...J,
   site.seed,seed&0xffff,seed>>>16,Math.cos(angle),Math.sin(angle),site.mode,
   ...d.point,...n,...a,...b,cosine,...lean,
   2**(s.auto?-(d.meter||0):0),s.type<6&&index>=0?index:site.type,0,0,0,0,
   // A refracted pupil is fitted in the kernel, after the glass and
   // district share the same coordinates. Carry its support until then.
   ...(base.through?position.flatMap(q=>nanoTicks(metric(q))):nanoOrigin(anchor,J,field,cx,cy))],1280)
}
// Where the picked place lies in its own chart, in micrometres and doubles.
export function chartPlace(s){
 const d=s.inspect,{position,model}=metricChart(s,d.site,chart(s,d.site)),offset=displacement(model,d.site.sample,d.relay)
 return position.map((x,i)=>(x+offset[i])*1e6)
}
