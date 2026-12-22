// Outer wing ellipsoid at 80 m against a red district emitter. The narrow
// sensor crops a pinhole image to 192 x 128 mm at the subject.
import assert from 'node:assert/strict'
import {points} from '../dist/sampling.js'
import {tree} from '../dist/streets.js'

const distance=80,rx=.072,ry=.019,rz=.179,angle=.17
const c=Math.cos(angle),s=Math.sin(angle)
export function wingFixture({params},velocity=0){
 const geometry=tree([[0,2,81,13,1,1,.1,1,0,0,1,0,0,0,0,0]])
 const dynamic=tree([[0,2,distance,9,rx,ry,rz,1,0,.36,86,0,velocity,0,s,c]],.01)
 // This bench replaces all map geometry. Keep its camera in the
 // 80 m control frame even if the street that seeded the test has a
 // nearby planting and its own entrance pupil.
 params.fill(0,1084,1092)
 params.fill(0,1800,1864)
 params[0]=57931
 params[38]=0
 params.set([0,0,0,0,2,0,800,1e10,80,.01],27)
 params.set([1.92,1.28,0],45)
 params[6]=params[49]=params[51]=params[53]=params[1032]=0
 params[52]=1
 return {geometry,dynamic,params}
}

// Separate ray errors from finite sampling by repeating the actual camera
// sequence with a double-precision intersection oracle.
function shifted(v,x){
 x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15
 x=Math.imul(x,0x846ca68b);x^=x>>>16
 return ((x>>>8)^(v<<8))/16777216
}
function hit(dx,dy,dz,ox){
 const oy=-s*distance/ry,oz=-c*distance/rz
 const a=dx*dx+dy*dy+dz*dz
 const b=ox*dx+oy*dy+oz*dz
 return b*b>=a*(ox*ox+oy*oy+oz*oz-1)
}
// Independent conditional expectation. At a fixed pupil and film point
// the double-precision discriminant is quadratic in lateral translation.
// Clip its positive interval to the shutter before integrating coverage.
function duration(dx,dy,dz,half){
 if(!half)return +hit(dx,dy,dz,0)
 const oy=-s*distance/ry,oz=-c*distance/rz
 const f=dy*dy+dz*dz,b=oy*dy+oz*dz
 const m=b*dx/f,q=m*m+(b*b-(f+dx*dx)*(oy*oy+oz*oz-1))/f
 if(q<=0)return 0
 const span=Math.sqrt(q)
 return Math.max(0,Math.min(half,m+span)-Math.max(-half,m-span))/(2*half)
}
export function sampled(velocity,n,seedOffset=57931,point=false){
 const expected=new Float64Array(48*32),u=new Float32Array(1280)
 for(let j=0;j<n;j++){
   points(u,j,1)
   const k=1200+(j%16)*5
   for(let i=0;i<expected.length;i++){
     const seed=seedOffset+i
     const x=(i%48+shifted(u[k],seed)-24)*.04/800
     const y=(16-Math.floor(i/48)-shifted(u[k+1],seed+757))*.04/800
     const dt=.01*(shifted(u[k+4],seed+45238)-.5)
     const dx=x/rx,dy=(c*y+s)/ry,dz=(c-s*y)/rz
     expected[i]+=(point?+hit(dx,dy,dz,-velocity*dt/rx):duration(dx,dy,dz,Math.abs(velocity)*.005/rx))/n
   }
 }
 return expected
}

// Independent double ray / quadric integration, uniform pixel area and shutter.
export function coverage(velocity=0){
 const w=48,h=32,m=32,n=velocity?32:1
 const expected=new Float64Array(w*h)
 for(let j=0;j<h*m;j++){
   const y=(h*.5-(j+.5)/m)*.04/800
   const dy=(c*y+s)/ry,dz=(c-s*y)/rz
   for(let i=0;i<w*m;i++){
     const dx=((i+.5)/m-w*.5)*.04/(800*rx)
     let hits=0
     for(let k=0;k<n;k++){
       const ox=-velocity*.01*((k+.5)/n-.5)/rx
       if(hit(dx,dy,dz,ox))hits++
     }
     expected[Math.floor(j/m)*w+Math.floor(i/m)]+=hits/(m*m*n)
   }
 }
 return expected
}
export function wingError(film,samples,expected){
 // Atmospheric path length varies a little across the silhouette.
 // Estimate coverage from red radiance using clear and opaque controls.
 const clear=film[0]/samples,opaque=film[3*(16*48+24)]/samples
 assert(clear>8&&opaque<.3,'Invalid wing control radiance '+clear+' / '+opaque)
 return expected.reduce((sum,v,i)=>sum+Math.abs(v-(clear-film[3*i]/samples)/(clear-opaque)),0)/expected.length
}
