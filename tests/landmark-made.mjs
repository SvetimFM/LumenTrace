// "Put the Eiffel Tower here": every famous building is a thing that anybody can make
// (dist/landmark-made.js), as high and as wide as it says, and stands on the ground.
//   node tests/landmark-made.mjs
import assert from 'node:assert/strict'
import maker from '../dist/landmark-made.js'
import {famous} from '../dist/landmark-index.js'
import {support} from '../dist/solid-outline.js'
const names=maker.names()
assert.equal(names.length,famous.length)
await maker.fetch(['eiffel-tower','no-such-tower'])
assert(maker.has('eiffel-tower'));assert.deepEqual(maker.build({what:'landmark:no-such-tower'}),[])
let solids=0
for(const {name,label,words,size} of names){
 assert(label&&Array.isArray(words),name+' has no name to ask for it by')
 const far=maker.build({what:'landmark:'+name},{level:0}),near=maker.build({what:'landmark:'+name},{level:1});solids+=near.length
 assert(far.length&&far.length<=112,`${name} has ${far.length} solids from afar`);assert(near.length>=far.length&&near.length<=3200,`${name} has ${near.length} solids`)
 assert(!near.some(q=>q[3]===8&&q[11]<=-9),name+' brings a street lamp that no street knows')
 const top=Math.max(...near.map(q=>q[3]===21?Math.max(q[1],q[5],q[12]):q[1]+support(q,[0,1,0])))
 // What stands on a hill of the map is measured from the foot of that hill.
 const {dims}=(await import(`../dist/landmarks/${name}.js`)).default,foot=Math.min(0,dims[0].from??0)
 assert(Math.abs(top-foot-size[1])<.03*size[1]+1,`${name} is ${top.toFixed(1)} m high and says ${size[1]}`)
}
console.log(`landmark-made: ${names.length} buildings to put anywhere, ${Math.round(solids/names.length)} solids each`)
// Until its file is here a building has nothing to show. A street with such a record is
// drawn without it, and no edit after it fails. (It ended in an endless loop once.)
{
 const {readFileSync:read}=await import('node:fs'),{attach,street,buildCity}=await import('../dist/streets.js')
 const {sceneFrame}=await import('../dist/scene-frame.js'),{register,add}=await import('../dist/made.js')
 attach('seattle',JSON.parse(read(new URL('../dist/locations/seattle.json',import.meta.url))))
 const s=street('seattle','Seattle');s.people=s.traffic=0
 register(maker,{kind:'late',names:()=>[],has:()=>false,build:()=>[]})
 const city=buildCity(s),count=()=>sceneFrame(s,{city,side:640,aspect:1.6}).dynamic.length,before=count()
 add(s,{what:'late:tower',at:[s.target[0]+9,0,s.target[2]+30]});assert.equal(count(),before)
 add(s,{what:'landmark:eiffel-tower',at:[s.target[0]+60,0,s.target[2]+160]});assert(count()>before,'the tower is drawn beside it')
}
