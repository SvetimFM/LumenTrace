// A blocked comparison of local steering rules. Use a private
// history for each arm. Never edit the player's school or its journal.
import {shoalHistory} from './shoal.js?v=a24778a34563'
import {findScene,startingScene} from './live-scenes.js?v=a24778a34563'
const {sin,cos,hypot,PI}=Math
export const rules={
 usual:{},
 noMatch:{matching:false},
 noPrediction:{prediction:false},
 positions:{matching:false,prediction:false},
 physical:{social:false}
}
export const count=16,seconds=12
// Randomize both labels of a Latin square. Every fish starts
// in every direction exactly once across the 16 releases.
export function headings(index){
 if(!Number.isInteger(index)||index<0||index>=count)throw RangeError('Unknown release')
 let x=0x70c5ba
 function order(){
   const a=Array.from({length:count},(_,k)=>k)
   for(let i=a.length-1;i>0;i--){
     x=(Math.imul(x,1664525)+1013904223)>>>0
     const to=Math.floor((i+1)*x/2**32),t=a[i]
     a[i]=a[to];a[to]=t
   }
   return a
 }
 const ids=order(),directions=order()
 return ids.map(k=>directions[(k+index)%count]*2*PI/count)
}

export async function alignmentPool(){
 const source=await startingScene(findScene('shoal')),start=source.time
 function release(index,rule,stable=true){
   if(!Object.hasOwn(rules,rule))throw RangeError('Unknown steering rule')
   const s=structuredClone(source)
   s.made=s.made.filter(r=>r.what!=='animal:trout')
   const school=s.made.filter(r=>r.what==='animal:minnow')
   if(school.length!==count||s.ripples?.length)throw Error('Expected sixteen undisturbed minnows')
   const yaw=headings(index)
   school.forEach((fish,i)=>{fish.turn[0]=yaw[i]})
   const runs=[false,true].map(still=>shoalHistory(s,start,start+seconds,{...rules[rule],still,stable}))
   return tick=>{
     if(!Number.isInteger(tick)||tick<0||tick>seconds*24)throw RangeError('Unknown time')
     return runs.map(sample=>sample(start+tick/24))
   }
 }
 return {source,release}
}

// These are summaries of the measured headings. No collective
// quantities enter the local steering calculation.
export function coordination(group){
 const p=Array.from(group.values(),r=>r.state)
 let ax=0,az=0,x=0,z=0
 for(const row of p){
   ax+=sin(row[6]);az+=cos(row[6]);x+=row[0];z+=row[2]
 }
 x/=count;z/=count
 let turn=0,extent=0
 for(const a of p){
   const u=a[0]-x,v=a[2]-z
   turn+=(u*cos(a[6])-v*sin(a[6]))/(hypot(u,v)||1)
   extent=Math.max(extent,Math.abs(u),Math.abs(v))
 }
 return {x,z,order:hypot(ax,az)/count,rotation:Math.abs(turn)/count,extent}
}
