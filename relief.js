// Elevation in metres, east and north in a local tangent frame. Data stays
// in the map worker. Only a stitched, bounded vertex lattice crosses threads.
import {half,n,step} from './ground.js?v=a24778a34563'
import {project,meters,unproject,wrap} from './mapdata.js?v=a24778a34563'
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
 const land=lattice(height,base,0,snow)
 // Preserve the actual near-field samples. No extra tile fetches.
 land.local=Float32Array.from({length:n*n},(_,i)=>height((i%n-half)*step,(floor(i/n)-half)*step))
 return land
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
 const fold=field((ux+z*.14)/281,(uz-x*.18)/399,seed+547)
 const rill=abs(field((ux+82*fold)/536,(uz+41*fold)/655,seed+25401)-.5)
 const tributary=abs(field((ux+26*fold)/163,(uz-29*fold)/296,seed+1831)-.5)
 const fissure=(1-fade(.005,.069,rill))+.48*(1-fade(.009,.124,tributary))
 const scree=field((x+.48*z)/77,(z-.48*x)/94,seed+818)
 if(kind==='canyon'){
   // A trunk channel and oblique tributaries cut the same stack of
   // beds. Soft layers weather back from the lip of each resistant ledge.
   const bend=295*sin(z*.00157)+117*(a-.5)-.32*(ux-x)
   const channel=abs(x-bend-(fold-.5)*48)
   const side=abs(uz-1390*sin(.00119*ux)-1470-318*(a-.5))
   const wash=abs(ux-.55*uz+392*cos(z*.0033)-660)
   const gully=abs(.89*ux-.74*uz+74*sin(z*.0068)+36*(scree-.5))
   const toe=min(channel-101,.68*side-47,wash-51,gully+22)
   const reach=toe-39*fissure+32*(scree-.5)
   const rock=field((ux+z*.22)/690,(uz-.22*x)/800,seed+312)
   const bench=reach+146*(rock-.49)
   const shoulder=fade(-80,137,reach)*.18+fade(80,141,reach)*.23
   const bluff=fade(146,238,bench)*.105+fade(214,263,bench)*.296
   const cap=fade(273,349,bench+52*(fold-.48))*.189
   const ribs=fade(.45,.70,rock+.33*(fold-.5))
   const strata=(shoulder+bluff+cap*(.65+ribs*.45))*(.72+.23*a+.23*rock)
   const apron=.62*min(r,740)+.38*min(r,860)
   const plate=fade(870,1410,r+148*(fold-.5))*.54+fade(1690,2290,r+215*(rock-.5))*.46
   const relief=strata*(.30+.115*a)*(.98*apron+1520*plate)
   const tilt=24*sin(z*.0027)+15*cos(x*.0019)
   const bed=(relief+tilt)*.014
   const ledge=(fade(.32,.67,bed-floor(bed))-(bed-floor(bed)))*36
   return max(0,relief+fade(13,104,relief)*(ledge+23*(fold-.5)-21*fissure)+7*scree*scree)
 }
 let h=0,w=.57,mask=1
 for(let i=0,period=6700;i<6;i++,period*=.49,w*=.558){
   const v=field(ux/period+a*.79,uz/period+a*.39,seed+44191*i)
   const crest=abs(v*2-1),ridge=(1.02-Math.sqrt(crest*crest+.0064))**2
   h+=w*ridge*mask*(i>1?.72**(i-1):1)
   mask=.38+.62*min(1,ridge*2.2)
 }
 // Ranges and valleys without the pass and the summit of the invented Alps.
 if(kind==='country'){const rise=2900*(h*.95+.073*a);return rise+82*(scree-.57)+82*(fold-.48)-min(65,.09*rise)*fissure}
 const valley=abs(x+400*sin(z*.0008)+.63*(ux-x))
 const spurs=.53+.45*fade(230,1830,valley)
 const relief=(h*.95+.073*a)*min(4130,r*(.62+.26*a))*spurs
 const rock=min(82,r*.046)*(scree-.57)+fade(400,1020,r)*82*(fold-.48)
 // Lower the outlying range beyond the watershed. Narrow gullies in
 // that range fade as they fall below the coarse radial sampling rate.
 const far=fade(5500,9300,r)
 const base=relief*(1-.235*far)+(rock-min(65,.09*relief)*fissure)*(1-.74*far)
 // Approximate glacial horns with intersecting shoulders. An
 // anisotropic cross-section forms a long divide and shorter buttresses.
 let ridge=0
 if(z>0&&z<9200&&abs(x)<6400){
   const dx=x-380-1400*field(0,0,seed+107)+.37*(ux-x)
   const dz=z-3910-920*field(0,0,seed+19)+.24*(uz-z)
   const cross=dz-.34*dx-120*sin(dx*.0038)
   const summit=1860+450*field(0,0,seed+220)
   const groove=abs(field((dx-.24*dz)/317,dz/728,seed+501)-.5)
   const run=abs(field((dx+.16*dz)/124,dz/443,seed+65)-.5)
   // Steepen the headwall below the divide. Where adjacent basins have
   // cut into the wall they leave a projecting spur between them. The
   // fine ribs run down those same spurs toward the gentler apron.
   const divide=max(.68*abs(dx),.87*abs(cross),.48*abs(dx)+.73*abs(cross))
   const basin=abs(field((dx-.42*dz)/428,dz/1260,seed+230)-.48)
   const shoulder=divide+242*(.5-fade(.029,.28,basin))+76*(fold-.5)
   const wall=fade(72,488,shoulder)*(1-fade(515,1470,divide))
   const ribs=155*fade(.035,.24,groove)+88*fade(.036,.29,run)
   ridge=summit-.91*divide-312*wall
      +ribs-115+108*(fold-.5)+76*(scree-.46)-79*fissure
 }
 return max(0,base,ridge)*fade(314,1080,r)
}
export function invented(kind,seed,ox=0,oz=0){
 const desert=kind==='canyon',space=kind==='orbit'
 const land=lattice((x,z)=>landscapeHeight(kind,seed,x+ox,z+oz),space?0:desert?1150:1320,space?3:desert?2:1,2400)
 return {...land,terrain:kind,seed,ox,oz}
}
// A real country without its map. The globe's map knows how it rises over tens of
// kilometres and how rough it is between (landAround() in earth-survey.js). Hills
// smaller than that are invented, as high as they are in such a country: a plain
// stays a plain. The numbers are the mean and the standard deviation of
// landscapeHeight() in metres, within 34 km.
const hills=[1415,558]
// A smooth surface through the cells of a grid around the origin.
function between(values,{side,step},x,z){
 const u=clip(x/step+(side-1)/2,1,side-2.001),v=clip(z/step+(side-1)/2,1,side-2.001),i=floor(u),j=floor(v)
 const weights=t=>[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3],a=weights(u-i),b=weights(v-j)
 let sum=0
 for(let n=0;n<4;n++)for(let m=0;m<4;m++)sum+=a[m]*b[n]*values[i-1+m+(j-1+n)*side]
 return sum/36
}
function countryHeight({seed,country},x,z,wet,afloat){
 const r=hypot(x,z),own=(landscapeHeight('country',seed,x,z)-hills[0])/hills[1]
 // At the end of the mesh all of it is as high as the planet again.
 const h=(between(country.heights,country,x,z)+between(country.rough,country,x,z)*own)*fade(314,afloat?700:3000,r)*(1-fade(26000,34500,r))
 // By the sea nothing lies below the pin, whose own height nobody knows, and the land
 // rises from the shore.
 return country.coast?max(3*fade(314,1080,r),h*(1-fade(.1,.5,wet))):h
}
// shareOfLand(x,z) is one half on the coast. If it does not know the lakes, country.water
// has their share. shore keeps how much of each point is water, so that its line can be
// found between the points, and wet says what is. What the pin stands or floats on
// reaches as far as its lattice.
export function countryside(terrain,seed,ox,oz,country,lat,shareOfLand,afloat=false){
 const land={terrain,seed,ox,oz,country:{...country}},kind=terrain==='canyon'?2:1
 const shore=new Float32Array((2*R+1)*2*N)
 for(let i=0,k=0;i<=2*R;i++){
   const r=radius(i/2),near=fade(330,700,r)
   for(let j=0;j<2*N;j++,k++){
     const a=j*PI/N,x=r*sin(a)+ox,z=r*cos(a)+oz
     shore[k]=afloat*(1-near)+near*max(1-shareOfLand(x,z),country.water?between(country.water,country,x,z):0)
   }
 }
 const wet=Uint8Array.from(shore,v=>+(v>.5))
 land.country.coast=wet.includes(1)
 return {...lattice((x,z,k)=>countryHeight(land,x+ox,z+oz,shore[k],afloat),country.base,kind,clip(4400-abs(lat)*43,1050,4800),wet,0),...land,...land.country.coast?{wet,shore}:{}}
}
const N=144,R=48
function surfacePoint(h,r,kind){
 const stage=kind?fade(290,kind===3?560:490,r):1
 return -.16+stage*(h-r*r/(kind===3?3664000:12742000))
}
export const waterline=(x,z)=>surfacePoint(0,hypot(x,z),1)
// rings: the scene that the rings are made for. A country has none.
function lattice(height,base,kind,snow,wet,rings=kind){
 const y=new Float32Array((2*R+1)*2*N)
 // These extra samples cost no additional map tile requests. Only the
 // vertices selected by the error metric reach the traversal buffer.
 for(let i=0;i<=2*R;i++){
   const r=radius(i/2,rings)
   for(let j=0;j<2*N;j++){
     const a=j*PI/N
     y[i*2*N+j]=surfacePoint(wet?.[i*2*N+j]?0:height(r*sin(a),r*cos(a),i*2*N+j),r,kind)
   }
 }
 return {y,base,kind,snow}
}
// Concentrate the available rings on the glacial massif. A log grid
// alone leaves 200–300 m between adjacent samples at the visible crest,
// several times the width of a rib. Keep mapped DEMs on their native grid.
const midRadius=249*143**.5
function radius(i,kind){
 if(kind===1){
   const j=2*i
   if(j<=R)return 249+(midRadius-249)*(j/R)**1.27
   const end=R+28,linear=midRadius+86*(j-R)
   if(j<=end)return linear
   const f=(j-end)/(2*R-end)
   return linear+(249*143-midRadius-86*R)*f**3
 }
 return 249*143**(i/R)
}
export function packSlope(nx,ny,nz){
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
 if(angles[0]===0&&angles[1]===1&&land.kind!==1&&land.kind!==2)return {y:src,dirs}
 // Under water where the columns on both sides are. The sea is flat.
 const wet=land.wet&&Uint8Array.from({length:angles.length*(H+1)},(_,n)=>{
   const i=floor(n/angles.length)*W,k=angles[n%angles.length]
   return land.wet[i+floor(k)]&land.wet[i+Math.ceil(k)%W]
 })
 const y=new Float32Array(angles.length*(H+1))
 for(let i=0;i<=H;i++){
   const r=radius(i*.5,land.country?0:land.kind)
   for(let j=0;j<angles.length;j++){
     const k=angles[j],m=floor(k),p=i*W
     let v=src[p+m]
     if(k!==m){
       if(land.terrain&&!land.country){
         const x=r*dirs[j][0]+land.ox,z=r*dirs[j][1]+land.oz
         v=surfacePoint(landscapeHeight(land.terrain,land.seed,x,z),r,land.kind)
       }else v=profile(src[p+(m+W-1)%W],v,src[p+(m+1)%W],src[p+(m+2)%W],k-m)
     }
     y[i*angles.length+j]=wet?.[i*angles.length+j]?surfacePoint(0,r,land.kind):v
   }
 }
 // The longer radial edges on the outer rings can alias narrow spurs
 // into bright isolated triangles. Leave surveyed heights alone.
 if(land.kind===1||land.kind===2){
   const filtered=y.slice()
   for(let i=1;i<H;i++)for(let j=0;j<W;j++){
     const k=i*W+j
     const r=.5*(y[k-W]+y[k+W])
     const t=.5*(y[i*W+(j+W-1)%W]+y[i*W+(j+1)%W])
     // Suppress isolated spikes above a cliff lip without rounding
     // every step in the sandstone profile.
     filtered[k]=land.kind===1?.739*y[k]+.10*r+.161*t:
       mix(y[k],.48*r+.52*t,.095+.43*fade(19,109,y[k]-max(r,t)))
   }
   return {y:filtered,dirs,wet}
 }
 return {y,dirs,wet}
}
// Approximate the lagged temperate snow line, lowering it by up to
// 1.3 km in late winter. The baseline is near summer solstice. This is
// synthetic snow cover, independent of measured topographic elevation.
export function seasonalRelief(land,date,latitude){
 if(!land||land.kind>1||!date||!Number.isFinite(latitude)||!Number.isFinite(Date.parse(date+'T00:00Z')))return land
 return {...land,snow:max(50,land.snow-snowDrop(date,latitude))}
}
// How many metres the season lowers the edge of the snow.
export function snowDrop(date,latitude){
 const stamp=Date.parse(date+'T00:00Z')
 if(!Number.isFinite(stamp)||!Number.isFinite(latitude))return 0
 const year=new Date(stamp).getUTCFullYear()
 const start=Date.UTC(year,0,1)
 const phase=(stamp-start)/(Date.UTC(year+1,0,1)-start)+(latitude<0?.5:0)
 const cooling=.5+.5*cos(2*PI*(phase-.104))
 return 1290*fade(14,54,abs(latitude))*cooling
}
export function mountains(land,level=1,view=null,limit=21600){
 if(!land)return []
 const {base,kind,snow}=land,step=level===0?4:2,verts=[],out=[]
 if(kind===3)limit=min(limit,18000)
 const src=land.y.length===(R+1)*N?expand(land.y):land.y
 const {y,dirs,wet}=angularMesh(land,src,view,level),W=dirs.length,H=2*R
 const radii=Array.from({length:H+1},(_,i)=>radius(i*.5,land.country?0:kind))
 const look=Number.isFinite(view?.sector)?view.sector*PI/12:null
 const facing=dirs.map(([s,c])=>look==null?1:.075+.925*fade(.04,.84,s*sin(look)+c*cos(look)))
 // Preserve the ridge or canyon lip running through a quad. Use the
 // more accurate diagonal for both the edge error and its two triangles.
 const flip=new Uint8Array(y.length)
 if(kind!==3)for(let i=0;i<H;i+=step){
   const t=(radii[i+step/2]-radii[i])/(radii[i+step]-radii[i])
   for(let j=0;j<W;j+=step){
     const a=i*W+j,b=i*W+(j+step)%W,k=step*W
     const h=y[a+step/2+k/2]
     if(abs(h-mix(y[a],y[b+k],t))>abs(h-mix(y[b],y[a+k],t)))flip[a]=1
   }
 }
 // Every shared edge has one unique midpoint index, including the seam at
 // angle zero. Both incident triangles use the same splitting decision.
 const split=new Uint8Array(y.length)
 const half=step/2
 if(view&&limit>2*W*H/(step*step)){
   const ranking=[],scores=new Float32Array(y.length)
   // Downweight samples behind higher ridges. Full geometry remains
   // available for shadow, reflection and high-angle flight. Allow extra
   // parallax for cameras walking off the centre of the elevation patch.
   const visibility=new Float32Array(y.length),crest=new Float32Array(W)
   const eye=view.altitude||0,shift=hypot(view.x,view.z)
   crest.fill(-Infinity)
   for(let i=0;i<=H;i++){
     const r=radii[i],buffer=.056+shift/r
     for(let j=0;j<W;j++){
       const id=i*W+j,slope=(y[id]-eye)/r
       visibility[id]=.19+.81*fade(-buffer,-.008,slope-crest[j])
       crest[j]=max(crest[j],slope)
     }
   }
   function candidate(id,a,b){
     const row=floor(id/W),r=radii[row],dir=dirs[id%W]
     const x=r*dir[0]-view.x,z=r*dir[1]-view.z,h=y[id]-(view.altitude||0)
     const t=floor(a/W)===floor(b/W)?.5:(r-radii[floor(a/W)])/(radii[floor(b/W)]-radii[floor(a/W)])
     const delta=abs(y[id]-mix(y[a],y[b],t))
     // Subpixel residuals seldom improve the horizon. Quantised camera cells
     // retain the same triangulation across adjacent walking frames.
     const error=visibility[id]*facing[id%W]*delta*view.pixels/Math.sqrt(1+x*x+h*h+z*z)
     if(error>.44){scores[id]=error;ranking.push(id)}
   }
   for(let i=0;i<=H;i+=step)for(let j=0;j<W;j+=step){
     const a=i*W+j,b=i*W+(j+step)%W,k=step*W,m=a+half
     candidate(m,a,b)
     if(i===H)continue
     candidate(a+k/2,a,a+k)
     if(flip[a])candidate(m+k/2,b,a+k)
     else candidate(m+k/2,a,b+k)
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
   let nx=-s*radial-c*arc,nz=-c*radial+s*arc
   if(land.terrain==='alpine'&&r<10000&&y[id]>265){
     // The visible flanks of a gully can meet between two rings. Estimate
     // the local tangent over a triangle a fraction of a ring wide. Keep
     // the coarse normal for flat meadows and for the distant haze.
     const x=r*s+land.ox,z=r*c+land.oz,d=8+.001*r
     const right=landscapeHeight('alpine',land.seed,x+d,z)
     const back=landscapeHeight('alpine',land.seed,x-.5*d,z+.8660254*d)
     const front=landscapeHeight('alpine',land.seed,x-.5*d,z-.8660254*d)
     const local=.98*fade(265,905,y[id])*(1-fade(5600,10000,r))
     nx=mix(nx,(.5*(front+back)-right)/(1.5*d),local)
     nz=mix(nz,(front-back)/(1.7320508*d),local)
   }
   return verts[id]=[r*s,y[id],r*c,packSlope(nx,1,nz)]
 }
 function tri(i,j,k){
   // The planet's own sea shows where there is no land.
   if(wet?.[i]&wet?.[j]&wet?.[k])return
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
   if(flip[a]){
     refine(a,a+k,b,a+k/2,m+k/2,m)
     refine(a+k,b+k,b,m+k,b+k/2,m+k/2)
   }else{
     refine(a,a+k,b+k,a+k/2,m+k,m+k/2)
     refine(a,b+k,b,m+k/2,b+k/2,m)
   }
 }
 return out
}
