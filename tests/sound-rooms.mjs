// Rooms, panes, roofs and thin air against the formulas and tables of others. The rooms are
// real ones of a street, played as an impulse and measured as they die away.
import nodeAssert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,buildCity,street,detailView} from '../dist/streets.js'
import {Engine} from '../dist/sound-engine.js'
import {Hearing} from '../dist/hearing.js'
import {interiors} from '../dist/interiors.js'
import * as rooms from '../dist/sound-rooms.js'
import {pascals} from '../dist/acoustics.js'
import {ringing,exact,band,meter,octaves,record} from './listen-fixture.mjs'
const {roomAt,roomSound,letIn,rainOn,umbrella,drip,suit,airOf,ajar}=rooms
// All that is wrong is said together at the end.
const wrong=[],assert=(ok,what='')=>{if(!ok)wrong.push(what)}
assert.equal=(a,b,what='')=>assert(Object.is(a,b),`${what}: ${String(a).slice(0,60)} instead of ${String(b).slice(0,60)}`)
const near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${(+got).toFixed(2)} instead of ${want} ± ${by}`)
const rate=48000,all=v=>Array(8).fill(v),said=[],note=(...v)=>said.push(v.join(' '))
const bare=(s={})=>({type:6,seed:7,target:[0,1.5,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1,...s})

// 1. The rooms of a real street.
attach('tokyo',JSON.parse(readFileSync(new URL('../dist/locations/tokyo.json',import.meta.url))))
const s=street('tokyo','tokyo'),city=buildCity(s,detailView(s))
const middle=r=>{const u=(r.a+r.b)/2,v=r.d/2;return [r.X-r.nz*u-r.nx*v,r.y+1.6,r.Z+r.nx*u-r.nz*v]}
for(const r of city.rooms){
 assert.equal(roomAt(city,middle(r)),r,'the ear is not in the room it stands in: '+r.kind)
 const S=roomSound(r,city);assert(S.rt.every(v=>v>.05&&v<12)&&S.facade.every(v=>v>=0&&v<60)&&S.area>1,'an odd room: '+r.kind+' '+S.rt)
 assert.equal(roomSound(r,city),S,'measured twice')
}
assert.equal(roomAt(city,[city.rooms[0].X+5*city.rooms[0].nx,1.6,city.rooms[0].Z+5*city.rooms[0].nz]),null,'a room in the street')
let at=middle(city.rooms[0]),t=process.hrtime.bigint(),found=0
for(let i=0;i<20000;i++)found+=roomAt(city,[at[0]+i*1e-6,at[1]+(i%2?90:0),at[2]])?1:0
const cost=Number(process.hrtime.bigint()-t)/2e7
assert(found===10000&&cost<20,`roomAt takes ${cost} µs`)

// The hall and the platforms of a station have no front to the street. One is in them from end to
// end, tiles ring for seconds, and the street stays out.
const below=city.rooms.filter(r=>!r.door);assert.equal(below.length,2,'a station has two rooms')
for(const r of below){
 for(const u of [r.a+1,r.b-1])for(const v of [1,r.d-1])assert.equal(roomAt(city,[r.X-r.nz*u-r.nx*v,r.y+1.6,r.Z+r.nx*u-r.nz*v]),r,'the ear is not on the platform')
 const S=roomSound(r,city,20);assert(S.rt[4]>.8&&S.rt[4]<5,'a station rings '+S.rt[4]);assert(S.facade.every(v=>v>35),'the street is on the platform');assert.equal(rooms.ajar(r,middle(r)),0)
 note('station',S.rt.map(v=>v.toFixed(1)).join(' '))
}

// 2. What a room is made of decides how long it rings: a church for seconds, a lobby with a carpet hardly.
const hall=(kind,w,d,top,more={})=>({i:1,seed:77,X:0,Z:0,nx:0,nz:1,yaw:0,w:w/2,a:-w/2,b:w/2,d,top,y:0,kind,door:{u:0,half:.9,tall:2.3},opening:[w/2,2.6],...more})
const kinds=Object.entries(interiors),churchKind=kinds.find(([,r])=>r.hall?.roof==='vault'&&r.hall.arch==='pointed')?.[0]??kinds.find(([,r])=>r.hall?.roof==='vault')[0]
const carpetKind=kinds.find(([k,r])=>/carpet/.test(r.floor)&&/hotel|lobby/.test(k))?.[0]??kinds.find(([,r])=>/carpet/.test(r.floor))[0]
const church=roomSound(hall(churchKind,16,34,14),city),lobby=roomSound(hall(carpetKind,12,14,3.4),city)
// Churches of 5000 to 10000 m³ ring 2 to 5 s at 1 kHz when empty; lobbies are planned for less than 1 s
// (Barron 2009, Auditorium Acoustics, ch. 9; DIN 18041).
assert(church.rt[4]>2&&church.rt[4]<6.5,'church '+church.rt[4]);assert(lobby.rt[4]<1,'lobby '+lobby.rt[4])
// Forty guests: .4 to .5 m² each where speech is (ISO 12354-6, annex C).
const guests=roomSound(hall(carpetKind,12,14,3.4),city),full=roomSound(hall(carpetKind,12,14,3.4),city,40)
near((full.area-guests.area)/40,.45,.051,'what a guest swallows');assert(full.rt[4]<guests.rt[4],'guests swallow nothing')
// Quiet, so that the limiter leaves it alone. The mean of four blows, for one alone scatters.
const play=(T,seed)=>{
 const e=new Engine(rate),V=T.volume,a=T.rt[1]
 e.frame({on:true,gain:1,room:{rt:[...T.rt],size:Math.cbrt(V)/9,level:1},shots:[{at:.05,attack:.001,decay:.004,l:all(.005),r:all(.005),send:1,seed}]})
 return record(e,Math.min(6,.3+a*.9))[0]
}
const busiest=city.rooms[0]
for(const [name,T] of [['church',church],['lobby',lobby],[busiest.kind,roomSound(busiest,city)]]){
 const sounds=[4,5,6,7].map(seed=>play(T,seed))
 for(const b of [1,4])near(sounds.reduce((sum,x)=>sum+ringing(band(x,rate,62.5*2**b),rate,Math.round(.075*rate))/4,0),exact(T.rt,b),T.rt[b]*.1+.02,`${name} rings at ${62.5*2**b}`)
 note(name,Math.round(T.volume),'m³ rings',T.rt[4].toFixed(2),'s')
}

// 3. The front: ISO 12354-3, worked by hand for 10 m² of pane, 50 m² of room, no door.
const none={m2:0,round:0,wood:false},R=[14,17,20,26,32,33,26,31]
letIn({glass:10,door:none,pane:'single',area8:all(50)}).forEach((v,b)=>near(v,R[b]+10*Math.log10(5),.01,'pane'))
const S=roomSound(busiest,city),shut=letIn(S,0),open=letIn(S,1)
// A hole lets in all that meets it: Lin - Lout = 10 log(S/A).
near(open[4],10*Math.log10(S.area8[4]/S.door.m2),1,'open door');assert(shut[4]-open[4]>8,'a door that shuts nothing out')
near(ajar({...busiest,open:true,way:'swing'},middle(busiest).map((v,i)=>i===0?busiest.X-busiest.nz*busiest.door.u:i===2?busiest.Z+busiest.nx*busiest.door.u:v)),1,1e-6,'door ajar')
note('front shut',shut[4].toFixed(0),'open',open[4].toFixed(0),'dB at 1 kHz')

// 4. Rain on a roof, with the rains of the laboratory: BRE Information Paper 2/06, glass 52.0 dB(A) from 1 m² at 40 mm/h
// in drops of 5 mm. Real drops are smaller.
const levelOf=row=>10*Math.log10(row.reduce((n,v,b)=>n+10**((v+[-26.2,-16.1,-8.6,-3.2,0,1.2,1,-1.1][b])/10),0))
near(levelOf(rainOn('glass',40))+13-3,52,1,'glass roof')
assert(levelOf(rainOn('metal',10))>levelOf(rainOn('tiles',10))+15,'tiles as loud as sheet metal')
assert(rainOn('glass',0).every(v=>v<0),'rain without rain')

// 5. One picture after another of a cause alone.
const listen=(cause,s,seconds,room=()=>{})=>{
 const e=new Engine(rate),h=new Hearing();s.time=100
 return record(e,seconds,(i,e)=>{
   if(i%19)return
   s.time=100+i*128/rate;h.hear(s,{now:e.time,over:.0507});h.voices=[];h.shots=[];h.drops=[];h.heard=[];room(h);cause(h,s,{})
   const alone=h.drops
   e.frame({on:true,gain:1,pace:1,over:.0507,voices:h.voices,shots:h.shots,drops:alone,room:{rt:[1,1,1],size:1,level:0}})
 })
}
const tail=x=>x.subarray(rate/2)
const wet=bare({rain:.6,forecast:2}),street0=new Hearing().hear(wet,{over:.05}).level
const under=meter(tail(listen(umbrella,{...wet,umbrella:true},2.5)[0]),rate)
assert(under>street0+1,`umbrella ${under} and street ${street0}`)
assert(meter(tail(listen(umbrella,wet,1)[0]),rate)<0,'an umbrella that nobody holds')
note('umbrella',under.toFixed(1),'street rain',street0.toFixed(1),'dB(A)')
const wall={x:-20,z:3,dx:1,dz:0,l:40,h:9},eave=h=>{h.here.rays=[[3,wall]]}
const drops=listen(drip,bare({rain:.6,forecast:2}),1.5,eave)[0]
assert(meter(tail(drops),rate)>15,'no drop from the eaves');assert(meter(tail(listen(drip,bare(),1,eave)[0]),rate)<0,'drops on a dry day')

// 6. Air: ISO 2533 has 54020 Pa at 5000 m. And none.
near(airOf({},5000).pressure,54020,60,'pressure');assert(airOf({},5000).gain<.8&&airOf({}).gain===1)
for(const s of [{air:0},{vacuum:true},{field:'orbit'}]){const a=airOf(s);assert(a.vacuum&&a.gain===0&&a.level===-Infinity,'sound in a vacuum')}
const breath=listen(suit,bare({air:0}),5)[0],L=meter(tail(breath),rate);assert(L>35&&L<50,'breath '+L)
assert(listen(suit,bare(),.5)[0].every(v=>Math.abs(v)<1e-9),'a suit on a street')
note('breath',L.toFixed(1),'dB(A)');note('roomAt',cost.toFixed(2),'µs')
console.log('rooms: '+said.join(', '))
nodeAssert.deepEqual(wrong,[])
