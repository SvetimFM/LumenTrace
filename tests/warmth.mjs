// While a picture rests, the kernels of the other worlds are compiled, one at a time. No
// phone does it, nobody who saves data, and nothing starts while somebody looks around.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {mock} from 'node:test'
import {Warmth,affords,likely,pauseBefore} from '../dist/warmth.js'
import {deviceProfile} from '../dist/device.js'
mock.timers.enable({apis:['setTimeout']})
const turn=async()=>{for(let i=0;i<8;i++)await Promise.resolve()}
const desk=deviceProfile({hardwareConcurrency:10,deviceMemory:8},{width:1440,height:900},false)
const phone=deviceProfile({hardwareConcurrency:8,deviceMemory:8,maxTouchPoints:5},{width:390,height:844},true)
assert(affords(desk,{})&&!affords(phone,{})&&!affords(desk,{connection:{saveData:true}}))
assert(!affords(deviceProfile({hardwareConcurrency:8,deviceMemory:4},{width:1440,height:900},false),{}))
let idle=true;const asked=[],ends=[]
const device={prewarm:file=>{asked.push(file);return new Promise(done=>ends.push(done))}}
const w=new Warmth(desk,()=>idle,{})
w.rest(device,'habitat');mock.timers.tick(pauseBefore-1);assert.equal(asked.length,0,'it does not wait')
// Every new picture starts the pause again.
w.rest(device,'habitat');mock.timers.tick(pauseBefore-1);assert.equal(asked.length,0)
mock.timers.tick(1);assert.deepEqual(asked,['subject'],'the likeliest first, and not what is there')
w.rest(device,'habitat');mock.timers.tick(5*pauseBefore);assert.equal(asked.length,1,'two at a time')
ends.shift()();await turn();idle=false;mock.timers.tick(pauseBefore);assert.equal(asked.length,1,'somebody is looking around')
idle=true;mock.timers.tick(5*pauseBefore);assert.equal(asked.length,1,'only a finished picture asks')
w.rest(device,'habitat');mock.timers.tick(pauseBefore);assert.deepEqual(asked,['subject','rain-district'])
ends.shift()();await turn();mock.timers.tick(pauseBefore);ends.shift()();await turn();mock.timers.tick(9*pauseBefore)
assert.deepEqual(asked,['subject','rain-district','studio'],'each of them once')
const other={prewarm:async file=>{asked.push(file)}}
w.rest(other);mock.timers.tick(pauseBefore);assert.equal(asked.at(-1),'habitat','a new device has nothing')
const hand=new Warmth(phone,()=>true,{});hand.rest(other);mock.timers.tick(9*pauseBefore);await turn();assert.equal(asked.length,4)
// These are kernels that a view can ask for, and the page tells it of finished pictures.
const gpu=read('dist/gpu.js','utf8'),room=read('dist/darkroom.js','utf8')
for(const file of likely)assert(gpu.includes(`'${file}'`)&&read(`dist/${file}.wgsl`,'utf8').includes('fn '),file)
assert(/hinted\.set\(key,compiled\(/.test(gpu),'prewarm() does not tell when it is done')
assert(/new Warmth\(this\.profile,device=>!this\.lean&&/.test(room),'a card short of memory gets kernels on a guess')
assert(/if\(!this\.quick\)this\.warmth\?\.rest\(/.test(room)&&/warmth\?\.stop\(/.test(room))
console.log('A picture at rest has the other worlds ready, one kernel at a time')
