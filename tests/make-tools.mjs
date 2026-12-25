// What a drag on the ground makes (dist/make-tools.js): the rectangle that was drawn
// is the house, the line that was drawn is the wall, stairs rise towards their end,
// and a row of copies does not stand in itself.
import assert from 'node:assert/strict'
import * as made from '../dist/made.js'
import {drawn,areaRecord,lineRecord,rowRecords} from '../dist/make-tools.js'
await made.ready()
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what}: ${a} instead of ${b}`)
// A point of the world in the frame of a box: [across, along].
const inBox=(b,p)=>{const dx=p[0]-b.x,dz=p[2]-b.z;return [dx*b.c-dz*b.s,dx*b.s+dz*b.c]}
const tidy=r=>made.tidy({id:1,...r})

// Every tool but the house and the row names a shape that somebody can make.
for(const [tool,t] of Object.entries(drawn))if(t.what)assert.ok(made.offer('shape').some(n=>'shape:'+n.name===t.what),tool+' has its shape')

// A rectangle from one corner to the other, seen from the south-west looking north-east.
const forward=[Math.SQRT1_2,-.3,Math.SQRT1_2],a=[10,0,5],b=[10,0,19]
const floor=tidy(areaRecord('floor',a,b,forward)),box=made.boxOf(floor)
// Both corners of the drag are corners of the floor.
for(const p of [a,b]){const [u,v]=inBox(box,p);near(Math.abs(u),box.w,2e-3,'corner across');near(Math.abs(v),box.l,2e-3,'corner along')}
near(box.w*box.l*4,14*14/2,.05,'the floor is the square that was drawn')
// A house of the least size where the drag was a point, and its front looks at whoever draws.
const hut=areaRecord('house',a,a,forward,null)
assert.equal(hut.what,'house:plain');assert.deepEqual(hut.size,[3,3,3])
const big=areaRecord('house',[0,0,0],[20,0,30],[0,-.5,1],{id:'paris',height:6})
assert.equal(big.what,'house:paris');assert.deepEqual(big.size,[20,6,30]);assert.deepEqual(big.at,[10,0,15]);assert.equal(big.turn[0],0)
// Drawn towards oneself it turns around: its front is still on the near side.
near(Math.abs(areaRecord('house',[0,0,30],[20,0,0],[0,-.5,1],null).turn[0]),Math.PI,1e-4,'turned around')
assert.ok(areaRecord('house',[0,0,0],[500,0,500],[0,0,1],null).size[0]<=drawn.house.most,'no house is larger than the largest')

// A line: the wall, the fence and the bridge lie from end to end, a path as well.
const from=[3,0,4],to=[11,0,10]
for(const tool of ['wall','fence','bridge','path']){
 const r=tidy(lineRecord(tool,from,to)),k=made.boxOf(r),along=drawn[tool].long===0?0:1
 for(const p of [from,to]){
   const q=inBox(k,p)
   near(Math.abs(q[along]),10/2,.02,tool+' reaches its end');near(q[1-along],0,.02,tool+' lies on its line')
 }
 let n=0
 made.solidsOf(r,()=>n++)
 assert.ok(n>0,tool+' has solids')
}
// Stairs rise from where the drag began to where it ended, as high as the ground there.
const foot=[0,0,0],top=[3,2,4],stair=tidy(lineRecord('stair',foot,top))
assert.equal(stair.size[1],2)
let highest=null
made.solidsOf(stair,q=>{if(!highest||q[1]+q[5]>highest[1])highest=[q[0],q[1]+q[5],q[2]]})
near(highest[1],2,.05,'the last step is at the top')
assert.ok(Math.hypot(highest[0]-top[0],highest[2]-top[2])<Math.hypot(highest[0]-foot[0],highest[2]-foot[2]),'the stairs rise towards the end of the drag')

// A row of copies: one at the start, none in another, none more than the line holds.
const chair=tidy({what:'thing:armchair',at:[0,0,0],turn:[0,0,0],size:1,colour:[.5,.1,.1]}),wide=2*made.boxOf(chair).w
const row=rowRecords(chair,[0,0,0],[12,0,0])
assert.ok(row.length>=4&&row.length<=Math.floor(12/wide)+1,'so many as fit: '+row.length)
assert.ok(row.every(r=>r.id===undefined&&r.what===chair.what&&r.colour[0]===.5),'copies of the same thing')
assert.deepEqual(row[0].at,[0,0,0])
for(let i=1;i<row.length;i++)assert.ok(Math.hypot(row[i].at[0]-row[i-1].at[0],row[i].at[2]-row[i-1].at[2])>=wide,'a copy does not stand in the next')
assert.ok(row.at(-1).at[0]<=12.001)
assert.equal(rowRecords(chair,[0,0,0],[1e5,0,0]).length,400,'a row has an end')
assert.equal(rowRecords(chair,[5,0,5],[5,0,5]).length,1)
console.log('make-tools ok')
