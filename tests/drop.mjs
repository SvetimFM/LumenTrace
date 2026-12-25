import {cityLimit,treeWords} from '../dist/budget.js'
import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {generateField,fields,frameField} from '../dist/field.js'
import {engine,pack} from '../dist/world.js'
import {place} from '../dist/stage.js'
import {route,linkTo} from '../dist/share.js'

const spec=fields.find(f=>f.id==='drop')
const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const e=engine(module)
function records(buf){
 const list=[]
 if(buf[0])for(let j=buf[1];j<buf.length;j+=16)list.push(buf.subarray(j,j+16))
 return list
}
function frame(s,c,live=false){
 const a=moving(s,c,live)
 checkActors(a)
 e.upload(c.static,a,readFileSync('dist/type.bin'))
 const payload=pack(s);assert(payload[54]<0)
 e.set(payload)
 const b=e.batch(60,36,0,36,0,2).slice()
 assert(b.every(x=>Number.isFinite(x)&&x>=0))
 assert(Math.max(...b)>.15)
 return b
}
function make(seed){
 const g=attach('drop',generateField('drop',seed))
 const s=frameField(street('drop',spec.name,'2026-06-14',spec.hour),'drop')
 s.seed=seed
 const c=buildCity(s)
 assert(!c.habitat&&c.drop)
 assert(c.static.every(Number.isFinite)&&c.static.length<treeWords(cityLimit))
 assert(c.stats.plants>100)
 return {g,s,c}
}
const {g,s,c}=make(spec.seed)
const recipe=route(new URL(linkTo(s,'https://example.test/')).search)
assert.equal(recipe.seed,s.seed);assert.equal(recipe.field,s.field)
const before=moving(s,c)
const recordsByTheme=new Set([...records(before),...records(c.static)].map(q=>q[10]))
for(let i=140;i<=152;i++)assert(recordsByTheme.has(i),'theme '+i)
assert.deepEqual(before,moving(s,c))
assert.equal(moving({...s,wildlife:0},c).length,4)
const base=frame(s,c)
for(const time of [0,.1,.4,1.13,3.8]){
 const pose={...s,time}
 assert.deepEqual(frame(pose,c),frame(pose,c,true))
 if(time>0)assert.notDeepEqual(frame(pose,c),base)
}
const from={...s,target:[192,5,0]},to={...s,ox:192,target:[0,5,0]}
const moved=generateField('drop',s.seed,192,0)
const c0=buildCity(from),c1=buildCity(to,undefined,moved)
const left=records(moving(from,c0)),right=records(moving(to,c1))
const leftBank=records(c0.static),rightBank=records(c1.static)
for(const [l,r] of [[left,right],[leftBank,rightBank]]){
 assert.equal(l.length,r.length)
 const list=q=>q.map(v=>[v[1],v[2],v[4],v[9],v[10]].join(',')).sort()
 assert.deepEqual(list(l),list(r))
}
assert.notDeepEqual(base,frame({...s,target:[2,4.7,.2]},c))
assert.notDeepEqual(base,frame({...s,lens:2400},c))
assert.notDeepEqual(base,frame({...s,lens:6},c))
for(const seed of [1,8293,16000000]){
 const other=make(seed)
 assert.notDeepEqual(frame(other.s,other.c),base)
}
place(s,800,600)
const withProp=moving({...s,wildlife:0},c)
assert(records(withProp).some(q=>q[3]===18))
console.log('Living Drop: 13 material families, seeded habitat continuity, 3D parallax, animation, live refit, props, links, 6–2400 mm optics and buffer limits passed')
