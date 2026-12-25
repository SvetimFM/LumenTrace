// People who talk, against what is known of speech: its spectrum over a long time, its level, how fast
// syllables follow one another. All of it is played and measured, nothing is taken from the module.
import nodeAssert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing} from '../dist/hearing.js'
import {interiors} from '../dist/interiors.js'
import {voices,talk,turnOf,effort,lineOf,syllables} from '../dist/sound-voices.js'
import {spectrum,octaves,meter,clicks,fft,record} from './listen-fixture.mjs'
// All that is wrong is said together at the end.
const wrong=[],assert=(ok,what='')=>{if(!ok)wrong.push(what)}
assert.equal=(a,b,what='')=>assert(Object.is(a,b),`${what}: ${String(a).slice(0,60)} instead of ${String(b).slice(0,60)}`)
const near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${(+got).toFixed(2)} instead of ${want} ± ${by}`)
const rate=48000,said=[],note=(...v)=>said.push(v.join(' '))
const day=()=>({type:6,seed:7,target:[0,1.5,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1})
const costs=[];let most=0
function listen(seconds,each,from=0,city){
 const s=day(),e=new Engine(rate),h=new Hearing(),log=[]
 const out=record(e,seconds,(i,e)=>{
   if(i%19)return
   s.time=from+i*128/rate;h.hear(s,{now:e.time,over:.0507,city});h.voices=[];h.shots=[];h.heard=[];h.used=40
   const t=process.hrtime.bigint();each(h,s);costs.push(Number(process.hrtime.bigint()-t)/1e6);log.push(...h.shots)
   e.frame({on:true,gain:1,pace:1,over:.0507,voices:h.voices,shots:h.shots,room:{rt:[1,1,1],size:1,level:0}});most=Math.max(most,e.shots?.length??0)
 })
 return {out,log,h}
}
const text='so many people were standing around that day, and nobody could say where the water came from. it was a long way home!'
const front=h=>[h.at[0]+h.f[0],h.at[1],h.at[2]+h.f[2]]

// 1. Four people, one after another, a metre away: the mean of all of them.
const x=[]
for(const [seed,woman] of [[1,false],[2,true],[3,false],[4,true]])
 for(const v of listen(6.4,(h,s)=>{talk(h,{at:front(h),text,seed,woman,when:.1});voices(h,s,{})}).out[0].subarray(4800))x.push(v)
const speech=Float32Array.from(x),{p,hz}=spectrum(speech,rate)
// Byrne et al. 1994, table II, 250 Hz to 4 kHz in thirds, 70 dB in all; compared in shape by the octave,
// since the partials of one voice are further apart than a third.
const table=[60.2,60.3,59,62.1,62.1,60.5,56.8,53.7,53,52,48.7,48.1,46.8,45.6,44.5],add=v=>10*Math.log10(v.reduce((n,q)=>n+10**(q/10),0))
const want=[0,1,2,3,4].map(i=>add(table.slice(3*i,3*i+3))),got=octaves(speech,rate).slice(2,7),mean=v=>v.reduce((a,b)=>a+b)/v.length
const off=got.map((v,i)=>v-want[i]),shift=mean(off)
off.forEach((v,i)=>near(v-shift,0,4,'spectrum of speech at '+250*2**i))
note('spectrum off by',off.map(v=>(v-shift).toFixed(1)).join(' '),'dB')
// ISO 3382-3: normal effort, 57.4 dB(A) at 1 m.
const level=meter(speech,rate);near(level,57.4,1.5,'level at 1 m');note('level',level.toFixed(1),'dB(A), octaves',octaves(speech,rate).map(v=>v.toFixed(1)).join(' '))

// 2. The envelope swings fastest at the pace of syllables: 3 to 6 Hz (Ding et al. 2017).
const step=480,env=[]
for(let i=0;i+step<=speech.length;i+=step){let e=0;for(let k=0;k<step;k++)e+=speech[i+k]**2;env.push(Math.cbrt(Math.sqrt(e/step)))}
const N=512,power=new Float64Array(N/2)
for(let at=0;at+N<=env.length;at+=N/4){
 const part=env.slice(at,at+N),m=mean(part),re=Float64Array.from(part,(v,i)=>(v-m)*(.5-.5*Math.cos(2*Math.PI*i/N))),im=new Float64Array(N)
 fft(re,im);for(let k=1;k<N/2;k++)power[k]+=re[k]**2+im[k]**2
}
// By third of an octave, as modulation spectra are drawn.
let pace=0,best=0
for(let f=1;f<16;f*=2**(1/6)){let e=0;for(let k=1;k<N/2;k++){const g=k*100/N;if(g>=f/1.122&&g<f*1.122)e+=power[k]}if(e>best){best=e;pace=f}}
assert(pace>=3&&pace<=6,'syllables at '+pace+' Hz');note('syllables',pace.toFixed(1),'Hz')
const jumps=clicks(speech,rate);note('clicks',jumps.toFixed(1))

// 3. A line follows its text and is the same every time.
assert.equal(syllables('banana'),3);assert.equal(syllables('makes'),1);assert.equal(syllables('こんにちは'),5)
const line=(t,seed=5)=>lineOf(t,seed)
assert(line(text).seconds>line('good day').seconds*3,'long and short take the same time')
const last=t=>line(t).list.at(-1),ask=last('are you coming with us?'),tell=last('are you coming with us.')
assert(ask.end>1.1&&tell.end<1,'a question that does not rise')
const again=()=>JSON.stringify(listen(1.5,(h,s)=>{talk(h,{at:front(h),text,seed:9,when:.1});voices(h,s,{})}).log)
assert.equal(again(),again(),'another line the second time')

// 4. A scene: two at a table, turn after turn; then forty more around them.
const person=(i,x,z,group)=>({seed:(i*.6180339)%1,car:false,x,z,angle:0,speed:0,person:true,act:'talk',spot:{act:'talk',kind:'talk',group,floor:0,room:false,y:0}})
const two=[person(1,.5,-1.5,'a'),person(2,-.5,-1.5,'a')],crowd=Array.from({length:40},(_,i)=>person(i+3,-14+(i%8)*4+(i%2)*.6,-9-3*(i>>3),'g'+(i>>1)))
const run=(population,seconds)=>listen(seconds,(h,s)=>voices(h,s,{city:{population,rooms:[]}}),40)
const pair=run(two,8),both=run([...two,...crowd],3),nobody=run([two[0]],1)
const A=meter(pair.out[0],rate);assert(A>42&&A<60,'two people '+A)
assert(meter(nobody.out[0],rate)<0,'somebody talks to nobody')
assert(both.h.voices.some(v=>v.id==='babble')&&!pair.h.voices.length,'no babble of a crowd')
const turns=Array.from({length:60},(_,n)=>turnOf(7,n,2));assert(new Set(turns.map(t=>t.who)).size===2&&turns.some(t=>!t.list.length)&&turns.every(t=>t.start<=turns.at(-1).start))
for(let i=1;i<60;i++){const q=turns[i-1],l=q.list.at(-1);if(l)assert(q.start+l.at+l.long<turns[i].start+.6,'they talk at once')}
// 5. A room full of guests: its babble and its cups inside, and through the front hardly any of it.
const kind=Object.entries(interiors).find(([,r])=>r.use==='dining')[0],{floor}=Math
const cafe=Z=>{
 const room={i:3,seed:5,X:0,Z,nx:0,nz:1,yaw:0,w:4,a:-4,b:4,d:10,top:3.2,y:0,kind,door:{u:0,half:.5,tall:2.2},opening:[4,2.6]}
 const population=Array.from({length:20},(_,i)=>{const a=person(i+60,-3+(i>>1)%4*2,Z-1.5-2.6*floor(i/8)-(i%2)*.8);a.act=a.spot.act='sit';a.spot.room=true;delete a.spot.group;return a})
 return {population,rooms:[room]}
}
const guests=Z=>{const city=cafe(Z);return listen(3,(h,s)=>voices(h,s,{city}),40,city)}
const heard=x=>meter(x.out[0].subarray(rate/2),rate),I=heard(guests(3)),O=heard(guests(-3))
// Full restaurants have 60 to 80 dB(A) (assumed from memory, to be checked); twenty guests are the quiet end.
assert(I>52&&I<76,'twenty guests '+I);assert(O<I-12&&O>10,`through the front ${O} of ${I}`)
note('twenty guests',I.toFixed(1),'inside,',O.toFixed(1),'before the front')
near(effort(65)-effort(45),10,.01,'speaking up');assert(effort(120)<70)
costs.sort((a,b)=>a-b);const cost=mean(costs)
note('two people',A.toFixed(1),'dB(A), a picture',cost.toFixed(3),'ms, shots at most',most)
// Usually .1 to .3 ms; the machine may have other things to do.
assert(cost<1,'costs '+cost+' ms');assert(most<=24,'too many shots: '+most)
console.log('voices: '+said.join(', '))
nodeAssert.deepEqual(wrong,[])
