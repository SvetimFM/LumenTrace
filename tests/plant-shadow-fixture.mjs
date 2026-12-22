// The wall faces an offset lamp through a 4 mm dry slab. A single
// analytical botanical leaf can replace the receiver, or mask one
// air leg of the lamp connection without touching the camera bundle.
import assert from 'node:assert/strict'
import {lampFixture,lampSetup} from './lamp-fixture.mjs'
import {tree} from '../dist/streets.js'
export {lampSetup}
export function plantShadow(frame,kind,depth,power){
 const {geometry,params,dynamic}=lampFixture(frame,depth,power)
 const target=kind==='receiver'
 const panes=kind==='stack'?['front','rear']:[kind]
 const leaves=panes.map(where=>{
   const [x,z,rx,rz]=target?[0,.074,.16,.01]:
     where==='rear'?[.022,.032,.013,.001]:
     where==='front'?[.064,-.03,.017,.001]:[.3,-.03,.017,.001]
   return {low:[x-rx,-.14,z-rz],high:[x+rx,.14,z+rz]}
 })
 const begin=4+8*leaves.length
 const plant=[leaves.length,begin,begin,0]
 for(const [i,{low,high}] of leaves.entries())plant.push(...low,i+1,...high,begin+i*16)
 for(const {low,high} of leaves)plant.push(...low,kind==='stack'?37:33,...high,1,0,0,0,0,.67,.67,.67,0)
 const detail=new Float32Array(plant.length+geometry.detail.length)
 detail.set(plant);detail.set(geometry.detail,plant.length)
 params[342]=plant.length
 params.fill(0,368,552)
 params.set([1,-.026,2.008,0,1,0,0,0],1084)
 params.fill(0,1864,1912)
 for(let k=1888;k<1912;k+=8)params.set([.24,1,-.2],k)
 return {geometry:{...geometry,source:target?tree([]):geometry.source,detail,vertices:new Float32Array(4)},dynamic,params}
}
export async function lampContributions(expose){
 const levels={}
 for(const [kind,depth] of [['open',4],['front',4],['rear',4],['receiver',3],['receiver',4],['stack',7],['stack',8]]){
   const dark=await expose(kind,depth,0)
   const lit=await expose(kind,depth,40)
   let gain=0
   for(let y=14;y<18;y++)for(let x=22;x<26;x++){
     const i=(y*48+x)*3
     gain+=lit[i]-dark[i]
   }
   levels[kind+depth]=gain/(4*16)
 }
 return levels
}

// Two camera interfaces plus two lamp interfaces plus two closed
// transmissive plant surfaces. One missing event must extinguish the path.
export function checkPlantShadow({open4,front4,rear4,receiver3,receiver4,stack7,stack8}){
 assert(open4>.05&&receiver4>.05,'An open connection must remain bright')
 assert(Math.abs(front4)<.00001&&Math.abs(rear4)<.00001,'A planting did not shadow both air segments')
 assert(Math.abs(receiver3)<.00001,'The wet attachment spent no shadow budget on a plant receiver')
 assert(Math.abs(stack7)<.00001&&stack8>.65*open4&&stack8<.95*open4,'The air legs lost shared extinction or budget')
}
