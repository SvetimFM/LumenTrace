import {earthMasks} from './earth-masks.js?v=21db25e10399'
export {earthMasks}
// The coast of the globe is that of the tiles in dist/country.js, that of the north west of
// America comes from Natural Earth (earth-atlas.js). See optics/earth-masks.py.
export function make(w,h=w){
 if(typeof document==='undefined')return new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
export function path(c,p,fill,width=0){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 if(width){c.strokeStyle=fill;c.lineWidth=width;c.stroke()}
 else{c.fillStyle=fill;c.fill()}
}
// LSB-first masks and city intensity in the exact order used by planet-path.h.
// Store only packed bits on the main thread, shared by every trip to Earth.
export const maskBytes=2162688
export function unpackMasks(input,atlas=new Uint8Array(maskBytes)){
 let i=0,j=0
 while(i<input.length){
   const run=input[i++]
   const n=run<128?run+1:run-128+3
   if(j+n>maskBytes||i+(run<128?n:1)>input.length)throw Error('Invalid Earth masks')
   if(run<128){atlas.set(input.subarray(i,i+n),j);i+=n}
   else atlas.fill(input[i++],j,j+n)
   j+=n
 }
 if(j!==maskBytes)throw Error('Incomplete Earth masks')
 return atlas
}
let decoded
export async function coasts(){
 return earthMasks()
}
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(q){
 const x=clamp(q)
 return x*x*(3-2*x)
}
function inset(x,y){return smooth(Math.min(x,y,1-x,1-y)/.08)}
export function coverage(lat,lon,sample){
 const value=sample('globe',(180+lon)/360,(90-lat)/180)
 const a=(lon+132)/16,b=(54-lat)/12,t=inset(a,b)
 if(!t)return value
 const regional=(1-t)*value+t*sample('region',a,b)
 const x=lon+123,y=48-lat,k=inset(x,y)
 if(!k)return regional
 return (1-k)*regional+k*sample('sound',x,y)
}
const cubic=t=>[t*(-.5+t*(1-.5*t)),1+t*t*(-2.5+1.5*t),t*(.5+t*(2-1.5*t)),.5*t*t*(t-1)]
const layers={globe:[0,4096,2048],region:[1048576,2048,1536],sound:[1441792,1024,1536]}
// How much of the ground at a point is land. The coast runs where it is one half.
export function landShare(atlas,lat,lon){
 // The same line as planetMask draws, with a wider bank.
 return coverage(lat,lon,(key,u,v)=>{
   const [start,w,h]=layers[key],x=u*w-.5,y=v*h-.5,i=Math.floor(x),j=Math.floor(y),a=cubic(x-i),b=cubic(y-j)
   let land=0
   for(let r=0;r<4;r++)for(let c=0;c<4;c++){
     const k=w*Math.max(0,Math.min(h-1,j-1+r))+(i-1+c+w)%w
     land+=b[r]*a[c]*(atlas[start+(k>>3)]>>(k&7)&1)
   }
   return smooth((land-.27)/.46)
 })
}
export const landAt=(atlas,lat,lon)=>landShare(atlas,lat,lon)>.5
export async function shores(){
 const source=await coasts()
 decoded??=unpackMasks(source)
 return (lat,lon)=>landShare(decoded,lat,lon)
}
export async function coastline(){
 const land=await shores()
 return (lat,lon)=>land(lat,lon)>.5
}
export const coastalLand=async(lat,lon)=>(await coastline())(lat,lon)
