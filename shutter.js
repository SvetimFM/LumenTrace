import {directions} from './sampling.js?v=21db25e10399'
import {worldState,stateAt} from './observation.js?v=21db25e10399'

// At eight samples the adaptive sampler can finish its first pixels.
// For longer exposures visit a pair of opposite times together. Rank a
// scrambled base-two sequence so even non-power-of-two budgets use each
// stratum once. Cache the last permutation only, independent of the scene.
let permutation
function balanced(n){
 if(permutation?.length===n)return permutation
 const m=n>>1,order=new Uint32Array(n)
 if(n%2)order[n-1]=m
 // Reversing the index repeats the horizontal film coordinate. Rank by
 // the fifth camera dimension instead. Odd and even rays share a pair of
 // symmetric times and the leading bit assigns the first half.
 const bins=2**Math.floor(Math.log2(m)),step=32768/bins
 const spare=[],tail=[]
 const pair=(i,j,flip)=>{
   order[2*i+flip]=j
   order[2*i+1-flip]=n-1-j
 }
 for(let i=0;i<m;i++){
   let v=0xaaaa
   for(let bit=2*i,j=4;bit;bit>>>=1,j+=5)if(bit&1)v^=directions[j]
   const flip=v>>>15,rank=v&32767
   if(i>=bins){tail.push({rank,i,flip});continue}
   // Quantize a complete power-of-two prefix before inserting the tail.
   // Each bin owns one or two integer strata, independent of how many
   // of the following points fall into this part of the shutter.
   const cell=Math.floor(rank/step)
   const a=Math.round(cell*m/bins),b=Math.round((cell+1)*m/bins)-1
   const second=rank%step>=step/2
   pair(i,second?b:a,flip)
   if(a!==b)spare.push(second?a:b)
 }
 spare.sort((a,b)=>a-b)
 tail.sort((a,b)=>a.rank-b.rank)
 for(let k=0;k<tail.length;k++)pair(tail[k].i,spare[k],tail[k].flip)
 return permutation=order
}

// A physical shutter is independent of the film consumer. Strata are
// disjoint sample indices. A trichrome negative records three complete
// flashes, one per channel. The continuous silk trail ends at the trigger.
export function shutterStrata(scene,n){
 const trailing=scene.type===10
 const flash=trailing?scene.echo:0
 if(flash===2)return [0,1,2].map(channel=>({first:0,count:n,phase:channel*.5-1,channel}))
 return Array.from({length:n},(_,first)=>{
   const t=((n>8?balanced(n)[first]:first)+.5)/n
   const phase=flash===1?Math.floor(5*t)*.25-1:trailing?t-1:t-.5
   return {first,count:1,phase}
 })
}
// The still camera is fixed in its chosen frame, including any attachment
// to a moving subject. Do not sample the same interval again in the kernel.
export function fixedShutter(scene,assets,n,world=worldState(scene,assets)){
 const time=scene.time-(scene.rewind||0)
 return shutterStrata(scene,n).map(({phase,...part})=>{
   const at=time+phase*scene.shutter
   return {...part,instant:true,resolve:at===time?null:()=>({scene:stateAt(world,at)})}
 })
}
