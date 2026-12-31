// One experiment, two instruments. Only the editable plan crosses between
// them. No light-table image, ray paths, or optical coefficients are read.
import {cities} from './puzzles.js?v=a24778a34563'
import {contains,corners} from './engine.js?v=a24778a34563'
import {planFill} from './plan-fill.js?v=a24778a34563'
import {glass,stroke} from './wave-model.js?v=a24778a34563'

export const cityNames=Object.fromEntries(Object.entries(cities).map(([id,c])=>[id,c.name.split(',')[0]]))
const key=city=>'lumenWavePlan.'+city

export function waveLink({city,plan,span}){
 const url='wave.html?city='+city
 try{
   sessionStorage.setItem(key(city),JSON.stringify({plan,span}))
   return url+'&saved=1'
 }catch{return url}
}

function opening(city){
 try{
   const saved=JSON.parse(sessionStorage.getItem(key(city)))
   const {lights,hidden,objects}=saved.plan
   if(lights.length&&lights.length<=7&&lights.every(l=>Number.isFinite(l.x)&&Number.isFinite(l.y))
       &&Array.isArray(hidden)&&Array.isArray(objects)&&Number.isFinite(saved.span)&&saved.span>0)return saved
 }catch{}
}

export async function waveCity(city,width,height,saved=false){
 if(!Object.hasOwn(cities,city))throw Error('Unknown wave city')
 const response=await fetch('./cities/'+city+'.json?v=a24778a34563')
 if(!response.ok)throw Error('City plan unavailable')
 const {buildings}=await response.json()
 const site=cities[city],edit=saved&&opening(city)
 const {lights,objects,hidden,selected}=edit?.plan??{lights:[site],objects:[],hidden:[]}
 // The editor measures the vertical extent. Honour a close zoom, cap the
 // default field for street detail, and keep the entire apparatus in view.
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 function include(x,y){
   x0=Math.min(x0,x);x1=Math.max(x1,x)
   y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 for(const l of lights)include(l.x,l.y)
 for(const o of objects){
   if(o.type==='mirror'){include(o.x,o.y);include(o.u,o.v)}
   if(o.type==='prism'){
     const p=corners(o)
     for(let i=0;i<p.length;i+=2)include(p[i],p[i+1])
   }
 }
 const span=Math.max(Math.min(1.35*site.span,(edit?.span??site.span)*width/height),
                     (x1-x0)*1.4,(y1-y0)*1.4*width/height)
 const scale=width/span
 const X=x=>width/2+(x-(x0+x1)/2)*scale,Y=y=>height/2+(y-(y0+y1)/2)*scale
 const index=new Float32Array(width*height).fill(1)
 const fill=planFill(index,width,height,X,Y)
 const inactive=new Set(hidden)
 // As in the lab, placing a light inside a building opens its footprint.
 buildings.forEach(([points],id)=>{
   if(!inactive.has(id)&&!lights.some(l=>contains(points,l.x,l.y)))fill(points,0)
 })
 for(const o of objects)if(o.type==='prism')fill(corners(o),glass)
 // Extend the segment by one cell on each side so diagonal mirrors form
 // a continuous wall and the lattice cannot leak through a thin line.
 for(const o of objects)if(o.type==='mirror'){
   stroke(index,width,height,{x:X(o.x),y:Y(o.y)},{x:X(o.u),y:Y(o.v)},1,0)
 }
 const sources=[...lights].sort((a,b)=>(b.id===selected)-(a.id===selected))
    .map(l=>({x:X(l.x),y:Y(l.y)}))
 // A source almost flush with a wall can round into a solid cell.
 for(const {x,y} of sources){
   const i=Math.floor(y)*width+Math.floor(x)
   if(!index[i])index[i]=1
 }
 return {index,sources,span,name:cityNames[city]}
}
