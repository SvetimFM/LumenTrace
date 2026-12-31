// The visitor takes the wheel of something that riding.js has boarded: what the hands do
// (helm.js) moves a body (motoring.js), its tape tells the town (driven.js), and the eyes
// go along inside or behind it. trip: {place, route}. Then somebody else drives there, and
// the visitor sits in the back.
import {helm,REACH} from './helm.js?v=a24778a34563'
import {motor,others,EDGE,drivingSurface} from './motoring.js?v=a24778a34563'
import {specOf} from './vehicle-dynamics.js?v=a24778a34563'
import {newTape,tapeOf,honk,park,HZ} from './driven.js?v=a24778a34563'
import {eyesAboard} from './actors.js?v=a24778a34563'
import {boxFree,dryAt} from './traffic.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {landOf} from './fleets.js?v=a24778a34563'
import {streetAt} from './wayfinding.js?v=a24778a34563'
import {near,viewOf,opens} from './seats.js?v=a24778a34563'
import {onward,townOf,coming} from './onward.js?v=a24778a34563'
import {chauffeur} from './chauffeur.js?v=a24778a34563'
import {boat,pilot} from './boating.js?v=a24778a34563'
const {abs,min,max,exp,sin,cos,round,sign}=Math
let from='behind',ear=null
// Two tones a third apart, as cars have, a deeper pair for what is heavy, and a bell.
function toot(row){
 try{
   ear??=new AudioContext();ear.resume()
   const t=ear.currentTime,bell=row.plan==='cycle'&&row.name==='bicycle',out=ear.createGain(),low=ear.createBiquadFilter()
   low.type='lowpass';low.frequency.value=bell?9000:2600
   out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(bell?.16:.09,t+.012)
   if(bell)out.gain.exponentialRampToValueAtTime(.0008,t+1.1)
   else{out.gain.setValueAtTime(.09,t+.32);out.gain.linearRampToValueAtTime(0,t+.38)}
   for(const f of bell?[2093,5630]:row.long>7?[311,370]:[415,523]){
     const o=ear.createOscillator();o.type=bell?'sine':'sawtooth';o.frequency.value=f;o.connect(low);o.start(t);o.stop(t+(bell?1.2:.4))
   }
   low.connect(out);out.connect(ear.destination)
 }catch{}
}
export function takeWheel({world,ride,a,row,people,tell,leave,veil,shown,calm,trip=null}){
 const {pane,bar,seat}=ride,spec=specOf(row),afloat=row.plan==='boat',two=row.plan==='cycle',land=landOf(world.city())
 const s0=world.scene(),old=tapeOf(s0,a.seed),before=(s0.drives??[]).filter(t=>t.seed!==a.seed).slice(-3)
 // Whoever gets in again goes on where it stands.
 const again=old&&!old.to,tape=again?old:newTape(a,s0.time),at=again?s0.time:tape.from/HZ,wait=at-s0.time
 tape.open=true
 // What it looks like goes along to the next map.
 tape.look??=a.look??a.seed;tape.paint??=a.paint??a.route?.paint;tape.paint2??=a.paint2??a.route?.paint2
 s0.drives=[...before,tape]
 const road=afloat?null:drivingSurface(s0,a,world.city()?.population),m=(afloat?boat.bind(null,row):motor.bind(null,spec,row,road))({x:a.x+(a.vx??0)*wait,z:a.z+(a.vz??0)*wait,angle:a.angle,speed:again?0:a.speed,way:a.way??0})
 m.tell(tape,at)
 const guide=trip&&(afloat?pilot(trip.route,row):chauffeur(trip.route,spec,row,road,world.city().routes)),back=trip?s0.riding?.seat||ride.seats?.find(k=>k>0)||0:0
 let all=[],dist=0,yaw=a.angle,done=false,name='',asked=0,quiet=0,wide=1,lens=0
 // --- the bar and what the thumb sees ------------------------------------------
 const button=(text,label,work)=>{const b=Object.assign(document.createElement('button'),{type:'button',textContent:text,title:label});b.onclick=()=>{work();pane.focus({preventScroll:true})};bar.insertBefore(b,ride.out);return b}
 const view=button('View','C',()=>look(from==='behind'?'inside':'behind'))
 const horn=button('Horn','H',sound)
 if(trip){view.hidden=horn.hidden=true}
 ride.out.onclick=()=>out()
 bar.classList.add('rideDrive')
 const dial=Object.assign(document.createElement('b'),{className:'rideSpeed'}),stick=Object.assign(document.createElement('div'),{className:'rideStick'}),hint=Object.assign(document.createElement('p'),{className:'rideHint'})
 dial.setAttribute('aria-hidden','true')
 stick.append(document.createElement('i'));stick.hidden=true
 bar.prepend(dial);pane.parentNode.insertBefore(hint,bar);pane.parentNode.insertBefore(stick,bar)
 const touch=matchMedia('(pointer:coarse)').matches
 if(trip)hint.hidden=true
 hint.textContent=touch?'Put a thumb down and slide: up goes, sideways steers, down brakes':'Arrows or WASD drive · Space brakes · H horn · C view · Esc gets out'
 pane.onpointerdown=pane.onpointermove=pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=null
 const hands=helm(pane,{
   looks(dx,dy){
     if(dx===null){ride.look.yaw=0;ride.look.pitch=ride.view.pitch;return}
     const s=world.scene(),k=36/(s.lens*max(pane.clientWidth,pane.clientHeight))
     ride.look.yaw-=dx*k;ride.look.pitch=max(-.9,min(1.2,ride.look.pitch-dy*k));quiet=0
   },
   says(t){
     stick.hidden=!t
     if(!t)return
     const r=pane.getBoundingClientRect()
     stick.style.left=t.x-r.left+'px';stick.style.top=t.y-r.top+'px'
     stick.firstChild.style.transform=`translate(${t.u*REACH}px,${-t.v*REACH}px)`
   }
 })
 function look(which){
   from=which
   const s=world.scene()
   ride.view=from==='behind'?{lens:26,pitch:.13}:two?viewOf(row):{lens:22,pitch:.05}
   ride.look={yaw:0,pitch:ride.view.pitch};dist=0
   wide=1;s.lens=lens=ride.view.lens;s.stop=11;s.focus=from==='behind'?9:14
   s.riding={actor:[a.seed,1],seat:back,...from==='behind'&&{out:true}}
   view.textContent=from==='behind'?'Inside':'Behind'
 }
 look(trip?'inside':from)
 // --- before every picture --------------------------------------------------------
 function step(s,passed){
   let city=townOf(world,s),tape=tapeOf(s,a.seed)
   if(!tape||!city)return leave(false)
   const seconds=min(passed,s.time-at)
   // A shower can pass during a trip. Use the same grip to choose the
   // speed, move the body and predict the unwritten part of its tape.
   if(seconds>0&&!afloat)m.road=drivingSurface(s,{x:m.body.x,z:m.body.z,angle:m.body.angle,
     lift:ride.last?.lift??a.lift,kind:a.kind,seed:a.seed},city.population)
   // The next map comes while one drives. A trip ends on the one where it began.
   if(seconds>0&&!guide&&!done){
     s.target[0]=m.body.x;s.target[2]=m.body.z
     const on=onward(s,m.body,a.seed)
     if(on){
       if(!on.tape)return leave(true)
       all=[];city=on.city??city;tape=on.tape;a={...a,seed:tape.seed};ride.seed=a.seed;s.riding.actor=[a.seed,1]
       m.tell(tape,s.time);asked=0;world.redraw(true)
     }
   }
   if(seconds>0){
     const input={...hands.read(m.body.ahead)}
     if(guide)Object.assign(input,guide.drive(m.body,s.time,m.road))
     if(input.pressed?.(3))look(from==='behind'?'inside':'behind')
     if(input.pressed?.(1))out()
     if(input.pressed?.(2))sound()
     if(done)Object.assign(input,{pedal:0,brake:1,steer:0})
     if(abs(input.pedal)+abs(input.steer)>.1&&!hint.classList.contains('gone')&&abs(m.body.ahead)>2)hint.classList.add('gone')
     m.step(city,input,all,seconds)
     m.tell(tape,s.time)
     const b=m.body
     tape.live={time:s.time,vx:b.ahead*sin(b.angle)+b.aside*cos(b.angle),vz:b.ahead*cos(b.angle)-b.aside*sin(b.angle),turn:b.spin,brake:b.press>.05||abs(b.ahead)<.1,signal:abs(b.steer)>.2&&abs(b.ahead)<6?sign(b.steer):0,...m.pose()}
     if(guide?.done&&abs(b.ahead)<.15&&!done){done=true;world.tell?.(shown(city,trip.place.name)+'. Here you are.')}
     if(guide?.lost&&!done){done=true;world.tell?.('The way is blocked. You get out here.')}
     if(done&&abs(b.ahead)<.15)return leave(true)
   }
   const list=people(),me=list.find(q=>q.car&&q.seed===a.seed)
   all=others(list,a.seed)
   if(!me)return leave(true)
   ride.last=me
   place(s,me,max(0,passed),city)
   s.riding.speed=m.body.ahead
   const v=round(abs(m.body.ahead)*3.6)
   if(dial.textContent!==String(v))dial.textContent=v
   if(s.time-asked>.5||s.time<asked){asked=s.time;name=streetAt(city,me.x,me.z,me.angle)||name}
   const end=max(abs(me.x),abs(me.z))>EDGE-14
   if(guide)return tell(['To '+shown(city,trip.place.name),(m.held&&abs(m.body.ahead)<1?'Somebody is in the way':guide.waits?'Waiting for the light':shown(city,name)||row.label)+' · '+(guide.left<950?round(guide.left/10)*10+' m':(guide.left/1000).toFixed(1)+' km')])
   tell([shown(city,name)||ride.row.label,m.held&&abs(m.body.ahead)<1?'Somebody is in the way':end?(coming(s)?'The next streets are on their way':'The map ends here'):ride.row.label])
 }
 // Where the eyes are. Behind it they stay out of walls, and nobody gets seasick: the
 // horizon is level, and the view turns a little later than the car.
 function place(s,me,passed,city){
   const v=m.body.ahead,k=calm()?1:1-exp(-passed/(from==='behind'?.32:.12))
   yaw=near(yaw,me.angle)
   yaw+=(me.angle+(from==='behind'?0:.22*m.body.steer)-yaw)*(passed?k:1)
   // Whoever drives on looks ahead again after a while.
   quiet+=passed
   if(quiet>2.5&&abs(v)>2){const b=exp(-passed/.5);ride.look.yaw*=b;ride.look.pitch=ride.view.pitch+(ride.look.pitch-ride.view.pitch)*b}
   const turn=yaw+ride.look.yaw
   // Whoever turned the wheel of the mouse has chosen a lens: that one opens.
   if(abs(s.lens-lens)>.01)ride.view={...ride.view,lens:s.lens/wide}
   wide=opens(v,calm());s.lens=lens=ride.view.lens*wide
   s.yaw=turn;s.pitch=ride.look.pitch
   if(from==='inside'){
     const e=eyesAboard(s,me,land)
     if(!e)return look('behind')
     s.target[0]=e.x;s.target[1]=e.y;s.target[2]=e.z
     return
   }
   const most=row.long*.55+(two?2.6:3.6),high=row.high+(two?.25:.75),d=sin(turn),c=cos(turn)
   let free=row.long*.3
   for(let q=free;q<=most+.4;q+=.35){
     const x=me.x-q*d,z=me.z-q*c
     if(!afloat&&!dryAt(city,x,z,true)||!boxFree(city,{x,z,c:1,d:0,w:.3,l:.3},null))break
     free=q
   }
   free=min(free,most)
   dist=!dist||free<dist?free:dist+(free-dist)*(1-exp(-passed/.6))
   const x=me.x-dist*d,z=me.z-dist*c,g=s.ground,here=me.lift??0
   s.target[0]=x;s.target[2]=z
   s.target[1]=max(here,g?.y?heightAt(g,x,z,here+high+1):0)+high+.3*max(0,ride.look.pitch-ride.view.pitch)*dist
 }
 function sound(){
   const s=world.scene(),tape=tapeOf(s,a.seed)
   if(!tape)return
   honk(tape)
   if(world.emit?.('horn',{x:m.body.x,z:m.body.z,kind:row.name})!==true)toot(row)
 }
 // Nobody jumps out of a moving car: it stops first.
 function out(){done=true}
 function key(e){
   const k=e.key.toLowerCase()
   if(e.ctrlKey||e.metaKey||e.altKey)return false
   if(k==='escape'||k==='enter'&&!e.target?.closest?.('button')){e.preventDefault();out();return true}
   if(k==='h'&&!trip){if(!e.repeat)sound();return true}
   if(k==='c'){look(from==='behind'?'inside':'behind');return true}
   return k.length===1&&'wasdqe '.includes(k)||k.startsWith('arrow')||k==='shift'
 }
 // The tape ends here: from now on it stands where it is.
 function end(s){
   hands.end();hint.remove();stick.remove()
   const tape=tapeOf(s,a.seed)
   if(!tape)return
   const b=m.body
   b.ahead=b.aside=b.spin=0
   m.stay(tape,s.time);park(tape,s.time)
 }
 return {step,key,end,out,motor:m,guide}
}
