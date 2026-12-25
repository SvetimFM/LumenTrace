// The land of the whole Earth in cells of 1.2 km, for the squares around any point.
// dist/surroundings.js has finer ones for the built-in places.
//
// A tile has 1024 by 1024 cells and is as high as a sixteenth of the way from pole to
// pole. Rows near the poles have fewer tiles, so that a cell is about as wide as it is
// high everywhere. The next level has cells of twice that size, the third of four
// times. Tiles where nothing but deep sea lies are missing. optics/country.mjs bakes
// them from what MODIS and VIIRS saw.
//
// ground-z-y-x.webp shows the land, which goes on under the water, and below it the
// water, which goes on under the land. cover-z-y-x.webp has the share of water in red,
// the light of cities in green (lightCode() in dist/surroundings.js) and in blue how
// far the colour of the water is its own and not that of the open sea nearby, all from
// 0 to 15. Two more cells on every side let a curve pass over the seam.
import {head,tangent} from './surroundings.js?v=e4181a4310c5'
import {seaOf} from './ground-wide.js?v=e4181a4310c5'
import {tiles} from './country-tiles.js?v=e4181a4310c5'
const {min,max,abs,ceil,floor,sin,cos,asin,atan2,sqrt,log2,round,PI}=Math,rad=PI/180,R=6371000

export const tile=1024,rim=2,levels=3,wide=tile+2*rim
export const rows=z=>16>>z
export const columns=(z,y)=>{
 const n=rows(z),a=90-180*y/n,b=90-180*(y+1)/n
 return ceil(2*n*cos((a*b<0?0:min(abs(a),abs(b)))*PI/180)-1e-9)
}
// Where a point lies: the tile, and cells from its north western corner.
export function tileAt(z,lat,lon){
 const n=rows(z),v=max(0,min(n*tile-1e-6,(90-lat)/180*n*tile)),y=floor(v/tile),m=columns(z,y)
 const u=(((lon+180)/360%1+1)%1)*m*tile,x=min(m-1,floor(u/tile))
 return {y,x,u:u-x*tile,v:v-y*tile}
}
// Degrees west, south, east and north of a tile and so many cells around it.
export function boxOf(z,y,x,more=0){
 const h=180/rows(z),w=360/columns(z,y),a=more*w/tile,b=more*h/tile
 return [x*w-180-a,90-(y+1)*h-b,(x+1)*w-180+a,90-y*h+b]
}
export const name=(z,y,x)=>z+'-'+y+'-'+x
const known=new Set(tiles.split(' '))
export const exists=(z,y,x)=>known.has(name(z,y,x))
async function pixels(file,w,h){
 const r=await fetch(new URL(file,import.meta.url))
 if(!r.ok)throw Error('Land unavailable ('+r.status+')')
 const image=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
 try{
   if(image.width!==w||image.height!==h)throw Error('Unexpected size of the land')
   const c=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
   c.drawImage(image,0,0)
   return c.getImageData(0,0,w,h).data
 }finally{image.close()}
}
const coverOf=file=>pixels('./land/cover-'+file+'.webp?v=e4181a4310c5',wide,wide)
// The RGBA bytes of a tile. Null is deep sea.
export async function readTile(z,y,x){
 if(!exists(z,y,x))return null
 const file=name(z,y,x),[ground,cover]=await Promise.all([pixels('./land/ground-'+file+'.webp?v=e4181a4310c5',wide,2*wide),coverOf(file)])
 return {ground,cover}
}
export const readCover=async(z,y,x)=>exists(z,y,x)?coverOf(name(z,y,x)):null
// How much of the ground is land, for any point within so many metres of a place. The
// bank is where it is one half.
export async function banksAround(lat,lon,metres=0,read=readCover){
 const held=new Map(),point=tangent({lat,lon}),grid=metres?[-1,0,1]:[0]
 await Promise.all(grid.flatMap(a=>grid.map(async b=>{
   const p=point(a*metres,b*metres),{y,x}=tileAt(0,p.lat,p.lon),key=y+'-'+x
   if(!held.has(key)){held.set(key,null);held.set(key,await read(0,y,x))}
 })))
 const wx=[0,0,0,0],wy=[0,0,0,0]
 return (lat,lon)=>{
   const {y,x,u,v}=tileAt(0,lat,lon),cover=held.get(y+'-'+x)
   if(!cover)return 0
   const i=u+rim-.5|0,j=v+rim-.5|0
   cubic(u+rim-.5-i,wx);cubic(v+rim-.5-j,wy)
   let wet=0
   for(let b=0;b<4;b++)for(let a=0;a<4;a++)wet+=wx[a]*wy[b]*cover[4*(i-1+a+(j-1+b)*wide)]
   return max(0,min(1,1-wet/255))
 }
}
function cubic(t,w){w[0]=t*(-.5+t*(1-.5*t));w[1]=1+t*t*(-2.5+1.5*t);w[2]=t*(.5+t*(2-1.5*t));w[3]=.5*t*t*(t-1)}

// --- Squares around a point ---
// Where the cells of a square lie in the tiles of a level: tangent() of
// dist/surroundings.js and tileAt() for a million cells at once.
export function locate(z,{lat,lon},side,cell){
 const s=sin(lat*rad),c=cos(lat*rad),S=sin(lon*rad),C=cos(lon*rad),n=rows(z),across=Array.from({length:n},(_,y)=>columns(z,y))
 const where=new Uint16Array(side*side),u=new Float32Array(side*side),v=new Float32Array(side*side)
 for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k++){
   const east=(i+.5-side/2)*cell,north=(side/2-j-.5)*cell,up=sqrt(R*R-east*east-north*north)
   const down=max(0,min(n*tile-1e-6,(.5-asin((up*s+north*c)/R)/PI)*n*tile)),y=down/tile|0
   const turn=atan2((up*c-north*s)*S+east*C,(up*c-north*s)*C-east*S)/(2*PI)+.5,at=(turn>=1?0:turn)*across[y]*tile,x=min(across[y]-1,at/tile|0)
   where[k]=y<<8|x;u[k]=at-x*tile;v[k]=down-y*tile
 }
 return {where,u,v}
}
// Deep water sends no red back. Cells of 20 km that do hold a coast as well. Ice is white.
const deep=(r,g,b)=>b>.5?1:max(1e-4,min(1,(.075-r)/.035))
// The level whose cells are about as wide.
export const levelOf=cell=>max(0,min(levels-1,round(log2(cell/(PI*R/16/tile)))))
const code=(a,b,c)=>round(255*sqrt(a))|round(255*sqrt(b))<<8|round(255*sqrt(c))<<16
// The words of squares with so many cells along a side, one for each width in cells, as
// both kernels read them (optics/ground.h). read: readTile(). survey: the words of
// dist/earth-survey.js, which know the open sea.
export async function squaresAround(place,{side,cells},read=readTile,survey=null){
 const words=new Uint32Array(head+cells.length*side*side),open=survey?seaOf(survey,deep):()=>[.0003,.0062,.0150],step=side/128
 for(const z of new Set(cells.map(levelOf))){
   const parts=cells.flatMap((cell,l)=>levelOf(cell)===z?[{cell,l,...locate(z,place,side,cell)}]:[]),needed=new Set()
   for(const {where} of parts)for(let k=0;k<where.length;k++)needed.add(where[k])
   // The open sea changes slowly. A coarse grid of it will do.
   for(const p of parts){
     p.sea=new Float32Array(3*129*129)
     for(let j=0;j<=128;j++)for(let i=0;i<=128;i++){
       const k=min(side-1,i*step)+min(side-1,j*step)*side,y=p.where[k]>>8,x=p.where[k]&255
       p.sea.set(open(90-(y+p.v[k]/tile)*180/rows(z),(x+p.u[k]/tile)*360/columns(z,y)-180),3*(i+j*129))
     }
   }
   // A few tiles at a time: each takes 13 MB while it is open.
   const queue=[...needed]
   await Promise.all([0,1,2].map(async()=>{
     while(queue.length){
       const at=queue.shift(),image=await read(z,at>>8,at&255)
       for(const p of parts)fill(words,head+p.l*side*side,side,step,p,at,image)
     }
   }))
 }
 return words
}
function fill(words,first,side,step,{where,u,v,sea},at,image){
 const wx=new Float64Array(4),wy=new Float64Array(4),ground=image?.ground,cover=image?.cover,below=4*wide*wide,blue=[0,0,0]
 for(let k=0;k<where.length;k++){
   if(where[k]!==at)continue
   let share=1,lamp=0,own=0,p=0,near=0,s=0,r=0
   if(image){
     const x=u[k]+rim-.5,y=v[k]+rim-.5,i=x|0,j=y|0
     s=x-i;r=y-j;near=i+j*wide;p=4*(near-1-wide);cubic(s,wx);cubic(r,wy);share=0
     for(let b=0;b<4;b++)for(let a=0;a<4;a++){const q=p+4*(a+b*wide),w=wx[a]*wy[b];share+=w*cover[q];lamp+=w*cover[q+1]}
     share=max(0,min(1,share/255))
   }
   const part=round(15*share),wet=part>7
   if(wet){
     // The grid of the open sea.
     const i=(k%side)/step,j=(k/side|0)/step,a=min(127,i|0),b=min(127,j|0),f=i-a,g=j-b
     for(let c=0;c<3;c++)blue[c]=(1-g)*((1-f)*sea[3*(a+b*129)+c]+f*sea[3*(a+1+b*129)+c])+g*((1-f)*sea[3*(a+(b+1)*129)+c]+f*sea[3*(a+1+(b+1)*129)+c])
     if(image){
       // Cells of land say nothing about the water.
       let sum=0
       for(let q=0;q<4;q++){const c=4*(near+(q&1)+(q>>1)*wide),w=(q&1?s:1-s)*(q>>1?r:1-r);if(cover[c]){sum+=w;own+=w*cover[c+2]/255}}
       own=sum>0?own/sum:0
     }
     if(!own){words[first+k]=code(...blue)|part<<28;continue}
   }
   let red=0,green=0,tail=0
   if(wet)p+=below
   for(let b=0;b<4;b++)for(let a=0;a<4;a++){const q=p+4*(a+b*wide),w=wx[a]*wy[b];red+=w*ground[q];green+=w*ground[q+1];tail+=w*ground[q+2]}
   red=(max(0,min(255,red))/255)**2;green=(max(0,min(255,green))/255)**2;tail=(max(0,min(255,tail))/255)**2
   if(wet){red=blue[0]+(red-blue[0])*own;green=blue[1]+(green-blue[1])*own;tail=blue[2]+(tail-blue[2])*own}
   // Half of the light's code over the water is a quarter of the light.
   words[first+k]=code(red,green,tail)|part<<28|round(max(0,min(15,lamp/17*(wet?.5:1))))<<24
 }
}
