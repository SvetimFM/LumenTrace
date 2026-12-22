import {plantShadow} from './plant-shadow-fixture.mjs'
// Put the pupil in the rear air and view the receiver obliquely from
// the pane. The illuminated area is well within a single annular fold.
// Keep the linear radiance unclipped when comparing backends.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'
import {indexCaps} from '../dist/rain-glass.js'
import {benchPane} from './return-fixture.mjs'
import {sunSetup} from './sun-fixture.mjs'

export const focusSetup={...sunSetup,glassMM:2.4}
export function focusFixture(frame,budget,slanted=false){
 const {geometry,params}=benchPane(frame)
 const source=tree([[0,2,.01512,7,.2,.2,.010,1,0,0,95,0,0,0,0,0]])
 const detail=indexCaps([{x:0,y:0,h:1,rx:2,ry:2,sx:0,sy:0,vx:0,vy:0}],0)
 const base=detail[4+detail[0]**2]
 if(!slanted)detail[base+10]=0 // exact sphere, no nonlinear warp
 params.set([0,2,0,1,0,.8,.6],334)
 params.set([0,0,.0034,.000089,0,.0064,165,22,.0034],27)
 params[3]=Math.PI
 params[4]=Math.asin(.6)
 params[6]=1
 params[49]=0
 params[53]=0
 params[54]=1
 if(!slanted)params[1098]=0
 else params[3]+=.009
 params[1032]=budget
 return {params,geometry:{...geometry,source,detail},dynamic:tree([])}
}
export const meanFlux=film=>film.reduce((s,x)=>s+x,0)/(4*film.length)
export async function checkFocus(render){
 const two=await render(2),three=await render(3)
 const dark=meanFlux(two),lit=meanFlux(three)
 console.log('Focused solar flux at two and three interfaces',dark,lit)
 assert(Number.isFinite(lit)&&dark>=0&&lit>dark+10)
 const oblique=meanFlux(await render(3,true))
 console.log('Through a warped cap and finite sun disk',oblique)
 assert(Number.isFinite(oblique)&&oblique>dark+2)
}
// Move the lamp while the camera stays between the glass and the wall.
// The emitter is outside the camera view. The direct order requires three
// interfaces. Allow 1e-5 linear for the shorter reflected paths that
// remain in these four-sample exposures with the glossy panel. Subtract the same path with its power at 0.
export function beadLamp(frame,depth,power,offset,mask){
 const {geometry,params}=focusFixture(frame,depth,true)
 params[4]=-.6
 params[53]=1
 params.set([offset,2+.060,-.080,.002,power,power,power,1],256)
 const dynamic=tree(mask?[[0,2+.030,-.040,7,.1,.1,.001,1,0,0,95,0,0,0,0,0]]:[])
 return {geometry,params,dynamic}
}
export async function checkBeadLamp(render){
 const result=[]
 for(const [depth,x,mask] of [[2,0,false],[3,0,false],[3,.003,false],[3,0,true]]){
   const off=meanFlux(await render(depth,0,x,mask))
   const on=meanFlux(await render(depth,60,x,mask))
   result.push(on-off)
 }
 const [short,center,side,masked]=result
 console.log('Lamp through drop, two / three events, moved and masked',result)
 assert(Math.abs(short)<1e-5&&center>.02&&side>.005&&Math.abs(center-side)>.005&&Math.abs(masked)<1e-5)
}

// Put a leaf at the same receiver distance. The source remains an
// ordinary district light and the contact still belongs to the pane.
export function beadLeaf(frame,depth,power,blocked){
 const plant=plantShadow({...frame,params:frame.params.slice()},'receiver',depth,power)
 const offset=plant.params[342]
 const {params,geometry}=beadLamp(frame,depth,power,0,false)
 const detail=new Float32Array(offset+geometry.detail.length)
 detail.set(plant.geometry.detail.subarray(0,offset))
 detail.set(geometry.detail,offset)
 for(const i of [6,10,14,18])detail[i]-=.064-.0064
 assert(Math.abs(detail[14]-.0064)<1e-7)
 for(const [a,b] of [[368,552],[1084,1092],[1864,1912]])params.set(plant.params.subarray(a,b),a)
 params[342]=offset
 params.set([0,2,0,1,0,1,0],334)
 params.set([0,2,-.1],256)
 const dynamic=tree(blocked?[[0,2,-.04,7,.1,.1,.001,1,0,0,95,0,0,0,0,0]]:[])
 return {params,dynamic,geometry:{...plant.geometry,detail}}
}
export async function checkBeadLeaf(render){
 const values=[]
 for(const [depth,blocked] of [[2,false],[3,false],[3,true]]){
   const dark=meanFlux(await render(depth,0,blocked))
   const lit=meanFlux(await render(depth,60,blocked))
   values.push(lit-dark)
 }
 console.log('A botanical receiver behind a bead, two / three / masked',values)
 // The leaf also scatters in random directions past the pane edges.
 // Bound all residual spill at 10 ppm of the illuminated leaf, and
 // independently require exactly zero direct light in window-source.
 assert(values[1]>.05&&Math.abs(values[0])<1e-5*values[1]&&Math.abs(values[2])<1e-5)
}

// Light the same patch in both directions at the pane. Disable drops for
// the continuous film, so a dry parallel slab alone cannot pass this check.
export function layerFixture(frame,depth,rear,film){
 const {params,geometry,dynamic}=focusFixture(frame,depth,false)
 if(film){
   params[326]=.64
   params[329]=62
   params[332]=0
   geometry.detail[3]=0
 }
 if(rear){
   params[340]=-.6
   params[3]=0
   params.set([Math.PI,0,.00122,.00017,0,-.0024,165,22,.00122],27)
   geometry.source=tree([[0,2,-.01192,7,.2,.2,.010,1,0,0,95,0,0,0,0,0]])
 }
 return {params,geometry,dynamic}
}
export async function checkLayers(render){
 for(const [rear,film] of [[true,false],[false,true],[true,true]]){
   const dark=meanFlux(await render(2,rear,film))
   const lit=meanFlux(await render(3,rear,film))
   console.log(rear?'Rear':'Front',film?'film':'cap','at two and three events',dark,lit)
   assert(Number.isFinite(lit)&&dark>=0&&lit>dark+.01)
 }
}
