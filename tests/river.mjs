// Boats on the Thames: water under the whole hull and air over the highest thing aboard, as
// the map has them, nobody runs into anybody, and a bus stays on its bridge.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {along,rides} from '../dist/ways.js'
import {vehicles} from '../dist/vehicles.js'
import {survey} from '../dist/fabric.js'
import {raisedWays} from '../dist/pavement.js'
import {inside} from '../dist/mapdata.js'
import {overlap} from '../dist/contact.js'
const {hypot,abs,min}=Math
const g=attach('london',JSON.parse(readFileSync(new URL('../dist/locations/london.json',import.meta.url)))),s=street('london','london')
const city=buildCity(s),{lines,tracks}=city.plan,spans=raisedWays(g,survey(g)).spans
const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
const airOver=(x,z)=>min(99,...spans.map(q=>{const v=(x-q.x)*q.dx+(z-q.z)*q.dz;return v>0&&v<q.l&&abs((x-q.x)*q.dz-(z-q.z)*q.dx)<q.half?min(q.y0,q.y1)-.3:99}))
const waters=tracks.filter(t=>t.kind==='water'),out=[]
assert(waters.length>=2,waters.length+' ways over the water')
for(const {line:id,fit} of waters)for(const row of [...fit].map(k=>vehicles[k])){
 assert.equal(row.plan,'boat',row.name+' on the river')
 for(let d=0;d<lines[id].d;d+=4){
   const [x,z]=along(lines[id],d)
   if(hypot(x,z)>250)continue
   for(const b of rides(lines[id],row,d,out))for(const u of [-1,1])for(const v of [-1,-.5,0,.5,1]){
     const X=b.x+u*b.w*b.c+v*b.l*b.d,Z=b.z-u*b.w*b.d+v*b.l*b.c
     assert(wet(X,Z),`${row.name}: no water at ${X|0} ${Z|0}`)
     assert(airOver(X,Z)>row.high,`${row.name}, ${row.high} m high, has ${airOver(X,Z)} m of air at ${X|0} ${Z|0}`)
   }
 }
}
const seen=new Set(),afloat=a=>a.car&&vehicles[a.kind].plan==='boat'
let most=0
for(let t=0;t<=120;t+=3){
 s.time=t
 const list=trafficAt(s,city).filter(afloat);most=Math.max(most,list.length)
 for(const [i,a] of list.entries()){
   seen.add(vehicles[a.kind].name)
   for(const b of list.slice(i+1))assert(!a.bodies.some(p=>b.bodies.some(q=>overlap(p,q))),`${vehicles[a.kind].name} runs into ${vehicles[b.kind].name} at ${t} s`)
 }
}
assert(seen.has('harbour-ferry')&&seen.size>2,'under way: '+[...seen])
const poses=list=>list.filter(afloat).map(a=>[a.kind,a.seed,a.x,a.z,a.angle])
s.time=61.3
const watched=poses(trafficAt(s,city))
assert.deepEqual(poses(trafficAt({...s},buildCity(s))),watched,'a jump in time changes who is where')
console.log(`river: ${waters.length} ways, up to ${most} boats at once: ${[...seen].join(', ')}`)
