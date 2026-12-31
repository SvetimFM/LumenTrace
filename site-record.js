import {onShirt} from './tailoring.js?v=a24778a34563'
import {inspectionNear} from './zoom.js?v=a24778a34563'
import {compositions} from './composition.js?v=a24778a34563'
import {flightPose} from './flight.js?v=a24778a34563'
import {validSample} from './lattice.js?v=a24778a34563'
// Public setup links carry a bounded numeric address. The serializer
// intentionally ignores screenshots, user labels, imported profiles,
// map records, solver caches and all unrecognised properties.
import {nameSite} from './surface-site.js?v=a24778a34563'
import {endField,relayFraction} from './inspection.js?v=a24778a34563'

const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const uint=(x,max=0xffffffff)=>Number.isInteger(x)&&range(x,0,max)
const tuple=(a,n)=>Array.isArray(a)&&a.length===n
const vector=(a,max=2,n=3)=>tuple(a,n)&&a.every(x=>range(x,-max,max))
const triad=a=>[a[0],a[1],a[2]]
export function siteRecord(s){
 const d=s.inspect,{site:p,base:b}=d
 if(!p||!b?.field||s.privatePin||s.surround?.ground?.privatePin||s.paneSite?.privatePin)return null
 const patch=p.patch
 const id=patch?.id==='waterfront'?0:patch?.id
 const value=[
   [s.type,d.field,d.amount,d.distance??b.range,d.panX||0,d.panY||0],
   [triad(b.eye),b.range,b.near,b.field,b.u,b.v,b.aspect,b.yaw,b.pitch,b.meter,...(b.shift||[])],
   [p.entity,p.seed,p.type,p.theme,p.material,p.mode,+p.fallback,p.object??null,p.wing??0],
   triad(p.rest),triad(p.normal),p.restNormal?triad(p.restNormal):null,p.uv?[p.uv[0],p.uv[1]]:null,
   patch?[id,triad(patch.anchor),patch.heading||0,+!!patch.waterfront]:null
 ]
 if(p.sample)value[0].push(p.sample.slice())
 // A negative lens says that the pupil was closed from the start. A zero and
 // two lengths at the end say where the glass of a prime showed the subject
 // when the macro began. A closed pupil no longer needs them.
 const aside=b.aside&&d.relay<1?[0,...b.aside]:[]
 if(b.offset)value[1].push([...b.offset,b.focus,b.closed?-b.lens:b.lens,...(b.survey||b.through||[]),...aside])
 if(p.district||p.instance!=null)value[2].push(+!!p.district)
 if(p.instance!=null)value[2].push(p.instance)
 if(p.flight)value.push(p.flight.slice(0,12))
 if(p.actor)value.push(p.actor.slice(0,4))
 if(p.botany)value.push(p.botany.slice(0,5))
 if(p.drop!=null)value.push([p.drop,p.radius])
 if(p.cell){
   const {kind,x,y,z,r,key,drift,a,b,part}=p.cell
   value.push([kind,x,y,z,r,key,drift,a,b,part])
 }
 return readSite(s,value)?value:null
}
export function readSite(s,value){
 if(!(tuple(value,8)||tuple(value,9))||s.privatePin||s.paneSite?.privatePin||s.surround?.ground?.privatePin)return null
 const [pose,camera,header,rest,normal,restNormal,uv,patch]=value
 const calibrated=tuple(camera,11)||tuple(camera,13)
 const base=calibrated?camera.slice(0,-1):camera
 const optics={}
 if(calibrated){
   if(!Array.isArray(camera.at(-1)))return null
   const data=[...camera.at(-1)],aside=[7,21].includes(data.length)?data.splice(-3):null
   if(aside&&(aside[0]!==0||!vector(aside,4e9)))return null
   if(!(tuple(data,4)||s.type===13&&tuple(data,18)&&vector(data.slice(4),4e9,14)&&range(data[13],1e-7,1e6)&&range(data[17],1e-6,1e10)||tuple(data,6)&&base.length===12&&vector(data.slice(4),180,2))||
       !vector(data.slice(0,2),4e9,2)||!range(data[2],.0001,4e9)||!range(Math.abs(data[3]),1,2400))return null
   Object.assign(optics,{offset:data.slice(0,2),focus:data[2],lens:Math.abs(data[3])})
   if(data[3]<0)optics.closed=true
   if(data.length===6)optics.survey=data.slice(4)
   if(data.length===18)optics.through=data.slice(4)
   if(aside)optics.aside=aside.slice(1)
 }
 if(!(tuple(pose,6)||tuple(pose,7))||!(tuple(base,10)||tuple(base,12)&&s.type===6&&vector(base.slice(10),.5,2))||!(tuple(header,9)||tuple(header,10)&&header[9]===1||tuple(header,11)&&uint(header[9],1)&&uint(header[10])))return null
 const [type,field,amount,distance,panX,panY]=pose
 const [eye,r,near,width,u,v,aspect,yaw,pitch,meter]=base
 const [entity,seed,shape,theme,material,mode,fallback,object,wing]=header
 if(s.type!==type||!range(field,endField,4e7)||!range(amount,-100,100)||
   !range(distance,inspectionNear(s),4e9)||!vector([panX,panY],100,2)||
   !vector(eye,4e9)||!range(r,inspectionNear(s),4e9)||!range(near,inspectionNear(s),r)||!range(width,1e-10,4e7)||
   Math.abs(width/2**amount/field-1)>1e-9||!vector([u,v],2,2)||!range(aspect,.005,200)||
   !range(yaw,-200,200)||!range(pitch,-1.571,1.571)||!range(meter,-1.5,3)||
   !uint(entity)||!uint(seed,16000000)||!range(shape,-256,4096)||!range(theme,-2e7,2e7)||
   !uint(mode,8)||!uint(material,compositions.length-1)||!uint(fallback,1)||object!==null&&!uint(object)||
   !vector(rest,4e6)||!vector(normal)||restNormal!==null&&!vector(restNormal)||
   ![0,1,-1,2,-2].includes(wing))return null
 if(wing&&(![6,7].includes(type)||mode!==8||object!==null||!restNormal||!vector(uv,1.001,2)))return null
 const plant=value.length===9&&tuple(value[8],5)
 if(!wing&&(patch!==null&&!plant||uv!==null))return null
 const site={entity,seed,type:shape,theme,material,mode,fallback:!!fallback,rest,normal,finish:null}
 if(pose.length===7){
   const local=pose[6]
   if(!validSample(local))return null
   site.sample=local.slice(0,2)
 }
 if(optics.through&&!header[9])return null
 if(header.length===11)site.instance=header[10]
 if(header[9]){
   if(!(s.type===7&&s.surround||s.type===13&&s.lightField>=3)||shape>=30||wing)return null
   site.district=true
 }
 if(value.length===9&&tuple(value[8],4)){
   const [key,car,joint,finish]=value[8]
   const mesh=shape===26&&car===0&&(onShirt(joint)?
     vector(rest,.3)&&rest[2]===0&&finish>=200&&finish<=400:
     joint>0&&joint<256&&(finish===297||finish===298))
   if(!(type===6||site.district)||object!==null||wing||!restNormal||!range(key,0,1)||
     !uint(car,1)||!Number.isInteger(joint)||!range(joint,-6,32767)||!uint(finish,4095)||
     !vector(rest,20)||!mesh&&![7,9,10,11,12,13,14,15,17,22,24,25].includes(shape))return null
   site.actor=value[8].slice()
 }else if(value.length===9&&tuple(value[8],12)){
   // Kind, lane seed, member, flags, two world points or ellipse
   // dimensions, orientation, and a stable joint number. No payloads.
   const f=value[8],[kind,key,member,flags]=f
   if(!(type===6||site.district)||shape!==9||object!==null||wing||!restNormal||
      !uint(kind,1)||!uint(key,0xffffffff+1024)||!uint(member,64)||!uint(flags,kind?1:7)||
      !vector(f.slice(4,11),4e6,7)||!uint(f[11],42)||!vector(rest,2)||
      mode!==(kind?5:1)||theme!==(kind?85:86))return null
   if(kind?member||f[10]!==0:!range(f[7],.01,500)||!range(f[8],.01,500)||
      Math.abs(Math.hypot(f[9],f[10])-1)>1e-6)return null
   if(!flightPose(s,f))return null
   site.flight=f.slice()
 }else if(plant){
   const [group,part,...p]=value[8]
   const valid=type===9?group===0&&patch===null&&[34,35,36,37].includes(shape):
     [6,7].includes(type)&&(type===7||!!patch)&&[31,32,33,36,38,39].includes(shape)&&
     Number.isInteger(group)&&group!==0&&range(group,-2,17)
   if(!valid||object!==null||wing||!restNormal||!part||!uint(part,4095)||!vector(p,1.0001))return null
   site.botany=value[8].slice()
 }else if(value.length===9&&s.field==='drop'){
   if(type!==6||shape!==9||object!==null||wing||!restNormal||!tuple(value[8],10))return null
   const [kind,x,y,z,r,key,drift,a,b,part]=value[8]
   if(!uint(kind,6)||!vector([x,y,z],4e6)||!range(r,kind===6?.005:.01,4)||kind===6&&part!==0||!range(key,0,1)||
     !range(drift,0,5)||!vector([a,b],8,2)||!uint(part,255)||!vector(rest,5))return null
   site.cell={kind,x,y,z,r,key,drift,a,b,part}
 }else if(value.length===9){
   if(type!==13||shape!==62||object!==null||!tuple(value[8],2))return null
   const [drop,radius]=value[8]
   if(!uint(drop)||!range(radius,.001,200)||Math.hypot(...rest)>radius*.001+.000001)return null
   Object.assign(site,{drop,radius})
 }
 // Free surfaces use a horizontal rest chart, including through a pane.
 // Older static hits retained a displaced y with no undeformed normal.
 if(object===null&&restNormal&&rest[1]===0&&
   (type<6&&shape===-1||(type===6||type===10||site.district)&&shape===4))site.water=true
 if(restNormal)site.restNormal=restNormal
 if(object!==null)site.object=object
 if(wing)Object.assign(site,{wing,uv})
 if(patch){
   if(!tuple(patch,4)||!vector(patch[1],4e6)||!range(patch[2],-20,20)||!uint(patch[3],1)||
     !(uint(patch[0])||typeof patch[0]==='string'&&/^[a-z0-9-]{1,16}$/.test(patch[0])))return null
   site.patch={id:patch[3]?'waterfront':patch[0],anchor:patch[1],heading:patch[2],waterfront:!!patch[3]}
 }
 if(wing&&type===6&&!patch)return null
 return {field,amount,distance,panX,panY,site:nameSite({...site,registered:true}),...(calibrated?{relay:optics.closed?1:relayFraction(amount)}:{}),
   base:{...optics,eye,range:r,near,field:width,u,v,aspect,yaw,pitch,meter,...(base.length===12?{shift:base.slice(10)}:{})}}
}
