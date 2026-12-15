// Hold frames in flight deliberately. A drag must keep producing frames
// even when the pointer updates faster than the optical worker.
import assert from 'node:assert/strict'
import {earthCamera} from '../dist/earth-camera.js'
import {orbitView,pins} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'

const messages=[],drawn=[]
let worker,disposed=false
globalThis.Worker=class{
 constructor(){worker=this}
 postMessage(data){messages.push(structuredClone(data))}
 terminate(){disposed=true}
}
globalThis.createImageBitmap=async x=>x
globalThis.devicePixelRatio=1
globalThis.ImageData=class{constructor(image){this.image=image}}
const labels=new Set()
const film={
 classList:{add:s=>labels.add(s),remove:s=>labels.delete(s)},
 getContext(type){
   assert.equal(type,'2d')
   return {putImageData:frame=>drawn.push(frame.image)}
 }
}
const button={title:'Shutter',setAttribute(){},classList:{toggle(){}}}
const status={}
const assets={globe:1,region:2,sound:3,cities:4,noiseMap:5,chart:6}
const district={key:'seattle',map:{water:[]},world:{hour:9},edits:{objects:[]}}
let pin=pins[0],metres=600
const engine={film:()=>({
 view:orbitView({...pin,progress:orbitProgress(metres)},1000,700),
 sun:[1,0,0],clouds:{phase:.2,amount:.3},key:7,chartState:2,district,assets
})}
const camera=earthCamera(film,engine,{seed:8322},button,status,assert.fail,null,'shared module')
function done({id,width,height,samples,motion},elapsed=25){
 worker.onmessage({data:{id,width,height,samples,elapsed,finished:true,image:id,district:'seattle'}})
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const drag=()=>{camera.invalidate();camera.trace(false,true)}
drag()
await flush()
assert.equal(messages[0].module,'shared module')
const first=messages[1]
assert(first.motion&&first.samples===1&&first.site.map&&first.chart&&first.images.length===5)
for(let i=0;i<100;i++){
 metres--
 drag()
}
district.world.hour=10
district.edits.objects.push({x:1})
await flush()
assert.equal(messages.length,2)
done(first,135)
await flush()
const second=messages[2]
assert.equal(second.pose[15].toFixed(3),'0.500')
assert.equal(second.site.world.hour,10)
assert.equal(second.site.edits.objects.length,1)
assert(!second.images&&!second.chart&&!second.site.map)
assert(second.width*second.height<first.width*first.height)
assert.deepEqual(drawn,[first.id])
pin=pins.find(p=>p.city==='paris')
district.key=pin.city;district.map={water:[1]};assets.chart=8
drag()
done(second)
await flush()
assert.deepEqual(drawn,[first.id],'do not display the previous pin')
const next=messages[3]
assert.equal(next.chart,8)
assert.deepEqual(next.site.map,district.map)
assert(!next.images)
camera.trace()
done(next)
const idle=messages[4]
assert(!idle.motion&&idle.samples===2&&idle.width*idle.height<=420000)
drag()
done(idle)
assert.deepEqual(drawn,[first.id,next.id],'ignore cancelled refinement')
const last=messages.at(-1)
done(last)
camera.trace()
const settled=messages.at(-1)
done(settled)
assert(labels.has('efNegative'))
assert.equal(status.textContent,'Path traced · District · 2 spp')
camera.trace(true)
const save=messages.at(-1)
assert(camera.saving&&save.save&&save.samples===4)
camera.clear()
done(save)
assert.equal(camera.saving,false)
assert.equal(drawn.at(-1),settled.id)
camera.dispose()
assert(disposed)
console.log('Earth camera passed motion coalescing, map residency, pin changes, refinement, cancellation and teardown.')
