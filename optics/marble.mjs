// What the maps of the whole Earth mean. The same ground in the surface
// reflectance of Sentinel-2, in every climate, tells how much of it MODIS
// measures, and which colours stand behind NASA's Blue Marble. That picture was
// made to be looked at: deserts are too red in it and forests almost black.
//
//   node optics/marble.mjs CACHE
//
// needs @napi-rs/canvas (NODE_PATH). Writes optics/measured/{marble,modis}.csv and
// prints the coefficients of overLand, overWater, likeSentinel, bareBlue, leafBlue
// and greenLike in dist/ground-colour.js. CACHE keeps the sums of each site. Without
// it 110 sites read about 600 MB.
import {createRequire} from 'node:module'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {passes,openImage,resample} from '../dist/imagery.js'
import {tangent} from '../dist/surroundings.js'
import {landColour,waterColour,strayLight,lifted,marbleTerms,clearest} from '../dist/ground-colour.js'
import {boxAround,pictures,picture,legend,readLegend,greenOf} from '../dist/ground-wide.js'
const {max,min,log,sqrt,round,floor,cos,PI}=Math

// 5 degrees of latitude hold the names of the sites apart, not their borders.
const sites=`sahara 25.5 8,tibesti 20.5 17.5,libya 26 22,nubia 20.5 31,rubalkhali 19.5 50.5,nafud 28 41,lut 30.5 58.8,taklamakan 38.9 82.5
gobi 43 104,thar 27 71,namib -24.7 15.5,kalahari -24 21,karoo -31.5 22,simpson -25 137,sandy -21 124.5,nullarbor -30.8 129,atacama -23.5 -69
patagonia -46 -69,uyuni -20.2 -67.5,altiplano -17.5 -68.5,sonora 32 -114,basin 39.5 -117,plateau 37 -110,plains 40 -100,iowa 42 -93.5
appalachia 36.5 -81.5,florida 28 -81.3,quebec 52 -72,alaska 66 -152,tundra 66 -105,taiga 62 100,yakutia 63 125,bog 60 75,sweden 64 18
russia 52 38,ukraine 48.5 33,germany 51 10,poland 52.5 19,france 47 1.5,spain 39.5 -4,po 45.2 9.8,greece 39.5 22,turkey 39 34,caucasus 42.5 43.5
kazakhstan 48 68,mongolia 47.5 105,manchuria 46 127,chinaplain 36 116,loess 37 109,sichuan 30.5 104.5,southchina 25 113,tibet 32.5 88
himalaya 28.2 85,deccan 18 77,ganges 26.5 82,thailand 16 102,borneo 1 114,newguinea -6 143,congo -1 22,sahel 14 5,ethiopia 9 39,kenya -1 37
zambia -14 27,madagascar -19 46.5,amazon -4 -62,rondonia -10.5 -62.5,cerrado -13 -46,pampas -35 -61,saopaulo -21 -48,llanos 8 -68
mexico 20.5 -101,yucatan 20.5 -89,greenland 69.5 -49,vatna 64.4 -16.8,iceland 64.9 -18.5,newzealand -43.8 171,alps 46.5 8,iberia 41.5 -1
ireland 53 -8,scotland 57 -4.5,egypt 30.8 31
bahamas 24.3 -77.7,floridabay 24.95 -80.9,reef -16.4 145.9,maldives 4.2 73.45,redsea 27.7 33.95,gulf 24.9 53.2,baltic 59.4 23,caspian 45.3 49
yangtze 31.4 122.1,huron 43.6 -82,victoria -1 33.6,baikal 52.2 105.9,titicaca -16 -69.3,balkhash 46.4 74.3,superior 47 -87.5,balaton 46.8 17.7
northsea 53.7 7.9,laplata -34.8 -57.6,ladoga 60.5 31.5,winnipeg 51 -97,erie 41.8 -83.2,chad 13.1 14.5,azov 46 37.2,adriatic 45.2 12.9
channel 50.6 0,ganga 21.7 89,chesapeake 37.8 -76.1,tonle 12.8 104.1,aralsea 46.5 60.8,bigbank 25.2 -79`.split(/[,\n]/).map(line=>{
 const [name,lat,lon]=line.trim().split(' ')
 return {name,lat:+lat,lon:+lon}
})

// --- Sums over blocks of 5 km ---
const side=256,cell=160,block=32,years=[2025,2024,2023,2022].map(y=>`${y}-05-20T00:00:00Z/${y}-07-15T23:59:59Z`)
const get=async(url,first,last)=>{
 for(let k=0;;k++)try{
   const r=await fetch(url,{headers:last?{Range:`bytes=${first}-${last}`}:{},signal:AbortSignal.timeout(90000)})
   if(!r.ok)throw Error(r.status+' '+url)
   return new Uint8Array(await r.arrayBuffer())
 }catch(e){if(k>=4)throw e;await new Promise(r=>setTimeout(r,1500*2**k))}
}
const post=async(url,body)=>{
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error(r.status+' '+url)
 return r.json()
}
const usable=c=>c>=4&&c!==8&&c!==9&&c!==10
// A row holds the means of red, green, blue and near infrared (Sentinel-2), of the
// three codes of the Blue Marble, and the shares of water and snow.
async function read(url,{w,h},{createCanvas,loadImage}){
 const c=createCanvas(w,h).getContext('2d')
 c.drawImage(await loadImage(Buffer.from(await get(url))),0,0)
 return c.getImageData(0,0,w,h).data
}
async function sample(p,{createCanvas,loadImage}){
 const list=await passes(p,{years,cloud:20,limit:60,reach:15000,post})
 for(const q of list)q.cloud=q.scenes.reduce((s,x)=>s+x.cloud*(100-x.empty),0)/max(1,q.scenes.reduce((s,x)=>s+100-x.empty,0))
 list.sort((a,b)=>a.cloud-b.cloud)
 let best=null
 for(const q of list.slice(0,4)){
   const data=[0,1,2,3].map(()=>new Float32Array(side*side)),kind=new Uint8Array(side*side)
   for(const s of q.scenes){
     const read=async(band,smooth)=>resample(await openImage(s.files[band],get),s.epsg,p,cell,side,get,smooth),classes=await read('scl',false)
     if(!classes)continue
     const bands=await Promise.all(['red','green','blue','nir'].map(band=>read(band)))
     for(let i=0;i<side*side;i++)if(!kind[i]&&classes.data[i]>0&&bands.every(b=>b&&b.data[i]>0)){
       kind[i]=classes.data[i]
       bands.forEach((b,k)=>data[k][i]=(b.data[i]-(s.shifted?0:1000))*1e-4)
     }
   }
   const clear=kind.reduce((n,c)=>n+usable(c),0)/side**2
   if(!best||clear>best.clear)best={clear,data,kind,name:q.name}
   if(clear>.9)break
 }
 if(!best||best.clear<.1)return {rows:[]}
 const area=boxAround(p,cell*side*.55,460),{w,h,box}=area,pixels=await read(picture(area,'BlueMarble_NextGeneration','2004-06-01'),area,{createCanvas,loadImage}),at=tangent(p),rows=[]
 for(let y0=0;y0<side;y0+=block)for(let x0=0;x0<side;x0+=block){
   const sum=new Float64Array(9)
   let n=0
   for(let y=y0;y<y0+block;y++)for(let x=x0;x<x0+block;x++){
     const k=x+y*side
     if(!usable(best.kind[k]))continue
     const {lat,lon}=at((x+.5-side/2)*cell,(side/2-y-.5)*cell),o=4*(floor((lon-box[0])/(box[2]-box[0])*w)+w*floor((box[3]-lat)/(box[3]-box[1])*h))
     n++;best.data.forEach((d,b)=>sum[b]+=d[k])
     for(let b=0;b<3;b++)sum[4+b]+=pixels[o+b]
     sum[7]+=best.kind[k]===6;sum[8]+=best.kind[k]===11
   }
   if(n>.8*block*block)rows.push([...sum].map(v=>v/n))
 }
 return {pass:best.name,rows}
}

// The whole square in the pictures that wideSquare() uses: mean bands of the
// clearest June and mean index of vegetation.
let key
async function modis(p,canvas){
 const area=boxAround(p,cell*side/2,460),urls=pictures(area),all=list=>Promise.all(list.map(url=>read(url,area,canvas)))
 key??=get(legend).then(b=>readLegend(new TextDecoder().decode(b)))
 const [days,green,index]=await Promise.all([all(urls.days),all(urls.green),key]),sum=[0,0,0,0]
 let n=0
 for(let i=0;i<area.w*area.h;i++){
   const seen=clearest(days,i)
   if(!seen)continue
   n++;seen.forEach((v,k)=>sum[k]+=v);sum[3]+=greenOf(green,index,i)
 }
 return n>.9*area.w*area.h?sum.map(v=>v/n):null
}

// --- From sums to colours ---
// Land without water, and water without land. Salt lakes, floods and banks that
// moved since 2004 are neither.
export function colours(name,rows){
 const out=[]
 for(const r of rows){
   const seen=r.slice(0,4),codes=r.slice(4,7),[water,snow]=r.slice(7)
   if(water<=.03&&min(seen[0],seen[1],seen[2])>0)out.push(['land',name,codes,landColour(seen)])
   else if(water>=.97&&snow<=.02){
     const bands=seen.map(v=>max(0,v))
     out.push(['water',name,codes,waterColour(lifted(strayLight(bands),bands,bands,1)).map(v=>max(0,v)),bands[3]])
   }
 }
 return out
}
// The b of the least squares X b = t, with weights.
function least(X,t,weights,hold=0){
 const n=X[0].length,A=Array.from({length:n},()=>new Float64Array(n+1))
 X.forEach((x,i)=>{const q=weights[i]**2;for(let j=0;j<n;j++){for(let k=0;k<n;k++)A[j][k]+=q*x[j]*x[k];A[j][n]+=q*x[j]*t[i]}})
 for(let j=0;j<n;j++)A[j][j]+=hold
 for(let j=0;j<n;j++){
   const p=A.reduce((best,row,k)=>k>=j&&Math.abs(row[j])>Math.abs(A[best][j])?k:best,j);[A[j],A[p]]=[A[p],A[j]]
   for(let k=0;k<n;k++)if(k!==j){const f=A[k][j]/A[j][j];for(let q=j;q<=n;q++)A[k][q]-=f*A[j][q]}
 }
 return A.map((row,j)=>row[n]/row[j])
}
// Least squares on the logarithm of the colour, every site with the same weight
// and strays with less. rows: [site, codes, colour, near infrared]
export function fit(rows,water){
 const count={}
 for(const [site] of rows)count[site]=(count[site]??0)+1
 const X=rows.map(r=>marbleTerms(r[1],water)),floorOf=water?.006:.012
 const own=rows.map(r=>1/sqrt(count[r[0]])/(water?1+r[3]/.02:1))
 return [0,1,2].map(c=>{
   const t=rows.map(r=>log(r[2][c]+floorOf))
   let u=own,b
   for(let round=0;round<12;round++){
     b=least(X,t,u,1e-6)
     u=own.map((w,i)=>w/sqrt(1+((t[i]-X[i].reduce((s,x,j)=>s+x*b[j],0))/(water?.35:.25))**2))
   }
   return b
 })
}

// y = a x + … + b for any number of x, with relative errors and little weight for
// strays.
export function line(y,...x){
 const X=y.map((_,i)=>[...x.map(column=>column[i]),1])
 let u=y.map(v=>1/(v+.01)),a
 for(let round=0;round<30;round++){
   a=least(X,y,u)
   u=y.map((v,i)=>1/(v+.01)/sqrt(1+((v-X[i].reduce((s,q,j)=>s+q*a[j],0))/(v+.01)/.12)**2))
 }
 return a
}
// The bands of Sentinel-2 from those of MODIS, columns of the same landscapes. Blue
// is wider for Sentinel-2 and reaches into the green, which tells all of it where
// plants grow.
export function bandsLike(red,green,blue,index,own){
 const some=(column,test)=>column.filter((_,i)=>test(index[i])),bare=n=>n<.5,leaf=n=>n>.55
 return {
   likeSentinel:[line(own[0],red),line(own[1],green)],
   bareBlue:line(some(own[2],bare),some(green,bare),some(blue,bare)),
   leafBlue:line(some(own[2],leaf),some(green,leaf))
 }
}

// An index around zero has no relative error.
export function greenLine(x,y){
 const [a,b]=line(y.map(v=>v+1),x.map(v=>v+1))
 return [a,a+b-1]
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const cache=process.argv[2]
 if(!cache)throw Error('Name a folder for the cache')
 mkdirSync(cache,{recursive:true})
 const file=cache+'/marble-sites.json',done=existsSync(file)?JSON.parse(readFileSync(file)):{}
 const dry=q=>q.rows.filter(r=>r[7]<=.03&&min(r[0],r[1],r[2])>0),snowy=q=>q.rows.some(r=>r[8]>.02)
 const queue=sites.filter(p=>!done[p.name]||done[p.name].modis===undefined),canvas=queue.length?createRequire(import.meta.url)('@napi-rs/canvas'):null
 await Promise.all([0,1,2,3].map(async()=>{
   while(queue.length){
     const p=queue.shift(),own=done[p.name]??=await sample(p,canvas)
     own.modis=dry(own).length>40&&!snowy(own)?await modis(p,canvas):null
     writeFileSync(file,JSON.stringify(done))
     console.log(p.name,own.pass??'nothing clear',own.rows.length,own.modis?'both':'')
   }
 }))
 // Four rows of neighbours say little more than one. A quarter is enough here.
 const rows=sites.flatMap(p=>colours(p.name,done[p.name].rows).filter((_,i)=>i%4===1)),lines=['kind,site,marble red,marble green,marble blue,red,green,blue,near infrared']
 for(const [kind,site,codes,rgb,near=0] of rows)lines.push([kind,site,...codes.map(v=>+v.toFixed(1)),...rgb.map(v=>round(1e4*v)),round(1e4*near)].join())
 writeFileSync(new URL('./measured/marble.csv',import.meta.url),lines.join('\n')+'\n')
 for(const kind of ['land','water']){
   const own=lines.slice(1).map(l=>l.split(',')).filter(l=>l[0]===kind).map(l=>[l[1],l.slice(2,5).map(Number),l.slice(5,8).map(v=>v*1e-4),l[8]*1e-4])
   console.log(kind,own.length,JSON.stringify(fit(own,kind==='water').map(r=>r.map(v=>+v.toFixed(4)))))
 }
 // Where a veil of clouds stayed in every June there is nothing to compare.
 const both=sites.filter(p=>done[p.name].modis).map(p=>{
   const rows=dry(done[p.name]),mean=[0,1,2,3].map(k=>rows.reduce((s,r)=>s+r[k],0)/rows.length)
   return [p.name,...done[p.name].modis,...mean]
 }).filter(r=>!(r[4]>.5&&r[3]>.05))
 writeFileSync(new URL('./measured/modis.csv',import.meta.url),['site,modis red,modis green,modis blue,index of vegetation,red,green,blue,near infrared',
   ...both.map(([name,...v])=>[name,...v.map(x=>+x.toFixed(4))].join())].join('\n')+'\n')
 const column=k=>both.map(r=>+r[k].toFixed(4)),round4=v=>v.map(x=>+x.toFixed(4))
 for(const [name,v] of Object.entries(bandsLike(...[1,2,3,4].map(column),[5,6,7].map(column))))console.log(name,JSON.stringify(v[0].map?v.map(round4):round4(v)))
 console.log(both.length,'landscapes',
   'greenLike',JSON.stringify(round4(greenLine(both.map(r=>+r[4].toFixed(4)),both.map(r=>(r[8]-r[5])/(r[8]+r[5]))))))
}
