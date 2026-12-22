// Edit and seek above the same survey, then observe through a different
// device budget, the live projection and a descending movie shutter.
import assert from 'node:assert/strict'
import {nodeRoom,chartCanvas,closeRoom} from './node-room.mjs'
import {universe,pier} from '../dist/continuum.js'
import {earthAgent} from '../dist/earth-agent.js'
import {globePose} from '../dist/agent-camera.js'
import {earthScene} from '../dist/earth-render.js'
import {orbitView,localClock,instant,landing,pins} from '../dist/earth-navigation.js'
import {snapshotOrbit,orbitShot} from '../dist/earth-record.js'
import {geographic} from '../dist/geographic.js'
import {captureTrack,frameSampler} from '../dist/track.js'
import {observe} from '../dist/observation.js'
import {object} from '../dist/world.js'
const gate={width:320,height:180}
const letter=object(-70,6,-170,.3,0,'Gold')
letter.entity=19
const start={objects:[letter],ox:-80,oz:32,journal:{initial:{objects:[]},events:[{time:10.5,changes:{objects:[letter]}}]}}
const source={...universe(8322),...pier,districts:{seattle:start}}
const settings={sensor:0,auto:true,iso:100,stop:16,ev:0,shutter:.004,wb:5400,film:0}
const signal=AbortSignal.timeout(60000),state={...pier,progress:0,yaw:0}
const location=geographic(source,settings)
const origin=earthAgent({source,settings,state,signal,gate:()=>gate,exposure:{location},
  busy:()=>false,apply:p=>Object.assign(state,p)})
const room=await nodeRoom(origin.snapshot(),gate.width,gate.height,2)
chartCanvas()
try{
 const planner=await earthScene(source,signal)
 const input=async()=>planner.filmAt(orbitView(state,gate.width,gate.height),signal)
 await origin.set({altitude:410,yaw:12})
 const before=location.resolve(await input())
 const values={date:'2026-10-03',hour:16.75,time:10,wind:.15,wetness:.81,haze:.35,polarizer:47,blades:8,
    aperture:9,iso:200,wb:6000,shutter:.001,auto:false}
 const expected={date:values.date,hour:values.hour,time:10,wind:.15,rain:.81,weather:.35,polar:47,blades:8,
    stop:9,iso:200,wb:6000,shutter:.001,auto:false}
 const check=(s,t,count)=>{
   for(const [key,value] of Object.entries({...expected,time:t}))assert.equal(s[key],value,key)
   assert.equal(s.objects.length,count)
   if(count)assert.deepEqual(s.objects.map(o=>[o.entity,o.x,o.z]),[[19,-150,-138]])
 }
 const reading=await origin.set(globePose(values))
 for(const [key,value] of Object.entries(values))assert.equal(reading[key],value,key)
 const live=location.resolve(await input())
 assert.notEqual(before.scene.date,live.scene.date)
 assert.notEqual(before.scene.az,live.scene.az)
 check(observe(live.scene).scene(),10,0)
 const recipe=snapshotOrbit(source,state,settings)
 const stats={w:320,h:180,n:6,bounces:8,seconds:1,backend:'WebGPU'}
 const saved=orbitShot(recipe,source.districts,{district:'seattle',stats},'jpeg',1)
 assert.deepEqual(saved.stats,stats)
 assert.equal(recipe.settings.polar,47)
 assert.equal(recipe.settings.blades,8)
 assert.equal(landing(source,pier).hour,16.75)
 const base=origin.snapshot(),film={side:1440,ground:{city:null}}
 assert.equal(base.time,10)
 const plan={fps:10,duration:2,speed:1,easing:'linear',keyframes:[{at:1,altitude:200}]}
 const sample=frameSampler({room,base,film,signal,frames:20,fps:10,...captureTrack(base,plan,20,gate,origin)})
 for(const i of [10,0,5,4,19,1,5]){
   const {scene}=await sample(i)
   check(observe(scene).scene(),10+i/10,i>=5?1:0)
 }
 const mixed={...plan,keyframes:[{at:0,altitude:410,hour:16,haze:.75},{at:2,altitude:310,hour:17,haze:.25}]}
 const light=frameSampler({room,base,film,signal,frames:21,fps:10,...captureTrack(base,mixed,21,gate,origin)})
 for(const i of [0,20,10,8,12,6,20]){
   const {scene}=await light(i)
   assert(Math.abs(scene.hour-(16+i/20))<.000001,'time-lapse failed at '+i)
   assert(Math.abs(scene.weather-(.75-i/40))<.000001,'weather failed at '+i)
 }
 assert.equal(source.hour,16.75)
 const tokyo=pins.find(p=>p.city==='tokyo')
 await origin.set({lat:tokyo.lat,lon:tokyo.lon})
 const local=localClock(instant(source),tokyo)
 assert.equal(origin.state().hour,local.hour)
 await origin.set({hour:21.5})
 assert.equal(landing(source,tokyo).hour,21.5)
 assert.equal(recipe.source.hour,16.75)
 assert.equal(start.journal.events[0].changes.objects[0].x,-70)
 console.log('Survey, Gallery and shutter agree before and after edits, clock moves, chart reuse and rebase')
}finally{await closeRoom()}
