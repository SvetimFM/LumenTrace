// Elevation in metres, east and north in a local tangent frame. Data stays
// in the map worker. Only a stitched, bounded vertex lattice crosses threads.
import {project,meters,unproject,wrap} from './mapdata.js?v=62d7372f1854'
const {sin,cos,abs,max,min,floor,hypot,PI}=Math
const clip=(x,a,b)=>min(b,max(a,x)), mix=(a,b,k)=>a+(b-a)*k
function fade(a,b,x){const t=clip((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// Shape-preserving Hermite reconstruction. Flat shelves stay flat and an
// extremum cannot overshoot a measured summit or a coastline.
function profile(a,b,c,d,t){
 const dv=c-b
 if(dv===0)return b
 function tangent(x){return x*dv>0?2*x*dv/(x+dv):0}
 return mix(b,c,t*t*(3-2*t))+t*(1-t)*((1-t)*tangent(b-a)-t*tangent(d-c))
}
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
 const [cx,cy]=project(lat,lon,z),scale=meters(lat,z),r=radius/scale+2/256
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
   const row=j=>{
     const left=pixel(a,j),right=pixel(a+1,j)
     if(left==null||right==null)return null
     return profile(pixel(a-1,j)??left,left,right,pixel(a+2,j)??right,u)
   }
   const lo=row(b),hi=row(b+1)
   if(lo==null||hi==null)return null
   return profile(row(b-1)??lo,lo,hi,row(b+2)??hi,v)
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
// Regolith plains, breached impact basins and highlands. Impact centres
// stay 0.34 cell widths from grid edges so a full ejecta lobe fits without
// requiring a second lookup at a cell boundary.
function moonHeight(x,z,seed){
 const clear=fade(48,192,abs(x))
 if(!clear)return 0
 const roll=field(x/1910,z/2220,seed+173)
 const ridges=1-abs(2*field((x+roll*791)/1620,z/1143,seed+2)-1)
 let height=(.08+.37*ridges*ridges)*min(1130,hypot(x,z))*(.18+.82*roll)
 for(let i=0,span=11320;i<5;i++,span*=.395){
   const a=floor(x/span),b=floor(z/span),q=seed+i*187
   const cx=a+.34+.32*field(a,b,q),cz=b+.34+.32*field(a,b,q+11)
   const R=.11+.112*field(a,b,q+17)
   const d=hypot(x/span-cx,z/span-cz)/R
   if(d<1.5){
     const bowl=-.272*(1-fade(.22,.98,d))
     const rim=.113*(1-fade(.87,1.5,d))*fade(.62,1,d)
     const peak=i<3?.11*(1-fade(0,.23,d)):0
     height+=span*R*(bowl+rim+peak)
   }
 }
 const rubble=field(x/98,z/111,seed+1411)
 return clear*(max(0,height)+12*rubble*rubble+31*field(x/312,z/321,seed+9))
}
// These samples use absolute field coordinates. Warped folding and drainage
// across octave boundaries avoid repeated rows of isolated noise peaks.
export function landscapeHeight(kind,seed,x,z){
 if(kind==='orbit')return moonHeight(x,z,seed)
 const r=hypot(x,z),a=field(x/4200,z/4200,seed)
 const ux=x+530*(field(x/1620,z/1620,seed+8201)-.5)+126*(field(x/467,z/467,seed+6789)-.5)
 const uz=z+476*(field(x/1290,z/1290,seed+2203)-.5)
 let h=0,w=.57,mask=1
 for(let i=0,period=6700;i<8;i++,period*=.49,w*=.558){
   const v=field(ux/period+a*.79,uz/period+a*.39,seed+44191*i)
   // Smooth the crest of alpine folds and taper short wavelengths before
   // relief amplification. A raw multiplicative octave chain can produce
   // kilometre-high flutes only a few dozen metres wide.
   const crest=abs(v*2-1)
   const ridge=kind==='alpine'?(1.02-Math.sqrt(crest*crest+.0064))**2:(1-crest)**2
   h+=w*ridge*mask*(kind==='alpine'&&i>1?.72**(i-1):1)
   mask=.38+.62*min(1,ridge*2.2)
 }
 // Branching cuts are narrow on a divide, widening as they join the
 // alluvial fan. Keep these bands in global coordinates across patch loads.
 const fold=field((ux+z*.14)/281,(uz-x*.18)/399,seed+547)
 const rill=abs(field((ux+82*fold)/536,(uz+41*fold)/655,seed+25401)-.5)
 const tributary=abs(field((ux+26*fold)/163,(uz-29*fold)/296,seed+1831)-.5)
 const fissure=(1-fade(.005,.069,rill))+.48*(1-fade(.009,.124,tributary))
 const scree=field((x+.48*z)/77,(z-.48*x)/94,seed+818)
 if(kind==='canyon'){
   const valley=abs(x-300*sin(z*.0018)-180*(a-.5)+.24*(ux-x))
   const ledge=fade(.25,.48,h)*.62+fade(.52,.64,h)*.21
   const walls=min(950,r*.51)*fade(95,310,valley)*(ledge+.27*h)
   // Unequal layers of sediment make stronger units stand proud of soft beds.
   const tilt=38*sin(z*.0031)+21*cos(x*.0019)
   const bed=(walls+tilt)*.014
   const bench=fade(.32,.63,bed-floor(bed))-(bed-floor(bed))
   const channel=fade(80,276,valley)*fade(50,380,r)
   const weathered=walls*(1-.12*fissure)+bench*38*fade(15,100,walls)
   const spire=fade(.47,.76,fold)*fade(.33,.56,h)*min(137,.16*r)
   return 24*h+max(0,weathered+channel*(spire+26*scree*scree-13*fissure))
 }
 const valley=abs(x+400*sin(z*.0008)+.63*(ux-x))
 const spurs=.65+.5*fade(230,1830,valley)
 const relief=(h*.95+.073*a)*min(4990,r*(.65+.29*a))*spurs
 const arete=(.24+.76*fade(.18,.68,h))*(.6+.4*fold)
 const ice=relief*1.101-min(70,.09*relief)*arete*fissure
 const rock=min(74,r*.044)*(scree-.57)+fade(400,1020,r)*62*(fold-.48)
 return max(0,ice+rock)*fade(314,1080,r)
}
export function invented(kind,seed,ox=0,oz=0){
 const desert=kind==='canyon',space=kind==='orbit'
 const land=lattice((x,z)=>landscapeHeight(kind,seed,x+ox,z+oz),space?0:desert?1150:1320,space?3:desert?2:1,2400)
 return {...land,terrain:kind,seed,ox,oz}
}
const N=144,R=48
function surfacePoint(h,r,kind){
 const stage=fade(290,kind===3?560:kind?490:770,r)
 return -.16+stage*(h-r*r/(kind===3?3664000:12742000))
}
function lattice(height,base,kind,snow){
 const y=new Float32Array((2*R+1)*2*N)
 // These extra samples cost no additional map tile requests. Only the
 // vertices selected by the error metric reach the traversal buffer.
 for(let i=0;i<=2*R;i++){
   const r=radius(i/2)
   for(let j=0;j<2*N;j++){
     const a=j*PI/N
     y[i*2*N+j]=surfacePoint(height(r*sin(a),r*cos(a)),r,kind)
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
// Reallocate fixed angular columns rather than refining the full sphere.
// Each camera sector keeps the same set of front-facing sample positions as
// its neighbour. The back half still traces shadows and secondary rays.
// 2x within ±45° for wide lenses, 4x within ±15° for telephoto.
function angularMesh(land,src,view,level){
 const W=N*2,H=2*R,angles=[]
 if(level&&Number.isFinite(view?.sector)){
   const central=view.sector*W/24,tele=view.pixels>=2048
   for(let j=-W/2;j<W/2;){
     angles.push((W+central+j)%W)
     const angle=abs(j+.125)
     j+=tele?(angle<12?.25:angle<24?.5:angle<48?1:2)
       :(angle<36?.5:angle<72?1:2)
   }
 }else for(let j=0;j<W;j++)angles.push(j)
 const dirs=angles.map(k=>[sin(k*PI/N),cos(k*PI/N)])
 if(angles[0]===0&&angles[1]===1&&land.kind!==1)return {y:src,dirs}
 const y=new Float32Array(angles.length*(H+1))
 for(let i=0;i<=H;i++){
   const r=radius(i*.5)
   for(let j=0;j<angles.length;j++){
     const k=angles[j],m=floor(k),p=i*W
     let v=src[p+m]
     if(k!==m){
       if(land.terrain){
         const x=r*dirs[j][0]+land.ox,z=r*dirs[j][1]+land.oz
         v=surfacePoint(landscapeHeight(land.terrain,land.seed,x,z),r,land.kind)
       }else v=profile(src[p+(m+W-1)%W],v,src[p+(m+1)%W],src[p+(m+2)%W],k-m)
     }
     y[i*angles.length+j]=v
   }
 }
 // The longer radial edges on the outer rings can alias narrow spurs
 // into bright isolated triangles. Blend only the synthetic alpine grid.
 if(land.kind===1){
   const filtered=y.slice()
   for(let i=1;i<H;i++)for(let j=0;j<W;j++){
     const k=i*W+j
     const r=.5*(y[k-W]+y[k+W])
     const t=.5*(y[i*W+(j+W-1)%W]+y[i*W+(j+1)%W])
     filtered[k]=.739*y[k]+.10*r+.161*t
   }
   return {y:filtered,dirs}
 }
 return {y,dirs}
}
// Approximate the lagged temperate snow line, lowering it by up to
// 1.3 km in late winter. The baseline is near summer solstice. This is
// synthetic snow cover, independent of measured topographic elevation.
export function seasonalRelief(land,date,latitude){
 if(!land||land.kind>1||!date||!Number.isFinite(latitude))return land
 const stamp=Date.parse(date+'T00:00Z')
 if(!Number.isFinite(stamp))return land
 const year=new Date(stamp).getUTCFullYear()
 const start=Date.UTC(year,0,1)
 const phase=(stamp-start)/(Date.UTC(year+1,0,1)-start)+(latitude<0?.5:0)
 const cooling=.5+.5*cos(2*PI*(phase-.104))
 const snow=max(50,land.snow-1290*fade(14,54,abs(latitude))*cooling)
 return {...land,snow}
}
export function mountains(land,level=1,view=null,limit=21600){
 if(!land)return []
 const {base,kind,snow}=land,step=level===0?4:2,verts=[],out=[]
 if(kind===3)limit=min(limit,18000)
 const src=land.y.length===(R+1)*N?expand(land.y):land.y
 const {y,dirs}=angularMesh(land,src,view,level),W=dirs.length,H=2*R
 const radii=Array.from({length:H+1},(_,i)=>radius(i*.5))
 const look=Number.isFinite(view?.sector)?view.sector*PI/12:null
 const facing=dirs.map(([s,c])=>look==null?1:.075+.925*fade(.04,.84,s*sin(look)+c*cos(look)))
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
     const error=facing[id%W]*delta*view.pixels/Math.sqrt(1+x*x+h*h+z*z)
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
   const next=(j+1)%W,prev=(j+W-1)%W
   const span=(dirs[next][0]-dirs[prev][0])*c-(dirs[next][1]-dirs[prev][1])*s
   const arc=(y[i*W+next]-y[i*W+prev])/(r*span)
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
