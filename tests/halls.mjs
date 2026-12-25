// Public buildings have a door where the map has one, and behind it a hall that
// stands up: columns with closed arches between them, no wall of the parts of
// the building in the way, windows where the outside has them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey,partAt} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settleRooms,outOf} from '../dist/premises.js'
import {gates,isPublic,partsOf} from '../dist/gates.js'
import {hallOf,windowsOf,PITCH,CORNER} from '../dist/halls.js'
import {interiors,kindOf} from '../dist/interiors.js'
import {hulls} from '../dist/hull.js'
import {inside} from '../dist/mapdata.js'
const {abs,min,max,sin,cos,hypot,PI}=Math

// The painted windows of a church have the same rhythm on both sides.
const row=readFileSync('optics/facade.py','utf8').match(/\('church',[\s\S]*?\)\)/)[0]
assert.deepEqual([PITCH,CORNER],['pitch','corner'].map(k=>+row.match(new RegExp(k+'=([\\d.]+)'))[1]))

// Whether a point is in a solid of a hall, which is in the frame of its room.
const holds=([U,Y,V,type,w,h,l,turn,lean,,code],[u,y,v])=>{
 const c=cos(turn*PI/180),s=sin(turn*PI/180),C=cos(lean),S=sin(lean),du=u-U,dy=y-Y,dv=v-V
 // The solid leans over its own x, then turns.
 const x=du*c-dv*s,k=du*s+dv*c,b=dy*C+k*S,z=k*C-dy*S
 if(abs(x)>w||abs(b)>h||abs(z)>l)return false
 return type===22?hypot(x/w,z/l)<=1:type!==25||hulls.find(q=>q.id===code).cuts.every(q=>q[0]*x/w+q[1]*b/h+q[2]*z/l<=q[3]+1e-4&&-q[0]*x/w+q[1]*b/h+q[2]*z/l<=q[3]+1e-4)
}
let halls=0,arches=0,windows=0,mapped=0,at=0,opened=0,taken=0
const counts={},here={}
function stands(room,hall,name){
 const {a,b,d,top,door}=room
 halls++
 for(const q of hall.solids){
   const r=hypot(q[4],q[5],q[6])
   assert(q.slice(0,9).every(Number.isFinite)&&min(...q.slice(4,7))>0,name+' has a solid without a size')
   assert(q[1]-min(q[5],r)>-.02&&q[0]>a-.6&&q[0]<b+.6&&q[2]>-.2&&q[2]<d+.6&&q[1]<top+.7,name+': a part of the hall stands outside: '+q.slice(0,7).map(v=>v.toFixed(2)))
 }
 // Whoever comes in sees the way ahead, and gets past every column.
 for(const [u0,u1,v0] of hall.posts){
   assert(v0>1.2||u1<door.u-door.half-.3||u0>door.u+door.half+.3,name+': a column behind the door')
   assert(u0-a>.75||u0<=a,name+': nobody gets past a column')
 }
 if(!hall.middle)return
 // Between the arches and the roof of the aisle there is no hole.
 const {bay}=room.kind.hall,line=hall.posts.map(p=>(p[0]+p[1])/2).filter((u,i,all)=>u>(a+b)/2&&all.indexOf(u)===i)[0]
 const stones=hall.solids.filter(q=>q[3]===25&&abs(q[0]-line)<.05),near=hall.solids.filter(q=>abs(q[0]-line)<.4)
 assert(stones.length,name+' has no arches')
 const foot=min(...stones.map(q=>q[1]))
 for(let v=.6;v<d-.4;v+=.13){
   let shut=false
   for(let y=foot;y<hall.ceiling-.02;y+=.05){
     const full=near.some(q=>holds(q,[line,y,v]))
     assert(full||!shut,name+': a hole above the arch at '+v.toFixed(2)+' '+y.toFixed(2))
     shut||=full
   }
   assert(shut,name+': no arch at '+v.toFixed(2));arches++
 }
}

for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),shops=settleShops.kept(g,s.seed),{country}=shops,settled=settleRooms(g,s.seed,map,shops),entrances=g.things.entrance??[]
 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
 assert.equal(shops.every.length,shops.list.length+shops.gates.length)
 for(const q of shops.every.filter(q=>q.gate)){
   const name=[key,q.name,q.interior??kindOf(q,country)].join(' '),e=q.wall
   here[key]=(here[key]??0)+1
   // A frame has room on its wall, beside everything that is there already.
   assert(e.lot===q.lot&&q.lot.edges.includes(e)&&q.m-q.w-q.side>-.01&&q.m+q.w+q.side<e.l+.01,name+' is wider than its wall')
   // The door of a house is as high as doors are, that of a hall higher.
   assert(q.high<=q.lot.rise&&q.high>=(q.facts?.house?2.1:2.3),name+' has a strange height')
   for(const o of shops.every)if(o!==q&&o.wall===e&&o.over!=='plate'&&o.over!=='floor')assert(abs(o.m-q.m)>o.w+q.w-.01,name+' shares a front with '+o.name)
   assert(!/embass|ambassad|大使館|警察/i.test(q.name),name+' lets nobody in')
   const [x,z]=[q.X+q.nx*1.2,q.Z+q.nz*1.2]
   assert(!wet(x,z),name+' opens on water');const over=partAt(map,x,z);assert(!over||(over.house??over)!==(q.lot.house??q.lot),name+' opens into its own house')
   // Where somebody has mapped a door on this wall, it is that one.
   const every=entrances.map(([X,Z])=>[(X-e.x)*e.dx+(Z-e.z)*e.dz,abs((X-e.x)*e.nx+(Z-e.z)*e.nz)]).filter(([,o])=>o<.9),own=every.filter(([v])=>v>1.6&&v<e.l-1.6)
   // A house has its own door elsewhere where a shop or a passage is around the mapped one.
   const fronts=shops.every.filter(o=>o!==q&&o.wall===e&&o.over!=='plate'&&o.over!=='floor'),free=([v])=>!q.facts?.house||fronts.every(o=>abs(o.m-v)>o.w+(o.side??0)+.96)&&!(e.gaps??[]).some(p=>v>p[0]-1&&v<p[1]+1)
   if(own.some(free)&&!shops.list.includes(q)&&q.kind!=='subway_entrance'){mapped++;if(every.some(([v])=>abs(v-q.m)<max(.6,q.w-1)))at++}
 }
 for(const lot of settled.fronts.keys())for(const room of settled.of(lot)){
   const hall=hallOf(room),name=[key,room.q.name,room.q.interior].join(' ')
   if(!hall)continue
   counts[room.q.interior]=(counts[room.q.interior]??0)+1
   stands(room,hall,name)
   const {q}=room,within=(x,z)=>[-q.nz*(x-q.X)+q.nx*(z-q.Z),-(q.nx*(x-q.X)+q.nz*(z-q.Z))]
   if(room.kind.hall.glass)for(const [side,v,sill,foot] of windowsOf(room,hall,map,within)){
     windows++
     assert(foot>sill&&foot+.6<hall.ceiling+.4,name+' has a window in its roof')
     // Light comes through it from the open.
     const {a,b,d}=room,[x,z]=side==='back'?outOf(q,v,d+1.3):outOf(q,side==='left'?a-1.3:b+1.3,v)
     assert(!partsOf(map,lot).some(p=>inside(x,z,p.p)),name+' has a window to the inside at '+side+' '+v.toFixed(1))
   }
 }
 // Nothing of the building stands in its nave: from the door to the altar and
 // in every aisle there is no wall of the map.
 const naves=[...settled.fronts.keys()].flatMap(lot=>settled.of(lot)).filter(r=>r.q.gate?.whole&&r.through.length&&!r.q.blocked&&hypot(r.q.X,r.q.Z)<290).slice(0,2)
 for(const room of naves){
   const {q,a,b,d,top}=room,[from,to]=interiors[q.interior].hours,[x,z]=outOf(q,room.door.u,-3),city=buildCity({...s,target:[x,1.6,z],date:'2026-06-17',hour:(from+to)/2%24}),A=city.static
   assert(city.rooms.find(r=>r.seed===q.seed)?.open,key+' '+q.name+' is not built')
   opened++;taken+=room.through.length
   for(let k=A[1];k<A.length;k+=16)if(A[k+3]===1&&A[k+1]-A[k+5]<top-.3)for(let t=-1;t<=1;t+=.1){
     const X=A[k]+A[k+7]*A[k+4]*t,Z=A[k+2]-A[k+8]*A[k+4]*t,u=-q.nz*(X-q.X)+q.nx*(Z-q.Z),v=-(q.nx*(X-q.X)+q.nz*(Z-q.Z))
     assert(!(u>a+.15&&u<b-.15&&v>.3&&v<d-.15),key+' '+q.name+': a wall stands in the nave at '+u.toFixed(1)+' '+v.toFixed(1))
   }
 }
}
assert(here.venice>=20&&here.tokyo>=40&&min(...Object.values(here))>=15,JSON.stringify(here))
assert(counts['church.it']>=12&&counts.station>=8&&counts.church>=4,JSON.stringify(counts))
assert.equal(at,mapped,'a public door is not where the map has one')
assert(opened>=2&&taken>=20,`only ${opened} naves go through ${taken} walls between the parts of their building`)

// One more building is a word of a table, one more hall a row.
assert(isPublic('church')&&!isPublic('garage'))
const vault={hall:{bay:4,arch:'round',roof:'vault'}},room={a:-7,b:7,d:22,top:12,door:{u:0,half:.9},kind:vault}
stands(room,hallOf(room),'a hall from data alone')
assert(hallOf(room).posts.length>=6)
assert.equal(hallOf({...room,kind:{hall:{roof:'beams',aisles:false,bay:3}}}).posts.length,0)
assert.equal(hallOf({...room,kind:{}}),null)
// The frame of a house door belongs to the wall and has no row (dist/shops.js).
for(const [name,g] of Object.entries(gates))assert(g.half>.6&&g.over&&(g.over!=='portal'||g.leaf&&(g.row||name==='house')),name)
console.log(`halls: ${Object.values(here).reduce((a,b)=>a+b)} public doors, ${at} of ${mapped} where the map has one; ${halls} halls (${Object.entries(counts).map(([k,n])=>n+' '+k).join(', ')}), closed over ${arches} places of their arches, ${windows} windows to the open, ${taken} walls taken out of ${opened} naves`)
