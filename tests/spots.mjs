// Those who do not walk by: on benches and at café tables, at stops, behind stalls
// and in shops, together on the squares. They touch their seat and have their feet
// on the ground, nothing goes through them, nobody walks through them, and how many
// they are is a matter of the hour, of the weather and of the map.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt,participant,tree} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {kinds,parse,settle} from '../dist/things.js'
import {setPart,drawnAt} from '../dist/parts.js'
import {spotsOf,scenes,residents} from '../dist/spots.js'
import {personOf,setPerson,pose,newPose,bones} from '../dist/people.js'
import {actorPose} from '../dist/actors.js'
import {resting,gestures,pastime,ringOf} from '../dist/postures.js'
import {onRoad,dryAt} from '../dist/traffic.js'
import {survey} from '../dist/fabric.js'
import {overhead} from '../dist/pavement.js'
import {footfall,pulse} from '../dist/rhythm.js'
import {yard,yardFrame} from './finish-fixture.mjs'
const {abs,hypot,sin,cos,PI,max,min}=Math,RAD=PI/180
const atlas=read(new URL('../dist/type.bin',import.meta.url)),cam=engine(new WebAssembly.Module(read(new URL('../dist/lens.wasm',import.meta.url))))
// How high the first surface is that a plumb line meets, down or up from a point.
const plumb=(s,x,y,z,up=false)=>{
 cam.set(pack({...s,target:[x,y,z],yaw:0,pitch:up?-PI/2:PI/2,lens:60,distance:0,orbit:false,optic:0,focus:2,stop:22}))
 const hit=cam.pick(100,100,200,200,true)
 return hit[0]===-2?null:hit[3]
}
const box=(A,x,y,z,t,w,h,l,a=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,cos(a),sin(a),k,hue,code,0,0,0,1])

// 1. A thing brings its places with it, as it is turned, scaled and repeated.
{
 kinds.pew={high:1,face:'road',repeat:[2],seats:[[.5,.45,.1,90]],stands:[[-.3,-1,180,'queue']],parts:'\n box 0 .43 0 .9 .02 .2 oak'}
 const q={kind:'pew',x:10,z:20,yaw:.6,su:1.5,sv:2,high:1.2,copies:2,seed:77,f:{is:'x'},row:parse(kinds.pew)},list=spotsOf([q],()=>3)
 assert.equal(list.length,4)
 for(const [n,shift] of [[0,-1],[1,1]]){
   const [a,b]=list.slice(2*n),c=cos(.6),d=sin(.6),at=(u,v)=>[10+c*u+d*v,20-d*u+c*v]
   assert(hypot(a.x-at(.75+shift,.2)[0],a.z-at(.75+shift,.2)[1])<1e-9&&abs(a.y-3.54)<1e-9&&abs(a.yaw-.6-PI/2)<1e-9&&a.act==='sit'&&a.floor===3)
   assert(hypot(b.x-at(-.45+shift,-2)[0],b.z-at(-.45+shift,-2)[1])<1e-9&&b.y===3&&b.act==='queue'&&a.group===b.group)
 }
 assert.equal(new Set(list.map(q=>q.key)).size,4);assert.deepEqual(spotsOf([q],()=>3),list)
 // On what is flat enough one stands.
 kinds.pew={high:1,face:'road',stands:[[0,0,0,'serve'],[2,0,0,'look']],parts:'\n box 0 .2 0 .9 .02 .4 oak\n box 0 .9 0 .9 .02 .4 oak'}
 assert.deepEqual(spotsOf([{...q,copies:1,su:1,sv:1,high:1,row:parse(kinds.pew)}],()=>3).map(q=>[q.y,q.floor]),[[3.22,3.22],[3,3]])
 delete kinds.pew
}
// 2. Every seat of every row is where its drawing has a surface to sit on, and
//    whoever sits there touches it and has the feet on the ground.
let seats=0,worst=0,lowest=0,highest=0
const ground=yard({target:[0,2,0]})
function contact(s,parts,q,said,v0){
 cam.upload(tree(parts,0,true),tree([]),atlas)
 // From below: thighs and hips on the seat, soles on the floor or on a ring.
 const c=cos(q.yaw),d=sin(q.yaw)
 if(q.act==='sit'){
   // The hips are above the seat, or above its front edge for the short.
   assert(v0>=0&&v0<.15,said+' sits beside it')
   const under=[[0,0],[.08,.04],[-.08,.04]].map(([u,v])=>[u,v+v0]).map(([u,v])=>plumb(s,q.x+c*u+d*v,q.y-.35,q.z-d*u+c*v,true)).filter(y=>y!==null)
   assert(under.length,said+' has nothing on the seat')
   const gap=min(...under)-q.y
   assert(abs(gap)<.02,`${said} is ${(100*gap).toFixed(1)} cm above the seat`)
   worst=max(worst,abs(gap))
 }
}
// The lowest place of both shoes, from below.
function solesOf(s,kit,parts,floor){
 let low=Infinity
 kit.levels[4].forEach((p,i)=>{
   const q=parts[i]
   if(!/^foot/.test(bones[kit.bone[p]])||q[3]!==25)return
   for(const v of [-.9,-.45,0,.45,.8,.95]){const y=plumb(s,q[0]+v*q[6]*q[8],floor-.3,q[2]+v*q[6]*q[7],true);if(y!==null)low=min(low,y)}
 })
 return low
}
const buffer=new Float32Array(16*400)
for(const [name,raw] of Object.entries(kinds))if(raw.seats){
 const row=parse(raw),q={kind:name,x:0,z:0,yaw:.4,seed:5,f:{},row},A=[]
 for(const p of row.solids)if(drawnAt(p,2))setPart(A,box,p,{x:0,y:0,z:0,yaw:.4,su:1,sv:1,tall:1,shift:0,tint:.5,seed:5},{},[])
 cam.upload(tree(A,0,true),tree([]),atlas)
 for(const p of spotsOf([q])){
   if(p.act!=='sit')continue
   seats++
   // Between two slats there is nothing.
   const y=max(...[0,.011,.023,-.017,.036].map(o=>plumb(ground,p.x+o*sin(p.yaw),p.y+.3,p.z+o*cos(p.yaw))??-1))
   assert(abs(y-p.y)<.025,`the seat of ${name} is at ${y.toFixed(3)}, not at ${p.y}`)
 }
 for(const p of spotsOf([q]).slice(0,1))if(p.act==='sit'&&p.y>=.3&&!/^bed/.test(name))for(let i=0;i<8;i++){
   const seed=(i*.6180339887+.1)%1,kit=personOf(seed,['hot','mild','cold'][i%3],'  sits'),t=newPose()
   resting(t,kit.s,p,pastime('sit',seed),3,seed);pose(kit.s,t)
   const n=setPerson(buffer,0,kit,3,{x:p.x,z:p.z,c:cos(p.yaw),d:sin(p.yaw)}),parts=Array.from({length:n},(_,i)=>[...buffer.subarray(16*i,16*i+16)])
   contact(ground,parts,p,'somebody on '+name,t.hips[2])
 }
}
console.log(seats+' seats of '+Object.values(kinds).filter(q=>q.seats).length+' kinds of thing')

// 3. The six cities.
const acts=new Set(),doing=new Set(),total={}
let there=0,clear=0,passed=0,met=0
const only=process.env.CITY?.split(',')
for(const key of ['tokyo','seattle','nyc','paris','london','venice'].filter(k=>!only||only.includes(k))){
 const g=attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key,'2026-06-17',15);s.rain=0
 const city=buildCity(s),who=(set={})=>{Object.assign(s,{hour:15,rain:0,time:0,people:.7,...set});const all=trafficAt(s,city);return {stay:all.filter(a=>a.spot),walk:all.filter(a=>!a.car&&!a.spot),all}}
 // Places come from things that the map or the maker of the streets has put there.
 const known=new Map(settle.kept(g,s.seed).map(q=>[q.kind,q])),steps=overhead(g,survey(g)).filter(q=>q.low<2.1)
 for(const q of city.spots){
   assert(Number.isFinite(q.x+q.y+q.z+q.yaw)&&q.act&&q.kind&&Number.isInteger(q.key),key+': '+JSON.stringify(q))
   if(q.room==null)assert(q.kind.startsWith('scene.')?scenes[q.kind.slice(6)]:kinds[q.kind]&&known.has(q.kind),q.kind)
   if(q.act!=='sit')assert(abs(q.y-(q.floor??q.y))<1e-9,'feet above the floor')
   // Whoever wants to go up or down steps finds nobody who chats there.
   if(q.kind.startsWith('scene.')){met++;const on=steps.find(p=>{const x=q.x-p.x,z=q.z-p.z,v=x*p.dx+z*p.dz;return v>-1&&v<p.l+1&&abs(x*p.dz-z*p.dx)<p.half+.3});assert(!on,`${key}: ${q.kind} on steps at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`)}
 }
 const noon=who(),here=noon.stay
 assert(here.length>=60,key+': only '+here.length+' people stay')
 for(const a of here){acts.add(a.spot.act);doing.add(a.act);assert(gestures[a.act],a.act)}
 // The same people at any moment of the film, and nobody twice.
 const names=l=>l.map(a=>a.seed+' '+a.x+' '+a.z+' '+a.act).join()
 assert.equal(names(who({time:37.2}).stay),names(here),key+': somebody has gone within a minute')
 // Not even under a sky that changes on the way.
 const [dry,showers]=[3,11].map(time=>names(residents({...s,time,forecast:4,weatherStrength:.3},city.spots,g,city.rooms)))
 assert.equal(showers,dry,key+': somebody leaves when it begins to rain')
 assert.equal(new Set(here.map(a=>a.seed)).size,here.length)
 assert.equal(participant({...s,time:0},[here[3].seed,0])?.x,here[3].x)
 // Fewer at night and in the rain, none where nobody lives, more in a crowd.
 const night=who({hour:3}).stay.length,wet=who({rain:.9}).stay,crowd=who({people:1}).stay.length
 assert(night<.5*here.length,`${key}: ${night} at three in the morning, ${here.length} in the afternoon`)
 // Not under the roof of a bus stop.
 const open=l=>l.filter(a=>a.spot.act==='sit'&&!a.spot.room&&!/shelter/.test(a.spot.kind)).length
 assert(open(wet)<=.25*open(here)+1,`${key}: ${open(wet)} sit in the rain, ${open(here)} without`)
 assert(crowd>=here.length);assert.equal(who({people:0}).stay.length,0)
 total[key]=here.length
 // Nobody stands in a street, in the water or in somebody else.
 const free={...city,survey:survey(g)}
 for(const a of here)for(const o of here)if(o.seed<a.seed&&abs(o.x-a.x)<1&&abs(o.z-a.z)<1&&abs(o.spot.floor-a.spot.floor)<1)assert(hypot(o.x-a.x,o.z-a.z)>.51,`${key}: two at ${a.spot.kind} are ${hypot(o.x-a.x,o.z-a.z).toFixed(2)} m from one another`)
 for(const a of here)if(!a.spot.room&&a.spot.floor<1){
   assert(!onRoad(free,a.x,a.z),`${key}: ${a.spot.kind} on a carriageway`);assert(dryAt(free,a.x,a.z),`${key}: ${a.spot.kind} in the water`)
 }
 // Whoever walks goes around them.
 for(const time of [11,58,120])for(const a of who({time}).walk)for(const o of here)if(!o.spot.room&&abs(o.x-a.x)<.45&&abs(o.z-a.z)<.45&&abs((a.route?.high??0)-o.spot.floor)<1.5){
   const d=hypot(o.x-a.x,o.z-a.z);assert(d>.36,`${key}: somebody walks through ${o.act} at ${o.spot.kind}, ${d.toFixed(2)} m`);passed++
 }
 who()
 // As they are drawn: on the seat, on the floor, and nothing in them.
 const geometry=city.static,empty=tree([]),near=here.filter(a=>hypot(a.x-s.target[0],a.z-s.target[2])<55)
 for(const a of here){
   const kit=personOf(a.seed,a.climate,a.role),t=newPose(),q={...a.spot,x:0,z:0,y:a.spot.y-a.spot.floor,floor:0}
   resting(t,kit.s,a.spot,a.act,s.time,a.seed);pose(kit.s,t)
   const n=setPerson(buffer,0,kit,4,{x:0,z:0,c:cos(q.yaw),d:sin(q.yaw)}),parts=Array.from({length:n},(_,i)=>[...buffer.subarray(16*i,16*i+16)])
   // The pose that the picture asks for is this one.
   if(there%9===0){const {origin:[x,y,z]}=actorPose(s,a,1),p=parts[0];assert(hypot(x-a.x-p[0],y-a.spot.floor-p[1],z-a.z-p[2])<1e-4,'drawn elsewhere')}
   const said=`${key}: ${a.act} at ${q.kind}`
   contact(ground,parts,q,said,t.hips[2])
   const low=solesOf(ground,kit,parts,0),ring=q.act==='sit'?ringOf(kit.s,q.y):0
   assert(low>ring-.02&&low<ring+.02,`${said} has the feet ${(100*(low-ring)).toFixed(1)} cm above the ground`)
   lowest=min(lowest,low-ring);highest=max(highest,low-ring)
   there++
 }
 cam.upload(geometry,empty,atlas)
 for(const a of near){
   const q=a.spot,b=personOf(a.seed,a.climate,a.role).b,c=cos(q.yaw),d=sin(q.yaw),top=q.act==='sit'?q.y+b.sitting:q.y+b.stature
   for(const [u,v] of q.act==='sit'?[[0,.03],[.12,.05],[-.12,.05]]:[[0,0],[.15,0],[-.15,0],[0,.08]]){
     const y=plumb(s,a.x+c*u+d*v,top-.12,a.z-d*u+c*v)
     assert(y===null||y<q.y+(q.act==='sit'?.04:.22),`${key}: something is in whoever does ${a.act} at ${q.kind}, ${(y-q.y).toFixed(2)} m up`)
     clear++
   }
 }
}
// 4. More than ten things to do besides walking.
if(!only)assert(acts.size>=10&&doing.size>=14,[...acts]+' / '+[...doing])
// 5. What people do together is a row of a table.
{
 const own={...scenes};for(const k in scenes)delete scenes[k]
 scenes.dance={often:1,people:[[-.3,0,90,'talk'],[.3,0,-90,'listen']]}
 const g=attach('nyc',JSON.parse(read(new URL('../dist/locations/nyc.json',import.meta.url)))),s=street('nyc','nyc','2026-06-17',15),city=buildCity(s)
 const list=city.spots.filter(q=>q.kind==='scene.dance')
 assert(list.length>10&&list.length%2===0,'nobody dances');assert(!city.spots.some(q=>q.kind==='scene.music'))
 delete scenes.dance;Object.assign(scenes,own)
 // They follow the hour as it was counted.
 assert(footfall({...s,hour:4},g)<.2*footfall({...s,hour:13},g))
 assert(pulse('evening',{hour:22,date:'2026-06-20'})>pulse('evening',{hour:9,date:'2026-06-20'}))
}
console.log(`spots: ${there} people stay in six cities ${JSON.stringify(total)}, ${acts.size} reasons, ${doing.size} things to do; ${(100*worst).toFixed(1)} cm from the seat at most, soles ${(100*lowest).toFixed(1)} to ${(100*highest).toFixed(1)} cm; ${clear} plumb lines, ${passed} close by`)
