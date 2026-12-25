// A jet high up and the trail behind it, as twelve numbers for the kernels. Its way, the
// age of its trail and how wide that has become follow from the place and the clock.
import {lotSeed} from './architecture.js?v=e4181a4310c5'
import {rng} from './world.js?v=e4181a4310c5'
const {PI,sin,cos,min,max,floor,round,hypot}=Math
// An airliner cruises at some 230 metres a second, ten to twelve kilometres up. EARTH: the
// ground falls away below a straight line, so what is far off stands lower. A slot is longer
// than a whole passage with the oldest trail, so there is one at a time.
export const SPEED=230,SLOT=1420,REACH=70000,EARTH=6371000
// A fresh trail is as wide as the pair of vortices behind the wings. Lidars saw trails grow
// by 18 to 140 metres a minute sideways (Freudenthaler and others, 1995): from memory, to be
// looked up. In between lies what is taken here.
export const FRESH=45,GROWTH=60/60
// How long the ice lasts hangs on the humidity up there, which no weather report of a street
// tells. Assumed: half a minute on a clear dry day, ten under a sky with much cloud.
export const lifeOf=moist=>30*20**min(1,max(0,moist))
export const widthOf=age=>FRESH+GROWTH*max(0,age)
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const drop=(x,z)=>(x*x+z*z)/(2*EARTH)
export function jetOf(g,slot){
 const lot=rng(lotSeed(round(1e4*((g.lat??0)+(g.lon??0))),slot,0,641)),list=[0,1,2,3,4].map(lot),n=k=>list[k]
 if(n(0)>.8)return null
 const angle=2*PI*n(1),aside=(n(2)-.5)*24000,d=sin(angle),c=cos(angle)
 return {d,c,x:aside*c,z:-aside*d,high:10000+2000*n(3),start:slot*SLOT+n(4)*200}
}
// [count, head x y z, tail x y z, width at the head, at the tail, optical depth where it is
// fresh, glint, 0], or null. moist: 0 to 1. sun: where it stands, a unit vector.
export function jetAt(g,{time,moist=.3,sun=[0,1,0]}){
 const slot=floor(time/SLOT),life=lifeOf(moist)
 for(const k of [slot,slot-1]){
   const f=jetOf(g,k);if(!f)continue
   const t=time-f.start,gone=2*REACH/SPEED
   if(t<0||t>gone+life)continue
   // It is there as long as it is high enough over the horizon, its trail for its own life.
   const at=s=>{const way=s*SPEED-REACH,x=f.x+way*f.d,z=f.z+way*f.c;return [x,f.high-drop(x,z),z]}
   const front=min(t,gone),young=t-front,back=max(0,t-life),head=at(front),tail=at(back)
   // It comes up out of the haze and goes down into it, so nobody sees it begin.
   const there=smooth(t/40)*smooth((gone+life-t)/40)
   if(there<=0||front<=back)continue
   // The metal throws the sun at whoever stands where its flank mirrors it.
   const l=hypot(...head),toward=head.map(v=>-v/l),half=toward.map((v,i)=>v+sun[i]),m=hypot(...half)||1,across=[f.c,0,-f.d]
   const flank=Math.abs(half[0]*across[0]+half[2]*across[2])/m,glint=young>0||sun[1]<=0?0:.15+.85*flank**8
   return [1,...head,...tail,widthOf(young),widthOf(t-back),.35*there,glint*there,0]
 }
 return null
}
