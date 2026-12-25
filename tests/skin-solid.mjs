// A smooth triangle with a colour at each corner (solid 26): its words, its box, and
// how the processor kernel sees it. tests/device-parity.mjs compares that with the GPU
// (herd), tests/skin-view.mjs looks at it in motion, with its shadow.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,rng} from '../dist/world.js'
import {pointRay} from '../dist/stage.js'
import {tree} from '../dist/streets.js'
import {hierarchy,parts} from '../dist/actors.js'
import {tint,themeOf} from '../dist/solids.js'
import {selection} from '../dist/inspection.js'
import {shapeOf} from '../dist/draw-lists.js'
import {substances,substanceId} from '../dist/substance.js'
import {packNormal,unpackNormal,packColour,unpackColour,packColours,unpackColours,skinWords,skinFacet} from '../dist/skin-words.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'
import {egg} from './skin-fixture.mjs'

const random=rng(2611),between=(a,b)=>a+(b-a)*random(),{hypot,abs,max,min}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/hypot(...a))
const degrees=(a,b)=>2*Math.asin(min(1,hypot(...sub(a,b))/2))*180/Math.PI

// Every direction, a third of them close to the horizon, where the square is folded.
let lean=0
for(let i=0;i<200000;i++){
 const n=unit([between(-1,1),i%3?between(-1,1):between(-.01,.01),between(-1,1)]),code=packNormal(...n)
 assert(Number.isInteger(code)&&code>=0&&code<2**24&&Math.fround(code)===code,'a float keeps every code')
 lean=max(lean,degrees(unpackNormal(code),n))
}
for(const n of [[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])assert(degrees(unpackNormal(packNormal(...n)),n)<1e-6,'an axis is exact')
assert(lean<.1,'a packed normal is off by '+lean+' degrees')
for(let i=0;i<65536;i++)assert.equal(packColour(...unpackColour(i)),i)
for(let i=0;i<20000;i++){
 const three=[0,1,2].map(()=>[random(),random(),random()]),words=packColours(...three)
 assert(words.every(v=>Number.isInteger(v)&&v>=0&&v<2**24))
 unpackColours(...words).forEach((c,j)=>c.forEach((v,k)=>assert(abs(Math.sqrt(v)-Math.sqrt(three[j][k]))<=.5/(k===1?63:31)+1e-9)))
}
// A mesh keeps packed words and gets the same triangle.
const body=egg([0,0,0],[.3,.2,.5],{rings:5,sides:6}),whole=Float32Array.from(body.flat())
const P=[[1,2,3],[4,5,6.5],[-7,8,9]],N=[[0,1,0],[.6,-.8,0],[0,.6,.8]],C=[[.1,.2,.3],[.9,0,1],[.4,.5,.6]],one=[],two=[]
skinWords(one,0,...P,...N,...C,113)
skinFacet(two,0,P.flat(),N.map(n=>packNormal(...n)),C.map(c=>packColour(...c)),0,1,2,113)
assert.deepEqual(one,two)
assert.equal(themeOf(one,0),313);assert.equal(shapeOf(26,313),1,'the rasterizer draws it as a flat triangle')

// The box of every leaf of a moving packet holds the corners and little else. The words
// that say elsewhere how fast a solid moves are a corner here, and widen nothing.
parts.set(whole)
const packet=hierarchy([{first:0,end:body.length}],body.length,.5,yard())
let leaves=0
for(let j=4;j<packet[1];j+=8)if(packet[j+7]){
 const q=packet.subarray(packet[j+7],packet[j+7]+16),corners=[[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]]
 for(let c=0;c<3;c++){
   const v=corners.map(p=>p[c]);leaves++
   assert(packet[j+c]<min(...v)&&packet[j+c]>min(...v)-.001,'the box of a skin starts at its corners')
   assert(packet[j+4+c]>max(...v)&&packet[j+4+c]<max(...v)+.001,'and ends there')
 }
}
assert.equal(leaves,3*body.length)

const atlas=read('dist/type.bin'),cams=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))),lens=cams[0]
const at=[0,40,0],size=[.3,.22,.55],fur=substanceId('fur')
const view=(from,to,length)=>{const [x,y,z]=sub(to,from);return yard({target:from,yaw:Math.atan2(x,z),pitch:-Math.atan2(y,hypot(x,z)),lens:length,distance:0})}
function look(items,s,moves){
 const f=yardFrame(s,moves?[]:items);if(moves)f.dynamic=tree(items)
 for(const cam of cams){cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)}
}
// Rays against the triangles themselves, from everywhere: the first of them, no gap
// between two, and a normal between those of the corners on the side of the ray.
const mesh=egg(at,size,{rings:12,sides:18}),flat=mesh.map(q=>[[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]])
function meets(p,d){
 let best=Infinity
 for(const [a,b,c] of flat){
   const ab=sub(b,a),ac=sub(c,a),o=sub(p,a),r=cross(d,ac),q=cross(o,ab),e=dot(ab,r),u=dot(o,r)/e,w=dot(d,q)/e,t=dot(ac,q)/e
   if(u>=-1e-9&&w>=-1e-9&&u+w<=1+1e-9&&t>1e-6)best=min(best,t)
 }
 return best
}
let rays=0,met=0,slope=0
for(let i=0;i<60;i++){
 const a=between(-3,3),b=between(-1.4,1.4),inner=i%6===5,far=inner?0:between(1,4),from=at.map((v,k)=>v+far*[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)][k])
 // Six of them look out from inside: a skin has two sides.
 const s=view(from,inner?at.map((v,k)=>v+[Math.sin(a),0,Math.cos(a)][k]):at,inner?24:40*far)
 look(mesh,s,i&1)
 for(let j=0;j<40;j++){
   const x=between(0,300),y=between(0,300),d=unit(pointRay(s,300,300,x,y)),want=meets(from,d),[hit,same]=cams.map(cam=>[...cam.pick(x,y,300,300,true)])
   assert.deepEqual(hit,same,'both builds of the kernel, bit by bit');rays++
   if(want===Infinity){assert.notEqual(hit[5],26,'a hit beside the body');continue}
   met++
   assert.equal(hit[5],26,'a ray went through the skin');assert.equal(hit[9],200+fur)
   const p=hit.slice(2,5),n=hit.slice(6,9),t=hypot(...sub(p,from))
   assert(abs(t-want)<2e-5*(1+want)+1e-5,t+' is not '+want)
   const o=sub(p,at).map((v,k)=>v/size[k]**2),round=unit(o).map(v=>inner?-v:v)
   assert(abs(hypot(...n)-1)<1e-4&&dot(n,d)<0,'a normal looks at the eye')
   if(dot(round,d)<-.1)slope=max(slope,degrees(n,round))
 }
}
assert(met>.4*rays,'too few rays meet the body')
assert(slope<4,'the smooth normal is off by '+slope+' degrees')
assert.equal(selection(lens.pick(150,150,300,300)).name,substances[fur].label)

// Many small ones look like the round body that they stand for, in the sun and in its
// own shadow, whether they stand still or move.
const w=72,h=48,n=12,rgb=[.4,.25,.12],skins=egg(at,size,{rings:28,sides:44,paint:()=>rgb})
const ground=[0,38.9,0,7,6,.05,6,1,0,.4,200+substanceId('lime-render'),0,17,0,0,1]
function picture(s,still,moving){
 const f=yardFrame(s,still);if(moving)f.dynamic=tree(moving)
 lens.upload(f.geometry,f.dynamic,atlas);lens.set(f.params)
 return Float64Array.from(lens.batch(w,h,0,h,0,n),v=>min(1,v/n))
}
let worst=0
for(const [az,alt] of [[2.5,.72],[-2.2,1.1]]){
 const s=Object.assign(view([1.1,40.7,-2.4],[0,39.8,0],50),{az,alt})
 const bare=picture(s,[ground]),round=picture(s,[ground,solid(...at,9,...size,{id:fur,k:tint(rgb)})])
 for(const skin of [picture(s,[ground,...skins]),picture(s,[ground],skins)]){
   let off=0,all=0
   for(let i=0;i<skin.length;i++){off+=abs(skin[i]-round[i]);all+=abs(bare[i]-round[i])}
   assert(all>30,'the body is hardly in the picture');worst=max(worst,off/all)
 }
}
assert(worst<.09,'a tessellated body looks different: '+worst)
console.log('Skins passed. Normals within',lean.toFixed(3)+' degrees packed and',slope.toFixed(2),'on a coarse body,',met,'rays met it, a fine one differs by',worst.toFixed(3),'of what it changes')
