import assert from 'node:assert/strict'
import {waterfrontView,sitePick} from './seattle.mjs'
import {startDetail,selection,setField,refreshAnchor} from '../dist/inspection.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {generate,object,pack} from '../dist/world.js'
import {appendEntity,removeEntity,identify} from '../dist/entity.js'
import {resolveSite} from '../dist/surface-site.js'
import {endField} from '../dist/inspection.js'

const url='https://example.org/'
const hash=s=>new URL(linkTo(s,url)).hash
const {g,city}=waterfrontView(),fresh=structuredClone(g)
const w=640,h=360,x=254,y=174
startDetail(g,selection(await sitePick(g,city,w,h,x,y)),undefined,{x,y,w,h})
g.inspect.home.profile={secret:'private data'}
g.inspect.site.comment='not a public annotation'
const first=g.inspect.field
for(const field of [.04,.001,.000012,4e-9,3e-10,endField,first]){
 setField(g,field)
 const recipe=hash(g)
 const json=atob(recipe.slice(3).replaceAll('-','+').replaceAll('_','/'))
 assert(!/secret|private data|comment|annotation/.test(json))
 const copy=restoreLink(fresh,recipe)
 assert.equal(copy.inspect?.site?.id,g.inspect.site.id,'anchor missing on reopen')
 assert.equal(copy.inspect.field,field===endField?field:g.inspect.field)
 assert.deepEqual(pack(copy).slice(1280),pack(g).slice(1280))
 copy.time=g.time+.39;refreshAnchor(copy)
 assert.deepEqual(copy.inspect.point,resolveSite(copy,g.inspect.site))
}
assert.equal(linkTo({...g,privatePin:true},url),null)
const t=generate(2,8322)
t.objects=[object(.5,1.2,.7,.2,0,'Gold'),object(.1,.2,0,.1,0,'Gold')]
identify(t);removeEntity(t,0);appendEntity(t,object(.2,.4,0,.15,0,'Gold'))
const test=[0,1,.1,.2,-.1,3,0,0,-1,0]
Object.assign(t,{target:[.1,.2,0],distance:1,yaw:0,pitch:0,optic:0,lens:55})
assert(startDetail(t,selection(test)))
setField(t,2.4e-9)
const restored=restoreLink(generate(2,8322),hash(t))
assert.equal(restored.inspect.site.id,t.inspect.site.id)
assert.deepEqual(restored.objects.map(o=>o.entity),[1,2])
assert.equal(restored.nextEntity,3)
assert.deepEqual(resolveSite(restored,restored.inspect.site),t.inspect.point)
console.log('Shared moving wing, molecular site and edited prop IDs survived reload without private data')

// Duplicating a group in an editor can temporarily copy its original
// identity. Keep the first instance and reserve every unrelated tag.
const clones={...t,distance:1,focus:1,inspect:undefined,nextEntity:2,objects:
  [t.objects[0],{...t.objects[0]},t.objects[1],{...t.objects[1],entity:undefined}]}
const saved=structuredClone(clones)
const reopened=restoreLink(generate(2,8322),hash(clones))
assert.deepEqual(reopened.objects.map(o=>o.entity),[1,4,2,3])
assert.equal(reopened.nextEntity,5)
assert.deepEqual(clones,saved,'printing a link must not mutate the scene')
identify(clones)
assert.deepEqual(clones.objects.map(o=>o.entity),reopened.objects.map(o=>o.entity))
