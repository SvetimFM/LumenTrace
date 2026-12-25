// The days of a handful of people in one city, minute by minute: they are always
// somewhere, never faster than they walk, only behind doors that are open, and the
// way on which we met them is a part of it. Where one may walk is worked out here once
// more from the map and the plan of the city, without asking the net of dist/days.js.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey,partsAt} from '../dist/fabric.js'
import {onLap} from '../dist/footways.js'
import {openAt} from '../dist/hours.js'
import {away,put,spread,cellAt} from '../dist/cells.js'
import {townOf,planOf,whereAt} from '../dist/days.js'

const {abs,atan2,cos,floor,hypot,max,min,sin}=Math
const cpu=()=>{const u=process.cpuUsage();return (u.user+u.system)/1000}
const clock=h=>String(floor(h+1e-6)).padStart(2,'0')+':'+String(floor((h+1e-6)%1*60)).padStart(2,'0')
const begun=cpu(),since=performance.now()

// Tokyo has the most doors and is the quickest to build.
const g=attach('tokyo',JSON.parse(read(new URL('../dist/locations/tokyo.json',import.meta.url))))
const city=buildCity(street('tokyo','tokyo'),{x:0,z:0,altitude:0,pixels:16,key:'small'}),map=survey(g),built=cpu()-begun
let t=cpu()
const town=townOf(g,city),index=cpu()-t
assert.equal(townOf(g,city),town,'the town is indexed once')

// ---- Where one may walk
const ways=new Map(),roads=[],near=new Map()
const mark=(x,z)=>put(ways,cellAt(x,z,4),[x,z])
const line=(x,z,X,Z)=>{const n=Math.ceil(hypot(X-x,Z-z)/1.5)||1;for(let i=0;i<=n;i++)mark(x+(X-x)*i/n,z+(Z-z)*i/n)}
const crossings=[]
const across=(x,z,w,a)=>{const r=.56*w+1.5,q=[x+cos(a)*r,z-sin(a)*r,x-cos(a)*r,z+sin(a)*r];crossings.push(q);line(...q)}
for(const {xz} of city.plan.laps)for(let i=0;i<xz.length;i+=2)mark(xz[i],xz[i+1])
for(const [kind,,p] of g.paths)if(!/cycleway/.test(kind)){
 for(let i=2;i<p.length;i+=2)line(p[i-2],p[i-1],p[i],p[i+1])
 crossings.push(p)
}
for(const q of city.crosses)across(q.x,q.z,q.w,q.a)
for(const {w,tx} of city.routes)for(const q of tx)for(const m of q.marks??[])across(q.x+sin(q.a)*m.at,q.z+cos(q.a)*m.at,w,q.a)
g.roads.forEach(([w,p,,bridge],i)=>{if(!bridge)for(let j=2;j<p.length;j+=2){
 const q={i,p:p.slice(j-2,j+2),h:.56*w};roads.push(q)
 spread(near,min(q.p[0],q.p[2])-30,min(q.p[1],q.p[3])-30,max(q.p[0],q.p[2])+30,max(q.p[1],q.p[3])+30,30,q)
}})
const on=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of ways.get(cellAt(x+4*i,z+4*j,4))??[])if(hypot(p[0]-x,p[1]-z)<4)return true;return false}
// What is wrong with a place on a way, or ''.
function wrong(x,z){
 if(partsAt(map,x,z).some(q=>!q.f.open&&q.base<2.2))return 'in a house'
 const by=(near.get(cellAt(x,z,30))??[]).map(q=>[away(q.p,x,z)-q.h,q]).sort((a,b)=>a[0]-b[0]),[d,q]=by[0]??[Infinity]
 if(d<-.6){
   // On the carriageway only where one crosses: on a mapped crossing or at a corner.
   if(crossings.some(p=>away(p,x,z)<4))return ''
   return by.some(([e,o])=>o.i!==q.i&&e<12)?'':'on the road'
 }
 return on(x,z)||d<3?'':'off the footways'
}

// ---- The people
const person=(seed,age,kind,hours=null,days=null,likes=[])=>({seed,sex:seed%2?'f':'m',age,born:null,given:'',family:'',name:'',script:'',calls:'',temper:'warm',likes,work:{kind,title:kind,hours,days}})
const people=[
 [person(11,34,'office',[9,17.5],[1,2,3,4,5],['ramen']),8.5],[person(12,41,'office',[9,17.5],[1,2,3,4,5]),12.4],
 [person(13,28,'shop',[10,19],[0,3,4,5,6]),18.9],[person(14,52,'food',[11,21.5],[2,3,4,5,6]),10.6],[person(15,20,'study'),15.4],
 [person(16,38,'home'),10.2],[person(17,71,'retired',null,null,['the park']),14.1],[person(18,45,'visitor'),16.3],
 [person(19,9,'child'),15.6],[person(20,12,'child'),20.4],[person(21,30,'craft'),23.1],[person(22,24,'transport'),6.9]]
const wednesday='2026-06-17',sunday='2026-06-14',laps=city.plan.laps.filter(l=>l.near<260&&l.length>60),seen=[]
people.forEach(([who,hour],i)=>[wednesday,sunday].forEach((date,j)=>{
 const lap=laps[(7*i+13*j)%laps.length],[x,z,angle]=onLap(lap,lap.length*((.37*i+.21*j)%1))
 seen.push([who,{seed:who.seed,x,z,angle,hour,date,pace:1.05+.05*(i%8),role:'',with:null}])
}))
seen.push([person(31,33,'office'),{...seen[4][1],role:'jogger',pace:2.7,hour:7.6}])
const took=[],plans=seen.map(([who,at])=>{const t=cpu(),plan=planOf(who,at,town);took.push(cpu()-t);return plan})
const tell=n=>`${seen[n][0].work.kind}, ${seen[n][0].age}, met at ${clock(seen[n][1].hour)} on ${seen[n][1].date}`

// What no day leads to: what somebody believes, suffers from, owes or votes for.
const private_=/worship|church|temple|shrine|monast|religio|funeral|clinic|doctor|dentist|hospital|pharmac|chemist|medical|therap|bank|money|pawn|bureau_de|gambl|casino|lottery|adult|love|erotic|massage|tattoo|cannabis|tobacco|cigarette|weapon|politic|party|govern|embass|consul|police|court/
const bars=/^(?:bar|pub|nightclub|biergarten|music_venue|wine|alcohol|beverages|brewery|winery|karaoke_box)$/
// Not only in these plans: there is no such place among those that a day may choose from.
const names=/church|chapel|cathedral|mosque|synagogue|shrine|神社|寺$|教会|\bbank\b|銀行|clinic|hospital|病院|embassy|大使館|\bparty\b/i
for(const {place} of town.spots){
 assert(!private_.test(place.kind),`a day may lead to a ${place.kind}`)
 if(!/restaurant|cafe|food|bakery|pastry|deli|coffee|ice_cream|hotel|hostel|guest_house/.test(place.kind)&&!bars.test(place.kind))assert(!names.test(place.name+' '+(place.en??'')),`a day may lead to ${place.name}, ${place.kind}`)
}
let minutes=0,walked=0,sampled=0
const off={},kinds=new Set()
plans.forEach((plan,n)=>{
 const [who,at]=seen[n],day=new Date(at.date).getUTCDay(),me=tell(n)
 // Not a moment is missing.
 assert.equal(plan[0].from,0,me);assert.equal(plan.at(-1).to,24,me)
 plan.forEach((leg,i)=>{assert(leg.to>leg.from,me);if(i)assert.equal(leg.from,plan[i-1].to,`${me}: a gap at ${clock(leg.from)}`)})
 // Every minute somewhere, and no further from the last than one walks in a minute.
 let last=null
 for(let m=0;m<=1440;m++){
   const p=whereAt(plan,m/60,at.pace),time=`${me}, ${clock(m/60)}`
   assert([p.x,p.z,p.angle,p.speed].every(Number.isFinite),`${time}: nowhere`)
   if(last){const d=hypot(p.x-last.x,p.z-last.z),most=max(p.leg.pace??0,last.leg.pace??0)*60*1.05;assert(d<=most+.02,`${time}: ${d.toFixed(1)} m in a minute`)}
   if(p.leg.what==='walk'){assert.equal(p.inside,null,time);assert(p.speed>.5&&p.speed<4,time)}
   else assert.equal(p.speed,0,time)
   if(p.inside&&!p.inside.far){
     assert(p.inside.door,`${time}: inside of a place without a door`)
     assert(hypot(p.x-p.inside.door[0],p.z-p.inside.door[1])<.01,`${time}: not at the door`)
     // One is at home at any hour, and at work before the door opens.
     if(p.leg.what!=='home'&&p.leg.what!=='work'){assert(p.inside.hours,`${time}: ${p.inside.kind} without hours`);assert(openAt(p.inside.hours,m/60,day),`${time}: ${p.inside.name||p.inside.kind} is shut`)}
   }
   last=p;minutes++
 }
 // The leg on which we met them: there, then, that way, and on to its goal.
 const leg=plan.find(l=>at.hour>=l.from&&at.hour<l.to),p=whereAt(plan,at.hour)
 assert.equal(leg.what,'walk',me)
 assert(hypot(p.x-at.x,p.z-at.z)<1,`${me}: ${hypot(p.x-at.x,p.z-at.z).toFixed(1)} m from where we met`)
 const turn=abs(atan2(sin(p.angle-at.angle),cos(p.angle-at.angle)));assert(turn<.3,`${me}: turned by ${turn.toFixed(2)}`)
 assert(abs(leg.pace-at.pace)<1e-9,me)
 const [X,Z]=leg.way.at(-1),[A,B]=leg.way[0],ahead=(x,z)=>(x-at.x)*sin(at.angle)+(z-at.z)*cos(at.angle)
 assert(ahead(X,Z)>0||ahead(A,B)<0,`${me}: comes from ahead and goes back`)
 for(const l of plan){
   const {place}=l;kinds.add(place.kind)
   // What the map knows and what is made up.
   assert(place.far?place.known==='assumed':['mapped','from the map around it',...place.kind==='home'?['assumed']:[]].includes(place.known),`${me}: ${place.kind} is ${place.known}`)
   if(place.far)assert(place.far.toward.every(Number.isFinite)&&place.far.minutes>0&&/^(?:underground|train|bus|foot)$/.test(place.far.by),me)
   if(place.i!==undefined)assert.equal(g.shops[place.i][0],place.kind,me)
   // Kind, never creepy.
   assert(!private_.test(place.kind)&&!private_.test(g.shops[place.i]?.[0]??''),`${me}: ${place.kind}`)
   if(who.age<16){
     assert(!bars.test(place.kind),`${me}: a child in a ${place.kind}`)
     if(place.kind==='home'||l.what==='home'||l.what==='work')assert.equal(place.private,true,`${me}: ${l.what} of a child is open to all`)
     if(l!==leg&&l.what!=='home'&&(l.to>21.2||l.from<6))assert(l.from<=leg.to&&leg.from<=l.to,`${me}: a child out at ${clock(l.from)}`)
   }
   if(l.what!=='walk')continue
   assert(l.way.length>1,me);walked+=whole(l.way)
   // Off the last steps to a door the way keeps to where one walks.
   const long=whole(l.way)
   for(let v=17;v<long-17;v+=2.5){
     const p=whereAt(plan,l.from+(l.to-l.from)*v/long),bad=wrong(p.x,p.z);sampled++
     if(bad)(off[bad]??=[]).push(`${me}: ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
   }
 }
})
function whole(way){let l=0;for(let i=1;i<way.length;i++)l+=hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]);return l}
for(const [what,l] of Object.entries(off))assert(l.length<=.004*sampled,`${l.length} of ${sampled} places are ${what}, such as ${l.slice(0,5).join('; ')}`)

// ---- One world: whoever is asked first
const again=seen.map((_,i)=>seen.length-1-i).map(i=>[i,planOf(...seen[i],town)])
for(const [i,plan] of again)assert.deepEqual(plan,plans[i],`${tell(i)}: another day when asked again`)
// Work on Wednesday and not on Sunday, for whoever has such a week.
const works=n=>plans[n].some(l=>l.what==='work')
assert(works(0)&&!works(1),'an office is for weekdays')
assert(plans.some(p=>p.some(l=>l.place.known==='mapped'&&l.place.name)),'places have their names')

// ---- Somebody who sits
{
 const [who,at]=seen[12],plan=planOf(who,{...at,pace:0},town),p=whereAt(plan,at.hour)
 assert.notEqual(p.leg.what,'walk');assert(hypot(p.x-at.x,p.z-at.z)<.01,'who sits stays there')
 assert.equal(plan[0].from,0);assert.equal(plan.at(-1).to,24)
}
// ---- No clock, no dice, no letter abroad
{
 const code=read(new URL('../dist/days.js',import.meta.url),'utf8')
 assert(!/Math\.random|Date\.now|new Date\(\)|performance|fetch|XMLHttp|WebSocket|import\(/.test(code))
 assert(code.length<40000,`${code.length} bytes`)
}
took.sort((a,b)=>a-b)
const middle=took[took.length>>1],second=cpu()
for(const [who,at] of seen)planOf(who,at,town)
const warm=(cpu()-second)/seen.length
// A busy machine makes everything wait, so the bars count the time of the processor.
// Once for a town, when the first of its people is met: 422 ms on a desktop of 2021.
assert(index<700,`townOf took ${index.toFixed(0)} ms of the processor`)
// 1.9 ms on that desktop when it has nothing else to do, 6.2 ms when every core is taken.
assert(warm<15,`planOf took ${warm.toFixed(1)} ms of the processor`)
console.log(`days: ${plans.length} days, ${minutes} minutes, ${(walked/1000).toFixed(1)} km, ${kinds.size} kinds of places; ${Object.entries(off).map(([a,b])=>b.length+' of '+sampled+' '+a).join(', ')||'every step on a footway'}`)
console.log(`  building ${built.toFixed(0)} ms, townOf ${index.toFixed(0)} ms, planOf ${middle.toFixed(1)} ms at first and ${warm.toFixed(1)} ms later, all ${(cpu()-begun).toFixed(0)} ms of the processor, ${(performance.now()-since).toFixed(0)} ms by the clock`)
