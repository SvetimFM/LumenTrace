// Where the water goes. All that falls runs off, dries, or lies there, and how long that
// takes is held against measurements that somebody else has made.
import assert from 'node:assert/strict'
import {after,dryStreet,step,depthOf,snowAlbedo,rainExtinction,snowExtinction,sightOf,FILM,freshDensity,kept} from '../dist/weather-budget.js'
const near=(a,b,by,what)=>assert(Math.abs(a-b)<=by*b,what+': '+a.toFixed(2)+' against '+b)
const air=(more={})=>({rain:0,snowing:0,temp:15,humid:.6,wind:2,sun:0,...more})
const lies=q=>q.film+q.pool+q.swe
// Mass, through a day with everything in it.
const day=h=>air({rain:h>2&&h<9?7:0,snowing:h>12&&h<17?2.4:0,temp:h>11&&h<18?-3:9,sun:h>19?500:0,humid:h<18?.95:.5})
for(const hours of [1.3,8,16.7,23,60]){
 const q=after(dryStreet(),day,hours,[])
 near(lies(q)+q.ran+q.dried,q.fell,1e-6,'water after '+hours+' h')
 assert(q.film>=0&&q.pool>=0&&q.swe>=0)
}
// Any moment is the same whichever way one gets there.
const path=[],straight=after(dryStreet(),day,22.2,[])
for(const h of [30,3,22.2,11,40.7,.1])after(dryStreet(),day,h,path)
assert.deepEqual(after(dryStreet(),day,22.2,path),straight)
// Between two points of the grid as well, and a question leaves nothing behind for the next one.
const hours=[3.02,22.231,3,3.04,11.017,22.2,.013]
for(const h of hours)after(dryStreet(),day,h,path)
for(const h of hours)assert.deepEqual(after(dryStreet(),day,h,path),after(dryStreet(),day,h,[]),'hour '+h)
// Minutes until a street is dry that a rain has left wet.
function drying(a){
 for(let m=1;m<400;m++)if(after({...dryStreet(),film:FILM},()=>a,m/60,[]).film<.02*FILM)return m
 return 400
}
// Harwood and others for the FHWA (RD-87-105, table 8), 132 tests of asphalt and concrete in
// a climate chamber. Every row is the mean of all tests with that one thing in common.
const T=[15.5,24,30],H=[.45,.66,.88],W=[0,3.7],S=[0,523,890]
const mean=(what,v)=>{
 let sum=0,n=0
 for(const temp of T)for(const humid of H)for(const wind of W)for(const sun of S){
   const a={temp,humid,wind,sun}
   if(a[what]===v){sum+=drying(air(a));n++}
 }
 return sum/n
}
for(const [what,v,minutes,by] of [['sun',0,43.2,.2],['sun',890,14.4,.2],['wind',3.7,20,.2],['wind',0,43.2,.3],['humid',.88,37.7,.2],['humid',.66,30,.3],['temp',15.5,35.3,.2],['temp',24,30.9,.3]]){
 const m=mean(what,v);console.log('dry after',m.toFixed(1),'min, measured',minutes,'for',what,v)
 near(m,minutes,by,'drying, '+what+' '+v)
}
// Above ninety percent nothing dries at night, whatever the wind does.
assert(drying(air({humid:.99,wind:4,temp:12}))>180)
// How far one sees in rain (Atlas 1953, 11.6 R^-.63 km), and in snow by the classes of the
// WMO: moderate from 1000 m down to 500 m, heavy below that.
for(const [rate,km] of [[2.5,6.51],[10,2.72],[50,.987]])near(sightOf(rainExtinction(rate))/1000,km,.12,'sight in '+rate+' mm/h of rain')
const [light,moderate,heavy]=[1,2.5,5].map(r=>sightOf(snowExtinction(r)))
assert(light>1000&&moderate<1000&&moderate>500&&heavy<500,[light,moderate,heavy].join())
// Snow: how light it falls (Hedstrom and Pomeroy 1998), how it settles, how it darkens.
for(const [t,rho] of [[-10,69],[-5,75.3],[-1,102.8]])near(freshDensity(t),rho,.03,'new snow at '+t)
const cold=air({temp:-2,humid:.96}),fallen=after(dryStreet(),h=>h<6?{...cold,snowing:2.5}:cold,6,[]),later=after(dryStreet(),h=>h<6?{...cold,snowing:2.5}:cold,30,[])
near(depthOf(fallen),.155,.12,'15 mm of water as snow');assert(depthOf(later)<.9*depthOf(fallen)&&later.swe>.93*fallen.swe)
near(snowAlbedo(0,0),.85,.02,'fresh snow');near(snowAlbedo(7,0),.7,.06,'snow after a week');assert(snowAlbedo(7,1)<.55)
