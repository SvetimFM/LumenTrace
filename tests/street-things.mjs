// What stands in the street stands where the map has it, and nothing stands in
// the water, on a carriageway or in a wall unless the map puts it there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,moving,places} from '../dist/streets.js'
import {kinds,settle,rowOf} from '../dist/things.js'
import {treesOf,genera} from '../dist/flora.js'
import {survey,houseAt} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {onCarriageway} from '../dist/pavement.js'
import {inside} from '../dist/mapdata.js'
import {vehicles} from '../dist/vehicles.js'
import {away} from '../dist/cells.js'
import {loops} from '../dist/facts.js'
import {roofPlan} from '../dist/architecture.js'
const {hypot,abs}=Math
const read=key=>JSON.parse(readFileSync('dist/locations/'+key+'.json'))
const inCity=(g,s)=>{const city=buildCity(s);return {city,list:settle.kept(g,s.seed),trees:treesOf.kept(g,s.seed)}}
let raised=0
const count={mapped:0,exact:0,moved:0,kerb:0,lane:0,lost:0,trees:0,gone:0,crowded:0,found:0,drawn:0,assumed:0,yards:0}
// These stand where drivers see them, whatever the map has.
const signs=['signal','stop','giveway','busstop']
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 // The raw rows of the file, before anybody touches them.
 const raw=read(key),g=attach(key,read(key)),s=street(key,key),{city,list,trees}=inCity(g,s)
 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p)),lots=survey(g).lots
 const indoors=(x,z)=>lots.some(q=>q.base<2.2&&!q.f.open&&hypot(q.X-x,q.Z-z)<q.reach&&inside(x,z,q.p))
 const roads=[];for(let k=city.static[1];k+16<=city.static.length;k+=16)if(city.static[k+3]===3&&city.static[k+14]>=200)roads.push(city.static.slice(k,k+16))
 const onRoad=(x,z,m=0)=>roads.some(q=>{const dx=x-q[0],dz=z-q[2];return abs(dx*q[7]-dz*q[8])<q[4]-m&&abs(dx*q[8]+dz*q[7])<q[6]-m})
 // 1. Every mapped thing, within a hand's breadth.
 const byKind=Map.groupBy(list,q=>q.kind)
 for(const [kind,rows] of Object.entries(raw.things)){
   if(['tree','crossing','entrance','tactile'].includes(kind))continue
   assert(rowOf(kind,{},''),'nobody can build a '+kind)
   const own=byKind.get(kind)?.filter(q=>!q.assumed)??[]
   if(kind==='subway'){
     // A way down that the map has in a house, or at its wall, is a door there.
     const {gates,down}=settleShops.kept(g,s.seed),begin=gates.filter(q=>q.kind==='subway_entrance')
     assert.equal(begin.length,down.size)
     for(const n of down){const [x,z]=rows[n],door=begin.find(q=>q.x===x&&q.z===z);assert(door&&hypot(door.X-x,door.Z-z)<14,key+' has no door for the way down at '+x+' '+z)}
     assert(own.every(q=>!down.has(rows.findIndex(([x,z])=>hypot(q.x-x,q.z-z)<.01))),key+' has a way down twice')
     count.doors=(count.doors??0)+down.size
     assert.equal(own.length+down.size,rows.length,key+' '+kind+': some are missing')
     continue
   }
   assert.equal(own.length,rows.length,key+' '+kind+': some are missing')
   for(const [i,[x,z]] of rows.entries()){
     const q=own[i],d=hypot(q.x-x,q.z-z)
     if(signs.includes(kind))continue
     count.mapped++
     if(!q.row)count.lost++               // in the middle of a house
     else if(d<=.25)count.exact++
     // What the map has in a wall stands before it, by half of its own size.
     else if(indoors(x,z)&&d<1.6+Math.max(...q.row.half))count.moved++
     else{
       // From a carriageway to its kerb, or from the middle of a junction to the
       // corner. What belongs on the street stays there. Nothing reaches into a lane
       // (free-ways.mjs).
       const reach=hypot(...q.row.half)+q.copies*(q.row.repeat?.[0]??0)/2
       count[onRoad(x,z)&&!kinds[kind].road?'kerb':'lane']++
       assert(onRoad(x,z,-reach)&&d<26,`${key} ${kind} stands ${d.toFixed(2)} m from its place at ${x} ${z}`)
     }
   }
 }
 // 2. They are built there: every thing within 40 m owns solids at its place.
 const [X,,Z]=s.target,owned=new Map()
 for(let k=city.static[1],n=0;k+16<=city.static.length;k+=16,n++){const v=city.instances[n],l=owned.get(v);if(l)l.push(k);else owned.set(v,[k])}
 for(const q of list)if(q.row&&hypot(q.x-X,q.z-Z)<40&&q.kind!=='signal'){
   const own=owned.get(q.seed)??[],[u,v]=q.row.half,wide=1.1+hypot(u,v)*1.5+(q.row.repeat?.[0]??0)*q.copies+hypot(q.f.w??0,q.f.l??0)
   assert(own.some(k=>hypot(city.static[k]-q.x,city.static[k+2]-q.z)<wide),`${key}: the ${q.kind} at ${q.x} ${q.z} is not built`)
   count.drawn++
 }
 // 3. Trees too, with the habit of their kind. Where a laser went over the city
 //    they are as high as it saw them. What the map calls higher than 6 m and
 //    the laser did not see is not there.
 let next=0
 for(const [i,[x,z,f]] of (raw.things.tree??[]).entries()){
   const seen=raw.laser?.trees[i]
   if(seen===0&&f?.h>6){count.gone++;continue}
   // One that the map draws in a street, a house or the water steps aside, at most 4 m, and
   // says where it came from. Without a place there it is not planted (tests/rooted.mjs).
   const t=trees[next],from=t[11]??t
   if(hypot(from[0]-x,from[1]-z)>.25){count.crowded++;continue}
   next++
   assert(t[7]==='mapped'&&hypot(t[0]-x,t[1]-z)<=(t[11]?4.2:.25),key+': a tree has moved')
   const row=genera.get((f?.species??'').split(' ')[0].toLowerCase())
   if(row)assert.equal(t[4],row.kind,f.species+' has the habit of another tree')
   if(seen)assert.deepEqual([t[2],...t[8]],seen.map(v=>v/10))
   else if(f?.h)assert.equal(t[2],Math.min(45,Math.max(1.6,f.h)))
   count.trees++
 }
 assert(trees[next]?.[7]!=='mapped',key+': more mapped trees than the map has')
 // 4. What nobody has mapped keeps off water, streets and houses. Of what is
 //    mapped, only gates, bicycles and the like stand on a carriageway, and what
 //    the map has with its outline. On a terrace a street may run below it.
 for(const q of list)if(q.row&&q.f.over==null&&(q.assumed||q.row.high>.3&&!kinds[q.kind].road&&q.f.l==null)){
   assert(!q.assumed||!wet(q.x,q.z),`${key}: a ${q.kind} stands in the water`)
   // A lantern on a wall hangs over a street without a sidewalk.
   assert(q.row===kinds['lamp.wall']||!onRoad(q.x,q.z,.3),`${key}: a ${q.kind} stands on the street at ${q.x} ${q.z}`)
   count.assumed+=!!q.assumed
 }
 const spans=[...g.roads.filter(q=>q[3]).map(([w,p])=>[p,w/2]),...g.paths.filter(q=>q[3]?.bridge).map(([,w,p])=>[p,(w||3)/2])]
 const islets=g.water.flatMap(([,p])=>loops(p).slice(1)).filter(q=>{const {x,z,w,l}=roofPlan(q);return 4*w*l<400&&spans.some(([p,w])=>away(p,x,z)<w)})
 // On a street or beside it, not beyond its end.
 const along=(p,x,z,r)=>p.some((_,i)=>{
   if(i%2||i<2)return false
   const X=p[i-2],Z=p[i-1],dx=p[i]-X,dz=p[i+1]-Z,l=hypot(dx,dz)||1,t=((x-X)*dx+(z-Z)*dz)/l
   return t>-.4&&t<l+.4&&abs((x-X)*dz-(z-Z)*dx)/l<r
 })
 const over=(x,z,wide)=>g.roads.some(([w,p])=>w>6===wide&&along(p,x,z,wide?.56*w+1.05:w/2+.9))
 for(const [x,z,,,habit,,,from,crown] of trees)if(from!=='mapped'){
   assert(!wet(x,z)||g.edges.some(([k,,p])=>k==='tree_row'),key+': a tree grows in the water')
   if(from!=='row')assert(!onRoad(x,z,.2)&&!indoors(x,z),`${key}: a tree grows on the street or in a house at ${x} ${z}`)
   // Nobody makes up a tree where a laser would have seen it.
   if(raw.laser)assert(from==='air'||habit===4,`${key}: a made up tree at ${x} ${z}`)
   // What is slim in a lane without a pavement is a pole with its wires. At a
   // corner with a wide street it may be a tree on the pavement of that one. No
   // street is laid out beyond the square.
   if(from==='air'&&crown[0]<1.9&&abs(x)<400&&abs(z)<400){const [,,u,v]=crown;assert(over(x+u,z+v,true)||!over(x+u,z+v,false),`${key}: a tree grows in a lane at ${x} ${z}`)}
   // What a laser sees on a bridge is a lamp or a bus.
   if(from==='air'){assert(!spans.some(([p,w])=>away(p,x,z)<w),`${key}: a tree grows on a bridge at ${x} ${z}`);count.found++}
   // Nor does one grow on a pier, an island as wide as a room below the deck.
   if(from==='air')for(const q of islets)assert(!inside(x,z,q),`${key}: a tree grows on the pier of a bridge at ${x} ${z}`)
 }
 // A yard that a laser found in a house is no wall. Its trees stand where their
 // crowns are.
 for(const [x,z] of g.found??[])if(lots.some(q=>q.f.block&&inside(x,z,q.f.block.p))&&![[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]].some(([u,v])=>indoors(x+u,z+v))&&!onRoad(x,z,-1)){
   assert(trees.some(t=>t[7]==='air'&&hypot(t[0]-x,t[1]-z)<.01),`${key}: the yard at ${x} ${z} has lost its tree`);count.yards++
 }
 for(const time of [0,17,93]){
   moving({...s,time},city)
   for(const a of city.population??[]){
     // Boats are in the water and nobody else.
     if(vehicles[a.kind]?.plan==='boat'){assert(wet(a.x,a.z),key+': a boat on land');continue}
     // Bridges and landing stages carry whoever walks over the water.
     assert(!wet(a.x,a.z)||a.route?.over||city.floor.slabs.length&&roads.some(q=>abs(q[0]-a.x)<q[6]+q[4]&&abs(q[2]-a.z)<q[6]+q[4]),key+': somebody is in the water')
     // Whoever is in a shop is meant to be there (spots.mjs).
     if(a.car||a.spot?.room)continue
     const q=houseAt(survey(g),a.x,a.z)
     // A roof garden has its guests on the roof.
     assert(!q||a.spot?.floor>q.eave-.1||[[.4,0],[-.4,0],[0,.4],[0,-.4]].some(([u,v])=>!inside(a.x+u,a.z+v,q.p)),`${key}: somebody walks in a wall at ${a.x} ${a.z}`)
     // Whoever walks behind the kerb stands on it.
     if(a.ground(a.x,a.z)>.1)raised++
   }
 }
}
// What the map draws as a line or an outline lies along it and is as long: the
// benches of a park, gates in a fence, the gates of a shrine. Seen in the
// solids, not in the list.
let laid=0
for(const [key,kind,n] of [['nyc','bench',25],['tokyo','torii',3],['venice','gate',5],['tokyo','bicycles',3]]){
 const g=attach(key,read(key)),s=street(key,key),drawn=g.things[kind].filter(q=>q[2]?.along!=null)
 assert(drawn.length>=n,key+' '+kind)
 for(const [x,z,f] of drawn){
   const view={...s,target:[x+3,1.6,z+3]},city=buildCity(view),a=city.static,q=settle.kept(g,s.seed).find(q=>q.kind===kind&&q.x===x&&q.z===z)
   if(!q?.row)continue
   const c=Math.cos(f.along*Math.PI/180),d=Math.sin(f.along*Math.PI/180),ends=[Infinity,-Infinity,Infinity,-Infinity]
   for(let k=a[1],i=0;k+16<=a.length;k+=16,i++)if(city.instances[i]===q.seed){
     const X=a[k]-x,Z=a[k+2]-z,[p,o]=[X*d+Z*c,X*c-Z*d],turned=a[k+3]===22&&a[k+11]%4===1,[w,l]=[turned?a[k+5]:a[k+4],a[k+6]]
     // The solid's own x axis against the line, and what it reaches along both.
     const t=abs(a[k+7]*d-a[k+8]*c),n=abs(a[k+7]*c+a[k+8]*d),r=w*t+l*n,e=w*n+l*t
     ends[0]=Math.min(ends[0],p-r);ends[1]=Math.max(ends[1],p+r);ends[2]=Math.min(ends[2],o-e);ends[3]=Math.max(ends[3],o+e)
   }
   const long=ends[1]-ends[0],wide=ends[3]-ends[2]
   assert(long>1.3*wide,`${key}: a ${kind} of ${long.toFixed(1)} by ${wide.toFixed(1)} m stands across its line at ${x} ${z}`)
   if(q.row.fit&&f.l<4)assert(abs(long-f.l)<.4,`${key}: a ${kind} is ${long.toFixed(1)} m long, on the map ${f.l}`)
   laid++
 }
}
assert(laid>34,laid+' things along their line')
// A gate stands in its fence, and closes a street from kerb to kerb: one leaf
// beside the other.
let fenced=0,barred=0
for(const key of ['london','nyc','venice']){
 const g=attach(key,read(key)),s=street(key,key);buildCity(s)
 const pieces=g.edges.filter(([k])=>k==='fence'||k==='wall').flatMap(([,,p])=>Array.from({length:p.length/2-1},(_,i)=>p.slice(2*i,2*i+4)))
 for(const q of settle.kept(g,s.seed))if(q.kind==='gate'&&q.row&&q.f.along==null){
   const c=Math.cos(q.yaw),d=Math.sin(q.yaw),[near]=pieces.map(([x,z,X,Z])=>{
     const l=hypot(X-x,Z-z),t=Math.max(0,Math.min(1,((q.x-x)*(X-x)+(q.z-z)*(Z-z))/l**2))
     return [hypot(x+(X-x)*t-q.x,z+(Z-z)*t-q.z),abs(c*(X-x)-d*(Z-z))/l]
   }).sort((a,b)=>a[0]-b[0])
   const road=g.roads.find(([,p,,bridge])=>!bridge&&p.some((v,i)=>i%2===0&&hypot(v-q.x,p[i+1]-q.z)<.1))
   if(near?.[0]<(road?.56*road[0]+1:1.7)){fenced++;assert(near[1]>.95,`${key}: a gate stands across its fence at ${q.x} ${q.z}`)}
   if(road){barred++;assert(1.1*(q.copies+1)>.72*1.12*road[0],`${key}: ${q.copies} leaves close a street of ${(1.12*road[0]).toFixed(1)} m at ${q.x} ${q.z}`)}
 }
}
assert(fenced>40&&barred>4,`${fenced} gates in a fence, ${barred} across a street`)
// On both sides of a street that has no other beside it a bench has its back
// to the houses.
{
 const g=read('london');attach('london',g)
 const s=street('london','london'),[w,p]=g.roads.find(([,p,,,f])=>f?.name==='Horse Guards Avenue'&&hypot(p[2]-p[0],p[3]-p[1])>40)
 const L=hypot(p[2]-p[0],p[3]-p[1]),dx=(p[2]-p[0])/L,dz=(p[3]-p[1])/L,at=side=>[p[0]+dx*L/2-side*dz*(.56*w+1.5),p[1]+dz*L/2+side*dx*(.56*w+1.5)]
 g.things.bench=[1,-1].map(side=>[...at(side),{l:2,along:Math.atan2(dx,dz)*180/Math.PI}])
 buildCity({...s,target:[p[0]+dx*L/2,1.6,p[1]+dz*L/2]})
 const own=settle.kept(g,s.seed).filter(q=>q.kind==='bench'&&!q.assumed)
 assert.equal(own.length,2)
 for(const [i,q] of own.entries()){const side=[1,-1][i];assert(Math.sin(q.yaw)*dz*side-Math.cos(q.yaw)*dx*side>.98,'a bench looks away from the street')}
}
// Every exception has its reason above. Most of them are cameras, which people
// map on the wall that they hang on or once for a whole junction.
assert(count.exact>=.93*count.mapped&&count.lost<.02*count.mapped&&count.lane<24,JSON.stringify(count))
assert(raised>600,'only '+raised+' people walk on a kerb')
// A new kind of thing is a row of the table and a line on the map.
kinds.sundial={high:1.2,face:'road',parts:`
 rod 0 .5 0 .16 .5 .16 limestone
 rod 0 1.02 0 .24 .02 .24 bronze`}
const g=read('london'),s=(attach('london',g),street('london','london'))
g.things.sundial=[[s.target[0]+4,s.target[2]+6]]
const city=buildCity(s),q=settle.kept(g,s.seed).find(q=>q.kind==='sundial'),own=[...city.instances].filter(v=>v===q.seed).length
assert.equal(own,2,'a row alone makes no thing')
console.log(`street things: ${count.exact} of ${count.mapped} at their place, ${count.moved} moved out of a wall, ${count.kerb} off a carriageway and ${count.lane} out of a lane, ${count.lost} inside a house, ${count.drawn} built near the camera, ${count.trees} trees of the map, ${count.gone} that a laser did not find, ${count.found} that only a laser found, ${count.yards} of them in yards, ${count.assumed} lamps assumed, ${raised} people on a kerb, ${count.doors} ways down behind a door`)
