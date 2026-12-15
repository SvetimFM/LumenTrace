import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arcticRows} from '../dist/earth-coast.js'
import {universe,pier} from '../dist/continuum.js'
import {heightLabel} from '../dist/earth.js'
import {planet,region,sound} from '../dist/earth-atlas.js'
import {clouds,orbitView,sunlightVector} from '../dist/earth-render.js'
const state={...universe(),...pier}
const near=(a,b,epsilon=1e-8)=>assert(Math.abs(a-b)<epsilon,a+' != '+b)
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)

// The orbital camera and the walkable district use different coordinate
// units. Check the projection and anchor through the entire descent.
for(const [w,h] of [[1440,900],[390,844],[810,375]]){
 let last=Infinity
 for(let n=0;n<=300;n++){
   const progress=n/300
   const {camera,basis,centre,marker}=orbitView({...state,progress},w,h)
   const [x,y,f,km]=camera
   assert(km<last&&f>0&&x<w&&y<h)
   last=km
   if(n===0)assert.equal(heightLabel(km),'13,500 km')
   assert(marker&&marker[0]>0&&marker[0]<w&&marker[1]>0&&marker[1]<h)
   const axes=[0,3,6].map(i=>basis.slice(i,i+3))
   for(const a of axes)for(const b of axes)near(dot(a,b),a===b?1:0)
   if(n===300){
     assert.equal(heightLabel(km),'40 m')
     near(marker[0],w/2,.0001);near(marker[1],h/2,.0001)
     near(centre[0]*1000,pier.anchor[0],.01)
     near(centre[1]*1000,pier.anchor[2],.01)
   }
 }
}
assert.equal(orbitView({...state,progress:0,dx:180,dy:-80},1440,900).marker,null)
const up=orbitView({...state,progress:1},100,100).basis.slice(6)
const sun=hour=>sunlightVector({...state,hour})
near(Math.hypot(...sun(12)),1)
assert(dot(up,sun(13))>.87&&dot(up,sun(1))<0)
assert.deepEqual(clouds(state),clouds({...state}))
for(const key of ['hour','seed','time','rain','weather']){
 assert.notDeepEqual(clouds(state),clouds({...state,[key]:state[key]+(key==='seed'?1:.2)}),key)
}
for(const [url,w,h] of [[planet,4096,2048],[region,2048,1536],[sound,1024,1536]]){
 const data=Buffer.from(url.split(',')[1],'base64')
 assert.equal(data.readUInt32BE(16),w)
 assert.equal(data.readUInt32BE(20),h)
}
// The dateline island cannot mark the Canadian Arctic and Greenland Sea
// as one continuous landmass. Verify the corrected cell counts and oceans.
assert.equal(arcticRows.length,7)
for(const [i,runs] of arcticRows.entries()){
 assert.equal(runs.length%2,0)
 assert(runs.every((v,j)=>v>=0&&v<=4096&&(!j||v>runs[j-1])))
 assert.equal(runs.reduce((n,x,j)=>n+(j%2?x:-x),0),[1661,1691,1691,1694,1731,1762,1782][i])
 for(const x of [320,2080])assert.equal(runs.filter(b=>b<=x).length%2,0)
}
const district=JSON.parse(readFileSync(new URL('../dist/locations/seattle.json',import.meta.url)))
assert(district.water.some(([kind])=>kind==='ocean')&&district.buildings.length>400)
console.log('Earth orbit, solar frame, projected landmark, regional masks and weather replay passed.')
