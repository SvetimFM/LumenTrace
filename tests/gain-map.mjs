// A photograph with its lights: what the sensor cut off comes back through the map, the
// ordinary picture stays as it was, and every length in the file leads to the right place.
import assert from 'node:assert/strict'
import {lostLights,withLights,lightsOf} from '../dist/gain-map.js'
import {negative,response} from '../dist/negative.js'
import {tone,decode,room} from '../dist/highlights.js'
import {generate,exposure} from '../dist/world.js'
import {printBlob} from '../dist/photograph.js'

const s={...generate(0,8322),auto:true,ev:0,wb:5400,film:0,sensor:0,optic:0,stop:4,iso:100},w=96,h=64
// Patches of 16 x 16 in the middle of the picture, from grey to twelve times white.
const levels=[.2,.8,1.4,2,3,6,12],film=scale=>{
 const rgb=new Float32Array(3*w*h).fill(.1)
 levels.forEach((v,i)=>{for(let y=24;y<40;y++)for(let x=0;x<12;x++)rgb.set([v*scale,.5*v*scale,.1],3*(y*w+x+12*i))})
 return rgb
}
const profile=response(s,w,h),factor=2**exposure(s)*798/1024
const map=lostLights(film(1),w,h,s,profile)
assert.deepEqual([map.w,map.h,map.data.length],[24,16,4*24*16])
levels.forEach((v,i)=>{
 const X=3*i+1,Y=8,dx=(4*X+2)/w-.5,dy=(4*Y+2)/h-.5,x=v*factor*(1-1.06*(dx*dx+dy*dy)),end=profile.saturation/profile.electrons*798/1024
 for(const [c,share] of [[0,1],[1,.5]]){
  const gain=2**(2*map.data[4*(Y*24+X)+c]/255),was=decode(tone(Math.min(x*share,end))),wanted=decode(tone(x*share,room()))
  assert(Math.abs((was+1/64)*gain-1/64-wanted)<.012*(1+wanted),`${v}: ${(was+1/64)*gain-1/64} instead of ${wanted}`)
  if(x*share<=1)assert.equal(gain,1,'Something below white changed')
 }
})
assert.equal(lostLights(film(.05),w,h,s,profile),null,'A picture without lights got a map')

// The sensor sees the same light, and so the ordinary picture has the same pixels.
const plain=negative(film(1),w,h,s,{raw:0}),bright=negative(film(1),w,h,s,{raw:0,lights:true})
assert.deepEqual(plain.rgb,bright.rgb);assert.equal(plain.lights,undefined);assert(bright.lights)

const jpeg=(name,n)=>Uint8Array.from([255,0xd8,255,0xe0,0,16,...Buffer.from('JFIF\0'),1,1,0,0,1,0,1,0,0,255,0xda,0,2,...Buffer.from(name.repeat(n)),255,0xd9])
const photo=jpeg('photo',700),small=jpeg('map',40),file=withLights(photo,small),view=new DataView(file.buffer)
const same=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))===0
// Reads one picture as a viewer does, segment by segment.
function walk(at){
 const from=at,parts=[];assert.equal(view.getUint16(at),0xffd8);at+=2
 while(view.getUint16(at)!==0xffda){const n=view.getUint16(at+2);parts.push({marker:view.getUint16(at),at:at+4,data:file.subarray(at+4,at+2+n)});at+=2+n}
 return {from,parts,scan:at,name:b=>parts.find(p=>Buffer.from(p.data).includes(b))}
}
const front=walk(0),list=front.name('MPF\0'),head=list.at+4,entry=k=>[0,4,8].map(i=>view.getUint32(head+50+16*k+i))
const [,size,zero]=entry(0),[,length,offset]=entry(1),behind=walk(head+offset)
assert.equal(zero,0);assert.equal(size,behind.from);assert.equal(head+offset+length,file.length)
assert(same(file.subarray(front.scan,size),photo.subarray(20)),'The photograph itself changed')
assert(same(file.subarray(behind.scan),small.subarray(20)))
assert(Buffer.from(front.name('GainMap').data).includes(`Item:Length="${length}"`))
const facts=behind.name('urn:iso:std:iso:ts:21496:-1\0'),numbers=new DataView(file.buffer,facts.at+28+5)
const fraction=i=>numbers.getInt32(8*i)/numbers.getInt32(8*i+4)
assert.deepEqual([0,1,2,3,4,5,6].map(fraction),[0,2,0,2,1,1/64,1/64]);assert.equal(facts.data.length,28+5+17*8)
assert(Buffer.from(behind.name('hdrgm:GainMapMax').data).includes('hdrgm:GainMapMax="2"'))

// Only a photograph that still has its canvas, and only as JPEG.
globalThis.ImageData=class{constructor(data,w,h){Object.assign(this,{data,w,h})}}
const canvas=name=>({getContext:()=>({putImageData(){}}),toBlob(ok,type){ok(new Blob([type==='image/jpeg'?jpeg(name,9):'png'],{type}))}})
globalThis.document={createElement:()=>canvas('map')}
const one=canvas('photo'),before=await printBlob(one,null);assert.equal(before.size,jpeg('photo',9).length)
lightsOf.set(one,map)
assert((await printBlob(one,null)).size>before.size+900)
assert.equal(await(await printBlob(one,null,'image/png')).text(),'png')
console.log('The lights come back, and the photograph is the same')
