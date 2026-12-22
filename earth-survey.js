// The measured Earth. optics/earth-survey.py bakes the images from NASA
// Blue Marble, VIIRS, Black Marble, sea ice and elevation data. Both
// kernels read the packed words through the same bilinear lookup.
//
// The first word is the width w. Two planes of w x w/2 words follow:
//   red, green, blue (square root code), scaled cloud depth
//   city light, slope to the east, slope to the north, unused
export const surveyDay='2026-06-14'
// WASM keeps one level. A desktop GPU can replace it with the finer one.
export const baseWidth=2048,fineWidth=4096
// Whole names, so that optics/release.py can pin them to the site revision.
const files={2048:['./earth-surface-2k.webp?v=2dd5bd0e76d4','./earth-fields-2k.webp?v=2dd5bd0e76d4'],4096:['./earth-surface-4k.webp?v=2dd5bd0e76d4','./earth-fields-4k.webp?v=2dd5bd0e76d4']}
export const surveyWords=w=>1+w*w

// Append rows of the images to the packed words, starting at pixel first.
function packRows(words,first,surface,plane){
 const w=words[0],n=surface.length/4,cloud=plane(0)
 for(let i=0,j=0;i<n;i++,j+=4)words[1+first+i]=surface[j]|surface[j+1]<<8|surface[j+2]<<16|cloud[j]<<24
 for(let k=0;k<3;k++){
   const bytes=plane(k+1),shift=8*k,at=1+w*w/2+first
   for(let i=0,j=0;i<n;i++,j+=4)words[at+i]|=bytes[j]<<shift
 }
}
export function packSurvey(w,surface,plane){
 const words=new Uint32Array(surveyWords(w))
 words[0]=w
 packRows(words,0,surface,plane)
 return words
}
const breathe=()=>globalThis.scheduler?.yield?scheduler.yield():new Promise(resolve=>setTimeout(resolve))
// The browser decodes the images on its own threads. Unpack them in short
// strips and give way in between, because this thread flies the camera.
async function unpack(w){
 const images=await Promise.all(files[w].map(async file=>{
   const r=await fetch(new URL(file,import.meta.url))
   if(!r.ok)throw Error('Earth survey unavailable ('+r.status+')')
   return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
 }))
 try{
   const h=w/2,rows=65536/w,[surface,fields]=images
   if(surface.width!==w||surface.height!==h||fields.width!==w||fields.height!==4*h)throw Error('Unexpected Earth survey size')
   const c=new OffscreenCanvas(w,rows).getContext('2d',{willReadFrequently:true})
   const read=(image,y)=>{
     c.drawImage(image,0,y,w,rows,0,0,w,rows)
     return c.getImageData(0,0,w,rows).data
   }
   const words=new Uint32Array(surveyWords(w))
   words[0]=w
   for(let y=0;y<h;y+=rows){
     packRows(words,y*w,read(surface,y),k=>read(fields,k*h+y))
     await breathe()
   }
   return words
 }finally{for(const image of images)image.close()}
}

let survey=null,loading,refining
const listeners=new Set()
// Null until the first level has arrived, and for good where it cannot.
// Every view then keeps the procedural planet with the same coastline.
export const surveyed=()=>survey
export function onSurvey(fn,signal){
 listeners.add(fn)
 signal?.addEventListener('abort',()=>listeners.delete(fn),{once:true})
}
const announce=()=>{for(const fn of listeners)fn()}
export function installSurvey(base,fine=null){
 for(const [words,w] of [[base,baseWidth],[fine,fineWidth]])
   if(words&&(words[0]!==w||words.length!==surveyWords(w)))throw RangeError('Invalid Earth survey')
 survey=base&&{base,fine}
 announce()
 return survey
}
export function loadSurvey(){
 if(typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')return Promise.resolve(null)
 return loading??=unpack(baseWidth).then(base=>installSurvey(base),error=>{
   console.warn('Using the procedural Earth',error)
   // Allow another attempt on the next visit, for example back online.
   loading=null
   return null
 })
}
// Resolve as soon as either the survey or the time limit arrives. A slow
// connection starts on the procedural planet and changes over once.
export function surveyWithin(ms){
 return Promise.race([loadSurvey(),new Promise(resolve=>setTimeout(resolve,ms,null))])
}
export async function refineSurvey(){
 const target=await loadSurvey()
 if(!target||target.fine)return
 refining??=unpack(fineWidth).then(fine=>installSurvey(target.base,fine),()=>{refining=null})
 return refining
}
// Share of the sky covered around a site: the mean opacity of the deck
// that the kernel would draw there, over about a hundred kilometres.
export function measuredCover([x,y,z],turn,amount){
 const words=survey?.base
 if(!words)return null
 const w=words[0],h=w/2,lat=Math.asin(Math.max(-1,Math.min(1,y)))*180/Math.PI
 const lon=Math.atan2(z,x)*180/Math.PI,gain=Math.min(3.4,amount*4.244)
 const stretch=1/Math.max(.1,Math.cos(lat*Math.PI/180))
 let sum=0
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
   const row=Math.max(0,Math.min(h-1,Math.floor((90-lat+.22*j)/180*h)))
   const u=(lon+.22*i*stretch+180)/360+turn
   const code=(words[1+row*w+Math.floor((u-Math.floor(u))*w)]>>>24)/255
   sum+=1-Math.exp(-6.4*code*code*gain)
 }
 return sum/25
}
// The street kernel thresholds its own noise to draw clouds a few metres
// wide. Shift that threshold until it covers the same share of the sky
// as the satellites saw. A stormy setting gradually returns to the
// weather control alone, like the extra cloud over the globe does.
export function measuredDeck(pose){
 if(!(pose[23]>0))return 0
 const cover=measuredCover(pose.slice(9,12),pose[23],pose[17])
 if(cover==null)return 0
 const p=Math.max(.004,Math.min(.996,cover)),logit=Math.log(p/(1-p))
 const storm=Math.max(0,Math.min(1,(pose[17]-.3)/.35))
 return (.083*logit-.237*pose[32]-.008)*(1-storm*storm*(3-2*storm))
}
// Weather systems drift east by about ten degrees a day. On the day of
// the observation every cloud is where the satellites saw it.
export function weatherTurn(date,time=0,wind=0){
 const days=Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(surveyDay+'T12:00:00Z'))/864e5)||0
 const turn=-(days*10.3/360+time*(.05+wind)*2.5e-7)
 return turn-Math.floor(turn)
}
