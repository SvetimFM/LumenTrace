import {earthMasks} from '../dist/earth-masks.js'
import {quadrants,estimate} from './reference/roi.mjs'
import {planetLens,setOrbit,rows} from './orbit-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {generate,engine} from '../dist/world.js'
import {universe,pier} from '../dist/continuum.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
import {planetCamera,installPlanet} from '../dist/earth-film.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {observe} from '../dist/observation.js'
const w=86,h=54
for(const file of ['lens','lens-scalar']){
 const source={...universe(8322),...pier,progress:0}
 const view=orbitView(source,w,h),atlas=earthMasks()
 const pose=planetCamera(view,sunlightVector(source),clouds(source),34,source.seed,0,w,h)
 const module=new WebAssembly.Module(read('dist/'+file+'.wasm'))
 const ref=planetLens(module)
 installPlanet(ref,atlas)
 setOrbit(ref,pose,w,h)
 const expected=rows(ref,w,h,0,3,3)
 const s={...generate(12,8322),pitch:Math.PI/2,stop:8,orbitProjection:{pose,width:w,height:h},continuum:source}
 const request=observe(s,{aspect:w/h,bounces:3,samples:3})
 const frame=sceneFrame(request,{projection:{atlas}})
 assert.equal(frame.request,request)
 const lens=engine(module)
 lens.upload(frame.geometry,frame.dynamic);lens.set(frame.params)
 const [cx,cy]=view.camera
 const zenith=lens.pick(cx,h-cy,w,h)
 assert.notEqual(zenith[0],-2,'earthward chief ray missed the planetary surface')
 assert(Math.abs(zenith[1]/13500000-1)<2e-5,'orbital hit depth in metres '+zenith[1])
 assert.equal(lens.pick(0,h,w,h)[0],-2,'space is empty')
 const film=lens.batch(w,h,0,h,0,3)
 const diff=film.reduce((a,x,i)=>a+Math.abs(x-expected[i]),0)/film.length
 assert(diff<.000002,'spherical projection lost at ray generator '+diff)
 // The light of the whole globe, as it was when the air became the integral that
 // planet-air.mjs checks against a simulation. FREEZE=1 takes it again.
 const reference=new URL('reference/orbit.json',import.meta.url),legacy=JSON.parse(read(reference))
 const current=legacy.map((_,i)=>quadrants(lens.batch(w,h,0,h,(32+i)*4,4),w,h,4))
 if(process.env.FREEZE&&file==='lens'){write(reference,JSON.stringify(current)+'\n');continue}
 let worst=0
 for(let j=0;j<12;j++){
   const a=estimate(legacy,j),b=estimate(current,j)
   const delta=Math.abs(a.mean-b.mean)
   const allowed=.002+3*Math.hypot(a.se,b.se)
   worst=Math.max(worst,delta/allowed)
   assert(delta<allowed,'orbital radiance '+JSON.stringify({j,a,b,delta,allowed}))
 }
 console.log(file,'spherical film MAE',diff,'worst regional difference / tolerance',worst)
}
