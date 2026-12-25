import {conditions} from './weather.js?v=21db25e10399'
import {phenology} from './canopy.js?v=21db25e10399'
import {places} from './places.js?v=21db25e10399'
import {standsAt} from './pavement.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
// Leaves that let go in autumn or in a storm. Each belongs to a crown of the street and has
// its kind and colour. It sinks, sways, lands and is pushed along by the wind, and all of
// that follows from the clock alone. A crown in the kernel is a grid of real leaves
// (optics/street.h, a pitch of .12 m), so a very small crown is a single leaf.
const {min,max,hypot,sin,cos,floor,round,PI}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export const NEAR=42,MOST=48
const SINKS=1.3,known=new WeakMap()
function crownsOf(city){
 let list=known.get(city)
 if(!list)known.set(city,list=(city.instances??[]).filter(q=>q[3]===9&&[120,121,123].includes(q[10])&&q[1]>1.6&&q[4]>.7))
 return list
}
// Every loose leaf: x, y, z, heading, tilt, key, species, state as the crowns have it.
export function leavesOf(s,city){
 const out=[]
 if(!city||s.type!==6||s.overlook)return out
 const {breeze,gust,lying}=conditions(s),torn=.5*smooth(12,24,gust),[X,,Z]=s.target,t=s.time||0
 const loose=[0,1,3].map(kind=>{const {drop,leaf}=phenology(s.date,[s.lat,s.lon],kind);return leaf<.1?0:min(1,4*drop*(1-drop)*(.5+.12*breeze)+torn)})
 if(!loose.some(v=>v>.03))return out
 const ground=places.get(s.key)?.ground,wind=min(7,breeze),wx=.75*wind,wz=-.27*wind
 for(const [n,q] of crownsOf(city).entries()){
   const kind=q[10]-120,share=loose[kind===3?2:kind]
   if(hypot(q[0]-X,q[2]-Z)>NEAR||share<.03)continue
   for(let i=0;i<round(6*share);i++){
     const first=rng(1+(n*7919+i*104729)%2147483645);first()
     const life=10+6*first(),beat=t/life+first(),now=floor(beat),gone=(beat-now)*life
     const r=rng(1+(n*7919+i*104729+now*15485863)%2147483645);r()
     const a=2*PI*r(),far=.85*Math.sqrt(r()),from=max(.6,q[1]-.5*q[5]*r()),falls=from/SINKS,k=r(),turn=(1+2*r())*(k<.5?-1:1)
     // On the ground it lies still until a gust takes it a little further.
     const air=min(gone,falls),slid=max(0,gone-falls),hop=lying>.02?0:smooth(1.5,6,wind),push=.4*hop*(slid-.8*sin(1.25*slid)/1.25)
     const sway=.32*sin(2.3*air+6*k)
     const x=q[0]+q[4]*far*cos(a)+wx*(air+push)+sway,z=q[2]+q[6]*far*sin(a)+wz*(air+push)+.6*sway
     const lift=slid>0?.3*hop*max(0,-cos(1.25*slid))**3:from-SINKS*air
     const floorAt=ground&&city.floor?standsAt(ground,city.floor,x,z):0
     const spin=air+push
     out.push({x,y:floorAt+.035+lift,z,heading:2*PI*k+turn*spin,tilt:slid>0&&lift<.02?.12*sin(9*k):.9*sin(2.9*spin+5*k),k,kind,state:99+q[11]-floor(q[11]),far:hypot(x-X,z-Z)})
   }
 }
 return out.filter(q=>q.far<NEAR).sort((a,b)=>a.far-b.far).slice(0,MOST)
}
// The rows for dist/actors.js: scale is pixels per metre at one metre.
export function blowLeaves(s,city,scale,room,begin,part,finish){
 for(const q of leavesOf(s,city)){
   if(room--<1)return
   if(scale*.1/max(.3,q.far)<1.3)return
   begin(q.x,q.z,q.heading,0,0,null,q.state)
   part(0,q.y,0,.085,.045,.085,9,120+q.kind,q.tilt,q.k)
   finish()
 }
}
