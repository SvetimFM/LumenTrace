import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {universe,pier} from '../dist/continuum.js'
import {flyoverView,chartAt,instant,landing,orbitView,panEarth,pickEarth,pinAt,pins,projectPin,sunlightVector} from '../dist/earth-navigation.js'
import {coverage} from '../dist/earth-coast.js'
import {clouds} from '../dist/earth-render.js'
const near=(x,y,tolerance=1e-7)=>assert(Math.abs(x-y)<=tolerance,x+' ≠ '+y)
// Detail masks may only override geography within their corresponding area.
const mask=(name)=>key=>key===name?1:0
assert.equal(coverage(47.6,-122.34,mask('sound')),1)
assert.equal(coverage(44,-127,mask('region')),1)
assert.equal(coverage(44,125,mask('region')),0)
assert.equal(coverage(-52,177,mask('globe')),1)
const home={...universe(76),...pier}
assert.equal(pins.length,6)
assert.equal(pinAt(pier.lat,pier.lon).city,'seattle')
assert.equal(pinAt(0,0).city,null)
assert.equal(pinAt(0,181).lon,-179)
assert.equal(pinAt(85,35).lat,85)
assert.equal(pinAt(-85,32).lat,-85)
assert.equal(pinAt(-85.01,32),null)
assert.equal(pinAt(86,10),null)
assert.equal(pinAt(32,NaN),null)
assert.equal(chartAt(20,0).chart,null)
assert.equal(chartAt(-45,170).chart,null)
for(const p of pins){
 const map=JSON.parse(readFileSync(new URL('../dist/locations/'+p.city+'.json',import.meta.url)))
 assert.deepEqual(p.origin,[map.lat,map.lon])
 assert.equal(chartAt(p.lat,p.lon).chart,p.city)
 assert.equal(pinAt(p.lat,p.lon).city,p.city)
 assert.equal(pinAt(...p.origin).city,p.city==='seattle'?null:p.city)
 const future=landing(home,p)
 assert.equal(future.city,p.city)
 for(const k of ['rain','wind','weather','seed','time'])assert.equal(future[k],home[k])
 near(instant(future),instant(home),1)
 near(clouds(future).phase,clouds(home).phase)
 sunlightVector(future).forEach((x,i)=>near(x,sunlightVector(home)[i]))
 for(const progress of [0,.33,.7,.85,1]){
   const view=orbitView({...p,progress},1180,760)
   const pick=pickEarth(view,...view.marker)
   near(pick.lat,p.lat);near(pick.lon,p.lon)
   assert.equal(pinAt(pick.lat,pick.lon).city,p.city)
 }
}
assert.equal(landing(home,pins.find(p=>p.city==='tokyo')).date,'2026-06-15')
for(const [w,h] of [[1190,760],[375,840],[688,388]]){
 for(const [lat,lon] of [[0,0],[84.9999,-179.9999],[-84.99,179.999],[37.22,78.95],[-36.54,-105.94]]){
   for(const progress of [0,.15,.5,.95,1]){
     const view=orbitView({lat,lon,eye:{lat,lon},progress},w,h)
     const [x,y]=view.marker
     const point=pickEarth(view,x,y)
     near(point.lat,lat);near(point.lon,lon)
     if(!progress)assert.equal(pickEarth(view,0,0),null)
     for(const offset of [[.08,.15],[-.08,-.16],[.23,-.09]]){
       const a=x+offset[0]*Math.min(w,h),b=y+offset[1]*Math.min(w,h)
       const p=pickEarth(view,a,b),result=projectPin(view,p)
       near(a,result[0],1e-4);near(b,result[1],1e-4)
     }
     const pan=panEarth(view,21,32)
     assert(pan.lat>lat&&pan.lon!==lon&&Math.abs(pan.lon)<=180)
     const out=orbitView({lat,lon,eye:pan,progress},w,h)
     const [x1,y1]=projectPin(out,{lat,lon})
     if(progress>.5){near(x1-x,21,.13);near(y1-y,32,.13)}
   }
 }
}
console.log('Earth picking, six city charts, local civil time, arbitrary landing and world-space panning passed.')
for(const p of pins){
 const state=flyoverView(new URLSearchParams('flyover='+p.city+'&heading=90&altitude=425'))
 const view=orbitView(state,1140,780)
 near(view.yaw,Math.PI/2);near(view.camera[3],.425)
 near(view.eye.lat,p.lat);near(view.eye.lon,p.lon)
}
assert.equal(flyoverView(new URLSearchParams('flyover=unknown')),null)
near(orbitView(flyoverView(new URLSearchParams('flyover=nyc&altitude=-8')),640,320).camera[3],.35)
near(orbitView(flyoverView(new URLSearchParams('flyover=paris&altitude=NaN')),640,320).camera[3],.42)
