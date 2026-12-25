// Bells against what others have measured: the partials of a bell, how long they ring, how many
// strokes there are, and that far ones come late. And the two calls of a crossing.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing,causes} from '../dist/hearing.js'
import {bells,strike,towers,strokes,bellOf,primeOf,ringOf,words} from '../dist/sound-bells.js'
import {signalAt} from '../dist/junctions.js'
import {fft,meter,record,band,ringing,clicks} from './listen-fixture.mjs'
const rate=24000,said=[],near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${got.toFixed(3)} instead of ${want} ± ${by}`)
causes.length=0;causes.push(bells)
const box=(x,z,r)=>[x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r]
// One tower at (0, d) in an empty land in Paris, on a clock that is right.
const land=(d,name='Saint-Test',more={})=>({lat:48.87,lon:2.29,buildings:[[40,box(0,d,3),0,,,{use:'bell_tower',name,roofHeight:4}]],roads:[],green:[],things:{},...more})
const base={type:6,key:'t',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:15,date:'2026-06-16',rate:1}
// Only the bells: whatever else a Hearing hears there is taken away.
function listen(map,seconds,{hour=15,from=0,city={population:[]},rest=false,...more}={}){
 const e=new Engine(rate),h=new Hearing(),s={...base,hour,...more},shots=[],lines=[]
 const sound=record(e,seconds,(i,e)=>{
   if(i%9)return
   s.time=from+i*128/rate
   const {frame,heard}=h.hear(s,{city,map,now:e.time,over:.049})
   if(!rest){frame.voices=frame.voices.filter(v=>String(v.id).startsWith('bell'));frame.drops=[]}
   shots.push(...frame.shots);lines.push(...heard.filter(q=>words[q[0]]));e.frame({...frame,on:true,gain:1})
 })
 return {sound,shots,lines,e}
}
// The highest line of a spectrum between two frequencies, by a parabola over three bins.
function lineAt(x,from,a,b,n=32768){
 const re=new Float64Array(n),im=new Float64Array(n)
 for(let i=0;i<n;i++)re[i]=(x[from+i]??0)*(.5-.5*Math.cos(2*Math.PI*i/n))
 fft(re,im)
 const P=k=>Math.log(re[k]**2+im[k]**2+1e-30);let best=Math.ceil(a*n/rate)
 for(let k=best;k<b*n/rate;k++)if(P(k)>P(best))best=k
 const u=P(best-1),v=P(best),w=P(best+1)
 return [(best+(u-w)/(2*(u-2*v+w)))*rate/n,v*10/Math.LN10]
}
// 1. The partials, out of the sound of one stroke. Perrin, Charnley, de Pont 1983: 1, 2, 2.378, 2.997, 4, 6.016.
const map=land(40),tower=towers(map)[0]
assert(tower&&tower.y>30&&tower.y<37);tower.off=0;tower.strikes=true;tower.prays=false
assert.equal(strokes(tower,60).length,4+3,'three o’clock');assert.equal(strokes(tower,63).length,3,'a quarter to four')
assert.equal(strokes(tower,48).length,4+12,'noon')
const list=strokes(tower,60),hour=list.filter(q=>q[1]===0),last=hour.at(-1)[0]-54000,{sound:[l]}=listen(map,3,{from:hour[0][0]-54000-1})
const at=Math.round(1.3*rate),prime=lineAt(l,at,.93*tower.bells[0].prime,1.07*tower.bells[0].prime)[0],hum=lineAt(l,at,.45*prime,.55*prime)[0]
const found=[[2,1.7,2.2,.09],[2.378,2.2,2.75,.06],[4,3.5,4.6,.15],[6.016,5.4,6.6,.2]].map(([r,from,to,by],i)=>{
 const f=lineAt(l,at-(i>1?Math.round(.15*rate):0),from*hum,to*hum,i>1?16384:32768)[0]/hum;near(f,r,by,'partial '+r+' of the hum');return f.toFixed(3)
})
near(prime/primeOf(tower.bells[0].kg),1,.03,'the prime of its weight')
said.push('partials 1 '+found.join(' ')+' of the hum',prime.toFixed(0)+' Hz, '+tower.bells[0].kg.toFixed(0)+' kg')
// 2. How long they ring (book of the bells of Bonn: 700 kg, hum 60 s, prime 28, tierce 14).
near(ringOf(primeOf(700)),60,12,'the hum of 700 kg');near(ringOf(primeOf(2750)),100,5,'the hum of 2750 kg')
const b=bellOf(700,3),T=b.parts.map(p=>p.tau*6.91);near(T[1],28,5,'its prime');near(T[2],14,4,'its tierce');assert(T[4]<5&&T[4]>1.5,'its nominal')
// In the sound: how fast the prime falls after the last stroke.
{
 const map=land(40),q=towers(map)[0];Object.assign(q,{off:0,strikes:true,prays:false})
 const {sound:[x]}=listen(map,9,{from:last+1}),p=q.bells[0].parts[1],level=t=>lineAt(x,Math.round(t*rate),p.hz*.97,p.hz*1.03,32768)[1]
 let fall=0;for(const t of [0,.4,.8,1.2])fall+=(level(t+.5)-level(t+5.5))/4/5
 near(60/fall,p.tau*6.91,p.tau*6.91*.45,'seconds until the prime has died away');said.push('prime rings '+(60/fall).toFixed(0)+' s')
}
// 3. The strokes that one hears, counted in the sound, and the way through the air.
const onsets=x=>{const n=rate/100,e=[],y=band(x,rate,2000);for(let i=0;i+n<y.length;i+=n){let s=0;for(let k=0;k<n;k++)s+=y[i+k]**2;e.push(s)}
 // What is 40 dB below a stroke is none.
 const top=Math.max(...e),out=[];for(let i=6;i<e.length;i++)if(e[i]>1e-4*top&&e[i]>6*Math.max(1e-13,...e.slice(i-6,i-2))&&(!out.length||i-out.at(-1)>40))out.push(i);return out.map(i=>i*n/rate)}
const quarter=listen(map,9,{hour:15.75,from:-1}),q3=onsets(quarter.sound[0]);assert.equal(q3.length,3,'strokes at 15:45: '+q3)
const full=listen(map,21,{from:-1}),q7=onsets(full.sound[0]);assert.equal(q7.length,7,'strokes at 15:00: '+q7)
assert(full.lines.length&&full.shots.length<=7,'no more than the strokes')
const far=land(500);Object.assign(towers(far)[0],{off:0,strikes:true,prays:false,seed:tower.seed})
const late=onsets(listen(far,5,{hour:15.75,from:-1}).sound[0])[0]-q3[0];near(late,(Math.hypot(500,33)-Math.hypot(40,33))/343,.03,'later by the way')
said.push('500 m: '+late.toFixed(2)+' s later')
// 80 dB(A) at the gate of a church, about 40 m from its bells.
const peak=(x,t)=>meter(x.subarray(Math.round(t*rate),Math.round((t+.125)*rate)+4096),rate),loud=peak(full.sound[0],1.1+list[4][0]-54000);near(loud,79,5,'a stroke at 50 m');said.push('at 50 m '+loud.toFixed(0)+' dB(A)')
assert(clicks(full.sound[0].subarray(rate*2.2,rate*2.8),rate)<4)
// 4. Everybody at their own time, the same again for the same moment.
const two=land(0);two.buildings=[0,1,2,3,4].map(i=>[30+i,box(i*90,120,3),0,,,{use:'campanile',name:'Q'+i}]);const all=towers(two)
assert.equal(all.length,5);assert(new Set(all.map(q=>q.off.toFixed(1))).size===5&&all.every(q=>Math.abs(q.off)<=20))
const once=listen(map,1.2,{hour:15.75,from:1.4}),again=listen(map,1.2,{hour:15.75,from:1.4});assert.deepEqual(once.sound[0],again.sound[0])
// 5. The evening: a bell that swings for a minute.
const ave=strokes({...tower,prays:true,evening:18},72);assert(ave.length>60&&ave.length<110);near(ave.at(-1)[0]-ave.at(-40)[0],38,9,'forty swings')
// 6. Big Ben strikes the hour on the hour, after sixteen notes. Nobody imitates a call to prayer, and Japan has its temples.
const ben=towers({lat:51.5,lon:-.12,buildings:[[96,box(0,0,6),0,,,{use:'tower',name:'Elizabeth Tower'}],[90,box(300,0,6),0,,,{use:'tower',name:'Victoria Tower'}]]})
assert.equal(ben.length,1);const five=strokes(ben[0],68);assert.equal(five.length,16+5);near(five[16][0],17*3600,1,'the first stroke of five');assert.equal(strokes(ben[0],69).length,4)
const mosque=[[30,box(0,0,3),0,,,{use:'mosque',name:'M'}],[30,box(90,0,3),0,,,{use:'church',name:'C'}],[12,box(0,90,6),0,,,{use:'temple',name:'T'}]]
assert.deepEqual(towers({lat:41,lon:29,buildings:mosque}).map(q=>q.name),['C'])
const gong=towers({lat:35.6,lon:139.7,buildings:[...mosque]});assert.deepEqual(gong.map(q=>q.name),['T']);assert.equal(strokes(gong[0],72).length,9);assert.equal(strokes(gong[0],60).length,0)
const [f1,f2]=gong[0].bells[0].parts;assert(f1.hz>41&&f1.hz<129&&f2.hz/f1.hz>=2.32&&f2.hz/f1.hz<=2.8)
// 7. The crossing: a cuckoo of 1100 Hz every 1.5 s while people walk, and nothing after that.
const tokyo={lat:35.66,lon:139.7,buildings:[],roads:[],green:[],things:{}},city={population:[],crosses:[{x:0,z:8,a:0,w:8,group:3}]},calls=listen(tokyo,16,{hour:12,city})
const c=onsetsAt(calls.sound[0],1100);near(c.length,9,1,'calls');for(let i=1;i<c.length;i++)near(c[i]-c[i-1],1.5,.25,'between two calls')
near(lineAt(calls.sound[0],Math.round(.2*rate),950,1250,8192)[0],1100,8,'the cuckoo');assert.equal(signalAt(3,c.at(-1)-.05),'walk')
assert(meter(calls.sound[0].subarray(14.6*rate|0),rate)<5,'it calls while they stand');assert(calls.lines.some(q=>q[0]==='cuckoo'))
const chirp=listen(tokyo,2,{hour:12,city:{population:[],crosses:[{x:0,z:8,a:Math.PI/2,w:8,group:3}]}});assert(chirp.shots.every(q=>q.tones[0][0]===2800))
const paris=listen(land(400),3,{hour:12.1,city});assert.equal(paris.shots.length,0,'France is silent')
const york=listen({...tokyo,lat:40.7575,lon:-73.985},2,{hour:12,city:{population:[],crosses:Array.from({length:12},(_,i)=>({x:i-6,z:8,a:0,w:8,group:3}))}});assert(york.shots.length>30&&york.shots[0].tones[0][0]===880)
function onsetsAt(x,f){const n=rate/100,e=[],y=band(x,rate,f);for(let i=0;i+n<y.length;i+=n){let s=0;for(let k=0;k<n;k++)s+=y[i+k]**2;e.push(s)}
 const top=Math.max(...e),out=[];for(let i=1;i<e.length;i++)if(e[i]>.12*top&&e[i-1]<=.12*top&&(!out.length||i-out.at(-1)>70))out.push(i);return out.map(i=>i*n/rate)}
said.push('cuckoo every '+((c.at(-1)-c[0])/(c.length-1)).toFixed(2)+' s')
// 8. One bell that somebody has put there: it comes from its place, as loud as it was asked to be at 1 m.
{
 causes.length=0;let done=false;causes.push(h=>{if(!done&&h.time>.2){done=true;strike(h,{at:[0,1.6,-10],kg:20,seed:3,when:h.now,loud:90})}})
 const {sound:[x],shots}=listen({...land(0),buildings:[]},1);assert.equal(shots.length,1);near(peak(x,.24),90-20,5,'a bell of 90 at 10 m')
}
console.log('bells: '+said.join(', '))
