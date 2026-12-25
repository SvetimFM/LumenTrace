// What the interface says about a finish: its name, what it is made of in the
// deep zoom, and how its colour is known. From the tree of a district through
// the ray of a pick to the words on the screen.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {tree} from '../dist/streets.js'
import {indexInstances} from '../dist/actor-id.js'
import {selection} from '../dist/inspection.js'
import {addressHit} from '../dist/surface-site.js'
import {scaleInfo} from '../dist/matter-depth.js'
import {coatDistrict} from '../dist/surface-material.js'
import {facadeStyles,styleId,substances,substanceId} from '../dist/substance.js'
import {limb,named,themeOf,tint,turned} from '../dist/solids.js'
import {skinWords} from '../dist/skin-words.js'
import {hullId} from '../dist/hull.js'
import {compositions} from '../dist/composition.js'
import {front,solid,facet,yard,yardFrame} from './finish-fixture.mjs'

const atlas=read('dist/type.bin'),lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const ids=['copper','oak','brick-red','bread','gold','marble-white'].map(substanceId),own=[.3,.05,.02]
let said=0
// Solids of before: a pane, a crate, a street, a roof, a shrub and a wall whose
// last words mean nothing.
const older=[solid(0,1,0,7,1,1,1,{id:96-200}),solid(3,1,0,7,1,1,1,{id:154-200}),[6,0,0,3,1,.01,1,1,0,.5,8,0,0,0,0,1],
 [9,1,0,2,10,1,9,1,-1,.4,0,0,0,0,0,0],solid(12,1,0,9,1,1,1,{id:81-200}),[15,1,0,1,1,1,1,1,0,.3,0,4,0,0,201,133]]
assert(!named(tree(older,0,true))&&!named(tree([]))&&!named(undefined))
for(const id of ids)for(const k of [0,tint(own)]){
 const at=i=>[3*i,40,0],skin=[]
 skinWords(skin,0,[23,40,1],[25,40,1],[24,40.4,-2],...Array(3).fill([0,1,0]),...Array(3).fill(own),id)
 const items=[solid(...at(0),7,.5,.5,.5,{id,k}),solid(...at(1),9,.5,.5,.5,{id,k}),solid(...at(2),22,.5,.5,.5,{id,k,code:turned(1,.2)}),
  [8,40.01,1,2,10,1,9,1,-2,k,200+id,0,0,0,0,1],facet([11,40,1],[13,40,1],[12,40.4,-2],{id,k}),
  [15,40,0,3,1,.01,1,1,0,.5,0,0,0,0,200+id,1],solid(...at(6),24,.5,.5,.5,{id,k,code:limb(1,.2,.4)}),solid(...at(7),25,.5,.5,.5,{id,k,code:hullId('tub')}),skin]
 const s=yard({target:[0,40,0]}),geometry=tree(items,0,true),instances=Uint32Array.from(items,(_,i)=>100+i)
 // The third corner of a facet and of a skin lies in the words that hold the coat elsewhere.
 const corner=k=>items.findIndex(q=>q[3]===k)*16+geometry[1]+12,corners=()=>[21,26].flatMap(k=>[...geometry.slice(corner(k),corner(k)+2)]),laid=corners()
 coatDistrict(s,geometry,instances)
 const first=geometry[1]
 for(let i=0;i<items.length;i++){
   const a=first+16*i,type=geometry[a+3]
   assert.equal(themeOf(geometry,a),200+id,'theme of type '+type)
   // The renderer asks a whole district, and draws what names a substance with
   // a painter of its own.
   assert(named(tree([...older,items[i]],0,true)),'nobody would paint type '+type)
   if(type===21||type===26)assert.deepEqual(corners(),laid,'a facet lost its third corner')
   else assert.equal(geometry[a+13],substances[id].composition,'coat of type '+type)
 }
 indexInstances({static:geometry,instances})
 const {params}=yardFrame(s,[])
 lens.upload(geometry,tree([]),atlas)
 for(const [i,q] of items.entries()){
   Object.assign(s,{target:[3*i,40+(q[3]===21||q[3]===26?.1:0),0],yaw:0,pitch:.9,distance:4,lens:85,focus:4})
   lens.set(yardFrame(s,[]).params)
   const hit=lens.pick(150,150,300,300)
   assert.deepEqual([hit[5],hit[9]],[q[3],200+id],'pick of type '+q[3])
   const chosen=selection(hit),site=addressHit(s,hit),{note,material}=scaleInfo({name:chosen.name,field:.01,site})
   assert.equal(chosen.name,substances[id].label)
   assert.equal(material,compositions[substances[id].composition].name)
   // A colour from the map or a designer is not a measurement.
   const painted=q[3]===26||k>0&&q[3]!==3
   assert.equal(note.includes('its own'),painted,note)
   assert.equal(note.toLowerCase().includes(substances[id].source.toLowerCase()),!painted,note)
   assert(note.startsWith(chosen.name)&&!/unknown|unidentified/i.test(note),note)
   // The zoom does not pretend to show calcite while it draws silica.
   const {constituent}=substances[id]
   assert.equal(note.includes(material+' stands in for it'),constituent!==material,note)
   const deep=scaleInfo({name:chosen.name,field:1e-9,site}).note
   assert.equal(deep.includes('mostly '+constituent.toLowerCase()),constituent!==material,deep);said++
 }
}
// A mapped wall is several things: its own substance, borders of stone, painted
// frames and glass. What is typical and not known of this building says so.
for(const [style,ink,want] of [['paired',0,['Red brick','Limestone','Clear glass','Paint']],['curtain',tint(own),['Red brick','Tinted glass','Paint']],['machiya',0,['Red brick','Clear glass','Paint']]]){
 const brick=substanceId('brick-red'),q=front(0,0,9,9.3,{style:styleId(style),id:brick,ink,yaw:Math.PI,base:40}),s=yard({target:[0,44,0]}),seen=new Map()
 const geometry=tree([q],0,true);coatDistrict(s,geometry,Uint32Array.of(7));indexInstances({static:geometry,instances:Uint32Array.of(7)})
 assert.equal(geometry[geometry[1]+13],substances[brick].composition)
 lens.upload(geometry,tree([]),atlas)
 Object.assign(s,{yaw:0,pitch:0,distance:9,lens:28,focus:9});lens.set(yardFrame(s,[]).params)
 for(let y=4;y<300;y+=3)for(let x=4;x<300;x+=3){
   const hit=lens.pick(x,y,300,300)
   if(hit[5]!==1)continue
   const chosen=selection(hit);if(seen.has(chosen.name))continue
   seen.set(chosen.name,1);said++
   const site=addressHit(s,hit),{note,material}=scaleInfo({name:chosen.name,field:.01,site}),made=substances[hit[9]-200]
   assert.equal(material,compositions[made.composition].name)
   assert(note.includes(facadeStyles[styleId(style)].label+', with sizes that are typical'),note)
   assert.equal(note.includes('its own'),chosen.name==='Paint'||ink>0&&chosen.name==='Red brick',note)
 }
 assert.deepEqual([...seen.keys()].sort(),want.slice().sort(),style+' is made of something else')
}
// Every row says one of four things about its colour, and they differ.
const words={spectrum:/^Measured: /,like:/^Measured on a like material, /,constants:/^Measured optical constants: /,none:/^Not measured\. Estimated /}
for(const {name,basis,source} of substances)assert.match(source,words[basis],name)
console.log('Surface names passed. '+said+' surfaces of '+ids.length+' substances and three walls say what they are and how that is known')
