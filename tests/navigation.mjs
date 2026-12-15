import assert from 'node:assert/strict'
import {surfaceOf,escapeAction,recordStep} from '../dist/navigation.js'

for(let mask=0;mask<32;mask++){
 const [busy,sheet,scope,orbit,ready]=[1,2,4,8,16].map(n=>!!(mask&n))
 const state=surfaceOf({busy,sheet,scope,orbit,ready})
 if(!ready||busy)assert.equal(state,'locked')
 else if(sheet)assert.equal(state,'sheet')
 else if(scope)assert.equal(state,'scope')
 else assert.equal(state,orbit?'orbit':'camera')
}
const layers={probe:true,subject:true,walk:true,pan:true,clean:true}
for(const key of Object.keys(layers)){
 assert.equal(escapeAction(layers),key)
 layers[key]=false
}
assert.equal(escapeAction(layers),null)
const trail=[]
for(let i=0;i<10;i++)recordStep(trail,i,false)
assert.deepEqual(trail,[2,3,4,5,6,7,8,9])
recordStep(trail,10,3)
assert.deepEqual(trail,[2,3,4])
recordStep(trail,5,true)
assert.deepEqual(trail,[2,3])
recordStep(trail,4,0)
assert.deepEqual(trail,[])
console.log('Navigation ownership, dismissal priority and bounded history passed.')
