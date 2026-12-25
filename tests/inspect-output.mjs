import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street} from '../dist/streets.js'
import {object,pack,generate} from '../dist/world.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {History} from '../dist/temporal.js'
import {dng} from '../dist/dng.js'
import {response,projectLens} from '../dist/negative.js'
import {recordSensor} from '../dist/exposure.js'

attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
const city=()=>street('tokyo','Shibuya','2026-06-14',20.5)
const base='https://example.org/'
const hash=s=>new URL(linkTo(s,base)).hash
const parse=h=>JSON.parse(Buffer.from(h.slice(3),'base64url'))
const encode=a=>'#v='+Buffer.from(JSON.stringify(a)).toString('base64url')
// A public, pre-inspection v1 link must still work, even on hashchange
// while the current document has an active close-up.
const old='#v=WzEsWzI0LDQsMTEsMC4wMDgsMTAwLDU0MDAsMCwtMSwwLDEuNzEsLTAuMDUsMCxudWxsLG51bGwsMCwwLC0wLjc4NjIwMiwtMC4yNzM3MDgsMSwwLjcyLDAsMC43LDAuNjQsMy42LDAsMSwxLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsMC4yNywwLDEuMzMzLDAsbnVsbCxudWxsLG51bGwsMSwwLDAuOF0sWy0wLjExMDIxNCwxLjYyLC0wLjc0MDk1NF0sW10sW10sMSxudWxsXQ'
const eye=[.0000008592,-12.758824009,-.00001257934]
const inspect={point:[.000001198,-12.758912653,.002950336],ratio:43562.143816499,name:'Tree bark',deep:true}
const s={...city(),target:eye,pitch:.0293904417,yaw:.000114246,lens:86,optic:0,stop:4.12345678,
 focus:.002964122238,objects:[object(.000001198,-12.758912653,.502950336,.5,0,'Chrome')],
 inspect:{...inspect,home:{privatePin:true,lat:43.88776,profile:'secret'},extra:'secret'}}
const prior=restoreLink(s,old)
assert.equal(prior.inspect,undefined)
assert.equal(prior.lens,24)
assert.equal(prior.focus,11)
assert.deepEqual(prior.target,[-.110214,1.62,-.740954])
assert.equal(parse(hash(city())).length,7)
const h=hash(s),recipe=parse(h)
assert(h.length<1500)
assert(!/secret|43\.88776|privatePin/.test(JSON.stringify(recipe)))
const restored=restoreLink(city(),h)
assert.deepEqual(restored.inspect,inspect)
assert.deepEqual(restored.target,eye)
for(const key of ['yaw','pitch','lens','optic','stop','focus'])assert.equal(restored[key],s[key])
assert.equal(restored.objects[0].x,s.objects[0].x)
assert.equal(restored.objects[0].z,s.objects[0].z)
for(const [ratio,deep,focus] of [[1,false,.002],[100000,true,1000]]){
 const scene={...s,inspect:{...inspect,ratio,deep},focus,target:[-550,-550,550]}
 const copy=restoreLink(city(),hash(scene))
 assert.deepEqual(copy.inspect,scene.inspect)
 assert.equal(copy.focus,focus)
 assert.deepEqual(copy.target,scene.target)
}
for(const invalid of [{key:'pin-private'},{privatePin:true},{optic:1},{focus:.001},{target:[0,-551,0]}]){
 assert.equal(linkTo({...s,...invalid},base),null)
}
for(const unsupported of [generate(0),{...city(),privatePin:true}])assert.equal(restoreLink(unsupported,h),unsupported)
for(const [slot,index,value] of [[9,0,551],[9,1,-551],[9,2,null],[9,3,0],[9,3,100001],[9,3,'1'],
 [9,4,'<script>'],[9,4,'x'.repeat(29)],[9,5,4],[9,5,-1],[9,5,1.5],[9,6,-1.51],[9,6,3.01],[9,6,'1'],[9,7,0],[1,2,.001],[1,13,1],[1,11,1],[2,1,-551]]){
 const bad=structuredClone(recipe),initial=city()
 bad[slot][index]=value
 assert.equal(restoreLink(initial,encode(bad)),initial)
}

// The flag of a deep view also carries the choice of the drawings.
for(const [flag,deep,view] of [[0,false],[1,true],[2,false,'model'],[3,true,'model']]){
 const saved=structuredClone(recipe);saved[9][5]=flag
 const {inspect:d}=restoreLink(city(),encode(saved))
 assert.equal(d.deep,deep);assert.equal(d.view,view)
 assert.equal(parse(hash({...s,inspect:{...d,home:null}}))[9][5],flag)
}
for(const meter of [-1.5,0,2.73,3])assert.equal(restoreLink(city(),hash({...s,inspect:{...inspect,meter}})).inspect.meter,meter)
const history=new History(),u=pack(restored),device={}
u[1020]=800
const frame=t=>history.write(u,restored,800,400,device,t)
assert(!frame(0)&&frame(16))
u[45]/=2
assert(!frame(32)&&frame(48))
u[46]/=2
assert(!frame(64)&&frame(80))
restored.inspect.deep=false
assert(!frame(96)&&frame(112))

const physical={...s,inspect:{...inspect,deep:false,ratio:16}}
assert.equal(response(physical,1800,1200).pixel,20/16)
assert.equal(response(physical,1800,1200).airy,response({...s,inspect:null},1800,1200).airy)
assert.equal(response(s,1800,1200).aperture,null)
const impulse=new Float32Array(256*128*3)
impulse[3*(256*64+128)]=1
assert.deepEqual(projectLens(impulse.slice(),256,128,s,{coating:2}),impulse)
assert.notDeepEqual(projectLens(impulse.slice(),256,128,physical),impulse)

// Stand in for browser scheduling, keeping the actual sensor worker code.
const {Worker,self}=globalThis
try{
 globalThis.self={}
 await import('../dist/sensor-worker.js')
 globalThis.Worker=class{
   postMessage(data){
     assert.deepEqual(data.s.inspect,{ratio:inspect.ratio,deep:true})
     globalThis.self.postMessage=data=>this.onmessage({data})
     globalThis.self.onmessage({data})
   }
   terminate(){}
 }
 const capture=await recordSensor(impulse.slice(),256,128,s,{coating:2},new AbortController().signal)
 assert.equal(capture.profile.pinhole,true)
 assert.match(Buffer.from(await capture.raw.arrayBuffer()).toString('latin1'),/Pinhole inspection/)
}finally{
 globalThis.Worker=Worker
 globalThis.self=self
}

// Decode the actual EXIF directory, including the large unsigned numerator
// in DigitalZoomRatio. A pinhole must not carry an FNumber.
const shot={codes:new Uint16Array(16),w:4,h:4,profile:{mono:false},headroom:1}
for(const detail of [undefined,{...inspect,ratio:2.5,deep:false},inspect,{...inspect,ratio:100000}]){
 const data=await dng(shot,{...s,inspect:detail}).arrayBuffer()
 const view=new DataView(data),u16=k=>view.getUint16(k,true),u32=k=>view.getUint32(k,true)
 function directory(start){
   const tags=new Map()
   for(let i=0;i<u16(start);i++){
     const k=start+2+12*i,t=u16(k+2),p=u32(k+8)
     if(t===2)tags.set(u16(k),Buffer.from(data,p,u32(k+4)-1).toString())
     else if(t===5)tags.set(u16(k),u32(p)/u32(p+4))
     else tags.set(u16(k),p)
   }
   return tags
 }
 const root=directory(u32(4)),exif=directory(root.get(34665))
 assert.equal(exif.get(37386),s.lens)
 assert.equal(exif.get(33434),s.shutter)
 if(detail)assert(Math.abs(exif.get(41988)-detail.ratio)<.00002)
 else assert(!exif.has(41988))
 if(detail?.deep){
   assert(!exif.has(33437))
   assert.match(exif.get(42036),/pinhole/i)
   assert.match(root.get(270),/pinhole/i)
 }else assert(Math.abs(exif.get(33437)-s.stop)<1e-6)
}
console.log('Inspection links, precise poses, v1 compatibility, privacy, temporal resets and DNG metadata passed')
