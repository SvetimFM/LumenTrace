// The ground around the built-in places: Sentinel-2 surface reflectance, water
// and streets of the map, and the night lights of Suomi NPP. Beyond 40 km follow
// MODIS and the sea of the globe. A page draws the same squares for any other
// place with the same modules, from one scene.
//
//   node optics/surroundings.mjs CACHE [place…]
//
// needs cwebp and @napi-rs/canvas (NODE_PATH). CACHE keeps what was read, about
// 15 MB for each place. Without a cache a place reads 300 to 800 MB.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {passes,openImage,look,unusable,cloudiness} from '../dist/imagery.js'
import {side,cells,fine,places} from '../dist/surroundings.js'
import {groundSquare,nightPicture,nightLight} from '../dist/ground-colour.js'
import {boxAround,pictures,summer,legend,readLegend,seaOf,wideSquare,agreement} from '../dist/ground-wide.js'
import {packSurvey,fineWidth} from '../dist/earth-survey.js'

const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.OffscreenCanvas??=class{constructor(w,h){return createCanvas(w,h)}}
const {coverOf}=await import('../dist/ground-map.js')
const [cache,...names]=process.argv.slice(2)
if(!cache)throw Error('Name a folder for the cache')
mkdirSync(cache,{recursive:true})
const {max,round}=Math,many=side*side,dist=new URL('../dist/',import.meta.url),near=cells.slice(0,fine),wide=cells.slice(fine)

// --- Requests ---
let busy=0,bytes=0
const queue=[]
async function ask(url,options){
 if(busy>=8)await new Promise(r=>queue.push(r))
 busy++
 try{
   for(let k=0;;k++)try{
     const r=await fetch(url,{...options,signal:AbortSignal.timeout(90000)})
     if(!r.ok)throw Error(r.status+' '+url)
     const data=new Uint8Array(await r.arrayBuffer())
     bytes+=data.length
     return data
   }catch(e){if(k>=4)throw e;await new Promise(r=>setTimeout(r,1500*2**k))}
 }finally{busy--;queue.shift()?.()}
}
const get=(url,first,last)=>ask(url,{headers:{Range:`bytes=${first}-${last}`}})
const kept=async(key,make)=>{
 const file=cache+'/'+createHash('sha1').update(key).digest('hex')
 if(!existsSync(file))writeFileSync(file,await make())
 return readFileSync(file)
}
const post=async(url,body)=>JSON.parse(await kept(url+JSON.stringify(body),()=>ask(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})))

// --- The median of clear summer days ---
// When the trees have leaves and the high ground has lost its winter snow.
const season={tokyo:'04-20/10-20',seattle:'06-01/09-15',nyc:'05-20/09-25',chamonix:'07-15/09-15',fuji:'05-01/10-31',geiranger:'07-10/09-05'}
const wanted=7,bands=['red','green','blue','nir']
const open=new Map(),image=url=>open.get(url)??open.set(url,openImage(url,get)).get(url)
async function choose(place){
 const [from,to]=(season[place.key]??'05-15/08-31').split('/')
 const list=await passes(place,{years:[2026,2025,2024,2023,2022].map(y=>`${y}-${from}T00:00:00Z/${y}-${to}T23:59:59Z`),cloud:25,post})
 for(const q of list)q.cloud=cloudiness(q)
 list.sort((a,b)=>a.cloud-b.cloud)
 // The widest of these squares decides: take a pass if it still adds something.
 const seen=new Uint8Array(many),chosen=[]
 for(const q of list){
   const {classes}=await look(q,place,near.at(-1),side,[],image,get)
   let covered=0,clear=0,adds=0
   classes.forEach((c,i)=>{if(c){covered++;if(!unusable.has(c)){clear++;adds+=seen[i]<wanted}}})
   if(clear<.9*covered||adds<.04*many)continue
   classes.forEach((c,i)=>{if(c&&!unusable.has(c))seen[i]++})
   chosen.push(q)
   if(chosen.length>=16||seen.every(n=>n>=wanted))break
 }
 console.log(place.key,'passes of',chosen.map(q=>q.name).join(', '))
 return chosen
}
// Four bands for every cell of the squares, in steps of 1e-4 above one.
async function measure(place,chosen){
 const film=new Uint16Array(fine*many*bands.length)
 for(const [n,cell] of near.entries()){
   const looks=[]
   for(const q of chosen){
     const l=await look(q,place,cell,side,bands,image,get)
     if(l.classes.some(Boolean))looks.push(l)
     if(looks.length>=9&&cell<=40)break
   }
   for(let i=0;i<many;i++){
     const all=looks.filter(l=>l.classes[i]),clear=all.filter(l=>!unusable.has(l.classes[i]))
     // A white roof is taken for a cloud every time.
     const use=clear.length<all.length*.4?all:clear
     if(!use.length)throw Error('Nothing seen of '+place.key+' at '+i)
     bands.forEach((_,b)=>{
       const v=use.map(l=>l.out[b][i]).sort((x,y)=>x-y),m=v.length>>1
       film[bands.length*(i+n*many)+b]=1+round(1e4*max(0,v.length%2?v[m]:(v[m-1]+v[m])/2))
     })
   }
   console.log('  cells of',cell,'m from',looks.length,'passes,',round(bytes/1e6),'MB read')
 }
 return Buffer.from(film.buffer)
}

// --- What the kernels take ---
async function read(url,{w,h}){
 const c=createCanvas(w,h).getContext('2d')
 c.drawImage(await loadImage(await kept(url,()=>ask(url))),0,0)
 return c.getImageData(0,0,w,h).data
}
async function globe(w=fineWidth){
 const [surface,fields]=await Promise.all(['surface','fields'].map(k=>loadImage(new URL(`earth-${k}-${w/1024}k.webp`,dist).pathname)))
 const c=createCanvas(w,w/2).getContext('2d'),part=(image,y=0)=>{c.drawImage(image,0,-y);return c.getImageData(0,0,w,w/2).data}
 return packSurvey(w,part(surface),k=>part(fields,k*w/2),part(surface,w/2))
}
let sea,index
export async function squares(place,film,chosen){
 const parts=[],picture=nightPicture(place),night=nightLight(place,picture,await read(picture.url,picture))
 for(const [n,cell] of near.entries()){
   const at=bands.length*n*many,band=bands.map((_,b)=>Float32Array.from({length:many},(_,i)=>(film[at+bands.length*i+b]-1)*1e-4))
   parts.push(groundSquare(cell,band,await coverOf(place,cell,side),night))
 }
 sea??=seaOf(await globe());index??=readLegend((await kept(legend,()=>ask(legend))).toString())
 const days=chosen.map(q=>q.name.slice(-10)).filter(day=>summer(day,place.lat)).slice(0,5)
 let fit
 for(const cell of wide){
   const at=boxAround(place,cell*side*.52,460),seen={}
   // The widest squares go on in the globe, which shows the land in June.
   await Promise.all(Object.entries(pictures(at,cell<1280?days:undefined)).map(async([k,urls])=>seen[k]=await Promise.all(urls.map(url=>read(url,at)))))
   const {water}=await coverOf(place,cell,side),draw=()=>wideSquare(place,cell,at,seen,index,water,sea,fit,fit&&parts.at(-1))
   if(!fit){
     fit=agreement(parts.at(-1),draw(),cell/near.at(-1),cell)
     console.log(place.key,'Sentinel-2 over MODIS:',...['bare','green'].map(k=>k+' '+fit[k].map(v=>Math.exp(v).toFixed(2)).join(' ')),'water in',fit.sea.length,'blocks')
   }
   parts.push(draw())
 }
 // Three bytes for each cell, as cwebp reads them.
 return ['colour','cover'].map(k=>Buffer.concat(parts.map(p=>Buffer.from(p[k].filter((_,i)=>i%4<3)))))
}
function save(file,rgb,...how){
 const input=Buffer.concat([Buffer.from(`P6\n${side} ${side*cells.length}\n255\n`),rgb])
 const {status,stderr}=spawnSync('cwebp',['-quiet','-m','6',...how,'-o',new URL(file,dist).pathname,'--','-'],{input})
 if(status)throw Error('cwebp: '+stderr)
 return statSync(new URL(file,dist)).size
}
if(process.argv[1]===new URL(import.meta.url).pathname)for(const place of places){
 if(names.length&&!names.includes(place.key))continue
 const chosen=JSON.parse(await kept('passes 1 '+place.key,async()=>JSON.stringify(await choose(place))))
 const raw=await kept('median 1 '+place.key,()=>measure(place,chosen))
 const film=new Uint16Array(raw.buffer,raw.byteOffset,raw.length/2),[colour,cover]=await squares(place,film,chosen)
 console.log(place.key,save(`ground-${place.key}.webp`,colour,'-sharp_yuv','-q','82'),'+',save(`cover-${place.key}.webp`,cover,'-lossless','-exact'),'bytes')
}
