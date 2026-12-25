// What a sentence asks of the dial (dist/any-year.js): a year is set or told of, once and
// with undo, and what the dial can not do is said.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/places.js'
import {street} from '../dist/streets.js'
import {say,fresh} from '../dist/any-year.js'
import {mapOf,inYear,newsOf} from '../dist/years.js'
import {places} from '../dist/places.js'
import {treeIn} from '../dist/tree-years.js'
attach('nyc',JSON.parse(readFileSync(new URL('../dist/locations/nyc.json',import.meta.url))))
let scene=street('nyc','nyc','2026-06-14',14),changes=0;const opened=[]
const world={scene:()=>scene,change(edit){scene={...scene};edit(scene);changes++},feature:async(id,on)=>{opened.push(id+' '+on)},tell(){}}
const old=scene
const told=await say(world,{text:'what was here in 1900?',verb:'tell',year:1900})
assert.match(told,/^In 1900: .*houses stood already/);assert.equal(scene,old,'who asks does not travel');assert.equal(changes,0)
assert.match(await say(world,{text:'year 1955',verb:'set',year:1955}),/^1955\. /)
assert.equal(scene.date,'1955-06-14');assert.equal(changes,1);assert.deepEqual(opened,['time true'])
assert.equal(mapOf(scene).year,1955);assert.notEqual(scene.offset,undefined)
// 1955 again changes nothing. Out of the dial, or out of the streets, is said.
await say(world,{text:'year 1955',verb:'set',year:1955});assert.equal(changes,1)
assert.match(await say(world,{text:'year 1700',verb:'set',year:1700}),/1850 to 2100/);assert.equal(changes,1)
assert.equal(await say(world,{text:'a red chair'}),undefined)
scene={type:3};assert.match(await say(world,{text:'year 1900',verb:'set',year:1900}),/Go into one/)
// A year tells what it brought, by name and only where somebody wrote the year down.
const town=places.get('nyc')
assert.match(fresh(inYear(town,1904)),/^Just built: One Times Square/);assert.match(fresh(inYear(town,1931)),/Empire State Building/);assert.equal(fresh(inYear(town,1851)),'');assert.equal(fresh(town),'')
assert(newsOf(town)===newsOf(inYear(town,1955)),'one list for all years');assert(newsOf(town).size>30&&!newsOf(town).has(2100))
// No street tree is older than the first planting of its town: 1880 has saplings, 1860 none.
const row=(name,year)=>Array.from({length:200},(_,i)=>treeIn(year,name,i/200)),mean=a=>a.reduce((x,y)=>x+y)/a.length
assert.equal(mean(row('New York',1860)),0);assert(mean(row('New York',1880))<.55);assert(mean(row('New York',1955))>.85);assert.equal(mean(row('New York',2026)),1)
console.log('any year: a sentence sets it, tells of it and says what it can not')
process.exit(0)
