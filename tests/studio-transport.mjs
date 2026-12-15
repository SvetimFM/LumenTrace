// Linear film checks for the shared path integrator and the studio adapter.
// No image fixtures, display curves, screenshots or denoising.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,pack,generate,object} from '../dist/world.js'
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))

// A sphere with air's refractive index is invisible except for absorption.
// The chief ray crosses a diameter and must return to air on exit. Allow
// 0.0003 absolute transmittance error for the 56 micrometre surface offset.
const air={...generate(0,48713),objects:[],pitch:-.38,distance:1.1,
 target:[0,1.5,0],yaw:0,lens:35,wind:0,water:-.5,disp:0,polar:-1}
function center(scene,absorption){
 const p=pack(scene)
 if(absorption)p.set(absorption,56)
 e.set(p)
 e.render(1,1,0,1,0,0)
 return e.pixels.slice(0,3)
}
const background=center(air),coefficients=[1,2,4]
assert(background.every(x=>x>0))
for(const r of [.08,.25]){
 const glass=object(0,1.5,0,r)
 glass.ior=1
 const image=center({...air,objects:[glass]},coefficients)
 for(const [c,k] of coefficients.entries()){
   assert(Math.abs(image[c]/background[c]-Math.exp(-2*r*k))<.0003,'Beer–Lambert transmittance')
 }
}

// Dispersion shifts the refractive index of the two outer bands. Sharing
// the random sequence leaves the centre band exactly stable, even after
// roughness samples, Fresnel events and Russian roulette.
function photo(disp){
 e.set(pack({...generate(2,4200),disp}))
 const pixels=e.batch(64,40,0,40,0,4)
 assert(pixels.every(x=>x>=0&&Number.isFinite(x)))
 return pixels
}
const split=photo(1),white=photo(0)
const error=[0,0,0]
for(let i=0;i<split.length;i++)error[i%3]+=Math.abs(split[i]-white[i])/(64*40*4)
assert(error[0]>.0001&&error[1]===0&&error[2]>.0001,'Correlated spectral samples')

// The forward light pass focuses through the central sphere onto the near
// floor. Check both concentration and flux, rather than one bright pixel.
function pool(poolDepth){
 e.set(pack({...generate(4,1558),poolDepth}))
 const {flux}=e.prepare(true)
 let sum=0,peak=0
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
   const green=flux[3*(y*384+x)+1]
   assert(Number.isFinite(green)&&green>=0)
   sum+=green
   if(x>=215&&x<260&&y>=158&&y<205)peak=Math.max(peak,green)
 }
 return {peak,mean:sum/(384*384)}
}
const shallow=pool(.09),deep=pool(.27)
assert(shallow.mean>.5&&Math.abs(shallow.mean/deep.mean-1)<.1,'Stable pool illumination')
assert(shallow.peak>deep.peak*2,'Near-focus caustic')
console.log('Studio transmission, correlated dispersion and photon concentration passed.',{error,shallow,deep})
