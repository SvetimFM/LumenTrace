import {projectObjective} from './objective.js?v=2dd5bd0e76d4'
// Camera response for final photographs. The tracer supplies scene-linear RGB.
// One simulated native photosite is sampled per output position. The field of
// view, not the marketing megapixel count, determines diffraction on export.
import {formats,exposure} from './world.js?v=2dd5bd0e76d4'
import {imageScale,detectorDetail,pinhole as idealPupil} from './zoom.js?v=2dd5bd0e76d4'

export const blackLevel=512,whiteLevel=16383
const range=whiteLevel-blackLevel
const wavelengths=[.625,.55,.46] // µm
export function response(s,w,h){
 const [,width,height,mp,read]=formats[s.sensor||0]
 const pitch=Math.sqrt(width*height/mp),mono=s.sensor===5
 // A cropped ray field spans less of the same sensor. Finite-aperture
 // diffraction grows in output pixels. Geometric pinhole inspection has
 // no physical iris, diffraction kernel or lens surfaces.
 const inspect=detectorDetail(s)
 const pinhole=idealPupil(inspect)
 const pixel=1000/Math.max(Math.max(w,h)/width,Math.min(w,h)/height)/(inspect?.ratio??1)
 const aperture=pinhole?null:s.stop*imageScale(s)
 // Relative illumination follows Lumen's f/4, 1/250 s, ISO 100 calibration.
 // Manual ISO changes the amplifier gain. Auto holds rendered brightness
 // fixed, shortening virtual integration at high gain. EV is a digital trim.
 const gain=s.iso/100
 const well=Math.round(1800*pitch*pitch)
 const electrons=880*pitch*pitch*(mono?1.55:1)/gain
 const saturation=well/Math.max(1,gain)
 const quantization=saturation/range
 const noise=Math.hypot(read,quantization/Math.sqrt(12))
 return {pitch,pixel,mono,well,read,aperture,pinhole,electrons,saturation,quantization,
   stops:Math.log2(saturation/noise),airy:pinhole?0:2.44*wavelengths[1]*aperture,
   factor:2**(exposure(s)-s.ev)}
}

// Integrate (2 J1(x) / x)^2 over square output pixels. Truncate beyond the
// second bright ring and renormalize. The series is evaluated only to the
// third dark ring. For unusually large macro footprints, work on a pyramid.
function airy(x){
 let sum=1,term=1
 for(let i=1;i<=23;i++){
   term*=(-x*x*.25)/(i*(i+1))
   sum+=term
   if(Math.abs(term)<1e-12)break
 }
 return sum*sum
}
export function diffraction(ratio){
 if(ratio<.154)return [[0,0,1]]
 const radius=Math.ceil(3.239*ratio-.5),kernel=[]
 const steps=ratio<.5?15:7
 let total=0
 for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
   let v=0
   for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
     const r=Math.PI*Math.hypot(i+(x+.5)/steps-.5,j+(y+.5)/steps-.5)/ratio
     if(r<10.17347)v+=airy(r)
   }
   if(v>1e-7){kernel.push([i,j,v]);total+=v}
 }
 for(const entry of kernel)entry[2]/=total
 return kernel
}
function read(a,w,h,x,y){
 x=Math.min(w-1,Math.max(0,x));y=Math.min(h-1,Math.max(0,y))
 const ix=x|0,iy=y|0,i=ix+w*iy,j=ix+1<w?1:0,k=iy+1<h?w:0
 const a0=x-ix,b=y-iy
 return (a[i]+a0*(a[i+j]-a[i]))*(1-b)+(a[i+k]+a0*(a[i+k+j]-a[i+k]))*b
}
function reduced(rgb,w,h,c,q,data){
 const W=Math.ceil(w/q),H=Math.ceil(h/q)
 const a=data||new Float32Array(W*H)
 if(q===1){
   for(let i=0;i<W*H;i++)a[i]=rgb[i*3+c]
 }else{
   for(let y=0;y<h;y+=q)for(let x=0;x<w;x+=q){
     const u=Math.min(x+q,w),v=Math.min(y+q,h)
     let sum=0
     for(let j=y;j<v;j++)for(let i=x;i<u;i++)sum+=rgb[(j*w+i)*3+c]
     a[(y/q)*W+x/q]=sum/((u-x)*(v-y))
   }
 }
 return a
}
function project(rgb,w,h,c,profile,s,options,scratch){
 const ratio=profile.aperture*wavelengths[c]/profile.pixel
 const q=Math.max(1,Math.ceil(ratio/1.3))
 const W=Math.ceil(w/q),H=Math.ceil(h/q)
 const kernel=diffraction(ratio/q)
 // In spectral mode the compound lens already refracts each band. Otherwise
 // approximate the residual transverse color of each glass design in image
 // space. The ideal lens has no dispersion or internal reflections.
 const optic=s.optic||0
 const lateral=options.spectral?0:[0,.00028,.00062,.00022,.00086,.00047,.00035][optic]
 const chroma=lateral*(1-c)
 const count=optic===6?Math.max(2,(s.profile?.surfaces?.length||10)-1):[0,10,12,6,11,10][optic]
 const surfaces=options.coating?Math.max(2,count):count
 // Two reflected paths through the modeled glass. A reduced irradiance map
 // supplies defocused ghosts across the optical axis, including their tint.
 const R=options.coating===2?.04:options.coating===1?.003:optic===5?.015:.005
 const reflection=R*R*surfaces*(surfaces-1)*.5*[1.18,.78,1.11][c]
 if(kernel.length===1&&!chroma&&!reflection)return
 const light=reduced(rgb,w,h,c,q,scratch)
 const b=Math.max(1,Math.round(Math.max(w,h)/52))
 const ghosts=reflection?reduced(rgb,w,h,c,b):null
 const gw=Math.ceil(w/b),gh=Math.ceil(h/b)
 const ghostScale=[-.74,.46]
 const veil=ghosts?ghosts.reduce((sum,x)=>sum+x,0)/ghosts.length:0
 const blurred=q===1?null:new Float32Array(W*H)
 const offsets=Int32Array.from(kernel,([x,y])=>x+W*y)
 const weights=Float32Array.from(kernel,([,,weight])=>weight)
 const margin=kernel.reduce((m,v)=>Math.max(m,Math.abs(v[0])),0)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const k=y*W+x
   let v=0
   if(x>=margin&&y>=margin&&x<W-margin&&y<H-margin){
     for(let r=0;r<offsets.length;r++)v+=light[k+offsets[r]]*weights[r]
   }else{
     for(const [i,j,a] of kernel)v+=light[Math.max(0,Math.min(H-1,y+j))*W+Math.max(0,Math.min(W-1,x+i))]*a
   }
   if(blurred)blurred[k]=v
   else rgb[k*3+c]=v
 }
 if(!blurred&&!reflection&&!chroma)return
 if(!blurred&&chroma)reduced(rgb,w,h,c,1,scratch)
 const centerX=w/2,centerY=h/2
 for(let y=0,k=c;y<h;y++)for(let x=0;x<w;x++,k+=3){
   const dx=x+.5-centerX,dy=y+.5-centerY
   const stretch=1+chroma*4*(dx*dx+dy*dy)/(w*w+h*h)
   let v=blurred||chroma?read(blurred||light,W,H,(centerX+dx*stretch)/q-.5,(centerY+dy*stretch)/q-.5):rgb[k]
   if(reflection){
     let g=0
     for(const a of ghostScale){
       const u=centerX+dx/a,t=centerY+dy/a
       // The iris clips out-of-field reflections gradually.
       const apod=Math.min(1,8*Math.min(u/w,t/h,1-u/w,1-t/h))
       if(apod>0)g+=read(ghosts,gw,gh,u/b-.5,t/b-.5)*.5*apod*apod*(3-2*apod)/(a*a)
     }
     v=v*(1-reflection)+reflection*(.8*g+.2*veil)
   }
   rgb[k]=v
 }
}
export function projectLens(rgb,w,h,s,options={}){
 const profile=response(s,w,h)
 if(profile.pinhole)return rgb
 if(!s.optic&&!options.coating&&profile.aperture*wavelengths[0]<.154*profile.pixel)return rgb
 const scratch=new Float32Array(w*h)
 for(let c=0;c<3;c++)project(rgb,w,h,c,profile,s,options,scratch)
 return rgb
}

// Hash a separate stream per photosite so the result is independent of worker
// count, preview history, scanline cuts, and whether a DNG was requested.
function hash(z){
 z=Math.imul(z^z>>>16,0x7feb352d)
 z=Math.imul(z^z>>>15,0x846ca68b)
 return (z^z>>>16)>>>0
}
export function sampleCharge(expected,read,key){
 const a=hash(key),b=hash(key^0x83d2e49b)
 const gaussian=Math.sqrt(-2*Math.log((a+.5)/4294967296))*Math.cos((b+.5)*1.4629180792671596e-9)
 // Exact Poisson counts in the shadows. At higher signal use the normal
 // approximation to the sum of shot and independent Gaussian read noise.
 if(expected>=24)return expected+gaussian*Math.sqrt(expected+read*read)
 let n=0,u=hash(key^0xbef1a461)
 const p=Math.exp(-expected)
 let product=(u+.5)/4294967296
 while(product>p){
   n++;u=hash(u+0x9e3779b9)
   product*=(u+.5)/4294967296
 }
 return n+read*gaussian
}
export function exposeSensor(rgb,w,h,s,raw=true){
 const profile=response(s,w,h)
 const {mono,read,electrons,factor,quantization,saturation}=profile
 const codes=raw?new Uint16Array(w*h):null
 let clipped=0
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
   const i=k*3,dx=(x+.5)/w-.5,dy=(y+.5)/h-.5
   const scale=electrons*factor*(1-1.06*(dx*dx+dy*dy))
   const site=mono?0:(x&1)+(y&1) // RGGB
   if(mono)rgb[i]=rgb[i]*.24+rgb[i+1]*.68+rgb[i+2]*.08
   for(let c=0;c<(mono?1:3);c++){
     const expected=Math.max(0,rgb[i+c]*scale)
     const charge=sampleCharge(expected,read,Math.imul(i+c,0x9e3779b9)^s.seed)
     const code=Math.min(whiteLevel,Math.max(0,blackLevel+Math.round(charge/quantization)))
     if(c===site){
       if(codes)codes[k]=code
       if(code===whiteLevel)clipped++
     }
     rgb[i+c]=Math.max(0,(code-blackLevel)*quantization/electrons)
   }
   if(mono)rgb[i+1]=rgb[i+2]=rgb[i]
 }
 return {rgb,codes,w,h,profile,clip:clipped/(w*h),headroom:saturation/electrons}
}
export function negative(rgb,w,h,s,options={}){
 if(s.specimen)projectObjective(rgb,w,h,s.specimen,true)
 else projectLens(rgb,w,h,s,options)
 return exposeSensor(rgb,w,h,s,options.raw!==0)
}
