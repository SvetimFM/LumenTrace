// The way down to a city through measured air. The globe and the district
// are two representations of one place. The survey must not leave a seam
// between them, in space or at the altitude where one replaces the other.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {coverage} from '../dist/coverage.js'
import {places} from '../dist/streets.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {installSurvey,packSurvey,surveyed,measuredDeck} from '../dist/earth-survey.js'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {mountSurvey,mountGround} from './survey-fixture.mjs'
import {airOf,airSlots} from '../dist/air.js'

globalThis.document={}
chartCanvas()
await mountSurvey()
const survey=surveyed().base
const {g,city}=waterfrontView(),w=64,h=36,gate={width:w,height:h}
const film={side:1440,ground:{city,map:places.get(g.key)}},signal=AbortSignal.timeout(100000)
const lens=engine(new WebAssembly.Module(readFileSync(process.env.LENS||'dist/lens.wasm')))
const failures=[],check=(name,ok,detail)=>{if(!ok)failures.push([name,detail])}
const home=cameraPatch(g,{altitude:350,pitch:-90,yaw:0},gate)
const solver=coverage(gate)
function trace(scene,city,projection,{haze,air,samples:n=4}={}){
 const f=sceneFrame(scene,{city,projection,aspect:w/h,bounces:4,side:1440})
 if(haze!==undefined)f.params.set(airOf(haze),airSlots)
 if(air!==undefined){f.params[airSlots]=air;f.params[1852]=-9}
 lens.upload(f.geometry,f.dynamic);lens.set(f.params)
 return {rgb:lens.batch(w,h,0,h,0,n).map(v=>v/n),params:f.params}
}
async function look(altitude,{pitch=-90,yaw=0,lens:focal,weather,haze,air,samples,...where}={}){
 const s={...g,...cameraPatch(g,{altitude,pitch,yaw,...where},gate)}
 if(focal)s.lens=focal
 if(weather!==undefined)s.weather=weather
 const view=await solver(s,{},film,signal)
 return {...trace(view.scene,view.city,view.projection,{haze,air,samples}),s,view}
}
const pixel=(p,x,y)=>[0,1,2].map(k=>p[3*(x+w*y)+k])
const light=([r,g,b])=>.2126*r+.7152*g+.0722*b
const mean=(p,inside=()=>true)=>{
 const sum=[0,0,0];let count=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(x-w/2+.5,y-h/2+.5)){count++;pixel(p,x,y).forEach((v,k)=>sum[k]+=v)}
 return sum.map(v=>v/count)
}
const contrast=p=>{
 const y=[];for(let i=0;i<p.length;i+=3)y.push(light(p.slice(i,i+3)))
 const m=y.reduce((a,b)=>a+b)/y.length
 return Math.sqrt(y.reduce((a,b)=>a+(b-m)**2,0)/y.length)/m
}

// One picture at the handoff, whichever side draws it.
for(const [yaw,pitch] of [[-60,-90],[-144,-22],[23,5]]){
 const a=await look(350,{yaw,pitch}),b=trace(a.s,a.view.city,null)
 assert(a.params[1827]>0&&b.params[1827]>0,'the survey reaches both packets')
 assert.equal(a.params[1852],b.params[1852])
 const error=a.rgb.reduce((q,v,i)=>q+Math.abs(v-b.rgb[i]),0)/a.rgb.length
 check('handoff '+yaw+'/'+pitch,error<2e-5,error)
}
const near=await look(3000),far=await look(400000)
check('the opening day is clear over Seattle',near.params[1852]<-.1,near.params[1852])
assert.equal(measuredDeck(Object.assign(new Float32Array(33),{23:0})),0)

// From space the district does not sit in a dome of its own weather.
{
 const middle=light(mean(far.rgb,(x,y)=>Math.hypot(x,y)<2.5)),ring=light(mean(far.rgb,(x,y)=>Math.abs(Math.hypot(x,y)-8)<2))
 check('no dome of haze from orbit',middle<1.35*ring,{middle,ring})
}
// The air under a measured clear sky lets the city through. The most that one can
// see of it is what pure air without dust and clouds would show.
const clear=contrast((await look(3000,{weather:0})).rgb),open=contrast((await look(3000,{weather:0,air:1.2e-5})).rgb)
check('a measured clear sky is clear',clear>.8*open&&clear<open,{clear,open})
{
 installSurvey(null)
 const {params}=await look(3000)
 assert.equal(params[1827],0);assert.equal(params[1852],0)
 installSurvey(survey)
}
// Haze lies in the lowest kilometres and takes contrast from a picture from
// above. Climbing out of it takes no more, and it reaches as far as one sees.
const veil=async(altitude,view)=>contrast((await look(altitude,{...view,haze:.5})).rgb)/contrast((await look(altitude,view)).rgb)
const [low,middle,up]=[await veil(400),await veil(3000),await veil(6000)]
check('haze takes contrast',middle<.8*low&&low<.98,{low,middle})
check('haze thins with altitude',Math.abs(up/middle-1)<.15,{middle,up})
{
 // The farther away the land is, the more it looks like the sky behind it. A
 // place with a dome of air, or one that ends at the clouds, has a dark band
 // below the horizon. Over black land nothing but the air is seen.
 const flat=code=>new Uint8ClampedArray(4*2048*1024).fill(code)
 for(const altitude of [900,2900,3600,6000]){
   for(const code of [99,0]){
     installSurvey(packSurvey(2048,flat(code),plane=>flat(plane===2||plane===3?128:0)))
     const {rgb}=await look(altitude,{pitch:0,lens:35,weather:0}),rows=Array.from({length:h},(_,y)=>light([0,1,2].map(k=>{let a=0;for(let x=0;x<w;x++)a+=rgb[3*(x+w*y)+k];return a/w})))
     // The horizon lies up to three degrees below the level of the eye.
     const edge=rows.slice(h/2-1,h/2+5),land=rows.slice(h/2-1+edge.indexOf(Math.max(...edge)))
     const band=Math.max(...land.slice(1,12).map((v,i)=>v/Math.min(...land.slice(0,i+1))))
     process.env.SHOW&&console.log(altitude,code,band.toFixed(3),land.slice(0,12).map(v=>v.toFixed(3)).join(' '))
     if(code)check('the horizon is no step from '+altitude,land[1]>.75*land[0],land.slice(0,6))
     else check('land fades into the sky from '+altitude,band<1.005,{band,land:land.slice(0,12)})
   }
 }
 installSurvey(survey)
}
// The mapped bay continues into the Sound around it. The pick returns the
// material and the place. Where one follows the other in a row, their light
// differs by no more than from one pixel to the next on either side. Sentinel-2
// may know this water, or only the globe's own map.
const shores={}
for(const squares of ['none','own']){
 if(squares==='own')await mountGround('seattle')
 const {rgb}=await look(4500,{weather:0}),steps=[]
 for(let y=0;y<h;y++)for(let x=2;x<w/2;x++){
   const [a,b,c,d]=[-2,-1,0,1].map(i=>({kind:lens.pick(x+i,y,w,h)[5],rgb:pixel(rgb,x+i,y)}))
   if(a.kind===20&&b.kind===20&&c.kind===4&&d.kind===4)steps.push([0,1,2].map(k=>Math.log(b.rgb[k]/c.rgb[k])-.5*Math.log(a.rgb[k]/b.rgb[k]*c.rgb[k]/d.rgb[k])))
 }
 const step=shores[squares]=[0,1,2].map(k=>steps.reduce((s,v)=>s+v[k],0)/steps.length)
 assert(steps.length>8,'both waters are in the picture: '+steps.length)
 check('the bay has the colour of the Sound, squares: '+squares,step.every(v=>Math.abs(v)<.03),step)
}

if(process.env.SHOW)console.log({shores,clear,open,deck:near.params[1852],near:mean(near.rgb),far:mean(far.rgb)})
assert.deepEqual(failures,[])
console.log('Handoff, haze and clouds of the descent passed.')
