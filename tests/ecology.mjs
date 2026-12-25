import {cityLimit} from '../dist/budget.js'
import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {street,buildCity,attach,moving} from '../dist/streets.js'
import {fields,generateField,frameField} from '../dist/field.js'

function count(buf,theme){
 let total=0
 if(buf.length>4)for(let i=buf[1];i<buf.length;i+=16){
   if(buf[i+3]===9&&buf[i+10]===theme){
     assert(Math.abs(Math.hypot(buf[i+14],buf[i+15])-1)<1e-5)
     total++
   }
 }
 return total
}
for(const {id,seed,hour} of fields){
 attach(id,generateField(id,seed))
 const s=frameField(street(id,id,'2026-06-14',hour),id)
 Object.assign(s,{people:0,traffic:0,time:1.5,alt:.61,rain:0,weather:0,wildlife:1,seed})
 const c=buildCity(s),dyn=moving(s,c)
 assert((c.static.length-c.static[1])/16<=cityLimit&&c.static.every(Number.isFinite))
 if(id==='drop'){
   assert(!c.habitat)
   assert(dyn.length>4);checkActors(dyn)
   assert.equal(count(dyn,86),0)
   assert.notDeepEqual(dyn,moving({...s,time:s.time+.1},c))
   continue
 }
 if(id==='orbit'){
   assert(!c.habitat)
   assert.equal(dyn.length,4)
   continue
 }
 checkActors(dyn)
 assert.deepEqual(dyn,moving(s,c))
 assert.notDeepEqual(dyn,moving({...s,time:s.time+.1},c))
 assert.equal(moving({...s,rain:1},c).length,4)
 assert.equal(moving({...s,wildlife:0},c).length,4)
 const {nectar}=c.habitat
 console.log(id,c.stats.plants,nectar.length,count(dyn,86),'plant parts / nectar sites / bird parts')
 assert(count(c.static,83)>0&&count(c.static,84)>0)
 assert(c.stats.plants<=2400)
 assert(count(dyn,86)>0)
 assert(nectar.length)
 const target=nectar[0].slice(0,3)
 target[0]+=.15
 const still=moving({...s,target},c)
 assert(count(still,85)>0)
 const night=moving({...s,target,alt:-.6},c)
 assert.equal(count(night,86),0)
 assert((count(night,85)>0)===(id!=='canyon'))
}
