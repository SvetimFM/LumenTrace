// The sound of the world against what others have measured: the curve A and the air of the
// standards, a car at 50 km/h, footsteps, rain, the ringing of rooms. Everything is played by
// the code of the page and measured with instruments that share nothing with it.
import assert from 'node:assert/strict'
import * as air from '../dist/acoustics.js'
import {Engine} from '../dist/sound-engine.js'
import {Hearing,phrases,hide} from '../dist/hearing.js'
import {rainLevel} from '../dist/sound-causes.js'
import {obstacles,detour,image} from '../dist/obstacles.js'
import {octaves,meter,ringing,exact,band,clicks,record,tableA} from './listen-fixture.mjs'
// All that is wrong is told at once.
const wrong=[],holds=(ok,what)=>{if(!ok)wrong.push(what)}
const near=(got,want,by,what)=>holds(Math.abs(got-want)<=by,`${what}: ${got.toFixed(2)} instead of ${(+want).toFixed(2)} ± ${by.toFixed(2)}`)
const said=[],note=(what,v)=>{said.push(what+' '+v);if(process.env.SAY)console.log((performance.now()/1000).toFixed(1)+' s',what,v)}
// 1. Formulas against printed tables.
air.bands.forEach((f,b)=>near(air.curveA[b],tableA(f),.15,'curve A at '+f))
// ISO 9613-1, table 1: 10 °C, 70 %, dB a kilometre.
;[.1,.4,1,1.9,3.7,9.7,32.8,117].forEach((v,b)=>near(1000*air.airLosses({celsius:10,humidity:70})[b],v,Math.max(.06,v*.03),'air at '+air.bands[b]))
// A hard ball doubles the pressure in front at high frequencies and does nothing at low ones.
near(air.onBall(8000,0),2,.12,'before the ball');near(air.onBall(63,2),1,.02,'around the ball')
holds(air.onBall(4000,2.6)<.75,'the ball throws no shadow')
const E=air.ears(1,0,0);near(E.late*1e6,656,12,'the way around the head in µs')
// 2. The engine plays the pressure that it is told, in every octave.
const rate=48000,engine=new Engine(rate),still={rt:[1,1,1],size:1,level:0},all=v=>Array(8).fill(v)
const each=[60,55,50,45,50,55,40,35],voice={id:1,seed:3,l:each.map(air.pascals),r:each.map(L=>air.pascals(L-10)),late:.0004}
engine.frame({on:true,gain:1,voices:[voice],room:still})
record(engine,.3)
const [l,r]=record(engine,2.7)
octaves(l,rate).forEach((v,b)=>near(v,each[b],b?1.6:2.5,'left at '+air.bands[b]))
near(meter(l,rate)-meter(r,rate),10,.5,'between the ears')
// The far ear hears it later by what was asked.
let best=0,at=0
for(let d=0;d<40;d++){let c=0;for(let i=40;i<20000;i++)c+=l[i-d]*r[i];if(c>best){best=c;at=d}}
near(at,.0004*rate,1.1,'samples between the ears')
// 3. Rooms ring as long as Sabine says, plus and minus a tenth.
const rooms={
 'living room':[60,[[24,'carpet'],[24,'plaster'],[40,'plaster'],[10,'curtain'],[6,'glass']]],
 'tiled bathroom':[14,[[6,'tile'],[6,'plaster'],[34,'tile'],[1.5,'curtain']]],
 classroom:[200,[[65,'lino'],[65,'plaster'],[70,'plaster'],[25,'glass'],[30,'seats']]],
 'café':[180,[[60,'oak'],[60,'plaster'],[80,'brick'],[20,'glass'],[25,'seats']]],
 church:[9000,[[900,'marble'],[1100,'limestone'],[2300,'limestone'],[300,'glass'],[250,'seats']]]
}
for(const [name,[volume,surfaces]] of Object.entries(rooms)){
 // A quiet blow: a loud one is held back by the limiter, and what that lets go again looks like a
 // longer ring. The mean of four, for one alone scatters.
 const T=air.sabine(volume,surfaces),got=[0,0]
 for(const seed of [4,5,6,7]){
 const e=new Engine(rate)
 e.frame({on:true,gain:1,room:{rt:T,size:Math.cbrt(volume)/9,level:1},shots:[{at:.05,attack:.001,decay:.004,l:all(.005),r:all(.005),send:1,seed}]})
 const [x]=record(e,Math.min(8,.3+T[1]*.9)),from=Math.round(.075*rate)
 ;[1,4].forEach((b,i)=>{got[i]+=ringing(band(x,rate,air.bands[b]),rate,from)/4})
 }
 ;[1,4].forEach((b,i)=>near(got[i],exact(T,b),T[b]*.1+.02,name+' at '+air.bands[b]))
 note(name,got[1].toFixed(2)+' of '+T[4].toFixed(2)+' s')
}
// A jump to another moment in the middle of a tone: in noise a hard cut would go unnoticed.
{
 const e=new Engine(rate),hum=hz=>[{id:hz,seed:1,l:all(0),r:all(0),tones:[[hz,.05,.05]]}],[x]=record(e,1.2,(i,e)=>{if(i%19===0)e.frame({on:true,gain:1,cut:i===19*12,voices:hum(i<19*12?110:140)})})
 holds(clicks(x,rate)<50,'a jump clicks: '+clicks(x,rate).toFixed(1))
}
// A blow in a quiet church, where the ear is wide open: its echo falls from the first moment on. (The
// limiter once held the blow back, and the echo swelled for .3 s while it let go.)
{
 const e=new Engine(rate),room={rt:[5.3,5,5.3,4.6,4.2,3.7,2.5,1.2],size:1.97,level:.3}
 e.frame({on:true,gain:8,room});record(e,.5)
 e.frame({on:true,gain:8,shots:[{at:e.time,attack:.001,decay:.02,l:all(.1),r:all(.1),send:1,seed:3}]})
 const [x]=record(e,1.2),part=i=>{let n=0;for(let k=0;k<.2*rate;k++)n+=x[Math.round((.1+i*.2)*rate)+k]**2;return 10*Math.log10(n)},falls=[0,1,2,3,4].map(part)
 for(let i=1;i<5;i++)if(falls[i]>falls[i-1]+.5)wrong.push('the echo swells: '+falls.map(v=>v.toFixed(1)))
}
// A room that is asked to ring as loud as the sound itself does so, from before one and from the side. (Both
// ears were once added up before the echo: 2.5 dB were missing, and from the side as many as 8.)
for(const [name,late] of [['before one',0],['from the side',.0006]])for(const b of [1,4,6]){
 const power=send=>{const e=new Engine(48000),l=new Float32Array(128),r=new Float32Array(128),p=Array(8).fill(0);p[b]=.01;let sum=0
   for(let i=0;i<375*7;i++){if(i%28===0)e.frame({on:true,gain:1,over:.075,voices:[{id:1,seed:3,l:p,r:p,late,send}],shots:[],room:{rt:[1,1,1],size:1,level:1}});e.process(l,r);if(i>375*2)for(let k=0;k<128;k++)sum+=l[k]**2+r[k]**2}
   return sum}
 const dry=power(0);near(10*Math.log10((power(1)-dry)/dry),0,1.2,'ring '+name+' in octave '+b)
}
// 4. Levels of a street, in pascal at the ears of somebody who stands there.
const base={type:6,key:'test',seed:7,target:[0,1.5,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:3,date:'2026-06-16',rate:1}
// So far below the end of the scale that nothing is held back.
const QUIET=.02,up=-20*Math.log10(QUIET)
const map={lat:48.8,lon:2.3,buildings:[],roads:[[7,[0,0,1,1]]],green:[],things:{}}
function stand(s,population,seconds,more={}){
 const e=new Engine(rate),h=new Hearing()
 return record(e,seconds,(i,e)=>{
   if(i%19)return
   s.time=i*128/rate
   const {frame}=h.hear(s,{city:{population:population(s.time)},map,now:e.time,over:.0507})
   e.frame({...frame,on:true,gain:QUIET,...more})
 })
}
const carAt=(speed,name='saloon')=>t=>[{car:true,row:{name},id:1,seed:5,x:7.5,z:speed*(t-1),vx:0,vz:speed,speed,y:0}]
const pass=(kmh,name)=>{
 // One second around the moment when it is nearest, the mean of both ears.
 const [a,b]=stand({...base},carAt(kmh/3.6,name),1.35).map(x=>meter(x.subarray(Math.round(.93*rate),Math.round(1.07*rate)+4096),rate)+up)
 return 10*Math.log10((10**(a/10)+10**(b/10))/2)
}
// The mean of the loudest moments of thousands of vehicles in German streets, 7.5 m from the
// middle of the lane (Steven 2005, UBA research report 200 54 135, figures 5, 14 and 15).
// Buses were louder there than the lorries of two axles in the directive of 2021, from which ours
// come: 82 and 78 dB(A). Ours lies between both, within 3 of either.
for(const [name,kmh,want,by=3] of [['saloon',50,13.257*Math.log(50)+20.6],['saloon',30,13.257*Math.log(30)+20.6],['city-bus',50,.1879*50+72.7],['motorcycle',50,.1525*50+67.3]]){
 const got=pass(kmh,name);note(name+' '+kmh,got.toFixed(1)+' of '+want.toFixed(1));near(got,want,by,name+' at '+kmh+' km/h, 7.5 m')
}
// Steps as the walkers of Aletta et al. 2016 heard their own: 40.1 dB(A) on stone, 28.5 in grass (LAeq).
const steps=(green,sole)=>{
 const s={...base},m={...map,green:green?[['grass',[-90,-90,90,-90,90,90,-90,90]]]:[]},e=new Engine(rate),h=new Hearing()
 const [a,b]=record(e,6,(i,e)=>{
   if(i%19)return
   s.time=i*128/rate;s.target=[0,1.6,1.35*s.time]
   const q=h.hear(s,{city:{population:[]},map:m,now:e.time,over:.0507})
   // The feet alone.
   e.frame({...q.frame,voices:[],drops:[],on:true,gain:1})
 }).map(x=>meter(x.subarray(rate),rate))
 return 10*Math.log10((10**(a/10)+10**(b/10))/2)
}
for(const [name,green,want] of [['stone',false,40.1],['grass',true,28.5]]){const got=steps(green);note('own steps on '+name,got.toFixed(1)+' of '+want);near(got,want,3,'own steps on '+name)}
// Heavy rain on a hard floor: 53 to 59 dB(A) at 40 mm/h (Kobe University); a quiet quarter at night 28 (LA90, Camden).
const still_=(more,m=map)=>{const s={...base,...more};const x=stand(s,()=>[],3).map(x=>meter(x.subarray(rate),rate)+up);return (x[0]+x[1])/2}
const rain=still_({rain:1,forecast:2}),night=still_({})
note('rain',rain.toFixed(1));note('night',night.toFixed(1))
holds(rain>50&&rain<63,'heavy rain has '+rain);holds(night<32&&night>8,'an empty night has '+night)
// 5. No clicks when the time jumps, and nothing beyond the end of the scale.
const street=t=>[...carAt(14)(t),...carAt(-9,'city-bus')(t)]
const loud=new Engine(rate),hear=new Hearing(),s={...base,rain:.7,forecast:2}
const [x]=record(loud,1.6,(i,e)=>{
 if(i%19)return
 const cut=i===19*12||i===19*20
 s.time=i*128/rate+(i>=19*20?500:i>=19*12?90:0)
 if(cut)hear.forget()
 e.frame({...hear.hear(s,{city:{population:street(s.time%2)},map,now:e.time,over:.0507}).frame,on:true,cut})
})
const worst=clicks(x,rate);note('worst click',worst.toFixed(1))
holds(worst<4,'a jump in time clicks: '+worst.toFixed(1))
holds(x.every(v=>Math.abs(v)<.98),'clips')
// From a room into a hall and out again: what rings in the one fades, it is not cut off.
const doors=new Engine(rate),tone={id:1,seed:3,l:all(4e-5),r:all(4e-5),tones:[[220,.004,.004]],send:1}
const [walk]=record(doors,1.6,(i,e)=>{if(i%19===0)e.frame({on:true,gain:1,voices:[tone],room:i<200?{rt:[.6,.6,.5],size:.4,level:1}:i<400?{rt:[3,3,2],size:2,level:1}:{rt:[1,1,1],size:.9,level:0}})})
const step=clicks(walk.subarray(9600),rate);note('from room to room',step.toFixed(1));holds(step<4,'a door clicks: '+step)
// The same with nothing but the echo of a low tone, where a cut is heard at once.
{
 const e=new Engine(rate),hum=[{id:1,seed:3,l:all(0),r:all(0),tones:[[110,.02,.02]],send:1}],[x]=record(e,1.2,(i,e)=>{if(i%19===0)e.frame({on:true,gain:1,voices:i<19*8?hum:[],room:i<19*12?{rt:[3,3,2],size:2,level:1}:{rt:[.6,.6,.5],size:.4,level:1}})})
 holds(clicks(x,rate)<20,'a door cuts the echo off: '+clicks(x,rate).toFixed(1))
}
const quiet=new Engine(rate);quiet.frame({on:true,gain:1,voices:[{...voice,l:all(30),r:all(30)}],room:still})
holds(record(quiet,.5)[0].every(v=>Math.abs(v)<1),'130 dB clip')
// 6. A world that stands still is silent.
loud.frame({on:false});record(loud,.3);holds(record(loud,.1)[0].every(v=>v===0),'silence is not silent')
// 7. A house between the street and the ear takes the high tones first.
const house=obstacles({buildings:[[12,[10,-20,20,-20,20,20,10,20],0,,,{}]]})
assert.equal(detour(house,[0,1.5,0],[5,.5,0]),0)
const way=detour(house,[0,1.5,0],[40,.5,0]);holds(way>3&&way<12,'around the house: '+way)
const wall=air.barrier(.3);holds(wall[6]-wall[0]>5&&wall[7]<=20)
assert.deepEqual(image(house.walls.find(w=>w.x===10&&w.dx===0||w.x===10&&Math.abs(w.dx)<1e-9),[4,.5,0],[2,1.5,0])?.map(Math.round),[16,1,0])
// 8. What the street hides is left out. A tone in noise is heard down to about 4 dB below the noise of its
// critical band (Fastl and Zwicker), which at 1 kHz is 10 dB below the octave: 20 dB below may still count
// for something, 25 dB below never does, unless it rings on when the street has gone quiet.
{
 const noise=[{l:Array(8).fill(1),r:Array(8).fill(1),send:0,tones:[[50,.001,.001],[100,.5,.5]]}],tone=(a,more={})=>({attack:.002,hold:0,decay:.05,send:0,tones:[[1000,1000,a,a,.05,0]],...more})
 const left=hide([tone(.1),tone(.03),tone(.03,{tones:[[1000,1000,.03,.03,9,0]]}),tone(.03,{note:2}),tone(.03,{send:4}),{...tone(.03),l:Array(8).fill(.03),r:Array(8).fill(.03)}],noise)
 assert.deepEqual(left.map(q=>q.tones[0][2]),[.1,.03,.03,.03]);assert.deepEqual(left.map(q=>q.tones[0][4]),[.05,9,.05,.05])
 // The engine knows a tone by its place: the second does not become the first.
 assert.deepEqual(noise[0].tones,[[50,0,0],[100,.5,.5]])
}
// 9. A bell in the noise of a street is picked out, by no more than two ears can (15 dB, Hirsh 1948); in a quiet
// place nothing is changed, what is far too weak stays hidden, and a tune keeps its loud and soft notes.
{
 const picked=(...ps)=>{const h=new Hearing();h.over=.05;h.voices=[];h.shots=ps.map(p=>({call:'bell',tones:[[1000,1000,p,p,.05,0]]}));h.pick(Array(8).fill(1));return h.shots.map((q,i)=>20*Math.log10(q.tones[0][2]/ps[i]))}
 const by=(...ps)=>picked(...ps.map(d=>10**(d/20)))
 near(by(-8)[0],8,.01,'a bell at the edge of hearing');near(by(-15)[0],15,.01,'the most that ears can do');near(by(-36)[0],0,.01,'a bell far away');near(by(6)[0],0,.01,'a bell in a quiet place')
 const tune=by(-4,-14);near(tune[0],4,.01,'a loud note');near(tune[1],4,.01,'a soft note')
}
// Where nobody drives it is quieter by far than between the same houses with cars.
{
 const houses=Array.from({length:400},(_,i)=>{const x=i%20*30-300,z=(i/20|0)*30-300;return [15,[x,z,x+24,z,x+24,z+24,x,z+24]]}),hum=roads=>{const h=new Hearing();h.hear({type:6,seed:3,target:[12,1.6,-3],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1},{map:{...map,buildings:houses,roads}});return h.heard.find(q=>q[0]==='town')?.[1]??0}
 const cars=hum([[7,[0,0,1,1]]]),none=hum([]);assert(cars-none>10,'a town without cars hums like one with them: '+cars+' '+none)
}
// 10. In words.
phrases.forget()
assert.equal(phrases.say([['bus',68,.9,0],['rain',60,0,0],['town',40,0,0]],69,10),'A bus on the right · rain')
// What calls is named, although two engines and the rain are louder.
assert.equal(phrases.say([['motorcycle',79,0,1],['bus',73,0,1],['rain',62,0,0],['gulls',51,0,1,true]].map(q=>q[0]==='gulls'?['tram',...q.slice(1)]:q),75,20),'A motorcycle · a bus · a tram')
console.log('sound: '+said.join(', '))
assert.deepEqual(wrong,[])
