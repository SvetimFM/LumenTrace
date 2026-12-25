import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {attach,buildCity,detailView,street} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {barriers,move} from '../dist/walk.js'
import {clearPlatform} from '../dist/observatory.js'
const key='orbit'
const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' versus '+b)
for(const seed of [7193,1245,16000000]){
 const g=attach(key,generateField(key,seed))
 const s=frameField(street(key,'Far Meridian'),'orbit')
 s.seed=seed
 for(const lens of [6,23,2400]){
   s.lens=lens
   const city=buildCity(s,detailView(s))
   assert(city.stats.instruments>3000)
   const grid=barriers(city.static)
   const count=(city.static.length-city.static[1])/16
   assert(count<=cityLimit&&city.static.every(Number.isFinite))
   for(let j=city.static[1];j<city.static.length;j+=16){
     const [x,,z,t,w]=city.static.subarray(j,j+5)
     if(t===9&&city.static[j+10]===82)assert(!clearPlatform(g,x,z,w))
   }
   for(const y of [1.63,2.25]){
     // Walk down the rail, cross both service conduits, enter the tube,
     // reach the sealed hatch, backtrack and approach the shuttle.
     const camera=[0,y,-11]
     move(grid,camera,0,17);close(camera[2],6)
     move(grid,camera,24,0);close(camera[0],24)
     move(grid,camera,10,0);assert(camera[0]>=24&&camera[0]<30)
     move(grid,camera,-camera[0]-9,0);close(camera[0],-9)
   }
   console.log(seed,lens,count,'station walk and clearance passed')
 }
}
assert.equal(clearPlatform({ox:192,oz:-192},-179,198,.25),true)
assert.equal(clearPlatform({ox:192,oz:-192},-85,218,.25),false)
