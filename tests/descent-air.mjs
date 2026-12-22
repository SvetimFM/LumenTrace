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
import {installSurvey,surveyed,measuredDeck} from '../dist/earth-survey.js'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {mountSurvey} from './survey-fixture.mjs'

globalThis.document={}
chartCanvas()
await mountSurvey()
const survey=surveyed().base
const {g,city}=waterfrontView(),w=64,h=36,gate={width:w,height:h},n=4
const film={side:1440,ground:{city,map:places.get(g.key)}},signal=AbortSignal.timeout(100000)
const lens=engine(new WebAssembly.Module(readFileSync(process.env.LENS||'dist/lens.wasm')))
const failures=[],check=(name,ok,detail)=>{if(!ok)failures.push([name,detail])}
const home=cameraPatch(g,{altitude:350,pitch:-90,yaw:0},gate)
const solver=coverage(gate)
function trace(scene,city,projection){
 const f=sceneFrame(scene,{city,projection,aspect:w/h,bounces:4,side:1440})
 lens.upload(f.geometry,f.dynamic);lens.set(f.params)
 return {rgb:lens.batch(w,h,0,h,0,n).map(v=>v/n),params:f.params}
}
async function look(altitude,{pitch=-90,yaw=0,lens:focal,...where}={}){
 const s={...g,...cameraPatch(g,{altitude,pitch,yaw,...where},gate)}
 if(focal)s.lens=focal
 const view=await solver(s,{},film,signal)
 return {...trace(view.scene,view.city,view.projection),s,view}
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
// The air under a measured clear sky lets the city through.
const clear=contrast(near.rgb)
installSurvey(null)
const hazy=await look(3000)
assert.equal(hazy.params[1827],0);assert.equal(hazy.params[1852],0)
installSurvey(survey)
check('a measured clear sky is clear',clear>1.6*contrast(hazy.rgb),{clear,hazy:contrast(hazy.rgb)})
// Haze lies in the lowest kilometres. Climbing out of it adds nothing.
const low=contrast((await look(1500)).rgb),up=contrast((await look(6000)).rgb)
check('haze thins with altitude',up>1.35*low,{low,up})
// The mapped bay continues into the Sound around it. Take both colours
// from one picture. The pick returns the material and the place.
const high=await look(9000),bay=[],sound=[]
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const [,,X,,Z,kind]=lens.pick(x,y,w,h),c=pixel(high.rgb,x,y),away=Math.hypot(X,Z)
 if(kind===4&&away<1900)bay.push(c)
 else if(away>2600&&c[2]>1.4*c[0])sound.push(c)
}
const average=a=>a.reduce((q,c)=>q.map((v,k)=>v+c[k]/a.length),[0,0,0])
assert(bay.length>8&&sound.length>40,'both waters are in the picture: '+[bay.length,sound.length])
const shore=average(bay).map((v,k)=>v/average(sound)[k])
check('the bay has the colour of the Sound',Math.max(...shore)<1.2&&Math.min(...shore)>.8,shore)

if(process.env.SHOW)console.log({shore,bay:bay.length,sound:sound.length,clear,hazy:contrast(hazy.rgb),deck:near.params[1852],near:mean(near.rgb),far:mean(far.rgb)})
assert.deepEqual(failures,[])
console.log('Handoff, haze and clouds of the descent passed.')
