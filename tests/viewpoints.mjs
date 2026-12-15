import assert from 'node:assert/strict'
import {viewpoints,frameAt} from '../dist/viewpoints.js'
import {readFileSync} from 'node:fs'
import {plankton} from '../dist/drop.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {street,attach} from '../dist/streets.js'
import {generateField,fields,frameField} from '../dist/field.js'
for(const [field,list] of Object.entries(viewpoints)){
 const {seed,name,hour}=fields.find(f=>f.id===field)
 attach(field,generateField(field,seed))
 const s=frameField(street(field,name,'2026-06-14',hour),field)
 s.seed=seed
 for(const [i,v] of list.entries()){
   assert(readFileSync('dist/'+field+(i?'-view'+i:'')+'.jpg').length>2000)
   const current={...s,optic:6,profile:{name:'Custom'},landing:{},time:7}
   assert(frameAt(current,i))
   assert.equal(current.name,name)
   assert.equal(current.optic,0)
   assert(!current.profile&&!current.landing)
   assert.deepEqual(current.target,v.target)
   assert.notEqual(current.target,v.target)
   const link=new URL(linkTo(current,'https://example.org/'))
   const replay=restoreLink(s,link.hash)
   assert.deepEqual(replay.target,v.target)
   assert.equal(replay.lens,v.lens)
 }
 for(const index of [-1,6,1.5,'constructor',null])assert.equal(frameAt(s,index),false)
 assert.equal(frameAt({...s,ox:192},1),false)
}
for(let seed=1;seed<=16;seed++)for(const index of [1,2]){
 const s={type:6,field:'drop',seed,wildlife:0,time:8}
 assert(frameAt(s,index))
 const body=plankton(s,[]).filter(o=>o[10]>=140&&o[10]<=143)[index-1]
 assert.deepEqual(s.target.slice(0,2),body.slice(0,2))
 assert(s.target[2]<body[2]&&s.focus>0)
}
console.log('All 12 viewpoint recipes, shared cameras, offline thumbnails and 32 generated specimen targets passed.')
