// What drives in a city is what one meets there: its own mix of kinds and colours, on its
// side of the road, with its plates. Venice has boats and nothing else.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {fleetTable,vehicleFor,landOf} from '../dist/fleets.js'
import {vehicles} from '../dist/vehicles.js'
const {abs,cos,hypot,max,min,sin}=Math,N=20000
const steps=list=>list.map(([v,upTo],i)=>[v,upTo-(i?list[i-1][1]:0)])
// 1. A thousand drivers of each row are what the row says.
let worst=0
const mixes=new Map()
for(const [n,f] of fleetTable.entries()){
 for(const list of ['kinds','bus','tram','water','moored'])if(f[list]){
   const got={}
   for(let i=0;i<N;i++){const v=vehicles[vehicleFor(n,(i+.5)/N,list).kind].name;got[v]=(got[v]??0)+1/N}
   const want={}
   for(const [{row},share] of steps(f[list]))want[row.name]=(want[row.name]??0)+share
   for(const k in {...got,...want}){const off=abs((got[k]??0)-(want[k]??0));worst=max(worst,off);assert(off<.012,`${f.name}: ${k} is ${got[k]} of ${list}, not ${want[k]}`)}
   if(list==='kinds'||list==='water')mixes.set(f.name,{...mixes.get(f.name),...got})
 }
 // Private cars have the colours that were counted in the country.
 if(f.kinds){
   assert(f.from,f.name+' does not say who counted')
   const plain=new Set(f.kinds.filter(([k])=>!k.coats.length).map(([k])=>k.id)),seen=new Map()
   let all=0
   for(let i=0;i<N;i++){const v=vehicleFor(n,(i+.5)/N);if(plain.has(v.kind)){all++;seen.set(v.paint,(seen.get(v.paint)??0)+1)}}
   const shares=[...seen.values()].map(v=>v/all).sort((a,b)=>b-a)
   assert(seen.size>=9&&shares[0]>.2&&shares[0]<.42&&shares.slice(0,4).reduce((a,b)=>a+b)>.7,`${f.name}: ${seen.size} colours, the first ${shares[0].toFixed(2)}`)
 }
}
// No two of them are alike: at least one in seven would have to be another kind.
const names=[...mixes.keys()]
for(const a of names)for(const b of names)if(a<b){
 const A=mixes.get(a),B=mixes.get(b),off=Object.keys({...A,...B}).reduce((n,k)=>n+abs((A[k]??0)-(B[k]??0)),0)/2
 assert(off>1/7,`${a} and ${b} differ by ${off.toFixed(2)} only`)
}
// 2. And so are those on the streets.
const known={
 tokyo:['Tokyo','jp',1,'tokyo-cab','kei-car'],london:['London','uk',1,'london-cab','double-decker'],nyc:['New York','us',-1,'cab','large-suv'],
 seattle:['Seattle','us',-1,'crossover','pickup'],paris:['Paris','fr',-1,'small-car','scooter'],venice:['Venice','it',-1,'gondola','water-taxi'],
}
const met={}
for(const [key,[name,country,hand,...typical]] of Object.entries(known)){
 attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
 const s=street(key,key,'2026-06-17',14),city=buildCity(s),f=fleetTable[city.fleet],own=new Set(['kinds','bus','tram','water','moored'].flatMap(l=>(f[l]??[]).map(([k])=>k.id)))
 assert.equal(f.name,name);assert.deepEqual(landOf(city),{country,hand})
 const count={};let proper=0,two=0
 for(const t of [12,40]){
   s.time=t
   for(const a of trafficAt(s,city))if(a.car){
     const row=vehicles[a.kind],path=a.route?.path
     // What runs on rails or sails on a river has no place on the road (trains.mjs, river.mjs).
     if(row.plan==='train')continue
     assert(own.has(a.kind),`${key}: nobody drives a ${row.name} there`)
     assert(key==='venice'?row.plan==='boat':row.plan!=='boat'||key==='london',`${key}: a ${row.name}`)
     count[row.name]=(count[row.name]??0)+1
     // How far to the right of the middle of a road with two directions.
     if(!path?.tx||path.one||path.ring||row.plan==='cycle'||row.plan==='boat')continue
     let best=[Infinity]
     for(const e of path.tx){
       const x=a.x-e.x,z=a.z-e.z,l=min(e.l,max(0,x*sin(e.a)+z*cos(e.a))),dx=x-l*sin(e.a),dz=z-l*cos(e.a),d=hypot(dx,dz)
       if(d<best[0]&&abs(sin(a.angle-e.a))<.1)best=[d,dx*cos(a.angle)-dz*sin(a.angle)]
     }
     if(best[0]>9||best[0]<.6)continue
     two++;proper+=best[1]*hand<0
   }
 }
 for(const q of city.plan.parked??[])assert(own.has(q.kind)&&(vehicles[q.kind].plan==='boat')===(key==='venice'),`${key}: a parked ${vehicles[q.kind].name}`)
 // Streets around Times Square go one way.
 if(!/venice|nyc/.test(key))assert(two>12&&proper>=.97*two,`${key}: ${proper} of ${two} are on their side of the road`)
 const kinds=Object.keys(count);met[key]=kinds.length
 assert(kinds.length>=(key==='venice'?4:9),`${key}: only ${kinds}`)
 for(const k of typical)assert(count[k],`${key}: no ${k} in ${JSON.stringify(count)}`)
}
console.log(`fleets: ${fleetTable.length} rows are drawn to ${(100*worst).toFixed(1)} %; kinds met on the streets: ${Object.entries(met).map(([k,n])=>k+' '+n).join(', ')}`)
