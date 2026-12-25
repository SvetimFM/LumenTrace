// What stands along the kerbs and in the car parks, and who has a way of their own
// beside the lanes: bicycles and trams.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {network,junctions,widthAt} from '../dist/junctions.js'
import {planTraffic,along,rides} from '../dist/ways.js'
import {lanesOf,stripOf} from '../dist/lanes.js'
import {chains,dotted} from '../dist/chains.js'
import {overlap} from '../dist/contact.js'
import {inside} from '../dist/mapdata.js'
import {onRoad,boxFree,resolveTraffic} from '../dist/traffic.js'
import {vehicles,vehicleId} from '../dist/vehicles.js'
import {fleetTable,fleetOf} from '../dist/fleets.js'
import {settleShops} from '../dist/shops.js'
const {abs,min,max,sin,cos,hypot,atan2,PI}=Math
const square=key=>{
 const g=attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key)
 return {g,s,city:buildCity(s)}
}
const about=(p,x,z)=>{let d=Infinity;for(let i=2;i<p.length;i+=2){const X=p[i]-p[i-2],Z=p[i+1]-p[i-1],l=X*X+Z*Z,t=l?max(0,min(1,((x-p[i-2])*X+(z-p[i-1])*Z)/l)):0;d=min(d,hypot(x-p[i-2]-X*t,z-p[i-1]-Z*t))}return d}
// Wherever somebody stands at a kerb the others still get past: three metres of the
// street are free along the whole of them, also where another one stands across from them.
// And they stand on the street with all four wheels, also where it begins to narrow. How
// many there are.
function passable(key,city){
 const rows=[]
 for(const q of city.plan.parked){
   const row=vehicles[q.kind];let best=null
   for(const path of city.routes)for(const e of path.tx){
     const X=q.x-e.x,Z=q.z-e.z,v=X*sin(e.a)+Z*cos(e.a),u=X*cos(e.a)-Z*sin(e.a)
     if(v>-1&&v<e.l+1&&abs(u)<.56*e.w&&(!best||abs(u)<abs(best.u)))best={path,at:e.d+v,u,across:abs(sin(q.angle-e.a))>.7}
   }
   if(best)rows.push({...best,q,row,l:best.across?row.wide:row.long,w:best.across?row.long:row.wide})
 }
 for(const a of rows){
   const said=`${key}: the ${a.row.name} at ${a.q.x.toFixed(1)} ${a.q.z.toFixed(1)}`
   for(let t=a.at-a.l/2;t<=a.at+a.l/2;t+=.25){
     const half=.56*widthAt(a.path,t)
     let low=-half,high=half
     assert(abs(a.u)+a.w/2<half,`${said} stands ${(abs(a.u)+a.w/2-half).toFixed(2)} m over the kerb`)
     for(const b of rows)if(b.path===a.path&&abs(b.at-t)<b.l/2){if(b.u>0)high=min(high,b.u-b.w/2);else low=max(low,b.u+b.w/2)}
     assert(high-low>2.95,`${said} leaves ${(high-low).toFixed(2)} m to the others`)
   }
 }
 return rows.length
}
// Nor does one stand right before the door of a shop: whoever comes out has a step to take.
// How many doors there are.
function reachable(key,{g,s,city}){
 const doors=settleShops.kept(g,s.seed).every.filter(q=>q.wall&&/^(?:fascia|canopy|portal)$/.test(q.over))
 for(const q of doors)for(const p of city.plan.parked)if(hypot(p.x-q.X,p.z-q.Z)<q.w+14)for(let u=-q.w;u<=q.w;u+=.2){
   const X=q.X-q.nz*u+q.nx*1.6-p.x,Z=q.Z+q.nx*u+q.nz*1.6-p.z,row=vehicles[p.kind],c=cos(p.angle),d=sin(p.angle)
   const gap=hypot(max(0,abs(X*c-Z*d)-row.wide/2),max(0,abs(X*d+Z*c)-row.long/2))
   assert(gap>.34,`${key}: the ${row.name} at ${p.x.toFixed(1)} ${p.z.toFixed(1)} stands ${gap.toFixed(2)} m from whoever comes out of ${q.name||q.kind}`)
 }
 return doors.length
}
let beside=0,doors=0
for(const key of ['nyc','paris','tokyo']){const at=square(key);beside+=passable(key,at.city);doors+=reachable(key,at)}
// Seattle has streets and car parks. The way over the bridge in London has room for
// nobody, and cycle paths on both sides.
for(const [key,most] of [['seattle',20],['london',0]]){
 const {g,s,city}=square(key),{parked,lines,tracks,entries}=city.plan,lots=g.areas.filter(a=>a[0]==='parking').map(a=>a[1])
 const place=fleetTable[city.fleet],known=new Set(place.kinds.map(([k])=>k.id))
 assert(parked.length>40,key+' has only '+parked.length+' that stand')
 let kerb=0,bays=0
 for(const [i,q] of parked.entries()){
   const row=vehicles[q.kind],{x,z,box}=q,said=key+': '+row.name+' at '+x.toFixed(1)+' '+z.toFixed(1)
   // Of the city, and nobody's working place.
   assert(known.has(q.kind)&&(!row.wears||row.plan==='cycle'),said)
   const corners=[-1,1].flatMap(a=>[-1,1].map(b=>[x+a*row.wide/2*cos(q.angle)+b*row.long/2*sin(q.angle),z-a*row.wide/2*sin(q.angle)+b*row.long/2*cos(q.angle)]))
   const lot=lots.find(p=>inside(x,z,p))
   if(lot){bays++;assert(corners.every(([x,z])=>inside(x,z,lot)),said+' leaves its car park')}
   else{kerb++;assert(corners.every(([x,z])=>onRoad(city,x,z)),said+' stands on the pavement')}
   for(const o of parked.slice(i+1))assert(!overlap(box,o.box),said+' touches another one')
   // Room to walk over the street, and to see who does.
   for(const [X,Z] of g.things.crossing??[])if(!lot)assert(hypot(X-x,Z-z)>row.long/2+3,said+' stands at a crossing')
 }
 beside+=passable(key,city);doors+=reachable(key,{g,s,city})
 assert(kerb>=most&&bays>20,key+': '+kerb+' at the kerb, '+bays+' in car parks')
 // Nobody who drives passes over the ground of one that stands.
 const boxes=[]
 for(const line of lines){
   const row={id:-1,...line.size}
   for(let d=row.long/2;d<line.d-row.long/2;d+=1.5){
     rides(line,row,d,boxes)
     for(const b of boxes)for(const q of parked)if(abs(b.x-q.x)<12&&abs(b.z-q.z)<12)assert(!overlap(b,q.box),key+': a way leads through a parked '+vehicles[q.kind].name+' at '+q.x.toFixed(1)+' '+q.z.toFixed(1))
   }
   delete line.rides[-1]
 }
 // They are drawn, each as a thing of its own, and the same ones whatever is looked at.
 assert(city.stats.parked.shown>3)
 const other=buildCity(s,{x:60,z:-40,altitude:0,pixels:1024,key:'elsewhere'}).plan.parked
 assert.deepEqual(other.map(q=>[q.kind,q.x,q.z,q.paint]),parked.map(q=>[q.kind,q.x,q.z,q.paint]))
 // Rounds on the cycle paths: closed, long enough and on the path that the map has.
 const paths=g.paths.filter(p=>p[0]==='cycleway').map(p=>p[2]),rounds=tracks.filter(t=>t.kind==='cycle')
 assert(rounds.length,key+' has no cycle path')
 for(const {line:id} of rounds){
   const line=lines[id],a=along(line,0).slice(),b=along(line,line.d-1e-6)
   assert(line.loop&&hypot(a[0]-b[0],a[1]-b[1])<.02&&line.d>100)
   // Around a post they leave it for a moment.
   let sum=0,n=0
   for(let d=0;d<line.d;d+=2,n++){const [x,z]=along(line,d),off=min(...paths.map(p=>about(p,x,z)));sum+=off;assert(off<3.3,key+': '+off+' m beside the path')}
   // Nor does anybody ride through one.
   const bicycle=vehicles[vehicleId('bicycle')]
   for(let d=0;d<line.d;d+=.5)for(const b of rides(line,bicycle,d,boxes))assert(boxFree(city,{...b,w:b.w-.1}),key+': a cycle path leads through something at '+b.x.toFixed(1)+' '+b.z.toFixed(1))
   assert(sum/n<.95,key+': '+sum/n+' m beside the path on average')
 }
 // Somebody rides there, and on the strips beside the lanes.
 s.time=0
 const riders=trafficAt(s,city).filter(a=>a.car&&a.row?.plan==='cycle'&&a.row.top),strips=new Set(entries.flatMap(e=>e.cycles??[]))
 assert(riders.some(a=>rounds.some(t=>lines[t.line]===a.line)),key+': nobody on the cycle path')
 assert(riders.some(a=>strips.has(lines.indexOf(a.line))),key+': nobody on the strips')
 // Whoever could keep to the kerb does.
 for(const a of riders)if(!a.line.loop){const id=lines.indexOf(a.line),e=entries.find(e=>e.lines.includes(id));assert(!e?.cycles||e.cycles.includes(id),key+': a bicycle in the lane of the cars')}
}
const road=(x,z,X,Z,w,one=0)=>({tx:[{x,z,a:atan2(X-x,Z-z),l:hypot(X-x,Z-z),d:0,near:0,bridge:0}],w,one,best:0,d:hypot(X-x,Z-z)})
const sample=(path,d,side=0)=>{const e=path.tx[0];return [e.x+sin(e.a)*d+cos(e.a)*side,e.z+cos(e.a)*d-sin(e.a)*side,e.a]}
// A strip for bicycles lies between the widest vehicle in the next lane and the kerb,
// on the side where people drive, or there is none.
for(const left of [false,true])for(const [w,one,lanes] of [[13,0],[9,1],[6,0],[15,1,3],[20,0,4]]){
 const path={w,one,lanes},u=stripOf(path,left),side=left?-1:1
 if(w===6){assert.equal(u,null);continue}
 assert(u*side-.4>lanesOf(path,left)[0]*side+1.27&&u*side+.4<.56*w)
}
{
 const routes=network([road(0,-150,0,150,13),road(-90,0,90,0,13)])
 junctions(routes)
 const {lines,entries}=planTraffic({routes,crosses:[],left:false,boundaries:new Float32Array(0)},{seed:4},sample)
 const strips=entries.flatMap(e=>e.cycles).map(i=>lines[i])
 assert(strips.length>=8)
 // They turn to the near side, or not at all.
 assert(strips.some(l=>l.corners.length)&&strips.every(l=>l.corners.every(c=>c.dir===1)))
 assert(strips.every(l=>l.size.id==='cycle'&&l.parts.filter(p=>p.lane).every(p=>/ c$/.test(p.lane))))
}
// Pieces of a line that meet are one line, whichever way each of them was drawn.
{
 const [{p,of},...rest]=chains([{p:[0,0,10,0]},{p:[20,1,10,0]},{p:[20,1,30,0]},{p:[10,0,10,9]}])
 assert.deepEqual([p.length,rest.length],[8,1])
 assert.deepEqual([...of].sort(),[0,1,2])
 const dots=dotted({p,of})
 dots.forEach((q,i)=>{if(i)assert(abs(hypot(q[0]-dots[i-1][0],q[1]-dots[i-1][1])-.5)<.02)})
}
// Rails in a lane: the tram drives among the others, on its rails, and nobody touches
// it. The rails leave the lane before the street ends.
{
 const routes=network([road(0,-150,0,150,13),road(-90,0,90,0,9)])
 junctions(routes)
 const rail=[2.56,-150,2.56,60,14,90,14,150],crosses=[]
 const city={routes,crosses,left:false,boundaries:new Float32Array(0),static:new Float32Array(4),fleet:fleetOf({name:'Holland'}),map:{rails:[['tram',rail]],paths:[]}}
 const plan=city.plan=planTraffic(city,{seed:4},sample),[track]=plan.tracks,line=plan.lines[track.line],tram=vehicles[vehicleId('streetcar')]
 assert.equal(track.kind,'tram')
 assert.deepEqual(line.parts.map(p=>p.lane??'>'),['0 1 0','>','rail 0'])
 for(let s=tram.long/2;s<line.d-tram.long/2;s+=.5){
   // Both bogies, wherever the middle cuts a bend.
   const {x,z,angle,folds:[f,g]}=rides(line,tram,s),[h,k]=tram.hinges,b=angle+f,c=b+g
   const X=x+h*sin(angle)+(k-h)*sin(b),Z=z+h*cos(angle)+(k-h)*cos(b)
   for(const [u,v] of [[x+tram.front*sin(angle),z+tram.front*cos(angle)],[X-(tram.front+k)*sin(c),Z-(tram.front+k)*cos(c)]])
     assert(about(rail,u,v)<.3,'off the rails by '+about(rail,u,v)+' at '+s)
 }
 const car=entry=>({x:0,z:0,angle:0,car:true,...entry}),ahead=plan.lines.find(l=>l.parts[0].lane==='0 1 0'&&!l.corners.length)
 const s={key:'tram',target:[0,1.6,0],rain:0,time:0,objects:[],people:0,traffic:1,seed:4}
 let last,slow=0
 for(let i=0;i<8*60;i++){
   s.time=i/8
   const list=resolveTraffic(s,city,[
     car({id:0,seed:.31,speed:4,route:{line:ahead,travel:40,cruise:4,kind:vehicleId('kei-truck')}}),
     car({id:1,seed:.62,speed:9,route:{line,travel:14,cruise:9,kind:tram.id}})])
   const [a,b]=[.31,.62].map(k=>list.find(q=>q.seed===k))
   if(a&&b)for(const p of a.bodies)for(const q of b.bodies)assert(!overlap(p,q),'they touch at '+s.time)
   if(a&&b&&a.travel>b.travel&&b.speed<5)slow++
   last=b??last
 }
 assert(slow>40&&last.travel>line.d-60,'the tram ran into nobody and came through: '+slow+' '+last.travel)
}
assert(beside>300,beside+' vehicles stand at a kerb')
console.log('Parked vehicles, cycle paths, strips and trams passed: '+beside+' stand at a kerb and leave room for others, none right before one of '+doors+' doors')
