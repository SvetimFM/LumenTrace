// The ground around a pin that somebody has chosen, from the archive of Sentinel-2 while
// the page waits. The squares are those that optics/surroundings.mjs bakes for the
// built-in places. They come from the clearest day instead of the median of nine, and
// other days fill in where that one had clouds.
//
// Every step is a complete set of squares. The first has pixels of 160 m, the last those
// of 10 m. A square that is still on its way has the pixels of the one around it. Beyond
// 40 km follows the land of dist/country.js in the colours of the satellite.
//
// Nothing here asks the network by itself: dist/satellite-worker.js hands in the requests.
import {side,cells,fine,home,near,brightest,withHead} from './surroundings.js?v=1f299a82ae99'
import {passes,clearDays,openImage,look,unusable} from './imagery.js?v=1f299a82ae99'
import {groundSquare,around} from './ground-colour.js?v=1f299a82ae99'
import {agreement,tiedSquare} from './ground-wide.js?v=1f299a82ae99'
import {coverOf} from './ground-map.js?v=1f299a82ae99'
import {squaresAround,readTile} from './country.js?v=1f299a82ae99'
const {min,max,round,floor,abs}=Math,many=side*side,bands=['red','green','blue','nir'],widest=fine-1
const smooth=x=>{const t=min(1,max(0,x));return t*t*(3-2*t)}

// Cells around a cloud are in its haze or in its shadow, which the classes often miss.
const margin=120
// Clouds are wide. Ships, roofs and greenhouses are as white, but in no wider square than
// ninety metres. Where the cells are wider than that they stand alone.
function veil(classes,cell,bad=unusable){
 const r=cell>40?0:round(40/cell),at=Float32Array.from(classes,c=>+(c>0&&bad.has(c))),near=around(at,r||1)
 return around(near.map((v,i)=>+(r?v>.6:at[i]&&v>.17)),r+max(1,round(margin/cell))).map(v=>+(v>1e-6))
}
const clouds=new Set([...unusable].filter(c=>c!==3))
// --- Which days ---
// The rest of the Earth has the leaves and the snow of June (dist/country.js).
const summers=lat=>[2026,2025,2024].map(y=>abs(lat)>23?`${y}-05-20T00:00:00Z/${y}-08-31T23:59:59Z`:`${y}-04-15T00:00:00Z/${y}-09-15T23:59:59Z`)
const always=['2023-01-01T00:00:00Z/2026-09-30T23:59:59Z']
// What counts is how much of the ground a day shows, and most of all near the pin: every
// one of the five squares counts the same. Cells of 320 m are enough to choose.
const rough=side/2,few=rough*rough,pixel=2*cells[widest]
const weight=Float32Array.from({length:few},(_,i)=>1/(((i%rough+.5-rough/2)*pixel/1000)**2+((floor(i/rough)+.5-rough/2)*pixel/1000)**2+1.5))
const share=has=>{let sum=0;for(let i=0;i<few;i++)if(has(i))sum+=weight[i];return sum}
// The best day, and up to three others that see what the ones before did not. shown: how
// much of the ground they show together. The archive has no open sea, which nobody misses.
export async function chooseDays(place,{image,get,post}){
 const seen=[],tried=new Set()
 function choose(){
   const known=new Uint8Array(few),all=share(i=>seen.some(q=>q.classes[i])),chosen=[]
   let shown=0
   while(chosen.length<4&&all){
     let next=null,most=chosen.length?.004:.02
     for(const q of seen)if(!chosen.includes(q)){
       const more=share(i=>q.clear[i]&&!known[i])/all
       if(more>most){most=more;next=q}
     }
     if(!next)break
     next.clear.forEach((c,i)=>known[i]|=c)
     chosen.push(next);shown+=most
   }
   // A second day tells a white roof from a cloud, even if it has nothing to add.
   const other=chosen.length===1&&seen.find(q=>q!==chosen[0]&&share(i=>q.clear[i])>.8*all)
   if(other)chosen.push(other)
   return {chosen,shown}
 }
 async function candidates(years,cloud){
   const days=(await clearDays(place,{years,cloud,post})).filter(d=>!tried.has(d.day)).slice(0,9)
   for(let i=0;i<days.length;i+=3){
     seen.push(...(await Promise.all(days.slice(i,i+3).map(async ({day,satellite})=>{
       tried.add(day)
       try{
         const pass=(await passes(place,{years:[`${day}T00:00:00Z/${day}T23:59:59Z`],cloud:101,limit:40,post})).find(q=>q.name.startsWith(satellite))
         const {classes}=await look(pass,place,pixel,rough,[],image,get),veiled=veil(classes,pixel)
         return {...pass,classes,clear:Uint8Array.from(classes,(c,i)=>+(c>0&&!veiled[i]))}
       }catch(e){if(e.name==='AbortError')throw e;return null}
     }))).filter(q=>q))
     best=choose()
     if(best.shown>.995&&best.chosen.length>1)return
   }
 }
 let best={chosen:[],shown:0}
 await candidates(summers(place.lat),70)
 // The rain of a monsoon lasts all summer.
 if(best.shown<.8)await candidates(always,40)
 if(best.shown<.6)throw Error('No clear day')
 return best.chosen
}

// --- One square ---
// Cell i,j of a square in the one around it, whose cells are twice as wide: channel c of
// those that lie step numbers apart.
function between(a,step,c,i,j){
 const x=(i+.5)/2+side/4-.5,y=(j+.5)/2+side/4-.5,u=floor(x),v=floor(y),s=x-u,t=y-v,p=step*(u+v*side)+c,q=p+step*side
 return (a[p]*(1-s)+a[p+step]*s)*(1-t)+(a[q]*(1-s)+a[q+step]*s)*t
}
const inner=({film,blank})=>({
 film:film.map(f=>Float32Array.from({length:many},(_,i)=>between(f,1,0,i%side,floor(i/side)))),
 blank:Uint8Array.from({length:many},(_,i)=>blank[side/4+(i%side>>1)+(side/4+(floor(i/side)>>1))*side])
})
// What the chosen days show of a square. The first is the measure of all others. For a
// handful of cells no other is worth its files, except in the widest square, from which
// the finer ones take what they lack. Their corners may stay as they are there.
async function visit(place,n,chosen,{image,get}){
 const cell=cells[n],classes=(await Promise.all(chosen.map(q=>look(q,place,cell,side,[],image,get)))).map(k=>k.classes),veils=classes.map(c=>veil(c,cell)),wanted=new Uint32Array(chosen.length)
 // Where no day has a clear view, two of them have to say whether it is a cloud.
 for(let i=0;i<many;i++){const k=classes.findIndex((c,k)=>c[i]&&!veils[k][i]);if(k)wanted[max(0,k<0?classes.findIndex((c,k)=>k&&c[i]):k)]++}
 const looks=await Promise.all(chosen.map((q,k)=>!k||wanted[k]>(n===widest?5:many*.005)?look(q,place,cell,side,bands,image,get,n===widest?.01:.1):null))
 return chosen.map((_,k)=>looks[k]&&{k,film:looks[k].out,classes:looks[k].classes,veiled:veils[k],cloudy:veil(looks[k].classes,cell,clouds)}).filter(v=>v)
}
// In deep shade the archive shows blue woods: it takes off too little haze there. Nothing
// that grows is bluer than it is green. Such cells keep their brightness and get the hue
// of the lit woods around them. Lavender has more red than green.
function unshade(film,cell){
 const [red,green,blue,near]=film,shade=Float32Array.from(red,(r,i)=>{const g=max(.002,green[i]);return smooth((blue[i]/g-.9)/.25)*smooth((near[i]/g-1.2)/.6)*smooth((g-r)/(.1*g))})
 if(!shade.some(v=>v>.1))return
 const r=max(2,round(800/cell)),lit=shade.map((v,i)=>+(v<.05&&near[i]>5*red[i])),part=around(lit,r),mean=film.map(f=>around(lit.map((v,i)=>v*f[i]),r))
 for(let i=0;i<many;i++)if(shade[i]&&part[i]>.01){
   const by=(red[i]+green[i]+blue[i])/(mean[0][i]+mean[1][i]+mean[2][i])
   film.forEach((f,b)=>f[i]+=(mean[b][i]*by-f[i])*shade[i])
 }
}
// The four bands of a square out of those of its days. ties: what turns the bands of a
// day into those of the first. outer: the same of the square around it. blank: cells that
// no day shows, there neither.
function merge(days,ties,outer,cell){
 const [first,...others]=days,wider=outer&&inner(outer),film=bands.map(()=>new Float32Array(many)),blank=new Uint8Array(many)
 const good=days.map(d=>Uint8Array.from(d.classes,(c,i)=>+(c>0&&!d.veiled[i])))
 others.forEach((d,o)=>{
   const own=good[o+1],both=i=>good[0][i]&&own[i]
   // Another day has another sun and other haze. The ground that both saw is the same.
   ties[d.k]??=bands.map((_,b)=>{
     let n=0,x=0,y=0,xx=0,xy=0
     for(let i=0;i<many;i++)if(both(i)){const u=d.film[b][i],v=first.film[b][i];n++;x+=u;y+=v;xx+=u*u;xy+=u*v}
     if(n<many*.01)return [0,1]
     const by=min(1.6,max(.6,(xy/n-x*y/n/n+2.5e-5)/(xx/n-x*x/n/n+2.5e-5)))
     return [y/n-by*x/n,by]
   })
   d.film=d.film.map((f,b)=>f.map((v,i)=>d.classes[i]?ties[d.k][b][0]+ties[d.k][b][1]*v:0))
   // The classes miss small clouds and the shadows of clouds: white where the other day
   // has ground, or dark where it has bright leaves. That day does not count there.
   const hides=[0,1].map(()=>new Float32Array(many)),at=(q,i)=>q.film.map(f=>f[i])
   for(let i=0;i<many;i++)if(both(i)){
     const two=[at(first,i),at(d,i)],white=[0,1].map(a=>{const [r,g,v]=two[a],[R,G,V]=two[1-a];return v>.75*r&&min(r-R,g-G,v-V)>.03+.4*V&&[first,d][a].classes[i]!==11})
     for(const a of [0,1]){const [r,g,,n]=two[a],[R,G,,N]=two[1-a];hides[a][i]=+(white[a]||!white[1-a]&&N>.12&&n<.55*N&&r<R&&g<G)}
   }
   ;[good[0],own].forEach((q,a)=>{const near=around(hides[a],max(1,round(30/cell)));for(let i=0;i<many;i++)if(near[i]>.3)q[i]=0})
   // Tides, mud and ripe fields change from place to place. Close to where both days are
   // clear, one continues the other.
   const r=max(2,round(1500/cell)),both1=Float32Array.from(own,(v,i)=>v&good[0][i]),part=around(both1,r)
   d.film.forEach((f,b)=>{const more=around(both1.map((v,i)=>v&&first.film[b][i]-f[i]),r);for(let i=0;i<many;i++)if(d.classes[i])f[i]+=more[i]/(part[i]+.02)})
 })
 // Where every day has a cloud or a shadow, and they look alike, it is a white roof, a
 // quarry or a dark harbour. Where the other days were not worth their files, the wider
 // square knows. What two days call a shadow is dark ground.
 const blurred=q=>q.film.map(f=>around(f,max(1,round(80/cell)))),mean=blurred(first),same=new Uint8Array(many)
 const alike=(a,b)=>abs(a-b)<.01+.2*max(a,b)
 for(const d of others){const own=blurred(d);for(let i=0;i<many;i++)if(d.classes[i]&&(!first.cloudy[i]&&!d.cloudy[i]||mean.every((f,b)=>alike(f[i],own[b][i]))))same[i]=1}
 if(!others.length&&wider)for(let i=0;i<many;i++)if(!wider.blank[i]&&mean.every((f,b)=>alike(f[i],wider.film[b][i])))same[i]=1
 // One day fades into the next over a hundred metres.
 const reach=max(1,round(100/cell)),fades=good.map(q=>around(Float32Array.from(q),reach).map((v,i)=>q[i]&&smooth(2*v-1)))
 const lent=new Float32Array(many)
 for(let i=0;i<many;i++){
   let left=1,sum=0
   const add=(d,w)=>{sum+=w;film.forEach((f,b)=>f[i]+=w*d.film[b][i])}
   days.forEach((d,k)=>{if(good[k][i]){add(d,left*fades[k][i]+.001);left*=1-fades[k][i]}})
   if(!sum&&same[i]&&first.classes[i])add(first,1)
   if(sum){film.forEach(f=>f[i]/=sum);continue}
   blank[i]=wider?wider.blank[i]:1
   if(wider){film.forEach((f,b)=>f[i]=wider.film[b][i]);lent[i]=1-blank[i]}
 }
 // The wider square fades in where it has to help out.
 if(lent.some(v=>v)){
   const part=around(lent,reach)
   for(let i=0;i<many;i++)if(part[i]&&!lent[i]&&!blank[i])film.forEach((f,b)=>f[i]+=(wider.film[b][i]-f[i])*smooth(2*part[i]))
 }
 if(!wider)grow(film,blank)
 unshade(film,cell)
 return {film,blank}
}
// What no day shows continues its surroundings, for all that takes the mean of a
// neighbourhood. Its own colour comes from fill().
function grow(film,blank){
 const known=blank.map(v=>+!v)
 if(!known.some(v=>v))throw Error('No clear day')
 for(let r=2;known.some(k=>!k);r*=3){
   const part=around(Float32Array.from(known),r),sums=film.map(b=>around(b.map((v,i)=>known[i]?v:0),r))
   for(let i=0;i<many;i++)if(!known[i]&&part[i]>1e-6){film.forEach((b,c)=>b[i]=sums[c][i]/part[i]);known[i]=1}
 }
}
// Blank cells are those of the square around this one, and so is a soft rim.
const rim=600
function fill({colour,cover},blank,wider,cell){
 if(!blank.some(v=>v))return
 const near=around(Float32Array.from(blank),max(1,round(rim/cell)))
 for(let i=0;i<many;i++){
   const k=4*i,t=min(1,2*near[i]),part=blank[i]?1:t*t*(3-2*t)
   if(!part||!blank[i]&&wider.cover[k]>7!==cover[k]>7)continue
   for(let c=0;c<3;c++)colour[k+c]=round(colour[k+c]+(wider.colour[k+c]-colour[k+c])*part)
   if(blank[i]){cover[k]=wider.cover[k];cover[k+1]=wider.cover[k+1]}
 }
}
// Water that has no map: it swallows the near infrared.
const dark=([,green,,near])=>({water:Uint8Array.from(near,(v,i)=>v<.12&&(green[i]-v)/(green[i]+v+.002)>.15?255:0),built:new Uint8Array(many),streets:new Uint8Array(many),zoom:14})
// A square as it looks in the pixels of the one around it.
export function closer({colour,cover}){
 const out={colour:new Uint8ClampedArray(4*many).fill(255),cover:new Uint8ClampedArray(4*many).fill(255)}
 for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k+=4)for(let c=0;c<3;c++){
   out.colour[k+c]=round(between(colour,4,c,i,j))
   out.cover[k+c]=round(between(cover,4,c,i,j))
 }
 return out
}

// --- All squares ---
const layout={side,cells,source:near.source,shaded:home}
// The land of the globe comes as words. Take one square of it apart.
function apart(words,level){
 const colour=new Uint8ClampedArray(4*many).fill(255),cover=new Uint8ClampedArray(4*many).fill(255),first=words.length-many*(4-level)
 for(let i=0,j=0;i<many;i++,j+=4){
   const w=words[first+i]
   colour[j]=w&255;colour[j+1]=w>>>8&255;colour[j+2]=w>>>16&255
   cover[j]=w>>>28;cover[j+1]=w>>>24&15;cover[j+2]=0
 }
 return {colour,cover}
}
// Light at night east and north of the pin, from the cells of a square of the land.
function lampsOf({cover},cell){
 const light=Float32Array.from({length:many},(_,i)=>brightest*(cover[4*i+1]/15)**2)
 return (east,north)=>{
   const x=max(0,min(side-1.001,east/cell+side/2-.5)),y=max(0,min(side-1.001,side/2-north/cell-.5)),i=floor(x),j=floor(y),s=x-i,t=y-j,k=i+j*side
   return (light[k]*(1-s)+light[k+1]*s)*(1-t)+(light[k+side]*(1-s)+light[k+side+1]*s)*t
 }
}
function pack(place,parts,source){
 const words=withHead(place,{...layout,source})
 parts.forEach(({colour,cover},level)=>{
   for(let i=words.length-many*(parts.length-level),j=0;j<4*many;i++,j+=4)
     words[i]=colour[j]|colour[j+1]<<8|colour[j+2]<<16|cover[j]<<28|cover[j+1]<<24
 })
 return words
}
// Steps of {words, source}, from pixels of 160 m to those of 10 m. get(url,first,last):
// bytes of a file, post(url,body): an answer of the catalogue, tile: the map of
// dist/mapdata.js, read and survey: as for squaresAround(), finest: 1 leaves out the
// pixels of 10 m. Whoever wants to stop lets the requests fail.
export async function* groundOf(place,{get,post,tile,read=readTile,survey=null,finest=0}){
 const open=new Map(),image=url=>open.get(url)??open.set(url,openImage(url,get)).get(url),how={image,get,post}
 const [chosen,country]=await Promise.all([chooseDays(place,how),squaresAround(place,{side,cells:cells.slice(fine)},read,survey)])
 const lands=[0,1,2,3].map(level=>apart(country,level)),night=lampsOf(lands[1],cells[fine+1]),ties=[],parts=[]
 // The files of the next step are on their way while this one is made.
 const load=n=>{
   const step=Promise.all([visit(place,n,chosen,how),coverOf(place,cells[n],side,{tile}).catch(e=>{if(e.name==='AbortError')throw e;return null})])
   step.catch(()=>{})
   return step
 }
 let own=null
 for(let n=widest,coming=load(n);n>=finest;n--){
   const [seen,map]=await coming
   if(n>finest)coming=load(n-1)
   own=merge(seen,ties,own,cells[n])
   parts[n]=groundSquare(cells[n],own.film,map??dark(own.film),night)
   if(n===widest){
     // What no day shows says nothing about the colours of the wide land.
     const fit=agreement({colour:parts[n].colour,cover:parts[n].cover.map((v,i)=>i%4||!own.blank[i>>2]?v:255)},lands[0],2,cells[fine])
     fill(parts[n],own.blank,closer(tiedSquare(cells[fine],lands[0],fit)),cells[n])
     for(let l=0;l<4;l++)parts[fine+l]=tiedSquare(cells[fine+l],lands[l],fit,parts[fine+l-1])
   }
   else fill(parts[n],own.blank,closer(parts[n+1]),cells[n])
   for(let l=n-1;l>=0;l--)parts[l]=closer(parts[l+1])
   yield {words:pack(place,parts,cells[n]),source:cells[n],days:chosen.map(q=>q.name.slice(-10))}
 }
}
