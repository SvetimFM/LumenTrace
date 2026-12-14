// Elevation in metres, east and north in a local tangent frame. Data stays
// in the map worker. Only a stitched, bounded vertex lattice crosses threads.
import {project,meters,unproject,wrap} from './mapdata.js?v=beee14528db2'
const {sin,cos,abs,max,min,floor,hypot,PI}=Math
const clip=(x,a,b)=>min(b,max(a,x)), mix=(a,b,k)=>a+(b-a)*k
function fade(a,b,x){const t=clip((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const tileCache=new Map()
export const terrarium=(r,g,b)=>r*256+g+b/256-32768
async function readTile(z,x,y){
 const n=2**z
 if(y<0||y>=n)return null
 x=(x%n+n)%n
 const key=z+'/'+x+'/'+y
 if(tileCache.has(key)){
   const task=tileCache.get(key)
   tileCache.delete(key);tileCache.set(key,task);return task
 }
 const task=(async()=>{
   const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+key+'.png',{signal:AbortSignal.timeout(20800),credentials:'omit'})
   if(!r.ok)throw Error('Elevation source returned '+r.status)
   const bitmap=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
   try{
     if(bitmap.width!==256||bitmap.height!==256)throw Error('Elevation size')
     const canvas=new OffscreenCanvas(256,256),c=canvas.getContext('2d',{willReadFrequently:true})
     c.drawImage(bitmap,0,0)
     const rgba=c.getImageData(0,0,256,256).data,h=new Float32Array(65536)
     for(let j=0;j<h.length;j++)h[j]=terrarium(rgba[4*j],rgba[4*j+1],rgba[4*j+2])
     return h
   }finally{bitmap.close()}
 })()
 tileCache.set(key,task)
 if(tileCache.size>36)tileCache.delete(tileCache.keys().next().value)
 try{return await task}catch(e){tileCache.delete(key);throw e}
}
export function shifted(lat,lon,dx,dz){
 const [x,y]=project(lat,lon),m=meters(lat)
 const [a,b]=unproject(x+dx/m,y-dz/m)
 return [clip(a,-85,85),wrap(b)]
}
export async function sampleLayer(lat,lon,z,radius,read=readTile){
 const [cx,cy]=project(lat,lon,z),scale=meters(lat,z),r=radius/scale+1/256
 const jobs=[],tiles=new Map()
 for(let x=floor(cx-r);x<=floor(cx+r);x++)for(let y=floor(cy-r);y<=floor(cy+r);y++){
   jobs.push(read(z,x,y).then(t=>{if(t)tiles.set(x+'/'+y,t)}))
 }
 await Promise.allSettled(jobs)
 if(!tiles.size)return null
 function pixel(x,y){
   return tiles.get(floor(x/256)+'/'+floor(y/256))?.[(y&255)*256+(x&255)]
 }
 return (x,north)=>{
   const X=(cx+x/scale)*256-.5,Y=(cy-north/scale)*256-.5
   const a=floor(X),b=floor(Y),u=X-a,v=Y-b
   const h=mix(mix(pixel(a,b),pixel(a+1,b),u),mix(pixel(a,b+1),pixel(a+1,b+1),u),v)
   return Number.isFinite(h)?h:null
 }
}
export async function reliefAt(lat,lon,read=readTile){
 // The local Web Mercator scale changes with latitude. Drop a zoom level
 // toward the poles to keep the number of tiles bounded.
 const bias=min(0,Math.round(Math.log2(cos(lat*PI/180))))
 const layers=await Promise.all([sampleLayer(lat,lon,9+bias,36000,read),sampleLayer(lat,lon,12+bias,4450,read)])
 const [far,near]=layers
 const center=near?.(0,0)??far?.(0,0)
 if(center==null)return null
 const base=max(0,center)
 function height(x,z){
   const r=hypot(x,z),a=far?.(x,z),b=r<4300?near?.(x,z):null
   const h=b==null?a??base:a==null?b:mix(b,a,fade(2600,4250,r))
   return max(0,h)-base
 }
 const snow=clip(4400-abs(lat)*43,1050,4800)
 return lattice(height,base,0,snow)
}
// A stable, ridged landscape for the offline practice locations. Samples
// use global coordinates, so moving the origin preserves the same ridgelines.
function field(x,y,seed){
 const i=floor(x),j=floor(y),a=fade(0,1,x-i),b=fade(0,1,y-j)
 function h(m,n){
   let v=Math.imul(m,60493)^Math.imul(n,19990303)^seed
   v=Math.imul(v^v>>>16,0x7feb352d);v=Math.imul(v^v>>>15,0x846ca68b)
   return ((v^v>>>16)>>>0)/4294967296
 }
 return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)
}
export function invented(kind,seed,ox=0,oz=0){
 const desert=kind==='canyon'
 function height(x,z){
   x+=ox;z+=oz
   const r=hypot(x,z),a=field(x/4200,z/4200,seed)
   let h=0,w=.57
   for(let i=0,period=6700;i<7;i++,period*=.49,w*=.535){
     const v=field(x/period+a*.79,z/period+a*.39,seed+44191*i)
     h+=w*(1-abs(v*2-1))**2
   }
   if(desert){
     const valley=abs(x-300*sin(z*.0018)-180*(a-.5))
     const cliff=fade(.33,.56,h)*.7+fade(.62,.7,h)*.19
     return (.22*h+cliff)*min(920,r*.415)*fade(325,565,valley)+24*h
   }
   const valley=abs(x+400*sin(z*.0008))
   return (h*.93+.08*a)*min(4900,r*(.49+.22*a))*(.48+.55*fade(210,1960,valley))*fade(650,1740,r)
 }
 return lattice(height,desert?1150:1320,desert?2:1,2400)
}
const N=144,R=48
function lattice(height,base,kind,snow){
 const y=new Float32Array((R+1)*N)
 // A flat local stage avoids lifting roads away from actors and footprints.
 // Beyond it the radial spacing grows with distance, with no cracks between levels.
 for(let i=0;i<=R;i++){
   const r=radius(i)
   for(let j=0;j<N;j++){
     const a=j*2*PI/N
     y[i*N+j]=-.16+fade(290,770,r)*(height(r*sin(a),r*cos(a))-r*r/12742000)
   }
 }
 return {y,base,kind,snow}
}
function radius(i){return 249*143**(i/R)}
function packed(nx,ny,nz){
 const k=2046/hypot(nx,ny,nz)
 return Math.round(2048+k*nx)+4096*Math.round(2048+k*nz)
}
export function mountains(land,level=1){
 if(!land)return []
 const {y,base,kind,snow}=land,step=level===0?2:1,verts=[],out=[]
 for(let i=0;i<=R;i++){
   const r=radius(i)
   for(let j=0;j<N;j++){
     const a=j*2*PI/N
     const v=i*N+j,l=max(i-1,0),h=min(R,i+1)
     const radial=(y[h*N+j]-y[l*N+j])/(radius(h)-radius(l))
     const arc=(y[i*N+(j+1)%N]-y[i*N+(j+N-1)%N])/(4*PI*r/N)
     verts.push([r*sin(a),y[v],r*cos(a),packed(-sin(a)*radial-cos(a)*arc,1,-cos(a)*radial+sin(a)*arc)])
   }
 }
 const tri=(a,b,c)=>out.push([a[0],a[1],a[2],20,b[0],b[1],b[2],a[3],c[0],kind,base-snow,kind,c[1],c[2],b[3],c[3]])
 for(let i=0;i<R;i+=step)for(let j=0;j<N;j+=step){
   const a=i*N+j,b=i*N+(j+step)%N,k=step*N
   tri(verts[a],verts[a+k],verts[b+k]);tri(verts[a],verts[b+k],verts[b])
 }
 return out
}
