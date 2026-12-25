// Build input only. The globe's coast is that of the land that ships with the app
// (dist/country.js). The north west of America is public domain Natural Earth via
// world-atlas 2.0.2, ISC in earth-atlas.js, with two lakes. The city lights are invented.
import {region,sound} from '../dist/earth-atlas.js'
import {make,path,maskBytes} from '../dist/earth-coast.js'
import {rows,columns,tile,rim,wide,readCover} from '../dist/country.js'
const {sin,cos}=Math
function image(src){
 const i=new Image()
 i.src=src
 return i.decode().then(()=>i)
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

// How much of each of 4096 by 2048 cells is land, from the coarsest tiles, whose cells
// have half the size: 255 where all of it is.
export async function globeLand(read=readCover){
 const w=4096,h=2048,z=2,high=h/rows(z),land=new Uint8Array(w*h)
 for(let y=0;y<rows(z);y++){
   const m=columns(z,y),step=m*tile/w,covers=await Promise.all(Array.from({length:m},(_,x)=>read(z,y,x)))
   const dry=(i,j)=>{const cover=covers[i/tile|0];return cover?255-cover[4*(i%tile+rim+(j+rim)*wide)]:0}
   for(let v=0;v<high;v++)for(let u=0;u<w;u++){
     let sum=0
     for(let i=Math.floor(u*step);i<(u+1)*step;i++){
       const part=Math.min(i+1,(u+1)*step)-Math.max(i,u*step)
       sum+=part*(dry(i,2*v)+dry(i,2*v+1))
     }
     land[u+(v+y*high)*w]=Math.round(sum/(2*step))
   }
 }
 return land
}
function rng(s){
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
function lights(){
 const c=make(2048,1024),next=rng(13795)
 c.fillStyle='black';c.fillRect(0,0,2048,1024)
 c.globalCompositeOperation='lighter'
 // Coarse light pollution centres, illustrative and independent of map requests.
 const points=[[-122,48],[-122,45],[-123,49],[-122,38],[-118,34],[-117,33],[-115,36],[-112,33],[-112,41],[-105,40],[-97,33],[-96,30],[-94,39],[-99,20],[-104,21],[-97,26],[-93,45],[-84,34],[-88,42],[-84,42],[-81,41],[-80,26],[-82,28],[-86,36],[-90,38],[-79,44],[-74,45],[-74,41],[-71,42],[-75,40],[-77,39],[-71,-33],[-43,-23],[-46,-24],[-58,-35],[-74,4],[-77,-12],[-3,40],[0,51],[2,49],[13,53],[16,48],[12,42],[7,51],[5,52],[13,46],[37,56],[29,41],[31,30],[55,25],[77,29],[73,19],[90,24],[103,1],[116,40],[121,31],[114,23],[127,38],[140,36],[135,35],[151,-34],[145,-38],[18,-34],[-123,44],[-121,37],[-112,47],[-117,47],[-119,39],[-106,35],[-100,49],[-111,51],[-113,54],[-100,26],[-98,30],[-101,22],[-96,32],[-83,42],[-83,38],[-82,40],[-79,39],[-80,38],[-82,36],[-85,32],[-86,39],[-88,36],[-97,37],[-97,35],[-95,42],[-91,39],[-90,36],[-90,30],[-84,28],[-76,35],[-76,40],[-67,45],[-71,46],[-60,45],[-60,-34],[-51,-30],[37,-1],[77,13],[88,23],[115,37],[109,34],[118,34],[121,25],[140,42],[23,38],[24,58],[10,60],[8,47],[-6,54],[20,52],[19,47],[22,44],[30,50],[38,48]]
 for(const [x,y] of points){
   const u=(x+180)*2048/360,v=(90-y)*1024/180,r=4+4*next()
   const g=c.createRadialGradient(u,v,0,u,v,r)
   g.addColorStop(0,'#ccc');g.addColorStop(.16,'#777');g.addColorStop(.64,'#121212');g.addColorStop(1,'#000')
   c.fillStyle=g;c.fillRect(u-r,v-r,2*r,2*r)
   for(let k=0;k<4;k++){
     const angle=next()*Math.PI*2
     let a=u,b=v
     for(let j=0;j<19;j++){
       c.fillStyle=next()<.26?'#777':'#181818'
       c.fillRect(a,b,1.05,1.05)
       a+=cos(angle)+next()-.5;b+=sin(angle)+next()-.5
     }
   }
 }
 return c.canvas
}

export async function bake(){
 const [land,nw,puget]=await Promise.all([globeLand(),image(region),image(sound)]),bytes=new Uint8Array(maskBytes)
 const read=(source,w,h)=>{
   const c=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
   c.drawImage(source,0,0,w,h)
   return c.getImageData(0,0,w,h).data.filter((_,i)=>i%4===0)
 }
 // One bit for each cell of the three maps, least significant first, and then the lights.
 let at=0
 for(const map of [land,read(nw,2048,1536),read(soundMask(puget),1024,1536)])for(let j=0;j<map.length;j+=8){
   for(let b=0;b<8;b++)bytes[at]|=(map[j+b]>>>7)<<b
   at++
 }
 bytes.set(read(lights(),1024,512),at)
 let encoded=''
 for(let i=0;i<bytes.length;i+=32768)encoded+=String.fromCharCode(...bytes.subarray(i,i+32768))
 return btoa(encoded)
}
