// What drives in another year: the mix of the table in bygone-fleets.js, nothing before it
// was there or after it was gone, vehicles as large as their sources say, on roads that
// are wide enough for them, and horses whose hooves stand still on the ground. Today stays
// what it was.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {vehicles,vehicleId,templateOf,setVehicle} from '../dist/vehicles.js'
import {fleetTable,fleetOf,fleetAt,vehicleFor,landOf} from '../dist/fleets.js'
const {abs,max,min,hypot,sin,cos}=Math
// 1. Today. Its fleets are numbers as before, and they are all there is until somebody
//    asks for another year. This comes first: the old rows are not in the table yet.
const places=fleetTable.map(f=>f.name),count=fleetTable.length
assert(vehicles.filter(Boolean).every(r=>!/^(hansom|omnibus|cab-58|sedan-35|horse-bus)$/.test(r.name)),'the old rows are in the table before anybody asked')
const ofToday=JSON.stringify(places.map((_,n)=>['kinds','bus','tram','water','moored'].map(l=>Array.from({length:400},(_,i)=>vehicleFor(n,(i+.5)/400,l)))))
for(const [n,name] of places.entries())for(const year of [undefined,2018,2026,2034])assert.equal(fleetOf({name},year),n,`${name} ${year}`)
// 2. Every year of every place: there is traffic, everything in it exists in that year,
//    and it says what it leans on.
const {periods,rowsOf,drives,since,electricIn,soundOf}=await import('../dist/bygone-fleets.js'),lists=['kinds','bus','tram','water','moored']
const met=new Set()
for(const name of places)for(let year=1850;year<=2100;year+=year<2018?1:7){
 const key=fleetOf({name},year),f=fleetAt(key)
 if(typeof key==='number')continue
 assert.equal(f,fleetAt(name+' '+year));assert(f.from.length>8&&f.traffic>0&&f.traffic<2&&f.kerb>=0&&f.kerb<=1,`${name} ${year}`)
 assert((f.kinds??f.water).length>=(name==='Venice'?2:4),`${name} ${year}: only ${(f.kinds??f.water).length} kinds`)
 // We have no bus between the last with horses and the one of 1922. Where trams ran nobody waits in vain.
 assert(name==='Venice'&&year<1881||f.bus||year<1855||year>1914&&year<1922&&f.tram,`${name} ${year}: no bus`)
 for(const list of lists)for(const [{row,coats}] of f[list]??[]){
   met.add(row.name)
   assert(drives(row,year),`${name} ${year}: a ${row.name}`);assert(row.from||since[row.name]!==undefined,row.name+' has no first year')
   assert(coats.flat().every(c=>/^[0-9a-f]{6}$/.test(c)),`${name} ${year}: ${row.name} ${coats}`)
 }
}
for(const [name,rows] of Object.entries(periods)){
 assert(places.includes(name));assert.equal(rows[0].from,1850)
 for(const [i,r] of rows.entries()){assert(/assumed|guess/i.test(r.source),`${name} ${r.from}: no source`);assert.equal(r.to+1,rows[i+1]?.from??r.to+1,`${name} ${r.to}`)}
}
const old=vehicles.filter(r=>r?.id>100)
for(const r of old)assert(met.has(r.name),r.name+' drives nowhere')
// 3. The draw is the table: in the middle of each period, where no other fades in.
let worst=0
const N=6000
for(const name of places)for(const r of rowsOf(name)){
 if(!r.kinds||r.like||r.to-r.from<9)continue
 const year=(r.from+r.to)>>1,key=fleetOf({name},year),want={},got={}
 let all=0
 for(const t of r.kinds.split(',')){const [kind,share]=t.trim().split(/\s+/);if(drives(vehicles[vehicleId(kind)],year)){want[kind]=(want[kind]??0)+ +share;all+=+share}}
 for(let i=0;i<N;i++){const v=vehicles[vehicleFor(key,(i+.5)/N).kind].name;got[v]=(got[v]??0)+1/N}
 for(const k in {...want,...got}){const off=abs((want[k]??0)/all-(got[k]??0));worst=max(worst,off);assert(off<.012,`${name} ${year}: ${k} is ${got[k]}, not ${want[k]/all}`)}
}
// Some things that everybody knows of these streets.
const share=(name,year,kinds)=>{const f=fleetAt(fleetOf({name},year));let last=0,n=0;for(const [{row},upTo] of f.kinds){if(kinds.test(row.name)||kinds.test(row.plan))n+=upTo-last;last=upTo}return n}
assert(share('London',1890,/hitch/)>.9&&share('London',1955,/hitch/)<.02);assert(share('Tokyo',1895,/rickshaw/)>.35);assert(share('New York',1955,/sedan-1955|cab-1955/)>.6)
assert(share('Paris',1985,/1983/)>.75);assert(share('Paris',2060,/bicycle/)>2*share('Paris',2017,/bicycle/));assert.equal(share('Paris',1900,/^car$/)<.12,true)
// 4. As large as the row says, as drawn, and the row as its source says.
const buf=new Float32Array(16*3000),{facesOf}=await import('../dist/solid-outline.js'),unit={mm:.001,m:1,in:.0254,ft:.3048}
const calm={paint:1,paint2:1,way:0,steer:0,night:false,brake:false,turn:0,back:false,beacon:0}
const figures=text=>[...text.replace(/(\d+) ft ([\d.]+) in\b/g,(_,f,i)=>12*f+ +i+' in').matchAll(/((?:[\d.]+ (?:x|to|and) )*[\d.]+) (mm|m|in|ft)\b/g)]
 .flatMap(([,n,u])=>n.split(/ (?:x|and) /).map(v=>v.split(' to ').map(v=>+v*unit[u]))).map(([a,b=a])=>[a,b])
let cited=0
for(const r of old){
 const list=figures(r.source),t=templateOf(r.id,'fr',-1)
 for(const k of ['long','wide','high','base'])if(list.some(([a,b])=>r[k]>.97*a&&r[k]<1.03*b))cited++;else assert(/assumed|follow/i.test(r.source),`${r.name}: nothing says that ${k} is ${r[k]} m`)
 let best=[9,9,9],low=9
 for(const level of [0,1,2]){
   const n=setVehicle(buf,0,t,level,{x:0,z:0,c:1,d:0},calm),lo=[9,9,9],hi=[-9,-9,-9]
   for(let i=0;i<n;i++){const q=buf.subarray(16*i,16*i+16),[x,y,z,,,,,C,S]=q,b=q[14],e=q[15];for(const [u,v,w] of facesOf(q).flat())[x+u*C+(v*b+w*e)*S,y+v*e-w*b,z-u*S+(v*b+w*e)*C].forEach((v,a)=>{lo[a]=min(lo[a],v);hi[a]=max(hi[a],v)})}
   for(const [a,v] of [hi[0]-lo[0],hi[1],hi[2]-lo[2]].entries())best[a]=min(best[a],abs(v/[r.wide,r.high,r.long][a]-1))
   low=min(low,lo[1])
 }
 // Poles for the wire, whips and heads of horses rise higher than what the row speaks of, and
 // so does the sign of a cab. Who pushes a cart counts in its length and is not drawn here.
 for(const [a,k] of ['wide','high','long'].entries())if(!(k==='high'&&(r.horses||r.plan==='tram')))if(!(k==='long'&&r.push||k==='high'&&/^(tokyo-)?cab/.test(r.name)&&best[a]*r.high<.16))assert(best[a]<.035,`${r.name}: ${k} is ${(100*best[a]).toFixed(1)} % off`)
 assert(low>-.045&&low<.02,`${r.name}: its lowest point is ${low.toFixed(3)}`)
 for(const land of ['uk','jp','us','it'])assert(templateOf(r.id,land,1).q.every(Number.isFinite),r.name+' has a surface of nothing')
}
// 5. A hoof that stands does not slide, and each horse has at least one on the ground.
const {team,bonesOf,PAST}=await import('../dist/bygone-vehicles.js')
let slid=0
for(const r of old)if(r.horses){
 const a=bonesOf(r),b=bonesOf(r),each=a.length/5,step=.02,long=Math.hypot(...PAST)
 for(const speed of [r.top,.6*r.top])for(let way=0;way<6;way+=.13){
   team(r,way,speed,0,a);team(r,way+step,speed,0,b)
   let down=0
   // Bones of a leg: upper, lower, foot. The foot is the third one, as high as the fetlock.
   // Its tip stays where it is while the heel comes up.
   for(const [k,[,,tall]] of r.horses.entries()){
     const first=1+k*((each-1)/r.horses.length)
     for(let leg=0;leg<4;leg++){
       const e=5*(first+1+3*leg+2)
       const [p,q]=[a,b].map(o=>[o[e]-long*tall*Math.cos(o[e+2]),o[e+1]-long*tall*Math.sin(o[e+2])])
       if(abs(p[0])>1e-4||abs(q[0])>1e-4)continue
       down++;slid=max(slid,abs(q[1]-p[1]+step))
     }
   }
   if(r.gait==='walk')assert(down>=r.horses.length,`${r.name}: ${down} hooves on the ground`)
 }
}
assert(slid<.002,'a hoof slides '+slid)
// 6. Today has not moved.
assert.equal(fleetTable.length,count)
assert.equal(JSON.stringify(places.map((_,n)=>lists.map(l=>Array.from({length:400},(_,i)=>vehicleFor(n,(i+.5)/400,l))))),ofToday)
assert.equal(electricIn(2026),0);assert(electricIn(2050)>.9);assert.equal(soundOf(vehicles[vehicleId('hansom')],1900).voice,'hooves');assert.equal(soundOf(vehicles[3],2060,.2).voice,'electric')
// 7. On the streets themselves.
const {attach}=await import('../dist/places.js'),{street,buildCity,trafficAt}=await import('../dist/streets.js'),told=[]
for(const [key,name,year,typical] of [['paris','Paris',1900,/growler|cart/],['nyc','New York',1955,/sedan-1955|cab-1955/]]){
 attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
 const s=street(key,key,year+'-06-17',14),city=buildCity(s),f=fleetAt(city.fleet),own=new Set(lists.flatMap(l=>(f[l]??[]).map(([k])=>k.id))),seen={}
 assert.equal(city.fleet,name+' '+year)
 for(const t of [12,40]){
   s.time=t
   for(const a of trafficAt(s,city))if(a.car){
     const row=vehicles[a.kind];assert(own.has(a.kind),`${key} ${year}: a ${row.name}`);seen[row.name]=(seen[row.name]??0)+1
     // On rails and paths of their own some go a little faster than others (onTracks).
     assert((a.speed??0)<=(row.top??30)*(/^(tram|cycle)$/.test(row.plan)?1.15:1)+.01,`${row.name} at ${a.speed} m/s`)
   }
 }
 // The lamps burn what they burned then, and what came later is not there (bygone-things.js).
 assert(city.lamps.length>3&&city.lamps.every(q=>q.length===8),key+' has lamps of today')
 for(const kind of ['charger','bikeshare','camera',...year<1920?['signal','stop','poster','phone','busstop']:[]])assert(!city.stats.things.kinds[kind],key+' '+year+' has a '+kind)
 for(const q of city.plan.parked)assert(own.has(q.kind),`${key} ${year}: a parked ${vehicles[q.kind].name}`)
 assert(Object.keys(seen).some(k=>typical.test(k)),JSON.stringify(seen))
 told.push(`${key} ${year}: ${Object.entries(seen).map(([k,n])=>k+' '+n).join(', ')}, ${city.plan.parked.length} parked`)
}
console.log(`bygone fleets: ${old.length} kinds, ${cited} of their sizes published, draws within ${(100*worst).toFixed(1)} %; ${told.join('; ')}`)
