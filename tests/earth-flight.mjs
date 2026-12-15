import assert from 'node:assert/strict'
import {ceiling,transition,orbitHeight,orbitProgress,flightPose,flightHeight} from '../dist/earth-flight.js'
import {pins,projectPin,pickEarth,panEarth,orbitView,chartAt,chartRadius} from '../dist/earth-navigation.js'
import {planetCamera} from '../dist/earth-film.js'
import {universe,pier} from '../dist/continuum.js'
import {clouds,sunlightVector} from '../dist/earth-render.js'
const near=(a,b,t=1e-7)=>assert(Math.abs(a-b)<t,a+' != '+b)
near(orbitHeight(transition)*1000,ceiling)
for(const h of [40,350,393,1300,3200,5400,7800,32000,13500000])
 near(orbitHeight(orbitProgress(h))*1000,h)
assert(chartAt(pier.lat,pier.lon).distance<chartRadius)
for(const point of pins)
 for(const yaw of [-2.28,-.8,.5,Math.PI,3.8])
 for(const [width,height] of [[1180,750],[390,844]]){
   const state={...universe(),...point,yaw,progress:transition}
   const view=orbitView(state,width,height)
   near(Math.cos(view.yaw),Math.cos(yaw))
   const [x,y]=view.marker,offset=pickEarth(view,x+24,y-35)
   const [u,v]=projectPin(view,offset)
   near(x+24,u,1e-4);near(y-35,v,1e-4)
   const eye=panEarth(view,24,-35)
   const [a,b]=projectPin(orbitView({...state,eye},width,height),point)
   near(a-x,24,.002);near(b-y,-35,.002)
   const pose=planetCamera(view,sunlightVector(state),clouds(state),34,state.seed,2,width,height)
   near(pose[27],Math.sin(yaw));near(pose[28],Math.cos(yaw))
 }
const s={...universe(),lens:28,optic:0,pitch:.04,yaw:-.45,focus:12,target:[-160,1.62,-214]}
const base=structuredClone(s)
flightPose(s,ceiling,s.yaw,18,{...base})
assert.equal(s.lens,18)
assert.equal(s.target[1],ceiling)
const times=[]
for(let i=0;i<=100;i++){
 const h=ceiling*Math.pow(1.62/ceiling,i/100)
 flightHeight(s,h)
 times.push([s.pitch,s.focus,s.lens])
 assert(s.target.every(Number.isFinite)&&s.yaw===base.yaw)
 if(i>0)assert(times.at(-1)[0]<times.at(-2)[0])
}
if(s.landing)flightHeight(s,1)
assert(!s.landing)
assert.deepEqual(s.target,base.target)
for(const k of ['lens','focus','pitch','time','yaw','weather','rain','wind','date'])assert.equal(s[k],base[k])
flightPose(s,ceiling,s.yaw,18,{...base})
s.pitch=.6;s.lens=66;s.focus=31
flightHeight(s,25);flightHeight(s,1.5)
assert.equal(s.pitch,.6);assert.equal(s.lens,66);assert.equal(s.focus,31)
console.log('Earth and district matched across 60 rotated camera poses. Altitude, horizon, manual overrides and optics passed.')
