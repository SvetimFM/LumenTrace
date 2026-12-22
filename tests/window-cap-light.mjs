import {redMean,benchPane} from './return-fixture.mjs'
// A dry direct connection must be independent of beads elsewhere on
// the pane. A bead over the light path removes the dry term.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'
import {indexCaps} from '../dist/rain-glass.js'
import {sunSetup,sunFixture} from './sun-fixture.mjs'
import {lampSetup,lampFixture} from './lamp-fixture.mjs'

export async function checkCapLight(spectral,renderFrame){
 const capture=(setup,fixture,n)=>renderFrame(setup,frame=>fixture(benchPane(frame)),n)
 for(const sunlight of [true,false]){
   const fixture=sunlight?sunFixture:lampFixture
   const setup=sunlight?sunSetup:lampSetup
   const render=(depth,dabs)=>capture({...setup,dabs},frame=>{
     assert.equal(frame.geometry.detail[3],dabs.length)
     // Keep the original collimated control and all its RGB checks.
     frame.params[1098]=0
     return fixture(frame,depth,sunlight?false:40)
   })
   for(const depth of [3,4]){
     const dry=await render(depth,[])
     const remote=await render(depth,[[-12,0,.5,0]])
     const mae=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/(4*a.length)
     const error=mae(remote,dry)
     console.log(fixture.name,depth,'remote bead MAE',error)
     assert.equal(error,0)
     if(depth===4){
       const wet=await render(depth,sunlight?[[0,46.72,2,0]]:[[42.8,0,2,0]])
       const loss=dry.reduce((sum,x,i)=>sum+x-wet[i],0)/(4*dry.length)
       console.log(fixture.name,'intercepted dry term',loss)
       assert(sunlight?loss>.09&&loss<.11:loss>.06&&loss<.08)
       // Spectral packet inversion has signed coefficients. Removing a
       // wavelength can increase an RGB component at a dispersive edge.
       if(!spectral)assert(dry.every((x,i)=>x>=wet[i]))
       for(let i=0;i<dry.length;i+=3){
         const delta=.2126*(dry[i]-wet[i])+.7152*(dry[i+1]-wet[i+1])+.0722*(dry[i+2]-wet[i+2])
         assert(delta>=0)
       }
     }
   }
 }
 await diskShadow(spectral,capture)
 await sweptShadow(capture)
 if(!spectral)await checkContact(capture)
 if(!spectral)await checkBuried(capture)
}

// Recover energy in each of the three spectral bands before interpreting
// a shadow. Removing just 410 nm can raise reconstructed green and even
// Rec.709 luminance. Reprojection is valid only for unclipped samples.
function hash(x){
 x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15
 x=Math.imul(x,0x846ca68b);return x^(x>>>16)
}
function smooth(x){
 const t=Math.min(1,Math.max(0,x))
 return t*t*(3-2*t)
}
async function diskShadow(spectral,capture){
 let seed
 const film=(dabs,n)=>capture({...sunSetup,dabs},frame=>{
   assert(frame.params[1098]>0)
   seed=frame.params[0]
   return sunFixture(frame,4,false)
 },n)
 let dry,wet,peak=0
 for(let n=1;n<=4;n++){
   const a=await film([],n),b=await film([[0,46.72,2,0]],n)
   for(let i=0;i<a.length;i+=3){
     const x=[],y=[]
     for(let j=i;j<i+3;j++){
       x.push(a[j]-(dry?.[j]??0))
       y.push(b[j]-(wet?.[j]??0))
     }
     const delta=x.map((v,k)=>v-y[k])
     if(delta.every(v=>v===0))continue
     if(!spectral){
       assert(delta.every(v=>v>=-2e-6))
       continue
     }
     assert(Math.min(...x,...y)>0,'Clipped spectral sample')
     const red=610+25*((hash(seed+i/3)+n-1)&3)
     for(let nm=red;nm>=red-200;nm-=100){
       const r=smooth((nm-560)/80),b=1-smooth((nm-450)/90)
       const loss=r*delta[0]+(1-r-b)*delta[1]+b*delta[2]
       peak=Math.max(peak,-loss)
       // Subtracting two four-sample float32 prefix sums and inverting
       // the spectral packet can cost several ulps at unit radiance.
       assert(loss>=-2e-6,'A blocked wavelength gained '+(-loss))
     }
   }
   dry=a;wet=b
 }
 assert.deepEqual(await film([[-12,0,.5,0]],4),dry)
 const loss=dry.reduce((s,x,i)=>s+x-wet[i],0)/(4*dry.length)
 console.log('Solar disk loss and peak band increase',loss,peak)
 assert(loss>.09&&loss<.11)
 if(!spectral)assert(dry.every((x,i)=>x>=wet[i]))
}

// During a one-second exposure the bead model sweeps 0.2 seconds.
// A 65 mm/s bead must therefore shade both sides of the image, while
// a frozen bead shades the central strip only.
async function sweptShadow(capture){
 const setup={...sunSetup,shutter:1}
 const clear=await capture(setup,frame=>sunFixture(frame,4,false))
 for(const vx of [0,65]){
   const film=await capture(setup,frame=>{
     const f=sunFixture(frame,4,false)
     const bead={x:0,y:46.72,h:1,rx:1.5,ry:1.5,sx:0,sy:0,vx,vy:0}
     f.geometry.detail=indexCaps([bead],setup.shutter)
     return f
   })
   const strips=Array(6).fill(0)
   for(let i=0;i<film.length;i++){
     const column=Math.floor(i/3)%48
     strips[Math.floor(column/8)]+=(clear[i]-film[i])/(4*32*8*3)
   }
   if(vx)assert(strips.every(x=>x>.03&&x<.08))
   else{
     assert.equal(strips[0],0)
     assert.equal(strips[5],0)
     assert(strips[2]>.14&&strips[3]>.14)
   }
 }
}

// Narrow synthetic beam across the contact line of a 0.15 mm bead.
// Only a ray refracted by the bead can reach the off-axis red emitter.
// The beam is 10 nm inside or outside the footprint, closer than the
// ordinary 40 nm ray offset. This probes transport, not lens resolution.
function contactFixture({geometry,params},depth,x){
 const source=tree([[-.006,2,.02,13,.002,.002,.001,1,0,0,1,0,0,0,0,0]])
 const detail=indexCaps([{x:-x,y:0,rx:.15,ry:.15,h:.075,sx:0,sy:0,vx:0,vy:0}],0)
 params.set([0,2,0,1,0,1,0],334)
 params.set([.004,0,0,0,1,1e7,.004],29)
 params[45]=.000002;params[46]=.000002
 params[52]=1;params[53]=0
 params[1032]=depth
 return {geometry:{...geometry,source,detail},dynamic:tree([]),params}
}
async function checkContact(capture){
 const red=[]
 for(const [depth,x] of [[2,.14999],[3,.14999],[3,.15001]]){
   const film=await capture({lightField:5,density:0,sheet:0},frame=>contactFixture(frame,depth,x))
   red.push(film.reduce((s,x,i)=>s+(i%3?0:x),0)/(4*48*32))
 }
 console.log('Contact mean red, two events / three / outside',red)
 assert(red[0]<.1&&red[1]>10.5&&red[1]<11.5&&red[2]<1)
}

// A displaced cap entirely inside the larger bead cannot change any
// optical interface, even on the way back from the district reflector.
async function checkBuried(capture){
 const bead=(x,r)=>({x,y:0,rx:r,ry:r,h:r*.5,sx:0,sy:0,vx:0,vy:0})
 const outer=bead(0,2),inner=bead(.7,1)
 const render=(caps,depth)=>capture({lightField:5,sheet:0,density:0},({geometry,params})=>{
   const detail=indexCaps(caps,0)
   const source=tree([
     [0,2,.055,7,1,1,.05,1,0,0,95,0,0,0,0,0],
     [0,2,-.45,13,.05,1,.05,1,0,0,1,0,0,0,0,0]
   ])
   params.set([0,2,0,1,0,1,0],334)
   params.set([.004,0,0,0,1,1e7,.004],29)
   params[45]=.000002;params[46]=.000002
   params[52]=1;params[53]=0;params[1032]=depth
   return {geometry:{...geometry,detail,source},dynamic:tree([]),params}
 })
 const short=redMean(await render([outer],6))
 const ref=(await render([outer],7)).slice()
 const both=await render([outer,inner],7)
 console.log('Buried cap mean red, six / seven / seven with inner',short,redMean(ref),redMean(both))
 assert(short<1&&redMean(ref)>2)
 assert.deepEqual(both,ref)
 assert.deepEqual(await render([inner,outer],7),ref)
}
