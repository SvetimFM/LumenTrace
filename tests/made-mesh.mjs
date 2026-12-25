// A model that somebody brings along as a record of scene.made (dist/made-mesh.js):
// its real size, its triangles in the world, the box that stands for it where the
// model is not, and the way through a link.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as made from '../dist/made.js'
import {bring} from '../dist/made-mesh.js'
const file=name=>new Uint8Array(readFileSync(new URL('./bring/'+name,import.meta.url)))
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what}: ${a} instead of ${b}`)
await made.ready()
assert.ok(made.kinds().includes('mesh'),'the kind mesh has its home in dist/made.js')

// The box of Khronos is one metre in each direction, and glTF counts in metres.
const box=await bring('Box.glb',file('Box.glb'))
assert.ok(!box.error,box.error)
assert.match(box.what,/^mesh:[a-z0-9]{8,}$/)
assert.deepEqual(box.size,[1,1,1])
assert.equal(box.triangles,12)
assert.match(box.why,/metres/)
assert.equal(box.label,'Box')
// Node keeps no files: it says so, and the model is here for as long as the page.
assert.equal(box.stays,false)
// The same bytes are the same model, whatever the file is called.
assert.equal((await bring('Other name.glb',file('Box.glb'))).what,box.what)

// It stands in a street with its foot on the ground, turned and twice as large.
const s={type:6,time:0,target:[0,1.6,0]}
const [id]=made.add(s,[{what:box.what,at:[10,0,20],turn:[Math.PI/2,0,0],size:2,does:{box:box.size,name:box.label}}])
const r=made.at(s,id),all=[]
assert.equal(made.solidsOf(r,q=>all.push(Array.from(q))),12)
let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
for(const q of all){
 assert.ok(made.facet(q[3]),'a model is made of triangles')
 for(const [x,y,z] of [[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]]){lo=[Math.min(lo[0],x),Math.min(lo[1],y),Math.min(lo[2],z)];hi=[Math.max(hi[0],x),Math.max(hi[1],y),Math.max(hi[2],z)]}
}
;[9,0,19].forEach((v,i)=>near(lo[i],v,1e-4,'lowest corner '+i))
;[11,2,21].forEach((v,i)=>near(hi[i],v,1e-4,'highest corner '+i))
const b=made.boxOf(r)
near(b.y,1,1e-6,'the middle of its box');near(b.h,1,1e-6,'half its height');near(b.w,1,1e-6,'half its width')
// A wall for whoever walks there.
const walls=[]
made.wallsOf(s,(...w)=>walls.push(w))
assert.equal(walls.length,1)
// Among the moving parts it is one box, until the district has its triangles.
const parts=[]
made.draw(s,{begin(){},part:q=>parts.push(Array.from(q)),end(){}})
assert.equal(parts.length,1);assert.equal(parts[0][3],7)
near(parts[0][1],1,1e-6,'the box stands on the ground')

// Another colour and another substance reach every triangle.
made.change(s,id,{colour:[1,0,0],matter:'oak'})
const red=[]
made.solidsOf(made.at(s,id),q=>red.push(Array.from(q)))
assert.ok(red.every(q=>q[9]===1+65536*255&&q[10]>=200),'red oak')

// A link carries the record and its size, never the model. Where the model is not,
// a plain box of that size stands in its place.
const packed=made.pack(s),back=made.unpack(JSON.parse(JSON.stringify(packed)))
assert.deepEqual(back.made,s.made)
const far={type:6,time:0,target:[0,1.6,0]}
made.add(far,[{what:'mesh:nobodyhasthis',at:[0,0,0],does:{box:[2,3,4],name:'A ship'}}])
await made.ready(far.made)
assert.ok(made.complete(far),'a model that is elsewhere does not keep the place waiting')
const stand=[]
made.solidsOf(far.made[0],q=>stand.push(Array.from(q)))
assert.equal(stand.length,1);assert.equal(stand[0][3],7)
assert.deepEqual(stand[0].slice(4,7),[1,1.5,2])
assert.deepEqual(made.boxOf(far.made[0]).h,1.5)

// A picture is a panel of one metre height in its own proportion.
const pixels=new Uint8Array(4*8*4)
for(let i=0;i<pixels.length;i+=4){pixels[i]=i<pixels.length/2?255:0;pixels[i+2]=i<pixels.length/2?0:255;pixels[i+3]=255}
const png=new Uint8Array([0x89,0x50,0x4e,0x47,1,2,3,4,5,6,7,8])
const panel=await bring('holiday.png',png,null,async()=>({rgba:pixels,width:8,height:4}))
assert.ok(!panel.error,panel.error)
near(panel.size[1],1,1e-6,'a picture is one metre high');near(panel.size[0],2,1e-6,'and as wide as its proportion')
assert.ok(panel.triangles>=2)
// A picture that the page can not open, and files that are no models, are refused kindly.
for(const got of [await bring('broken.png',png,null,async()=>{throw Error('no')}),await bring('notes.glb',new TextEncoder().encode('hello there')),await bring('empty.obj',new Uint8Array(0))]){
 assert.ok(got.error&&/[.!]$/.test(got.error)&&!/undefined|NaN|Error:/.test(got.error),'a sentence for a person: '+got.error)
}
console.log('made-mesh ok')
