// "Go inside" (dist/indoors.js) without a city: which door it takes, on which storey and
// side somebody is, and where it puts them. tests/upstairs.mjs goes there in real houses.
import assert from 'node:assert/strict'
import {nextDoor,before,inHall,atFlat,inRoom,offers,onRoof,houseAt,wishOf,say,relit,outdoors} from '../dist/indoors.js'
import {lampsFor} from '../dist/shelter.js'
import {buttonOf,ride,paceOf} from '../dist/lift.js'
import {roomId} from '../dist/storeys.js'
import {within} from '../dist/premises.js'
const {abs,hypot,sin,cos,PI}=Math
// A house whose front looks south (nz -1), with flats on both sides of its stairs.
const hall={i:7,X:20,Z:10,nx:0,nz:-1,a:-1.3,b:1.3,d:9,y:.05,open:true,door:{u:0},up:{A:-6,B:5.5,D:11,c0:4,n:4,lift:null,floors:[.05,3.2,6.4,9.6,12.8],ring:[14,10,26,10,26,21,14,21]}}
const local=p=>within(hall,p.target[0],p.target[2]),sees=(p,[x,z])=>{const X=x-p.target[0],Z=z-p.target[2],d=hypot(X,Z);return (X*sin(p.yaw)+Z*cos(p.yaw))/d}
{
 const doors=[{i:1,X:0,Z:9,nx:0,nz:-1},{i:2,X:0,Z:-7,nx:0,nz:1},{i:3,X:40,Z:9,nx:0,nz:-1}]
 assert.equal(nextDoor(doors,{target:[0,1.6,0],yaw:0}).i,1,'the door that one sees comes before a nearer one behind')
 assert.equal(nextDoor(doors,{target:[0,1.6,0],yaw:PI}).i,2)
 assert.equal(nextDoor(doors,{target:[0,1.6,0],yaw:0},new Set([1,2])).i,3);assert.equal(nextDoor([],{target:[0,1.6,0]}),null)
}
// Only what a house has is offered: no flat where nobody has room beside the stairs, no roof without a ring.
assert.deepEqual(offers(hall),['hall','flat','roof','out','enter'])
assert.deepEqual(offers({...hall,up:{...hall.up,A:-2,B:2,ring:null}}),['hall','out','enter'])
const out=before(hall);assert(local(out)[1]<-2&&sees(out,[20,12])>.99,'one stands before the door and looks at it')
assert.equal(houseAt([hall],out.target),null)
const inside=inHall(hall);assert(local(inside)[1]>.8);assert.deepEqual([houseAt([hall],inside.target).j,houseAt([hall],inside.target).roof],[0,false])
for(const [j,side] of [[1,-1],[2,1],[3,1]]){
 const p=atFlat(hall,j,side),h=houseAt([hall],p.target)
 assert.deepEqual([h.j,h.side,h.roof],[j,side,false]);assert.equal(p.target[1],hall.up.floors[j]+1.6)
}
assert.equal(atFlat({...hall,up:{...hall.up,A:-1.5}},1,-1).side,1,'where there is no flat it takes the other side')
assert.equal(atFlat({...hall,up:{...hall.up,A:-1.5,B:1.5}},1,-1),null)
const roof=onRoof(hall);assert(houseAt([hall],roof.target).roof&&sees(roof,[20,0])>.99&&roof.pitch>0,'from the roof one looks down into the street')
assert.equal(onRoof({...hall,up:{...hall.up,ring:null}}),null)
{
 const id=(j,i)=>roomId(hall,j,i),room=(i,kind,X,a,b,y=3.2)=>({i,kind,X,Z:14,nx:0,nz:1,a,b,d:4,y,door:{u:0}})
 const all=[hall,room(id(1,2),'bathroom',17,-1,1),room(id(1,3),'bedroom',16,-2,2),room(id(1,4),'living',17,-2,2.4),room(id(1,5),'living',23,-2,2),room(id(2,4),'living',17,-3,3,6.4),{...room(9*16384+68,'living',17,-3,3)}]
 const left=within(hall,17,14)[0]<0?-1:1
 assert.equal(inRoom(all,hall,1,left).room.i,id(1,4),'the living room of this flat, not of the next one, another storey or another house')
 assert.equal(inRoom(all,hall,1,-left).room.i,id(1,5));assert.equal(inRoom(all,hall,3,1),null)
}
// Whoever is in a house stands before its door again when they want to see the sky, from every storey.
// On the roof and in the street they are outdoors already.
const town={rooms:[hall],doorsteps:[]}
for(const p of [inHall(hall),atFlat(hall,2,1)])assert.deepEqual(outdoors(town,p.target).target,out.target)
assert.equal(outdoors(town,roof.target),null);assert.equal(outdoors(town,out.target),null);assert.equal(outdoors(null,out.target),null)
{
 const shop={...hall,up:undefined,top:3},p=inHall(shop);assert.deepEqual(outdoors({rooms:[shop]},p.target).target,out.target,'out of a shop')
}
// Under the stars the lamps of a house or a shop burn for whoever is in it, on its roof they do not.
for(const [p,on] of [[inHall(hall),1],[atFlat(hall,2,1),1],[roof,0],[out,0]])assert.equal(lampsFor({neon:0,target:p.target},town),on)
{const shop={...hall,up:undefined,top:3};assert.equal(lampsFor({neon:0,target:inHall(shop).target},{rooms:[shop]}),1,'a dark shop')}
assert.deepEqual([relit({neon:0}),relit({neon:.4}),relit({})],[{neon:1},{},{}])
// A ride starts and ends at rest, never goes back, and is as fast as the rules of the trade.
for(const far of [2.8,12,60,240]){
 const {whole}=ride(far,0);let last=0,fastest=0
 for(let t=0;t<=whole;t+=.05){const {at}=ride(far,t);assert(at>=last-1e-9);fastest=Math.max(fastest,(at-last)/.05);last=at}
 assert(abs(ride(far,whole).at-far)<1e-9&&fastest<=paceOf(far)+1e-6&&whole<75,far+' m in '+whole+' s')
}
assert.deepEqual([buttonOf(0,'us'),buttonOf(0,'uk'),buttonOf(0,'fr'),buttonOf(3,'jp')],['1','G','0','4'])
// A sentence leads to the same places as the buttons.
for(const [text,want] of [['go inside','hall'],['enter','hall'],['step outside','out'],['rooftop','roof'],['Up to the ROOF','roof'],['take the lift','flat'],['next house','next'],['a flat','flat']])assert.equal(wishOf(text),want,text)
{
 const asked=[],world={feature:async(id,on)=>{asked.push([id,on])}}
 assert.equal(await say(world,{text:'step outside'}),'You are outside')
 assert.deepEqual(asked,[],'nobody is led in who wants to be outside')
 await say(world,{text:'a flat'});assert.deepEqual(asked,[['indoors',true]])
}
console.log('one goes in by the door one sees, up to a flat of the right side, and on to the roof')
{
 // The worker that builds a city knows the view and no camera. The doors reach the page all the same.
 const {readFileSync:read}=await import('node:fs'),{attach,street,detailView,prepareDistrict}=await import('../dist/streets.js')
 const g=attach('paris',JSON.parse(read('dist/locations/paris.json'))),s=street('paris','Étoile','2026-06-14',12),{type,key,seed,region,signs,zone,date}=s
 const city=prepareDistrict({type,key,seed,region,signs,zone,date},detailView(s),g),q=nextDoor(city.doorsteps,s)
 assert(q&&hypot(q.X-s.target[0],q.Z-s.target[2])<250,'the page knows no front door')
}
{
 // What moves in a house is drawn with the crowd: its doors, and the cabin of a lift before whoever stands there.
 const {readFileSync:read}=await import('node:fs'),{attach,street,buildCity,detailView,moving}=await import('../dist/streets.js'),{survey}=await import('../dist/fabric.js')
 const {settleShops}=await import('../dist/shops.js'),{settleRooms,outOf}=await import('../dist/premises.js'),{houseBehind}=await import('../dist/upstairs.js'),{cabinOf}=await import('../dist/chambers.js')
 const g=attach('nyc',JSON.parse(read('dist/locations/nyc.json'))),s=street('nyc','nyc','2026-06-14',12);buildCity(s)
 const shops=settleShops.kept(g,s.seed),settled=settleRooms(g,s.seed,survey(g),shops)
 let lifts=0
 for(const q of shops.gates.filter(q=>q.facts.house&&Math.max(abs(q.X),abs(q.Z))<285)){
   const room=settled.of(q.lot).find(r=>r.q===q&&!q.blocked)
   if(!room||lifts>1)continue
   room.y=q.lot.base
   if(!houseBehind(room)?.lift)continue
   const built=(x,y,z)=>{const view={...s,target:[x,y,z]},city=buildCity(view,detailView(view));return {view,city,r:city.rooms.find(r=>r.i===q.i)}}
   const [x,z]=outOf(q,0,-2.6),{r:hall}=built(x,1.6,z)
   if(!hall?.up?.lift)continue
   const {u1,v0,v1}=hall.up.lift,[X0,Z0]=outOf(hall,u1+.9,(v0+v1)/2),{view,city,r}=built(X0,hall.up.floors[0]+1.6,Z0)
   const all=moving(view,city),[X,Y,Z]=cabinOf(r,view.target).solids[1],own=[]
   for(let j=0;j+16<=all.length;j++)if(abs(all[j]-X)<1e-3&&abs(all[j+1]-Y)<1e-3&&abs(all[j+2]-Z)<1e-3)own.push(j)
   assert(own.length,'the cabin of the lift is not in the picture');lifts++
 }
 assert(lifts,'no house of New York has a lift')
}
