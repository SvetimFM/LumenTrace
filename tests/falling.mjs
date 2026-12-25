// Balls and boxes in a real street: they fall, roll and rest on its ground, the same way
// however fast the clock is played, after a seek and out of a link.
// One part alone: node tests/falling.mjs glass
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {advanceTo} from '../dist/clock.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {edited} from '../dist/world-edits.js'
import {heightAt} from '../dist/ground.js'
import {floorAt} from '../dist/pavement.js'
import {frameBasis} from '../dist/spatial.js'
import {put,boxOf} from '../dist/pieces.js'
import {frameFrom} from '../dist/solids.js'
import * as made from '../dist/made.js'
import {passersAt} from '../dist/passers.js'
import {createFalling,thrown,bodyOf,tickOf} from '../dist/falling.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const fresh=()=>{const s=street('seattle','Seattle');s.time=1;s.rain=0;return s}
await made.ready()
const city=buildCity(fresh())
const [f]=frameBasis(fresh()),flat=Math.hypot(f[0],f[2]),ahead=(s,d,side=0)=>[s.target[0]+(d*f[0]+side*f[2])/flat,s.target[2]+(d*f[2]-side*f[0])/flat]
const bed=(s,x,z,below=9)=>heightAt(s.ground,x,z)+floorAt(city.floor,x,z,below)
// Plays the clock of a scene in steps of this length, with the hand of the page.
function play(s,to,step,falls=createFalling()){
 const where=[]
 while(s.time<to-1e-9){advanceTo(s,Math.min(to,s.time+step),{city});falls.follow(s,city);where.push(made.live.size)}
 return where
}
// The edit of a page: a copy of the scene, with its journal.
function act(s,edit){const n=structuredClone(s);edit(n);edited(s,n);return n}

// The lowest point of a record, by the pieces that it touches with.
const lowest=r=>Math.min(...bodyOf(r).make().map(p=>boxOf(put(p,...r.at,made.frameAt(r)??frameFrom(r.turn[0],0,0)),[])[1]))
const parts={}
// --- they fall and rest ---------------------------------------------------
parts.rest=async()=>{
 // Nobody is about: a walker would kick the ball.
 let ids=[];const quiet=fresh();quiet.people=quiet.traffic=0
 const start=act(quiet,s=>{
  const put=(what,d,side,up,more={})=>{const [x,z]=ahead(s,d,side);const [id]=made.add(s,{what,at:[x,bed(s,x,z)+up,z],...more});ids.push(id);return id}
  put('shape:box',6,0,1.5,{size:[.5,.4,.6],matter:'cardboard',turn:[.4,.5,.3]})
  put('shape:ball',7,1,2,{size:[.22,.22,.22],matter:'rubber'})
  put('shape:cylinder',8,-1,1,{size:[.3,.5,.3],matter:'oak',turn:[0,1.5708,0]})
  put('thing:chair',9,.5,.8,{turn:[1,.9,.2]})
  thrown(s,ids[0]);thrown(s,ids[1],[1.5,1,0]);thrown(s,ids[2],[0,0,2]);thrown(s,ids[3])
 })
 const calm=structuredClone(start)
 play(calm,16,1/60)
 for(const id of ids){
  const r=made.at(calm,id),b=made.boxOf(r),low=lowest(r),ground=bed(calm,b.x,b.z,low+.1)
  assert.equal(r.does.fall,true,r.what+' has come to rest')
  assert(Math.abs(low-ground)<.03,r.what+' lies on the ground, '+[low,ground])
 }
 assert.equal(made.live.size,0,'nothing is in the air any more')
 assert.notDeepEqual(made.at(calm,ids[3]).turn.map(v=>Math.round(9*v)),[9,8,2],'the chair has fallen over')

 // --- the same end at every speed of playing ---------------------------------
 const end=s=>JSON.stringify(ids.map(id=>[made.at(s,id).at,made.at(s,id).turn]))
 for(const step of [1/24,1/144,.5,3.7]){const s=structuredClone(start);play(s,16,step);assert.equal(end(s),end(calm),'played in steps of '+step)}
 // In the middle of the flight, straight there and frame by frame.
 const pose=()=>JSON.stringify([...made.live].sort((a,b)=>a[0]-b[0]).map(([i,p])=>[i,p.x,p.y,p.z,...p.m]))
 const slow=structuredClone(start);play(slow,1.7,1/144);const middle=pose()
 const jump=structuredClone(start);play(jump,1.7,9);assert.equal(pose(),middle,'a jump into the flight finds the same picture')
 // Back from the end, and forward again.
 advanceTo(calm,1.7,{city});createFalling().follow(calm,city);assert.equal(pose(),middle,'and so does going back')
 play(calm,16,1/50);assert.equal(end(calm),end(slow.time?(play(slow,16,1/30),slow):0))

 // --- out of a link -----------------------------------------------------------
 {
  const there=restoreLink(fresh(),new URL(linkTo(start,'https://example.test/')).hash)
  assert.equal(there.made?.length,ids.length,'the link has the things')
  play(there,16,1/60)
  for(const id of ids){const a=made.at(there,id).at,b=made.at(calm,id).at;assert(Math.hypot(...a.map((v,i)=>v-b[i]))<.02,'whoever opens the link sees the same throw')}
 }
}
// --- things that lie there are met ---------------------------------------------
parts.push=async()=>{
 let ball,box
 const s=act(fresh(),s=>{
   const [x,z]=ahead(s,6),[u,v]=ahead(s,5) // behind the kerb, which would lift the ball over the box
   ;[box]=made.add(s,{what:'shape:box',at:[x,bed(s,x,z),z],size:[.3,.3,.3],matter:'cardboard'})
   ;[ball]=made.add(s,{what:'thing:football',at:[u,bed(s,u,v)+.1,v]})
   thrown(s,ball,[6*f[0]/flat,.8,6*f[2]/flat])
 })
 const was=made.at(s,box).at,falls=createFalling()
 play(s,5,1/60,falls)
 const is=made.poseOf(made.at(s,box));assert(Math.hypot(is.x-was[0],is.z-was[2])>.05,'the ball pushes a box out of the way')
}
// --- a glass breaks, a ball does not ------------------------------------------------
parts.glass=async()=>{
 await made.ready(['shard']);const drop=(what,up,more={})=>{let id;const s=act(fresh(),s=>{const [x,z]=ahead(s,5);[id]=made.add(s,{what,at:[x,bed(s,x,z)+up,z],...more});thrown(s,id)});return [s,id]}
 const [s,id]=drop('thing:glass.wine',1.2),again=structuredClone(s),once=structuredClone(s),mass=bodyOf(made.at(s,id)).mass
 play(s,8,1/60);assert.equal(made.at(s,id),null,'a wine glass that falls from a table breaks')
 const pieces=s.made.filter(r=>r.what.startsWith('shard:')&&r.does.i>=0);assert(pieces.length>4&&pieces.length<70,pieces.length+' pieces')
 const sum=pieces.reduce((m,r)=>m+bodyOf(r).mass,0);assert(sum>.5*mass&&sum<1.1*mass,'the pieces weigh what the glass weighed: '+[sum,mass])
 for(const r of pieces){const b=made.boxOf(r);assert.equal(r.does.fall,true,'a piece lies still');assert(lowest(r)>bed(s,b.x,b.z,b.y+.1)-.01,'no piece in the ground')}
 play(again,8,1/7);assert.equal(JSON.stringify(again.made),JSON.stringify(s.made),'it breaks the same way at another speed of playing')
 play(once,8,9);assert.equal(JSON.stringify(once.made),JSON.stringify(s.made),'and in one jump')
 advanceTo(s,1.05,{city});assert(made.at(s,id),'before the blow it is whole again');advanceTo(s,8,{city});assert.equal(made.at(s,id),null)
 const [low,k]=drop('thing:glass.wine',.02);play(low,5,1/60);assert(made.at(low,k),'set down from two centimetres it stays whole')
 const [ball,j]=drop('thing:football',3);play(ball,9,1/60);assert(made.at(ball,j),'a football stays whole')
}
// --- what was in a bowl lies on the floor -------------------------------------------
parts.soup=async()=>{
 await made.ready(['shard'])
 let id;const s=act(fresh(),s=>{const [x,z]=ahead(s,5);[id]=made.add(s,{what:'thing:bowl.ramen',at:[x,bed(s,x,z)+1,z]});thrown(s,id,[.8,0,0])})
 play(s,10,1/60);assert.equal(made.at(s,id),null,'a bowl that falls from a table breaks')
 const [wet,...more]=s.made.filter(r=>r.does.i===-1);assert(wet&&!more.length,'one puddle')
 const b=made.boxOf(wet);assert(Math.abs(b.y-bed(s,b.x,b.z,.3+b.y-heightAt(s.ground,b.x,b.z)))<.02,'on the floor');assert(b.h<.002,'and flat')
 // A bowl of ramen holds .3 to .9 l of broth, from memory.
 const litres=1000*Math.PI*b.w*b.l*2*b.h;assert(litres>.2&&litres<1.2,litres+' l');return {litres:+litres.toFixed(2)}
}
// --- something of the street comes loose when it is hit --------------------------------
parts.loose=async()=>{
 const {loosenNear}=await import('../dist/loosen.js');await made.ready(['loose'])
 const s0=fresh(),own=loosenNear(city,s0,s0.target,60).find(p=>Math.abs(p.at[1]-bed(s0,p.at[0],p.at[2]))<.1&&bodyOf({id:1,what:p.what,at:p.at,turn:[0,0,0],size:1})?.mass<25)
 assert(own,'something small stands in this street')
 let ball
 const s=act(s0,s=>{const [x,y,z]=own.at,b=own.solids.reduce((h,q)=>Math.max(h,q[1]),0);[ball]=made.add(s,{what:'toy:bowling',at:[x-1.2,y+.6*b,z]});thrown(s,ball,[9,1.2,0])})
 // The ball itself rolls on for long, down the street.
 play(s,6,1/60,createFalling())
 assert(s.loosened?.length,'what the ball hit has left the street: '+own.label)
 // With a dent it bears the name of a blow.
 const r=s.made.find(r=>r.id!==ball&&/^(loose|thing|shard):/.test(r.what));assert(r,'and is a record now')
 const is=made.poseOf(r);assert(Math.hypot(is.x-own.at[0],is.z-own.at[2])>.3,'it was knocked away: '+[...own.at,is.x,is.y,is.z])
 play(s0,2,1/60);assert(!s0.loosened,'without a ball it stays')
}
// The weight of things: against what they weigh in a shop.
parts.weigh=async()=>{
 const weigh=(what,more={})=>bodyOf(made.tidy({id:1,what,at:[0,0,0],...more}))?.mass
 const weights={football:weigh('thing:football'),chair:weigh('thing:chair'),crate:weigh('shape:box',{size:[1,1,1],matter:'oak'}),piano:weigh('thing:piano')}
 assert.equal(weights.piano,228,'its iron frame is not drawn, and weighs')
 assert(weights.football>.38&&weights.football<.47,'a football weighs 410 to 450 g, '+weights.football)
 // A ball weighs what its rule book says, not what its drawn skin would.
 for(const [what,least,most] of [['toy:bowling',2.7,7.26],['toy:basketball',.58,.62],['toy:tennis',.056,.0594]]){const m=weights[what.slice(4)]=weigh(what);assert(m>=least&&m<=most,what+' weighs '+m)}
 assert(weights.chair>1.5&&weights.chair<14,'a chair weighs a few kilograms, '+weights.chair)
 return weights
}
// Who walks and what drives is solid: a ball comes back from them. They follow from the clock
// alone, so it ends at the same place however fast the clock is played.
parts.people=async()=>{
 const s0=fresh(),wide=[-60,-5,-60,60,20,60],near=passersAt(s0,city,12,wide).filter(a=>Math.hypot(a.x-s0.target[0],a.z-s0.target[2])<45)
 const car=a=>String(a.id).startsWith('car'),goes=a=>Math.hypot(a.vx,a.vz)>.5
 const run=(who,step,falls)=>{
   // A football from three metres beside them, at the height of the chest, to where they are when it comes.
   const late=s0.time+.3-1.5,x=who.x+late*who.vx,z=who.z+late*who.vz,e=[Math.cos(who.yaw),-Math.sin(who.yaw)]
   let id;const s=act(s0,s=>{[id]=made.add(s,{what:'thing:football',at:[x+3*e[0],who.y+1,z+3*e[1]]});thrown(s,id,[-10*e[0],1.3,-10*e[1]])})
   let least=9;const at=()=>made.poseOf(s.made.find(r=>r.id===id))
   while(s.time<2.2-1e-9){play(s,Math.min(2.2,s.time+step),step,falls);const l=at();least=Math.min(least,(l.x-x)*e[0]+(l.z-z)*e[1])}
   const l=at();return {least,end:JSON.stringify([l.x,l.y,l.z])}
 }
 const say={}
 for(const [name,who] of [['walks',near.find(a=>!car(a)&&goes(a))],['stands',near.find(a=>!car(a)&&!goes(a))],['drives',near.find(a=>car(a)&&goes(a))],['is parked in the traffic',near.find(a=>car(a)&&!goes(a))]]){
   assert(who,'somebody '+name+' in this street')
   const a=run(who,1/60,createFalling()),b=run(who,1/7,createFalling())
   assert(a.least>.2,'the ball does not go through who '+name+': '+a.least);assert.equal(a.end,b.end,'and ends at the same place at every speed of playing')
   say[name]=+a.least.toFixed(2)
 }
 const who=near.find(a=>!car(a)&&goes(a))
 // What lies in their way stays there, even while something rolls close by.
 {
  let lies;const x=who.x+1.5*who.vx,z=who.z+1.5*who.vz,s=act(s0,s=>{[lies]=made.add(s,{what:'toy:crate',at:[x,who.y,z]});const [id]=made.add(s,{what:'thing:football',at:[x+1.2*Math.cos(who.yaw),who.y+.6,z-1.2*Math.sin(who.yaw)]});thrown(s,id,[0,2,0])})
  play(s,4,1/60);const b=made.poseOf(s.made.find(r=>r.id===lies));assert(Math.hypot(b.x-x,b.z-z)<.01,'a crate that lies there is not swept along')
 }
 assert(run(who,1/60,createFalling({passers:()=>[]})).least<-.5,'with nobody there it flies on')
 return say
}
const chosen=process.argv.slice(2);let bad=0
for(const [name,part] of Object.entries(parts))if(!chosen.length||chosen.includes(name)){
 const t0=Date.now()
 try{const say=await part();console.log('ok  ',name,Date.now()-t0+' ms',say?JSON.stringify(say):'')}catch(e){bad++;console.log('FAIL',name,e.stack.split('\n').slice(0,6).join(' | '))}
}
if(bad)process.exit(1)
console.log('falling: what is let go falls, rolls, breaks and rests in the street')
