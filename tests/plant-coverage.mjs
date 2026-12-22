// A detailed planting suppresses only its own provisional geometry.
// Exercise delayed installation, a restored proxy and the cached same pose.
// Compare *all* reachable actor leaves in order, then the actual linear film.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {actorFrame} from '../dist/actor-frame.js'

const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const signs=read('dist/type.bin')
function leaves(a,params=null){
 const list=[]
 for(let j=0;j<a[0];j++){
   const i=4+8*j,q=a[i+7]
   assert(a[i+3]>j&&a[i+3]<=a[0])
   if(!q)continue
   assert.equal(a[i+3],j+1)
   const p=(q-a[1])/16
   assert(Number.isInteger(p)&&p>=0&&q+16<=a.length)
   if(params&&a[q+3]===9&&a[q+11]<0&&a[q+10]>=83&&a[q+10]<=86){
     let replaced=false
     for(let k=0;k*2<=params[1090];k++){
       const b=372+8*k
       const r2=(a[q]-params[b])**2+(a[q+2]-params[b+2])**2
       if(a[q+11]===params[b+3]&&r2<.64)replaced=true
     }
     if(replaced)continue
   }
   list.push(p)
 }
 return list
}
const width=64,height=36
let removed=0,channels=0
for(const time of [.213,1.25]){
 const {g,city,patch,study}=waterfrontView({time})
 const quick=time!==1.25
 const opts={city,quick,side:width,aspect:width/height,bounces:6,instant:quick}
 const waiting=sceneFrame(g,{...opts,quick:true,available:[]})
 const full=actorFrame(g,city,quick).dynamic,all=leaves(full)
 assert(!waiting.params[1084])
 const planted=sceneFrame(g,{...opts,available:[patch]})
 assert.equal(planted.dynamic,sceneFrame(g,{...opts,available:[patch]}).dynamic)
 for(const frame of [planted,sceneFrame(g,opts),sceneFrame(study,opts)]){
   const {params,dynamic,geometry}=frame
   assert(params[1084])
   const expected=leaves(full,params)
   const actual=leaves(dynamic)
   assert(expected.length<all.length)
   assert.equal(actual.length,expected.length,'Redundant proxy leaves in the district hierarchy')
   assert.deepEqual(actual,expected)
   assert.deepEqual(dynamic.subarray(dynamic[1]),full.subarray(full[1]),'Changed actor identities')
   assert.deepEqual(dynamic.subarray(4+8*dynamic[0],dynamic[1]),full.subarray(4+8*full[0],full[1]))
   assert(params[558]>=1912&&params[559]>=3,'Missing light query candidates')
   const referenceParams=params.slice()
   referenceParams[558]=0
   function expose(tree,u){
     lens.upload(geometry,tree,signs);lens.set(u)
     const rgb=lens.batch(width,height,0,height,0,2).slice()
     const hits=[[13,14],[34,15],[47,29]].map(([x,y])=>lens.pick(x,y,width,height))
     return {rgb,hits}
   }
   const reference=expose(full,referenceParams)
   assert(reference.rgb.some(v=>v>0))
   assert.deepEqual(expose(dynamic,params),reference)
   removed+=all.length-actual.length;channels+=reference.rgb.length
 }
 assert.deepEqual(actorFrame(g,city,quick).dynamic,full)
 assert.deepEqual(sceneFrame(g,{...opts,quick:true,available:[]}).dynamic,waiting.dynamic)
}
console.log('Replaced motion leaves, exact scene-linear values',removed,channels)
