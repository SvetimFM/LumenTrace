import {fileURLToPath} from 'node:url'
import {camera} from '../dist/skylight.js'
// node optics/bow.mjs > dist/bow.js : the table of the rainbows for the kernels.
// What falling drops send back of the sun: the two rainbows, the dark band between them and
// the brighter sky inside the first. Rays are followed through round drops (Descartes), with
// Fresnel's losses at every surface, and spread by the width of the sun and by the waves
// themselves, which drops of half a millimetre bend by some tenths of a degree (Airy).
const {PI,sin,asin,sqrt,exp,abs,floor,max,min}=Math
export const bowFrom=0,bowTo=64,bowSize=256
// Water at 20 C (IAPWS 1997), between 400 and 700 nm.
export const waterIndex=nm=>1.3244+3046/nm**2+2e7/nm**4
const fresnel=(i,r)=>{
 if(i<1e-5)return ((1.333-1)/(1.333+1))**2
 const s=(sin(i-r)/sin(i+r))**2,t=(Math.tan(i-r)/Math.tan(i+r))**2
 return .5*(s+t)
}
// The phase function of drops, mean 1 over the sphere, for one refractive index. at: degrees from the
// point opposite the sun, in steps of a tenth. waves: how far diffraction spreads it, degrees.
export function dropPhase(n,waves=.17){
 const bins=1801,p=new Float64Array(bins),N=24000
 for(let k=0;k<N;k++){
   // Equal areas of the face that the drop turns to the sun.
   const b=sqrt((k+.5)/N),i=asin(b),r=asin(b/n),R=fresnel(i,r),T=1-R
   const put=(turn,share)=>{
     let a=((turn*180/PI)%360+360)%360
     if(a>180)a=360-a
     const x=(180-a)*10,j=min(bins-2,floor(x)),f=x-j
     p[j]+=share*(1-f);p[j+1]+=share*f
   }
   put(PI-2*i,R)
   for(let m=0,share=T*T;m<4;m++,share*=R)put(2*(i-r)+m*(PI-2*r),share)
 }
 // From power in a ring to power per solid angle.
 for(let j=0;j<bins;j++){const a=max(.05,j/10)*PI/180;p[j]*=2/(sin(min(a,PI-.0009))*(.1*PI/180))/N}
 // The sun is .53 degrees wide.
 const wide=sqrt(waves**2+(.53/4)**2),out=new Float64Array(bins),reach=Math.ceil(35*wide)
 for(let j=0;j<bins;j++){
   let sum=0,all=0
   for(let o=-reach;o<=reach;o++){const q=p[min(bins-1,abs(j+o))],w=exp(-.5*(o/10/wide)**2);sum+=w*q;all+=w}
   out[j]=sum/all
 }
 return out
}
// Red, green, blue of the phase function in the camera of the house, bowSize steps from
// bowFrom to bowTo degrees: value = top*(byte/255)^2.
export function bowBytes(){
 const rgb=new Float64Array(bowSize*3),sum=camera.weight.map(w=>w.reduce((a,v)=>a+v))
 camera.nm.forEach((nm,k)=>{
   const p=dropPhase(waterIndex(nm),.17*nm/550)
   for(let i=0;i<bowSize;i++){
     const x=(bowFrom+(bowTo-bowFrom)*i/(bowSize-1))*10,j=floor(x),v=p[j]+(p[j+1]-p[j])*(x-j)
     for(let c=0;c<3;c++)rgb[3*i+c]+=camera.weight[c][k]/sum[c]*v
   }
 })
 const top=max(...rgb)
 return {top,bytes:Uint8Array.from(rgb,v=>Math.round(255*sqrt(max(0,v/top))))}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {top,bytes}=bowBytes()
 process.stdout.write(`// Made by optics/bow.mjs: what falling drops send back of the sun, by the angle from the
// point opposite it, ${bowFrom} to ${bowTo} degrees in ${bowSize} steps. Red, green, blue: bowTop*(byte/255)^2, where 1 is
// what drops would send that scatter evenly to all sides.
export const bowTop=${top.toFixed(4)},bowSize=${bowSize},bowTo=${bowTo}
const text='${Buffer.from(bytes).toString('base64')}'
let kept
// Three bytes in a word, red lowest: a whole number that a 32-bit float holds exactly.
export function bowTable(){
 if(kept)return kept
 const b=atob(text)
 return kept=Float32Array.from({length:bowSize},(_,i)=>b.charCodeAt(3*i)+256*b.charCodeAt(3*i+1)+65536*b.charCodeAt(3*i+2))
}
`)
}
