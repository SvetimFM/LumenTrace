// The jet and its trail: speed, height and age by their formulas, the same by a seek, and
// nothing of it begins or ends at full strength.
import assert from 'node:assert/strict'
import {jetAt,jetOf,widthOf,lifeOf,SPEED,SLOT,REACH,FRESH,GROWTH} from '../dist/jet.js'
const {hypot,abs}=Math,g={lat:40.7,lon:-74},near=(a,b,e,t)=>assert(abs(a-b)<=e,`${t}: ${a}, not ${b}`)
let last=null,seen=0,flights=0
for(let k=0;k<40;k++)flights+=!!jetOf(g,k)
assert(flights>20&&flights<40,flights+' of 40')
for(let t=0;t<6*SLOT;t+=1){
 const q=jetAt(g,{time:t,moist:.4})
 if(q){
   seen++;assert.equal(q.length,12);assert(q.every(Number.isFinite))
   const [,x,y,z,X,Y,Z,w,W,depth]=q
   assert(depth>0&&depth<=.35&&W>=w&&w>=FRESH)
   // As wide at its end as its age says, and as long as the way since then.
   const age=(W-w)/GROWTH
   assert(age<=lifeOf(.4)+1e-6);near(hypot(x-X,z-Z),SPEED*age,1,'its length')
   assert(y>9000&&y<12000&&Y>9000)
   if(!last)assert(depth<.02,'begins at '+depth)
   else if(w===FRESH&&last[7]===FRESH&&hypot(x-last[1],z-last[3])<1000)near(hypot(x-last[1],z-last[3]),SPEED,.01,'its speed')
 }else if(last)assert(last[9]<.02,'ends at '+last[9])
 last=q
}
assert(seen>600)
// One at a time, even with the oldest trail.
assert(SLOT>=2*REACH/SPEED+lifeOf(1)+200)
assert.deepEqual(jetAt(g,{time:1234.5}),jetAt({...g},{time:1234.5}))
assert(lifeOf(0)<=30&&lifeOf(1)>=600&&widthOf(60)-widthOf(0)>=18&&widthOf(60)-widthOf(0)<=140)
console.log('A jet: its way, its age and the width of its trail')
