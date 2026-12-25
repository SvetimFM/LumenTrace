// Somebody, not anybody: whoever walks by in a real street has a name and a day, the
// day goes on from morning to night without a hole in it, what the card and the
// answers say is that day, and whoever is followed is in the street once, not twice.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {sightingOf,lifeOf,stateOf,doing,hourOf,say as wish,attach as onto} from '../dist/somebody.js'
import {whereAt} from '../dist/days.js'
import {topics,say} from '../dist/talk.js'
import {leadBy,castOf,met} from '../dist/followed.js'
import {bodyOf} from '../dist/people.js'
import {agesOf} from '../dist/wardrobe.js'
import {shelf} from '../dist/features.js'

const {hypot,abs,floor}=Math
const key='tokyo'
attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
const s=street(key,key,'2026-06-14',15),city=buildCity(s)
const walkers=trafficAt(s,city).filter(a=>!a.car&&Number.isFinite(a.x)&&!a.owner)
assert(walkers.length>20,`${walkers.length} people in the street`)
const some=walkers.filter((a,i)=>i%Math.max(1,floor(walkers.length/14))===0).slice(0,14)

// 1. The shelf has the line, and the page finds it under a name.
{
 const f=shelf.find(f=>f.id==='people')
 assert(f&&f.name&&f.icon&&f.key==='2'&&f.always&&f.words?.includes('talk'),'the line of the shelf')
}

let legs=0,samples=0,spent=0
for(const a of some){
 const sighting=sightingOf(s,a),t0=performance.now(),life=lifeOf(s,city,sighting)
 spent+=performance.now()-t0
 const {who,plan}=life,b=bodyOf(a.seed,agesOf(sighting.role,a.seed))
 // 2. The person on the card is the body in the street: the same sex and age.
 assert(who.name&&who.given&&who.family,'a name')
 assert.equal(who.sex,b.sex);assert(abs(who.age-b.age)<1,`${who.name} is ${who.age} and looks ${b.age.toFixed(0)}`)
 // The same sighting is the same life, also after it went through a link.
 const again=lifeOf(s,city,JSON.parse(JSON.stringify(sighting)))
 assert.equal(JSON.stringify(again.plan.map(l=>[l.from,l.to,l.what,l.place?.name])),JSON.stringify(plan.map(l=>[l.from,l.to,l.what,l.place?.name])))
 assert.equal(again.who.name,who.name)
 // 3. A day without a hole: from midnight to midnight, each part where the last ended.
 assert.equal(plan[0].from,0);assert.equal(plan.at(-1).to,24)
 for(let i=1;i<plan.length;i++)assert(abs(plan[i].from-plan[i-1].to)<1e-9,'a hole in the day of '+who.name)
 legs+=plan.length
 // Where she was met is where her day has her at that hour.
 const met0=whereAt(plan,sighting.hour,sighting.pace||1.3)
 assert(hypot(met0.x-sighting.x,met0.z-sighting.z)<6,`${who.name} was met ${hypot(met0.x-sighting.x,met0.z-sighting.z).toFixed(1)} m from where the day has them`)
 // 4. Followed from 7 to 23 without a break: she is somewhere at every moment, and
 // never further on than legs carry somebody in that time.
 let last=null
 for(let h=7;h<=23;h+=4/3600){
   const w=whereAt(plan,h,sighting.pace||1.3)
   assert(Number.isFinite(w.x)&&Number.isFinite(w.z)&&Number.isFinite(w.angle),`${who.name} is nowhere at ${h.toFixed(2)}`)
   if(last){
     const d=hypot(w.x-last.x,w.z-last.z)
     assert(d<=4*2.6+.6,`${who.name} jumps ${d.toFixed(1)} m at ${h.toFixed(3)} (${last.leg.what} to ${w.leg.what})`)
   }
   last=w;samples++
 }
 // 5. The card says what she does, at every hour, in whole words.
 for(let h=0;h<24;h+=.25){
   const line=doing(life,h)
   assert(/^(She|He) is \S/.test(line)&&!/undefined|null|NaN|\s{2}/.test(line),line)
 }
 // 6. Every question has an answer from that day, in whole words.
 for(const t of topics){
   const at={x:a.x,z:a.z,angle:sighting.angle},answer=say(t.id,stateOf(s,life,at),{you:[a.x+2,a.z+1]})
   assert(answer.text&&!/undefined|null|NaN|\{|\}/.test(answer.text),`${t.id}: ${answer.text}`)
   assert(answer.said&&answer.means!=null,'a greeting of the place and what it means')
   if(answer.points)assert(answer.points.every(Number.isFinite))
 }
}
console.log(`  ${some.length} of ${walkers.length} walkers: ${legs} parts of days, ${samples} moments from 7 to 23 without a jump; a life in ${(spent/some.length).toFixed(1)} ms`)

// 7. Whoever is followed is in the street once: the solver's twin is gone, they are
// there as their day has them, and indoors neither is. Nobody followed: the cast is
// the solver's, untouched.
{
 const list=[{seed:.25,x:1,z:2},{seed:.5,x:3,z:4},{seed:.5,car:true,x:9,z:9}]
 assert.equal(castOf(s,list),list)
 const own={seed:.5,x:30,z:40,away:false}
 leadBy(()=>own)
 let cast=castOf(s,list)
 assert.deepEqual(cast.map(a=>a.x),[1,9,30])
 assert.equal(castOf(s,list),cast,'the same cast as long as nothing changes')
 own.away=true
 assert.deepEqual(castOf(s,list).map(a=>a.x),[1,9])
 leadBy(null)
 assert.equal(castOf(s,list),list)
 assert(Number.isNaN(met.seed),'nobody is met before somebody is')
}

// 8. A sentence reaches her (dist/ask.js): "follow her" meets whoever is nearest ahead
// and goes with her, "talk to her" asks her, "let her go" closes the card. A taxi and
// a colour are not ours, and nobody is let go before somebody is met.
{
 const el=()=>({kids:[],append(...c){this.kids.push(...c)},setAttribute(){},remove(){},replaceChildren(){this.kids=[]},click(){}})
 globalThis.document={createElement:el,getElementById:()=>null,head:el()}
 const a=some[3]
 Object.assign(s,{target:[a.x,1.6,a.z-3],yaw:0,pitch:0,time:0})
 const world={scene:()=>s,city:()=>city,layer:el,on:()=>()=>{},change(edit){edit(s)},playing:()=>true,play(){},redraw(){},tell(){}}
 assert.equal(wish(world,{text:'follow the taxi',verb:'follow',of:{kind:'vehicle'}}),undefined)
 assert.equal(wish(world,{text:'make it red'}),undefined)
 assert.equal(wish(world,{text:'let her go'}),undefined,'nobody is met yet')
 const said=wish(world,{text:'follow her',verb:'follow',of:{it:true}}),me=onto(world)
 assert(/^You follow \S.*Assumed/.test(said),said)
 assert(me.life&&s.somebody?.seed===me.life.sighting.seed,'the sighting is in the scene')
 assert(said.includes(me.life.who.name))
 assert(/^You talk to /.test(wish(world,{text:'talk to her about the way to the station'})))
 assert.equal(wish(world,{text:'let her go'}),'You let them go on.')
 assert(!me.life,'the card is closed')
 s.target[0]+=5000
 assert(/^Nobody is near/.test(wish(world,{text:'say hello'})))
}
console.log('somebody: ok')
