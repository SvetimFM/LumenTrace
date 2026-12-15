import assert from 'node:assert/strict'
import {orbitHeight,transition} from '../dist/earth-flight.js'
import {instant,localClock,orbitView,sunlightVector} from '../dist/earth-navigation.js'
import {snapshotOrbit,orbitShot,orbitTitle,orbitData} from '../dist/earth-record.js'

const districts={
 seattle:{objects:[{x:-124.375,y:252,z:1}],ox:-192,oz:0},
 london:{objects:[{x:100,text:'unrelated edit'}]}
}
const settings={film:3,wb:4450,iso:200,sensor:2,ev:-1,raw:1,coating:2}
const source={date:'2026-08-05',hour:21.12345,time:183,weather:.65,wind:1.1,rain:.2,
 lat:47.60777757,lon:-122.34273194,seed:8322,districts}
const pin={lat:37.56125,lon:130.71413}
const clock=localClock(instant(source),pin)
assert.notEqual(clock.date,source.date)
const district={district:'seattle',width:1920,height:960,samples:4,digital:new Blob(['DNG'])}
let n=0
for(const azimuth of [-4.372,1.2,0,3.14])for(let i=0;i<=17;i++)for(const eye of [null,{lat:38.2451,lon:-179.991}]){
 const state={...pin,yaw:azimuth,progress:transition*i/17,eye}
 const recipe=snapshotOrbit(source,state,settings)
 assert(!('districts' in recipe.source))
 const item=orbitShot(recipe,districts,{...district,district:null},'jpeg',2.1)
 assert.equal(item.orbit.districts,null)
 assert.equal(item.scene.date,clock.date)
 assert.equal(item.scene.hour,clock.hour)
 assert.equal(item.raw,district.digital)
 assert.deepEqual(item.orbit.settings,settings)
 assert(!orbitTitle(item.orbit).includes('37.56125'))
 assert(!orbitData(item.scene).join(' ').includes('130.71413'))
 const replay=structuredClone(item.orbit)
 assert.deepEqual(orbitView(replay.state,997,813),orbitView(state,997,813))
 assert.deepEqual(sunlightVector(replay.source),sunlightVector(source))
 assert.equal(orbitHeight(replay.state.progress),orbitHeight(state.progress))
 n++
}
const local=orbitShot(snapshotOrbit(source,{...pin,yaw:1,progress:transition},settings),
                      districts,district,'jpeg',.4)
assert.deepEqual(Object.keys(local.orbit.districts),['seattle'])
assert(!JSON.stringify(local).includes('unrelated edit'))
districts.seattle.objects[0].x=0
assert.equal(local.orbit.districts.seattle.objects[0].x,-124.375)
console.log(n+' orbital Gallery poses, clocks, illumination and local edit snapshots passed.')
