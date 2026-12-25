// The measured Earth. optics/earth-survey.py bakes the images from NASA
// Blue Marble, VIIRS, Black Marble, sea ice and elevation data. Both
// kernels read the packed words through the same bilinear lookup.
//
// The first word is the width w. Two planes of w x w/2 words follow:
//   red, green, blue (square root code), scaled cloud depth
//   city light, slope to the east, slope to the north, water
// The highest bit of the last says that the colour is that of water. The others
// are the share of lakes: water where the vector coast has land.
export const surveyDay='2026-06-14'
// WASM keeps one level. A desktop GPU can replace it with the finer one.
export const baseWidth=2048,fineWidth=4096
// Whole names, so that optics/release.py can pin them to the site revision.
const files={2048:['./earth-surface-2k.webp?v=21db25e10399','./earth-fields-2k.webp?v=21db25e10399'],4096:['./earth-surface-4k.webp?v=21db25e10399','./earth-fields-4k.webp?v=21db25e10399']}
export const surveyWords=w=>1+w*w

// Append rows of the images to the packed words, starting at pixel first. Land and sea
// are two pictures, because one would smear their colours into each other on the coast.
function packRows(words,first,land,sea,plane){
 const w=words[0],n=land.length/4,cloud=plane(0),second=1+w*w/2+first,water=plane(4),lake=plane(5)
 for(let i=0,j=0;i<n;i++,j+=4){
   const colour=water[j]&128?sea:land
   words[1+first+i]=colour[j]|colour[j+1]<<8|colour[j+2]<<16|cloud[j]<<24
 }
 for(let k=0;k<3;k++){
   const bytes=plane(k+1),shift=8*k
   for(let i=0,j=0;i<n;i++,j+=4)words[second+i]|=bytes[j]<<shift
 }
 for(let i=0,j=0;i<n;i++,j+=4)words[second+i]|=(water[j]&128|lake[j]>>1)<<24
}
export function packSurvey(w,land,plane,sea=land){
 const words=new Uint32Array(surveyWords(w))
 words[0]=w
 packRows(words,0,land,sea,plane)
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
   if(surface.width!==w||surface.height!==2*h||fields.width!==w||fields.height!==6*h)throw Error('Unexpected Earth survey size')
   const c=new OffscreenCanvas(w,rows).getContext('2d',{willReadFrequently:true})
   const read=(image,y)=>{
     c.drawImage(image,0,y,w,rows,0,0,w,rows)
     return c.getImageData(0,0,w,rows).data
   }
   const words=new Uint32Array(surveyWords(w))
   words[0]=w
   for(let y=0;y<h;y+=rows){
     packRows(words,y*w,read(surface,y),read(surface,h+y),k=>read(fields,k*h+y))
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
// What the wide country at a point sends back of the light, land and water as it comes.
// All water mirrors a twentieth of it as well (surveyWide in optics/planet-path.h).
// Without a map the country is of a usual brightness.
export function wideColour(lat,lon){
 const words=survey?.base
 if(!words)return [.12,.13,.11]
 const w=words[0],h=w/2,u=(lon+180)/360*w-.5,v=Math.max(0,Math.min(h-1.001,(90-lat)/180*h-.5)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,sum=[0,0,0]
 for(const [part,x,y] of [[(1-a)*(1-b),i,j],[a*(1-b),i+1,j],[(1-a)*b,i,j+1],[a*b,i+1,j+1]]){
   const k=1+(x%w+w)%w+y*w,mirror=words[k+w*h]>>>31?.05:0
   for(let c=0;c<3;c++)sum[c]+=part*(((words[k]>>>8*c&255)/255)**2+mirror)
 }
 return sum
}
// The country around a point, as the map of the globe knows it, on a grid of points
// step metres apart: heights above the middle, how rough the ground is on top of
// them, and the share of water. colour: what the land in the middle sends back.
//
// The slopes are those of ground 7 km wide. 60 places on all continents have the
// rest of their heights from them, a standard deviation of exp(8.782) s^.879 metres
// for slopes of s (elevation tiles of AWS, with a scatter of 45 %).
const side=23,step=7500,metres=111195
let last
export function landAround(lat,lon){
 const words=survey?.base
 if(!words)return null
 if(last?.words!==words||last.lat!==lat||last.lon!==lon)last={words,lat,lon,country:countryOf(words,lat,lon)}
 return last.country
}
function countryOf(words,lat,lon){
 const w=words[0],h=w/2,second=1+w*h,shrink=Math.max(.05,Math.cos(lat*Math.PI/180))
 function cells(x,z){
   const u=(lon+x/metres/shrink+180)/360*w-.5,v=Math.max(0,Math.min(h-1.001,(90-lat-z/metres)/180*h-.5)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
   return [[(1-a)*(1-b),i,j],[a*(1-b),i+1,j],[(1-a)*b,i,j+1],[a*b,i+1,j+1]].map(([part,i,j])=>[part,(i%w+w)%w+j*w])
 }
 const slope=code=>{const k=(code-128)/127;return .25/2.4*k*Math.abs(k)}
 const field=(x,z)=>{
   let east=0,north=0,water=0
   for(const [part,k] of cells(x,z)){const v=words[second+k];east+=part*slope(v>>>8&255);north+=part*slope(v>>>16&255);water+=part*(v>>>24&127)/127}
   return [east,north,water]
 }
 const heights=[],rough=[],water=[]
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const x=(i-(side-1)/2)*step,z=(j-(side-1)/2)*step,n=Math.max(1,Math.round(Math.hypot(x,z)/3000))
   let rise=0,squares=0
   // Along the straight way from the middle.
   for(let k=0;k<n;k++){const t=(k+.5)/n,[a,b]=field(x*t,z*t);rise+=(a*x+b*z)/n}
   for(const b of [-10500,0,10500])for(const a of [-10500,0,10500]){const [p,q]=field(x+a,z+b);squares+=(p*p+q*q)/9}
   heights.push(rise);water.push(field(x,z)[2]);rough.push(6516*(Math.sqrt(squares)+3e-4)**.879)
 }
 const colour=[0,0,0]
 let parts=0
 for(const z of [-9000,0,9000])for(const x of [-9000,0,9000])for(const [part,k] of cells(x,z))if(words[second+k]>>>24<128){
   parts+=part;for(let c=0;c<3;c++)colour[c]+=part*((words[1+k]>>>8*c&255)/255)**2
 }
 return {side,step,heights,rough,water,colour:parts?colour.map(v=>v/parts):null,base:Math.min(1320,4*rough[(side*side-1)/2])}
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
