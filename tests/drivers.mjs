// Whoever drives gets on, and touches nobody: beside one another in bends that are too
// narrow for that, on streets where lanes begin and end, behind a bus at its stop, where
// two streets cross, and round the Étoile. FROM= and TO= look at more invented streets.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {overlap} from '../dist/contact.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {road,town,bend,from,driver,mixed,drives} from './roads-fixture.mjs'
const {max,hypot}=Math,E=process.env
let driven=0,scenes=0,worst=0
// How long each of them stands who could go on, and whether two of them touch.
function watch(name,city,cast,seconds,most=Infinity,seen=()=>{}){
 const still=cast.map(()=>0),stood=cast.map(()=>0),who=i=>cast[i].name+' '+i
 drives(city,cast,seconds,(all,time)=>{
   for(const a of all){still[a.id]=a.speed<.05?still[a.id]+1/8:0;stood[a.id]=max(stood[a.id],still[a.id]);driven+=a.speed/8;seen(a,time)}
   for(let i=0;i<all.length;i++)for(let k=0;k<i;k++){
     const a=all[i],b=all[k]
     if(hypot(a.x-b.x,a.z-b.z)<40)assert(!a.bodies.some(p=>b.bodies.some(q=>overlap(p,q))),`${name} at ${time} s: ${who(a.id)} and ${who(b.id)} touch`)
   }
 })
 const longest=max(...stood);scenes++;worst=max(worst,longest)
 assert(longest<=most,`${name}: ${who(stood.indexOf(longest))} stands for ${longest} s`)
 return stood
}

// 1. In a bend a long vehicle needs the lane beside it, here the one of a bicycle. One
// of them lets the other go first, and neither stands for long.
for(const [r,turn,left=false] of [[14,1.57],[20,1.57],[30,1.57],[40,1.2],[60,.8],[14,-1.57],[20,-1.57],[30,-1.57],[40,-1.2],[60,-.8],[20,1.57,true],[20,-1.57,true]]){
 const city=town([road(bend(r,turn))],{left}),lane=from(city,'0 1 0'),strip=from(city,'0 1 c')
 for(const kind of ['city-bus','articulated-bus','refuse-truck'])for(let ahead=-10;ahead<=10;ahead+=2)for(const pace of [3.5,5])
   watch(`a bend of ${r} m and ${turn}, ${kind}, bicycle ${ahead} m ahead at ${pace} m/s`,city,[driver(kind,lane,46,8,.31),driver('bicycle',strip,46+ahead,pace,.57)],40,8)
}

// 2. Bends, lanes and vehicles by chance. The first ones are those where one of the
// rules of driving.js makes the difference between a wait and a standstill.
for(const seed of [365,378,380,393,281,469,240,274,410,363,...Array.from({length:max(0,(E.TO??40)-(E.FROM??1)+1)},(_,i)=>i+ +(E.FROM??1))]){
 const {city,cast}=mixed(seed)
 // In one of them a bus needs its time without any mistake.
 if(cast.length)watch('invented street '+seed,city,cast,90,E.TO?70:seed===363?57:45)
}

// 3. Two streets cross. Whoever has no room behind the crossing waits before it, and
// keeps it free for the others: 36 m on others wait at a red light.
{
 const w=8.5,lanes=2,city=town([road([[0,-160],[0,160]],{w,lanes,junctions:[{at:196,group:1,clear:5.6}]}),road([[-160,0],[160,0]],{w,lanes}),road([[-160,36],[160,36]],{w,lanes,junctions:[{at:160,group:2,clear:5.6}]})])
 const [A,B,C]=['0 1 0','1 1 0','1 -1 0'].map(lane=>from(city,lane)),cast=[['saloon',185.7,.3],['van',178.8,.35],['saloon',171.9,.2],['saloon',135,.4],['saloon',120,.6],['city-bus',100,.7]].map(([name,at,seed])=>driver(name,A,at,8,seed)),own=cast.length
 for(let k=0;k<16;k++)cast.push(driver('saloon',k%2?C:B,140-18*k,8,.1+.05*k))
 const inside=cast.map(()=>0),stood=watch('no room behind a crossing',city,cast,60,40,a=>{if(a.speed<.05&&hypot(a.x,a.z)<5.5)inside[a.id]+=1/8})
 assert(max(...stood.slice(own))<6,`those who cross stand for ${max(...stood.slice(own))} s before a crossing that nobody can use`)
 assert(max(...inside)<1,`somebody stands on the crossing for ${max(...inside)} s`)
}
// Whoever waits long enough gets over the street even if it never empties.
{
 const w=8.5,lanes=2,city=town([road([[0,-160],[0,160]],{w,lanes}),road([[-160,0],[160,0]],{w,lanes})]),[A,B,C]=['0 1 0','1 1 0','1 -1 0'].map(lane=>from(city,lane)),cast=[driver('saloon',A,120,8,.4)]
 for(let k=0;k<11;k++)for(const line of [B,C])cast.push(driver('saloon',line,150-13*k-(line===C?6:0),8,.1+.04*k+(line===C?.02:0)))
 const stood=watch('an endless stream',city,cast,60,16)
 assert(stood[0]>8,'nobody had to wait')
}

// 4. Round the Étoile there are seven lanes. Whoever leaves soon keeps to the outer ones,
// whoever goes further round drives further inside.
{
 attach('paris',JSON.parse(read(new URL('../dist/locations/paris.json',import.meta.url))))
 const city=buildCity(street('paris','paris')),ring=city.routes.findIndex(r=>r.ring),ways=[]
 assert(ring>=0,'no roundabout')
 for(const line of city.plan.lines)if(line.size.id!=='cycle')line.parts.forEach((p,i)=>{if(p.lane?.startsWith(ring+' '))ways.push([p.end-(line.parts[i-1]?.end??0),+p.lane.split(' ')[2]])})
 ways.sort((a,b)=>a[0]-b[0])
 const third=ways.length/3|0,mean=list=>list.reduce((n,[,lane])=>n+lane,0)/third,short=mean(ways.slice(0,third)),long=mean(ways.slice(-third)),used=new Set(ways.map(([,lane])=>lane))
 assert(third>15&&used.size>4,used.size+' lanes of the roundabout are used')
 assert(long>short+.8,`lane ${short.toFixed(1)} of whoever leaves soon, ${long.toFixed(1)} of whoever goes round`)
}
console.log(`drivers: ${scenes} scenes, ${(driven/1000).toFixed(0)} km, nobody touches, the longest stand is ${worst.toFixed(0)} s`)
