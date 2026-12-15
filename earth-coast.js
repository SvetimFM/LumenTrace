// One set of land masks for the view from orbit and the walkable fallback.
import {planet,region,sound} from './earth-atlas.js?v=46610664ed1b'
export function make(w,h=w){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
function image(src){
 const i=new Image()
 i.src=src
 return i.decode().then(()=>i)
}
export function path(c,p,fill,width=0){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 if(width){c.strokeStyle=fill;c.lineWidth=width;c.stroke()}
 else{c.fillStyle=fill;c.fill()}
}
function soundMask(img){
 const c=make(img.width,img.height)
 c.drawImage(img,0,0)
 // Approximate the two lakes absent from the small-scale land polygons.
 c.setTransform(1024,0,0,-1536,123*1024,48*1536)
 path(c,[-122.27,47.75,-122.26,47.72,-122.285,47.69,-122.26,47.68,-122.28,47.64,-122.29,47.63,-122.285,47.58,-122.265,47.56,-122.25,47.53,-122.25,47.51,-122.23,47.53,-122.20,47.57,-122.20,47.59,-122.23,47.59,-122.25,47.62,-122.215,47.665,-122.23,47.696,-122.245,47.73,-122.26,47.76],'black')
 path(c,[-122.225,47.59,-122.24,47.58,-122.25,47.54,-122.225,47.55,-122.219,47.58],'white')
 path(c,[-122.347,47.65,-122.342,47.635,-122.335,47.626,-122.33,47.627,-122.328,47.638,-122.32,47.647,-122.325,47.65],'black')
 return c.canvas
}

let masks
export function coasts(){
 return masks??=Promise.all([image(planet),image(region),image(sound)]).then(([globe,nw,puget])=>({
   globe,region:nw,sound:soundMask(puget)
 })).catch(e=>{masks=null;throw e})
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
 return (1-k)*regional+k*smooth((sample('sound',x,y)-.19)/.62)
}
export async function coastalLand(lat,lon){
 const atlas=await coasts(),c=make(1)
 const amount=coverage(lat,lon,(key,u,v)=>{
   const img=atlas[key]
   // Sample the same linearly filtered mask as the globe without keeping
   // a second copy of the atlas when travelling between scenes.
   c.drawImage(img,.5-u*img.width,.5-v*img.height)
   return c.getImageData(0,0,1,1).data[0]/255
 })
 return amount>.5
}
