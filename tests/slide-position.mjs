// An old bookmark can be far from the slide origin and have thousands
// of fractional bits. Its SI field must retain nanometre neighbours and
// must round-trip a second, sub-femtometre pick.
import assert from 'node:assert/strict'
import {sceneFrame} from '../dist/scene-frame.js'
import {specimenScene,specimenInfo,travelScale,selectSpecimen} from '../dist/specimen.js'
import {readSlide,slideLink} from '../dist/matter.js'
import {edgeOf,entryField,fieldOf} from '../dist/matter-depth.js'
import {lattice} from '../dist/lattice.js'
const url='https://example.org/drop.html'
const w=640,h=360
const failed=[]
const frame=m=>sceneFrame(specimenScene(m),{aspect:w/h}).params
const ids=new Set()
for(const sign of [-1n,1n])for(const bits of [84,512,3500]){
 let base=readSlide(url+'?slide=0&seed=8322')
 const span=BigInt(entryField(base)*2**edgeOf(base))
 const at=(x,y)=>readSlide(slideLink({...base,x,y,bits},url))
 const dyadic=(n,b)=>sign*n<<BigInt(bits-b)
 const X=dyadic(1n,-37),Y=dyadic(-3n,-34)
 for(const i of [0n,1n,15n,32n,60n,71n,90n]){
   const x=X+dyadic(i,20),y=Y-dyadic(4n*i,20)
   const tick=q=>{
     const d=1000000000n<<BigInt(bits)
     const v=q*span<<80n
     return (v+(v<0n?-1n:1n)*(d>>1n))/d
   }
   const expected=lattice(0,base.seed,[tick(x),tick(y)])
   const m=at(x,y)
   assert(m,'Historical centre')
   const id=specimenInfo(m,w/h).id
   if(bits===84)ids.add(id)
   else assert(ids.has(id))
   travelScale(m,Math.log2(fieldOf(m,w,h)/.00000065),0,0,0,0,w,h)
   const u=frame(m)
   const cell=expected.cell.map(c=>Number(BigInt.asUintN(32,BigInt(c))))
   if(cell[0]!==u[1572]+65536*u[1573]||cell[1]!==u[1574]+65536*u[1575])failed.push([Number(sign),bits,String(i),'lattice'])
   assert(selectSpecimen(m,.1,.02,w,h))
   const reopened=readSlide(slideLink(m,url))
   if(!reopened||specimenInfo(reopened,w/h).parent!==id)failed.push([Number(sign),bits,String(i),'ancestry'])
   else assert.deepEqual(frame(reopened),frame(m))
 }
 // Two sites below the old 24-bit hash step must still be distinct.
 const id=x=>specimenInfo(at(x,Y),w/h).id
 if(id(X)===id(X+dyadic(1n,46)))failed.push([Number(sign),bits,'alias'])
}
console.log('Historical positions',ids.size,'failures',failed.length)
assert.deepEqual(failed.slice(0,5),[])
assert.equal(ids.size,14)
