// The page opens with a shot that ends in the very view it would have shown without it.
import assert from 'node:assert/strict'
import {approach,wanted,seconds} from '../dist/opening.js'
const {hypot,abs}=Math,home={target:[12,1.65,-4],yaw:.7,pitch:.04}
const open={free:()=>true}
const way=approach(home,open)
assert.deepEqual(way(1),home,'it ends somewhere else')
assert(hypot(...way(0).target.map((v,i)=>v-home.target[i]))>3,'hardly a move')
// The last step is not a jump, and it goes softly: metres a second cubed.
const h=1/60,at=[];for(let t=0;t<=seconds;t+=h)at.push(way(t/seconds).target)
let most=0
for(let i=3;i<at.length;i++)most=Math.max(most,hypot(...[0,1,2].map(k=>at[i][k]-3*at[i-1][k]+3*at[i-2][k]-at[i-3][k]))/h**3)
assert(most<1,`a jerk of ${most.toFixed(2)} m/s³`)
assert(hypot(...at.at(-1).map((v,i)=>v-home.target[i]))<1e-3)
for(let u=0;u<1;u+=.05)assert(abs(way(u).yaw-home.yaw)<.05&&way(u).target[1]>=home.target[1])
// Where a wall stands behind the visitor it comes another way, and nowhere if there is none.
const roomy=(limit)=>({free:a=>hypot(a[0]-12,a[2]+4)<limit})
assert(hypot(...approach(home,roomy(1))(0).target.map((v,i)=>i===1?0:v-home.target[i]))<1)
assert.equal(approach(home,{free:()=>false}),null)
assert(wanted({}));assert(wanted({search:'?city=paris'}))
for(const q of [{search:'?at=1,2'},{hash:'#v=1'},{type:'reload'},{still:true}])assert(!wanted(q),JSON.stringify(q))
console.log('The page opens with a shot that ends where the visitor stands.')
