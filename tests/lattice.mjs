// Address a representative atom without reference to a gate, tile cache
// or detector. Check the same point on either side of signed 4096 nm
// boundaries, including at a planetary floating origin.
import {strict as assert} from 'node:assert'
import {lattice} from '../dist/lattice.js'
import {compositions} from '../dist/composition.js'
const toTicks=v=>BigInt(Math.round(v*2**80))
const delta=[toTicks(2.1e-10),toTicks(-1.23e-9)]
// A step across and one up in nm, from the published edges of the cells.
const step=Math.sqrt(3),fcc=a=>[20*a/Math.SQRT2,22*a*Math.sqrt(3/8)],hcp=a=>[20*a,11*a*step],trigonal=a=>[8*a,5*a*step]
const pitches=[[6.216,5.2],[5.92,5.88],[5.696,5.696],[6.03,6.03],[6.216,6.32],[5.768,5.49472],[5.82,6.402],[5.733,6.3063],fcc(.36149),
 trigonal(.4988),[3*1.5202,12*.5679*Math.sin(118.43*Math.PI/180)],fcc(.404958),hcp(.26648),hcp(.295),trigonal(.50346),[9*.45937,9*.45937],
 [8*.5430941,11*.5430941/Math.SQRT2],[6*.7121,9*.4851],[6,6],fcc(.352387),fcc(.40862),fcc(.49505)]
let worst=0,count=0
assert.equal(pitches.length,compositions.length)
for(const [material,pitch] of pitches.entries())for(const seed of [1,8322,13130,12000000]){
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
   worst=Math.max(worst,Math.abs(Math.hypot(a,c)*pitch[0]-1),Math.abs(Math.hypot(b,d)*pitch[1]-1))
   const farther=lattice(material,seed,[exact[0]+((1n<<92n)+500000000n)/1000000000n,exact[1]])
   assert.notDeepEqual(farther.cell,cell)
   assert(farther.offset.every(x=>x>=-1n&&x<=1n))
   count++
 }
}
assert(worst<.0013,'excess strain')
console.log(count+' crystal addresses. Maximum nominal strain',worst)
