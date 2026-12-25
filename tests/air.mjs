// One sees as far in a real place as its haze says, and the invented worlds keep
// the mist of their stage. The kernels' own integral is checked in aerosol.c.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {spots} from '../dist/cities.js'
import {fields,generateField,frameField} from '../dist/field.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {overlookDestination} from '../dist/stream.js'
import {airOf,airSlots,visibility,clearest,thickest,sunThrough,dustAt,seen as says} from '../dist/air.js'
import {observer,linear} from './colour-fixture.mjs'
import {conditions} from '../dist/weather.js'
import {engine,generate} from '../dist/world.js'

const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),a+' is not '+b)
const airIn=(x,n=4)=>[...sceneFrame(x.scene,{city:x.city,aspect:1.5,quick:true}).params.subarray(airSlots,airSlots+n)]
// How much of a dark thing's contrast is left over a distance at the ground.
const left=(air,metres)=>Math.exp(-metres*(air[0]+air[2]))

// The control: from the clearest day to the edge of fog in equal ratios.
near(visibility(0),clearest);near(visibility(1),thickest)
assert(clearest>4e4&&clearest<1e5&&thickest<1000)
near(visibility(.2)/visibility(.4),visibility(.6)/visibility(.8))
assert.deepEqual([0,.25,.5,.75,.95,1].map(says),['59 km','20 km','6.9 km','2.3 km','1.0 km','800 m'])
let dense=0
for(let haze=0;haze<=1;haze+=.01){
 const air=airOf(haze)
 assert(air.every(v=>Number.isFinite(v)&&v>=0))
 near(left(air,visibility(haze)),.02)
 assert(air[0]+air[2]>dense,'more haze is denser');dense=air[0]+air[2]
 // Haze reaches the clouds, mist and fog lie on the ground.
 if(haze<.55)assert.equal(air[2],0)
}
assert(airOf(1)[2]>3*airOf(1)[0]&&1/airOf(1)[3]<200)

// Sunlight, wave by wave: the sun is black at 5772 K. Rayleigh scattering after
// Hansen and Travis 1974, dust with an Angstrom exponent of 1.3 and an optical
// depth of .08 on a clear day, 300 Dobson units of ozone in the Chappuis band
// (1e-21 cm2, Serdyuchenko and others 2014), and the air mass of Kasten and
// Young 1989. The camera is balanced for 5400 K, as its film is.
{
 const waves=observer.map((_,i)=>380+10*i),planck=(nm,K)=>1/(nm**5*(Math.exp(14387769/(nm*K))-1))
 const lines=[[400,0],[440,.12],[460,.36],[480,.72],[500,1.23],[520,1.79],[540,2.88],[560,3.95],[580,4.7],[600,5.12],[620,3.93],[640,2.77],[660,2.09],[680,1.36],[700,.87],[720,.51],[740,.37],[760,.25],[781,.15]]
 const ozone=nm=>{const j=lines.findIndex(q=>q[0]>nm);if(j<1)return 0;const [a,b]=[lines[j-1],lines[j]];return a[1]+(b[1]-a[1])*(nm-a[0])/(b[0]-a[0])}
 const rgb=spectrum=>linear([0,1,2].map(i=>observer.reduce((a,o,n)=>a+o[i]*spectrum[n],0)))
 const white=rgb(waves.map(nm=>planck(nm,5400))),lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
 const beam=(degrees,dust)=>{
   const h=degrees*Math.PI/180,mass=1/(Math.sin(h)+.50572*(degrees+6.07995)**-1.6364),high=1/Math.sqrt(1-(6371/6393*Math.cos(h))**2)
   return rgb(waves.map(nm=>{
     const u=nm/1000,rayleigh=.008569*u**-4*(1+.0113*u**-2+.00013*u**-4)
     return planck(nm,5772)*Math.exp(-mass*(rayleigh+(.08+dust)*(u/.55)**-1.3)-high*ozone(nm)*8.07e-3)
   })).map((c,i)=>Math.max(0,c/white[i]))
 }
 let off=0
 for(const haze of [0,.1,.2,.3,.45,1])for(const degrees of [3,4,5,7,10,15,20,30,45,60,75,90]){
   const real=beam(degrees,dustAt(haze)),own=sunThrough(degrees*Math.PI/180,haze)
   real.forEach((c,i)=>{const e=Math.abs(c/lum(real)-own[i]/lum(own));off=Math.max(off,e);assert(e<.07,'sun at '+degrees+' degrees through haze '+haze+': '+own+' is not '+real)})
 }
 // A white wall at noon is white, and the last light is red.
 const [r,g,b]=sunThrough(1.2,0),low=sunThrough(.05,0)
 assert(Math.abs(g/r-1)<.03&&b/r>.88&&b/r<1,'light at noon '+[r,g,b]);assert(low[2]<.1*low[0]&&low[1]<.5*low[0])
 // It gets redder all the way down, and no brighter.
 let last=null
 for(let h=1.5;h>=0;h-=.01){const c=sunThrough(h,0);assert(c.every(v=>v>=0&&Number.isFinite(v)));if(last)assert(c[2]/c[0]<=last[2]/last[0]&&lum(c)<=lum(last)+1e-9);last=c}
}

// Every real place: a mapped city, its hills, and a landscape of the atlas.
const seen={}
for(const [name,key,,,hour] of spots){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const scene=Object.assign(street(key,name,'2026-06-14',hour),{forecast:0,past:undefined}),x={scene,city:buildCity(scene)}
 for(const haze of [0,.4,1]){
   scene.weather=haze
   const air=airIn(x)
   airOf(Math.fround(conditions(scene).haze)).forEach((v,i)=>near(air[i],v,1e-5))
   near(left(air,visibility(haze)),.02,1e-4)
 }
 scene.weather=0
 sunThrough(scene.alt,Math.fround(conditions(scene).haze)).forEach((v,i)=>near(airIn(x,10)[7+i],v,1e-5))
 // The map draws the city out to 2.3 km. On a clear day it is all there.
 seen[key]=left(airIn(x),2300)
 assert(seen[key]>.8,key+' shows '+seen[key]+' of its skyline')
 // Rain thickens the air through the weather, a wet street does not.
 const dry=airIn(x);scene.rain=1
 assert.deepEqual(airIn(x),dry,'a wet pavement is no mist')
 scene.rain=0;scene.forecast=2;scene.weatherStrength=.8
 assert(airIn(x)[0]>5*dry[0],'one sees less far in the rain')
 // As far as the drops, the flakes and the fog allow (dist/weather.js), from 5 km down to a few steps.
 for(const forecast of [2,3,5,6]){
   Object.assign(scene,{forecast,weatherStrength:.9})
   const {sight}=conditions(scene);assert(sight>15&&sight<9000);near(left(airIn(x),sight),.02,2e-4)
 }
 scene.forecast=0
}
// Both kernels light the place with it, and with nothing else. Only the air in
// front of the ground glows with the light of all colours together.
{
 const scene=Object.assign(street('tokyo','Shibuya','2026-06-14',12),{forecast:0}),x={scene,city:buildCity(scene)}
 Object.assign(scene,{target:[0,300,0],pitch:Math.PI/2,lens:35,focus:300,stop:16,shutter:0,weather:0})
 const f=sceneFrame(scene,{city:x.city,side:24,aspect:1,bounces:0})
 for(const name of ['lens','lens-scalar']){
   const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')));lens.upload(f.geometry,f.dynamic,read('dist/type.bin'))
   const film=rgb=>{f.params.set(rgb,airSlots+7);lens.set(f.params);const s=[0,0,0];lens.batch(24,24,0,24,0,16).forEach((v,i)=>s[i%3]+=v);return s}
   const dark=film([0,0,0]),red=film([1,0,0]),white=film([1,1,1]),half=film([.5,.5,.5])
   const haze=i=>(red[i]-dark[i])/(white[i]-dark[i])
   assert(red[0]>1.5*dark[0]&&Math.abs(haze(0)-1)<.01,name+' has red sunlight')
   for(const i of [1,2])assert(haze(i)>=0&&haze(i)<.01&&white[i]>1.5*dark[i],name+' has red sunlight, and '+haze(i)+' of it is seen in '+'rgb'[i])
   for(const i of [0,1,2])near((half[i]-dark[i])/(white[i]-dark[i]),.5,1e-3)
 }
}
for(const id of ['chamonix','fuji','geiranger']){
 const scene=await overlookDestination(id,'2026-06-14')
 near(left(airIn({scene,city:buildCity(scene)}),visibility(scene.weather)),.02,1e-4)
}
// Invented worlds and studies.
let invented=0
for(const f of fields){
 attach(f.id,generateField(f.id,f.seed))
 const scene=frameField(street(f.id,f.name,'2026-06-14',f.hour,null,false),f.id);scene.seed=f.seed
 assert(airIn({scene,city:buildCity(scene)},10).every(v=>v===0),f.id);invented++
}
for(const type of [0,7,9]){assert(airIn({scene:generate(type)},10).every(v=>v===0));invented++}
console.log('The air passed: '+Object.entries(seen).map(([k,v])=>k+' '+(100*v).toFixed(0)+' %').join(', ')+' of the contrast is left at 2.3 km on a clear day; '+invented+' invented worlds keep their mist.')
