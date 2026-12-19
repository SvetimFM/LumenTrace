import {rad,spots,sunlight,wrap,zone,project,meters} from './mapdata.js?v=a2675409e454'
import {orbitHeight,viewHeading,orbitProgress,ceiling} from './earth-flight.js?v=a2675409e454'
import {pier} from './continuum.js?v=a2675409e454'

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
export function landing(s,p){
 const {seed,time,weather,wind,rain}=s
 const {lat,lon,city}=p
 const {date,hour}=localClock(instant(s),p)
 return {seed,time,weather,wind,rain,lat,lon,city,date,hour}
}
function frame(lat,lon){
 const s=sin(lon*rad),c=cos(lon*rad),a=sin(lat*rad),b=cos(lat*rad)
 return [-s,0,c,-a*c,b,-a*s,b*c,a,b*s]
}
const axis=(m,x,y,z)=>[0,1,2].map(i=>m[i]*x+m[3+i]*y+m[6+i]*z)
const dot=(m,v,i)=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]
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
export function projectPin(view,{lat,lon}){
 const {basis,camera:[cx,cy,f,h],height}=view
 const target=frame(lat,lon).slice(6)
 const k=R*dot(basis,target,6)
 const factor=f*R/(h+R-k)
 if(k*(R+h)<=R*R)return null
 const x=dot(basis,target,0),y=dot(basis,target,3)
 const c=cos(view.yaw||0),s=sin(view.yaw||0)
 return [cx+factor*(c*x-s*y),height-cy-factor*(s*x+c*y)]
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
 const f=min(width,height)*(.88+.405*m),cx=width*(.5+.087*m*wide),cy=height*(.5+.064*m*(!wide))
 const view={...chartAt(cameraLat,cameraLon),yaw,pin:{lat,lon},basis,camera:[cx,cy,f,h],height,width,eye:{lat:cameraLat,lon:cameraLon}}
 view.marker=projectPin(view,state)
 return view
}
// Inverse perspective projection from CSS or framebuffer pixels, whichever
// dimensions were used in orbitView. Twice the near-root numerator avoids
// cancellation as the eye approaches the surface.
export function pickEarth({basis,yaw=0,camera:[cx,cy,f,h],height},x,y){
 const u=(x-cx)/f,v=(height-y-cy)/f,r=R+h,q=1/sqrt(1+u*u+v*v)
 const disc=R*R-r*r*(1-q*q)
 if(disc<0)return null
 const t=h*(2*R+h)*q/(r*q+sqrt(disc))
 const n=axis(basis,(cos(yaw)*u+sin(yaw)*v)*t/R,(cos(yaw)*v-sin(yaw)*u)*t/R,(r-t)/R)
 return {lat:asin(clamp(n[1],-1,1))/rad,lon:wrap(atan2(n[2],n[0])/rad)}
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
