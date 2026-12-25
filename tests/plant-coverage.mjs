// A detailed planting suppresses only its own provisional geometry.
// Exercise delayed installation, a restored proxy and the cached same pose.
// Compare *all* reachable actor leaves, each of them once, then the actual linear film.
import strict from 'node:assert/strict'
// Of two long lists that differ, node would try for minutes to print the difference.
const assert=Object.assign((...a)=>strict(...a),strict,{deepEqual(a,b,what=''){
 if(!(a?.length>999))return strict.deepEqual(a,b,what||undefined)
 const at=a.length===b.length?a.findIndex((v,i)=>!Object.is(v,b[i])):min(a.length,b.length)
 if(at>=0)strict.fail(`${what} ${a.length} and ${b.length} long, first apart at ${at}: ${a[at]} and ${b[at]}`)
}})
const {min}=Math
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
 // Moving pictures dress a few people each, and only then is one moment one tree (actors.js).
 for(let k=60;k>=0;k--)actorFrame({...g,yaw:g.yaw+k*1e-4},city,true)
 assert(!city.waiting,'somebody never gets their clothes')
 const waiting=sceneFrame(g,{...opts,quick:true,available:[]})
 assert(!waiting.params[1084])
 const planted=sceneFrame(g,{...opts,available:[patch]})
 assert.equal(planted.dynamic,sceneFrame(g,{...opts,available:[patch]}).dynamic)
 // A moving picture leaves out whoever is far outside of its frame, so the same camera looks at
 // both. What stands behind a window pane is seen from anywhere.
 const before=actorFrame(g,city,quick,undefined,g).dynamic
 for(const [frame,eye] of [[planted,g],[sceneFrame(g,opts),g],[sceneFrame(study,opts),null]]){
   const {params,dynamic,geometry}=frame,full=actorFrame(g,city,quick,undefined,eye).dynamic,all=leaves(full)
   assert(params[1084])
   const expected=leaves(full,params)
   const actual=leaves(dynamic)
   assert(expected.length<all.length)
   assert.equal(actual.length,expected.length,'Redundant proxy leaves in the district hierarchy')
   // Where a whole plant is gone, the tree over the others divides elsewhere.
   const order=(a,b)=>a-b
   assert.deepEqual(actual.sort(order),expected.sort(order))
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
 assert.deepEqual(actorFrame(g,city,quick,undefined,g).dynamic,before)
 assert.deepEqual(sceneFrame(g,{...opts,quick:true,available:[]}).dynamic,waiting.dynamic)
}
console.log('Replaced motion leaves, exact scene-linear values',removed,channels)
