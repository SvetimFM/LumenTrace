// "Down to the metro" (dist/metro.js): it leads to an entrance that one can walk into, and
// where it puts somebody they stand on the floor of the station and can walk on from there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,buildCity,detailView} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {downsOf,stationsOf,footAt,toStation} from '../dist/platforms.js'
import {nearest,atMouth,inHall,onPlatform,depthAt,wishOf,say,adapted,lit} from '../dist/metro.js'
const {abs,hypot,sin,cos}=Math
const read=key=>attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url))))
const maps=Object.fromEntries(['paris','london','tokyo','nyc','seattle','venice'].map(k=>[k,read(k)]))
assert.deepEqual(downsOf(maps.venice),[],'Venice has no metro, and is offered none')
// Every city lays its stations out once, in the worker, when it is first built.
const took=Object.entries(maps).map(([key,g])=>{const t=performance.now();downsOf(g);return key+' '+(performance.now()-t).toFixed(0)+' ms'})
for(const [key,g] of Object.entries(maps))for(const s of downsOf(g)){
 for(const m of s.mouths){
  const p=atMouth(m,m.y),d=hypot(m.x-p.target[0],m.z-p.target[2])
  assert(((m.x-p.target[0])*sin(p.yaw)+(m.z-p.target[2])*cos(p.yaw))/d>.99&&p.pitch>0,key+' one looks down the stairs')
  assert.equal(depthAt([s],p.target),null)
 }
 assert.equal(depthAt([s],inHall(s).target).at,'hall')
 for(const side of [-1,1]){
  const p=onPlatform(s,side),u=toStation(s,p.target[0],p.target[2])[0]
  assert(abs(u)>s.edge+.5&&abs(u)<s.W-.3,key+' on the platform, not at its edge')
  const h=depthAt([s],p.target);assert.deepEqual([h.at,h.side],['platform',side])
 }
}
{
 const all=downsOf(maps.paris),m=all[0].mouths[0],scene={target:[m.x,1.6,m.z-1],yaw:0}
 assert.equal(nearest(all,scene).m.n,m.n);assert(nearest(all,scene,all[0].i).s.i!==all[0].i,'the next station is another one')
 assert.equal(nearest([],scene),null)
}
// In the real city: there is a floor under each of these places, and nothing in the way.
{
 const g=maps.paris,own=stationsOf(g)[0],s=downsOf(g)[0]
 for(const [what,p] of [['street',atMouth(s.mouths[0])],['hall',inHall(s)],['platform',onPlatform(s,1)],['other platform',onPlatform(s,-1)]]){
  const scene={key:'paris',type:6,seed:7,date:'2026-06-14',hour:10,time:0,pitch:0,lens:35,neon:1,people:.5,traffic:.5,...p}
  // Below the street the page knows the station already from the view above it.
  const city=buildCity(scene,detailView(scene),g)
  assert.equal(city.station?.i,own.i,what);assert.equal(city.downs.length,stationsOf(g).length)
  // The worker knows the view and no camera (recipe in dist/stream.js). What it builds has everything that a picture has.
  const {type,key,seed,signs,zone,date}=scene,blind=buildCity({type,key,seed,signs,zone,date},detailView(scene),g),many=c=>['downs','doorsteps','rooms','shops','spots','holes','houses','lamps'].map(k=>k+' '+(c[k]?.length??0)).join()
  assert.equal(many(blind),many(city),'the city of the worker lacks something')
  const grid=barriers(city.static,null,city.floor),y=p.target[1],foot=footAt(city.floor,p.target[0],p.target[2],y-1.25)
  assert(abs(y-foot-1.62)<.25,what+': eyes '+(y-foot).toFixed(2)+' m over the floor')
  let free=0
  for(let i=0;i<8;i++){
   const eye=[...p.target],a=i*Math.PI/4
   for(let n=0;n<12;n++)move(grid,eye,.05*sin(a),.05*cos(a),city)
   free+=hypot(eye[0]-p.target[0],eye[2]-p.target[2])>.5
  }
  assert(free>=6,what+': free to '+free+' of 8 sides')
 }
}
for(const [text,want] of [['take the metro','hall'],['subway','hall'],['ticket hall','hall'],['to the platform','platform'],['next station','next'],['leave the metro','out']])assert.equal(wishOf(text),want,text)
// The camera opens up below and has its own values again above, but for what somebody turned there.
{
 const s={auto:true,ev:.3,wb:5400},kept=adapted(s,true,null)
 assert(s.ev>2&&s.wb<4000);assert.equal(adapted(s,true,kept),kept)
 const t={...s,wb:4500}
 assert.equal(adapted(s,false,kept),null);assert.deepEqual([s.ev,s.wb],[.3,5400]);adapted(t,false,kept);assert.deepEqual([t.ev,t.wb],[.3,4500])
 const own={auto:false,ev:0,wb:5400};assert.equal(adapted(own,true,null),null);assert.equal(own.ev,0,'who sets the exposure keeps it')
}
// The stars put the lamps of the town out. A station has no other light: they are on below, and
// out again above. What somebody turned down stays.
{
 const s={neon:0,date:'2024-05-10',hour:23},dark=lit(s,true,null);assert.equal(s.neon,1,'a black station');assert(dark);lit(s,false,dark);assert.equal(s.neon,0)
 const evening={neon:1,date:'2024-05-11',hour:20};lit(evening,false,dark);assert.equal(evening.neon,1,'a dark town at sunset, after the stars and the metro')
 const own={neon:.4};assert.equal(lit(own,true,null),null);assert.equal(own.neon,.4);lit(own,false,null);assert.equal(own.neon,.4)
}
const asked=[],world=downs=>({city:()=>({downs}),feature:async(id,on)=>{asked.push([id,on])}})
assert.match(await say(world([]),{text:'metro'}),/No station/);assert.deepEqual(asked,[])
await say(world([{}]),{text:'metro'});assert.deepEqual(asked,[['metro',true]])
console.log('the metro is found from the street, and one stands freely in its hall and on both platforms; laid out in '+took.join(', '))
