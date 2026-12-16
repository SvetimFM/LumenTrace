// A dry direct connection must be independent of beads elsewhere on
// the pane. A bead over the light path removes the dry term.
import assert from 'node:assert/strict'
import {indexCaps} from '../dist/rain-glass.js'
import {sunSetup,sunFixture} from './sun-fixture.mjs'
import {lampSetup,lampFixture} from './lamp-fixture.mjs'

export async function checkCapLight(spectral,capture){
 for(const sunlight of [true,false]){
   const fixture=sunlight?sunFixture:lampFixture
   const setup=sunlight?sunSetup:lampSetup
   const render=(depth,dabs)=>capture({...setup,dabs},frame=>{
     assert.equal(frame.geometry.detail[3],dabs.length)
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
 await sweptShadow(capture)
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
