// The names of streets, the places that somebody can ask for, and the way to them, in the
// six real towns, each built once. What is right comes from the maps themselves, by a
// slow and simple look at every road. CITY=venice looks at one town only.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {rng} from '../dist/world.js'
import {inside} from '../dist/mapdata.js'
import {floorAt} from '../dist/pavement.js'
import {along} from '../dist/ways.js'
import {boxFree,clearOf} from '../dist/traffic.js'
import {streetAt,ahead,lastStop,namedPlaces,findPlace,routeTo,rebase,follow} from '../dist/wayfinding.js'
const {abs,max,min,sin,cos,atan2,hypot,sign,PI}=Math,wrap=a=>a-2*PI*Math.round(a/(2*PI)),DT=1/120
const percent=(a,b)=>(100*a/max(1,b)).toFixed(0)+' %'

// --- what the map says -------------------------------------------------------------
// Every road over a place: how far its middle is (to the right of one who drives along
// it), half its width, and which way it leads.
function roadsAt(map,x,z,more=0){
 const out=[]
 for(const [w,p,one,bridge,f] of map.roads)for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz)
   if(l<.05)continue
   const X=x-p[i-2],Z=z-p[i-1],t=max(0,min(l,(X*dx+Z*dz)/l)),d=hypot(X-dx/l*t,Z-dz/l*t)
   if(d<.56*w+more)out.push({d,u:(X*dz-Z*dx)/l,half:.56*w,a:atan2(dx,dz),one,bridge,name:f?.name??'',inner:t>0&&t<l,f})
 }
 return out
}
const same=(q,a)=>abs(cos(q.a-a))>.85
const wet=(map,x,z)=>map.water.some(([,p])=>inside(x,z,p))
// The houses that begin lower than this above the street. A roof on posts is none.
const boxed=(map,low=2.2)=>map.buildings.filter(([h,,b=0,,,f])=>h>.12&&b<low&&!f?.open).map(([,p])=>{let x=1e9,z=1e9,X=-1e9,Z=-1e9;for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}return {p,x,z,X,Z}})

// --- one who drives by what follow() says --------------------------------------------
// A car turns on a circle of 3.8 m at least and its wheels take their time, a boat turns
// by 20 degrees a second, somebody on foot as they like.
function drive(route,start,kind,look){
 const {points:p,metres}=route,car=kind==='car',boat=kind==='boat',more=car?2.2:boat?.5:1,less=car?3:boat?.6:2
 let x=p[0][0],z=p[0][1],a=atan2(p[2][0]-x,p[2][1]-z),v=0,bend=0,progress=0,push=0,off=0,time=0,far=0
 const most=metres/.4+60
 for(;time<most;time+=DT){
   const q=follow(route,progress,x,z,v)
   progress=q.progress;off=max(off,abs(q.off))
   assert(!q.lost,`${kind}: lost after ${progress.toFixed(0)} m`)
   if(q.done&&v<.02)break
   v=q.speed>v?min(q.speed,v+more*DT):max(q.speed,v-less*DT)
   const dx=q.x-x,dz=q.z-z,want=2*sin(wrap(atan2(dx,dz)-a))/max(.5,hypot(dx,dz)),lock=car?1/3.8:boat?.35/max(.5,v):4
   bend+=max(-DT*(car?.6:9),min(DT*(car?.6:9),max(-lock,min(lock,want))-bend))
   a+=v*bend*DT;x+=sin(a)*v*DT;z+=cos(a)*v*DT;push=max(push,v*v*abs(bend))
   if(progress>=far){far+=1;look(x,z,a,progress)}
 }
 assert(time<most,`${kind}: not there after ${time.toFixed(0)} s, ${progress.toFixed(0)} of ${metres.toFixed(0)} m`)
 return {time,push,off,end:hypot(x-p.at(-1)[0],z-p.at(-1)[1]),metres}
}

const total={cars:0,named:0,routes:0,metres:0,push:0,end:0,off:0,said:[]}
function look(key,map,city,cars){
 const left=key==='tokyo'||key==='london',r=rng(20260614),houses=boxed(map,1.4),note=[]
 const indoors=(x,z)=>houses.some(q=>x>q.x&&x<q.X&&z>q.z&&z<q.Z&&inside(x,z,q.p))
 // 1. The names under the wheels, and those that come.
 let named=0,given=0,wrong=0,told=0,met=0,ends=0
 for(const a of cars){
   const here=roadsAt(map,a.x,a.z,.5).filter(q=>same(q,a.angle)),name=streetAt(city,a.x,a.z,a.angle)
   assert.equal(typeof name,'string')
   if(here.length&&here.every(q=>q.name)){named++;if(name)given++}
   if(name&&!roadsAt(map,a.x,a.z,1).some(q=>q.name===name)&&!wet(map,a.x,a.z))wrong++
   const line=a.line,next=ahead(city,line,a.travel)
   assert(Number.isFinite(next.metres)&&next.metres>=0&&(line.loop||next.metres<=line.d-a.travel+.01),`${key}: ${next.metres} m to the next street`)
   if(line.size?.plan==='boat')continue
   if(next.next){
     told++;const s=a.travel+next.metres+6,[x,z]=along(line,line.loop?s%line.d:min(line.d,s))
     if(roadsAt(map,x,z,2).some(q=>q.name===next.next))met++
     assert(['left','right','straight'].includes(next.turn));assert.notEqual(next.next,next.name)
   }
   const {next:stop,last}=lastStop(city,line,a.travel,a.row)
   if(stop)assert(stop.stop&&last.stop&&stop.metres<=last.metres+1e-9&&a.row.halts)
   if(last?.name)ends++
 }
 if(map.roads.length){
   assert(named>10,`${key}: only ${named} vehicles on named roads`)
   assert(given>=.8*named,`${key}: names for ${given} of ${named} vehicles on named roads`)
   assert(wrong<=.02*cars.length,`${key}: ${wrong} of ${cars.length} names are not those of a road there`)
   assert(met>=.9*told,`${key}: ${met} of ${told} streets come where ahead() says so`)
   note.push(`names ${given}/${named}, next ${met}/${told}`)
 }
 total.cars+=named;total.named+=given
 // 2. The places. One gets out on a road, or on the water where no roads are.
 const places=namedPlaces(city)
 assert(places.length>100,`${key}: ${places.length} places`)
 for(const q of places)assert(q.name&&q.kind&&[q.x,q.z,q.at.x,q.at.z].every(Number.isFinite),q.name)
 assert.equal(places.map(q=>q.name).length,new Set(places.map(q=>q.name)).size)
 for(const q of places.slice(0,60))if(map.roads.length)assert(roadsAt(map,q.at.x,q.at.z).length,`${key}: one gets out for ${q.name} where no road is`)
 for(const [text,name] of asked[key])assert.equal(findPlace(city,text)?.name??null,name,`${key}: "${text}"`)
 // 3. Thirty ways from where somebody drives to a place that has a name.
 const go=(kind,from,to)=>{
   const q=routeTo(city,from,to,kind)
   if(q){assert(q.metres>0&&q.points.length===q.limits.length&&q.limits.at(-1)===0&&q.limits.every(v=>v>=0&&v<30));assert(abs(q.legs.reduce((n,l)=>n+l.metres,0)-q.metres)<.01)}
   return q
 }
 const best=places.slice(0,120),pick=()=>best[r()*best.length|0],count={car:0,foot:0,boat:0},none={car:0,foot:0,boat:0}
 const byCar=cars.filter(a=>a.line.size?.plan!=='boat'&&hypot(a.x,a.z)<450),byBoat=cars.filter(a=>a.line.size?.plan==='boat')
 let side=0,sides=0
 for(const kind of map.roads.length?['car','foot']:['boat','foot'])for(let tries=0;tries<60&&count[kind]<(kind==='foot'&&map.roads.length?10:30);tries++){
   const by=kind==='car'?byCar:byBoat,a=kind==='foot'?null:by[r()*by.length|0],start=a?{x:a.x,z:a.z,angle:a.angle}:{...pick().at,angle:r()*6}
   let to=pick()
   // The water of the town is known 280 metres around its middle.
   for(let k=0;kind==='boat'&&k<50&&max(abs(to.x),abs(to.z))>240;k++)to=pick()
   const q=go(kind,start,to)
   if(!q){none[kind]++;continue}
   count[kind]++
   const said=`${key}, by ${kind} to ${to.name}`
   if(kind!=='boat')assert(q.back||hypot(q.points[0][0]-start.x,q.points[0][1]-start.z)<(kind==='car'?16:200),said+': it starts elsewhere')
   // On a bridge and its ramps it is what stands up there that counts, not what is under it.
   const deck=s=>{const i=q.at.findLastIndex(v=>v<=s+.01);return q.over.slice(max(0,i-8),i+9).some(k=>k)?floorAt(city.floor,q.points[max(0,i)][0],q.points[max(0,i)][1],99):0}
   const end=drive(q,start,kind,(x,z,a,s)=>{
     const at=`${said}, after ${s.toFixed(0)} of ${q.metres.toFixed(0)} m, ${x.toFixed(1)} ${z.toFixed(1)}`
     assert(!indoors(x,z)||kind!=='boat'&&clearOf(city,x,z,.1,kind==='foot'?deck(s):0),at+': in a house')
     if(kind==='boat'){for(const u of [-.8,0,.8])assert(wet(map,x+u*cos(a),z-u*sin(a)),at+': ashore');return}
     if(kind==='foot'){assert(clearOf(city,x,z,.2,deck(s)),at+': against a wall or a post');return}
     if(s<4)return
     // The line has room for the whole car. The driver of this test is a simple one and
     // sways by a hand or two in a bend; chauffeur.mjs drives with the real one.
     const i=max(1,q.at.findIndex(v=>v>=s)),[X,Z]=q.points[i],b=atan2(X-q.points[i-1][0],Z-q.points[i-1][1])
     assert(boxFree(city,{x:X,z:Z,c:cos(b),d:sin(b),w:.92,l:2.2}),at+': the line touches something')
     assert(boxFree(city,{x,z,c:cos(a),d:sin(a),w:.5,l:2}),at+': the car runs into something')
     const near=roadsAt(map,x,z,1.2),here=near.filter(q=>same(q,a)),turns=near.some(q=>!same(q,a))
     assert(near.length,at+': beside the road')
     // Against a one-way street, where no other one leads this way.
     if(here.length&&!turns)assert(here.some(q=>!q.one||q.one*cos(q.a-a)>0),at+': against a one-way street')
     if(here.length===1&&!turns&&!here[0].one&&here[0].half>3&&here[0].inner&&s>25&&s<q.metres-25){
       sides++;const u=here[0].u*sign(cos(here[0].a-a))
       if(left?u<.2:u>-.2)side++
     }
   })
   // On foot a bend of one metre is nothing.
   assert(end.push<=(kind==='foot'?2.5:1.8),`${said}: ${end.push.toFixed(2)} m/s² sideways`)
   assert(end.end<1.5,`${said}: it stops ${end.end.toFixed(1)} m from the end`)
   total.routes++;total.metres+=end.metres;total.push=max(total.push,end.push);total.end=max(total.end,end.end);total.off=max(total.off,end.off)
 }
 for(const [kind,n] of Object.entries(count))if(n)note.push(`${n} ways by ${kind} (${none[kind]} times none)`)
 if(map.roads.length){
   assert.equal(count.car,30,`${key}: only ${count.car} ways by car, ${none.car} times none`)
   assert(side>=.97*sides,`${key}: ${side} of ${sides} metres on the ${left?'left':'right'}`)
   note.push(`${percent(side,sides)} of ${sides} m on the ${left?'left':'right'}`)
 }else assert(count.boat>=30,`${key}: only ${count.boat} ways by boat, ${none.boat} times none`)
 assert(count.foot>=10,`${key}: only ${count.foot} ways on foot`)
 // 4. The same question has the same answer, whatever was asked in between.
 const kind=map.roads.length?'car':'boat',list=kind==='car'?byCar:byBoat,sample=[0,1,2,3,4,5].map(k=>[list[k*7%list.length],places[k*5]]),ask=()=>JSON.stringify(sample.map(([a,to])=>routeTo(city,a,to,kind)))
 const once=ask();sample.reverse();ask();sample.reverse();assert.equal(ask(),once,key+': another answer to the same question')
 // 5. What cannot be is null.
 const here=list[0],to=places[0]
 for(const q of [[here,{x:9e4,z:9e4},kind],[here,{x:NaN,z:0},kind],[here,null,kind],[null,to,kind],[here,to,'plane'],[{x:5e4,z:0,angle:0},to,kind],[{x:5e4,z:0,angle:0},to,'foot'],[here,to,kind==='car'?'boat':'car']])if(!(key==='london'&&q[2]==='boat'))assert.equal(routeTo(city,...q),null,`${key}: a way that cannot be`)
 for(const text of ['','xyzzy qwrt','???',null,undefined])assert.equal(findPlace(city,text),null)
 assert.equal(streetAt(city,5e4,5e4,0),'')
 total.said.push(`${key}: ${note.join(', ')}`)
}
// What people write, and what the map calls it.
const asked={
 paris:[['Arc de Triomphe','Arc de Triomphe'],['arc de triumph','Arc de Triomphe'],['champs elysees','Avenue des Champs-Élysées'],['avenue KLEBER','Avenue Kléber']],
 venice:[['Rialto','Ponte di Rialto'],['the rialto bridge','Ponte di Rialto'],['rialto brigde','Ponte di Rialto'],['St. Marks Square','Piazza San Marco'],['san marco basilica','Basilica di San Marco']],
 tokyo:[['Hachiko','忠犬ハチ公像'],['shibuya station','渋谷駅'],['道玄坂','道玄坂']],
 london:[['Big Ben','Elizabeth Tower'],['the london eye','London Eye'],['Westminster abbey','Westminster Abbey'],['westminster brige','Westminster Bridge']],
 nyc:[['times square','Times Square'],['7th avenue','7th Avenue']],
 seattle:[['pike place','Pike Place'],['Pike Place Market','Pike Place']]
}
const cities=(process.env.CITY??'paris,venice,tokyo,london,nyc,seattle').split(',')
for(const key of cities){
 const map=attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url)))),s=Object.assign(street(key,key,'2026-06-14',17.5),{time:12,traffic:.6,people:.7}),city=buildCity(s)
 look(key,map,city,trafficAt(s,city).filter(a=>a.car&&a.line))
 // 6. Rialto by boat, from every boat on the same water.
 if(key==='venice'){
   const to=findPlace(city,'Rialto'),near=[]
   for(const a of trafficAt(s,city).filter(a=>a.car&&a.line?.size?.plan==='boat')){const q=routeTo(city,a,to,'boat');if(q)near.push(q.walk)}
   assert(near.length&&min(...near)<30,`the nearest boat ends ${min(...near)} m from Rialto`)
   total.said.push(`to Rialto ${near.length} boats, ${min(...near).toFixed(0)} m from the middle of the bridge`)
 }
}
// 7. Ten minutes of whatever comes, in steps of 1/120 s: a number always, no speed that the
// way does not allow, and where one stands still the answer stands still. And what it costs.
{
 const n=900,points=[],at=[],limits=[]
 for(let i=0;i<n;i++){points.push([80*sin(i/60),i*.8+20*cos(i/35)]);at.push(i?at[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]):0);limits.push(i<n-1?4+3*sin(i/20):0)}
 const route={mode:'car',points,at,metres:at.at(-1),limits,legs:[]},r=rng(5)
 let progress=0,x=0,z=20,v=0
 for(let i=0;i<72000;i++){
   if(i%6===0){x+=r()*4-2;z+=r()*4-1.9;v=max(0,min(60,v+r()*2-1))}
   if(i%5000===0)[x,z]=points[r()*n|0]
   const q=follow(route,r()<.001?r()*2000-500:progress,x,z,v)
   progress=q.progress
   assert([q.x,q.z,q.speed,q.progress,q.left,q.off].every(Number.isFinite)&&q.speed>=0&&q.speed<=7.001&&q.progress>=0&&q.progress<=route.metres,JSON.stringify(q))
 }
 for(const odd of [[NaN,0,0,0],[0,1e9,-1e9,0],[1e9,0,0,1e9],[0,0,0,-5],[0,0,0,NaN],[-3,0,0,undefined]]){const q=follow(route,...odd);assert([q.x,q.z,q.speed,q.progress].every(Number.isFinite),'odd input '+odd)}
 const still={...follow(route,at[60],points[60][0]+.4,points[60][1],0)}
 for(let i=0,s=still.progress;i<7200;i++){const q=follow(route,s,points[60][0]+.4,points[60][1],0);s=q.progress;for(const k of ['x','z','speed','progress'])assert(abs(q[k]-still[k])<1e-6,`it does not stand still: ${k} goes from ${still[k]} to ${q[k]}`)}
 const steps=200000,t=performance.now()
 let sum=0
 for(let i=0;i<steps;i++){const k=i%n;sum+=follow(route,at[k],points[k][0]+.3,points[k][1],8).speed}
 total.cost=(performance.now()-t)/steps*1e3
 assert(sum>0&&total.cost<5,`a step of follow() takes ${total.cost.toFixed(2)} µs`)
 // A town that was built around another middle: the same way, moved.
 const moved=rebase({...route,points:points.map(p=>[...p])},120,-40),a={...follow(route,300,...points[380],5)},b=follow(moved,300,points[380][0]-120,points[380][1]+40,5)
 assert(abs(a.x-120-b.x)<1e-9&&abs(a.z+40-b.z)<1e-9&&abs(a.speed-b.speed)<1e-9&&abs(a.progress-b.progress)<1e-9)
}
console.log(`Wayfinding: ${total.named} of ${total.cars} vehicles on named roads know their street; ${total.routes} ways of ${(total.metres/1e3).toFixed(1)} km driven without touching a house, at most ${total.push.toFixed(2)} m/s² sideways, ${total.off.toFixed(1)} m beside the line and ${total.end.toFixed(2)} m from the end; a step takes ${total.cost.toFixed(2)} µs; ${total.said.join('; ')}`)
