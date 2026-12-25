// The famous buildings of the six squares: every row of dist/landmarks.js
// stands at its building on the map, what the map lacks is built at its real
// size and can be told from mapped solids, and a new building is a new row.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,buildCity,detailView,street} from '../dist/streets.js'
import {houseAt,landmarksOf,lotKey,survey} from '../dist/fabric.js'
import {landmarks,landmarksIn} from '../dist/landmarks.js'
import {styles} from '../dist/cultures.js'
import {skylineOf} from '../dist/neighbourhood.js'
import {known} from '../dist/facts.js'
import {whatStands} from '../dist/gazetteer.js'
import {project,unproject,meters} from '../dist/mapdata.js'
import {extents,readWall} from '../dist/solids.js'
import {substances} from '../dist/substance.js'

const load=city=>attach(city,JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url))))
const homes={'Arc de Triomphe':'paris','Elizabeth Tower':'london','Palace of Westminster':'london','Victoria Tower':'london','Westminster Abbey':'london','County Hall':'london','Palazzo Ducale':'venice','Procuratie Vecchie':'venice','Procuratie Nuove':'venice','Colonne di San Marco e San Todaro':'venice','Biblioteca Marciana':'venice',
 'Basilica di San Marco':'venice','One Times Square':'nyc','Shibuya 109':'tokyo','渋谷スクランブルスクエア':'tokyo','Main Arcade':'seattle','Seattle Great Wheel':'seattle'}
const cities=Object.fromEntries([...new Set(Object.values(homes))].map(c=>[c,load(c)]))
const solids=c=>{
 const out=[]
 for(let i=c.static[1],n=0;i<c.static.length;i+=16,n++)out.push({q:c.static.subarray(i,i+16),id:c.instances[n]})
 return out
}
let shown=0,told=0
for(const row of landmarks){
 const {name}=row,city=homes[name]
 assert(city,name+' has a city here');assert(row.given&&row.missing,name+' says what the map gives and what it lacks')
 const g=cities[city],here=landmarksIn(g).find(q=>q.name===name),map=survey(g)
 if(row.far&&!row.instead){
   // The boxes at its place wear what is known of it. Their neighbours do not.
   const s=street(city,city),own=g.far.rows.filter(q=>Math.hypot(q[0]-here.x,q[1]-here.z)<row.far&&!landmarksIn(g).some(r=>r.far&&r!==row&&r.name!==name&&Math.hypot(q[0]-r.x,q[1]-r.z)<r.far))
   const built=solids(buildCity(s,{...detailView(s),x:here.x+120,z:here.z,altitude:96})).map(q=>q.q),made=q=>q[3]===1?readWall(q[15]).substance:q[10]-200
   const at=q=>built.filter(o=>(o[3]===1||o[3]===22)&&Math.abs(o[0]-q[0])<.02&&Math.abs(o[2]-q[1])<.02&&Math.abs(o[1]+o[5]-(q[5]||o[1]+o[5]))<6)
   const seen=own.filter(q=>at(q).length);assert(seen.length>2,name+' has '+seen.length+' boxes')
   for(const q of seen)for(const o of at(q))assert.equal(substances[made(o)].name,row.known.material,name+' is built of something else')
 }
 if(row.far&&row.instead){
   // Seen from close by all of it is there, and the blocks of the map are gone.
   const s=street(city,city),mark=landmarksOf(g,s.seed,map).find(q=>q.name===name),all=solids(buildCity(s,{...detailView(s),x:here.x,z:here.z-40}))
   assert.equal(all.filter(q=>q.id===mark.seed).length,mark.sets.reduce((n,q)=>n+q.copies.length*q.solids.length,0),name+' is not whole')
   const blocks=g.far.rows.filter(q=>Math.hypot(q[0]-here.x,q[1]-here.z)<row.far&&q[5]>row.instead);assert(blocks.length>1,name+' is not on the map')
   for(const b of blocks)assert(!all.some(({q,id})=>id!==mark.seed&&(q[3]===1||q[3]===22)&&Math.hypot(q[0]-b[0],q[2]-b[1])<.1&&Math.abs(q[1]+q[5]-b[5])<.1),name+' stands there twice')
   // Its solids stand where the blocks are.
   for(const {x,z} of mark.sets.flatMap(q=>q.copies).map(([u,v])=>{const a=row.to*Math.PI/180;return {x:here.x+u*Math.cos(a)+v*Math.sin(a),z:here.z-u*Math.sin(a)+v*Math.cos(a)}}))assert(blocks.some(b=>Math.hypot(b[0]-x,b[1]-z)<1),name+' stands beside its place')
 }
 if(row.far)continue
 if(row.whole){
   // The map has a strip of 53.6 by 3.4 m and a height of 53 m. Published: 175
   // feet, 42 cabins. It is as high as that and does not leave its strip, but
   // for its legs, and is there from a street nearby and from far over the bay.
   const s=street(city,city),mark=landmarksOf(g,s.seed,map).find(q=>q.name===name),a=row.to*Math.PI/180
   assert(mark,name+' is not built')
   for(const [dist,altitude] of [[60,0],[300,64],[2400,384]]){
     const own=solids(buildCity(s,{...detailView(s),x:here.x-dist,z:here.z,altitude})).filter(q=>q.id===mark.seed).map(q=>q.q)
     assert(own.length>200,`${name} from ${dist} m has ${own.length} solids`)
     const high=Math.max(...own.map(q=>q[1]+extents(q)[1]));assert(Math.abs(high-53.3)<.3,`${name} from ${dist} m ends at ${high}`)
     const local=own.map(q=>({q,u:(q[0]-here.x)*Math.cos(a)-(q[2]-here.z)*Math.sin(a),v:(q[0]-here.x)*Math.sin(a)+(q[2]-here.z)*Math.cos(a),y:q[1]}))
     const cabins=local.filter(({q})=>q[10]===200+substances.findIndex(q=>q.name==='glass-tinted'))
     assert.equal(cabins.length,42,`${name} from ${dist} m has ${cabins.length} cabins`)
     for(const {q,u,v,y} of cabins)assert(Math.abs(v)<.01&&Math.abs(q[14])<1e-6&&Math.hypot(u,y-28.4)<24,'a cabin does not hang level between the rims')
     for(const {u,v,y,q} of local)if(Math.abs(v)<1.7&&y>8)assert(Math.abs(u)+Math.min(q[4],q[6])<26.8,'the wheel leaves the strip that it turns in')
     // It does not touch the pier. Its legs stand on it, on both sides.
     assert(Math.min(...cabins.map(({q,y})=>y-q[5]))>3,'a cabin touches the pier')
     const feet=local.filter(({q})=>q[3]===22&&q[1]-Math.abs(q[14])*q[5]<.5);assert.equal(feet.length,6);assert.equal(feet.filter(q=>q.v>4).length,3)
     shown+=own.length
   }
   assert.equal(whatStands(g,{point:[here.x,28,here.z],normal:[0,0,1],type:22,instance:mark.seed},s.seed).title,name)
   continue
 }
 const lots=map.lots.filter(q=>q.f.name===name&&Math.hypot(q.X-here.x,q.Z-here.z)<280)
 assert(lots.length,name+' is on the map')
 for(const lot of lots)for(const k in row.known)if(!lot.f.from.includes(k)&&lot.f.told?.includes(k)){assert.equal(known(lot.f,k),'from published descriptions');told++}
 // Where age and use lead to the wrong wall, the row names the right one. The
 // map dates one side of the Piazza by the day it was opened to visitors.
 if(row.known?.front)for(const lot of lots){assert.deepEqual([styles[lot.style],lot.pitch],row.known.front,name+' has another front');assert.equal(known(lot.f,'year'),'mapped')}
 if(!row.parts)continue
 const s=street(city,city),mark=landmarksOf(g,s.seed,map).find(q=>q.name===name)
 assert(!map.lots.some(q=>lotKey(s.seed,q)===mark.seed),'an ornament has an address of its own')
 // Seen from in front of it.
 const a=(row.to??0)*Math.PI/180,far=60,view={...detailView(s),x:here.x+Math.sin(a)*far,z:here.z+Math.cos(a)*far}
 const own=solids(buildCity(s,view)).filter(q=>q.id===mark.seed).map(q=>q.q)
 assert(own.length>=mark.solids.length,name+' has '+own.length+' solids')
 for(const q of own)assert(Math.hypot(q[0]-here.x,q[2]-here.z)<(row.instead||row.copies?.length>4?90:60))
 // A dark opening is before the wall that it opens, and nothing covers it.
 {
   const walls=solids(buildCity(s,view)).filter(({q})=>q[3]===1&&Math.hypot(q[0]-here.x,q[2]-here.z)<150).map(q=>q.q),dark=own.filter(q=>q[9]>=1&&q[10]===200+substances.findIndex(q=>q.name==='lime-render')&&(q[9]-1)%256<60)
   for(const q of dark){
     // Its front, 1 cm ahead: local +z is where the row looks.
     const l=q[6]+.01,x=q[0]+q[8]*l,z=q[2]+q[7]*l
     assert(!walls.some(o=>{const dx=x-o[0],dz=z-o[2];return Math.abs(q[1]-o[1])<o[5]&&Math.abs(dx*o[7]-dz*o[8])<o[4]&&Math.abs(dx*o[8]+dz*o[7])<o[6]}),`${name}: an opening is in the wall at ${x.toFixed(1)} ${z.toFixed(1)}`)
   }
   if(name==='Palazzo Ducale'){
     // Published: 17 and 18 arches below, two bays above each, seven windows on a side.
     const count=(list,y,h)=>list.filter(q=>Math.abs(q[1]-y)<.05&&Math.abs(q[5]-h)<.05).length
     assert.equal(count(dark,2.6,2.6),35);assert.equal(count(own.filter(q=>q[3]===22),10.2,1.8),70);assert.equal(count(dark,17.4,2.4),14)
     // From across the basin all of it is there with less detail.
     const whole=detailView(s),far=solids(buildCity(s,{...whole,x:here.x+60,z:here.z-160-whole.pixels/2.4})).filter(q=>q.id===mark.seed).map(q=>q.q)
     assert(far.length>100&&far.length<130,far.length+' solids from across the water');assert.equal(count(far,2.6,2.6),35);assert.equal(count(far,17.4,2.4),14)
     // Fronts are seen from beside. Straight above them the roofs are worth more.
     const over=solids(buildCity(s,{...whole,altitude:192,x:here.x,z:here.z})).filter(q=>q.id===mark.seed).length
     assert(over>100&&over<130,over+' solids of the fronts from above')
   }
 }
 shown+=own.length
 // The words of the market stand free above its one floor.
 if(name==='Main Arcade')for(const lot of lots)assert(lot.h<6.1,`the arcade of ${lot.h.toFixed(1)} m hides its sign`)
 if(name==='Shibuya 109'||name==='One Times Square'){
   // Signs hang before the wall, not in it.
   const boards=own.filter(q=>q[3]===6||q[10]===200+89)
   assert(boards.length>=5);for(const q of boards)assert(!houseAt(map,q[0],q[2]),name+': a sign hangs inside at '+q[0]+' '+q[2])
 }
}
// A new building is a new row.
{
 const lat=47.05,lon=8.31,m=meters(lat),[X,Y]=project(lat,lon),[south,east]=unproject(X+20/m,Y-30/m)
 landmarks.push({name:'Old Mill',place:[south,east],given:'its outline',missing:'the wheel',known:{material:'sandstone'},to:90,parts:'log 0 3 5.5 2.6 .5 2.6 oak o.7\nword 0 9 5.3 2 .5 .1 bronze =MILL'})
 const g=attach('mill',{version:2,lat,lon,roads:[],buildings:[[12,[15,25,25,25,25,35,15,35],0,null,null,{name:'Old Mill',use:'industrial'}],[8,[-40,20,-30,20,-30,30,-40,30],0,null,null,{name:'New Mill',use:'industrial'}]],
   water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[]}),s=street('mill','mill'),map=survey(g)
 const mark=landmarksOf(g,s.seed,map)[0],own=solids(buildCity(s)).filter(q=>q.id===mark.seed)
 assert(own.length>8);assert(own.every(({q})=>q[0]>24.9&&q[0]<27&&Math.abs(q[2]-30)<3),'it stands before its eastern wall')
 const [mill,other]=g.buildings.map(b=>b[5])
 assert.equal(known(mill,'material'),'from published descriptions');assert.notEqual(known(other,'material'),'from published descriptions')
 landmarks.pop()
}
{
 // The late sides of the Piazza and the library stand on arches as well, by age.
 const rows=skylineOf(cities.venice).filter(q=>['Procuratie Nuove','Biblioteca Marciana'].includes(q.mark?.name))
 assert(rows.length>3&&rows.every(q=>styles[q.like.style]==='station'),'a palace of 1640 has no arches')
}
console.log('landmarks: %d buildings, %d solids that the map does not have, %d facts from descriptions, a new one is a row',landmarks.length,shown,told)
