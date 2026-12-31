// Get in. The visitor has a place in a vehicle of the same traffic that everybody else
// is part of: nothing is played back, and the vehicle would go the same way without
// them. scene.riding says in which one and on which seat, so that a photograph, an
// undo and the drawing of the crew (actors.js) all know it.
import {shiftSeat} from './bench.js?v=a24778a34563'
import {trafficAt} from './streets.js?v=a24778a34563'
import {vehicles,templateOf} from './vehicles.js?v=a24778a34563'
import {landOf} from './fleets.js?v=a24778a34563'
import {eyesAboard,seatsTaken} from './actors.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {mapOf,streetAt,latin,ahead,lastStop,namedPlaces,findPlace,routeTo} from './wayfinding.js?v=a24778a34563'
import {specOf} from './vehicle-dynamics.js?v=a24778a34563'
import {onRoad} from './traffic.js?v=a24778a34563'
import {HZ,LEAD,park} from './driven.js?v=a24778a34563'
import {takeWheel} from './wheel.js?v=a24778a34563'
import {townOf} from './onward.js?v=a24778a34563'
import {flights,takeOff} from './flying.js?v=a24778a34563'
import {showTheWay,wayOnFoot,wallsOf} from './stroll.js?v=a24778a34563'
import {wished} from './ride-words.js?v=a24778a34563'
import {sightFrom} from './sights.js?v=a24778a34563'
import {nameOf,tileOf,seatsOf,rides,doorstep,wayLeft,near,viewOf} from './seats.js?v=a24778a34563'
const {min,max,exp,hypot,floor,PI}=Math
const svg=d=>`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const wheels=(...x)=>x.map(x=>`<circle cx="${x}" cy="22.5" r="2.6"/>`).join('')
export const drawings={
 taxi:svg('<path d="M3 21v-4.5l4-1.5 3.5-5h10l4 5 4.5 1.2V21h-2M12.8 22h6.2M3 21h2.2M13 7.5h5V10h-5ZM16 10v5M7 15h17.5"/>'+wheels(8.5,22.5)),
 carriage:svg('<circle cx="9" cy="20" r="6"/><path d="M9 14v12M3 20h12M6 13V6h8l2 8M4 6V3M14 14h4l5 1M22 25v-6l1-5h5l1 5v6M27 14l1-5 2.5 2"/>'),
 car:svg('<path d="M3 21v-4.5l4-1.5 3.5-5h10l4 5 4.5 1.2V21h-2M12.8 22h6.2M3 21h2.2M16 10v5M7 15h17.5"/>'+wheels(8.5,22.5)),
 tram:svg('<rect x="4" y="9" width="24" height="13" rx="2.5"/><path d="M4 16h24M12 9v7m8-7v7M12 5h8M16 5l-2.5 4M2 26h28M9 22v2m14-2v2"/>'),
 bus:svg('<path d="M5.5 22H3V10.5A2.5 2.5 0 0 1 5.5 8H27a2 2 0 0 1 2 2v12h-3M11.5 22h8M3 15.5h26M10 8v7.5M17 8v7.5M24 8v7.5"/>'+wheels(8.5,22.5)),
 boat:svg('<path d="M3 18h26l-3.5 6H7ZM8 18v-7h15l2 7M13 11v7m5.5-7v7M2 28q3.5-2 7 0t7 0 7 0 7 0"/>'),
 gondola:svg('<path d="M3 9c.5 8 4 12.5 13 12.5S28 18 29.5 12M3 9l3 1M12 21V17h7v4M22 19V7m0 0 5 17M2 27q3.5-2 7 0t7 0 7 0 7 0"/><circle cx="22" cy="5" r="1.6"/>'),
 bicycle:svg('<circle cx="8" cy="20" r="5.5"/><circle cx="24" cy="20" r="5.5"/><path d="m8 20 4.5-9H21l3 9M12.5 11 16 20H8m8 0 5-9m-10.5 0h3.5M21 11l-1-3h3.5"/>'),
 scooter:svg('<circle cx="8" cy="22" r="3.5"/><circle cx="25" cy="22" r="3.5"/><path d="M4.5 18c.5-3 3-4 7.5-4h3v5h4c0-4 1.5-6 3-7L20.5 7H24M11.5 22h10M22 12l3 6.5"/>'),
 foot:svg('<circle cx="17.5" cy="5.5" r="2.4"/><path d="M16.5 11.5 14 20l-4 8M15 17l5 4 1.5 7M16.500 11.500l-5 2.500-1 4.500M17 11.500l3 4.500 4 1"/>'),
 air:svg('<path d="M29 7c-1.500-1-4 0-5.500 1.500L19 13 6.500 9.500 4 12l11 6-4.500 5-4-.5L4.500 25l5.500 1.500L11.500 32M15 18l5 11 2.500-2.500L19 13M19 13l4.500 4"/>'),
 truck:svg('<path d="M5 22H3V8h16v14h-8M19 12h5.5L29 17v5h-3M19 22h1M23 12v5h6"/>'+wheels(8,23)),
}
// The body on its springs is not the head on its neck: whoever sits inside looks ahead
// a moment later than the vehicle turns.
const late=.22,EYE=1.64
const css=new URL('./riding.css?v=a24778a34563',import.meta.url).href
const once=()=>new Promise(done=>{
 if(document.querySelector('#rideStyle'))return done()
 const link=Object.assign(document.createElement('link'),{id:'rideStyle',rel:'stylesheet',href:css,onload:done,onerror:done})
 document.head.append(link)
})
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
let world,ride=null,card=null,end=null
const onStreets=s=>s?.type===6&&!!s.key&&!s.field&&!s.inspect
const everybody=s=>trafficAt(s,townOf(world,s),undefined,true)
const el=(tag,props={},...inside)=>{const e=Object.assign(document.createElement(tag),props);e.append(...inside);return e}

// --- choosing -----------------------------------------------------------
function closeCard(){
 card?.off?.();card?.box.remove();card=null
}
// A small card where somebody has tapped a vehicle.
export function attach(w){
 world=w
 w.on('tap',({x,y,hit,scene})=>{
   closeCard()
   if(ride||!onStreets(scene)||!hit?.actor||hit.actor[1]!==1)return
   const a=everybody(scene).find(a=>a.car&&a.seed===hit.actor[0])
   if(a)offer(a,x,y)
 })
 // Whoever leaves a car in the middle of the road has it fetched when nobody looks.
 w.on('step',s=>{
   tidy(s)
   for(const t of s.drives??[])if(!t.open&&!t.to&&world.city()){
     const [x,z]=t.rows.slice(-6)
     if(hypot(x-s.target[0],z-s.target[2])>70&&(vehicles[t.kind].plan==='boat'||onRoad(world.city(),x,z)))t.to=floor(s.time*HZ)+LEAD+1
   }
 })
 w.on('scene',()=>{closeCard();if(ride&&!world.scene().riding)leave(false)})
 w.on('shown',()=>tidy(world.scene()))
 tidy(w.scene())
}
// After a reload or an undo a scene may say that somebody rides or drives, and nobody
// does. Whoever sat in something that is still under way sits there again. Whoever flew
// stands on the ground, and a car without a driver stands still.
let coming=false
function tidy(s){
 if(!onStreets(s)||coming)return
 for(const t of s.drives??[])if(t.open&&!(ride?.drive&&ride.seed===t.seed))park(t,s.time)
 if(!s.riding||ride||!world.city())return
 const {actor,seat}=s.riding,a=actor&&everybody(s).find(a=>a.car&&!a.free&&a.seed===actor[0])
 if(a){coming=true;once().then(()=>{coming=false;if(!ride)board(a,false,seat)});return}
 // Whoever was shown the way stands where they are, on a bridge too.
 const falls=!s.riding.afoot
 delete s.riding
 if(falls){s.target[1]=heightAt(s.ground,s.target[0],s.target[2],EYE)+EYE;s.pitch=.02}
 world.redraw(true)
}
async function offer(a,x,y){
 const row=vehicles[a.kind],land=landOf(world.city())
 const seats=!a.free&&row.crew&&seatsOf(templateOf(a.kind,land.country,land.hand)).length,wheel=drivable(row)
 if(!seats&&!wheel)return
 await once()
 closeCard()
 const layer=world.layer('ride'),box=el('div',{className:'rideCard'})
 const name=el('p');name.innerHTML=drawings[tileOf(row)];name.append(el('span',{textContent:nameOf(row)}))
 box.append(name)
 for(const [text,wants,drive] of [['Drive',wheel,true],['Ride along',seats,false]])if(wants){
   const go=el('button',{type:'button',className:'rideGo',textContent:text})
   go.onclick=()=>{closeCard();board(a,drive)}
   box.append(go)
 }
 layer.append(box)
 const w=layer.clientWidth,h=layer.clientHeight,W=box.offsetWidth,H=box.offsetHeight
 box.style.left=min(w-W-12,max(12,x-W/2))+'px'
 box.style.top=(y+H+44<h?y+26:max(12,y-H-30))+'px'
 const timer=setTimeout(closeCard,7000)
 card={box,off:()=>clearTimeout(timer)}
}
// The tile and the key: everything that one can get into from here.
export async function start(w,given,done){
 world=w
 await once()
 closeCard()
 if(ride)leave()
 end=done
 const s=world.scene(),city=world.city()
 const list=city?rides(everybody(s),{x:s.target[0],z:s.target[2]},landOf(city)):[]
 const layer=world.layer('ride'),box=el('div',{className:'rideSheet'}),near=el('div'),sky=el('div')
 box.setAttribute('role','group');box.setAttribute('aria-label','Get in')
 if(!list.length)near.append(el('p',{textContent:s.traffic?'Nothing is on its way here right now.':'The streets are empty. Turn up Traffic to have something to get into.'}))
 for(const {a,row,tile,far} of list){
   const b=el('button',{type:'button'})
   b.innerHTML=drawings[tile]
   b.append(el('span',{textContent:nameOf(row)}),el('small',{textContent:Math.round(far)+' m'}))
   b.onclick=()=>board(a)
   near.append(b)
 }
 if(city&&namedPlaces(city).length){
   const b=el('button',{type:'button',title:'Pick a place, and somebody shows you the way there on foot'})
   b.innerHTML=drawings.foot;b.dataset.foot=''
   b.append(el('span',{textContent:'Walk me to…'}),el('small',{textContent:'on foot'}))
   b.onclick=()=>{room('On foot',drawings.foot,{pitch:.02});tell(['On foot','Where would you like to go?']);ask('foot')}
   near.append(b)
 }
 for(const f of flights){
   const b=el('button',{type:'button',title:f.about})
   b.dataset.craft=f.id;b.innerHTML=f.icon
   b.append(el('span',{textContent:f.name}))
   b.onclick=()=>soar(f)
   sky.append(b)
 }
 box.append(near,sky)
 layer.append(box)
 box.querySelector('button')?.focus({preventScroll:true})
 card={box,off:()=>{if(!ride)setTimeout(()=>{if(!ride)end?.()})}}
 return ()=>{end=null;closeCard();if(ride)veil(()=>leave())}
}

// --- aboard -------------------------------------------------------------
function veil(work){
 const v=ride.veil,quick=calm()?0:170
 v.classList.add('shut')
 setTimeout(()=>{work();setTimeout(()=>v.classList.remove('shut'),60)},quick)
}
// What stands on wheels in one piece can be driven.
const drivable=row=>!!row.crew&&!row.hinges?.length&&/car|truck|bus|cycle/.test(row.plan)&&!!specOf(row)
// Who can be asked to take one somewhere: a driver, or whoever has a boat to themselves.
const wayOf=row=>row.plan==='boat'&&!row.halts&&row.crew&&!row.name.startsWith('cargo')?'boat':drivable(row)?'car':null
// What everybody aboard has: the pane to look around, and the bar with the way out.
function room(title,drawing,view){
 closeCard()
 if(ride)leave(false)
 const s=world.scene(),layer=world.layer('ride')
 const pane=el('div',{className:'ridePane',tabIndex:-1}),bar=el('div',{className:'rideBar'}),shade=el('div',{className:'rideVeil'})
 pane.setAttribute('aria-label','Drag to look around')
 const name=el('strong',{textContent:title}),where=el('span',{className:'rideWhere'})
 where.setAttribute('aria-live','polite')
 const seat=el('button',{type:'button',textContent:'Next seat',hidden:true}),wheel=el('button',{type:'button',className:'rideWheel',textContent:'Drive',hidden:true}),to=el('button',{type:'button',className:'rideTo',textContent:'Take me to…',hidden:true}),out=el('button',{type:'button',className:'rideOut',textContent:'Get out'})
 const badge=el('i');badge.innerHTML=drawing
 bar.append(badge,el('div',{},name,where),seat,to,wheel,out)
 layer.append(shade,pane,bar)
 ride={name,seat,to,wheel,out,view,look:{yaw:0,pitch:view.pitch},pane,bar,where,veil:shade,before:{lens:s.lens,stop:s.stop,focus:s.focus,riding:s.riding},angle:null,travel:null,lost:0,off:[]}
 seat.onclick=nextSeat;wheel.onclick=()=>veil(()=>steer());to.onclick=()=>ask(ride.row&&wayOf(ride.row)||'car')
 out.onclick=()=>veil(()=>leave())
 looking(pane)
 ride.off.push(world.on('step',(s,seconds,passed)=>{follow(s,passed)}),world.on('key',keys))
 document.body.classList.add('riding')
 return ride
}
// The transverse bench has room to shift. Each press moves a
// passenger, with the roll and the returning wave read from the hull.
function lean(side){
 if(!ride?.bench||ride.drive||!ride.last)return
 world.act(s=>{shiftSeat(s,ride.last,side)})
 if(!world.playing())world.play(true)
}
function bench(){
 const button=(text,k,side)=>{
   const b=el('button',{type:'button',title:text+' ('+k+')',textContent:text})
   b.setAttribute('aria-keyshortcuts',k)
   b.onclick=()=>lean(side)
   return b
 }
 const left=button('Lean left','A',-1),right=button('Lean right','D',1)
 const dial=el('span',{className:'rideLevel'})
 dial.innerHTML=svg('<path stroke="currentColor" d="M1 19h4m22 0h4"/><path fill="currentColor" stroke="none" d="M4 15h24l-4 6H8z"/><path d="M11 15v-4h10v4"/>')
 const label=el('span',{className:'rideHeel',title:'Hull tilt'}),centre=el('span',{className:'rideHeelRead'},dial,label)
 const strip=el('span',{className:'rideTrim'},left,centre,right)
 ride.bar.append(strip)
 ride.bench={left,right,dial:dial.lastElementChild,label}
}
function trimDisplay(a){
 const {left,right,dial,label}=ride.bench
 const roll=(a.trim?.heel??0)+(a.swell?.heel??0),angle=roll*180/PI
 const text=Math.abs(angle).toFixed(1)+'°'
 if(label.textContent!==text)label.textContent=text
 dial.style.transform='rotate('+angle.toFixed(2)+'deg)'
 left.classList.toggle('loaded',a.trim?.u<-.06)
 right.classList.toggle('loaded',a.trim?.u>.06)
}
function board(a,drive=false,seat){
 const row=vehicles[a.kind]
 Object.assign(room(nameOf(row),drawings[tileOf(row)],viewOf(row)),{seed:a.seed,row})
 veil(()=>{
   if(!ride)return
   const s=world.scene(),a=mine(s)
   if(!a)return leave(false)
   const land=landOf(world.city()),free=seatsOf(templateOf(a.kind,land.country,land.hand),taken(s,a))
   ride.wheel.hidden=!drivable(row);ride.to.hidden=!wayOf(row)
   ride.seats=free.length?free:seatsOf(templateOf(a.kind,land.country,land.hand))
   ride.seat.hidden=ride.seats.length<2
   if(drive){steer(drive===true?null:drive);if(!world.playing())world.play(true);world.redraw(true);return}
   sit(ride.seats.includes(seat)?seat:ride.seats[0])
   if(row.name==='sandolo')bench()
   s.lens=ride.view.lens;s.stop=11;s.focus=14
   if(!world.playing())world.play(true)
   follow(s,0);world.redraw(true)
   ride?.pane.focus({preventScroll:true})
 })
}
// Off the ground.
function soar(row){
 room(row.name,row.icon,row)
 veil(()=>{
   if(!ride)return
   ride.drive=takeOff({world,ride,which:row.id,tell,leave,veil,calm})
   if(!world.playing())world.play(true)
   ride.drive.step(world.scene(),0);world.redraw(true)
   ride.pane.focus({preventScroll:true})
 })
}
// On foot, and somebody knows the way.
function wander({place,route}){
 if(!ride)return
 ride.menu?.remove();ride.menu=null
 ride.drive=showTheWay({world,ride,place,route,tell,leave,shown,calm,people:()=>everybody(world.scene())})
 if(!world.playing())world.play(true)
 ride.drive.step(world.scene(),0);world.redraw(true)
 ride.pane.focus({preventScroll:true})
}
const taken=(s,a)=>{const land=landOf(world.city());return seatsTaken(s,a,templateOf(a.kind,land.country,land.hand))}
const mine=s=>everybody(s).find(a=>a.car&&a.seed===ride.seed)
function sit(k){
 world.scene().riding={actor:[ride.seed,1],seat:k}
 ride.angle=null
}
function nextSeat(){
 const {seats}=ride,s=world.scene(),i=seats.indexOf(s.riding?.seat)
 veil(()=>{if(!ride)return;sit(seats[(i+1)%seats.length]);ride.look.yaw=0;follow(world.scene(),0);world.redraw(true)})
}
// Somebody has written or said it. The answer is a sentence, or nothing if it is not about this.
export function say(w,wish){
 world=w
 const want=wished(typeof wish==='string'?wish:wish?.text)
 if(!want)return
 const s=world.scene(),city=world.city()
 if(want.out)return ride?(ride.drive?.out?ride.drive.out():veil(()=>leave()),'You get out.'):undefined
 if(!onStreets(s)||!city)return 'That needs a street. Go to a city first.'
 if(want.craft){const f=flights.find(f=>f.id===want.craft);once().then(()=>soar(f));return f.name+': '+(matchMedia('(pointer:coarse)').matches?f.thumb:f.keys)}
 const at={x:ride?.last?.x??s.target[0],z:ride?.last?.z??s.target[2]},list=rides(everybody(s),at,landOf(city))
 if(want.to){
   const q=findPlace(city,want.to),cabs=list.filter(e=>drivable(e.row)&&e.row.plan!=='cycle').sort((a,b)=>(a.tile!=='taxi')-(b.tile!=='taxi')||a.far-b.far)
   // A place that is not on this map is a journey, and that is for somebody else.
   if(!q)return
   if(want.tile)for(const {a,row,tile} of list)if(wayOf(row)==='boat'&&(want.tile===tile||want.tile==='boat'&&tile!=='gondola')){
     const route=routeTo(city,{x:a.x,z:a.z,angle:a.angle},q.at??q,'boat')
     if(route?.metres>=15){once().then(()=>board(a,{place:q,route}));return 'By '+nameOf(row).toLowerCase()+' to '+shown(city,q.name)+', '+Math.round(route.metres/10)*10+' m.'}
   }
   if(!want.foot)for(const {a} of cabs){
     const route=routeTo(city,{x:a.x,z:a.z,angle:a.angle},q.at??q,'car')
     if(route?.metres>=15){once().then(()=>board(a,{place:q,route}));return 'To '+shown(city,q.name)+', '+Math.round(route.metres/10)*10+' m.'}
   }
   // Where no car goes one walks, as everybody does in Venice.
   const route=!ride&&wayOnFoot(city,s,q,wallsOf(world,s))
   if(route){once().then(()=>{room('On foot',drawings.foot,{pitch:.02});veil(()=>wander({place:q,route}))});return 'On foot to '+shown(city,q.name)+', '+Math.round(route.metres/10)*10+' m.'}
   return want.foot||cabs.length?'No way leads to '+shown(city,q.name)+' from here.':'No car is on its way here right now.'
 }
 const one=want.tile?list.find(e=>e.tile===want.tile)??(want.tile==='boat'&&list.find(e=>e.tile==='gondola')):list.find(e=>!want.drive||drivable(e.row))
 if(!one)return want.tile?'No '+want.tile+' is on its way here right now.':'Nothing is on its way here right now.'
 const drive=want.drive?drivable(one.row):false
 once().then(()=>board(one.a,drive))
 return (drive?'You drive: ':'You ride along: ')+nameOf(one.row)+'.'
}
// A sentence about what is famous, for as long as it takes to read it, and not while the
// line about the keys is still there.
const seenSights=new Set()
function pointOut(s){
 const now=performance.now()
 if(now<(ride.looks??(ride.looks=now+3500)))return
 ride.looks=now+900
 const map=mapOf(world.city()),[x,y,z]=s.target,hint=ride.pane.parentNode.querySelector('.rideHint:not(.gone)')
 if(!map||hint||ride.menu)return
 const q=sightFrom(map,{x,z,up:max(.5,y-(s.ground?heightAt(s.ground,x,z,y):0)),yaw:s.yaw},seenSights)
 if(!q)return
 seenSights.add(q.id)
 const box=el('p',{className:'rideSight'},el('small',{textContent:q.side}),el('strong',{textContent:q.name}),q.note),long=4500+q.note.length*65
 box.setAttribute('role','status')
 ride.looks=now+long+12000
 ride.pane.after(box)
 const gone=()=>box.remove(),clock=setTimeout(()=>{box.classList.add('gone');setTimeout(gone,700)},long)
 ride.off.push(()=>{clearTimeout(clock);gone()})
}
// Before every picture: where the eyes are now.
function follow(s,passed){
 if(!ride||!s.riding)return
 pointOut(s)
 if(ride.drive)return ride.drive.step(s,passed)
 const a=mine(s)
 // At the end of its way a vehicle leaves the map, and its number begins again elsewhere.
 if(!a||ride.travel!==null&&passed>=0&&(a.travel<ride.travel-3||a.travel>ride.travel+60)&&!a.line?.loop){
   world.tell?.('Last stop. The map ends here.')
   return leave(true)
 }
 ride.last=a;ride.travel=a.travel
 if(ride.bench)trimDisplay(a)
 const e=eyesAboard(s,a,landOf(world.city()))
 if(!e)return leave(false)
 if(ride.angle===null)ride.angle=e.angle
 const goal=near(e.angle,ride.angle),k=calm()?1:1-exp(-max(0,passed)/late)
 ride.angle+=(goal-ride.angle)*(passed>0?k:1)
 s.target[0]=e.x;s.target[1]=e.y;s.target[2]=e.z
 s.yaw=ride.angle+ride.look.yaw;s.pitch=ride.look.pitch
 s.riding.speed=a.speed
 tell(said(a))
}
function tell([name,text]){
 if(ride.said===name+text)return
 ride.said=name+text;ride.name.textContent=name;ride.where.textContent=text
}
// Where one is and what comes next, in as few words as a passenger needs.
const about=m=>m<30?'now':'in '+(m<250?Math.round(m/10)*10:Math.round(m/50)*50)+' m'
// Somebody who cannot read the sign gets the name in Latin letters.
const shown=(city,name)=>latin(city,name)||name
function said(a){
 const city=world.city(),{row}=ride,own=nameOf(row),left=wayLeft(a),speed=Math.round(a.speed*3.6/5)*5+' km/h'
 if(!a.line)return [own,speed]
 const way=ahead(city,a.line,a.travel),street=shown(city,way.name)||own
 if(row.halts){
   const {next,last}=lastStop(city,a.line,a.travel,row,a.stop)
   if(a.dwell)return [street,last?.name&&last!==next?'At the stop. To '+shown(city,last.name):'At the stop']
   if(next?.stop){
     const stop=next.name?shown(city,next.name):'the next stop',m=next.metres-a.half
     return [street,m<30?'Coming to '+stop:(next.name?stop:'Next stop')+' '+about(m)]
   }
 }
 if(way.next)return [street,speed+' · '+({left:'Left into ',right:'Right into ',under:'Under '}[way.turn]??'Then ')+shown(city,way.next)+' '+about(way.metres)]
 return [street,left<60?'Almost at the end of the map':speed]
}
// Where to? The places of the map that a road leads to, and a line to write any other in.
// On foot one starts where one stands.
function ask(by='car'){
 const foot=by==='foot'
 if(ride.menu){ride.menu.remove();ride.menu=null;if(!ride.drive&&!ride.seed)leave(false);return}
 const city=world.city(),s=world.scene(),a=foot?{x:s.target[0],z:s.target[2],angle:s.yaw}:mine(s)
 if(!city||!a)return
 const box=el('form',{className:'rideMenu'}),line=el('input',{type:'text',placeholder:'Where to?',autocomplete:'off',enterKeyHint:'go'}),list=el('div'),note=el('p',{hidden:true}),far=q=>hypot(q.x-a.x,q.z-a.z)
 line.setAttribute('aria-label','Where to?');note.setAttribute('role','status')
 // The answer stands where one looks.
 const answer=text=>{note.hidden=false;note.textContent=text}
 const wayTo=q=>routeTo(city,{x:a.x,z:a.z,angle:a.angle},q.at??q,by)
 const go=q=>{
   const route=wayTo(q)
   if(!route||route.metres<15){answer(route?'You are almost there. It is '+Math.round(far(q))+' m'+(foot?'.':' on foot.'):foot?'No way leads there from here.':by==='boat'?'No canal leads there from here.':'No road leads there from here.');return}
   box.remove();ride.menu=null
   veil(()=>(foot?wander:steer)({place:q,route}))
 }
 let shownPlaces=0
 for(const q of namedPlaces(city)){
   if(shownPlaces>=7)break
   if(far(q)<(foot?35:60)||max(Math.abs(q.x),Math.abs(q.z))>300)continue
   const b=el('button',{type:'button'},el('span',{textContent:shown(city,q.name)}),el('small',{textContent:Math.round(far(q)/10)*10+' m'}))
   b.onclick=()=>go(q);list.append(b);shownPlaces++
 }
 line.oninput=()=>{note.hidden=true}
 box.append(line,note,list)
 box.onsubmit=e=>{e.preventDefault();const q=findPlace(city,line.value);if(q)go(q);else answer('The map has no place of that name here.')}
 // What is typed here is not for the camera.
 for(const type of ['keydown','keyup'])box.addEventListener(type,e=>{e.stopPropagation();if(type==='keydown'&&e.key==='Escape'){ask();ride?.pane.focus({preventScroll:true})}})
 world.layer('ride').append(box)
 ride.menu=box;line.focus({preventScroll:true})
}
// The visitor has the wheel.
function steer(trip=null){
 if(!ride)return
 const s=world.scene(),a=mine(s)
 if(!a)return leave(false)
 ride.seat.hidden=ride.wheel.hidden=ride.to.hidden=true
 if(ride.bench){ride.bar.querySelector('.rideTrim').remove();ride.bench=null}
 ride.menu?.remove()
 ride.drive=takeWheel({world,ride,a,row:ride.row,people:()=>everybody(world.scene()),tell,leave,veil,shown,calm,trip})
 ride.drive.step(s,0)
}
// To get out is to stand beside the door.
function leave(walk=true){
 if(!ride)return
 const {last,row,before,off,pane,bar,veil,drive,menu}=ride,s=world.scene(),stands=drive?.stands?.()
 drive?.end(s)
 for(const f of off)f()
 ride=null
 document.body.classList.remove('riding')
 pane.remove();bar.remove();menu?.remove();setTimeout(()=>veil.remove(),500);veil.classList.remove('shut')
 delete s.riding
 s.lens=before.lens;s.stop=before.stop;s.focus=before.focus
 if(walk&&stands){
   s.target[0]=stands.x;s.target[1]=stands.y+EYE;s.target[2]=stands.z
   s.yaw=stands.yaw;s.pitch=.02
 }else if(walk&&last&&world.city()){
   const at=doorstep(last,row,world.city(),landOf(world.city()).hand,{people:everybody(s)})
   s.target[0]=at.x;s.target[2]=at.z
   s.target[1]=heightAt(s.ground,at.x,at.z,EYE)+(last.floor?.(at.x,at.z)??0)+EYE
   s.pitch=.02
 }
 world.redraw(true)
 end?.()
}
// One finger or the mouse looks around. A double tap looks ahead again.
function looking(pane){
 let held=null,x=0,y=0,then=0
 const turn=(dx,dy)=>{
   const s=world.scene(),k=36/(s.lens*max(pane.clientWidth,pane.clientHeight))
   ride.look.yaw-=dx*k;ride.look.pitch=max(-1.2,min(1.25,ride.look.pitch-dy*k))
   if(!world.playing()){follow(s,0);world.redraw(true)}
 }
 pane.onpointerdown=e=>{
   if(held!==null)return
   held=e.pointerId;x=e.clientX;y=e.clientY;pane.setPointerCapture(held)
   if(e.timeStamp-then<320){ride.look.yaw=0;ride.look.pitch=ride.view.pitch}
   then=e.timeStamp
 }
 pane.onpointermove=e=>{
   if(e.pointerId!==held||!ride)return
   turn(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
 }
 pane.onpointerup=pane.onpointercancel=pane.onlostpointercapture=e=>{if(e.pointerId===held)held=null}
 pane.addEventListener('wheel',e=>{
   e.preventDefault()
   const s=world.scene();s.lens=max(16,min(85,s.lens*exp(-e.deltaY*.0015)))
   if(!world.playing())world.redraw(true)
 },{passive:false})
 ride.turn=turn
}
function keys(e){
 if(ride.drive)return ride.drive.key(e)
 const k=e.key.toLowerCase(),way={arrowleft:[60,0],arrowright:[-60,0],arrowup:[0,40],arrowdown:[0,-40]}[k]
 if(e.ctrlKey||e.metaKey||e.altKey)return false
 if(k==='escape'||k==='enter'&&!e.target?.closest?.('button')){e.preventDefault();veil(()=>leave());return true}
 if(ride.bench&&(k==='a'||k==='d')){e.preventDefault();if(!e.repeat)lean(k==='a'?-1:1);return true}
 if(way){e.preventDefault();ride.turn(...way);return true}
 // Whoever walks off gets out first.
 if('wasdqe'.includes(k)&&k.length===1){world.tell?.('You are sitting. Esc gets you out.');return true}
 return false
}
