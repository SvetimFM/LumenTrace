// Riding in the lift of a house. The cabin is wherever the eye in it is (cabinOf in
// dist/upstairs.js), so a ride is a change of the height of the eye and nothing else, and a
// link or a photograph from between two storeys needs no word of its own. This module has
// the buttons, which are there while one stands in a cabin, and the motion.
import {within} from './premises.js?v=0e2865b371bb'
import {inLift} from './storeys.js?v=0e2865b371bb'
const {abs,max,min,sqrt}=Math
const EYE=1.6
// Lifts of houses go a metre a second, in towers up to six (CIBSE Guide D). Nobody
// minds a metre per second squared.
const ACCELERATION=1
export const paceOf=height=>min(6,max(1,height/14))
// How far a ride of `far` metres has come after t seconds, and how long it takes.
export function ride(far,t){
 const v=min(paceOf(far),sqrt(far*ACCELERATION)),ramp=v/ACCELERATION,whole=far/v+ramp
 const at=t<=0?0:t>=whole?far:t<ramp?ACCELERATION*t*t/2:t>whole-ramp?far-ACCELERATION*(whole-t)**2/2:v*(t-ramp/2)
 return {at,whole}
}
// What stands on the button of a storey.
export const buttonOf=(j,country)=>country==='us'||country==='jp'?String(j+1):j?String(j):country==='uk'?'G':'0'
// The cabin in which somebody stands: the record of its hall, or null.
export function liftAt(city,[x,y,z]){
 for(const r of city?.rooms??[])if(r.open&&r.up?.lift){
   const [u,v]=within(r,x,z),{floors,lift,n}=r.up
   if(inLift(lift,u,v)&&y>floors[0]+.8&&y<floors[n-1]+2.4)return r
 }
 return null
}
const style=`
#lift{position:absolute;right:max(20px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);display:grid;grid-auto-flow:row;gap:8px;padding:12px;border-radius:14px;
 background:rgba(18,18,20,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#f4f1ea;font:500 15px/1 system-ui,sans-serif;pointer-events:auto;max-height:70vh;overflow:auto}
#lift[hidden]{display:none}
#lift output{grid-column:1/-1;text-align:center;font-size:22px;font-variant-numeric:tabular-nums;padding:2px 0 6px;color:#ffb35c}
#lift button{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.32);background:rgba(255,255,255,.08);color:inherit;font:inherit;cursor:pointer}
#lift button:hover{background:rgba(255,255,255,.2)}
#lift button:focus-visible{outline:2px solid #ffb35c;outline-offset:2px}
#lift button[aria-pressed=true]{background:#ffb35c;color:#201508;border-color:#ffb35c}`
export function attach(world){
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 let panel=null,room=null,going=null,frame=0
 const say=()=>{
   const s=world.scene(),{floors,n}=room.up,feet=s.target[1]-EYE
   const now=floors.slice(0,n).reduce((b,f,j)=>abs(f-feet)<abs(floors[b]-feet)?j:b,0)
   panel.querySelector('output').textContent=buttonOf(now,s.country??country())
   for(const b of panel.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.value===(going?.to??-1)))
 }
 const country=()=>({paris:'fr',london:'uk',nyc:'us',seattle:'us',tokyo:'jp',venice:'it'})[world.scene().key]??''
 function show(){
   const {n}=room.up,columns=n>16?3:n>7?2:1
   if(!panel){
     document.head.append(Object.assign(document.createElement('style'),{textContent:style}))
     panel=Object.assign(document.createElement('div'),{id:'lift'});panel.setAttribute('role','group');panel.setAttribute('aria-label','Lift')
     world.layer('lift-layer').append(panel)
     panel.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.value)})
   }
   panel.style.gridTemplateColumns='repeat('+columns+',44px)'
   const own=country()
   panel.replaceChildren(document.createElement('output'),...Array.from({length:n},(_,i)=>{
     const j=n-1-i,b=Object.assign(document.createElement('button'),{type:'button',value:j,textContent:buttonOf(j,own)})
     b.setAttribute('aria-label',j?'Floor '+buttonOf(j,own):'Ground floor')
     return b
   }))
   panel.hidden=false;say()
 }
 function go(to){
   if(!room)return
   const {floors}=room.up,from=world.scene().target[1]-EYE,far=floors[to]-from,own=room
   if(abs(far)<.02)return
   going={to,start:performance.now()};say()
   cancelAnimationFrame(frame)
   const whole=calm.matches?0:ride(abs(far),0).whole
   const tick=now=>{
     const s=world.scene(),t=(now-going.start)/1000,{at}=ride(abs(far),whole?t:1e9)
     // Whoever has flown out of the cabin has left the ride.
     const [u,v]=within(own,s.target[0],s.target[2])
     if(!inLift(own.up.lift,u,v)){going=null;return look()}
     s.target[1]=from+Math.sign(far)*at+EYE
     if(t>=whole){s.target[1]=floors[to]+EYE;going=null;world.redraw();return look()}
     world.redraw(true);say()
     frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
 }
 // While it moves the storeys change around it, and with them the records.
 function look(){
   if(going)return
   const next=liftAt(world.city(),world.scene().target)
   if(next?.i===room?.i&&!!next===!!room){if(room){room=next;say()}return}
   room=next
   if(room)show();else if(panel)panel.hidden=true
 }
 world.on('shown',look)
 world.on('scene',()=>{going=null;cancelAnimationFrame(frame);look()})
 // The digits press the buttons, too, before the shelf or anybody else hears of them.
 window.addEventListener('keydown',e=>{
   if(!room||going||!/^[0-9]$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey||/^(?:INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||document.querySelector('dialog[open]'))return
   const b=[...panel.querySelectorAll('button')].find(b=>b.textContent===e.key)
   if(!b)return
   e.preventDefault();e.stopImmediatePropagation();go(+b.value)
 },true)
 look()
}
