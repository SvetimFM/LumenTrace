// The ground around a point, as satellites measure it: nested squares, every one with
// cells twice as wide as the one before. Both kernels look up the colour of the Earth
// here, and at the globe's own 10 km cells beyond the last square.
//
// A built-in place has nine of 512 by 512 cells, from 10 m to 2.5 km wide. The first
// five come from Sentinel-2, the others from MODIS. They reach 650 km far. Everywhere
// else a worker lays out the land of dist/country.js, whose cells are 1.2 km wide,
// around the point that the camera looks at. A pin that somebody has chosen gets nine
// squares of its own from the archive of Sentinel-2 (dist/satellite.js).
//
// Eight words come first: the number of squares and 256 times the cells along a side,
// sine and cosine of latitude and longitude, the width of the finest cell, that of what
// the satellite told apart, and how far from the middle the pictures show the light and
// shade of the relief themselves. Then follow the squares, north first. A cell holds
// red, green and blue (square root code) and in its last byte water and street light,
// four bits each.
import {spots} from './cities.js?v=21db25e10399'
import {overlooks} from './overlooks.js?v=21db25e10399'
import {snowDrop} from './relief.js?v=21db25e10399'
import {surveyDay,loadSurvey,wideColour} from './earth-survey.js?v=21db25e10399'
const {sin,cos,asin,atan2,sqrt,round,min,max,abs,log2,PI}=Math,rad=PI/180,R=6371000

export const side=512,cells=[10,20,40,80,160,320,640,1280,2560],fine=5,head=8
// Room for all squares of a picture: four of 1024 cells fill it.
export const groundWords=head+4*1024*1024
export const reach=cells.at(-1)*side/2
// The part from Sentinel-2. A scene in it lies in the same plane as the squares.
export const home=cells[fine-1]*side/2
export const near={side,cells,source:10,shaded:home}
// Around any other point. The cells of the finest are narrower than what MODIS shows,
// so that a coast has no steps.
const country=(side,pixel)=>({side,cells:[640,1280,2560,5120].filter(c=>2*c>=min(pixel,5000)),source:1222,shaded:0})
// Street light is stored in proportion to the root of what the globe shows.
export const brightest=4

// East and north of a place in its tangent plane, and back. The globe has one
// radius for every latitude, like the maps of the streets.
export function offset(place,lat,lon){
 const s=sin(place.lat*rad),c=cos(place.lat*rad),S=sin(lat*rad),C=cos(lat*rad),d=(lon-place.lon)*rad
 return [R*C*sin(d),R*(S*c-C*s*cos(d))]
}
export function tangent({lat,lon}){
 const s=sin(lat*rad),c=cos(lat*rad),S=sin(lon*rad),C=cos(lon*rad)
 return (east,north)=>{
   const up=sqrt(R*R-east*east-north*north)
   const x=(up*c*C-east*S-north*s*C)/R,y=(up*s+north*c)/R,z=(up*c*S+east*C-north*s*S)/R
   return {lat:asin(y)/rad,lon:atan2(z,x)/rad}
 }
}

const wordsOf=({side,cells})=>head+cells.length*side*side
export function withHead({lat,lon},layout,words=new Uint32Array(wordsOf(layout))){
 const {side,cells,source,shaded}=layout
 new Float32Array(words.buffer,0,head).set([sin(lat*rad),cos(lat*rad),sin(lon*rad),cos(lon*rad),cells[0],source,shaded],1)
 words[0]=cells.length+256*side
 return words
}
// colour and cover are RGBA bytes, one square below the other. Cover has the
// share of water in red and the code of the street light in green, 0 to 15.
export function packGround(place,colour,cover){
 const words=withHead(place,near)
 if(colour.length!==4*(words.length-head)||cover.length!==colour.length)throw RangeError('Unexpected size of the ground')
 for(let i=head,j=0;i<words.length;i++,j+=4)
   words[i]=colour[j]|colour[j+1]<<8|colour[j+2]<<16|cover[j]<<28|cover[j+1]<<24
 return words
}

// Whole names, so that optics/release.py can pin them to the site revision.
const files={
 tokyo:['./ground-tokyo.webp?v=21db25e10399','./cover-tokyo.webp?v=21db25e10399'],seattle:['./ground-seattle.webp?v=21db25e10399','./cover-seattle.webp?v=21db25e10399'],
 nyc:['./ground-nyc.webp?v=21db25e10399','./cover-nyc.webp?v=21db25e10399'],paris:['./ground-paris.webp?v=21db25e10399','./cover-paris.webp?v=21db25e10399'],
 london:['./ground-london.webp?v=21db25e10399','./cover-london.webp?v=21db25e10399'],venice:['./ground-venice.webp?v=21db25e10399','./cover-venice.webp?v=21db25e10399'],
 chamonix:['./ground-chamonix.webp?v=21db25e10399','./cover-chamonix.webp?v=21db25e10399'],fuji:['./ground-fuji.webp?v=21db25e10399','./cover-fuji.webp?v=21db25e10399'],
 geiranger:['./ground-geiranger.webp?v=21db25e10399','./cover-geiranger.webp?v=21db25e10399']
}
export const places=[...spots.map(([,key,lat,lon])=>({key,lat,lon})),...overlooks.map(({id,lat,lon})=>({key:id,lat,lon}))]
 .filter(({key})=>files[key])
// The place whose squares hold this point well inside.
export function placeNear(lat,lon,within=home/2){
 let best=null,least=within
 for(const p of places){
   if(abs(p.lat-lat)>9||abs(lon-p.lon)>30)continue
   const d=max(...offset(p,lat,lon).map(abs))
   if(d<least){least=d;best=p}
 }
 return best
}

let ground=null,wanted=null // the place asked for last
const loading=new Map(),listeners=new Set()
export const grounded=()=>ground
export function onGround(fn,signal){
 listeners.add(fn)
 signal?.addEventListener('abort',()=>listeners.delete(fn),{once:true})
}
export function installGround(place,words){
 if(words&&(!words[0]||words.length>groundWords||words.length!==head+(words[0]&255)*(words[0]>>>8)**2))throw RangeError('Invalid ground')
 ground=words&&{place,words}
 for(const fn of listeners)fn()
 return ground
}
async function picture(file){
 const r=await fetch(new URL(file,import.meta.url))
 if(!r.ok)throw Error('Ground unavailable ('+r.status+')')
 const image=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
 try{
   if(image.width!==side||image.height!==side*cells.length)throw Error('Unexpected size of the ground')
   const c=new OffscreenCanvas(image.width,image.height).getContext('2d',{willReadFrequently:true})
   c.drawImage(image,0,0)
   return c.getImageData(0,0,image.width,image.height).data
 }finally{image.close()}
}
const pictures=place=>Promise.all(files[place.key].map(picture)).then(([colour,cover])=>packGround(place,colour,cover))
// The land around any other point comes from a worker, which keeps the map of the globe
// for the colour of the open sea. It gets one job at a time and then the last one asked
// for: whoever flies on asks again and again.
let worker,known,turn=Promise.resolve()
async function laidOut(place){
 const words=(await loadSurvey())?.base??null
 await turn
 if(wanted.key!==place.key)return null
 if(!worker){worker=new Worker('./country-worker.js?v=21db25e10399',{type:'module'});known=null}
 const {lat,lon,layout}=place,job=new Promise((yes,no)=>{
   worker.onmessage=({data:{out,error}})=>error?no(Error(error)):yes(withHead(place,layout,out))
   worker.onerror=e=>{worker.terminate();worker=null;no(Error(e.message||'No worker'))}
   worker.postMessage({place:{lat,lon},layout,...words!==known&&{words}})
   known=words
 })
 turn=job.catch(()=>{})
 return job
}
// --- A pin that somebody has chosen ---
// Its worker sends a complete set of squares for every step, from pixels of 160 m to those
// of 10 m, or of 20 m with finest=1. Ending the worker ends all of its requests. Within a
// short walk of the last pin the same pictures will do.
let own=null,seeing=null
export function seePin(lat,lon,{finest=0}={}){
 if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||seeing&&far(seeing,lat,lon)<1500)return
 if(seeing?.worker){seeing.worker.terminate();seeing=null}
 if(cellAt(placeNear(lat,lon),lat,lon)<=20)return
 const job=seeing={lat,lon,worker:null},key='pin '+lat+','+lon
 function end(error){
   job.worker?.terminate();job.worker=null
   if(!error)return
   console.warn('No satellite pictures of this pin',error)
   setTimeout(()=>{if(seeing===job)seeing=null},30000)
 }
 loadSurvey().catch(()=>null).then(survey=>{
   if(seeing!==job)return
   const w=job.worker=new Worker('./satellite-worker.js?v=21db25e10399',{type:'module'})
   w.onerror=e=>end(e.message||'No worker')
   w.onmessage=({data:{words,source,error}})=>{
     // What was on its way when somebody chose another pin.
     if(seeing!==job)return
     if(!words)return end(error)
     own={place:{key,lat,lon,layout:{...near,source}},words}
     if(ground?.place.key===key)installGround(own.place,words)
     else for(const fn of listeners)fn()
   }
   w.postMessage({place:{lat,lon},survey:survey?.base??null,finest})
 })
}
// Every frame may ask. Only the place asked for last is installed. After a failure the
// globe's cells have to do for half a minute.
function install(place){
 if(!place||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')return Promise.resolve(ground)
 wanted=place
 if(ground?.place.key===place.key)return Promise.resolve(ground)
 if(!loading.has(place.key))loading.set(place.key,(place.key===own?.place.key?Promise.resolve(own.words):(place.layout?laidOut:pictures)(place)).then(words=>{
   loading.delete(place.key)
   return words&&wanted.key===place.key?installGround(place,words):ground
 },error=>{
   console.warn('The surroundings stay generic',error)
   setTimeout(()=>loading.delete(place.key),30000)
   return ground
 }))
 return loading.get(place.key)
}
// The country around a point. finest: how wide a pixel is there at least.
const around=(lat,lon,side=1024,finest=0)=>{
 const layout=country(side,finest)
 return {key:[lat.toFixed(3),lon.toFixed(3),layout.cells[0]].join(','),lat,lon,layout}
}
// Load the ground of a built-in place once somebody can see it.
export const groundFor=(lat,lon,within)=>install(placeNear(lat,lon,within))
// The country around a scene anywhere else.
export function countryFor(lat,lon,side){
 return install([wanted,ground?.place].find(p=>p?.layout&&far(p,lat,lon)<home/2)??around(lat,lon,side))
}
// The finest ground that there is under a scene at a real place. side: that of the
// country's squares, 0 where they must not be loaded.
export function groundUnder(lat,lon,side){
 const held=[placeNear(lat,lon),own?.place].filter(p=>p&&far(p,lat,lon)<home/2)
 if(held.length)return install(held.reduce((a,b)=>cellAt(b,lat,lon)<cellAt(a,lat,lon)?b:a))
 return side?countryFor(lat,lon,side):Promise.resolve(ground)
}
// How far from the middle of a square a point lies.
function far(place,lat,lon){
 if(sin(place.lat*rad)*sin(lat*rad)+cos(place.lat*rad)*cos(lat*rad)*cos((lon-place.lon)*rad)<.5)return Infinity
 return max(...offset(place,lat,lon).map(abs))
}
// How wide the cells of a place are at a point, or those of the globe.
function cellAt(place,lat,lon){
 const {side:n,cells:widths,source}=place?.layout??near,d=place?far(place,lat,lon):Infinity,cell=widths.find(c=>d<.9*c*n/2)
 return cell?max(cell,source):9770
}
// How much wider than a pixel the cells are in a picture of these points: the mean
// logarithm of base two. points: rows of latitude, longitude and metres per pixel.
export function blur(points,place){
 let sum=0
 for(const [lat,lon,pixel] of points)sum+=max(0,log2(cellAt(place,lat,lon)/pixel))
 return sum/points.length
}
// The squares that make the sharpest picture of these points. scene: what stands on the
// ground there has to lie in them. Others only take their place where that shows.
export function bestGround(points,held,scene,side=1024){
 if(!points.length)return held
 const cost=place=>blur(points,place)+(scene&&!(place&&far(place,scene.lat,scene.lon)<home)?2:0)
 const middle=points[points.length>>1],best=[held,...own?[own.place]:[],...places.filter(p=>far(p,middle[0],middle[1])<reach),...(scene?[[scene.lat,scene.lon]]:points).map(([lat,lon])=>around(lat,lon,side,min(...points.map(p=>p[2]))))]
   .map(place=>({place,cost:cost(place)})).reduce((a,b)=>b.cost<a.cost-1e-6?b:a)
 return best.cost<cost(held)-.35?best.place:held
}
export function groundSeen(points,scene,side){
 const place=bestGround(points,wanted??ground?.place??null,scene,side)
 return place?install(place):Promise.resolve(ground)
}

// Where the local origin of a scene lies in the squares. Slot 1863 says that
// the packet knows its place, slots 1162 and 1163 are metres east and north.
// around: the very squares that the picture gets. Those of another place may
// have arrived in the meantime.
// Slot 1152 is how many metres lower the snow lies than on the day of the pictures.
// From slot 1153: the colour of the wide country, whose light fills the air above it.
export function placeGround(params,here,around,date){
 params.set(here?wideColour(here.lat,here.lon):[.12,.13,.11],1153)
 params[1863]=0;params[1152]=here?snowDrop(date,here.lat)-snowDrop(surveyDay,here.lat):0
 if(!around||!here)return
 const [e,n]=offset(around.place,here.lat,here.lon)
 if(!(max(abs(e),abs(n))<home))return
 params[1863]=1;params[1162]=e;params[1163]=n
}
export const lightCode=x=>min(15,max(0,round(15*sqrt(x/brightest))))
