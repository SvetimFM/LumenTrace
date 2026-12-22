import {packPlanet,setOrbit,rows as batch} from './orbit-fixture.mjs'
// The orbital camera never supplies frames to the tracer, only georeferenced
// atlas data. Exercise the film entry point in isolation with synthetic maps.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {planetCamera} from '../dist/earth-film.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'

const mod=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const api=new WebAssembly.Instance(mod,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const w=80,h=54
const input=new Float32Array(33)
const atlas=new Uint8Array(api.memory.buffer,api.portrait(),4194304)
let seed=913
packPlanet(api,['globe','region','sound','cities','noise'],(image,width,height)=>{
 const data=new Uint8Array(width*height*4)
 if(image==='noise'){
   for(let j=0;j<data.length;j++)data[j]=(seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24
 }else if(image==='globe'||image==='sound')data.fill(255)
 return data
})
assert.equal(atlas[0],255)
assert.equal(atlas[1048576],0)
assert.equal(atlas[1441791],0)
assert.equal(atlas[1441792],255)
assert.equal(atlas[1638400],0)
const s={...universe(),...pier,seed:8322,progress:0}
const setup=(state,chart=0)=>{
 const view=orbitView(state,w*2,h*2)
 const lens=planetCamera(view,sunlightVector(state),clouds(state),34,state.seed,chart,w,h)
 assert(orbitView(state,w,h).camera.every((x,j)=>Math.abs(x-lens[12+j])<1e-8))
 assert(Math.abs(Math.hypot(...lens.slice(0,3))-1)<1e-8)
 input.set(lens)
}
const film=(limit=3,first=0,n=1,y=0,rows=h)=>{
 setOrbit(api,input,w,h)
 const data=batch(api,w,h,first,n,limit,y,rows)
 assert(data.every(x=>Number.isFinite(x)&&x>=0))
 return data
}
const mean=a=>a.reduce((u,x)=>u+x,0)/a.length
const delta=(a,b)=>mean(a.map((x,i)=>Math.abs(x-b[i])))
setup(s)
const image=film()
assert(mean(image)>.01)
assert.deepEqual(image,film())
assert.deepEqual(image,Float32Array.from([...film(3,0,1,0,17),...film(3,0,1,17,h-17)]))
const b=film(3,1)
assert(delta(image,b)>.001)
assert(delta(film(3,0,2),image.map((x,i)=>x+b[i]))<1e-6)
assert(delta(image,film(0))>.003,'transmitted cloud paths must reach the ground')
// A cloud segment transports an unscattered beam to the ground. No
// depth is spent until it hits the surface. Its return path is one bounce.
assert(delta(film(1),film(0))>.003,'sampled return paths from the ground must contribute')
assert.deepEqual(image,film(1),'an atmosphere transfer charged the scattering budget')
for(const change of [{hour:2},{seed:172},{wind:2,time:76},{weather:1}]){
 setup({...s,...change})
 assert(delta(image,film())>.003,JSON.stringify(change))
}
// Replace the chart albedo with a red swatch at the pin's address. The
// same geographic point must remain at the centre after the descent.
const chart=new Uint8Array(api.memory.buffer,api.surveyChart(),4194304)
const [east,north]=orbitView({...s,progress:1},w,h).centre
const cx=Math.round((.5+east/.96)*1024),cy=Math.round((.5-north/.96)*1024)
for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)chart[4*(cx+x+1024*(cy+y))]=255
setup({...s,progress:1},2)
const zoom=film(),j=3*(w*h/2+w/2)
assert(zoom[j]>zoom[j+1]+.01)
assert(zoom[j]>zoom[j-48]+.01)
// Inside the upper deck, changing either end of a short chord must
// vary extinction continuously. For low cloud, preserve the district's
// coordinate seed, with the wind phase independent of the outer weather.
function layer(metres){
 setup({...s,weather:.62,progress:orbitProgress(metres)})
 return film()
}
for(const metres of [3300,5400,7500]){
 const diff=delta(layer(metres-.5),layer(metres+.5))
 assert(diff<.012,'1 m step across '+metres+' discontinuity '+diff)
}
layer(2400)
input[29]=12992
const deck=film()
input[30]=130
assert(delta(deck,film())>.001,'Wind should move the low cloud volume')
input[30]=0
assert.deepEqual(deck,film())
input[29]=17348
assert(delta(deck,film())>.001,'Changing district seed should affect cloud formation')
console.log('Planetary film passed orbit and chart registration, cloud transmission, surface return, weather, seed, clock, sample batches and strip replay.')
