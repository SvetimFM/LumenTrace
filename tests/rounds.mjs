// People on their rounds where there is hardly room for them. Whoever goes on takes the
// shortest way that has room all along, and never leaves it. Nobody gets stuck before a
// post, at a turn, or behind those they belong to. And in the cities nothing stands where
// a round lets people past a corner.
// FROM=, TO= other invented places, PEOPLE= how full they are.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {lanes,walkers} from './lanes-fixture.mjs'
import {keepTo,placeOn,through,onLap,lagOf} from '../dist/footways.js'
import {clearOf,dryAt} from '../dist/traffic.js'
import {rowsOf} from '../dist/circulation.js'
import {secondOf} from '../dist/company.js'
import {inside} from '../dist/mapdata.js'
import {inPassage} from '../dist/passages.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {rng} from '../dist/world.js'
const {hypot,min,max,cos,sin,floor,round}=Math,E=process.env
const r=rng(5)

// The way of one person alone, step by step as they walk.
const within=(lap,at,x,z)=>!keepTo(lap,at,{x,z})
function shortest(lap,at,from,to){
 // Over a grid that knows nothing but where there is room, to all places two knights'
 // moves away or nearer. A witness that shares no code with the cord.
 const g=.06,n=70,X0=(from[0]+to[0])/2-n*g/2,Z0=(from[1]+to[1])/2-n*g/2,free=new Int8Array(n*n).fill(-1),far=new Float64Array(n*n).fill(Infinity)
 const open=k=>{if(free[k]<0){const i=k%n,j=floor(k/n);free[k]=+within(lap,at,X0+i*g,Z0+j*g)}return free[k]},near=p=>round((p[0]-X0)/g)+n*round((p[1]-Z0)/g)
 const start=near(from),end=near(to),queue=[[0,start]];far[start]=0
 while(queue.length){
   let b=0;for(let i=1;i<queue.length;i++)if(queue[i][0]<queue[b][0])b=i
   const [d,k]=queue[b];queue[b]=queue.at(-1);queue.pop()
   if(k===end)return d
   if(d>far[k])continue
   const i=k%n,j=floor(k/n)
   for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
     if(!u&&!v||u%2===0&&v%2===0&&(u||1)%2===0&&(v||1)%2===0||i+u<0||i+u>=n||j+v<0||j+v>=n)continue
     const m=k+u+n*v,D=d+g*hypot(u,v)
     if(D<far[m]-1e-9&&open(m)){far[m]=D;queue.push([D,m])}
   }
 }
 return Infinity
}
let ways=0,steps=0,compared=0,most=0
for(let seed=1;seed<=12;seed++)for(const lap of lanes(seed).plan.laps)for(let k=0;k<4;k++){
 const q=lap.length*r(),a={x:0,z:0},[x,z,h]=onLap(lap,q),u=1.1*(r()-.5)
 a.x=x+u*cos(h);a.z=z-u*sin(h);keepTo(lap,q,a)
 let at=placeOn(lap,q,a)[0],walked=0
 const to=at+.8+1.4*r(),[X,Z]=onLap(lap,to),start=[a.x,a.z],from=at,line=lagOf(lap,to,at)
 let last=at
 for(let i=0;i<60&&hypot(a.x-X,a.z-Z)>.06;i++){
   const step=min(.12,hypot(a.x-X,a.z-Z)),[p,o]=through(lap,at,a,to,X,Z,step),b={x:p,z:o}
   assert(Number.isFinite(p+o)&&hypot(p-a.x,o-a.z)<step+1e-6,'longer than a step')
   keepTo(lap,at,b)
   assert(hypot(b.x-p,b.z-o)<.055,`${seed}: ${hypot(b.x-p,b.z-o).toFixed(3)} m out of the way at ${p.toFixed(2)}, ${o.toFixed(2)}`)
   walked+=hypot(p-a.x,o-a.z);a.x=b.x;a.z=b.z;at=placeOn(lap,at,a)[0];steps++
   assert(lagOf(lap,at,last)>-.5,'back round a turn');last=at
 }
 ways++
 assert(hypot(a.x-X,a.z-Z)<=.07,`${seed}: stuck at ${a.x.toFixed(2)}, ${a.z.toFixed(2)} on the way from ${start.map(v=>v.toFixed(2))} to ${[X,Z].map(v=>v.toFixed(2))}`)
 assert(walked<line+hypot(start[0]-onLap(lap,from)[0],start[1]-onLap(lap,from)[1])+.15,seed+': longer than along the line')
 // Where the way turns back the two lanes touch, and one could change over between them.
 const turns=[...Array(12)].some((_,i)=>cos(onLap(lap,from-.6+i*(line+1.2)/11)[2]-onLap(lap,from)[2])<.6)
 if(turns||k)continue
 const best=shortest(lap,from+line/2,start,[X,Z])
 compared++;most=max(most,walked-1.03*best)
 assert(walked<1.03*best+.12,`${seed}: ${walked.toFixed(2)} m from ${start.map(v=>v.toFixed(2))} to ${[X,Z].map(v=>v.toFixed(2))}, where ${best.toFixed(2)} m are enough`)
}
console.log(`${ways} ways of one person in ${steps} steps, never beside the round; ${compared} of them compared with the shortest one, at most ${(1000*most).toFixed()} mm longer`)

// All of them together. As full as Crowd allows, each of the last ones locks up without one
// of the rules by which people give way (traffic.js), or if a pram or a suitcase is taken
// where it cannot be turned round or where two do not pass (footways.js).
const LONG=80,scenes=E.FROM?Array.from({length:E.TO-E.FROM+1},(_,i)=>[+E.FROM+i,+(E.PEOPLE??1.2),LONG]):[
 ...[1,2,3,4,5,6,7,8,17,19,39,40,73,84,90,95,113,118,128,129,151,154].map(seed=>[seed,1.2,LONG]),
 ...[3,21,29,42,57,83,156].map(seed=>[seed,1.5,35])]
let all=0,km=0,longest=[0]
for(const [seed,people,long] of scenes){
 const city=lanes(seed),still=new Map()
 let worst=[0]
 let walked=0,free=0,deep=0,apart=0,last
 walkers(city,seed,{people},(list,t)=>{
   last=list
   for(const a of list){
     const p=still.get(a.id)
     if(p)walked+=hypot(a.x-p.X,a.z-p.Z)
     if(a.route.lap&&!a.route.pet)free+=1.2/8
     if(!p||hypot(a.x-p.x,a.z-p.z)>.8)still.set(a.id,{x:a.x,z:a.z,X:a.x,Z:a.z,t})
     else{p.X=a.x;p.Z=a.z;if(t-p.t>worst[0])worst=[t-p.t,`person ${a.id} of ${seed} at ${a.x.toFixed(2)}, ${a.z.toFixed(2)} since ${p.t} s`]}
   }
   if(8*t%4)return
   const bodies=list.flatMap(a=>[{x:a.x,z:a.z,radius:a.radius,of:a},...[secondOf(a)].filter(Boolean).map(b=>({...b,of:a}))]).sort((a,b)=>a.x-b.x)
   for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length&&bodies[j].x-bodies[i].x<1;j++){
     const p=bodies[i],q=bodies[j]
     if(p.of!==q.of)deep=max(deep,p.radius+q.radius-hypot(p.x-q.x,p.z-q.z))
     else assert(hypot(p.x-q.x,p.z-q.z)>.2)
   }
   for(const b of bodies)assert(clearOf(city,b.x,b.z,b.radius-.02),`${seed} at ${t} s: ${b.of.id} stands in a post at ${b.x.toFixed(2)}, ${b.z.toFixed(2)}`)
 })
 const known=new Map(last.map(a=>[a.id,a]))
 for(const a of last)if(a.route.member){const b=known.get(a.id-a.route.member);if(b)apart=max(apart,hypot(a.x-b.x,a.z-b.z))}
 all+=last.length;km+=walked/1000
 assert(worst[0]<long,`${worst[1]} has stood for ${worst[0]} s`)
 if(worst[0]>longest[0])longest=worst
 assert(deep<.002,`${seed}: ${(1000*deep).toFixed()} mm in one another`)
 assert(walked>.85*free,`${seed}: ${(100*walked/free).toFixed()} % of the way that they would have gone alone`)
 assert(apart<14,`${seed}: ${apart.toFixed(1)} m between two who are together`)
}
assert(all>1000&&km>300)
console.log(`${all} people in ${scenes.length} narrow places, ${km.toFixed()} km; the longest stands: ${longest[0].toFixed()} s, ${longest[1]}`)

// In the cities. What a round allows beyond a sharp corner has been looked at when it was
// planned, no round runs back beside itself, and the plan is the same from everywhere.
let aside=0,straight=0
if(!E.FROM)for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const g=attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key,'2026-06-17',14),city=buildCity(s)
 let places=0,bad=0,near=Infinity
 for(const lap of city.plan.laps){
   const {xz,along,length}=lap,n=along.length,to=(i,j)=>Math.atan2(xz[2*j]-xz[2*i],xz[2*j+1]-xz[2*i+1])
   for(let i=0;i<n;i++){
     const p=(i+n-1)%n,q=(i+1)%n
     // Away from its ends one lane is at least a body's width from the other.
     for(let k=2;k<9;k++){const j=(i+k)%n;if(lagOf(lap,along[j],along[i])>1.6)near=min(near,hypot(xz[2*j]-xz[2*i],xz[2*j+1]-xz[2*i+1]))}
     if(cos(to(i,q)-to(p,i))>.5)continue
     for(let u=-1.2;u<=1.2;u+=.15)for(let v=-1.2;v<=1.2;v+=.15){
       const a={x:xz[2*i]+u,z:xz[2*i+1]+v}
       if(keepTo(lap,along[i],a))continue
       places++;bad+=!clearOf(city,a.x,a.z,.27)
     }
   }
 }
 assert(places>2000&&bad<.0012*places,`${key}: something stands at ${bad} of ${places} places beyond a corner`)
 assert(near>.35,`${key}: a round comes ${near.toFixed(2)} m close to itself`)
 // Over a crossing one walks straight, and there is a row for everybody where nothing
 // stands. Usually it is one of three beside the middle.
 let moved=0
 for(const c of city.crosses){
   const rows=rowsOf(city,c),half=c.w*.56+1.8
   for(const [i,way] of [-1,1].entries())for(const [k,b] of rows[i].entries()){
     moved+=Math.abs(b-.24-.39*k)>1e-9
     for(let u=-half;u<=half;u+=.15)assert(clearOf(city,c.x+u*cos(c.a)+way*b*sin(c.a),c.z-u*sin(c.a)+way*b*cos(c.a),.25),`${key}: something stands on a row over the crossing at ${c.x.toFixed()}, ${c.z.toFixed()}`)
   }
 }
 aside+=moved;straight+=6*city.crosses.length
 // Another view, another hour and rain.
 const t={...s,hour:23,rain:.8,target:[s.target[0]+110,s.target[1],s.target[2]+70]},other=buildCity(t,detailView(t))
 assert(other.plan===city.plan,key+': another view plans everything again')
 // The list of those outlines that may lie over a place leaves none out.
 const over=q=>(x,z)=>x>q.x&&x<q.X&&z>q.z&&z<q.Z&&inside(x,z,q.p)
 for(let i=0;i<20000;i++){
   const x=700*(r()-.5),z=700*(r()-.5),plain=!city.houses.some(q=>over(q)(x,z)&&!inPassage(q,x,z))&&!city.water.some(q=>over(q)(x,z))
   assert.equal(dryAt(city,x,z),plain,`${key}: ${x}, ${z}`)
 }
 console.log(`${key}: ${city.plan.laps.length} rounds, ${places} places at their corners, ${bad} of them not free; ${moved} of ${6*city.crosses.length} rows over crossings lead round something`)
}
assert(E.FROM||aside<.12*straight&&aside>3,`${aside} of ${straight} rows are moved`)
