// Use the map extracts and Gallery recipe shape from the actual cameras.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cityPairs} from '../dist/city-pairs.js'
import {pins} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {snapshotOrbit} from '../dist/earth-record.js'
import {street,attach} from '../dist/streets.js'
import {waterfront} from '../dist/seasons.js'

let id=0
function air({lat,lon},height=520,eye=null){
 const state={lat,lon,eye,yaw:0,progress:orbitProgress(height)}
 return {id:++id,scene:{type:12},orbit:snapshotOrbit({},state,{}),url:'air.jpg'}
}
function ground(pin){
 const {city,name}=pin
 attach(city,JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url))))
 const s=street(city,name)
 return {id:++id,scene:s,url:'street.jpg'}
}
const roll=[]
assert.equal(cityPairs([]).size,6)
for(const pin of pins){
 const street=ground(pin),fly=air(pin)
 roll.push(fly,street)
 const pair=cityPairs(roll).get(pin.city)
 assert.equal(pair.street,street)
 assert.equal(pair.air,fly)
 for(const height of [350,520,1000]){
   const shot=air(pin,height)
   assert.equal(cityPairs([shot]).get(pin.city).air,shot)
 }
 for(const height of [349,1001,13500000])assert.equal(cityPairs([air(pin,height)]).get(pin.city).air,null)
}
assert([...cityPairs(roll).values()].every(p=>p.street&&p.air))
const [pier,tokyo]=pins
const newer=ground(pier)
Object.assign(newer.scene,waterfront(newer.scene))
assert.equal(cityPairs([newer,...roll]).get(pier.city).street,newer)
assert.equal(cityPairs([...roll,newer]).get(pier.city).street,newer)
assert.equal(cityPairs(roll).get(pier.city).street,roll[1])
const rejected=[
 null,{...newer,orbit:{}},{...newer,scene:{...newer.scene,target:[0,null,0]}},
 air(pier,520,tokyo),air({...pier,lat:pier.lat+.0001},520,pier),
 {...newer,daily:'2026-07-25'},{...newer,matter:{mode:1}},{...newer,url:null},
 ...[{privatePin:true},{key:'pin-0',originCity:'seattle'},{field:'alpine'},
     {target:[0,10,0]},{target:[0,1,321]},{ox:576},{type:7}].map(s=>({...newer,scene:{...newer.scene,...s}}))
]
assert.deepEqual(cityPairs(rejected),cityPairs([]))
console.log('All six city pairs, flight bounds, camera drift, custom pins, retakes and Gallery deletion passed.')
