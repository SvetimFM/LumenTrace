// v27 gesture compatibility with the common flight controller. A change in
// altitude does not replace the current world, lens or editor state.
import assert from 'node:assert/strict'
import {flightHeight,liftRange} from '../dist/earth-flight.js'
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' != '+y)
for(const level of [.4,1.62,8,48]){
 const s={type:6,lat:47,lon:-122,key:'seattle',lens:6,target:[22,level,11],sensor:0,
   optic:0,yaw:.54,pitch:.31,focus:2.2,stop:8,blades:7}
 const altitude=y=>flightHeight(s,Math.min(13500000,y))
 const change=log=>liftRange(s,log,1140,780,altitude)
 const before=structuredClone(s)
 assert.equal(change(-.32),false)
 assert.equal(change(.32),true)
 near(s.target[1],level*Math.exp(.32))
 assert(s.landing?.flight)
 for(let i=0;i<32;i++)assert(change(.32))
 for(let i=0;i<32;i++)assert(change(-.32))
 near(s.target[1],level*Math.exp(.32))
 assert(change(-.32))
 assert(!s.landing)
 near(s.target[1],level)
 for(const k of ['lens','focus','pitch','yaw','blades','stop'])near(s[k],before[k])
 assert(change(5))
 assert(s.landing?.flight)
 s.pitch=.36;s.lens=53
 const deck=y=>flightHeight(s,Math.max(y,level+1))
 assert(liftRange(s,-6,1140,780,deck))
 assert(!s.landing)
 near(s.target[1],level+1)
 near(s.pitch,.36);near(s.lens,53)
 assert.equal(change(.32),false)
 s.lens=6;s.optic=1
 assert.equal(change(.32),false)
}
console.log('Wide-angle lift, orbit, return and landing on a changed deck passed.')
