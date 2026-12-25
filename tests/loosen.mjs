// What a hand can take out of a street: found by the solid that somebody points at, named
// the same from everywhere, drawn again where it stood, and gone for every ray, for whoever
// wants to sit on it and for whoever walks past.
//   node tests/loosen.mjs                        every row of the table, in a second or two
//   node tests/loosen.mjs paris tokyo venice     whole streets
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,tree} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {moveSolid,frameFrom,extents} from '../dist/solids.js'
import {barriers} from '../dist/walk.js'
import {edition,changedSince,gone} from '../dist/hidden.js'
import {looseAt,loosenNear,looseSolids,looseLabel,readKey,agree,hide,show,maker} from '../dist/loosen.js'
import {kinds,parse,placeThings} from '../dist/things.js'
import {massOf} from '../dist/mass.js'
const {abs,cos,sin,hypot,max,atan2,asin}=Math
const wasm=new WebAssembly.Module(read('dist/lens.wasm')),atlas=read('dist/type.bin'),cam=engine(wasm),far=engine(wasm)
const wordsOf=(city,i)=>city.static.slice(i,i+16)
// What stands there, sorted, so that the order of drawing does not matter.
const same=(got,want,what)=>{
 assert.equal(got.length,want.length,what)
 got.forEach((a,k)=>{for(let j=0;j<16;j++)if(j!==12&&j!==13)assert(abs(a[j]-want[k][j])<1e-4*max(1,abs(want[k][j])/50),what+', solid '+k+', word '+j+': '+a[j]+' for '+want[k][j])})
}
const set=(p,A=p.solids)=>A.map(a=>moveSolid([...a],0,frameFrom(p.turn),...p.at))
// Looks from a place straight at another, through the middle of a small picture.
function look(engines,s,city,from,to){
 const d=to.map((v,k)=>v-from[k]),l=hypot(...d)
 const params=pack({...s,target:from,yaw:atan2(d[0],d[2]),pitch:asin(max(-1,Math.min(1,-d[1]/l))),lens:100,distance:0,shutter:0})
 return engines.map(e=>{e.set(params);return e.pick(50,50,100,100,true)})
}
// Every row of the table, three of each beside one another, drawn by those who draw the
// city. One is stretched and painted, and the distance gives them all levels of detail.
function everyRow(){
 const list=[],names=Object.keys(kinds)
 names.forEach((name,i)=>{
   const row=parse(kinds[name])
   for(const n of [0,1,2])list.push({kind:name,f:n===1?{colour:0x3a6f8c}:{},row,x:12*(i%20)-120+3*n,z:12*Math.floor(i/20)+4*n-60,yaw:.7*i+n,high:row.high*(n===1?1.1:1),su:n===1?1.2:1,sv:1,copies:n===2&&(row.repeat||row.across)?3:1,seed:1e6+31*i+n})
 })
 {
   const A=Object.assign([],{loose:[]}),instances=[]
   const box=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>{A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])}
   placeThings(A,box,{},{lat:48.85,lon:2.35},{x:0,z:0,pixels:6000,altitude:0,rooms:{x:0,z:0}},list,null,1e6,[],{},()=>false,1e6)
   const city={static:tree(A,0,true,null,instances),instances,loose:A.loose},before=city.static.slice()
   const all=loosenNear(city,{},[0,0,0],1e3),keys=new Set(all.map(p=>p.key))
   assert.equal(keys.size,all.length);assert(all.length>200)
   const levels={},stay={},astray={}
   for(const q of A.loose)levels[q.level]=(levels[q.level]??0)+1
   // Everything of a row is one of its pieces, whether it can be moved or not.
   const known=new Set(),lines=new Map(A.loose.map(q=>[q.id,q]))
   for(let i=0;i<instances.length;i++){
     const k=city.static[1]+16*i
     if(known.has(k))continue
     const p=looseAt(city,{},k),q=lines.get(instances[i])
     if(!p){if(!kinds[q.row].basin)(astray[q.row]??=[]).push(k);continue}
     for(const j of p.solidIndices)known.add(j)
     if(!p.movable){assert(/^(It|They) .{8,}/.test(p.why));(stay[p.why]??=new Set()).add(q.row);continue}
     same(set(p),p.solidIndices.map(i=>wordsOf(city,i)),p.key)
     same(set(p,looseSolids(p.key,p.level)),p.solidIndices.map(i=>wordsOf(city,i)),p.key+' from its key')
     const m=massOf(p.solids).mass
     labels.set(p.label,(labels.get(p.label)??new Set()).add(q.row))
     if(m>90)heavy.set(q.row,max(m,heavy.get(q.row)??0))
   }
   assert.deepEqual(Object.entries(astray).map(([n,k])=>n+' '+k.length+' '+[...wordsOf(city,k[0])].map(v=>+v.toFixed(3))),[],'solids of no piece')
   const some={...city,...{}},gone0=all.filter((p,i)=>i%3===0),want={loosened:gone0.map(p=>p.key).sort()}
   assert(agree(some,want));assert(gone0.every(p=>p.solidIndices.every(i=>gone(city.static,i))));assert(agree(some,{}));assert.deepEqual(city.static,before)
   console.log('levels '+JSON.stringify(levels)+': '+A.length+' solids, '+A.loose.length+' things, '+all.length+' pieces to take')
   for(const [w,names] of Object.entries(stay))console.log('  '+w+': '+[...names].join(', '))
 }
 assert.deepEqual([...heavy].map(([k,m])=>k+' '+m.toFixed(0)),[],'nobody lifts more than 90 kg')
 console.log('to take: '+[...labels].map(([k,rows])=>k+' ('+[...rows].join(' ')+')').join(', '))
}
const heavy=new Map(),labels=new Map()
if(!process.argv[2])everyRow()
for(const key of process.argv.slice(2)){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key);buildCity(s)
 // To where most of it stands: a terrace, a row of bicycles, a stall.
 const about=loosenNear(buildCity(s),s,s.target,300),busy=p=>about.filter(q=>hypot(q.at[0]-p.at[0],q.at[2]-p.at[2])<15).length
 const [best]=about.map(p=>[p,busy(p)]).sort((a,b)=>b[1]-a[1])[0]
 s.target=[best.at[0]+3,best.at[1]+1.7,best.at[2]+3]
 const city=buildCity(s),plain=city.static.slice(),middle=s.target
 const all=loosenNear(city,s,middle,60),keys=all.map(p=>p.key),count={}
 for(const p of all)count[p.label]=(count[p.label]??0)+1
 console.log(key+': '+all.length+' things to take within 60 m: '+Object.entries(count).sort((a,b)=>b[1]-a[1]).map(([k,n])=>n+' '+k).join(', '))
 assert(all.length>30);assert.equal(new Set(keys).size,keys.length,'every key once')
 assert.equal(edition(city.static),0,'looking changes nothing')

 // From another place, looking elsewhere, with another level of detail; and after a clone.
 const other=buildCity({...s,target:[middle[0]+18,middle[1]+4,middle[2]+22],yaw:s.yaw+2,lens:80})
 const twin=new Map(loosenNear(structuredClone(other),s,middle,60).map(p=>[p.key,p]))
 let shared=0
 for(const p of all){
   const q=twin.get(p.key)
   if(!q)continue
   shared++;assert(p.at.every((v,k)=>abs(v-q.at[k])<1e-3),p.key+' stands where it stood');assert.equal(p.label,q.label)
 }
 // What one view leaves out for its distance the other may show, and the reverse.
 const near=p=>hypot(p.at[0]-middle[0],p.at[2]-middle[2])<14
 const lost=all.filter(p=>near(p)&&!twin.has(p.key))
 console.log('  '+shared+' of them from the other place too, '+lost.length+' of the near ones not')
 assert(shared>.8*Math.min(all.length,twin.size));assert.equal(lost.length,0,lost.slice(0,4).map(p=>p.key).join(' '))

 // The drawing stands where the solids were, from the pick and from the key alone.
 let most=0
 for(const p of all){
   same(set(p),p.solidIndices.map(i=>wordsOf(city,i)),p.key)
   const again=set(p,looseSolids(p.key,p.level))
   for(const a of set(p))assert(again.some(b=>b.every((v,k)=>abs(v-a[k])<1e-9)),p.key+' from its key')
   assert.equal(again.length,p.solidIndices.length,p.key+' whole: '+again.length+' drawn, '+p.solidIndices.length+' in the tree')
   assert.equal(looseLabel(p.key),p.label);assert(maker.build({what:p.what},{level:2}).length>=1)
   most=max(most,massOf(p.solids).mass)
   for(const i of p.solidIndices)if(i===p.solidIndices[0]){const q=looseAt(city,s,i);assert.equal(q?.key,p.key);assert(q.movable)}
 }
 console.log('  the heaviest of them '+most.toFixed(0)+' kg')

 // Taken all at once, nothing of any of them is left in the tree, under whatever address.
 const cells=new Map(),cell=w=>w.slice(0,3).map(v=>Math.round(v*50)).join()
 for(const p of all){assert(p.key.length<80);for(const i of p.solidIndices){const w=wordsOf(city,i);cells.set(cell(w)+'|'+w[3],[p.key,w])}}
 assert(agree(city,{loosened:keys.slice().sort()}))
 for(let i=city.static[1];i<city.static.length;i+=16){const w=wordsOf(city,i),c=cells.get(cell(w)+'|'+w[3]);if(c)assert(c[1].slice(4,7).some((v,k)=>abs(v-w[4+k])>.01),c[0]+' has a twin that stays')}
 assert(agree(city,s));assert.deepEqual(city.static,plain)

 // Rays. One engine has the city of before and is told of the changes, as a worker is; the
 // other gets the city as it is.
 const dynamic=null
 for(const e of [cam,far]){e.upload(city.static,dynamic,atlas)}
 const tried=all.filter((p,i)=>i%Math.ceil(all.length/60)===0&&p.solids.length)
 const rays=[]
 let met=0,told=0
 for(const p of tried){
   // Down onto the middle of its largest solid, a little from the side.
   const i=p.solidIndices.reduce((a,b)=>{const e=i=>{const x=extents(wordsOf(city,i));return x[0]*x[2]};return e(b)>e(a)?b:a}),q=wordsOf(city,i),e=extents(q)
   const from=[q[0]+.05,q[1]+e[1]+.3,q[2]+.04],to=[...q.slice(0,3)],[a]=look([cam],s,city,from,to)
   const at=a.slice(2,5),b=set(p).some(w=>{const x=extents(w);return [0,1,2].every(k=>abs(at[k]-w[k])<x[k]+.004)})
   // What the picture says it met is what is found: by the solid, and by the place alone.
   if(b){rays.push({p,from,to,way:hypot(...at.map((v,k)=>v-from[k]))});met+=looseAt(city,s,a)?.key===p.key;told+=looseAt(city,s,Object.assign([...a],{instance:a.instance}))?.key===p.key}
 }
 console.log('  '+rays.length+' of '+tried.length+' met by a ray from above, '+met+' named by the solid, '+told+' by the address')
 assert(met>=.9*rays.length)
 assert(rays.length>.6*tried.length)
 const taken={...s,loosened:rays.map(r=>r.p.key).sort()},before=edition(city.static)
 const chairs=rays.filter(r=>kinds[readKey(r.p.key).row]?.seats).length,first={spots:city.spots,boundaries:city.boundaries,parked:city.plan?.parked,walls:barriers(city.static,s.ground,city.floor)}
 assert.equal(agree(city,taken),true);assert.equal(agree(city,taken),false,'once is enough')
 cam.upload(city.static.slice(),dynamic,atlas)
 far.rewrite(changedSince(city.static,before).map(k=>[k,wordsOf(city,k)]))
 for(const {p,from,to,way} of rays){
   const hits=look([cam,far],s,city,from,to)
   assert.deepEqual([...hits[0]],[...hits[1]],'told and uploaded are the same')
   // What the ray meets now lies behind it, and is something else.
   const l=hypot(...hits[1].slice(2,5).map((v,k)=>v-from[k]))
   assert(!p.solidIndices.includes(hits[1].solid),p.key+' is still met');assert(l>=way-1e-4,p.key+': '+l+' is nearer than '+way)
   assert(p.solidIndices.every(i=>gone(city.static,i)))
   assert.equal(looseAt(city,taken,p.solidIndices[0]),null)
 }
 assert(!loosenNear(city,taken,middle,60).some(p=>taken.loosened.includes(p.key)))
 // Seats and what one walks around.
 for(const {p} of rays){
   const q=readKey(p.key),seats=q.row&&kinds[q.row].seats
   if(seats&&/chair|stool/i.test(p.label))assert(!city.spots.some(t=>hypot(t.x-p.at[0],t.z-p.at[2])<.1&&t.act==='sit'),'nobody sits on '+p.key)
   if(q.car!=null)assert(!city.plan.parked.some(t=>hypot(t.x-p.at[0],t.z-p.at[2])<1e-3))
 }
 console.log('  taken '+rays.length+' ('+chairs+' with seats): spots '+first.spots?.length+' -> '+city.spots?.length+', outlines '+first.boundaries?.length/6+' -> '+city.boundaries?.length/6+', parked '+first.parked?.length+' -> '+city.plan?.parked?.length)

 // Built again the city leaves them out, and an undo brings everything back.
 const anew=buildCity(taken)
 for(const {p} of rays)assert(p.solidIndices.every(i=>gone(anew.static,i)),p.key+' is not built')
 assert.deepEqual(anew.static,city.static);assert.equal(anew.spots.length,city.spots.length)
 const clone=structuredClone(anew)
 for(const c of [city,clone]){
   assert.equal(agree(c,s),true);assert.deepEqual(c.static,plain,'as it was, to the bit')
   assert.equal(c.spots.length,first.spots.length);assert.equal(c.boundaries.length,first.boundaries.length);assert.equal(c.plan?.parked?.length,first.parked?.length)
 }
 // By hand, one thing at a time.
 const [one]=all
 assert(hide(city,one.solidIndices));assert(!hide(city,one.solidIndices));assert(show(city,one.solidIndices));assert.deepEqual(city.static,plain)
 // An old link names what is not there any more.
 assert.equal(agree(city,{loosened:['zz~nothing','','1~seating~99.zz']}),false)
}
console.log('loosen: ok, processor '+(process.cpuUsage().user/1e6).toFixed(1)+' s')
