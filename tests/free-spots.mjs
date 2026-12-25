import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {landAround,installSurvey,packSurvey} from '../dist/earth-survey.js'
import {shores} from '../dist/earth-coast.js'
import {banksAround} from '../dist/country.js'
import {snowDrop,shifted,waterline} from '../dist/relief.js'
import {groundMesh} from '../dist/earth-ground.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {mountSurvey,mountCountry,readSurvey,globe,openCountry,landCover} from './survey-fixture.mjs'
import {installGround} from '../dist/surroundings.js'
// A pin that nobody has mapped gets the country that the map of the globe knows:
// hills as high as they are there, its colour, its coast, its woods and its snow.
await mountSurvey()
const {min,max,abs,log,sqrt,sin,cos,hypot,PI}=Math,show=(...a)=>process.env.SHOW&&console.log(...a)
const lenses=['dist/lens.wasm','dist/lens-scalar.wasm'].map(f=>engine(new WebAssembly.Module(read(f)))),type=read('dist/type.bin')

// --- Relief ---
const span=g=>max(...g.relief.y)-min(...g.relief.y)
for(const [name,lat,lon,least,most] of [['Beauce',48.1,1.8,20,330],['Paris',48.87,2.3,20,330],['Sahara',23,10,20,700],
 ['Mont Blanc',45.92,6.87,1600,4200],['Kathmandu',27.7,85.3,2200,6500]]){
 const {g}=await openCountry(lat,lon);show(name,'relief',span(g).toFixed(0),'m')
 assert(span(g)>=least&&span(g)<=most,`${name} has hills of ${span(g)} m`)
}

// --- Coast ---
// The land around a pin ends where the coast of the country runs, and none is missing.
// Whoever pins the water sees the coast from there. No land hangs over the water.
{
 const {g}=await openCountry(50.1,-5.6),{wet,y}=g.relief
 assert(wet?.includes(1)&&wet.includes(0),'Cornwall has land and sea')
 assert(y.every((v,i)=>!wet[i]||v<=0),'the sea has no hills')
 assert.equal((await openCountry(48.1,1.8)).g.relief.wet,undefined,'Beauce has no coast');assert.equal((await openCountry(40,-40)).g.relief,undefined,'the Atlantic has no coast')
 for(const [name,lat,lon,afloat] of [['Cornwall',50.1,-5.6],['Naples',40.8,14.2],['Rio',-22.9,-43.2],['Athens',37.9,23.7,1],['Amalfi',40.6,14.55,1]]){
   const {g}=await openCountry(lat,lon),near=800,far=26000,share=await banksAround(lat,lon,40000,landCover),dry=(...q)=>share(...q)>.5
   assert.equal(g.biome==='sea',!!afloat,name)
   let sea=0,land=0
   const edges=new Map()
   for(const [ax,ay,az,,bx,by,bz,,cx,,,,cy,cz] of groundMesh(g,'2026-06-14')){
     const corners=[[ax,ay,az],[bx,by,bz],[cx,cy,cz]]
     corners.forEach((p,i)=>{const e=[p,corners[(i+1)%3]].map(p=>p.map(v=>v.toFixed(3)).join()).sort().join(' ');edges.set(e,edges.has(e)?null:[p,corners[(i+1)%3]])})
     const area=abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax))/2
     for(let k=0;k<4;k++){
       let u=(k*.618034+.21)%1,v=(k*.7548777+.37)%1
       if(u+v>1){u=1-u;v=1-v}
       const x=ax+u*(bx-ax)+v*(cx-ax),z=az+u*(bz-az)+v*(cz-az),r=hypot(x,z)
       if(r<near||r>far)continue
       if(dry(...shifted(lat,lon,x,z)))land+=area/4;else sea+=area/4
     }
   }
   for(const e of edges.values())if(e?.every(([x,,z])=>hypot(x,z)>35500))for(const [x,y,z] of e)assert(abs(y-waterline(x,z))<3.1,name+' ends in a cliff')
   // Where the mesh ends before its rim is the shore, as low as the water.
   let shore=0
   for(const e of edges.values())if(e?.every(([x,,z])=>hypot(x,z)<35000)){shore++;for(const [x,y,z] of e)assert(abs(y-waterline(x,z))<.01,`${name}: the shore hangs ${y-waterline(x,z)} m over the water`)}
   assert(shore>40,name+' has no shore')
   let known=0
   for(let i=0;i<9000;i++){const r=sqrt(near**2+(i+.5)/9000*(far**2-near**2)),a=i*2.399963;known+=dry(...shifted(lat,lon,r*sin(a),r*cos(a)))/9000}
   known*=PI*(far**2-near**2);show(name,'land drawn',(land/known).toFixed(3),'of the map, in the sea',(sea/land).toFixed(4))
   if(!process.env.SHOW)assert(sea<.013*land&&land>.92*known&&land<1.02*known,`${name}: ${land/known} of its land is drawn, and ${sea/land} in the sea`)
 }
}

// Islands that the map of the globe has lost are no open sea.
for(const [name,lat,lon] of [['Santorini',36.41,25.45],['Malta',35.89,14.43],['Capri',40.55,14.23]])assert.notEqual((await openCountry(lat,lon)).g.biome,'sea',name)

// --- Plants ---
for(const [name,lat,lon,least,most] of [['Greenland',72,-40,0,0],['Antarctica',-80,0,0,0],['Sahara',23,10,1,60],['Amazon',-4,-62,900,1e4]]){
 const {g}=await openCountry(lat,lon);show(name,'plants',g.trees.length)
 assert(g.trees.length>=least&&g.trees.length<=most,`${name} has ${g.trees.length} plants`)
}

// Dark lava is no wood. Dark woods of any hue are.
for(const [name,lat,lon,least,most] of [['Iceland',64.3,-18.4,0,.05],['Amazon',-4,-62,.9,1],['Miombo',-12,25,.5,1],['Lapland',68.5,24,.5,1],['Black Forest',48,8.2,.3,1]]){
 const {g}=await openCountry(lat,lon);show(name,'woods',g.woods.toFixed(2),'plants',g.plants.toFixed(2))
 if(!process.env.SHOW)assert(g.woods>=least&&g.woods<=most,`${name}: ${g.woods} of it is wooded`)
}

// --- Colour ---
// Both pictures from 3 km show the same reflectance. A place and the bare globe are
// exposed differently, so each is measured against its own black and grey ground,
// or against two kinds of white where there is ice.
const n=24,look={weather:0,haze:0,rain:0,yaw:0,pitch:PI/2,lens:24}
function mean(lens,{geometry,dynamic,params},samples=2){
 params[1852]=-9;lens.upload(geometry,dynamic,type);lens.set(params)
 const f=lens.batch(n,n,0,n,0,samples),sum=[0,0,0]
 for(let i=0;i<f.length;i++)sum[i%3]+=f[i]/(n*n*samples)
 return sum
}
// Each returns a function that builds the frame with the map that is installed then.
const pinned=async(lat,lon,extra={})=>{const {s,city}=await openCountry(lat,lon,{...look,...extra});return ()=>sceneFrame(s,{city,aspect:1,instant:true})}
const planet=(lat,lon,extra={})=>()=>{const {scene,projection}=globe(lat,lon,3000,12,n,n,{...look,eye:{lat,lon},manualHeading:true,...extra});return sceneFrame(scene,{projection,aspect:1,instant:true})}
const measured=await readSurvey(),fill=v=>new Uint8ClampedArray(4*2048*1024).fill(v)
const flat=albedo=>packSurvey(2048,fill(Math.round(255*Math.sqrt(albedo))),k=>fill(k===2||k===3?128:0))
const soil=[0,.2].map(v=>[v,flat(v)]),ice=[.55,.8].map(v=>[v,flat(v)])
function reflectance(lens,frame,[[a,dark],[b,light]]){
 const [seen,low,high]=[measured,dark,light].map(words=>{installSurvey(words);return mean(lens,frame())})
 installSurvey(measured)
 return seen.map((v,i)=>a+(b-a)*(v-low[i])/(high[i]-low[i]))
}
for(const [name,lat,lon,limit] of [['Beauce',48.1,1.8,.2],['Sahara',23,10,.2],['Amazon',-4,-62,.2],['Greenland',72,-40,.2],['Punjab',30.5,75.5,.2]]){
 const frame=await pinned(lat,lon),like=lat>70?ice:soil,here=reflectance(lenses[0],frame,like),there=reflectance(lenses[0],planet(lat,lon),like),same=reflectance(lenses[1],frame,like)
 const off=here.map((v,i)=>log(v/there[i]));show(name,'pin',here.map(v=>v.toFixed(3)).join(' '),'globe',there.map(v=>v.toFixed(3)).join(' '),'map',landAround(lat,lon).colour.map(v=>v.toFixed(3)).join(' '),'off',off.map(v=>v.toFixed(2)).join(' '))
 if(!process.env.SHOW)assert(off.every(v=>abs(v)<limit),`${name}: ${off} from the globe`)
 same.forEach((v,i)=>assert(abs(v-here[i])<=2e-3*here[i],'both kernels'))
}

// --- Structure ---
// Level country without a map is as varied as satellites see land, and not more: see
// land-grain.mjs, which measures the same on the globe. Its hills alone give half of it.
for(const cell of [160,10]){
 const side=32,{s,city}=await openCountry(48.1,1.8,{...look,above:4000,lens:24*4000/(side*cell)})
 const [grey,black]=[soil[1][1],soil[0][1]].map(words=>{
   installSurvey(words);const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:1,instant:true})
   params[1852]=-9;lenses[0].upload(geometry,dynamic,type);lenses[0].set(params)
   return Float32Array.from(lenses[0].batch(side,side,0,side,0,4))
 })
 installSurvey(measured)
 let sum=0
 for(let y=0;y<side;y+=2)for(let x=0;x<side;x+=2){
   const l=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].map(([x,y])=>log(grey[3*(x+side*y)+1]-black[3*(x+side*y)+1])),m=l.reduce((a,b)=>a+b)/4
   sum+=l.reduce((a,b)=>a+(b-m)**2,0)/4/(side*side/4)
 }
 show(`Beauce, cells of ${cell} m differ by`,sqrt(sum).toFixed(3))
 if(!process.env.SHOW)assert(sqrt(sum)>.06&&sqrt(sum)<.19,`cells of ${cell} m of level land vary by ${sqrt(sum)}`)
}

// --- Light ---
// The terrain of a pin ends after 36 km, and the globe goes on. The same views without
// the terrain show the same light: on black land that of the air, and what white land
// adds to it. In between there is only the grain, and the white is an even one.
{
 const w=8,h=16,black=flat(0),white=flat(.8)
 for(const [hour,haze,limit] of [[12,0,.035],[8,0,.035],[20,.3,.035],[23.5,0,.15]]){
   installSurvey(measured)
   const films=[],{s,city}=await openCountry(48.1,1.8,{...look,haze,hour,above:3000,yaw:.7,pitch:Math.atan(3100/19000),lens:72})
   for(const bare of [0,1])for(const map of [black,white]){
     installSurvey(map)
     const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h,instant:true}),nodes=geometry.source[0]
     params[1852]=-9;if(bare)geometry.source[0]=0
     lenses[0].upload(geometry,dynamic,type);geometry.source[0]=nodes;lenses[0].set(params)
     const f=lenses[0].batch(w,h,0,h,0,24),sum=[0,0,0];for(let i=0;i<f.length;i++)sum[i%3]+=f[i]/(24*w*h)
     films.push(sum)
   }
   const air=films[0].map((v,c)=>v/films[2][c]-1),land=films[1].map((v,c)=>(v-films[0][c])/(films[3][c]-films[2][c])-1)
   show(`terrain against globe at ${hour} h, haze ${haze}: air`,air.map(v=>v.toFixed(3)).join(' '),'land',land.map(v=>v.toFixed(3)).join(' '))
   if(!process.env.SHOW)assert([...air,...land].every(v=>abs(v)<limit),`the edge of the terrain at ${hour} h: air ${air}, land ${land}`)
 }
 // The clouds between an eye above them and the hills are those over the plain.
 {
   installSurvey(black);const side=24
   const {s,city}=await openCountry(48.1,1.8,{...look,above:3000,hour:12,lens:20}),{geometry,dynamic,params}=sceneFrame(s,{city,aspect:1,instant:true}),nodes=geometry.source[0]
   params[1852]=-.1
   const films=[0,1].map(bare=>{geometry.source[0]=bare?0:nodes;lenses[0].upload(geometry,dynamic,type);lenses[0].set(params);const f=lenses[0].batch(side,side,0,side,0,24);return f.reduce((a,b)=>a+b,0)/(72*side*side)});geometry.source[0]=nodes
   const clear=params.slice();clear[1852]=-9;lenses[0].upload(geometry,dynamic,type);lenses[0].set(clear);const none=lenses[0].batch(side,side,0,side,0,24).reduce((a,b)=>a+b,0)/(72*side*side)
   const ratio=(films[0]-none)/(films[1]-none);show('clouds over hills against clouds over the plain',ratio.toFixed(3),'they add',(films[1]/none).toFixed(2))
   if(!process.env.SHOW)assert(films[1]>1.15*none&&abs(ratio-1)<.06,`clouds over hills are ${ratio} times those over the plain`)
 }
 // The air over the sea takes its light from the sea and the land as they are. It has no
 // step where the last cell with land ends. Rows with a coast do not count.
 installSurvey(measured)
 const {s,city}=await openCountry(50.12,-5.5,{...look,hour:13,above:3000,yaw:20*PI/180,pitch:9*PI/180,lens:90}),{geometry,dynamic,params}=sceneFrame(s,{city,aspect:.5,instant:true}),n=64,m=4
 params[1852]=-9;lenses[0].upload(geometry,dynamic,type);lenses[0].set(params)
 const f=lenses[0].batch(m,n,0,n,0,64),row=y=>{let sum=0;for(let x=0;x<m;x++)sum+=f[3*(x+m*y)+2];return sum}
 const share=await banksAround(50.12,-5.5,100000,landCover),open=y=>[0,1,2,3].every(x=>{const at=lenses[0].pick(x,y,m,n);return at[1]>0&&at[1]<9e4&&share(...shifted(50.12,-5.5,at[2],at[4]))<.02})
 let step=0;for(let y=1;y<n;y++){if(open(y-1)&&open(y))step=max(step,abs(log(row(y)/row(y-1))))}
 show('largest step from row to row at sea',step.toFixed(4))
 if(!process.env.SHOW)assert(step<.04,`a step of ${step} at sea`)
}

// --- From above ---
// Seen from 60 km there is only the globe: no clouds, waves or hills of the place show
// where it ends. On the way down the land beyond the hills of a pin at sea stays there.
{
 const w=30,h=20,film=(lens,{geometry,dynamic,params},n)=>{lens.upload(geometry,dynamic,type);lens.set(params);return lens.batch(w,h,0,h,0,n).slice()}
 for(const [name,lat,lon,above,pitch,limit] of [['Athens',37.9,23.7,120000,90,.025],['Florida',26,-80.5,60000,90,.025],['Athens',37.9,23.7,7000,12,.06]]){
   await mountCountry(lat,lon)
   const pose={weather:0,haze:0,rain:0,forecast:0,yaw:0,pitch:pitch*PI/180,lens:35,aperture:8,focus:1e6,hour:12}
   const {s,city}=await openCountry(lat,lon,{...pose,above}),own=sceneFrame(s,{city,aspect:w/h,instant:true})
   const {scene,projection}=globe(lat,lon,above,12,w,h,{...pose,eye:{lat,lon},manualHeading:true}),bare=sceneFrame(scene,{projection,aspect:w/h,instant:true})
   for(const lens of lenses){
     // Low clouds lie over the place whose own they are.
     own.params[1852]=bare.params[1852]=above<9000?-9:-.1
     const a=film(lens,own,24);for(let i=0;i<8;i++)assert(above<9000||lens.pick(3+3*i,2+2*i,w,h)[5]===20,'waves are drawn that nobody can see')
     const b=film(lens,bare,24),gain=above<9000?a.reduce((s,v)=>s+v,0)/b.reduce((s,v)=>s+v,0):1
     // Land is as red as blue, and the sea is blue. Few pixels may change sides.
     const red=(f,k)=>f[3*k]/f[3*k+2]>.62
     let off=0,sides=0;for(let k=0;k<w*h;k++){off+=abs(log(a[3*k+1]/(gain*b[3*k+1])))/(w*h);sides+=(red(a,k)!==red(b,k))/(w*h)}
     show(name,'from',above/1000,'km against the globe',off.toFixed(4),'other side of the coast',sides.toFixed(4))
     if(!process.env.SHOW)assert(off<limit&&sides<.05,`${name} from ${above/1000} km: ${off} off the globe, ${sides} changed sides`)
   }
 }
 installGround()
}

// The waves around a pin at sea have the colour that the globe's sea has there. For a low
// look the globe has a rule that is itself up to 5 % darker in red than waves are
// (sea-mirror.c --show).
{
 await mountCountry(37.2,24.9)
 for(const [hour,pitch,yaw] of [[12,35,0],[9,35,180],[17,12,0]]){
   const {s,city}=await openCountry(37.2,24.9,{...look,hour,above:3000,pitch:pitch*PI/180,yaw:yaw*PI/180,lens:35}),frame=sceneFrame(s,{city,aspect:1,instant:true})
   const waves=mean(lenses[0],frame,16);frame.params[63]=0;const sea=mean(lenses[0],frame,16),off=waves.map((v,i)=>v/sea[i]-1)
   show('waves against the sea of the globe at',hour,'h',off.map(v=>v.toFixed(3)).join(' '))
   if(!process.env.SHOW)assert(off.every(v=>abs(v)<.07),`the sea of a pin at ${hour} h: ${off}`)
 }
 installGround()
}

// --- Shore ---
// The coast of the globe is a line and as sharp as the picture. It runs where a pin ends
// its land. The map has white land and black water here. The sun stands where no wave
// mirrors it into the lens.
{
 const words=measured.slice(),half=words[0]**2/2,share=await shores(),wide=24
 for(let k=1;k<=half;k++)words[k]=words[k+half]>>>31?0:0xe4e4e4
 installSurvey(words)
 for(const [name,lat,dry,wet] of [['Cornwall',50.3,-5,-7],['Brittany',48,-4,-6],['Portugal',39.6,-8.6,-10.5],['Oregon',44.2,-123.6,-125.5],['Natal',-29.5,30.6,32.5],['Kyushu',32,131,133]]){
   let a=dry,b=wet;assert(share(lat,a)>.5&&share(lat,b)<.5,name)
   for(let i=0;i<40;i++){const c=(a+b)/2;if(share(lat,c)>.5)a=c;else b=c}
   const {scene,projection}=globe(lat,a,2500,8,wide,wide,{...look,eye:{lat,lon:a},manualHeading:true}),{geometry,dynamic,params}=sceneFrame(scene,{projection,aspect:1,instant:true})
   params[1852]=-9;lenses[0].upload(geometry,dynamic,type);lenses[0].set(params)
   const f=lenses[0].batch(wide,wide,0,wide,0,4),light=Array.from({length:wide*wide},(_,i)=>f[3*i]),low=min(...light),high=max(...light)
   const lit=light.map(v=>(v-low)/(high-low)),between=lit.filter(v=>v>.15&&v<.85).length/lit.length,land=lit.filter(v=>v>.5).length/lit.length
   show(name,'at',a.toFixed(3),'land',land.toFixed(2),'neither',between.toFixed(3),'contrast',(high/low).toFixed(1))
   if(!process.env.SHOW)assert(high>5*low&&between<.12&&land>.3&&land<.7,`${name}: ${between} is neither land nor sea, ${land} is land`)
 }
 installSurvey(measured)
}

// --- Horizon ---
// The land at the horizon and the sky behind it are one column of air. No colour may
// rise again below the line, from the roofs up to the clouds.
{
 const w=4,h=160,map=flat(.1)
 for(const above of [400,900,1800,3000,6000]){
   installSurvey(map)
   const {s,city}=await openCountry(48.1,1.8,{...look,above,yaw:.6,pitch:Math.acos(6371/(6371+above/1000)),lens:24*18}),{geometry,dynamic,params}=sceneFrame(s,{city,aspect:w/h,instant:true})
   params[1852]=-9;lenses[0].upload(geometry,dynamic,type);lenses[0].set(params)
   const f=lenses[0].batch(w,h,0,h,0,12),row=(y,c)=>{let sum=0;for(let x=0;x<w;x++)sum+=f[3*(x+w*y)+c];return sum}
   const rise=[0,1,2].map(c=>{const sky=(row(h/2-6,c)+row(h/2-5,c)+row(h/2-4,c))/3;let most=0;for(let y=h/2;y<h/2+36;y+=3)most=max(most,(row(y,c)+row(y+1,c)+row(y+2,c))/3/sky);return most})
   show('horizon from',above,'m: brightest land over sky',rise.map(v=>v.toFixed(3)).join(' '))
   if(!process.env.SHOW)assert(rise.every(v=>v<1.025&&v>.9),`the horizon from ${above} m: ${rise}`)
 }
 installSurvey(measured)
}

// --- Snow ---
// The satellites saw June. Later in the year the snow comes down by as much as the
// season moves its line, and in the south June is the winter.
{
 const slot=async(lat,lon,date)=>(await pinned(lat,lon,{date}))().params[1152]
 assert.equal(await slot(45.92,6.87,'2026-06-14'),0)
 for(const [lat,lon,date] of [[45.92,6.87,'2026-01-15'],[-41,-71.5,'2026-01-15']]){
   const want=snowDrop(date,lat)-snowDrop('2026-06-14',lat);assert(abs(await slot(lat,lon,date)-want)<.01)
   assert(lat>0?want>500:want<-500,`${lat} ${date}: ${want} m`)
 }
 const bright=async(lat,lon,date)=>mean(lenses[0],(await pinned(lat,lon,{date,above:2500}))())[1]
 const [june,january]=[await bright(45.92,6.87,'2026-06-14'),await bright(45.92,6.87,'2026-01-15')];show('Mont Blanc in June',june,'in January',january)
 assert(january>1.35*june,'winter is white')
 const f=await pinned(72,-40,{above:400}),frame=f();lenses[0].upload(frame.geometry,frame.dynamic,type);frame.params[1852]=-9;lenses[0].set(frame.params)
 const film=Float32Array.from(lenses[0].batch(n,n,0,n,0,2)).filter((_,i)=>i%3===1).sort();show('ice from 400 m',film[0],film[Math.floor(.02*n*n)],film.at(-1))
 assert(film[Math.floor(.02*n*n)]>.6*film.at(-1),'an ice sheet has no bare ground')
}
console.log('a pin in open country has the relief, coast, colour, plants and snow of the globe')
