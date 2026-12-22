// A source proposal is valid only inside its two endpoint boxes.
// Shoot real segments at corners, edges and random interior points.
// Preserve traversal order, including tangent hits and empty queries.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'
import {rng} from '../dist/world.js'
import {lightBounds} from '../dist/light-bounds.js'
import {packetSize,lampOffset,plantingRig,maxPacket,indexLights} from '../dist/practical.js'

const random=rng(8322)
function reachable(geometry,a,b){
 const delta=b.map((p,i)=>p-a[i])
 const list=[]
 for(let j=0;j<geometry[0];){
   const k=4+8*j
   let lo=0,hi=1
   for(let d=0;d<3;d++){
     if(!delta[d]){
       if(a[d]<geometry[k+d]||a[d]>geometry[k+4+d])lo=2
       continue
     }
     const x=(geometry[k+d]-a[d])/delta[d],y=(geometry[k+4+d]-a[d])/delta[d]
     lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y))
   }
   if(lo>hi){j=geometry[k+3];continue}
   if(geometry[k+7])list.push(j)
   j++
 }
 return list
}
function source(box,which){
 const row=box[558]+5*which
 const index=box[row+4]
 if(!index)return null
 const first=box[558]+index
 return {point:Array.from(box.slice(row,row+3)),size:box[row+3],
   leaves:Array.from(box.slice(first+1,first+1+box[first]))}
}
let rays=0,hits=0,empty=0,skipped=0
for(const x of [0,-160,4096,-12000]){
 const base=new Float32Array(packetSize(2)),p=[x,1,x+3]
 base.set([1,...p,.6,-.8,1],1084)
 base.set([0,1,0,.002,1,1,1,0, 1,1,2,.3,1,1,1,0, 0,0,-4,.03,1,1,1,0],plantingRig)
 base[53]=2
 base.set([x+10,1,x+3,.17,12,5,1,-7],lampOffset(0))
 base.set([x,1,x+13,.12,12,5,1,-8],lampOffset(1))
 const u=indexLights(base,[[x-10,3,x+3,1]],1)
 const cubes=[]
 function add(a,b,c,r){
   cubes.push([a-r,b-r,c-r,32,a+r,b+r,c+r,0])
 }
 for(let i=0;i<96;i++){
   add(x+random()*12-.3,.4+random()*1.5,x+2+2*random(),.005+.05*random())
 }
 for(let i=0;i<15;i++)add(x,1,x+4+i*.5,.004)
 for(let i=0;i<60;i++)add(x-5,2,x+3,.1)
 add(x+.25,1,x+3.25,.0001)
 const fixed=tree(cubes,0,true)
 const packet=lightBounds(u,fixed)
 assert.equal(packet[559],6)
 assert(!u[558])
 const point=(a,r,bits)=>a.map((v,i)=>Math.fround(v+r*(bits==null?2*random()-1:bits>>i&1?1:-1)))
 for(let j=0;j<packet[559];j++){
   const box=source(packet,j)
   if(!box){skipped++;continue}
   if(!box.leaves.length)empty++
   assert(box.leaves.every((l,i)=>fixed[4+l*8+7]&&(!i||l>box.leaves[i-1])))
   for(let i=0;i<128;i++){
     const a=point(p,.25,i<64?i%8:null),b=point(box.point,box.size,i<64?i>>3:null)
     const visited=reachable(fixed,a,b)
     hits+=visited.length
     rays++
     assert(visited.every(id=>box.leaves.includes(id)),'Missing shadow candidate')
   }
 }
 const clear=lightBounds(u,tree([[x-20,2,x-20,32,x-19,3,x-19,0]]))
 for(let j=0;j<clear[559];j++){
   assert.deepEqual(source(clear,j).leaves,[])
   empty++
 }
 const moved=u.slice()
 moved[lampOffset(0)]+=4
 const edited=lightBounds(moved,fixed)
 assert.notEqual(source(edited,3)?.point[0],source(packet,3)?.point[0])
 assert.deepEqual(lightBounds(u,fixed),packet)
 assert.equal(lightBounds(packet,fixed),packet)
 const full=new Float32Array(maxPacket)
 full.set(u)
 assert.equal(lightBounds(full,fixed),full)
}
console.log({rays,hits,empty,skipped})
assert(hits>0&&empty>0&&skipped>0)
