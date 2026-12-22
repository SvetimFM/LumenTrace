// Address a representative atom without reference to a gate, tile cache
// or detector. Check the same point on either side of signed 4096 nm
// boundaries, including at a planetary floating origin.
import {strict as assert} from 'node:assert'
import {lattice} from '../dist/lattice.js'
const toTicks=v=>BigInt(Math.round(v*2**80))
const delta=[toTicks(2.1e-10),toTicks(-1.23e-9)]
let worst=0
for(let material=0;material<9;material++)for(const seed of [1,8322,13130,12000000]){
 for(const u of [-3581000,-.004096,0,.004096,1.81,2198374]){
   const point=[toTicks(u),toTicks(-u*.524)]
   const {offset,cell,axes}=lattice(material,seed,point)
   const exact=point.map((x,i)=>x+offset[i])
   const centre=lattice(material,seed,exact)
   assert.deepEqual(centre.cell,cell)
   assert.deepEqual(centre.offset,[0n,0n])
   assert(Math.hypot(...offset.map(Number))/2**80<5e-9)
   const near=lattice(material,seed,exact.map((x,i)=>x+delta[i]))
   assert.deepEqual(near.cell,cell)
   assert.deepEqual(near.offset,delta.map(x=>-x))
   const [a,b,c,d]=axes
   assert(a*d-b*c>0)
   const pitch=[[6.216,5.2],[5.92,5.88],[5.696,5.696],[6.03,6.03],[6.216,6.32],[5.768,5.49472],
     [5.82,6.402],[5.733,6.3063],[20*.36149/Math.SQRT2,22*.36149*Math.sqrt(3/8)]][material]
   worst=Math.max(worst,Math.abs(Math.hypot(a,c)*pitch[0]-1),Math.abs(Math.hypot(b,d)*pitch[1]-1))
   const farther=lattice(material,seed,[exact[0]+((1n<<92n)+500000000n)/1000000000n,exact[1]])
   assert.notDeepEqual(farther.cell,cell)
   assert(farther.offset.every(x=>x>=-1n&&x<=1n))
 }
}
assert(worst<.0013,'excess strain')
console.log('216 crystal addresses. Maximum nominal strain',worst)
