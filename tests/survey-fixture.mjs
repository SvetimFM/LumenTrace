// The measured Earth for Node. @napi-rs/canvas decodes the shipping WebP
// images. The module packs them exactly as the browser worker does.
import {createRequire} from 'node:module'
import {packSurvey,installSurvey,baseWidth} from '../dist/earth-survey.js'
import {geographic} from '../dist/geographic.js'
import {earthMasks} from '../dist/earth-masks.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'
const dist=new URL('../dist/',import.meta.url)
export async function readSurvey(w=baseWidth){
 const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
 const [surface,fields]=await Promise.all(['surface','fields'].map(k=>loadImage(new URL('earth-'+k+'-'+w/1024+'k.webp',dist))))
 const c=createCanvas(w,w/2).getContext('2d',{willReadFrequently:true})
 const read=(image,y=0)=>{c.drawImage(image,0,-y);return c.getImageData(0,0,w,w/2).data}
 return packSurvey(w,read(surface),k=>read(fields,k*w/2))
}
export const mountSurvey=async()=>installSurvey(await readSurvey())
// A scene and projection looking straight down from a height in metres.
export function globe(lat,lon,height,hour,w,h,extra={}){
 const source={...universe(8322),...pier,lat,lon,date:'2026-06-14',hour,...extra}
 const view=orbitView({...source,progress:orbitProgress(height)},w,h)
 return geographic(source,{}).resolve({assets:{atlas:earthMasks()},key:34,view,chartState:0,
   sun:sunlightVector(source),clouds:clouds(source)})
}
