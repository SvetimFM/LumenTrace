// A real lens is focused where its picture is sharpest at the working
// aperture, as contrast autofocus does, not on the paraxial plane. Its rays
// are traced here once more, in double precision and through the table that
// the kernel and the GPU receive, and compared with every other focus.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,glass,pack} from '../dist/world.js'
import {parseProfile} from '../dist/profiles.js'

const engines=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
function table(s){
 const [a,b]=engines.map(e=>{e.upload(null,null);e.set(pack(s));return e.prepare().params.slice(560,1015)})
 assert.deepEqual(a,b,'the two kernels disagree')
 const n=a[0],surfaces=Array.from({length:n},(_,i)=>Array.from(a.subarray(4+4*i,8+4*i)))
 return {film:a[1],iris:a[2],surfaces}
}
// From the middle of the film towards the height `aim` on the last vertex:
// where the ray leaves the front, its slope, and where it met the iris.
function trace({surfaces,iris},film,aim){
 let x=0,z=-film,dx=aim,dz=film,at=0
 const unit=()=>{const n=Math.hypot(dx,dz);dx/=n;dz/=n}
 unit()
 for(let i=surfaces.length-1;i>=0;i--){
   const [r,vertex,eta,half]=surfaces[i]
   if(!r){
     x+=dx*(vertex-z)/dz;z=vertex;at=x
     if(Math.abs(x)>iris)return null
     continue
   }
   const c=vertex-r-z,h=-x*dx+c*dz,disc=h*h-x*x-c*c+r*r
   if(disc<=0)return null
   const t=h+Math.sign(r)*Math.sqrt(disc)
   x+=t*dx;z+=t*dz
   if(Math.abs(x)>half)return null
   const nx=-x/r,nz=(vertex-r-z)/r,ci=-(nx*dx+nz*dz),k=1-eta*eta*(1-ci*ci)
   if(k<=0)return null
   const bend=eta*ci-Math.sqrt(k)
   dx=eta*dx+bend*nx;dz=eta*dz+bend*nz
   unit()
 }
 return {x,slope:dx/dz,at}
}
// The spot of an axial point, in micrometres on the film. Rays fill the iris
// evenly, and its blades cut the corners off the outer ones.
function bundle(lens,film,blades){
 const spread=trace(lens,film,.02).at/.02,rays=[],n=200,corner=blades>=3?Math.cos(Math.PI/blades):1
 for(let i=0;i<n;i++){
   const r=Math.sqrt((i+.5)/n),ray=trace(lens,film,lens.iris*r/spread)
   if(ray)rays.push({...ray,open:r>corner?1-blades/Math.PI*Math.acos(corner/r):1})
 }
 assert(rays.length>n/2)
 return rays
}
function spot(rays,mm,D){
 let sum=0,area=0
 for(const {x,slope,open} of rays){sum+=open*(x/D+slope)**2;area+=open}
 return Math.sqrt(sum/area)*mm*D/(D-mm)*1000
}
// The least of a smooth function around its start.
function least(f,from,reach){
 let best=from,value=f(from)
 for(let step=reach;step>reach*1e-6;step*=.5)for(const x of [best-step,best+step]){
   const v=f(x)
   if(v<value){best=x;value=v}
 }
 return [value,best]
}
const paraxial=({surfaces},D)=>{
 const through=(x,s)=>{
   let z=0
   for(let i=surfaces.length-1;i>=0;i--){
     const [r,vertex,eta]=surfaces[i]
     x+=s*(vertex-z);z=vertex
     if(r)s=eta*s+(1-eta)*x/r
   }
   return x/D+s
 }
 return -through(0,1)/through(1,0)
}
// Two single lenses around an iris, as a photographer may import them: a soft
// portrait lens with ten times the spherical aberration of the others.
const soft=parseProfile(JSON.stringify({name:'Soft portrait',surfaces:[[62,5,1.517,40],[5000,6,1,40],[0,6,0,32],[-5000,5,1.517,40],[-62,0,1,40]]}))
const lenses=[...glass.entries()].filter(([optic])=>optic).concat([[glass.length,[soft.name,soft.focal,soft.fStop,soft.minFocus],soft]])
let count=0,worst=0
for(const [optic,[name,mm,open,near],profile] of lenses)for(const metres of [near,Math.max(near,1),5,50,1000])
 // The stops follow each other at one distance, so nothing may be left over
 // from the one before.
 for(const [k,[stop,blades]] of [[open,0],[open*2,0],[open*2,5],[open*4,0],[open,0]].entries()){
   const s=Object.assign(generate(9,8808),{optic,profile,lens:mm,stop,focus:metres,blades}),note=name+' f/'+stop+' at '+metres+' m'
   const lens=table(s),D=metres*1000,rays=bundle(lens,lens.film,blades)
   const now=spot(rays,mm,D)
   // No other distance is sharper with this film, and no other film at this distance.
   const [focus]=least(k=>spot(rays,mm,1/Math.max(1e-10,1/D+k)),0,.05*Math.max(1/D,1/50000))
   const [film]=least(z=>spot(bundle(lens,z,blades),mm,D),lens.film,.02*lens.film)
   assert(now<=1.05*focus,note+' is sharper elsewhere: '+now.toFixed(2)+' µm instead of '+focus.toFixed(2))
   assert(now<=1.01*film+.01,note+' has its film elsewhere: '+now.toFixed(2)+' µm instead of '+film.toFixed(2))
   worst=Math.max(worst,now/film);count++
   if(k||metres!==50)continue
   const before=spot(bundle(lens,paraxial(lens,D),0),mm,D)
   console.log(name.padEnd(13)+' f/'+stop+' at 50 m: '+now.toFixed(1)+' µm, on the paraxial plane '+before.toFixed(1)+' µm')
   assert(now<before)
   if(name==='Telephoto')assert(now<=12&&before>50)
 }
console.log(count+' settings of '+lenses.length+' lenses are within '+((worst-1)*100).toFixed(2)+' % of their sharpest focus')
