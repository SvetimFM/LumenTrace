// The measured Earth for Node. @napi-rs/canvas decodes the shipping WebP
// images. The module packs them exactly as the browser worker does.
import {createRequire} from 'node:module'
import {packSurvey,installSurvey,surveyed,baseWidth,landAround} from '../dist/earth-survey.js'
import {geographic} from '../dist/geographic.js'
import {earthMasks} from '../dist/earth-masks.js'
import {side,cells,places,packGround,withHead,installGround} from '../dist/surroundings.js'
import {wide,exists,name,squaresAround} from '../dist/country.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'
import {generatedTile,biomeAt} from '../dist/pin-terrain.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {heightAt} from '../dist/ground.js'
const dist=new URL('../dist/',import.meta.url)
export async function readSurvey(w=baseWidth){
 const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
 const [surface,fields]=await Promise.all(['surface','fields'].map(k=>loadImage(new URL('earth-'+k+'-'+w/1024+'k.webp',dist))))
 const c=createCanvas(w,w/2).getContext('2d',{willReadFrequently:true})
 const read=(image,y=0)=>{c.drawImage(image,0,-y);return c.getImageData(0,0,w,w/2).data}
 return packSurvey(w,read(surface),k=>read(fields,k*w/2),read(surface,w/2))
}
export const mountSurvey=async()=>installSurvey(await readSurvey())
// The ground around a built-in place, packed as the page does it.
export async function readGround(key){
 const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas'),h=side*cells.length
 const [colour,cover]=await Promise.all(['ground','cover'].map(async k=>{
   const c=createCanvas(side,h).getContext('2d',{willReadFrequently:true})
   c.drawImage(await loadImage(new URL(k+'-'+key+'.webp',dist)),0,0)
   return c.getImageData(0,0,side,h).data
 })),place=places.find(p=>p.key===key)
 return {place,words:packGround(place,colour,cover)}
}
export async function mountGround(key){
 const {place,words}=await readGround(key)
 return installGround(place,words)
}
// The land of the whole Earth. A few open tiles are kept.
const open=new Map()
function picture(file,w,h){
 if(!open.has(file)){
   const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
   open.set(file,loadImage(new URL('land/'+file+'.webp',dist)).then(image=>{const c=createCanvas(w,h).getContext('2d');c.drawImage(image,0,0);return c.getImageData(0,0,w,h).data}))
   if(open.size>12)open.delete(open.keys().next().value)
 }
 return open.get(file)
}
export const landCover=async(...at)=>exists(...at)?picture('cover-'+name(...at),wide,wide):null
export async function landTile(...at){
 return exists(...at)?{ground:await picture('ground-'+name(...at),wide,2*wide),cover:await landCover(...at)}:null
}
// Squares of it around any point, as the worker of the page lays them out.
export async function mountCountry(lat,lon,{side=512,cells=[640,1280,2560,5120],read=landTile}={}){
 const place={key:lat+','+lon,lat,lon,layout:{side,cells,source:1222,shaded:0}}
 return installGround(place,withHead(place,place.layout,await squaresAround(place,place.layout,read,surveyed()?.base)))
}
// A scene and projection looking straight down from a height in metres.
export function globe(lat,lon,height,hour,w,h,extra={}){
 const source={...universe(8322),...pier,lat,lon,date:'2026-06-14',hour,...extra}
 const view=orbitView({...source,progress:orbitProgress(height)},w,h)
 return geographic(source,{}).resolve({assets:{atlas:earthMasks()},key:34,view,chartState:0,
   sun:sunlightVector(source),clouds:clouds(source)})
}
// Open country under a pin that nobody has mapped, seen from so many metres above
// it. Angles in radians, down is positive.
export async function openCountry(lat,lon,{seed=8322,date='2026-06-14',hour=12,above=3000,...pose}={}){
 const home={lat,lon,biome:await biomeAt(lat,lon,landCover)},country=landAround(lat,lon),key='pin-'+[lat,lon]
 const g=await generatedTile({home,seed,country},landCover)
 attach(key,g)
 const s=Object.assign(street(key,key,date,hour),{home,seed,auto:true},pose)
 s.target[1]=above+heightAt(s.ground,s.target[0],s.target[2])
 return {g,s,country,city:buildCity(s,detailView(s))}
}
