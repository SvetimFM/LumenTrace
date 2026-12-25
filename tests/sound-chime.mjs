// Five o'clock in a Japanese town: the song of 1923 out of loudspeakers near and far. Played by the
// page's engine, and the notes are read off its spectrum again.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing,causes,words} from '../dist/hearing.js'
import {evening,masts,LOUD} from '../dist/sound-chime.js'
import {fft,meter,record,clicks} from './listen-fixture.mjs'
const rate=24000
causes.length=0;causes.push(evening)
const tokyo={lat:35.6595,lon:139.7005,buildings:[],roads:[],green:[],things:{}},paris={...tokyo,lat:48.87,lon:2.29}
const base={type:6,key:'t',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:17,date:'2026-06-16',rate:1}
// The song alone, without the wind and the town.
function listen(map,seconds,more={},start=0){
 const e=new Engine(rate),h=new Hearing(),s={...base,...more},shots=[],lines=[]
 const sound=record(e,seconds,(i,e)=>{
   if(i%9)return
   s.time=start+i*128/rate
   const {frame,heard}=h.hear(s,{city:{population:[]},map,now:e.time,over:.049})
   shots.push(...frame.shots);lines.push(...heard.filter(q=>q[0]==='evening'))
   e.frame({...frame,voices:[],drops:[],on:true,gain:1,room:{rt:[.3,.3,.3],size:1,level:0}})
 })
 return {sound,shots,lines}
}
// 1. The right number of masts: 84 on the 15.11 square kilometres of Shibuya.
{
 const all=new Set();for(let x=-6000;x<6000;x+=200)for(let z=-6000;z<6000;z+=200)for(const m of masts(tokyo,x,z))if(Math.abs(m[0])<5000&&Math.abs(m[2])<5000)all.add(m[3])
 assert(Math.abs(all.size/100/(84/15.11)-1)<.08,all.size+' masts on 100 km²')
}
// 2. The notes. Somebody stands 20 m beside a mast and hears the song of the school books (so so la so …).
const [mast,...others]=masts(tokyo,0,0),here=[mast[0]+20,1.6,mast[2]]
const book='sosolasososomidodoremire mimisoladodolasosolasodo'.match(/do|re|mi|so|la/g),steps={do:0,re:2,mi:4,so:7,la:9}
const {sound,shots,lines}=listen(tokyo,24,{target:here})
{
 const x=sound[0],first=x.findIndex(v=>Math.abs(v)>.02)/rate,longs=[2,1,1,1,1,1,1,1,1,1,1,4,2,1,1,1,1,1,1,1,1,1,1,3],got=[]
 assert(Math.abs(first-2-Math.hypot(20,13.4)/343)<.08,'it begins at '+first)
 let t=first
 for(const long of longs){
   // The strongest line in the first quarter of a second of each note.
   const n=8192,re=new Float64Array(n),im=new Float64Array(n),m=Math.round(.3*rate),from=Math.round((t+.03)*rate)
   for(let i=0;i<m;i++)re[i]=x[from+i]*(.5-.5*Math.cos(2*Math.PI*i/m))
   fft(re,im);let best=0,at=0;for(let k=Math.ceil(450*n/rate);k<1200*n/rate;k++){const p=re[k]**2+im[k]**2;if(p>best){best=p;at=k}}
   got.push(Math.round(12*Math.log2(at*rate/n/523.25)));t+=long*.68
 }
 const want=book.map((w,i)=>steps[w]+(w==='do'&&i>12?12:0))
 assert.deepEqual(got,want,'the notes')
}
// 3. How loud: 108 dB(A) at 1 m less the way, and never more than 85 dB(A) at an ear below a mast.
const level=meter(sound[0].subarray(rate*2.1,rate*3),rate)
const foot=listen(tokyo,3.2,{target:[mast[0]+1,1.6,mast[2]]}).sound.map(x=>meter(x.subarray(rate*2.1,rate*2.6),rate))
assert(Math.max(...foot)<86,'under the mast '+foot);assert(level>70&&level<LOUD-20*Math.log10(24)+4,'at 24 m '+level)
assert(clicks(sound[0],rate)<30,'clicks '+clicks(sound[0],rate).toFixed(1))
// 4. The next mast says the same later, by its longer way through the air.
{
 const starts=shots.filter(q=>Math.abs(q.tones[0][0]-784)<1).map(q=>q.at).sort((a,b)=>a-b).slice(0,3),d=m=>Math.hypot(m[0]-here[0],m[1]-1.6,m[2]-here[2])
 assert(Math.abs(starts[1]-starts[0]-(d(others[0])-d(mast))/343)<.03,'the echo of the next mast: '+(starts[1]-starts[0]))
}
// 5. Only there and only then, and it has a line.
assert(lines.length>0,'no line')
for(const [what,map,more] of [['Paris',paris,{}],['four o\u2019clock',tokyo,{hour:16}],['1960',tokyo,{date:'1960-06-16'}],['a world that stands still',tokyo,{rate:0}]])assert.equal(listen(map,4,more).shots.length,0,what+' hears it')
// Into the middle of it: from there on, and nothing twice.
{const n=listen(tokyo,5,{hour:17+20/3600}).shots.filter(q=>q.at<4.5).length;assert(n>=4&&n<40,'from the middle: '+n)}
console.log('evening: the notes of 1923, '+level.toFixed(1)+' dB(A) at 24 m, '+Math.max(...foot).toFixed(1)+' below the mast, the next one '+((Math.hypot(others[0][0]-here[0],others[0][2]-here[2])-20)/343).toFixed(2)+' s later')
