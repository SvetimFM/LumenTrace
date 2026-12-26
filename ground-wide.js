// The Earth between the squares of Sentinel-2 and the globe's own cells: what NASA
// shows of land, water, plants and lamps, on a grid around a place. A page can ask
// for the same pictures that optics/surroundings.mjs bakes.
import {side,home,brightest,tangent,lightCode} from './surroundings.js?v=0e2865b371bb'
import {wideLand,marbleColour,wetHue,around,nightLight} from './ground-colour.js?v=0e2865b371bb'
const {min,max,round,floor,sqrt,cos,exp,log,hypot,abs,PI}=Math,many=side*side
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const service='https://gibs.earthdata.nasa.gov/'
export const legend=service+'colormaps/v1.0/MODIS_L3_NDVI.xml'

// A picture in degrees that covers so many metres on all sides of a place.
export function boxAround(place,reach,pixel){
 const lat=reach/111195,lon=lat/cos(min(80,abs(place.lat)+lat)*PI/180)
 const k=111195/pixel,w=min(2048,round(2*lon*cos(place.lat*PI/180)*k)),h=min(2048,round(2*lat*k))
 return {w,h,box:[place.lon-lon,place.lat-lat,place.lon+lon,place.lat+lat]}
}
export const picture=({box,w,h},layer,day)=>service+'wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326&STYLES=&FORMAT=image/png'+
 `&LAYERS=${layer}&TIME=${day}&BBOX=${box.map(x=>x.toFixed(5))}&WIDTH=${w}&HEIGHT=${h}`
// All pictures for one square, by what they show. The days are those of the scenes
// in the middle, because fields are green in June and yellow in August. That
// halves what is left between both satellites around London.
export const pictures=(at,days=[2022,2023,2024,2025,2026].map(year=>year+'-06-14'))=>({
 days:days.map(day=>picture(at,'MODIS_Combined_L3_Nadir-BRDF_Daily',day)),
 green:[...new Set(days.map(day=>max(2024,+day.slice(0,4))+day.slice(4,8)+'01'))].map(month=>picture(at,'VIIRS_NOAA20_L3_NDVI_Monthly',month)),
 marble:[picture(at,'BlueMarble_NextGeneration','2004-06-01')],
 night:[picture(at,'VIIRS_Black_Marble','2016-01-01')]
})
// The scenes of a place to compare with: under a high sun, with leaves on the
// trees. From early May to early September, or half a year later in the south.
export const summer=(day,lat)=>{
 const late=(Date.parse(day)-Date.parse(day.slice(0,4)+'-07-08'))/864e5
 return lat<0?abs(late)>122:abs(late)<61
}
// The index of vegetation comes in colours. Its legend says what they mean.
export function readLegend(xml){
 const index=new Map()
 for(const [,r,g,b,low,high] of xml.matchAll(/rgb="(\d+),(\d+),(\d+)" transparent="false"[^>]*? value="\[([-\d.]+),([-\d.]+)/g))index.set(r<<16|g<<8|b,(+low+ +high)/2)
 return index
}
export function greenOf(pictures,index,i){
 const v=pictures.map(p=>p[4*i+3]?index.get(p[4*i]<<16|p[4*i+1]<<8|p[4*i+2])??0:0).sort((a,b)=>a-b)
 return v[v.length>>1]
}

// The open sea on the globe, from the words of dist/earth-survey.js. Water has its
// own cells there. Where none is near, a bay for example, wider rings follow. sure: how
// much to trust a cell, by its red, green and blue.
export function seaOf(words,sure=()=>1){
 const w=words[0],h=w/2,second=1+w*h
 return (lat,lon)=>{
   const x=(lon+180)/360*w-.5,y=(90-lat)/180*h-.5
   for(let r=1;r<9;r*=2){
     const sum=[0,0,0]
     let n=0
     for(let j=floor(y)-r+1;j<=floor(y)+r;j++)for(let i=floor(x)-r+1;i<=floor(x)+r;i++){
       const k=(i%w+w)%w+max(0,min(h-1,j))*w
       if(words[second+k]>>>24<128)continue
       const v=words[1+k],part=max(.001,(1-abs(i-x)/r)*(1-abs(j-y)/r))*sure((v&255)/255,(v>>>8&255)/255,(v>>>16&255)/255)
       for(let c=0;c<3;c++)sum[c]+=part*(v>>>8*c&255)/255
       n+=part
     }
     if(n>.02)return sum.map(v=>(v/n)**2)
   }
   return [.0003,.0062,.0150]
 }
}

// Ratios of dark colours say little. This much is added to both sides of each.
const onLand=.004,onSea=.0015,more=(v,by,rest)=>by?max(0,(v+rest)*exp(by)-rest):v

// How much brighter the water around a point is than in the wide pictures. Every bay
// goes on from the edge of the fine squares as it is there. blocks: agreement().sea, or
// its land, which varies more from one block to the next. even: over so many metres.
function spread(blocks,cell,even=2000){
 const n=64,step=side*cell/n,grid=new Float32Array(3*(n+1)**2),soft=even**2
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const e=(i-n/2)*step,s=(n/2-j)*step
   let sum=0
   const v=[0,0,0]
   for(const [x,y,count,...higher] of blocks){const part=count/((x-e)**2+(y-s)**2+soft)**2;sum+=part;for(let c=0;c<3;c++)v[c]+=part*higher[c]}
   v.forEach((x,c)=>grid[3*(i+j*(n+1))+c]=sum?x/sum:0)
 }
 return (x,y,c)=>{
   const u=(x+.5)*n/side,w=(y+.5)*n/side,i=min(n-1,floor(u)),j=min(n-1,floor(w)),a=u-i,b=w-j,at=(p,q)=>grid[3*(i+p+(j+q)*(n+1))+c]
   return (1-b)*((1-a)*at(0,0)+a*at(1,0))+b*((1-a)*at(0,1)+a*at(1,1))
 }
}

// The middle repeats the finer square, so that zooming out changes nothing. own: red,
// green, blue, the share of water and the light at night of the cell x, y.
function repeat(finer,x,y,cell,own){
 const inner=1-smooth(.55*home,.95*home,max(abs((x+.5-side/2)*cell),abs((side/2-y-.5)*cell)))
 if(!(inner>0))return
 const f=2*x-side/2+(2*y-side/2)*side,mean=of=>(of(4*f)+of(4*f+4)+of(4*(f+side))+of(4*(f+side)+4))/4
 for(let c=0;c<3;c++)own[c]+=(mean(k=>(finer.colour[k+c]/255)**2)-own[c])*inner
 own[3]+=(mean(k=>finer.cover[k]/15)-own[3])*inner
 own[4]+=(mean(k=>brightest*(finer.cover[k+1]/15)**2)-own[4])*inner
}
function put(colour,cover,i,own){
 for(let c=0;c<3;c++)colour[4*i+c]=round(255*sqrt(min(1,max(0,own[c]))))
 cover[4*i]=round(15*own[3]);cover[4*i+1]=lightCode(own[4]);cover[4*i+2]=0
}

// One square. seen: RGBA of pictures(), as arrays. water: share of each cell from
// the map, 0 to 255. sea: seaOf(). fit: what agreement() found at the place itself.
// It fades out with the distance. finer: the square with cells of half the width.
export function wideSquare(place,cell,at,seen,index,water,sea,fit,finer){
 const {w,h,box}=at,point=tangent(place),land=[0,1,2,3].map(()=>new Float32Array(many)),wet=[0,1,2].map(()=>new Float32Array(many))
 const dry=new Float32Array(many),deep=new Float32Array(many),[marble]=seen.marble
 const soils=new Float32Array(4*w*h).fill(-1),pixel=(box[3]-box[1])*111195/h,parts=max(2,min(4,round(cell/pixel)))
 // Pixels at a bank hold both land and water.
 const bank=round(pixel/cell),near=around(water,max(1,bank)),whole=near.map(v=>v>253),inland=bank?near.map(v=>v<2):water.map(v=>v<5)
 // The colour of land and water in one pixel of the pictures, and how green that
 // land is. The Blue Marble is painted in one colour where the sea is deep. Next to
 // that it has dark water of any hue. Banks of sand and mud are bright.
 const codes=p=>[marble[4*p],marble[4*p+1],marble[4*p+2]]
 function soil(p){
   if(soils[4*p]<0){const green=greenOf(seen.green,index,p);soils.set([...wideLand(seen.days,p,green,codes(p)),smooth(.3,.8,green)],4*p)}
   return soils.subarray(4*p,4*p+4)
 }
 function waters(p,open){
   const own=codes(p),t=smooth(12,28,max(own[0],own[1])),bright=max(...own)
   // Pixels at a bank show land as well, and flats that fall dry show mud. The
   // water there continues the next open one.
   if(own[0]>=own[1]&&bright>8&&bright<60)return null
   const shown=t?marbleColour(own,true):open
   return open.map((v,c)=>v+(shown[c]-v)*t)
 }
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const k=i+j*side,{lat:north,lon:east}=point((i+.5-side/2)*cell,(side/2-j-.5)*cell),open=water[k]>5?sea(north,east):null
   for(let b=0;b<parts;b++)for(let a=0;a<parts;a++){
     const {lat,lon}=point((i+(a+.5)/parts-side/2)*cell,(side/2-j-(b+.5)/parts)*cell)
     const x=max(0,min(w-1,floor((lon-box[0])/(box[2]-box[0])*w))),y=max(0,min(h-1,floor((box[3]-lat)/(box[3]-box[1])*h))),p=x+y*w
     if(water[k]<250)soil(p).forEach((v,c)=>land[c][k]+=v/parts**2)
     const own=open&&whole[k]&&waters(p,open)
     if(own){own.forEach((v,c)=>wet[c][k]+=v);deep[k]++}
   }
   if(water[k]<250)dry[k]=inland[k]?1:.02
   if(deep[k]){for(const q of wet)q[k]/=deep[k];deep[k]=1}else if(open){open.forEach((v,c)=>wet[c][k]=v);deep[k]=.001}
 }
 // Cells at a bank take the mean of whole ones next to them.
 const even=(bands,weight,r)=>{const sum=around(weight,r);return bands.map(b=>around(b.map((v,i)=>v*weight[i]),r).map((v,i)=>v/max(1e-6,sum[i])))}
 const shore=even(land,dry,bank+1),far=even(wet,deep,max(1,round(1200/cell)))
 const local=fit?.sea.length?spread(fit.sea,cell):null
 const night=nightLight(place,at,seen.night[0]),colour=new Uint8ClampedArray(4*many).fill(255),cover=new Uint8ClampedArray(4*many).fill(255),leaves=new Float32Array(many)
 for(let i=0;i<many;i++){
   const x=i%side,y=i/side|0,east=(x+.5-side/2)*cell,north=(side/2-y-.5)*cell,d=hypot(east,north)
   // Water changes from a harbour to the open sea much faster than land.
   const close=exp(-((d/150000)**2)),coast=exp(-((max(0,d-home)/40000)**2)),share=water[i]/255,own=[0,0,0,share,night(east,north)*(1-share)]
   const soil=dry[i]===1?land:shore
   leaves[i]=soil[3][i]
   const sent=share?wetHue(far.map((v,c)=>more(v[i],local&&local(x,y,c)*coast,onSea))):[0,0,0]
   for(let c=0;c<3;c++)own[c]=sent[c]*share+more(soil[c][i],fit&&(fit.bare[c]+(fit.green[c]-fit.bare[c])*leaves[i])*close,onLand)*(1-share)
   if(finer)repeat(finer,x,y,cell,own)
   put(colour,cover,i,own)
 }
 return {colour,cover,leaves}
}
// The same from the land of dist/country.js, whose cells show land or water. known: what
// it says, as colour and cover. fit: agreement() of the finest of these squares. Where
// the fine squares end, every field and every bay goes on in the colour it has there.
export function tiedSquare(cell,known,fit,finer){
 const colour=new Uint8ClampedArray(4*many).fill(255),cover=new Uint8ClampedArray(4*many).fill(255)
 const sea=fit.sea.length?spread(fit.sea,cell):null,land=fit.land.length?spread(fit.land,cell,8000):null
 for(let i=0;i<many;i++){
   const x=i%side,y=i/side|0,far=max(0,hypot((x+.5-side/2)*cell,(side/2-y-.5)*cell)-home),wet=known.cover[4*i]>7,by=wet?sea:land
   const close=exp(-((far/(wet?40000:90000))**2)),own=[0,0,0,known.cover[4*i]/15,brightest*(known.cover[4*i+1]/15)**2]
   for(let c=0;c<3;c++)own[c]=more((known.colour[4*i+c]/255)**2,by&&by(x,y,c)*close,wet?onSea:onLand)
   if(finer)repeat(finer,x,y,cell,own)
   put(colour,cover,i,own)
 }
 return {colour,cover}
}
// How much brighter Sentinel-2 saw bare land, green land and water in the middle of
// a wide square, as logarithms for wideSquare(). fine and wide are what
// groundSquare() and wideSquare() return, ratio cells of one lie across a cell of
// the other, which is so many metres wide. sea and land: rows of east, north, the number
// of cells and the logarithms, in blocks.
export function agreement(fine,wide,ratio,cell){
 const n=side/ratio,block=n/16,blocks=[new Map(),new Map()],land={n:0,bare:0,both:0,green:0,sum:[[0,0],[0,0],[0,0]]}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=4*((side-n)/2+i+((side-n)/2+j)*side),wet=wide.cover[k]
   // What counts for water is where the fine squares end.
   const outside=max(abs(i-n/2),abs(j-n/2))>=.25*n
   if(wet&&(wet<15||!outside))continue
   const mean=[0,0,0]
   let same=true
   for(let y=0;y<ratio;y++)for(let x=0;x<ratio;x++){
     const f=4*(i*ratio+x+(j*ratio+y)*side)
     same&&=fine.cover[f]===wet
     for(let c=0;c<3;c++)mean[c]+=(fine.colour[f+c]/255)**2/ratio**2
   }
   if(!same)continue
   const rest=wet?onSea:onLand,g=wide.leaves?.[k/4]??0,higher=mean.map((v,c)=>log((v+rest)/((wide.colour[k+c]/255)**2+rest)))
   if(outside){
     const x=floor(i/block),y=floor(j/block),of=blocks[wet?0:1],q=of.get(x+16*y)??[((x+.5)*block-n/2)*cell,(n/2-(y+.5)*block)*cell,0,0,0,0]
     q[2]++;higher.forEach((v,c)=>q[3+c]+=v);of.set(x+16*y,q)
   }
   if(!wet){
     land.n++;land.bare+=(1-g)**2;land.both+=g*(1-g);land.green+=g*g
     for(let c=0;c<3;c++){land.sum[c][0]+=higher[c]*(1-g);land.sum[c][1]+=higher[c]*g}
   }
 }
 // The least squares of both. Where all land is alike it says nothing about the
 // other kind, which gets the same.
 const kept=v=>min(1.2,max(-1.2,v)),hold=.05*land.n,a=land.bare+hold,b=land.both-hold,d=land.green+hold,det=a*d-b*b
 const both=land.sum.map(([x,y])=>land.n<100?[0,0]:[kept((x*d-y*b)/det),kept((y*a-x*b)/det)])
 const [sea,ground]=blocks.map((of,k)=>[...of.values()].filter(q=>q[2]>(k?30:3)).map(([x,y,m,...sum])=>[x,y,m,...sum.map(v=>kept(v/m))]))
 return {bare:both.map(v=>v[0]),green:both.map(v=>v[1]),sea,land:ground}
}
