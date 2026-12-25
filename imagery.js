// The ground around a place as the Sentinel-2 satellites measure it: surface
// reflectance at 10 m, corrected for the atmosphere, of all land on Earth.
// The archive is a public bucket of cloud optimised GeoTIFFs. A few tiles of
// a file, asked for by their byte ranges, are enough for one place.
//
// A page reads the clearest days of a pin with this file (dist/satellite.js), and
// optics/surroundings.mjs bakes the median of many for the built-in places.
import {tangent} from './surroundings.js?v=21db25e10399'
const {sin,cos,atan2,sinh,asinh,atanh,cosh,sqrt,floor,ceil,min,max,round,PI}=Math
const rad=PI/180,R=6371000

// WGS 84 to Universal Transverse Mercator. Krüger's series to the third order
// of n is good to a tenth of a millimetre inside a zone.
const a=6378137,f=1/298.257223563,n=f/(2-f),e=sqrt(f*(2-f))
const A=a/(1+n)*(1+n*n/4+n**4/64)
const alpha=[n/2-2/3*n*n+5/16*n**3,13/48*n*n-3/5*n**3,61/240*n**3]
export function utm(lat,lon,epsg){
 const zone=epsg%100,south=floor(epsg/100)===327,l=(lon-(zone*6-183))*rad,s=sin(lat*rad)
 const t=sinh(atanh(s)-e*atanh(e*s)),x=atan2(t,cos(l)),y=asinh(sin(l)/sqrt(t*t+cos(l)**2))
 let north=x,east=y
 alpha.forEach((k,i)=>{const j=2*(i+1);north+=k*sin(j*x)*cosh(j*y);east+=k*cos(j*x)*sinh(j*y)})
 return [500000+.9996*A*east,(south?1e7:0)+.9996*A*north]
}

// --- One file ---
const bytes={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8,16:8}
const read={1:(v,o)=>v.getUint8(o),3:(v,o)=>v.getUint16(o,true),4:(v,o)=>v.getUint32(o,true),
 12:(v,o)=>v.getFloat64(o,true),16:(v,o)=>Number(v.getBigUint64(o,true))}
// Every request goes through get(url,first,last), which resolves to a Uint8Array.
export async function openImage(url,get){
 let head,view
 const until=async n=>{head=await get(url,0,n-1);view=new DataView(head.buffer,head.byteOffset,head.byteLength)}
 // All that describes these files lies in their first kilobytes.
 await until(16384)
 if(head.length<8||view.getUint16(0)!==0x4949||view.getUint16(2,true)!==42)throw Error('Not a GeoTIFF: '+url)
 const levels=[]
 for(let at=view.getUint32(4,true);at;){
   if(at+2>head.length||at+6+12*view.getUint16(at,true)>head.length)await until(at+65536)
   const count=view.getUint16(at,true),tags={}
   for(let i=0;i<count;i++){
     const p=at+2+12*i,tag=view.getUint16(p,true),type=view.getUint16(p+2,true),many=view.getUint32(p+4,true)
     if(!read[type])continue
     const size=bytes[type]*many
     let from=p+8,source=view
     if(size>4){
       from=view.getUint32(p+8,true)
       if(from+size>head.length){const part=await get(url,from,from+size-1);source=new DataView(part.buffer,part.byteOffset,part.byteLength);from=0}
     }
     tags[tag]=Array.from({length:many},(_,k)=>read[type](source,from+k*bytes[type]))
   }
   if(tags[324])levels.push({width:tags[256][0],height:tags[257][0],tile:[tags[322][0],tags[323][0]],bits:tags[258][0],
     samples:tags[277]?.[0]??1,packing:tags[259][0],predictor:tags[317]?.[0]??1,offsets:tags[324],counts:tags[325],scale:tags[33550]?.[0],origin:tags[33922]?.slice(3,5)})
   at=view.getUint32(at+2+12*count,true)
 }
 const [{scale,origin}]=levels
 return {url,levels,scale,origin}
}
async function inflate(data){
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
// Undo the differences to the pixel on the left.
function restore(raw,{bits,predictor,tile:[w],samples}){
 const data=bits===16?new Uint16Array(raw.buffer,raw.byteOffset,raw.length>>1):raw
 if(predictor===2)for(let row=0;row<data.length;row+=w*samples)for(let i=row+samples;i<row+w*samples;i++)data[i]+=data[i-samples]
 return data
}
// The pixels x0..x1, y0..y1 of one level. Outside the file they are zero, and so are
// those of a block for which worth(x0,y0,x1,y1) says that its part is not needed.
export async function readWindow(image,level,[x0,y0,x1,y1],get,worth=null){
 const at=image.levels[level],{width,height,tile:[w,h],samples,bits}=at
 if(![8,32946].includes(at.packing))throw Error('Unknown packing of '+image.url)
 const out=new (bits===16?Uint16Array:Uint8Array)((x1-x0)*(y1-y0)*samples),across=ceil(width/w),jobs=[]
 for(let j=floor(max(0,y0)/h);j*h<min(height,y1);j++)for(let i=floor(max(0,x0)/w);i*w<min(width,x1);i++){
   const k=i+j*across
   if(!at.counts[k]||worth&&!worth(max(x0,i*w),max(y0,j*h),min(x1,(i+1)*w,width),min(y1,(j+1)*h,height)))continue
   jobs.push(get(image.url,at.offsets[k],at.offsets[k]+at.counts[k]-1).then(inflate).then(raw=>{
     const data=restore(raw,at),l=max(x0,i*w),r=min(x1,(i+1)*w,width)
     for(let y=max(y0,j*h);y<min(y1,(j+1)*h,height);y++){
       const from=((y-j*h)*w+l-i*w)*samples
       out.set(data.subarray(from,from+(r-l)*samples),((y-y0)*(x1-x0)+l-x0)*samples)
     }
   }))
 }
 await Promise.all(jobs)
 return out
}

// --- From files to a raster around a place ---
// Where the cells of a square of side x side lie in one file, in its pixels.
// The way there is so nearly straight that one point in sixteen is enough.
const step=16
export function pathInto(image,epsg,level,place,cell,side){
 const point=tangent(place),{width}=image.levels[0],pixel=image.scale*width/image.levels[level].width,m=side/step+1
 const x=new Float64Array(m*m),y=new Float64Array(m*m)
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9
 for(let j=0;j<m;j++)for(let i=0;i<m;i++){
   const {lat,lon}=point((i*step-side/2)*cell,(side/2-j*step)*cell),[e,n]=utm(lat,lon,epsg)
   const u=(e-image.origin[0])/pixel-.5,v=(image.origin[1]-n)/pixel-.5
   x[i+j*m]=u;y[i+j*m]=v;x0=min(x0,u);y0=min(y0,v);x1=max(x1,u);y1=max(y1,v)
 }
 const at=(q,i,j)=>{
   const u=(i+.5)/step,v=(j+.5)/step,a=floor(u),b=floor(v),k=a+b*m,s=u-a,t=v-b
   return (q[k]*(1-s)+q[k+1]*s)*(1-t)+(q[k+m]*(1-s)+q[k+m+1]*s)*t
 }
 return {window:[floor(x0)-1,floor(y0)-1,ceil(x1)+2,ceil(y1)+2],at:(i,j)=>[at(x,i,j),at(y,i,j)]}
}
// The samples of one level at the cells of the square. Undefined where the file
// holds nothing. smooth=false takes the nearest pixel, for classes. own: only these
// cells are wanted. A block with less of the square than least stays in the archive
// then, unless it reaches the middle fifth.
export async function resample(image,epsg,place,cell,side,get,smooth=true,own=null,least=0){
 const pixels=image.levels.map(l=>image.scale*image.levels[0].width/l.width)
 let level=pixels.findLastIndex(p=>p<=cell*1.01)
 if(level<0)level=0
 const {samples}=image.levels[level],path=pathInto(image,epsg,level,place,cell,side),[x0,y0,x1,y1]=path.window
 const {width,height}=image.levels[level]
 if(x1<0||y1<0||x0>width||y0>height)return null
 let worth=null
 if(own){
   let l=1e9,t=1e9,r=-1e9,b=-1e9
   for(let i=0;i<side*side;i++)if(own[i]){const [u,v]=path.at(i%side,floor(i/side));l=min(l,u);t=min(t,v);r=max(r,u);b=max(b,v)}
   const all=(x1-x0)*(y1-y0),mid=[(x0+x1)/2,(y0+y1)/2],fifth=[(x1-x0)/10,(y1-y0)/10]
   worth=(a,c,d,e)=>{
     const wide=min(d,r+2)-max(a,l),high=min(e,b+2)-max(c,t)
     return wide>0&&high>0&&(wide*high>least*all||a<mid[0]+fifth[0]&&d>mid[0]-fifth[0]&&c<mid[1]+fifth[1]&&e>mid[1]-fifth[1])
   }
 }
 const data=await readWindow(image,level,path.window,get,worth),w=x1-x0,out=new Float32Array(side*side*samples).fill(NaN)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const [u,v]=path.at(i,j),k=samples*(i+j*side)
   if(!smooth){const p=samples*(round(u)-x0+(round(v)-y0)*w);for(let c=0;c<samples;c++)if(data[p])out[k+c]=data[p+c];continue}
   const a=floor(u),b=floor(v),s=u-a,t=v-b,p=samples*(a-x0+(b-y0)*w),q=p+w*samples
   if(!data[p]||!data[p+samples]||!data[q]||!data[q+samples])continue
   for(let c=0;c<samples;c++)
     out[k+c]=(data[p+c]*(1-s)+data[p+samples+c]*s)*(1-t)+(data[q+c]*(1-s)+data[q+samples+c]*s)*t
 }
 return {data:out,samples}
}

// --- One pass over a square ---
// What the processing of ESA takes a cell for when it tells nothing about the ground:
// nothing there, a broken pixel, the shadow of a cloud, three kinds of clouds.
export const unusable=new Set([0,1,3,8,9,10])
// The reflectance of each band and the class of every cell, 0 where the pass has none.
// Of two files that hold a cell the first one counts. image(url): openImage(url,get),
// which is worth keeping. least: read no blocks with a smaller share of the square, see
// resample(). Files overlap by ten kilometres. The one with most of the square comes
// first then, and no other is read for what it has as well.
export async function look({scenes},place,cell,side,bands,image,get,least=0){
 const many=side*side,out=bands.map(()=>new Float32Array(many)),classes=new Uint8Array(many)
 let parts=(await Promise.all(scenes.map(async s=>({s,kinds:await resample(await image(s.files.scl),s.epsg,place,cell,side,get,false)})))).filter(p=>p.kinds)
 if(least){
   for(const p of parts)p.has=p.kinds.data.reduce((n,k)=>n+(k>0),0)
   parts.sort((a,b)=>b.has-a.has||(a.s.id<b.s.id?-1:1))
   const taken=new Uint8Array(many)
   for(const p of parts){
     let n=0
     p.own=Uint8Array.from(taken,(t,i)=>{const mine=+(!t&&p.kinds.data[i]>0);n+=mine;return mine})
     p.own.forEach((v,i)=>taken[i]|=v)
     if(n<many*.002)p.own=null
   }
   parts=parts.filter(p=>p.own)
 }
 await Promise.all(parts.map(async p=>p.data=await Promise.all(bands.map(async b=>resample(await image(p.s.files[b]),p.s.epsg,place,cell,side,get,true,p.own,least)))))
 parts=parts.filter(p=>!p.data.includes(null))
 if(least&&bands.length&&!parts.some(p=>p.s.haze))level(parts,many)
 for(const {s,kinds,data} of parts)
   for(let i=0;i<many;i++)if(!classes[i]&&kinds.data[i]>0&&data.every(d=>d.data[i]>0)){
     classes[i]=kinds.data[i]
     data.forEach((d,k)=>out[k][i]=(d.data[i]-(s.shifted?0:1000)-(s.haze?.[k]??0))*1e-4)
   }
 return {out,classes}
}
// ESA corrects each file for its own haze. What is left differs from one to the next by
// the same amount over water and over land, up to .02 of blue. Where files overlap it can
// be measured. haze: what comes off each band of a file, so that no line shows between
// them. The one with most of the square changes least.
function level(parts,many){
 const pairs=[],has=parts.map(p=>p.kinds.data.reduce((n,k)=>n+(k>0),0)**2/many)
 parts.forEach((a,j)=>parts.slice(j+1).forEach((b,l)=>{
   const sum=a.data.map(()=>0)
   let n=0
   for(let i=0;i<many;i+=3)if(!unusable.has(a.kinds.data[i]|0)&&!unusable.has(b.kinds.data[i]|0)&&a.data[0].data[i]>0&&b.data[0].data[i]>0&&a.data.every((d,c)=>d.data[i]>0&&b.data[c].data[i]>0)){
     n++;a.data.forEach((d,c)=>sum[c]+=d.data[i]-b.data[c].data[i])
   }
   if(n>60)pairs.push([j,j+1+l,n,sum.map(v=>v/n)])
 }))
 for(const p of parts)p.s.haze=p.data.map(()=>0)
 for(let turn=0;turn<60;turn++)parts.forEach((p,j)=>{
   for(let c=0;c<p.data.length;c++){
     let a=0,b=.002*has[j]
     for(const [x,y,n,d] of pairs){
       if(x===j){a+=n*(parts[y].s.haze[c]+d[c]);b+=n}
       if(y===j){a+=n*(parts[x].s.haze[c]-d[c]);b+=n}
     }
     p.s.haze[c]=a/b
   }
 })
}

// --- Which scenes ---
const catalogue='https://earth-search.aws.element84.com/v1/search'
// Scenes over a place, grouped by the pass of the satellite: a square may lie
// on up to four files, and those of one pass join without a seam.
export async function passes({lat,lon},{years=[],reach=41000,cloud=30,limit=200,post}){
 const dx=reach/(R*rad*cos(lat*rad)),dy=reach/(R*rad),found=new Map()
 for(const datetime of years){
   const answer=await post(catalogue,{collections:['sentinel-2-l2a'],bbox:[lon-dx,lat-dy,lon+dx,lat+dy],datetime,limit,
     query:{'eo:cloud_cover':{lt:cloud}},
     fields:{include:['id','bbox','properties.datetime','properties.eo:cloud_cover','properties.proj:epsg','properties.earthsearch:boa_offset_applied',
       'properties.s2:nodata_pixel_percentage','assets.red.href','assets.green.href','assets.blue.href','assets.nir.href','assets.scl.href','assets.visual.href'],exclude:['links','geometry']}})
   for(const {id,properties:p,assets} of answer.features){
     const key=id.split('_')[0]+' '+p.datetime.slice(0,10)
     if(!found.has(key))found.set(key,[])
     found.get(key).push({id,epsg:p['proj:epsg'],cloud:p['eo:cloud_cover'],empty:p['s2:nodata_pixel_percentage']??0,shifted:p['earthsearch:boa_offset_applied']!==false,
       files:Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,v.href]))})
   }
 }
 return [...found].map(([name,scenes])=>({name,scenes}))
}
// How much of a pass lies under clouds, in percent, over all of its files.
export const cloudiness=({scenes})=>scenes.reduce((s,x)=>s+x.cloud*(100-x.empty),0)/max(1,scenes.reduce((s,x)=>s+100-x.empty,0))
// The days with the fewest clouds in the file that holds the place itself, so that a short
// answer will do. The files of the whole square come from passes(): sorted by their clouds,
// those of the sea would come without those of its coast.
export async function clearDays({lat,lon},{years,cloud=70,limit=12,post}){
 const found=new Map(),answers=await Promise.all(years.map(datetime=>post(catalogue,{collections:['sentinel-2-l2a'],intersects:{type:'Point',coordinates:[lon,lat]},datetime,limit,
   query:{'eo:cloud_cover':{lt:cloud}},sortby:[{field:'properties.eo:cloud_cover',direction:'asc'}],fields:{include:['id','properties.datetime','properties.eo:cloud_cover'],exclude:['assets','links','geometry']}})))
 for(const {id,properties:p} of answers.flatMap(a=>a.features)){
   const day=p.datetime.slice(0,10),held=found.get(day),clouds=p['eo:cloud_cover']
   if(!held||clouds<held.cloud)found.set(day,{day,satellite:id.split('_')[0],cloud:clouds})
 }
 return [...found.values()].sort((a,b)=>a.cloud-b.cloud||(a.day<b.day?1:-1))
}
