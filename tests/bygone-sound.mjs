// The streets of other years are heard as they are drawn: a hoof when it comes down, iron
// tyres and old engines louder than cars of today, and later ones without an engine.
import assert from 'node:assert/strict'
import {bygone,team,bonesOf,PAST} from '../dist/bygone-vehicles.js'
import {levelA,p0} from '../dist/acoustics.js'
import {vehiclePower,engineOf} from '../dist/sound-causes.js'
import {hoofEnergy,wordFor} from '../dist/bygone-sound.js'
import {Hearing,words} from '../dist/hearing.js'
import {electricIn} from '../dist/bygone-fleets.js'
const all=bygone(),of=name=>all.find(r=>r?.name===name),loud=(name,v,more)=>levelA([...vehiclePower(name,v,more)])
// 1. A hoof is announced when the one that is drawn touches the ground, and where it does.
let beats=0
for(const row of all.filter(r=>r?.hooves)){
 const v=row.top*.8,step=.002,out=bonesOf(row),told=[]
 row.hooves(row,0,4,(n,off,u,w)=>told.push([n,off,u,w]))
 assert.equal(told.length,4*row.horses.length,row.name)
 assert.equal(new Set(told.map(([n])=>n%8)).size,told.length)
 for(const [n,off,,w] of told){
   const k=n%8>>2,i=n%4,e=5*(1+k*14+1+3*i+2),T=row.horses[k][2],high=way=>{
     team(row,way,v,0,out)
     const a=out[e+2]
     return [out[e]-(PAST[0]*Math.cos(a)-PAST[1]*Math.sin(a))*T,out[e+1]]
   }
   // Up in the air before, on the ground after.
   assert(high(off-.12)[0]>high(off+.02)[0]+.004,`${row.name}: hoof ${n} is down before it is heard`)
   assert(Math.abs(high(off+step)[1]-w)<.16,`${row.name}: ${high(off+step)[1]} and ${w}`)
   beats++
 }
}
// 2. In a street: as many knocks as the horse makes, once each, and from where it is.
{
 const row=of('hansom'),h=new Hearing(),s={type:6,key:'test',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:14,date:'1900-06-17',rate:1}
 let n=0,said=new Set()
 for(let i=0;i<100;i++){
   s.time=i*.05
   const a={car:true,row,seed:5.3,speed:3,x:-6+3*s.time,z:4,y:0,vx:3,vz:0,way:3*s.time},r=h.hear(s,{city:{population:[a]},now:s.time,over:.05})
   n+=r.frame.shots.length;for(const [w] of r.heard)said.add(w)
 }
 const stride=1.36*row.horses[0][2],due=4*15/stride
 assert(Math.abs(n-due)<=4,`${n} knocks where ${due.toFixed(1)} hooves came down`);assert(said.has('hooves')&&!said.has('car'),[...said].join())
}
// 3. How loud: a hoof as said, old engines above those of today, a cab on iron as well.
assert(Math.abs(levelA([...hoofEnergy(true)].map(v=>10*Math.log10(v/(p0*p0))))-71)<1)
assert(loud('hansom',3)>loud('sedan',3)+3);assert(loud('horse-bus',3)>loud('hansom',3))
let last=99
for(const [name,least] of [['motor-1905',4],['sedan-1955',2],['saloon-1983',1]]){const more=loud(name,8)-loud('sedan',8);assert(more>least&&more<last,`${name}: ${more}`);last=more}
// 4. Without an engine: quiet in a street, nothing where it stands, no tones.
assert(loud('sedan',4,{electric:true})<loud('sedan',4)-4);assert(loud('sedan',0,{electric:true})<0)
assert.equal(electricIn(2026),0);assert(electricIn(2060)>.9)
// 5. Every vehicle of the past has a sound and a word of its own.
for(const r of all.filter(r=>r?.id>100)){
 assert(Number.isFinite(loud(r.name,2)),r.name)
 assert.equal(!!engineOf(r.name,4),r.voice==='engine',r.name+' has '+(r.voice==='engine'?'no engine':'an engine'))
 const w=wordFor(r.name,2);assert(w===undefined||words[w],r.name+': '+w)
}
// 6. Music of its time: the same bar has a piano, a band, and only later a machine.
{
 const {placesOf}=await import('../dist/sound-music.js'),shops=Array.from({length:60},(_,i)=>['bar',i*9,0,'',{}]),moods=year=>new Set(placesOf({lat:40.7,lon:-74,shops,year}).map(q=>q.mood))
 assert.deepEqual([...moods(1900)],['solo']);assert.deepEqual([...moods(1955)],['jazz']);assert(moods(undefined).has('dance'))
}
console.log('bygone sound: '+beats+' hooves heard where they come down')
