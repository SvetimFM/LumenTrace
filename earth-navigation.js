import {shifted} from './relief.js?v=21db25e10399'
import {frameBasis,nadir} from './spatial.js?v=21db25e10399'
import {filmScale} from './world.js?v=21db25e10399'
import {metres} from './zoom.js?v=21db25e10399'
import {rad,spots,sunlight,wrap,zone,project,meters} from './mapdata.js?v=21db25e10399'
import {orbitHeight,viewHeading,orbitProgress,ceiling} from './earth-flight.js?v=21db25e10399'
import {pier} from './continuum.js?v=21db25e10399'

const {sin,cos,asin,atan2,hypot,max,min,sqrt}=Math
const R=6371
// Include both sides of the Seattle pier, 267 m from the district origin.
export const chartRadius=.29
const names={seattle:'Seattle',tokyo:'Tokyo',nyc:'New York',paris:'Paris',london:'London',venice:'Venice'}
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const pins=spots.map(([place,city,y,x],i)=>({
 city,name:names[city],place:city==='seattle'?'Waterfront':place,i,
 lat:city==='seattle'?pier.lat:y,lon:city==='seattle'?pier.lon:x,
 // The Seattle waterfront focus and the bundled map origin are distinct.
 origin:[y,x]
})).sort((a,b)=>a.city==='seattle'?-1:b.city==='seattle'?1:0)

export function pinAt(lat,lon){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85)return null
 if(lon>=180||lon< -180)lon=wrap(lon)
 const near=(a,b)=>Math.abs(lat-a)<1e-7&&Math.abs(lon-b)<1e-7
 const match=pins.find(p=>near(p.lat,p.lon))
 return match||{city:null,name:'Map pin',lat,lon}
}

export function instant(s){
 const local={...s}
 sunlight(local)
 return Date.parse(local.date+'T00:00:00Z')+(local.hour-local.offset)*3600000
}
export function localClock(utc,pin){
 const tz=zone(pin.lat,pin.lon)
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',fractionalSecondDigits:3}).formatToParts(utc)
 const p=Object.fromEntries(parts.map(f=>[f.type,f.value]))
 return {date:p.year+'-'+p.month+'-'+p.day,hour:+p.hour+p.minute/60+p.second/3600+p.fractionalSecond/3600000,zone:tz}
}
// A time-of-day command is local to the selected pin. Only the instant
// changes. The pin, the travelling eye and the world clock's reference
// meridian are independent and can lie on opposite sides of a date line.
export function conditions(source,pin,values){
 const patch={}
 if(values.hour!=null||values.date!=null){
   const local=localClock(instant(source),pin)
   const date=values.date??local.date,hour=values.hour??local.hour
   const clock=localClock(instant({lat:pin.lat,lon:pin.lon,date,hour}),source)
   patch.date=clock.date;patch.hour=clock.hour
 }
 for(const [input,key] of [['wind','wind'],['time','time'],['haze','weather'],['wetness','rain']])
   if(values[input]!=null)patch[key]=values[input]
 return patch
}
export function landing(s,p){
 const {seed,time,weather,wind,rain}=s
 const {lat,lon,city}=p
 const {date,hour}=localClock(instant(s),p)
 return {seed,time,weather,wind,rain,lat,lon,city,date,hour}
}
export function frame(lat,lon){
 const s=sin(lon*rad),c=cos(lon*rad),a=sin(lat*rad),b=cos(lat*rad)
 return [-s,0,c,-a*c,b,-a*s,b*c,a,b*s]
}
const axis=(m,x,y,z)=>[0,1,2].map(i=>m[i]*x+m[3+i]*y+m[6+i]*z)
const dot=(m,v,i)=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]
// The district atmosphere is evaluated at its tangent origin even if
// the atlas is the only resident geometry. Its local sun must not move
// when a street mesh is evicted or the camera crosses the district.
export function chartSun(view,sun){
 const origin=pins.find(pin=>pin.city===view.chart)?.origin
 if(!origin||!view.groundSeed)return
 const axes=frame(...origin)
 return [atan2(dot(axes,sun,0),dot(axes,sun,3)),asin(clamp(dot(axes,sun,6),-1,1))]
}
export function sunlightVector(state){
 const s={...state}
 sunlight(s)
 return axis(frame(s.lat,s.lon),sin(s.az)*cos(s.alt),cos(s.az)*cos(s.alt),sin(s.alt))
}
// Inverse of shifted() at the extract's scale. The latitude derivative
// alone drifts millimetres across a bed and metres across a district.
// Wrap the longitude delta before projecting so the date line is continuous.
export function chartOffset(lat0,lon0,lat,lon){
 const [x0,y0]=project(lat0,lon0),[x,y]=project(lat,lon0+wrap(lon-lon0))
 const m=meters(lat0)*.001
 return [(x-x0)*m,(y0-y)*m]
}
export function chartAt(lat,lon){
 let chart=null,centre=[0,0],distance=200
 for(const {origin:[y,x],city} of pins){
   const delta=chartOffset(y,x,lat,lon)
   const d=hypot(...delta)
   if(d<distance){distance=d;chart=city;centre=delta}
 }
 return {chart,centre,distance}
}
// A pullback follows a straight line in the site's tangent plane. Do
// the change of basis in double precision, including roll. Choosing the
// eye's tangent plane first would make the ray graze the globe and lose
// the original material well before the far end of an oblique pullback.
// A surveyed hit also carries its original camera's angular displacement.
export function eyeFromSite({lat,lon},arm,axes,survey,t=0){
 const base=frame(lat,lon)
 const reference=survey&&t?frame(lat+t*survey[0],lon+t*survey[1]):base
 const global=([east,up,north])=>axis(reference,east,north,up)
 const v=global(arm)
 // The underlying site is at the datum. The arm includes its altitude
 // in the vertical coordinate, also when a survey lens is shifted.
 const [x,y,z]=v.map((v,i)=>v+base[6+i]*1000*R)
 const eye={lat:atan2(y,hypot(x,z))/rad,lon:atan2(z,x)/rad}
 const local=frame(eye.lat,eye.lon)
 const transform=a=>{
   const q=global(a)
   return [dot(local,q,0),dot(local,q,6),dot(local,q,3)]
 }
 const height=hypot(x,y,z)-1000*R
 // Columns of the rigid map from the surveyed east, up, north
 // axes to orbital east, north, up. Translation is resolved in JS
 // before either local frame is rounded to the kernel's precision.
 const rotation=[[1,0,0],[0,1,0],[0,0,1]].flatMap(a=>{
   const [x,y,z]=transform(a)
   return [x,z,y]
 })
 const origin=[0,1,2].map(i=>(i===2?height:0)*.001-
   (arm[0]*rotation[i]+arm[1]*rotation[3+i]+arm[2]*rotation[6+i])*.001)
 return {eye,height,axes:axes.map(transform),rotation,origin}
}
// Ray directions use a unit *axial* component. This keeps lens depth
// (and therefore field) distinct from slant range, including a tilted
// view grazing the horizon. Coordinates here are east, up and north.
function cameraAxes({yaw=0,pitch=nadir,axes}){
 return axes??frameBasis({yaw,pitch})
}
export function projectPin(view,{lat,lon,elevation=0}){
 const {basis,camera:[cx,cy,f,h],height}=view
 const target=frame(lat,lon).slice(6)
 const radius=R+.001*elevation,k=radius*dot(basis,target,6)
 if(k*(R+h)<=R*R)return null
 const direction=[radius*dot(basis,target,0),k-(R+h),radius*dot(basis,target,3)]
 const [axis,right,up]=cameraAxes(view)
 const depth=dot(axis,direction,0)
 if(depth<=0)return null
 return [cx+dot(right,direction,0)*f/depth,height-cy-dot(up,direction,0)*f/depth]
}
export function orbitView(state,width,height){
 const {lat,lon,progress=0,dx=0,dy=0}=state
 // Explicit camera tracks can rotate the planet even at full altitude.
 // Ordinary flights still level the horizon automatically on ascent.
 const h=orbitHeight(progress),yaw=state.manualHeading?state.yaw:viewHeading(state.yaw||0,h)
 const m=smooth((h-550)/12950)
 const cameraLat=clamp(state.eye?.lat??lat-13*m+dy,-89.999,89.999)
 const cameraLon=wrap(state.eye?.lon??lon+12*m+dx)
 const basis=frame(cameraLat,cameraLon)
 const wide=width>height*1.08
 const f=state.lens?filmScale({lens:state.lens,sensor:state.sensor},width,height):min(width,height)*(.88+.405*m)
 const cx=width*(.5+.087*m*wide),cy=height*(.5+.064*m*(!wide))
 const view={...chartAt(cameraLat,cameraLon),yaw,pitch:state.pitch??nadir,lens:state.lens,focus:state.focus,
    manualPitch:state.pitch!=null,pin:{lat,lon},basis,camera:[cx,cy,f,h],height,width,eye:{lat:cameraLat,lon:cameraLon}}
 view.marker=projectPin(view,state)
 return view
}
// Inverse perspective projection from CSS or framebuffer pixels, whichever
// dimensions were used in orbitView. Twice the near-root numerator avoids
// cancellation as the eye approaches the surface.
export function surfaceRay(view,x,y){
 const {basis,camera:[cx,cy,f,h],height}=view
 const [axisZ,right,up]=cameraAxes(view)
 const u=(x-cx)/f,v=(height-y-cy)/f
 const d=axisZ.map((a,i)=>a+u*right[i]+v*up[i])
 const r=R+h,b=-r*d[1],c=h*(2*R+h)
 const disc=b*b-c*(1+u*u+v*v)
 if(b<=0||disc<0)return null
 const t=c/(b+sqrt(disc))
 const n=axis(basis,d[0]*t/R,d[2]*t/R,(r+d[1]*t)/R)
 return {d,depth:t*1000,point:{lat:asin(clamp(n[1],-1,1))/rad,lon:wrap(atan2(n[2],n[0])/rad)}}
}
export function pickEarth(view,x,y){
 return surfaceRay(view,x,y)?.point??null
}
// Pass the surveyed ray to the resident district without rotating it
// to nadir, changing the gate, or selecting another point on arrival.
export function surveyRay(view,gate){
 const {x,y,w,h}=gate
 const ray=surfaceRay(view,x,y)
 if(!ray||Math.abs(ray.point.lat)>85)return null
 const [cx,cy,f]=view.camera
 const point=pinAt(ray.point.lat,ray.point.lon)
 const [east,up,north]=ray.d
 const survey=view.eye&&[view.eye.lat-point.lat,wrap(view.eye.lon-point.lon)]
 return {point,depth:ray.depth,scale:f,gate,survey,yaw:view.yaw,pitch:view.pitch??nadir,
   slope:[east/-up,north/-up],shift:[cx/w-.5,cy/h-.5]}
}
export function panEarth({camera:[,,f,h],eye,yaw=0},dx,dy){
 const x=dx*cos(yaw)-dy*sin(yaw),y=dy*cos(yaw)+dx*sin(yaw)
 const degrees=h/(R*f*rad)
 return {lat:clamp(eye.lat+y*degrees,-89.999,89.999),lon:wrap(eye.lon-x*degrees/max(.045,cos(eye.lat*rad)))}
}

// Public flyover links deliberately name bundled city starts. Geographic
// coordinates and the off-axis eye are confined to local Gallery recipes.
export function flyoverView(query){
 const pin=pins.find(p=>p.city===query.get('flyover'))
 if(!pin)return null
 const number=(key,fallback)=>{
   const value=query.get(key)?.trim()
   return value&&Number.isFinite(Number(value))?Number(value):fallback
 }
 const metres=clamp(number('altitude',420),ceiling,13500000)
 return {lat:pin.lat,lon:pin.lon,progress:orbitProgress(metres),
   yaw:(number('heading',0)%360)*rad,eye:null}
}

// An absolute handoff is expressed relative to the selected pin. In a
// bundled city position always means metres in the original district.
export function metricArrival({lat,lon},key){
 const {position,lookAt,...rest}=key
 if(key.altitude!=null||key.lat!=null||key.lon!=null)throw Error('Choose position or geographic coordinates.')
 const chart=chartAt(lat,lon)
 const [east,north]=chart.distance<chartRadius?chart.centre:[0,0]
 const x=position[0]-east*1000,z=position[2]-north*1000
 if(lookAt){
   if(['yaw','pitch','pan','tilt'].some(k=>rest[k]!=null))throw Error('Choose lookAt or angles.')
   const [dx,dy,dz]=lookAt.map((p,i)=>p-position[i])
   const distance=Math.hypot(dx,dy,dz)
   if(distance<1e-6)throw Error('lookAt cannot coincide with the camera.')
   rest.yaw=Math.atan2(dx,dz)*180/Math.PI
   rest.pitch=Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI
   rest.focus??=metres({},1/distance)
 }
 return {...rest,altitude:position[1],arrival:[x,z]}
}
// A truck or dolly uses the axes at the start of the move, independent
// of a simultaneous pan. A full movie and a single command pass through
// the same chart. A point on the ground uses district metres. The angular
// displacement of the eye in orbit decreases with its distance from Earth.
export function surveyPose(base,p,resolve){
 const {lat,lon,yaw,pan,tilt,pitch,lens,focus,arrival,truck=0,dolly=0,lift=0}=p
 const [f,r]=frameBasis({yaw:(base.yaw??0)*rad,pitch:-(base.pitch??-90)*rad})
 const height=(p.altitude??base.altitude)+f[1]*dolly+lift
 const state=resolve({lat,lon,yaw,pan,tilt,pitch,lens,focus,
   altitude:p.altitude!=null||dolly||lift?Math.max(ceiling,height):undefined})
 if(!(truck||dolly||arrival))return {state,height}
 const view=orbitView(arrival?{...state,eye:null}:state,2,1)
 const {chart,centre,distance,eye}=view
 const scale=R/(R+Math.max(0,height-4000)/1000)
 const x=(arrival?.[0]||0)+scale*(f[0]*dolly+r[0]*truck)
 const z=(arrival?.[1]||0)+scale*(f[2]*dolly+r[2]*truck)
 const {origin}=pins.find(p=>p.city===chart)??{}
 const [a,b]=origin&&distance<chartRadius?
   shifted(...origin,centre[0]*1000+x,centre[1]*1000+z):shifted(eye.lat,eye.lon,x,z)
 return {state:{...state,eye:{lat:a,lon:b}},height}
}
