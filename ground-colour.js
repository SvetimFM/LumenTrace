// From the four bands of a satellite to what both kernels take: the colour of
// the ground under daylight, how much of a cell is water, and how much of the
// light of a city falls on it. For the built-in places optics/surroundings.mjs
// does this once, for any other pin the page does it with the same lines.
import {side,tangent,lightCode} from './surroundings.js?v=0e2865b371bb'
const {min,max,round,sqrt}=Math,many=side*side
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// --- Colour ---
// Red, green and blue of the satellite are not those of a screen. These are the
// best fits to spectra that were measured on the ground: 154 building materials
// and rocks (optics/measured/reflectance.csv, white stays white), 377 waters
// (waters.csv) and 281 plants (plants.csv): leaves, needles and grasses, and 35
// woods and meadows seen from an aircraft, which count as much as all others.
// tests/surroundings.mjs repeats the fits.
export const onLand=[[.7456,.6418,-.3874],[-.0349,.7578,.2771],[-.0058,-.4238,1.4295]]
export const onWater=[[.9482,.5322,-.4804],[-.0537,.7697,.2841],[.1661,-.5273,1.3611]]
export const inGrass=[[.5607,1.2918,-1.0767],[-.0876,.7149,.4363],[.1643,-.3513,.9997]]
export const inLeaf=[[.5403,.6381,-.2512],[-.0489,.7861,.2236],[-.0304,-.4128,1.6012]]
const by=(m,v)=>m.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2])
// The near infrared tells how green a cell is: dry grass from an index of .2,
// nothing but leaves at .8.
export function landColour(bands){
 const [red,,,near]=bands,green=(near-red)/max(1e-4,near+red),grass=min(1,max(0,(green-.2)/.3)),leaf=min(1,max(0,(green-.5)/.3))
 const a=by(onLand,bands),b=by(inGrass,bands),c=by(inLeaf,bands)
 return a.map((v,i)=>v*(1-grass)+b[i]*(grass-leaf)+c[i]*leaf)
}
export const waterColour=bands=>wetHue(by(onWater,bands))
// The spectrum of water is one smooth hill, blue where it is clear, green or brown
// where it is not. There is no purple water: in 99 of 100 spectra of GLORIA the
// green is at least this many times the geometric mean of red and blue.
export const greenest=1.13
export const wetHue=([r,g,b])=>[r,max(g,greenest*Math.sqrt(max(0,r)*max(0,b))),b]

// --- MODIS ---
// The rest of the Earth has the surface reflectance of MODIS (MCD43A4, 500 m):
// clear days of two weeks, as if the ground was seen from straight above. NASA
// publishes it as a picture with a lifted dark end. These are the corners of
// that curve, on a scale from -.01 to 1.1 of what a white surface sends back.
const lift=[[0,0],[110,30],[160,60],[210,120],[240,190],[255,255]]
export const unlifted=Float32Array.from({length:256},(_,code)=>{
 const k=lift.findIndex(([c])=>code<=c)||1,[a,p]=lift[k-1],[b,q]=lift[k]
 return (p+(q-p)*(code-a)/(b-a))/255*1.11-.01
})
// Both satellites saw 49 landscapes (optics/measured/modis.csv). Red and green of
// Sentinel-2 as multiples of those of MODIS, and what comes on top. The same for
// the index of vegetation. Its blue is a wider band that reaches into the green: a
// sum of both on bare ground. Over plants the green alone says as much, and the
// blue of MODIS has steps of a tenth there, wherever its correction for haze does.
export const likeSentinel=[[.8103,.0123],[.851,.0019]],bareBlue=[.2353,.6407,-.006],leafBlue=[.6387,-.0083],greenLike=[.9382,-.0279]
// Faults in steep woods take a little light away, clouds and snow add a lot. What
// three days agree on is the ground, unless two other days are far darker. Where
// no two agree, it is the second darkest.
// pictures: RGBA codes of the same size. Three bands of pixel i, or null where no
// day was clear. Grey stands for no measurement.
export function clearest(pictures,i){
 const j=4*i,seen=[]
 for(const p of pictures)if(max(Math.abs(p[j]-128),Math.abs(p[j+1]-128),Math.abs(p[j+2]-128))>2){
   const bands=[unlifted[p[j]],unlifted[p[j+1]],unlifted[p[j+2]]]
   seen.push({v:bands[2]+.5*bands[0],bands})
 }
 if(!seen.length)return null
 seen.sort((a,b)=>a.v-b.v)
 const top=k=>seen[k].v+.012+.15*max(0,seen[k].v),group=n=>seen.findIndex((_,k)=>seen[k+n-1]?.v<=top(k))
 const two=group(2),three=group(3)
 if(two<0)return seen[min(1,seen.length-1)].bands
 const k=three<0||seen[three].v-seen[two].v>.05?two:three,same=seen.slice(k).filter(q=>q.v<=top(k))
 return [0,1,2].map(c=>same.reduce((s,q)=>s+q.bands[c],0)/same.length)
}
// The colour of the land in pixel i. green: its index of vegetation, codes: what
// the Blue Marble shows there. In the wettest tropics a veil stays in all five
// Junes. No forest sends that much blue back. The Blue Marble has a little of it
// as well: the clear days beside such places have less than half as much blue as
// green.
export function wideLand(pictures,i,green,codes){
 const seen=clearest(pictures,i)
 if(!seen)return marbleColour(codes)
 const [red,g]=likeSentinel.map(([a,b],k)=>max(.002,a*seen[k]+b)),n=min(.95,max(-.5,greenLike[0]*green+greenLike[1])),leaf=smooth(.4,.6,n)
 const bare=bareBlue[0]*seen[1]+bareBlue[1]*seen[2]+bareBlue[2],blue=max(.002,bare+(leafBlue[0]*seen[1]+leafBlue[1]-bare)*leaf)
 const rgb=landColour([red,g,blue,red*(1+n)/(1-n)]),veil=smooth(.046,.077,seen[2])*leaf
 if(!veil)return rgb
 const own=marbleColour(codes)
 own[2]=min(own[2],.48*own[1])
 return rgb.map((v,k)=>v+(own[k]-v)*veil)
}

// --- The Blue Marble ---
// NASA's picture of June 2004 (500 m) knows shallow seas, lakes and ice where
// MODIS has no surface reflectance. It was made to be looked at: deserts are too
// red and forests almost black. These logarithms turn its codes, 0 to 255, into
// the colour that the same ground has for Sentinel-2. 72 landscapes and 30 waters
// (optics/measured/marble.csv), fitted by optics/marble.mjs.
export const overLand=[
 [-.064,2.6388,.6824,-.695,.5657,-.0137,-.1997],
 [-.0807,2.256,-1.3886,.69,.3656,-.8449,.449],
 [-.1194,1.4431,-2.6248,3.5747,-.3227,-1.6637,2.315]]
export const overWater=[
 [-1.5471,.9329,.586,-.2045],
 [-1.1452,.9781,-.2574,.7089],
 [-1.36,.9282,-.3147,1.5851]]
export function marbleTerms(codes,water){
 // How bright, how red and how blue: apart from each other these stay tame
 // where no landscape was measured. All products of the three do not.
 const [r,g,b]=codes.map(v=>Math.log(v/255+.02)),red=r-g,blue=b-g
 return water?[1,g,red,blue]:[1,g,red,blue,g*g,g*red,g*blue]
}
export function marbleColour(codes,water){
 const x=marbleTerms(codes,water),m=water?overWater:overLand,rest=water?.006:.012
 const seen=m.map(row=>max(0,min(.95,Math.exp(row.reduce((s,k,i)=>s+k*x[i],0))-rest)))
 return water?wetHue(seen):seen
}

// --- What lies on top of the water ---
// Near infrared does not come back out of clear water. What sediment scatters
// follows from the red (2,454 spectra of GLORIA). The rest is the sky, which the
// kernels mirror themselves, and light from the banks.
export const silt=red=>.16*red+1.8*red*red
export function strayLight([red,,,near]){
 let more=0
 for(let k=0,own=max(0,red-near);k<5;k++){more=max(0,near-silt(own));own=max(0,red-more)}
 return more
}
// Take it off each band, but never most of what was seen. banks: mean bands of
// the wider neighbourhood, share: how much of the cell is water.
export function lifted(more,banks,seen,share){
 const far=banks[3]/(banks[3]+.05),top=[0,1,2].map(i=>share*more*(1-far+far*min(1,banks[i]/max(.01,banks[3]))))
 const part=min(1,...top.map((v,i)=>.6*seen[i]/max(1e-6,v)))
 return top.map((v,i)=>seen[i]-part*v)
}
// Mean over the cells within r on all sides, less where the square ends.
export function around(a,r){
 const side=Math.sqrt(a.length),pass=(q,step,line)=>{
   const out=new Float32Array(a.length)
   for(let k=0;k<side;k++){
     let sum=0,n=0
     for(let i=-r;i<side;i++){
       if(i+r<side){sum+=q[k*line+(i+r)*step];n++}
       if(i-r-1>=0){sum-=q[k*line+(i-r-1)*step];n--}
       if(i>=0)out[k*line+i*step]=sum/n
     }
   }
   return out
 }
 return pass(pass(a,1,side),side,1)
}

// --- Night ---
// Where cities are lit, at 500 m (VIIRS on Suomi NPP, 2016, from NASA GIBS).
export function nightPicture(place){
 const p=tangent(place),reach=160*side/2*1.05,a=p(-reach,-reach),b=p(reach,reach),w=512,h=512
 const lon=max(b.lon-place.lon,place.lon-a.lon),lat=reach/111195,box=[place.lon-lon,place.lat-lat,place.lon+lon,place.lat+lat]
 return {w,h,box,url:'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326&STYLES=&FORMAT=image/png'+
   `&LAYERS=VIIRS_Black_Marble&TIME=2016-01-01&BBOX=${box.map(x=>x.toFixed(5))}&WIDTH=${w}&HEIGHT=${h}`}
}
// The light at a point east and north of the place, in the measure of the globe.
// The published picture has a moonlit background, which is removed here in the
// same way as in optics/earth-survey.py.
export function nightLight(place,{w,h,box},rgba){
 const p=tangent(place),light=new Float32Array(w*h)
 for(let i=0;i<w*h;i++){
   const [r,g,b]=rgba.subarray(4*i,4*i+3),y=.42*r+.5*g+.08*b
   light[i]=(max(0,min(1,(y-38)/200))*smooth(-12,12,r-.8*b))**3
 }
 return (east,north)=>{
   const {lat,lon}=p(east,north),x=max(0,min(w-1.001,(lon-box[0])/(box[2]-box[0])*w-.5)),y=max(0,min(h-1.001,(box[3]-lat)/(box[3]-box[1])*h-.5))
   const i=x|0,j=y|0,s=x-i,t=y-j,k=i+j*w
   return (light[k]*(1-s)+light[k+1]*s)*(1-t)+(light[k+w]*(1-s)+light[k+w+1]*s)*t
 }
}

// --- One square ---
// cell: metres. band: red, green, blue and near infrared as reflectance, north
// first. map: water, built, streets and zoom of dist/ground-map.js. night: from above.
// Returns RGBA bytes for packGround() in dist/surroundings.js.
export function groundSquare(cell,band,map,night){
 const colour=new Uint8ClampedArray(4*many).fill(255),cover=new Uint8ClampedArray(4*many).fill(255)
 const near=max(2,round(1200/cell)),mean=band.map(b=>around(b,near)),at=(q,i)=>[q[0][i],q[1][i],q[2][i],q[3][i]]
 // Boats, bridges and the trees on the bank are over the river, not in it.
 const wet=Float32Array.from(map.water,(w,i)=>w*(1-smooth(.045,.11,band[3][i]-1.2*band[0][i])))
 // Open water shows best how much lies on top. Cells at the bank follow it, the less the
 // farther away it is: a calm dock says little about the sea outside.
 const open=around(map.water,max(1,round(60/cell))),half=max(1,round(near/2)),nearby=a=>around(around(a,half),half)
 const weight=Float32Array.from(wet,(w,i)=>w>250?(open[i]/255)**4/(band[3][i]+.01):0),amount=nearby(weight)
 const stray=nearby(weight.map((w,i)=>w&&w*strayLight(at(band,i))))
 // The streets of the map share out the light of each spot on the night picture.
 // Wide tiles leave the small streets out. Their light falls on the houses then,
 // the more of it the less grows there.
 const homes=map.zoom>12?.03:map.zoom>11?.08:.2,bare=i=>1-smooth(.05,.5,(band[3][i]-band[0][i])/(band[3][i]+band[0][i]+.002))
 const streets=Float32Array.from(map.streets,(s,i)=>(s+homes*map.built[i]*(.15+2.4*bare(i)**2))/255*(1-wet[i]/255)),usual=around(streets,max(1,round(400/cell)))
 for(let i=0;i<many;i++){
   const share=wet[i]/255,seen=at(band,i),typical=amount[i]>0?stray[i]/amount[i]:.01
   let rgb=share<1?landColour(seen):[0,0,0]
   if(share>0){
     const more=share>.98?min(strayLight(seen),1.3*typical):typical,own=waterColour(lifted(more,at(mean,i),seen,share))
     const rest=share<1?landColour([...lifted(more,at(mean,i),seen,share),seen[3]]):rgb
     rgb=own.map((w,k)=>w*share+rest[k]*(1-share))
   }
   const light=night((i%side+.5-side/2)*cell,(side/2-(i/side|0)-.5)*cell)*min(5,streets[i]/(usual[i]+.02))
   for(let k=0;k<3;k++)colour[4*i+k]=round(255*sqrt(min(1,max(0,rgb[k]))))
   cover.set([round(15*share),lightCode(light),0],4*i)
 }
 return {colour,cover}
}
