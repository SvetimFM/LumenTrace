import assert from 'node:assert/strict'
import {rainLight,rainPupil} from '../dist/rain-light.js'

// Reference an emitter by its ray direction, independent of lens settings.
function sample(field,x,y){
 const col=Math.floor(800*(.5+Math.atan(x/.24)/Math.PI))
 const row=Math.floor(560*(.5+Math.atan(y/.20)/Math.PI))
 const k=3*(800*row+col)
 return field.subarray(k,k+3)
}
const seed=13130
for(const index of [0,1,2]){
 const field=rainLight(index,seed)
 assert(field instanceof Float32Array)
 assert.equal(field.length,3*800*560)
 assert.strictEqual(field,rainLight(index,seed))
 let low=Infinity,high=0
 for(let i=0;i<field.length;i++){
   low=Math.min(low,field[i])
   high=Math.max(high,field[i])
 }
 assert(low>=0&&low<.01&&high>4&&Number.isFinite(high))
 if(index===0){
   const ice=sample(field,-.068,.014),amber=sample(field,.055,.022)
   assert(ice[2]>7&&ice[0]<ice[2]/2)
   assert(amber[0]>10&&amber[2]<amber[0]/2)
   assert.notDeepEqual(field,rainLight(index,seed+1))
 }else if(index===1){
   const sun=sample(field,.044,.025)
   assert(sun[0]>14&&sun[1]>9&&sun[2]<sun[1])
 }else{
   const cool=sample(field,-.071,0),warm=sample(field,.07,0)
   assert(cool[2]>2&&warm[0]>.6)
 }
 rainLight((index+1)%3,seed)
 assert.deepEqual(field,rainLight(index,seed))
}
console.log('Rain Glass light fields passed projection, emitter radiance, storage, reuse and deterministic replay.')

// Compare integrated chords with independent point sampling over the
// aperture, including a triangle where the sign of lens shift matters.
const profile={seed,lightField:0,lens:100,stop:11,focus:.2096}
const raw=rainLight(0,seed)
const R=.0005*profile.lens/(profile.focus*profile.stop)
function reference(x,y,n){
 let count=0
 const sum=[0,0,0],N=256
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const u=(2*i+1)/N-1,v=(2*j+1)/N-1
   if(u*u+v*v>1)continue
   if(n){
     const angle=Math.atan2(v,u)*n/(2*Math.PI)
     const limit=Math.cos(Math.PI/n)/Math.cos((angle-Math.floor(angle)-.5)*2*Math.PI/n)
     if(u*u+v*v>limit*limit)continue
   }
   const X=(x-99.5)*.0016-u*R,Y=(y-71.5)*.0016-v*R
   const U=800*(.5+Math.atan(X/.24)/Math.PI)-.5,V=560*(.5+Math.atan(Y/.20)/Math.PI)-.5
   let p=3*(Math.floor(U)+800*Math.floor(V))
   const a=U%1,b=V%1
   for(let c=0;c<3;c++,p++){
     sum[c]+=(1-b)*((1-a)*raw[p]+a*raw[p+3])+b*((1-a)*raw[p+2400]+a*raw[p+2403])
   }
   count++
 }
 return sum.map(c=>c/count)
}
for(const blades of [0,3,7]){
 const s={...profile,blades},a=rainPupil(s)
 assert.equal(a.length,raw.length+200*144*3)
 assert.equal(rainPupil({...s,time:1}),a)
 assert.deepEqual(a.subarray(0,raw.length),raw)
 for(const [x,y] of [[99,71],[133,84],[124,85],[143,85],[51,81],[70,64],[7,8]]){
   reference(x,y,blades).forEach((r,c)=>{
     const actual=a[raw.length+3*(200*y+x)+c]
     assert(Math.abs(r-actual)<.002+.01*r,`Blade count ${blades} at ${x},${y}: ${actual} vs ${r}`)
   })
 }
}
for(const focus of [.1,1000]){
 const field=rainPupil({...profile,focus,lens:2400,stop:focus===.1?1:32,blades:16})
 assert(field.subarray(raw.length).every(n=>n>=0&&Number.isFinite(n)))
}
console.log('Direct pupil passed circular and polygonal quadrature, radius limits and packed field preservation.')
