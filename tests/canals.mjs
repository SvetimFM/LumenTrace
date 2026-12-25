// Venice has canals and no streets for wheels: boats of the city sail on its water,
// clear of banks, houses and bridges, and lie along the quays.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {along,rides} from '../dist/ways.js'
import {vehicles,templateOf} from '../dist/vehicles.js'
import {fleetTable} from '../dist/fleets.js'
import {survey,houseAt} from '../dist/fabric.js'
import {raisedWays,jetties} from '../dist/pavement.js'
import {inside} from '../dist/mapdata.js'
import {overlap} from '../dist/contact.js'
const {abs,hypot,min,max,sin,cos}=Math
const g=attach('venice',JSON.parse(readFileSync(new URL('../dist/locations/venice.json',import.meta.url)))),s=street('venice','venice')
const city=buildCity(s),{lines,tracks,parked,entries}=city.plan,map=survey(g),place=fleetTable[city.fleet]
assert.equal(entries.length,0,'somebody drives into Venice')
const rings=g.water.map(([,p])=>{let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}return {p,x,z,X,Z}})
const wet=(x,z)=>rings.some(q=>x>q.x&&x<q.X&&z>q.z&&z<q.Z&&inside(x,z,q.p))
// What crosses the water, from the map and not from the chart of the boats: how low
// it is over a place, or nothing.
const spans=raisedWays(g,map).spans,stages=jetties(g,map).flatMap(({half,p})=>Array.from({length:p.length/2-1},(_,i)=>{const [x,z,X,Z]=p.slice(2*i,2*i+4),l=hypot(X-x,Z-z);return {x,z,dx:(X-x)/l,dz:(Z-z)/l,l,half,y0:0,y1:0}}))
const under=(x,z,q)=>{const v=(x-q.x)*q.dx+(z-q.z)*q.dz;return v>0&&v<q.l&&abs((x-q.x)*q.dz-(z-q.z)*q.dx)<q.half?min(q.y0,q.y1)-.3:Infinity}
const roofs=map.lots.filter(q=>q.f.open)
const airOver=(x,z)=>{
 return min(houseAt(map,x,z)?0:Infinity,...roofs.map(q=>hypot(q.X-x,q.Z-z)<q.reach&&inside(x,z,q.p)?q.eave-.6:Infinity),...spans.map(q=>under(x,z,q)),...stages.map(q=>under(x,z,q)))
}
const corners=b=>[-1,1].flatMap(u=>[-1,-.5,0,.5,1].map(v=>[b.x+u*b.w*b.c+v*b.l*b.d,b.z-u*b.w*b.d+v*b.l*b.c]))
const named=q=>vehicles[q.kind??q.id].name+(q.x==null?'':' at '+q.x.toFixed(1)+' '+q.z.toFixed(1))
// How far a place is from the nearest bank.
const bank=(x,z)=>min(...rings.flatMap(({p})=>Array.from({length:p.length/2},(_,i)=>{
 const a=p[2*i],b=p[2*i+1],u=p[(2*i+2)%p.length]-a,v=p[(2*i+3)%p.length]-b,t=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
 return hypot(a+u*t-x,b+v*t-z)
})))
// Every way, with the largest boat that takes it: water around the whole hull, and
// air over the highest thing aboard, a man or a woman who stands and rows.
const waters=tracks.filter(t=>t.kind==='water'),out=[]
assert(waters.length>=6,'only '+waters.length+' ways over the water')
for(const {line:id,fit} of waters){
 const line=lines[id],rows=[...fit].map(k=>vehicles[k]).sort((a,b)=>b.wide-a.wide),row=rows[0]
 for(let d=0;d<line.d;d+=3){
   const [x,z]=along(line,d)
   if(hypot(x,z)>265)continue
   for(const b of rides(line,row,d,out))for(const [x,z] of corners(b)){
     assert(wet(x,z),named(row)+': no water at '+x.toFixed(1)+' '+z.toFixed(1))
     const air=airOver(x,z)
     assert(air>max(...rows.map(r=>r.high)),named(row)+' meets something '+air.toFixed(2)+' m over the water at '+x.toFixed(1)+' '+z.toFixed(1))
   }
 }
}
// Boats with an engine draw in before a rowing boat turns, and the whole fleet is
// out there. The water buses stay on the wide canal, on both sides of the bridge.
s.time=0
const about=trafficAt(s,city).filter(a=>a.car),kinds=new Set(about.map(a=>vehicles[a.kind].name))
assert(place.bus,'no water bus')
for(const [row] of [...place.water,...place.bus])assert(kinds.has(vehicles[row.id].name),'no '+vehicles[row.id].name)
assert(about.every(a=>vehicles[a.kind].plan==='boat'),'a car in Venice')
assert.equal(place.kinds,null)
const bus=waters.filter(t=>[...t.fit].some(k=>vehicles[k].name==='vaporetto')).flatMap(({line})=>[0,.5,1].map(f=>along(lines[line],lines[line].d*f).slice()))
assert(bus.some(([x,z])=>z>60)&&bus.some(([x,z])=>z<-60),'the water bus does not come past the bridge')
// Whoever rows or steers is aboard of every one of them, whatever else is by lot.
for(const [row] of [...place.water,...place.bus??[]]){const c=templateOf(row.id).crew[0];assert(c&&!c.maybe&&/^(row|steer|drive)$/.test(c.act),row.name+' sails by itself')}
// Boats at the banks: on water with room for others beside them, apart from one
// another and from every way.
const lying=parked.filter(q=>vehicles[q.kind].plan==='boat')
assert(lying.length>60,'only '+lying.length+' boats at the banks')
for(const [i,q] of lying.entries()){
 for(const [x,z] of corners(q.box))assert(wet(x,z)&&airOver(x,z)>1,named(q)+' lies on land or under something')
 const room=bank(q.x,q.z)-vehicles[q.kind].wide/2
 assert(room>.1&&room<.6,named(q)+' lies '+room.toFixed(2)+' m off the bank')
 for(const o of lying.slice(i+1))assert(!overlap(q.box,o.box),named(q)+' touches another')
}
for(const {line:id,fit} of waters){
 const line=lines[id],row=[...fit].map(k=>vehicles[k]).sort((a,b)=>b.wide-a.wide)[0]
 for(let d=0;d<line.d;d+=2)for(const b of rides(line,row,d,out))for(const q of lying)if(abs(b.x-q.x)<14&&abs(b.z-q.z)<14)assert(!overlap(b,q.box),named(row)+' would touch the moored '+named(q))
}
// Nobody meets anybody on the water, and a moment that is reached directly is the
// same as one that was watched on the way there.
let met=0
for(let t=0;t<=90;t+=1.5){
 s.time=t
 const list=trafficAt(s,city).filter(a=>a.car)
 for(const [i,a] of list.entries())for(const b of list.slice(i+1))if(hypot(a.x-b.x,a.z-b.z)<30&&a.bodies.some(p=>b.bodies.some(q=>overlap(p,q))))met++
}
assert.equal(met,0,met+' boats run into one another')
const poses=l=>l.map(a=>[a.kind,a.seed,a.x,a.z,a.angle,a.travel])
s.time=61.3
const watched=poses(trafficAt(s,city).filter(a=>a.car))
assert.deepEqual(poses(trafficAt({...s},buildCity(s)).filter(a=>a.car)),watched,'a jump in time changes who is where')
console.log(waters.length+' ways on the canals, '+about.length+' boats under way, '+lying.length+' at the banks')
