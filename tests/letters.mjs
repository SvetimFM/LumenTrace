import assert from 'node:assert/strict'
import {installation,composeInstallation,composition,witness,contactSheet,letterOf} from '../dist/field-letters.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {frameField,generateField} from '../dist/field.js'
import {attach,street} from '../dist/streets.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {object} from '../dist/world.js'
import {TEXT_FORM} from '../dist/lettering.js'
import {Darkroom} from '../dist/darkroom.js'

function scene(key){
 const g=attach(key,generateField(key))
 const s=frameField(street(key,key),key)
 s.seed=g.seed
 return s
}
const check=s=>composition(s,1040,620)
for(const id of ['alpine','canyon']){
 const s=scene(id)
 assert.equal(check(s),undefined)
 installation(s)
 assert.throws(()=>installation(s))
 assert.equal(check(s).ok,false)
 if(id==='alpine'){
   s.pitch=0
   for(const z of [-16,-8]){
     s.target[2]=z
     assert.match(check(s).tip,/water/)
   }
   s.target[2]=-2
 }else{
   s.target[0]=0
   s.yaw=0
 }
 assert.equal(check(s).ok,true)
 const u=new URL(linkTo(s,'https://example.org/'))
 assert.equal(u.searchParams.get('installation'),'june')
 const restored=restoreLink(scene(id),u.hash)
 assert.equal(check(restored).ok,true)
 const index=check(s).probe.index
 for(const [hit,expected] of [[null,false],[[index+1],false],[[index],true]]){
   const result=await witness(restored,1040,620,()=>hit)
   assert.equal(result.ok,expected)
   // No answer is not the same as something in front of the lamp.
   assert.equal(!!result.lost,!hit)
 }
}
// An installation is an authored edit at this instant. The camera can
// reach it after another edit, a rebase, an eviction, or a time seek.
for(const id of ['alpine','canyon']){
 const {appendEntity,removeEntity}=await import('../dist/entity.js')
 const {edited,replayEdits,installEdits,visitStore}=await import('../dist/world-edits.js')
 const {here}=await import('../dist/continuum.js')
 const count=id==='alpine'?9:16
 const store=visitStore(1)
 const prior=scene(id)
 prior.ox=192;prior.oz=-192
 const before=structuredClone(prior)
 prior.time=1
 appendEntity(prior,{...object(2-192,4,5+192,.2,TEXT_FORM,'Gold',0),text:'AB'})
 edited(before,prior)
 const s=composeInstallation({...scene(id),time:2},prior)
 assert.equal(s.objects.length,count+1)
 assert.equal(new Set(s.objects.map(o=>o.entity)).size,count+1)
 assert.deepEqual(s.objects[0],{...prior.objects[0],x:2,z:5})
 const first=structuredClone(s.objects)
 for(const [time,length] of [[0,0],[1,1],[3,count+1],[1,1],[2,count+1]]){
   replayEdits(s,time)
   assert.equal(s.objects.length,length)
 }
 assert.deepEqual(s.objects,first)
 const initial=structuredClone(s)
 s.time=3
 removeEntity(s,1)
 edited(initial,s)
 store.remember({scene:s},here(s))
 store.remember({scene:{}},here({...s,seed:445}))
 const url=new URL(linkTo(s,'https://example.org/'))
 const restored=restoreLink(composeInstallation({...scene(id),time:3}),url.hash)
 assert.deepEqual(restored.objects.map(o=>o.entity),s.objects.map(o=>o.entity))
 replayEdits(restored,3)
 assert.equal(restored.objects.length,s.objects.length,'link restored an old installation')
 assert.deepEqual(restored.objects.map(o=>o.entity),s.objects.map(o=>o.entity))
 const previous=store.get(here(s)).scene
 const back=composeInstallation({...scene(id),time:4},previous)
 assert.deepEqual(back.objects,s.objects,'reopening a setup restored a deleted part')
 const field=installEdits({...scene(id),time:4},back)
 assert.deepEqual(field.objects,s.objects)
 assert.deepEqual(composeInstallation({...scene(id),time:4},field).objects,s.objects)
}
const live={type:6,field:'drop',wildlife:1}
for(const code of [140,148,149,150]){
 const result=await witness(live,100,100,()=>({5:9,9:code}))
 assert.equal(result.ok,code===140||code===149)
}
const orbit=m=>({orbit:{state:{progress:orbitProgress(m)}}})
assert.equal(letterOf(orbit(1000000)),'blue')
assert.equal(letterOf(orbit(999999)),undefined)
assert.equal(letterOf({...orbit(2000000),daily:'2026-06-14'}),undefined)
const latest={letter:'echo'},first={letter:'echo'}
assert.equal(contactSheet([latest,first])[2],latest)
assert.equal(contactSheet([first])[2],first)
const room=Object.assign(Object.create(Darkroom.prototype),{team:[{postMessage(){}}],packed:[],pendingPick:0,canvas:{},syncWorld(){}})
assert.equal(await room.pick(1,2,10),null)
assert.equal(room.pickResolve,null)
console.log('Installation links, water plane, alignment, visibility, living subjects, orbit, retakes and lost worker passed.')
