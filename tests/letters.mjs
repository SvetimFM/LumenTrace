import assert from 'node:assert/strict'
import {installation,composition,witness,contactSheet,letterOf} from '../dist/field-letters.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {frameField,generateField} from '../dist/field.js'
import {attach,street} from '../dist/streets.js'
import {linkTo,restoreLink} from '../dist/share.js'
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
 }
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
const room={team:[{postMessage(){}}],packed:[],pendingPick:0,canvas:{},syncWorld(){}}
assert.equal(await Darkroom.prototype.pick.call(room,1,2,10),null)
assert.equal(room.pickResolve,null)
console.log('Installation links, water plane, alignment, visibility, living subjects, orbit, retakes and lost worker passed.')
