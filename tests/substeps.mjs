// The shutter is continuous between local solver ticks. Approach an old
// rounding boundary from both sides and replay the same subframe after a
// different seek order. Track real vertices and the planting's bee.
import assert from 'node:assert/strict'
import {generate} from '../dist/world.js'
import {plantedScene} from '../dist/light-field.js'
import {subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
import {advanceTo} from '../dist/clock.js'
import {worldState,stateAt} from '../dist/observation.js'
import {buildDrape,cloth} from '../dist/drape.js'
import {waterfrontView} from './seattle.mjs'

const {g,patch}=waterfrontView({time:.4})
const seed=8471
let worst=0
for(const source of [plantedScene(g,patch),generate(7,seed),generate(10,seed)]){
 const silk=source.type===10
 advanceTo(source,.22)
 if(silk)cloth(source).burst(1.15)
 else if(!source.continuum)source.blooms.gust=1.2
 advanceTo(source,.39)
 const world=worldState(source),hz=silk?72:90
 function sample(t){
   const s=stateAt(world,t)
   return silk?buildDrape(s,true).dynamic:s.blooms.points
 }
 const distance=(a,b)=>{
   let high=0
   for(let i=0;i<a.length;i++)if(!silk||i%8<3)high=Math.max(high,Math.abs(a[i]-b[i]))
   return high
 }
 let error=0,motion=0
 for(const tick of [40,41,57,58,60,71]){
   const t=(tick+.5)/hz,mid=sample(t)
   const lo=sample(t-1e-9),hi=sample(t+1e-9)
   error=Math.max(error,distance(lo,hi),distance(mid,lo))
   motion=Math.max(motion,distance(sample((tick+.15)/hz),sample((tick+.45)/hz)))
   const before=sample((tick+1)/hz-1e-9),after=sample((tick+1)/hz+1e-9)
   error=Math.max(error,distance(before,after))
   assert.equal(distance(mid,sample(t)),0,'seek changed solver interpolation')
 }
 if(!silk){
   const at=t=>{
     const scene=stateAt(world,t)
     return pollinatorPose(subjectBase(scene),scene.blooms.points,t)
   }
   error=Math.max(error,distance(at(.65-1e-9),at(.65+1e-9)))
 }
 console.log({type:source.type,hz,error,motion})
 worst=Math.max(worst,error)
 if(motion<1e-7)worst=Infinity
}
assert(worst<=1e-6,'solver time snapped to a tick')
