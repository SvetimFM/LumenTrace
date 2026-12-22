// The globe is measured data, not an illustration. Each check names a
// place whose appearance from orbit is known and renders it through the
// shipping kernels. Remove the survey and most of these fail.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {installSurvey,packSurvey,surveyed,surveyDay,weatherTurn} from '../dist/earth-survey.js'
import {mountSurvey,globe} from './survey-fixture.mjs'

const w=48,h=48
const kernel=process.env.LENS
const names=kernel?[kernel]:['dist/lens.wasm','dist/lens-scalar.wasm']
const clear={weather:0}
const failures=[]
const check=(name,ok,detail)=>{if(!ok)failures.push(name+' '+JSON.stringify(detail))}
function film(lens,site,extra=clear,samples=3,size=[w,h]){
 const {scene,projection}=globe(...site,...size,extra)
 const {geometry,params}=sceneFrame(scene,{aspect:size[0]/size[1],projection})
 assert(params.every(Number.isFinite))
 lens.upload(geometry);lens.set(params)
 return lens.batch(...size,0,size[1],0,samples).slice().map(v=>v/samples)
}
function mean(pixels){
 const sum=[0,0,0]
 pixels.forEach((v,i)=>sum[i%3]+=v)
 return sum.map(v=>v*3/pixels.length)
}
const light=([r,g,b])=>.2126*r+.7152*g+.0722*b

// Without the atlas the previous planet remains, finite and lit.
installSurvey(null)
const lens=names.map(n=>engine(new WebAssembly.Module(readFileSync(n))))
const plain=film(lens[0],[23,12,500000,12])
assert(plain.every(Number.isFinite)&&light(mean(plain))>.02)
await mountSurvey()
assert.equal(surveyed().base[0],2048)
// Withdrawing it restores that planet to the bit, although the kernel
// still holds the words of the last scene.
{
 const real=surveyed().base,measured=film(lens[0],[23,12,500000,12])
 installSurvey(null)
 assert.equal(surveyed(),null)
 assert.deepEqual(film(lens[0],[23,12,500000,12]),plain)
 installSurvey(real)
 assert.deepEqual(film(lens[0],[23,12,500000,12]),measured)
 assert.notDeepEqual(measured,plain)
}

for(const [i,lab] of lens.entries()){
 const id=names[i]+': '
 const look=(lat,lon,height=500000,hour=12,extra)=>mean(film(lab,[lat,lon,height,hour],extra))
 // Colour, at local noon through a cloudless atmosphere.
 const sahara=look(23,12),amazon=look(-5,-63),greenland=look(72,-40),pacific=look(8,-150),congo=look(-1,22)
 check(id+'the Sahara is bright and warm',light(sahara)>.28&&sahara[0]>sahara[2]*1.15,sahara)
 for(const [name,c] of [['Amazon',amazon],['Congo',congo]])
   check(id+name+' is dark forest',light(c)<.5*light(sahara)&&c[1]>c[0],c)
 check(id+'Greenland is white',light(greenland)>1.15*light(sahara)&&greenland[2]>.85*greenland[0],greenland)
 check(id+'the open Pacific is dark and blue',light(pacific)<.45*light(sahara)&&pacific[2]>1.5*pacific[0],pacific)
 // Two deserts at one latitude used to be two shades of the same band.
 const plains=look(39,-99),taklamakan=look(39,83)
 check(id+'colour follows the ground, not the latitude',light(taklamakan)>1.2*light(plains),{plains,taklamakan})

 // Light at local midnight. Land without people is as dark as the sea.
 const night=(lat,lon)=>light(look(lat,lon,300000,0))
 const cities=[['Tokyo',35.7,139.7],['the Nile delta',30.7,31.1],['New York',40.75,-73.9]].map(([n,...p])=>[n,night(...p)])
 const dark=[['Sahara',23,12],['Amazon',-5,-63],['Pacific',8,-150]].map(([n,...p])=>[n,night(...p)])
 for(const [name,v] of cities)check(id+name+' is lit',v>8*Math.max(...dark.map(d=>d[1])),{v,dark})

 // The Himalaya stands up in a low sun. Kansas does not.
 const rough=(lat,lon)=>{
   const p=film(lab,[lat,lon,260000,7],clear),y=[]
   for(let j=0;j<p.length;j+=3)y.push(light(p.slice(j,j+3)))
   const m=y.reduce((a,b)=>a+b)/y.length
   return Math.sqrt(y.reduce((a,b)=>a+(b-m)**2,0)/y.length)/m
 }
 const himalaya=rough(28.3,85.5),kansas=rough(38.5,-99)
 check(id+'mountains cast relief',himalaya>1.6*kansas,{himalaya,kansas})

 // The reflected sun is a glitter patch with a soft shoulder, not a disc.
 const sun=film(lab,[14,-140,3000000,12.1],clear,4,[96,96]),y=[]
 for(let j=0;j<sun.length;j+=3)y.push(light(sun.slice(j,j+3)))
 y.sort((p,q)=>q-p)
 check(id+'the glint is a glitter patch, not a disc',y[4]<.8&&y[4]>3*y[4600]&&y[200]<.6*y[4],{peak:y[4],shoulder:y[200],median:y[4600]})
}

// The two kernels and the real clouds.
{
 const [a,b]=[lens[0],lens.at(-1)].map(l=>film(l,[47.6,-122.3,13500000,17.25],undefined,2,[96,64]))
 const error=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
 check('SIMD and scalar agree',error<2e-4,error)
 const later=film(lens[0],[47.6,-122.3,13500000,17.25],{date:'2026-06-16'},2,[96,64])
 const moved=a.reduce((s,v,i)=>s+Math.abs(v-later[i]),0)/a.length
 check('weather moves on another day',moved>.01,moved)
}
assert(weatherTurn(surveyDay,0,.46)===0)
assert(Math.abs(weatherTurn('2026-06-15')-(1-10.3/360))<1e-9)
// A truncated or mislabelled atlas must never reach a kernel.
assert.throws(()=>installSurvey(new Uint32Array(12)),RangeError)
const tiny=packSurvey(4,Uint8ClampedArray.from({length:32},(_,i)=>i),k=>new Uint8ClampedArray(32).fill(16*(k+1)))
assert.deepEqual([tiny[0],tiny[1],tiny[2],tiny[9]],[4,0x10020100,0x10060504,0x403020])
assert.deepEqual(failures,[])
console.log('Measured colour, night lights, relief, glint, clouds, both kernels and the fallback passed.')
