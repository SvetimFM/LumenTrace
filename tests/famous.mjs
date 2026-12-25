// The files of dist/landmarks/ in the city: loaded only where they can be seen, at
// their true place and height, with fewer solids from afar, and the map draws none of
// what they draw. The lists are those that the files make.
//   node tests/famous.mjs
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {attach,buildCity,detailView,street} from '../dist/streets.js'
import {famous} from '../dist/landmark-index.js'
import {famousIn,fileOf,covers,coversPoint,fetchFamous,openSight} from '../dist/famous.js'
import {survey,lotKey} from '../dist/fabric.js'
import {whatStands} from '../dist/gazetteer.js'
import {support} from '../dist/solid-outline.js'
import {notes} from '../dist/landmark-notes.js'
import {lists} from '../optics/landmarks.mjs'
for(const [name,text] of Object.entries(await lists()))assert.equal(readFileSync(new URL('../dist/'+name,import.meta.url),'utf8'),text,'dist/'+name+' is old. Run node optics/landmarks.mjs')
const solids=c=>Array.from({length:c.instances.length},(_,n)=>({q:c.static.subarray(c.static[1]+16*n,c.static[1]+16*n+16),id:c.instances[n]}))
const load=city=>attach(city,JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url))))
const only=process.argv[2]?.split(',')
const seeds=famous.map(q=>famousIn({lat:q.at[0],lon:q.at[1]}).find(r=>r.id===q.id).seed)
assert.equal(new Set(seeds).size,famous.length,'two buildings share a number')
for(const {id} of famous)assert(existsSync(new URL(`../dist/cards/landmarks/${id}.jpg`,import.meta.url)),id+' has no picture for Explore')
for(const {id} of famous)assert(notes[id]?.length>40&&notes[id].length<190,id+' has nothing to tell whoever touches it')
let seen=0,gone=0
for(const [city,id,dist] of [['paris','eiffel-tower',420],['london','elizabeth-tower',90],['nyc','empire-state-building',700],['seattle','space-needle',300]]){
 const q=famous.find(q=>q.id===id)
 if(!q||only&&!only.includes(city))continue
 const g=load(city),s=street(city,city),mark=famousIn(g).find(q=>q.id===id),a=mark.to*Math.PI/180
 assert(mark,id+' does not stand in '+city)
 const map=survey(g),x=mark.x+dist*Math.sin(a),z=mark.z+dist*Math.cos(a),view={...detailView(s),x,z,altitude:64},near=buildCity(s,view),all=solids(near),own=all.filter(p=>p.id===mark.seed).map(p=>p.q)
 assert(own.length>100,`${id} has ${own.length} solids from ${dist} m`);seen+=own.length
 const top=Math.max(...own.map(p=>p[3]===21?Math.max(p[1],p[5],p[12]):p[1]+support(p,[0,1,0])));assert(Math.abs(top-mark.high)<.02*mark.high+.5,`${id} ends at ${top}`)
 for(const p of own)if(p[3]!==21)assert(Math.hypot(p[0]-mark.x,p[2]-mark.z)<200,'a solid of it stands elsewhere')
 // The map keeps its outline, and nobody sees its blocks.
 const lots=map.lots.filter(lot=>covers(g,lot)===mark),keys=new Set(lots.map(lot=>lotKey(s.seed,lot)))
 assert(lots.length+(g.far?.rows??[]).filter(r=>coversPoint(g,r[0],r[1])===mark).length>0,'the map has nothing where '+id+' stands')
 assert(!all.some(p=>keys.has(p.id)),'the map draws '+id+' as well')
 for(const r of g.far?.rows??[])if(coversPoint(g,r[0],r[1])===mark){gone++;assert(!all.some(({q,id})=>id!==mark.seed&&(q[3]===1||q[3]===22)&&Math.hypot(q[0]-r[0],q[2]-r[1])<.1),'a block of the wider city stands in '+id)}
 gone+=lots.length
 const card=whatStands(g,{point:[mark.x,20,mark.z],normal:[0,0,1],type:7,instance:mark.seed},s.seed)
 assert.equal(card.title,fileOf(mark).name);assert(card.note.startsWith(notes[id]))
}
{
 // No tree is made up on the way from where people stand to look at it.
 const q=famous.find(q=>q.id==='eiffel-tower'),g={lat:q.at[0],lon:q.at[1]},c=Math.cos(q.to*Math.PI/180),n=Math.sin(q.to*Math.PI/180),at=(u,v)=>[u*c+v*n,v*c-u*n],[u,v]=q.eye
 for(const k of [.2,.6,.95])assert(openSight(g,...at(k*u,k*v)),'a tree may grow in the view')
 assert(openSight(g,0,0));assert(!openSight(g,...at(0,300))&&!openSight(g,...at(u+90,v))&&!openSight(g,...at(1.2*u,1.2*v)),'the park has lost its trees')
}
{
 // Some maps draw a wing outside of the foot. Where the file says so it gives way as well,
 // and a neighbour that begins at the wall of another building stays.
 for(const [id,gone] of [['us-capitol',true],['eiffel-tower',false]]){
   const q=famous.find(q=>q.id===id);if(!q)continue
   const g={lat:q.at[0],lon:q.at[1]},mark=famousIn(g).find(r=>r.id===id),a=mark.to*Math.PI/180,edge=q.foot.p?Math.max(...q.foot.p.map(p=>p[1])):q.foot.l/2,v=edge+7,X=mark.x+v*Math.sin(a),Z=mark.z+v*Math.cos(a)
   assert.equal(covers(g,{X,Z,p:[X-6,Z-6,X+6,Z-6,X+6,Z+6,X-6,Z+6]})?.id===id,gone,id+(gone?' stands among parts of the map':' takes a neighbour away'))
 }
}
{
 // Nothing is loaded where nothing can be seen, and a file that does not come is no error.
 assert.equal(famousIn({lat:-47.3,lon:-120.1}).length,0)
 const warn=console.warn;let said=0;console.warn=()=>said++
 famous.push({id:'no-such-tower',at:[-47.3,-120.1],to:0,high:90,foot:{r:9}})
 await fetchFamous({lat:-47.3,lon:-120.1});assert.equal(said,1)
 famous.pop();console.warn=warn
}
console.log(`famous: ${famous.length} files, ${seen} solids of them in the cities, ${gone} blocks of the map gave way`)
