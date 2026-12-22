// A far off-axis ray must not fall through the local tangent plane at
// exactly 1,200 metres. Test the analytic fallback outside the survey.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {waterfrontView} from './seattle.mjs'
const {g}=waterfrontView()
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const empty=new Float32Array(12)
lens.upload(empty,empty)
const sweep=(angle,x=0)=>{
 const s={...g,target:[x,350,0],distance:0,yaw:0,pitch:angle*Math.PI/180,ox:-x}
 lens.set(pack(s))
 return lens.pick(80,45,160,90)
}
const radius=6371000
const horizon=Math.atan(Math.sqrt((2*radius*350-640**2)/radius**2))*180/Math.PI
let previous
for(let i=240;i>=6;i--){
 const angle=i/10
 const h=sweep(angle)
 if(angle<horizon){assert.equal(h[0],-2,'ray below geometric depression should see sky');continue}
 assert(h[0]!==-2&&h[1]>0,'hole in geographic horizon at '+angle+'°')
 assert(!previous||h[1]>previous,'ground depth folded back')
 const adjacent=sweep(angle,162)
 assert(Math.abs(adjacent[1]/h[1]-1)<2e-5,'rebase moved the curved ground')
 previous=h[1]
}
assert.equal(sweep(-2)[0],-2)
assert.equal(sweep(horizon-.002)[0],-2)
assert.notEqual(sweep(horizon+.02)[0],-2)
console.log('Continuous curved tangent plane in 235 directions and two local frames.')
