// The way out and the way back, in numbers and in words. One number says how far the eye
// is from what it circles, from the edge of the globe to the first light, and everything
// else follows from it: which way is up, what the distance is called, how bright the film is.
// Going out and coming back are the same path, so one returns to the same paving stone.
import {bodies,rad,au,lightYear,lightSpeed,dot,cross,add,sub,scaled,size,unit,apply,flip,angle,turnOf,daylight,lit,sunLux} from './cosmos-bodies.js?v=0e2865b371bb'

const {PI,sin,cos,asin,atan2,sqrt,min,max,log,exp,round,abs}=Math
// Where the globe hands over, in km from the Earth's centre, and where the first light comes from today.
export const globeEdge=6371+13500,edge=4.4e23
const smooth=x=>{const t=min(1,max(0,x));return t*t*(3-2*t)}
const ball=(lat,lon)=>[cos(lat*rad)*cos(lon*rad),cos(lat*rad)*sin(lon*rad),sin(lat*rad)]
const place=v=>({lat:asin(max(-1,min(1,v[2])))/rad,lon:atan2(v[1],v[0])/rad})
// The plane of the planets and the plane of the Galaxy, each as axes in the equator of J2000.
const tilt=23.4392911*rad
export const ecliptic=[1,0,0,0,cos(tilt),-sin(tilt),0,sin(tilt),cos(tilt)]
export const galaxy=flip([-.0548755604,-.8734370902,-.4838350155,.4941094279,-.44482963,.7469822445,-.867666149,-.1980763734,.4559837762])
function slerp(a,b,t){
 const w=angle(a,b)
 if(w<1e-6||t<=0)return a
 if(t>=1)return b
 const s=sin(w)
 return add(scaled(a,sin((1-t)*w)/s),b,sin(t*w)/s)
}
// Near a body one turns with it. Far out one stands still among the planets, and farther
// still in the Galaxy. How much of each, for a distance.
export function shares(range,radius){
 return [smooth(log(range/(15*radius))/log(100)),smooth(log(range/(300*lightYear))/log(100))]
}
// From what one circles to the eye, and which way is up.
export function direction(state,days){
 const turn=turnOf(state.anchor,days),[mid,out]=shares(state.range,bodies[state.anchor].radius)
 let d=apply(turn,ball(state.lat,state.lon)),north=apply(turn,[0,0,1])
 if(mid>0){d=slerp(d,apply(ecliptic,ball(state.el,state.az)),mid);north=slerp(north,apply(ecliptic,[0,0,1]),mid)}
 if(out>0){d=slerp(d,apply(galaxy,ball(state.gel,state.gaz)),out);north=slerp(north,apply(galaxy,[0,0,1]),out)}
 return {d:unit(d),north:unit(north),mid,out}
}
// The camera: it looks at what it circles, unless the head is turned.
export function basis(d,north,yaw=0,pitch=0){
 let f=scaled(d,-1),r=cross(f,north)
 if(size(r)<1e-6)r=cross(f,[1,0,0])
 r=unit(r)
 let u=cross(r,f)
 if(yaw||pitch){
   const a=yaw*rad,b=pitch*rad
   f=unit(add(add(scaled(f,cos(a)*cos(b)),r,sin(a)*cos(b)),u,sin(b)))
   r=unit(cross(f,u))
   u=cross(r,f)
 }
 return {right:r,up:u,forward:f}
}
// The eye in space (km from the Sun) and its axes. `at` are the places now, `seen` the place
// where the eye sees what it circles (its light was under way), which is where it looks.
export function pose(state,days,at,seen=at[state.anchor]){
 const {d,north,mid,out}=direction(state,days)
 const eye=add(at[state.anchor],d,state.range)
 const aim=unit(sub(eye,seen))
 return {eye,...basis(aim,north,state.yaw,state.pitch),d,north,mid,out}
}
// Over a point of the globe, as the globe hands over: the same eye, and calm ways for farther out.
export function enter(globe,days){
 const state={anchor:'earth',range:globeEdge,lat:globe.lat,lon:globe.lon,az:0,el:30,gaz:0,gel:35,yaw:0,pitch:0}
 return settle(state,days)
}
// The directions of the two outer frames follow the near one, so that the way out does not
// swing: the same longitude, and a height above the plane from which its shape shows.
export function settle(state,days){
 const d=apply(turnOf(state.anchor,days),ball(state.lat,state.lon))
 const e=place(apply(flip(ecliptic),d)),g=place(apply(flip(galaxy),d))
 state.az=e.lon;state.el=max(22,min(50,abs(e.lat)<22?30:e.lat))
 state.gaz=g.lon;state.gel=max(28,min(55,abs(g.lat)<28?35:g.lat))
 return state
}
// The same eye and the same view, but circling another body: then one can fly to it.
export function hold(state,id,eye,forward,days,at){
 const v=sub(eye,at[id]),d=unit(v),next={...state,anchor:id,range:size(v)}
 Object.assign(next,place(apply(flip(turnOf(id,days)),d)))
 const e=place(apply(flip(ecliptic),d)),g=place(apply(flip(galaxy),d))
 next.az=e.lon;next.el=e.lat;next.gaz=g.lon;next.gel=g.lat
 const {north}=direction(next,days),b=basis(d,north)
 next.yaw=atan2(dot(forward,b.right),dot(forward,b.forward))/rad
 next.pitch=asin(max(-1,min(1,dot(forward,b.up))))/rad
 return next
}
// Dragging turns the frame that leads at this distance, and only that one: what one
// did far out does not move the place one comes home to.
export function turned(state,east,north){
 const [mid,out]=shares(state.range,bodies[state.anchor].radius),next={...state}
 const wrap=x=>((x+180)%360+360)%360-180,cap=x=>max(-89,min(89,x))
 if(out>.5){next.gaz=wrap(state.gaz+east);next.gel=cap(state.gel+north)}
 else if(mid>.5){next.az=wrap(state.az+east);next.el=cap(state.el+north)}
 else{next.lon=wrap(state.lon+east);next.lat=cap(state.lat+north)}
 return next
}

// The ellipse that a body is on right now, from where it is and how it moves (km, km a day)
// around something of gravity mu (km3 a day2): n+1 points, the first is the body itself.
export const sunPull=1.32712440018e11*86400**2,earthPull=403503.2355*86400**2
export function ellipseOf(r,v,mu,n=256){
 const h=cross(r,v),far=size(r),e=sub(scaled(cross(v,h),1/mu),scaled(r,1/far)),ecc=size(e)
 const a=1/(2/far-dot(v,v)/mu),x=ecc>1e-9?scaled(e,1/ecc):unit(r),y=unit(cross(h,x))
 const b=a*sqrt(max(0,1-ecc*ecc)),out=new Float32Array((n+1)*3)
 // Start at the body: its own angle on the ellipse.
 const start=atan2(dot(r,y)/b,dot(r,x)/a+ecc)
 for(let i=0;i<=n;i++){
   const E=start+i/n*2*PI,p=add(scaled(x,a*(cos(E)-ecc)),y,b*sin(E))
   out.set(p,i*3)
 }
 return out
}

const names=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
// A number with two figures, small whole ones as words: calm to read while it changes.
function figures(x,n=2){
 if(x<=0)return 0
 const p=10**(Math.floor(Math.log10(x))-n+1)
 return +(round(x/p)*p).toPrecision(n)
}
export function count(x,one,many=one+'s',n=2){
 const r=figures(x,n)
 return (Number.isInteger(r)&&r<=12?names[r]:r.toLocaleString('en-US'))+' '+(r===1?one:many)
}
// A distance in the unit in which it is a small number.
export function farWords(km){
 const s=km/lightSpeed,years=km/lightYear
 if(km<1)return count(km*1000,'metre','metres')
 if(km<9e5)return figures(km,3).toLocaleString('en-US')+' km'
 if(s<59.5)return count(s,'light second')
 if(s<3570)return count(s/60,'light minute')
 if(s<85000)return count(s/3600,'light hour')
 if(years<.5)return count(s/86400,'light day')
 if(years<1000)return count(years,'light year')
 if(years<1e6)return count(years/1000,'thousand light years','thousand light years')
 if(years<1e9)return count(years/1e6,'million light years','million light years')
 return count(years/1e9,'billion light years','billion light years')
}
// How long ago, for light that was under way for so many days.
export function agoWords(days){
 const s=days*86400
 if(s<1)return 'now'
 if(s<59.5)return count(s,'second')+' ago'
 if(s<3570)return count(s/60,'minute')+' ago'
 if(s<85000)return count(s/3600,'hour')+' ago'
 if(days<400)return count(days,'day')+' ago'
 const years=days/365.25
 if(years<1000)return count(years,'year')+' ago'
 if(years<1e6)return count(years/1000,'thousand years','thousand years')+' ago'
 if(years<1e9)return count(years/1e6,'million years','million years')+' ago'
 return count(years/1e9,'billion years','billion years')+' ago'
}
// What one has passed on the way out, in km from home.
export const marks=[
 [13500,'The edge of the globe'],
 [35786,'Weather satellites hang here, over one place'],
 [384400,'As far as the Moon'],
 [1.5e6,'Where the Webb telescope waits'],
 [lightSpeed*60,'One light minute'],
 [au,'As far as the Sun: its light takes eight minutes'],
 [7.78e8,'Out where Jupiter goes'],
 [4.5e9,'Past Neptune: four light hours'],
 [2.5e10,'As far as Voyager 1 has come since 1977'],
 [lightYear,'One light year: the comets of the Oort cloud'],
 [4.25*lightYear,'The nearest star, Proxima'],
 [100*lightYear,'The first radio broadcasts have come this far'],
 [1500*lightYear,'Our arm of the Galaxy'],
 [26000*lightYear,'As far as the centre of the Galaxy'],
 [1e5*lightYear,'The whole Galaxy: a hundred thousand light years'],
 [2.5e6*lightYear,'As far as the Andromeda galaxy'],
 [5.4e7*lightYear,'The Virgo cluster of galaxies'],
 [1e9*lightYear,'Walls and voids: the web of galaxies'],
 [1.3e10*lightYear,'The oldest light: the glow of the young universe']
]
export function markWords(km){
 let text=''
 for(const [far,words] of marks)if(km>=far*.97)text=words
 return text
}
// The place of a distance on a ruler from 0 (the edge of the globe) to 1 (the first light).
export const ruler=km=>log(max(km,1)/13500)/log(edge/13500)
export const fromRuler=t=>13500*exp(t*log(edge/13500))

// How the film is set: for the lit bodies that fill enough of the picture, and for the stars
// when nothing does. The Sun counts only when one is close to it, as with a real camera
// that is pointed at the Earth. `list` is from arrange() in cosmos-space.js.
export const night=.25
export function meter(list,at,eye,frame,ground=0,dark=night){
 let sum=ground
 for(const it of list){
   if(!it.drawn)continue
   const share=min(1,PI*it.looks*it.looks/frame)
   // The Sun in the frame veils the lens, also when it is a point.
   if(it.id==='sun'){sum+=smooth((it.looks/rad-1.5)/2)*sunLux/(PI*(695700/au)**2)+.02*daylight(it.far);continue}
   const light=it.b.albedo*daylight(size(at[it.id]))/PI*sqrt(max(.003,lit(at[it.id],eye)))
   sum+=smooth(log(share/1.5e-5)/log(2e-4/1.5e-5))*light
 }
 return 1/(1/dark+sum/.7)
}
