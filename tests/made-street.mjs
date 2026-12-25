// What somebody has made, in a real street: the kernel sees it and a tap names it,
// a car stops before it, a link carries it, and a link of yesterday opens as it was.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {resolveTraffic} from '../dist/traffic.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {frameBasis} from '../dist/spatial.js'
import {edited,replayEdits} from '../dist/world-edits.js'
import {editStage,describeStage} from '../dist/agent-stage.js'
import * as made from '../dist/made.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const fresh=()=>{const s=street('seattle','Seattle');s.time=.87;s.rain=0;s.people=0;s.traffic=0;return s}
const s=fresh(),atlas=read('dist/type.bin'),url='https://example.test/'
const city=buildCity(s)
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const w=640,h=360
function tap(s,x=w/2,y=h/2){
 const {params,geometry,dynamic}=sceneFrame(s,{city,side:640,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 return lens.pick(x,y,w,h)
}
// A box of two metres, six metres ahead on the ground, fills the middle of the picture.
const [forward]=frameBasis(s),flat=Math.hypot(forward[0],forward[2])
const x=s.target[0]+6*forward[0]/flat,z=s.target[2]+6*forward[2]/flat
const level={...s,pitch:0,lens:50}
const before=tap(level)
assert.equal(before.made,undefined,'nothing is made there yet')
const [id]=made.add(level,{what:'shape:box',at:[x,level.target[1]-1,z],size:[2,2,2],colour:[.8,.1,.1]})
const hit=tap(level)
assert.equal(hit.made,id,'a tap on the box names the record')
assert.equal(hit[5],7,'and it is a box that was hit')
assert(Math.abs(hit[1]-5)<.2,'at its near face, '+hit[1])
assert(hit[1]<before[1]-.5||before[0]===-2,'which stands before what was there')
// A second one behind it is another record.
const [other]=made.add(level,{what:'thing:chair',at:[x+3,level.target[1]-1,z]})
assert.equal(tap(level).made,id)
made.remove(level,id)
assert.notEqual(tap(level).made,id,'what is taken away is gone from the picture')
assert.equal(level.made.length,1);assert.equal(level.made[0].id,other)

// A car on a straight road stops before a wall that somebody put across it.
{
 const path={tx:[{x:0,z:0,l:125,d:0,a:0,near:0,along:62}],w:7,d:125,best:0,junctions:[]}
 const car=(z,speed=8)=>({id:0,x:0,z,angle:0,seed:.31,speed,car:true,route:{path,m:1,offset:0,travel:z,cruise:speed}})
 const drive=wall=>{
   const t={time:0,target:[30,1.62,6],objects:[],seed:100,people:1,traffic:1,rain:0},town={static:new Float32Array(4)}
   if(wall)made.add(t,{what:'shape:wall',at:[0,0,40],size:[8,2,.4]})
   let a
   for(let i=0;i<600;i++){t.time=i/60;[a]=resolveTraffic(t,town,[car(5)])}
   return a
 }
 const free=drive(false),held=drive(true)
 assert(free.z>60,'the road is free without it, '+free.z)
 assert(held.z+held.l<40&&held.speed<.1,'the car waits before the wall, '+[held.z,held.speed])
}

// A link carries all of it, and what it opens is the same list bit by bit.
{
 const a=fresh()
 made.add(a,[{what:'thing:armchair',at:[1.25,0,-3.5],turn:[.7,0,0]},{what:'text:Bonjour, 東京',at:[2,1,2],colour:[.2,.4,.8]},
   {what:'shape:box',at:[4,0,4],size:[1,2,3],matter:'Oak',does:{spin:2}},{what:'vehicle:saloon',at:[8,0,0],size:1.5}])
 const link=linkTo(a,url)
 assert(link,'the place has a link')
 const b=restoreLink(fresh(),new URL(link).hash)
 assert.equal(JSON.stringify(b.made),JSON.stringify(a.made))
 assert.equal(b.nextMade,a.nextMade)
 assert.equal(made.madeKey(b),made.madeKey(a))
 assert.equal(linkTo(b,url),link,'and its own link is the same again')
 // Yesterday's address has no such list. It opens as it was, and a place where
 // nothing is made still writes yesterday's address letter for letter.
 const old=fresh(),plain=linkTo(old,url),words=JSON.parse(atob(new URL(plain).hash.slice(3).replaceAll('-','+').replaceAll('_','/')))
 assert(words.length<=15,'no word is added to a place without made things')
 const opened=restoreLink(fresh(),new URL(plain).hash)
 assert.equal(opened.made,undefined);assert.deepEqual(opened.target,old.target)
 // One thing made and taken away again leaves the address of before.
 const again=fresh();made.remove(again,made.add(again,{what:'shape:ball',at:[0,0,0]}))
 assert.equal(linkTo(again,url),plain)
 // A list that is broken opens nothing rather than half of it.
 const broken=structuredClone(words);broken[15]=[1,3,['shape:box'],[[2,0,0,0,0],[1,0,0,0,0]]]
 const bad='#v='+btoa(JSON.stringify(broken)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_'),start=fresh()
 assert.equal(restoreLink(start,bad),start,'ids out of order are refused')
 // Many: a thousand boxes go into one link, five thousand ask for a file.
 const many=fresh();made.add(many,Array.from({length:1000},(_,i)=>({what:'shape:box',at:[i%40*2,0,(i/40|0)*2]})))
 assert(linkTo(many,url),'a thousand boxes fit a link')
}

// The agent's tools write the same records, and the journal can go back.
{
 const a=fresh()
 const b=editStage(a,{action:'make',what:'a red armchair',count:3,layout:'ring'})
 assert.equal(b.made.length,3);assert.equal(a.made,undefined,'the scene before stays as it was')
 assert.equal(b.made[0].what,'thing:armchair');assert(b.made[0].colour[0]>b.made[0].colour[2])
 const seen=describeStage(b).made
 assert.equal(seen.count,3);assert(seen.kinds.shape.includes('box'))
 const later={...b,time:b.time+5}
 const c=editStage(later,{action:'remake',made:2,size:2,angle:90})
 assert.equal(made.at(c,2).size,2)
 const d=editStage({...c,time:c.time+5},{action:'unmake',made:1})
 assert.deepEqual(d.made.map(r=>r.id),[2,3])
 assert.equal(JSON.stringify(replayEdits(structuredClone(d),later.time-1).made),JSON.stringify(b.made),'a clock turned back shows all three')
 assert.throws(()=>editStage(d,{action:'make',what:'zzzzqqq'}),/make/)
 assert.throws(()=>editStage(d,{action:'unmake',made:99}),/id/)
 // Two asked for without a place do not land in each other.
 const e=editStage(editStage(a,{action:'make',what:'vehicle:saloon'}),{action:'make',what:'vehicle:saloon'})
 const [p,q]=e.made.map(r=>made.boxOf(r))
 assert(Math.hypot(p.x-q.x,p.z-q.z)>2*Math.min(p.w,p.l),'the second car stands beside the first')
}
console.log('made in the street: ok')
