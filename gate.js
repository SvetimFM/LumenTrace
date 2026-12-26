// The sensor alone decides the shape of a picture. A window can have any
// shape and CSS rounds what it lays out, so nothing divides two CSS lengths
// to find an aspect. The finder, picks, photographs and films all ask here.
import {formats} from './world.js?v=0e2865b371bb'

const gcd=(a,b)=>b?gcd(b,a%b):a
const body=s=>formats[s?.sensor||0]
// Columns and rows of the body's photosites, as the camera is held.
export function nativeGrid(s,upright=false){
 const [w,h]=body(s)[5]
 return upright?[h,w]:[w,h]
}
// The same shape in the smallest whole numbers: 3 ∶ 2 or 4 ∶ 3.
export function gateRatio(s,upright=false){
 const [w,h]=nativeGrid(s,upright),d=gcd(w,h)
 return [w/d,h/d]
}
export const ratioLabel=(s,upright)=>gateRatio(s,upright).join(' ∶ ')
export function formatLabel(s,upright){
 const [,w,h]=body(s)
 return (upright?[h,w]:[w,h]).join(' × ')+' mm'
}

// A laid out gate only knows whole CSS pixels. Report the exact ratio when
// the rectangle is the sensor within that rounding. A filled window, a lens
// preview and a film with a chosen shape keep their own.
export function filmAspect(s,w,h){
 const [a,b]=gateRatio(s,h>w)
 return Math.abs(w*b-h*a)<=(a+b)/2?a/b:w/Math.max(1,h)
}
// The shutter always records the whole sensor, held like the finder.
export function frameAspect(s,aspect){
 const [a,b]=gateRatio(s,aspect<1)
 return a/b
}
// Files keep the ratio exactly instead of rounding the short side. An even
// number of photosites both ways also completes the last colour cells.
const cells=(s,aspect)=>gateRatio(s,aspect<1).map(n=>2*n)
export function frameSize(s,aspect,side){
 const [a,b]=cells(s,aspect),n=Math.max(1,Math.floor(side/Math.max(a,b)))
 return [a*n,b*n]
}

// A finder that fills a wide window shows the middle of the sensor. Its long
// edge is always the sensor's, so this is the frame the shutter records, in
// the finder's own CSS pixels and with the corner where it starts.
export function wholeFrame(s,w,h){
 const aspect=frameAspect(s,w/Math.max(1,h))
 const width=aspect<1?h*aspect:w,height=width/aspect
 return {width,height,left:(w-width)/2,top:(h-height)/2}
}

// The photo size that means one output pixel per photosite.
export const native=-1
// One photograph at its highest point, in bytes per photosite: linear light
// beside a scratch plane, the negative and its file, the print and the page.
const photoBytes=28
// The body's own grid, or the largest frame of the same shape that fits.
export function nativeFrame(s,aspect,{bytes=Infinity,pixels=Infinity}={}){
 const grid=nativeGrid(s,aspect<1),[a,b]=cells(s,aspect)
 const area=Math.min(pixels,bytes/photoBytes)
 const n=Math.min(grid[0]/a,Math.max(1,Math.floor(Math.sqrt(area/(a*b)))))
 return [a*n,b*n]
}
