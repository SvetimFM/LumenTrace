// Bakes the land of the whole Earth at 1.2 km (dist/country.js): the surface
// reflectance of five Junes from MODIS, plants from VIIRS, water and cities, in the
// colours that dist/ground-colour.js fits to Sentinel-2. NASA GIBS serves all of it.
//
//   node optics/country.mjs CACHE [fetch] [write] [z-y-x …]
//
// needs @napi-rs/canvas (NODE_PATH) and cwebp. fetch reads about 6 GB for the finest
// level and keeps 3 MB of each tile. write makes the other levels from that, and all
// pictures. Without either word it does both.
import {createRequire} from 'node:module'
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,statSync,readdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {spawn} from 'node:child_process'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {pathToFileURL} from 'node:url'
import {tile,rim,wide,levels,rows,columns,boxOf,name} from '../dist/country.js'
import {pictures,picture,legend,readLegend,greenOf} from '../dist/ground-wide.js'
import {wideLand,marbleColour} from '../dist/ground-colour.js'
import {lightCode} from '../dist/surroundings.js'
const {min,max,abs,sqrt,round,floor,ceil,PI}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// Samples of 610 m, four for each cell. A row more than the rim has neighbours.
const more=8,span=2*(tile+2*more),planes=8
export const cellsOf=span/2

// --- One tile of the finest level ---
// Mean over the samples within r on all sides, in place of a square of any size.
function box(a,w,r){
 const h=a.length/w
 const pass=(q,n,m,step,line)=>{
   const out=new Float32Array(q.length)
   for(let k=0;k<m;k++){
     let sum=0,c=0
     for(let i=-r;i<n;i++){
       if(i+r<n){sum+=q[k*line+(i+r)*step];c++}
       if(i-r-1>=0){sum-=q[k*line+(i-r-1)*step];c--}
       if(i>=0)out[k*line+i*step]=sum/c
     }
   }
   return out
 }
 return pass(pass(a,w,h,1,w),h,w,w,1)
}
// Continue what is known over the rest: every hole takes the mean of the smallest
// block around it that knows anything, and blocks melt into each other.
export function continued(bands,known,w){
 if(known.every(k=>k>0)||!known.some(k=>k>0))return bands
 const half=w+1>>1,sum=bands.map(()=>new Float32Array(half*half)),amount=new Float32Array(half*half),from=new Uint8Array(half*half)
 for(let j=0;j<w;j++)for(let i=0;i<w;i++)if(known[i+j*w]>0){const k=(i>>1)+(j>>1)*half;amount[k]++;bands.forEach((b,c)=>sum[c][k]+=b[i+j*w])}
 for(let k=0;k<amount.length;k++)if(amount[k]){from[k]=1;for(const s of sum)s[k]/=amount[k]}
 const wide=half>1?continued(sum,from,half):sum
 return bands.map((b,c)=>{
   const out=Float32Array.from(b),q=wide[c]
   for(let j=0;j<w;j++)for(let i=0;i<w;i++)if(!(known[i+j*w]>0)){
     const u=min(half-1,max(0,i/2-.25)),v=min(half-1,max(0,j/2-.25)),x=u|0,y=v|0,s=u-x,r=v-y,X=min(half-1,x+1),Y=min(half-1,y+1)*half,at=y*half
     out[i+j*w]=(1-r)*((1-s)*q[x+at]+s*q[X+at])+r*((1-s)*q[x+Y]+s*q[X+Y])
   }
   return out
 })
}
async function get(url){
 for(let k=0;;k++)try{
   const r=await fetch(url,{signal:AbortSignal.timeout(120000)})
   if(!r.ok)throw Error(r.status+' '+url)
   const data=Buffer.from(await r.arrayBuffer())
   if(data[0]!==0x89)throw Error('Not a picture: '+url)
   return data
 }catch(e){if(k>=5)throw e;await new Promise(r=>setTimeout(r,1500*2**k))}
}
async function bake(y,x,index,{createCanvas,loadImage}){
 const at={w:span,h:span,box:boxOf(0,y,x,more)}
 const read=async(url,w=span)=>{const c=createCanvas(w,w).getContext('2d');c.drawImage(await loadImage(await get(url)),0,0);return c.getImageData(0,0,w,w).data}
 // The mask first. Where it has neither land nor a shallow sea nothing else is read.
 const urls=pictures(at),[mask,marble]=await Promise.all([read(picture({...at,w:2*span,h:2*span},'MODIS_Water_Mask','2009-01-01'),2*span),read(urls.marble[0])])
 const n=span*span,wet=new Float32Array(n)
 for(let j=0;j<2*span;j++)for(let i=0;i<2*span;i++)wet[(i>>1)+(j>>1)*span]+=mask[4*(i+j*2*span)+3]>0?.25:0
 let land=0,shallow=0
 for(let i=0;i<n;i++){
   const [r,g,b]=marble.subarray(4*i,4*i+3)
   // Where a tide or a dam has moved the bank, believe the picture. Shelves of ice are land.
   if(min(r,g,b)>150)wet[i]=0;else if(b>r+8)wet[i]=1
   if(wet[i]<.5)land++;else if(max(r,g)>14)shallow++
 }
 if(!land&&shallow<40)return null
 const seen=await Promise.all([Promise.all(urls.days.map(u=>read(u))),Promise.all(urls.green.map(u=>read(u))),read(urls.night[0])]),[days,green,night]=seen
 // Land. Samples at a bank show water as well.
 const near=box(wet,span,1),soil=[0,1,2].map(()=>new Float32Array(n)),dry=new Uint8Array(n)
 for(let i=0;i<n;i++)if(wet[i]<.5){
   const rgb=wideLand(days,i,greenOf(green,index,i),[marble[4*i],marble[4*i+1],marble[4*i+2]])
   for(let c=0;c<3;c++)soil[c][i]=min(.97,max(0,rgb[c]))
   dry[i]=near[i]<.06?2:1
 }
 // Water. The Blue Marble is painted in one blue where the sea is deep.
 const water=[0,1,2].map(()=>new Float32Array(n)),own=new Float32Array(n),whole=new Uint8Array(n)
 for(let i=0;i<n;i++)if(near[i]>.99){
   const codes=[marble[4*i],marble[4*i+1],marble[4*i+2]]
   // Flats that fall dry show mud. The water there continues the next open one.
   if(codes[0]>=codes[1]&&max(...codes)>8&&max(...codes)<60)continue
   whole[i]=1;own[i]=smooth(12,28,max(codes[0],codes[1]))
   if(own[i])marbleColour(codes,true).forEach((v,c)=>water[c][i]=v)
 }
 // Cells: land, water with its weight, the share of water, light.
 const w=cellsOf,m=w*w,out=new Uint8Array(planes*m),L=[0,1,2].map(()=>new Float32Array(m)),Q=[0,1,2].map(()=>new Float32Array(m))
 const share=new Float32Array(m),sure=new Uint8Array(m),known=new Float32Array(m),open=new Uint8Array(m),lamp=new Float32Array(m)
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const k=i+j*w,four=[0,1,span,span+1].map(o=>2*i+2*j*span+o),best=max(...four.map(q=>dry[q]))
   let a=0,b=0,c=0
   for(const q of four){
     share[k]+=wet[q]/4
     if(best&&dry[q]===best){a++;for(let e=0;e<3;e++)L[e][k]+=soil[e][q]}
     if(whole[q]){c++;known[k]+=own[q];b+=own[q];for(let e=0;e<3;e++)Q[e][k]+=own[q]*water[e][q]}
     const [r,g,bl]=night.subarray(4*q,4*q+3),light=.42*r+.5*g+.08*bl
     lamp[k]+=(max(0,min(1,(light-38)/200))*smooth(-12,12,r-.8*bl))**3/4
   }
   if(a)for(let e=0;e<3;e++)L[e][k]/=a
   if(b)for(let e=0;e<3;e++)Q[e][k]/=b
   if(c){known[k]/=c;open[k]=1}
   sure[k]=best
 }
 // An island too narrow for a dry sample has at least its driest.
 const calm=new Uint8Array(m);let any=false
 for(let i=0;i<m;i++)if(sure[i]===2){calm[i]=1;any=true}
 if(any){
   // Within 4 cells of dry land a bank takes its colour, elsewhere it keeps its own.
   const reach=box(Float32Array.from(calm),w,4)
   for(let i=0;i<m;i++)if(sure[i]===1&&!(reach[i]>0))calm[i]=1
 }else for(let i=0;i<m;i++)calm[i]=sure[i]?1:0
 const ground=continued(L,calm,w),tint=continued(Q,known.map((v,i)=>v>.02?1:0),w),[weight]=continued([known],open,w)
 for(let i=0;i<m;i++){
   for(let e=0;e<3;e++){out[i+e*m]=round(255*sqrt(min(1,ground[e][i])));out[i+(e+3)*m]=round(255*sqrt(min(1,tint[e][i])))}
   const part=round(15*share[i])
   out[i+6*m]=part|(part?round(15*min(1,weight[i])):0)<<4;out[i+7*m]=lightCode(lamp[i])
 }
 return out
}

// --- The wider levels ---
// Cells of the level below, a row at a time. A tile that does not exist is deep sea.
const many=cellsOf**2,code=(a,i)=>(a[i]/255)**2
function mosaic(z,read){
 const held=new Map()
 return (y,x)=>{
   const key=y+'-'+x
   if(!held.has(key)){held.set(key,read(z,y,x));if(held.size>20)held.delete(held.keys().next().value)}
   return held.get(key)
 }
}
// Two rows of the finer level lie in one, and between one and three columns.
function wider(z,y,x,finer){
 const w=cellsOf,sum=Array.from({length:10},()=>new Float32Array(many)),band=rows(z)*tile,below=2*band,n=columns(z,y)
 let some=false
 for(let j=0;j<w;j++)for(const half of [0,1]){
   const row=2*(y*tile+j-more)+half
   if(row<0||row>=below)continue
   const Y=row/tile|0,m=columns(z-1,Y),v=row-Y*tile+more,scale=m/n
   for(let i=0;i<w;i++){
     const from=(x*tile+i-more)*scale,to=from+scale
     for(let q=floor(from);q<to;q++){
       const part=min(to,q+1)-max(from,q)
       if(part<=1e-6)continue
       const c=(q%(m*tile)+m*tile)%(m*tile),X=c/tile|0,a=finer(Y,X),k=i+j*w,p=c-X*tile+more+v*w
       sum[9][k]+=part
       if(!a){sum[6][k]+=part;continue}
       const wet=(a[6*many+p]&15)/15,own=(a[6*many+p]>>4)/15,dry=part*(1-wet),deep=part*wet*own
       some=true
       for(let e=0;e<3;e++){sum[e][k]+=dry*code(a,p+e*many);sum[e+3][k]+=deep*code(a,p+(e+3)*many)}
       sum[6][k]+=part*wet;sum[7][k]+=deep;sum[8][k]+=part*(a[7*many+p]/15)**2
     }
   }
 }
 if(!some)return null
 const out=new Uint8Array(planes*many),dry=sum[9].map((v,i)=>v-sum[6][i]),bare=sum[9].map((v,i)=>v&&dry[i]>.02*v?1:0),tinted=sum[7].map((v,i)=>v>.02*sum[9][i]?1:0)
 const ground=continued([0,1,2].map(e=>sum[e].map((v,i)=>v/max(1e-6,dry[i]))),bare,w),tint=continued([3,4,5].map(e=>sum[e].map((v,i)=>v/max(1e-6,sum[7][i]))),tinted,w)
 for(let i=0;i<many;i++){
   if(!sum[9][i]){out[i+6*many]=15;continue}
   const wet=sum[6][i]/sum[9][i],part=round(15*wet)
   for(let e=0;e<3;e++){out[i+e*many]=round(255*sqrt(min(1,ground[e][i])));out[i+(e+3)*many]=round(255*sqrt(min(1,tint[e][i])))}
   out[i+6*many]=part|(part?round(15*min(1,sum[7][i]/max(1e-6,sum[6][i]))):0)<<4
   out[i+7*many]=min(15,round(15*sqrt(sum[8][i]/sum[9][i])))
 }
 return out
}

// --- What a page takes ---
// The most or the least within two cells on all sides.
function reach(a,w,which){
 const pass=(q,step)=>q.map((v,i)=>{const at=step===1?i%w:i/w|0;for(let d=-2;d<=2;d++)if(at+d>=0&&at+d<w)v=which(v,q[i+d*step]);return v})
 return pass(pass(a,1),w)
}
// The bank of a page is the line where half is water. A river that is narrower than a
// cell has none: it goes into the colour of the land, and a small island into that of
// the sea.
const deepBlue=[.0010,.0080,.0160]
export function shown(raw){
 const w=cellsOf,share=Float32Array.from({length:many},(_,i)=>(raw[i+6*many]&15)/15),most=reach(share,w,max),least=reach(share,w,min)
 const ground=Buffer.alloc(3*2*wide*wide),cover=Buffer.alloc(3*wide*wide)
 for(let j=0;j<wide;j++)for(let i=0;i<wide;i++){
   const k=i+more-rim+(j+more-rim)*w,to=3*(i+j*wide),s=share[k]
   let own=(raw[k+6*many]>>4)/15
   const river=s*(1-smooth(.6,.95,most[k])),isle=(1-s)*smooth(.05,.4,least[k]),all=1-(1-own)*(1-isle)
   for(let e=0;e<3;e++){
     const land=code(raw,k+e*many),water=code(raw,k+(e+3)*many),sent=deepBlue[e]+(water-deepBlue[e])*own
     ground[to+e]=round(255*sqrt(land+(sent-land)*river))
     ground[to+e+3*wide*wide]=round(255*sqrt(all?(water*own*(1-isle)+land*isle)/all:water))
   }
   const part=round(15*min(1,isle>.02?s+isle:s-river))
   cover[to]=17*part;cover[to+1]=17*raw[k+7*many];cover[to+2]=part?17*round(15*all):0
 }
 return {ground,cover}
}
const run=(input,...how)=>new Promise((yes,no)=>{
 const p=spawn('cwebp',['-quiet','-m','6',...how,'-o','-','--','-']),out=[];let said=''
 p.stdout.on('data',d=>out.push(d));p.stderr.on('data',d=>said+=d)
 p.on('error',no).on('close',status=>status?no(Error('cwebp: '+said)):yes(Buffer.concat(out)))
 p.stdin.end(input)
})
const ppm=(w,h,rgb)=>Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`),rgb])

// --- Worker ---
if(!isMainThread&&workerData?.country){
 const canvas=createRequire(import.meta.url)('@napi-rs/canvas'),index=readLegend(workerData.legend)
 parentPort.on('message',async([y,x])=>{
   try{const out=await bake(y,x,index,canvas);parentPort.postMessage([y,x,out],out?[out.buffer]:[])}
   catch(e){parentPort.postMessage([y,x,null,String(e)])}
 })
}

if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [cache,...words]=process.argv.slice(2)
 if(!cache)throw Error('Name a folder for the cache')
 mkdirSync(cache,{recursive:true})
 const only=words.filter(q=>/^\d/.test(q)),both=!words.includes('fetch')&&!words.includes('write'),file=(z,y,x)=>`${cache}/${name(z,y,x)}.gz`
 const keep=(z,y,x,out)=>{const data=out?gzipSync(out,{level:4}):Buffer.alloc(0),to=file(z,y,x);writeFileSync(to+'.part',data);renameSync(to+'.part',to);return data.length}
 const all=z=>Array.from({length:rows(z)},(_,y)=>Array.from({length:columns(z,y)},(_,x)=>[y,x])).flat()
 if(both||words.includes('fetch')){
   const text=await(await fetch(legend)).text(),queue=all(0).filter(([y,x])=>(!only.length||only.includes(name(0,y,x)))&&!existsSync(file(0,y,x)))
   const count=queue.length,begin=performance.now();let done=0
   await Promise.all(Array.from({length:+(process.env.JOBS??3)},()=>new Promise((yes,no)=>{
     const worker=new Worker(new URL(import.meta.url),{workerData:{country:true,legend:text}}),next=()=>queue.length?worker.postMessage(queue.shift()):(worker.terminate(),yes())
     worker.on('error',no).on('message',([y,x,out,error])=>{
       if(error)console.log('failed',name(0,y,x),error)
       // An empty file says that there is nothing but deep sea.
       else{const size=keep(0,y,x,out);console.log(++done+'/'+count,name(0,y,x),out?(size/1e6).toFixed(1)+' MB':'sea',round((performance.now()-begin)/1000)+' s')}
       next()
     })
     next()
   })))
 }
 if(both||words.includes('write')){
   const raw=(z,y,x)=>{const data=readFileSync(file(z,y,x));return data.length?new Uint8Array(gunzipSync(data)):null}
   for(let z=1;z<levels;z++){
     const finer=mosaic(z-1,raw)
     for(const [y,x] of all(z))if(!existsSync(file(z,y,x)))keep(z,y,x,wider(z,y,x,finer))
   }
   const to=new URL('../dist/land/',import.meta.url),quality=process.env.QUALITY??'85',made=[],sizes=[0,0]
   mkdirSync(to,{recursive:true})
   const queue=Array.from({length:levels},(_,z)=>all(z).map(([y,x])=>[z,y,x])).flat().filter(q=>!only.length||only.includes(name(...q)))
   await Promise.all(Array.from({length:+(process.env.JOBS??3)},async()=>{
     while(queue.length){
       const [z,y,x]=queue.shift(),data=raw(z,y,x)
       if(!data)continue
       const {ground,cover}=shown(data)
       const [a,b]=await Promise.all([run(ppm(wide,2*wide,ground),'-sharp_yuv','-q',quality),run(ppm(wide,wide,cover),'-lossless','-exact')])
       writeFileSync(new URL(`ground-${name(z,y,x)}.webp`,to),a);writeFileSync(new URL(`cover-${name(z,y,x)}.webp`,to),b)
       made.push([z,y,x]);sizes[0]+=a.length;sizes[1]+=b.length
     }
   }))
   if(!only.length){
     made.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])
     writeFileSync(new URL('../dist/country-tiles.js',import.meta.url),`// Written by optics/country.mjs: the tiles of dist/country.js that exist.\nexport const tiles='${made.map(q=>name(...q)).join(' ')}'\n`)
   }
   console.log(made.length,'tiles,',(sizes[0]/1e6).toFixed(1),'MB of colours,',(sizes[1]/1e6).toFixed(1),'MB of water and light')
 }
}
