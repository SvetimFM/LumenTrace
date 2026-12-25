// A map travels to the worker once. What the worker has found out about it is
// still there for the next view, and a map that it has dropped is sent again.
// None of it may show: a walk, another seed or another season on the way there
// must not change a single solid of what a fresh session sees.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'

const letters=[]
globalThis.self={}
globalThis.Worker=class{
 postMessage(letter){
   const there=structuredClone(letter)
   letters.push({map:letter.job.map,whole:!!letter.job.g,bytes:JSON.stringify(letter.job.g??null).length})
   // As in a browser, an answer comes later.
   queueMicrotask(()=>{
     globalThis.postMessage=(value,transfer=[])=>{const back=structuredClone(value,{transfer});queueMicrotask(()=>this.onmessage({data:back}))}
     self.onmessage({data:there})
   })
 }
}
await import('../dist/district-worker.js')
const {street,attach,buildCity,detailView,moving}=await import('../dist/streets.js'),{mesh}=await import('../dist/stream.js')
const names=['paris','venice','seattle','nyc'],scenes=names.map(key=>{
 const g=attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 return {g,s:Object.assign(street(key,key,'2026-06-14',14),{people:0,traffic:0})}
})
const same=(a,b)=>a.length===b.length&&Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength))
const views=s=>[s,{...s,target:[s.target[0]+50,s.target[1],s.target[2]]},{...s,target:[s.target[0]+50,140,s.target[2]]}]
const ask=async({g,s},view)=>{const from=letters.length,city=await mesh(s,g,detailView(view));return {city,letters:letters.slice(from)}}

const paris=scenes[0],alone=views(paris.s).map(v=>buildCity(paris.s,detailView(v)).static)
for(const [i,v] of views(paris.s).entries()){
 const {city,letters}=await ask(paris,v)
 assert.deepEqual(letters.map(q=>q.whole),[i===0],`view ${i} of one city: the map travels with the first`)
 assert(same(city.static,alone[i]),`view ${i} is the same as without a worker`)
}
// Two views at once, before the first has been answered.
const [a,b]=await Promise.all([ask(scenes[1],scenes[1].s),mesh(scenes[1].s,scenes[1].g,detailView(views(scenes[1].s)[1]))])
assert(a.city.static.length&&b.static.length);assert.equal(letters.slice(3).filter(q=>q.whole).length,1)
// The worker keeps three. The first city must give way to the fourth, and
// nobody who comes back to it notices.
for(const q of scenes.slice(2))assert.deepEqual((await ask(q,q.s)).letters.map(l=>l.whole),[true])
const back=await ask(paris,paris.s)
assert.deepEqual(back.letters.map(q=>q.whole),[false,true],'a dropped map is asked for')
assert(same(back.city.static,alone[0]))
assert.deepEqual((await ask(paris,views(paris.s)[1])).letters.map(q=>q.whole),[false],'and is there again')
// Another map with the same content is another map.
const twin=attach('paris',structuredClone(paris.g))
assert.deepEqual((await ask({g:twin,s:paris.s},paris.s)).letters.map(q=>q.whole),[true])
const once=letters.find(q=>q.whole).bytes

const walk=[{},{east:190,north:-150},{east:-160,north:120,up:150},{seed:9413},{seed:9413,east:-160,north:120},{date:'2026-12-21'}]
const look=(key,{east=0,north=0,up=0,seed=8322,date='2026-06-14'})=>{
 const s=Object.assign(street(key,key,date,14),{seed})
 s.target=[s.target[0]+east,s.target[1]+up,s.target[2]+north]
 const city=buildCity(s,detailView(s)),live=moving(s,city)
 return {solids:city.static,instances:city.instances,walls:city.boundaries,people:live,standing:Float32Array.from(city.population,a=>a.car?0:a.ground(a.x,a.z))}
}
let looks=0,people=0
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const raw=read('dist/locations/'+key+'.json')
 attach(key,JSON.parse(raw))
 const seen=walk.map(stop=>look(key,stop)),home=look(key,walk[0])
 for(const [i,stop] of walk.entries()){
   if(i)attach(key,JSON.parse(raw))
   const fresh=i?look(key,stop):home
   for(const part in fresh)assert(same(fresh[part],seen[i][part]),`${key}, stop ${i} of the walk: other ${part} than in a fresh session`)
   looks++;people+=fresh.standing.filter(v=>v>.05).length
 }
 assert(!same(seen[0].solids,seen[3].solids)&&!same(seen[0].solids,seen[1].solids),key+': the stops of the walk are not one and the same')
}
assert(people>1000)
// Another hour at one place does not look around again, and a long walk does
// not fill the memory.
{
 const {lookAround}=await import('../dist/sightline.js'),{survey}=await import('../dist/fabric.js')
 const g=attach('paris',JSON.parse(read('dist/locations/paris.json'))),at=k=>lookAround(survey(g),{x:48*k,z:0,altitude:0,pixels:1024},g),first=at(0)
 assert.equal(at(0),first,'looks around twice from one place')
 for(let k=1;k<=9;k++)at(k)
 const again=at(0)
 assert.notEqual(again,first,'every view of a walk is kept')
 assert.deepEqual(again.size,first.size)
}
console.log(`resident maps: ${letters.length} letters for ${letters.length-1} views, ${letters.filter(q=>q.whole).length} with a map of ${(once/1e6).toFixed(1)} MB. ${looks} looks alike in a walk and in a fresh session, ${people} people on kerbs`)
