// Elevation in metres, east and north in a local tangent frame. Data stays
// in the map worker. Only a stitched, bounded vertex lattice crosses threads.
import {project,meters,unproject,wrap} from './mapdata.js?v=71b3b94dfedf'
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
// These samples use absolute field coordinates. Warped folding and drainage
// across octave boundaries avoid repeated rows of isolated noise peaks.
export function landscapeHeight(kind,seed,x,z){
 const r=hypot(x,z),a=field(x/4200,z/4200,seed)
 const ux=x+530*(field(x/1620,z/1620,seed+8201)-.5)+126*(field(x/467,z/467,seed+6789)-.5)
 const uz=z+476*(field(x/1290,z/1290,seed+2203)-.5)
 let h=0,w=.57,mask=1
 for(let i=0,period=6700;i<8;i++,period*=.49,w*=.558){
   const v=field(ux/period+a*.79,uz/period+a*.39,seed+44191*i)
   const ridge=(1-abs(v*2-1))**2
   h+=w*ridge*mask
   mask=.38+.62*min(1,ridge*2.2)
 }
 if(kind==='canyon'){
   const valley=abs(x-300*sin(z*.0018)-180*(a-.5)+.24*(ux-x))
   const ledge=fade(.25,.48,h)*.62+fade(.52,.64,h)*.21
   const walls=min(950,r*.51)*fade(95,310,valley)*(ledge+.27*h)
   // Unequal layers of sediment make stronger units stand proud of soft beds.
   const tilt=38*sin(z*.0031)+21*cos(x*.0019)
   const bed=(walls+tilt)*.014
   const bench=fade(.32,.63,bed-floor(bed))-(bed-floor(bed))
   return 24*h+walls+bench*49*fade(15,100,walls)
 }
 const valley=abs(x+400*sin(z*.0008)+.63*(ux-x))
 const spurs=.65+.5*fade(230,1830,valley)
 const relief=(h*.95+.073*a)*min(4990,r*(.65+.29*a))*spurs
 const rill=abs(.5-field(ux/324,uz/591,seed+25401))
 return max(0,relief*(.924+.094*fade(.016,.22,rill)))*fade(314,1080,r)
}
export function invented(kind,seed,ox=0,oz=0){
 const desert=kind==='canyon'
 return lattice((x,z)=>landscapeHeight(kind,seed,x+ox,z+oz),desert?1150:1320,desert?2:1,2400)
}
const N=144,R=48
function lattice(height,base,kind,snow){
 const y=new Float32Array((2*R+1)*2*N)
 // These extra samples cost no additional map tile requests. Only the
 // vertices selected by the error metric reach the traversal buffer.
 for(let i=0;i<=2*R;i++){
   const r=radius(i/2),stage=fade(290,kind?490:770,r)
   for(let j=0;j<2*N;j++){
     const a=j*PI/N
     y[i*2*N+j]=-.16+stage*(height(r*sin(a),r*cos(a))-r*r/12742000)
   }
 }
 return {y,base,kind,snow}
}
function radius(i){return 249*143**(i/R)}
function packed(nx,ny,nz){
 const k=2046/hypot(nx,ny,nz)
 return Math.round(2048+k*nx)+4096*Math.round(2048+k*nz)
}
// Bundled DEMs contain the original 144×49 polar grid. Reconstruct
// in-between samples with a bounded cubic that cannot overshoot its endpoints.
function expand(src){
 const W=2*N,y=new Float32Array((2*R+1)*W)
 const midpoint=(a,b,c,d)=>clip((9*(b+c)-a-d)/16,min(b,c),max(b,c))
 for(let i=0;i<=R;i++)for(let j=0;j<N;j++){
   const k=i*2*W+j*2,p=i*N
   y[k]=src[p+j]
   y[k+1]=midpoint(src[p+(j+N-1)%N],src[p+j],src[p+(j+1)%N],src[p+(j+2)%N])
 }
 for(let i=1;i<2*R;i+=2)for(let j=0;j<W;j++){
   const k=i*W+j
   y[k]=midpoint(y[max(0,i-3)*W+j],y[k-W],y[k+W],y[min(2*R,i+3)*W+j])
 }
 return y
}
export function mountains(land,level=1,view=null,limit=21600){
 if(!land)return []
 const {base,kind,snow}=land,step=level===0?4:2,verts=[],out=[]
 const y=land.y.length===(R+1)*N?expand(land.y):land.y,W=2*N,H=2*R
 const radii=Array.from({length:H+1},(_,i)=>radius(i*.5))
 const dirs=Array.from({length:W},(_,i)=>[sin(i*PI/N),cos(i*PI/N)])
 // Every shared edge has one unique midpoint index, including the seam at
 // angle zero. Both incident triangles use the same splitting decision.
 const split=new Uint8Array(y.length)
 const half=step/2
 if(view&&limit>2*W*H/(step*step)){
   const ranking=[],scores=new Float32Array(y.length)
   function candidate(id,a,b){
     const row=floor(id/W),r=radii[row],dir=dirs[id%W]
     const x=r*dir[0]-view.x,z=r*dir[1]-view.z,h=y[id]-(view.altitude||0)
     const t=floor(a/W)===floor(b/W)?.5:(r-radii[floor(a/W)])/(radii[floor(b/W)]-radii[floor(a/W)])
     const delta=abs(y[id]-mix(y[a],y[b],t))
     // Subpixel residuals seldom improve the horizon. Quantised camera cells
     // retain the same triangulation across adjacent walking frames.
     const error=delta*view.pixels/Math.sqrt(1+x*x+h*h+z*z)
     if(error>.44){scores[id]=error;ranking.push(id)}
   }
   for(let i=0;i<=H;i+=step)for(let j=0;j<W;j+=step){
     const a=i*W+j,b=i*W+(j+step)%W,k=step*W,m=a+half
     candidate(m,a,b)
     if(i===H)continue
     candidate(a+k/2,a,a+k)
     candidate(m+k/2,a,b+k)
   }
   ranking.sort((a,b)=>scores[b]-scores[a])
   let budget=limit-2*W*H/(step*step)
   for(const id of ranking){
     if(budget<2)break
     split[id]=1;budget-=id<W||id>=H*W?1:2
   }
 }
 function vertex(id){
   if(verts[id])return verts[id]
   const i=floor(id/W),j=id%W,r=radii[i],l=max(i-1,0),h=min(H,i+1)
   const [s,c]=dirs[j]
   const radial=(y[h*W+j]-y[l*W+j])/(radii[h]-radii[l])
   const arc=(y[i*W+(j+1)%W]-y[i*W+(j+W-1)%W])/(4*PI*r/W)
   return verts[id]=[r*s,y[id],r*c,packed(-s*radial-c*arc,1,-c*radial+s*arc)]
 }
 function tri(i,j,k){
   const a=vertex(i),b=vertex(j),c=vertex(k)
   out.push([a[0],a[1],a[2],20,b[0],b[1],b[2],a[3],c[0],kind,base-snow,kind,c[1],c[2],b[3],c[3]])
 }
 function refine(a,b,c,p,q,r){
   const x=split[p],y=split[q],z=split[r]
   if(x&&y&&z){
     tri(a,p,r);tri(p,b,q);tri(r,q,c);tri(p,q,r)
   }else if(x&&y){tri(p,b,q);tri(a,p,q);tri(a,q,c)}
   else if(y&&z){tri(q,c,r);tri(b,q,r);tri(b,r,a)}
   else if(z&&x){tri(r,a,p);tri(c,r,p);tri(c,p,b)}
   else if(x){tri(a,p,c);tri(p,b,c)}
   else if(y){tri(b,q,a);tri(q,c,a)}
   else if(z){tri(c,r,b);tri(r,a,b)}
   else tri(a,b,c)
 }
 for(let i=0;i<H;i+=step)for(let j=0;j<W;j+=step){
   const a=i*W+j,b=i*W+(j+step)%W,k=step*W,m=a+half
   refine(a,a+k,b+k,a+k/2,m+k,m+k/2)
   refine(a,b+k,b,m+k/2,b+k/2,m)
 }
 return out
}
