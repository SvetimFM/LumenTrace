// "Down to the metro" (dist/metro.js): it leads to an entrance that one can walk into, and
// where it puts somebody they stand on the floor of the station and can walk on from there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {downsOf,stationsOf,footAt,toStation} from '../dist/platforms.js'
import {nearest,atMouth,inHall,onPlatform,depthAt,wishOf,say,adapted} from '../dist/metro.js'
import {lampsFor} from '../dist/shelter.js'
import {sceneFrame} from '../dist/scene-frame.js'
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
// The stars put the lamps of the town out. A station has no other light: they burn below, come on
// step by step for whoever walks down, and the street stays dark. Nothing in the scene is changed.
{
 const g=maps.paris,s=downsOf(g)[0],m=s.mouths[0],town={downs:[s],rooms:[]},at=target=>lampsFor({neon:0,target},town)
 assert.equal(at(atMouth(m,m.y).target),0,'a lit town under the stars')
 for(const p of [inHall(s),onPlatform(s,1),onPlatform(s,-1)])assert.equal(at(p.target),1,'a black station')
 let last=0
 for(let y=1.6;y>-1.5;y-=.2){const now=at([m.x,(m.y??0)+y,m.z]);assert(now>=last&&now-last<.12,'the lamps jump on the stairs: '+last+' to '+now);last=now}
 assert.equal(last,1)
 assert.equal(lampsFor({neon:.4,target:onPlatform(s,1).target},town),1);assert.equal(lampsFor({neon:2,target:onPlatform(s,1).target},town),2,'more light stays more')
 assert.equal(lampsFor({neon:0,target:[0,1.6,0]},null),0)
 // What the rays are given, on the platform and in the street above it.
 const scene=neon=>({...street('paris','paris','2024-05-10',23),neon,...onPlatform(s,1)}),city=buildCity(scene(1)),packet=(neon,more)=>sceneFrame({...scene(neon),...more},{city,quick:true,aspect:1.5}).params
 const below=packet(0),lit=packet(1)
 assert.equal(below[52],1);assert(below[53]>8&&below[53]===lit[53],'lamps on the platform: '+below[53])
 assert.equal(packet(0,atMouth(m,m.y))[52],0,'the street is lit under the stars')
}
const asked=[],world=downs=>({city:()=>({downs}),feature:async(id,on)=>{asked.push([id,on])}})
assert.match(await say(world([]),{text:'metro'}),/No station/);assert.deepEqual(asked,[])
await say(world([{}]),{text:'metro'});assert.deepEqual(asked,[['metro',true]])
console.log('the metro is found from the street, and one stands freely in its hall and on both platforms; laid out in '+took.join(', '))
