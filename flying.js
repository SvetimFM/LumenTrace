// The visitor leaves the ground. A craft (aircraft.js) flies over the town that is there
// (airspace.js), and the eyes are where a pilot has them. The horizon stays level: whoever
// looks at a screen feels no bank, and a tilted one makes people sick.
import {craft,newFlight,advanceFlight,thermal,air} from './aircraft.js?v=21db25e10399'
import {airspace} from './airspace.js?v=21db25e10399'
import {helm,REACH} from './helm.js?v=21db25e10399'
import {advance} from './stream.js?v=21db25e10399'
import {near} from './seats.js?v=21db25e10399'
import {places} from './places.js?v=21db25e10399'
import {landAt} from './earth-ground.js?v=21db25e10399'
const {abs,min,max,exp,sin,cos,round,sqrt,hypot,PI}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
const svg=d=>`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
// lens and pitch: how one looks out. from: where it starts, metres above whatever is below,
// 0 on the ground here. wide, high: the room it needs between walls.
export const flights=[
 {id:'drone',name:'Drone',about:'Hover, peek, land on a roof',lens:20,pitch:.1,from:1.7,wide:.32,high:.3,keys:'W S ahead and back · A D turn · E Q up and down',thumb:'Put a thumb down and slide: up goes ahead, sideways turns. ▲ ▼ change the height',
  icon:svg('<rect x="12.5" y="14" width="7" height="6" rx="2"/><path d="m12.5 15-5-3m12 3 5-3m-12 6-5 4m12-4 5 4M3.5 11h8m9 0h8m-25 10h8m9 0h8"/><circle cx="16" cy="17" r="1.1"/>')},
 {id:'gull',name:'Gull',about:'Flap up, glide down',lens:18,pitch:.12,from:9,speed:11,wide:.4,high:.3,keys:'W climbs · S dives · A D turn',thumb:'Put a thumb down and slide: up climbs, down dives, sideways turns',
  icon:svg('<path d="M2.5 12.5c5-3.5 9.5-2 13.5 4 4-6 8.5-7.5 13.5-4-5-.7-8.5.8-11 5l-2.5 3.5-2.5-3.5c-2.5-4.2-6-5.7-11-5Z"/>')},
 {id:'plane',name:'Small plane',about:'Four seats and one propeller',lens:22,pitch:.1,from:320,speed:58,wide:5,high:2.7,keys:'W climbs · S descends · A D turn',thumb:'Put a thumb down and slide: up climbs, down descends, sideways turns',
  icon:svg('<path d="M14.5 5.5c0-2 3-2 3 0V12l11 4v2.5l-11-1.5-.5 7.5 3.5 2V28L16 27l-4.5 1v-1.5l3.5-2-.5-7.5-11 1.5V16l11-4Z"/>')},
 {id:'glider',name:'Glider',about:'No engine. Look for rising air',lens:22,pitch:.1,from:650,speed:26,wide:8,high:1.6,keys:'A D turn · W slower · S faster and down',thumb:'Put a thumb down and slide: sideways turns, down goes faster',
  icon:svg('<path d="M16 5c1 0 1.5 2 1.5 5.5L30 13v1.5l-12.5-.5-.8 9.5 3 1.5v1.2h-7.4V25l3-1.5-.8-9.5L2 14.5V13l12.5-2.5C14.5 7 15 5 16 5Z"/>')},
 {id:'balloon',name:'Balloon',about:'Goes where the wind goes',lens:22,pitch:.12,from:0,wide:1,high:2.2,keys:'W burns and climbs · S lets warm air out',thumb:'Put a thumb down and slide: up burns, down lets warm air out',
  icon:svg('<path d="M12.5 22C8.5 18.5 6 15.5 6 11.8 6 6.6 10.5 3 16 3s10 3.6 10 8.8c0 3.7-2.5 6.7-6.5 10.2ZM16 3c-3 2-4.5 5-4.5 8.8s1 6.7 2.5 10.2M16 3c3 2 4.5 5 4.5 8.8s-1 6.7-2.5 10.2M13 25h6v3.5h-6Zm0 0-.5-3m6.5 3 .5-3"/>')},
 {id:'stratos',name:'Edge of space',about:'39 km up, below a helium balloon',lens:20,pitch:.16,from:0,wide:1.2,high:2.6,haste:12,keys:'Up by itself · S opens the valve · W drops ballast',thumb:'Up by itself. Slide down to open the valve',
  icon:svg('<path d="M3 26.5c8-4.5 18-4.5 26 0M16 19c-3.5-2.8-5-5-5-8a5 5 0 0 1 10 0c0 3-1.5 5.2-5 8Zm0 0v3m-2 0h4M5 7v3M3.5 8.5h3M26 14v2.5m-1.2-1.25h2.5M27 4v2"/>')}
]
// How far the horizon lies, in km, on a round Earth without air that bends light.
// What a scene says of a flight: craft-body.js draws it, and sound-craft.js lets it be heard.
export const tells=(f,c)=>({at:[f.x,f.y,f.z],yaw:f.yaw,pitch:c.kind==='wings'?f.pitch:0,roll:c.kind==='wings'?f.roll:0,flap:f.flap,beat:f.beat,burning:f.burning,vx:f.vx,vz:f.vz,
 speed:f.airspeed,power:f.power,revs:f.revs,warn:f.warn||f.stalled,still:f.onGround&&f.airspeed<.5})
export const horizonKm=h=>sqrt(max(0,h)*(2*6371000+h))/1000
const landUnder=(s,x,z)=>max(landAt({ground:s.ground,relief:places.get(s.key)?.relief},x,z),s.ground?.sea??-1e9)
const metres=h=>h<1000?round(h)+' m':(h/1000).toFixed(h<10000?1:0)+' km'
// A craft over a town, without eyes and hands: `go` flies it on and keeps it out of walls.
export function flight(which,space,{x,y,z,yaw,speed=0,ground}){
 const row=flights.find(f=>f.id===which),c=craft[which],f=newFlight(which,{x,y,z,yaw,speed,ground})
 const around={wind:[0,0,0],rough:0,ground:(x,z)=>it.space.floorBelow(x,z,f.y,f.onGround?.5:.35)}
 const it={f,c,row,around,space,bump:0,away:0,go(orders,seconds){
   const {space}=it,wings=which==='plane'||which==='glider'
   // Nor into a mountain. Where it can not climb over, it turns to the lower side in time.
   if(wings&&!f.onGround){
     const here=space.land(f.x,f.z),rise=a=>{
       let most=-1e9
       for(const t of [2,4,7,11,16,22]){
         const high=space.land(f.x+f.airspeed*t*sin(f.yaw+a),f.z+f.airspeed*t*cos(f.yaw+a))
         if(high>here+12)most=max(most,(high+30-f.y)/t)
       }
       return most
     }
     const ahead=rise(0),climbs=which==='plane'?2.5:-1.5
     if(ahead>climbs)it.away||=rise(.8)<rise(-.8)?1:-1
     else if(ahead<climbs-1.5)it.away=0
     if(it.away)orders={...orders,turn:it.away,lift:which==='plane'?max(orders.lift??0,.5):orders.lift}
   }else it.away=0
   advanceFlight(f,c,orders,around,seconds)
   // An aeroplane does not fly into a house: its pilot pulls up before.
   if(wings&&!f.onGround){
     const here=space.floorBelow(f.x,f.z,f.y)
     let top=-1e9
     for(let d=0;d<=2.4;d+=.2)top=max(top,space.highest(f.x+f.vx*d,f.z+f.vz*d))
     if(f.y<top+4&&top>here+3){f.vy=max(f.vy,min(18,(top+12-f.y)*1.5));f.hold=top+40;f.held=true;f.last=1}
   }
   const off=space.wall(f.x,f.y,f.z,min(row.wide,1.2),row.high)
   if(!off)return
   const l=hypot(off.x,off.z)||1,nx=off.x/l,nz=off.z/l,into=f.vx*nx+f.vz*nz
   if(wings&&l>1.2){
     // Too late for that. It goes on above the roof.
     f.y=space.highest(f.x,f.z)+6;f.vy=max(4,f.vy);f.hold=f.y+40;f.held=true;f.last=1
     return
   }
   f.x+=off.x;f.z+=off.z
   if(into<0){f.vx-=1.25*into*nx;f.vz-=1.25*into*nz;it.bump=max(it.bump,min(1,-into/8))}
   f.hung=false
 }}
 return it
}
export function takeOff({world,ride,which,tell,leave,veil,calm}){
 const row=flights.find(f=>f.id===which),c=craft[which],{pane,bar}=ride,s0=world.scene()
 let craftHere=null,space=null,source=null
 function sync(s){
   const g=world.room.geometry?.source||world.room.geometry
   if(space&&source===g)return
   source=g;space=airspace(g,s.ground,world.city()?.floor,places.get(s.key))
   if(craftHere)craftHere.space=space
 }
 sync(s0)
 const [X,Y,Z]=s0.target,under=space.floorBelow(X,Z,Y),roof=space.highest(X,Z)
 // Nobody starts through a ceiling: somebody indoors begins on the roof.
 const covered=roof>Y+1&&row.from!==1.7,ground=covered||row.from>2?max(roof,under):under
 const y=ground+(row.from===1.7?max(.6,min(1.7,Y-under-.1)):row.from)
 craftHere=flight(which,space,{x:X,y,z:Z,yaw:s0.yaw,speed:row.speed??0,ground})
 const {f,around}=craftHere
 let haste=row.haste??1,done=false,up=0,seen=f.yaw,quiet=0,said=0,sway=0

 // --- what one holds in the hands --------------------------------------------------
 const button=(text,label,work)=>{const b=Object.assign(document.createElement('button'),{type:'button',textContent:text,title:label});b.setAttribute('aria-label',label);if(work)b.onclick=()=>{work();pane.focus({preventScroll:true})};bar.insertBefore(b,ride.out);return b}
 const touch=matchMedia('(pointer:coarse)').matches,extras=[]
 if(which==='drone'&&touch)for(const [text,label,way] of [['▲','Up',1],['▼','Down',-1]]){
   const b=button(text,label);b.classList.add('rideHold')
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);up=way};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{up=0}
   extras.push(b)
 }
 const fast=row.haste||c.kind==='hot'?button('','Let time run faster',()=>{haste=haste>=60?1:haste>=12?60:12;label()}):null
 const label=()=>{if(fast)fast.textContent='× '+haste}
 label()
 ride.out.textContent='Land';ride.out.onclick=()=>out()
 bar.classList.add('rideDrive','rideFly')
 const dial=Object.assign(document.createElement('b'),{className:'rideSpeed'}),stick=Object.assign(document.createElement('div'),{className:'rideStick'}),hint=Object.assign(document.createElement('p'),{className:'rideHint'})
 dial.setAttribute('aria-hidden','true')
 stick.append(document.createElement('i'));stick.hidden=true
 bar.prepend(dial);pane.parentNode.insertBefore(hint,bar);pane.parentNode.insertBefore(stick,bar)
 hint.textContent=touch?row.thumb:row.keys+' · Drag looks around'
 pane.onpointerdown=pane.onpointermove=pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=null
 ride.look={yaw:0,pitch:row.pitch}
 const hands=helm(pane,{
   looks(dx,dy){
     quiet=0
     if(dx===null){ride.look={yaw:0,pitch:row.pitch};return}
     const s=world.scene(),k=36/(s.lens*max(pane.clientWidth,pane.clientHeight))
     ride.look.yaw-=dx*k;ride.look.pitch=clamp(ride.look.pitch-dy*k,-1.2,1.45)
   },
   says(t){
     stick.hidden=!t
     if(!t)return
     const r=pane.getBoundingClientRect()
     stick.style.left=t.x-r.left+'px';stick.style.top=t.y-r.top+'px'
     stick.firstChild.style.transform=`translate(${t.u*REACH}px,${-t.v*REACH}px)`
   }
 })
 Object.assign(s0,{lens:row.lens,stop:11,focus:200,riding:{craft:which}})
 delete s0.landing
 // --- before every picture -----------------------------------------------------------
 function orders(){
   const h=hands.read(0),o={turn:h.steer,lift:0,power:0,brake:h.brake,haste}
   if(which==='drone'){o.power=h.pedal;o.lift=h.used==='pad'?h.up:clamp(h.up+up+(h.more?1:0),-1,1);if(h.used==='pad')o.power=h.pedal;if(h.used==='thumb')o.lift=up}
   else o.lift=h.used==='keys'?clamp(h.pedal+h.up,-1,1):h.used==='pad'?h.up:h.pedal
   // Keys know only all or nothing, and all of a bank is much.
   if(h.used==='keys'&&!h.more)o.turn*=.62
   // Whoever wants to be let out gets a pilot who brings it down.
   if(done){
     o.haste=1
     if(f.stopping===undefined){o.lift=-1;o.power=0;if(which==='drone')o.lift=f.y-around.ground(f.x,f.z)>4?-1:-.4}
   }
   if(h.pressed?.(1))out()
   if(abs(o.lift)+abs(o.turn)+abs(o.power)>.1&&f.time>4)hint.classList.add('gone')
   return o
 }
 function step(s,passed){
   sync(s)
   const seconds=min(max(0,passed),.1),high=max(0,f.y-space.land(f.x,f.z))
   // The wind grows with height, as over a town (power law, exponent .25).
   const blow=7*(s.wind??.3)*min(3.2,(max(2,high)/10)**.25),a=.6+(s.seed??0)%6.28
   around.wind[0]=blow*sin(a);around.wind[2]=blow*cos(a)
   around.wind[1]=c.kind==='wings'&&which!=='plane'&&!f.onGround?thermal(f.x+(s.ox||0),f.y,f.z+(s.oz||0),space.land(f.x,f.z),max(0,sin(s.alt??.5))):0
   around.rough=calm()?0:min(.8,.12+blow*.03)*(high<2000?1:.3)
   if(seconds>0){
     craftHere.go(orders(),seconds)
     edge(s)
   }
   if(done&&f.onGround&&hypot(f.vx,f.vy,f.vz)<.6)return leave(true)
   place(s,seconds)
   if(s.time-said>.2||s.time<said||!seconds){said=s.time;read(s)}
 }
 // Low down the town goes on where the map has more of it, as for somebody on foot.
 function edge(s){
   const high=f.y-space.land(f.x,f.z)
   // What is fast has left a square before the next one is there.
   if(!s.stream||high>(f.airspeed>25?60:340))return
   const [x,y,z]=s.target,old=landUnder(s,f.x,f.z)
   // Heights count from the middle of the map, and high up nobody walks on. A slope is no sky.
   s.target[1]=min(y,340)
   if(!advance(s)){s.target[1]=y;return}
   const dx=s.target[0]-x,dz=s.target[2]-z
   f.x+=dx;f.z+=dz
   // Every map counts its heights from its own middle. The craft stays as high above the land.
   const up=landUnder(s,f.x,f.z)-old
   f.y+=up;f.hold+=up
   f.tx+=dx;f.tz+=dz;f.atX=f.atZ=1e9
   world.redraw(true)
 }
 function place(s,passed){
   const [right,upward,ahead]=c.eye,k=calm()?1:1-exp(-passed/.18)
   seen=near(seen,f.yaw);seen+=(f.yaw-seen)*(passed?k:1)
   quiet+=passed
   // Whoever flies on looks ahead again after a while.
   if(quiet>3.5&&f.airspeed>8&&abs(f.swing)>.05){const b=exp(-passed/.9);ride.look.yaw*=b}
   // The nose of the craft moves the view a little, and of a bank one only sees the turn.
   const nose=c.kind==='wings'?clamp(-f.pitch*.35,-.1,.12):0
   sway+=((calm()?0:nose)-sway)*(passed?1-exp(-passed/.4):1)
   const bump=craftHere.bump*=exp(-passed*6)
   const d=sin(f.yaw),e=cos(f.yaw),beat=which==='gull'&&!calm()?.035*f.beat*sin(f.flap):0
   let back=ahead
   // Behind the gull, and nearer to it where a wall is.
   if(which==='gull')for(back=-1.05;back<-.45&&(space.wall(f.x+back*d,f.y+upward,f.z+back*e,.15,.2)||space.floorBelow(f.x+back*d,f.z+back*e,f.y)>f.y+.1);)back+=.15
   s.target[0]=f.x+right*e+back*d;s.target[1]=f.y+upward+(which==='gull'?.09:beat)-(calm()?0:.05*bump*sin(f.time*50));s.target[2]=f.z-right*d+back*e
   Object.assign(s.riding,tells(f,c))
   s.yaw=seen+ride.look.yaw;s.pitch=clamp(ride.look.pitch+sway,-1.4,1.5)
   s.focus=max(8,(f.y-space.land(f.x,f.z))*1.5)
 }
 function read(s){
   const land=space.land(f.x,f.z),h=f.y-land,v=String(round((c.kind==='hot'||c.kind==='gas'?hypot(f.vx,f.vz):f.airspeed)*3.6))
   if(dial.textContent!==v)dial.textContent=v
   const words=[]
   if(f.onGround&&h>2.5)words.push('On a roof, '+round(h)+' m up')
   else words.push(metres(f.y>12000?f.y:h)+(f.y>12000?' above the sea':' up'))
   if(f.warn||f.stalled)words.push(f.stalled?'Stall! Let the nose down':'Slow')
   else if(done&&!f.onGround)words.push('Coming down')
   else if(craftHere.away)words.push('Turning away from the slope')
   else if(f.y>12000)words.push(round(air(f.y).temperature-273.15)+' °C, horizon '+round(horizonKm(f.y))+' km away')
   else if(c.kind==='wings'&&around.wind[1]>.6)words.push('Rising air +'+around.wind[1].toFixed(1)+' m/s')
   else if(abs(f.climb)>.3)words.push((f.climb>0?'↑ ':'↓ ')+abs(f.climb).toFixed(1)+' m/s')
   tell([row.name,words.join(' · ')])
 }
 // Who wants to get out of something fast and high is set down gently, not left waiting.
 function out(){
   if(f.onGround&&f.airspeed<1.5)return veil(()=>leave(true))
   const h=f.y-around.ground(f.x,f.z)
   if(done||which!=='drone'&&h>12||h>60)return veil(()=>{setDown();leave(true)})
   done=true
 }
 // On the nearest open ground below, or where one started.
 function setDown(){
   const inside=max(abs(f.x),abs(f.z))<295
   if(!inside){f.x=X;f.z=Z}
   f.y=space.highest(f.x,f.z);f.vx=f.vy=f.vz=0;f.onGround=true
 }
 function key(e){
   const k=e.key.toLowerCase()
   if(e.ctrlKey||e.metaKey||e.altKey)return false
   if(k==='escape'||k==='enter'&&!e.target?.closest?.('button')){e.preventDefault();out();return true}
   return k.length===1&&'wasdqe '.includes(k)||k.startsWith('arrow')||k==='shift'
 }
 // Where whoever gets out stands: on what is below, clear of walls.
 function stands(){
   const off=space.wall(f.x,f.y,f.z,.4,1.8),x=f.x+(off?.x??0),z=f.z+(off?.z??0)
   return {x,z,y:space.floorBelow(x,z,f.y+.3),yaw:seen+ride.look.yaw}
 }
 return {step,key,out,stands,flight:f,end(){hands.end();hint.remove();stick.remove()},haste:n=>{haste=n;label()}}
}
