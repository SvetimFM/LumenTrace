// The ground around a place comes from satellites. Its colours are checked with
// spectra that were measured on the ground, its geometry with positions that
// others have published, and both kernels have to show each cell where it lies.
import assert from 'node:assert/strict'
import {mock} from 'node:test'
import {readFileSync as read} from 'node:fs'
import {integrate,table} from './colour-fixture.mjs'
import {mountSurvey,readGround,globe} from './survey-fixture.mjs'
import {landColour,waterColour,strayLight,lifted,marbleColour,clearest,unlifted,wideLand} from '../dist/ground-colour.js'
import {summer} from '../dist/ground-wide.js'
import {side,cells,fine,head,home,reach,near,groundWords,withHead,places,placeNear,offset,tangent,installGround,placeGround} from '../dist/surroundings.js'
import {utm} from '../dist/imagery.js'
import {engine,filmScale} from '../dist/world.js'
import {installSurvey,packSurvey,surveyed} from '../dist/earth-survey.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {attach,street,buildCity,detailView,places as maps} from '../dist/streets.js'
import {coverage} from '../dist/coverage.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {waterfrontView} from './seattle.mjs'
import {chartCanvas} from './node-room.mjs'
import {maskBytes} from '../dist/earth-coast.js'
import {substanceTable} from '../dist/substance.js'
import {hullTable} from '../dist/hull.js'

const {abs,sqrt,log,exp,hypot,min,max,round,PI}=Math,many=side*side
const middle=v=>{v=[...v].sort((a,b)=>a-b);return v[v.length>>1]},mean=v=>v.reduce((s,x)=>s+x,0)/v.length
const close=(a,b,e,what='')=>assert(abs(a-b)<=e,what+': '+a+' is not '+b)

// --- Colour ---
// Red, green, blue and near infrared as the satellite sees a spectrum from 380 to
// 780 nm in steps of 10 nm. Centres and widths are those of Sentinel-2A.
const nm=Array.from({length:41},(_,i)=>380+10*i)
const band=(v,c,w)=>{let s=0,n=0;nm.forEach((x,i)=>{const e=max(0,min(10,min(x+5,c+w/2)-max(x-5,c-w/2)));s+=e*v[i];n+=e});return s/n}
const seen=(v,near=0)=>[band(v,664.6,31),band(v,559.8,36),band(v,492.4,66),near]
// How far off a colour is, relative to how much light the surface sends back.
function judge(list,colour,rest){
 const off=list.map(({v,near})=>{const want=integrate(v),got=colour(seen(v,near)),all=mean(want)+rest;return got.map((c,i)=>(c-want[i])/all)})
 return {error:[0,1,2].map(i=>mean(off.map(o=>abs(o[i])))),bias:[0,1,2].map(i=>mean(off.map(o=>o[i])))}
}
const spectra=(name,scale,first)=>table(name).map(r=>({name:r[0]+' '+r[1],near:+r[first-1]*scale,v:r.slice(first).map(x=>+x*scale)})).filter(q=>q.v.length===41)
const ground=spectra('reflectance.csv',1e-4,5),waters=spectra('waters.csv',1e-5,8),plants=spectra('plants.csv',1e-4,2)
assert(ground.length>140&&waters.length>370&&plants.length>270)
{
 const bare=q=>landColour([q[0],q[1],q[2],q[0]])
 const land=judge(ground,bare,.02),plain=judge(ground,b=>b.slice(0,3),.02)
 land.error.forEach((e,i)=>{assert(e<.05,'building materials '+land.error);assert(e<.8*plain.error[i],'the bands themselves are as good')})
 // A white wall stays white.
 landColour([.8,.8,.8,.8]).forEach(v=>close(v,.8,.002,'white'))
 const sea=judge(waters,waterColour,.005)
 sea.error.forEach(e=>assert(e<.12,'waters '+sea.error));sea.bias.forEach(e=>assert(abs(e)<.03,'waters '+sea.bias))
 // Woods and meadows from an aircraft, leaves and grasses from the ground.
 const above=plants.filter(q=>q.name.includes('AVIRIS')),near=plants.filter(q=>!q.name.includes('AVIRIS'))
 assert(above.length>30)
 for(const [what,list,limit] of [['canopies',above,.045],['leaves',near,.06]]){
   const {error,bias}=judge(list,landColour,.01),dead=judge(list,bare,.01)
   error.forEach((e,i)=>assert(e<limit&&abs(bias[i])<.03,what+' '+error+' '+bias))
   assert(mean(dead.error)>1.2*mean(error),'plants need no colours of their own')
 }
}
// The two maps of the whole Earth against Sentinel-2, at 49 and at 104 places.
const spread=(rows,i,rest=.012)=>{const v=rows.map(r=>log((max(0,r.got[i])+rest)/(max(0,r.want[i])+rest))),m=mean(v);return {bias:m,rms:sqrt(mean(v.map(x=>(x-m)**2)))}}
{
 const back=k=>v=>unlifted.findIndex(x=>x>=v)
 const rows=table('modis.csv').map(([name,r,g,b,n,...s])=>({name,want:landColour(s.map(Number)),
   got:wideLand(Array(5).fill([r,g,b].map(back())),0,+n,[60,70,50])}))
 assert(rows.length>40)
 for(const [i,limit] of [.17,.15,.22].entries()){const {bias,rms}=spread(rows,i);process.env.SHOW&&console.log('modis',i,bias,rms);assert(abs(bias)<.12&&rms<limit,'MODIS, channel '+i+': '+bias+' '+rms)}
 const marble=table('marble.csv').map(([kind,name,r,g,b,...s])=>({kind,codes:[+r,+g,+b],bands:s.map(x=>+x*1e-4)}))
 for(const [kind,limits] of [['land',[.32,.26,.42]],['water',[.6,.5,.6]]]){
   const list=marble.filter(q=>q.kind===kind).map(q=>({got:marbleColour(q.codes,kind==='water'),want:kind==='land'?landColour(q.bands):
     waterColour(lifted(strayLight(q.bands),q.bands,q.bands,1))}))
   const raw=marble.filter(q=>q.kind===kind).map((q,i)=>({got:q.codes.map(v=>(v/255)**2.2),want:list[i].want}))
   for(const i of [0,1,2]){
     const rest=kind==='land'?.012:.006,own=spread(list,i,rest),bare=spread(raw,i,rest)
     process.env.SHOW&&console.log(kind,i,own,bare)
     assert(own.rms<limits[i]&&own.rms<.75*sqrt(bare.rms**2+bare.bias**2),`Blue Marble, ${kind}, channel ${i}: ${own.rms} ${bare.rms} ${bare.bias}`)
   }
 }
}
// Clouds and faults: what three days agree on wins, whatever the others show.
{
 const day=(...rgb)=>[...rgb,255],wood=day(88,100,84),fog=day(190,190,195),fault=day(60,60,60),grey=day(128,128,128)
 const pick=(...d)=>clearest(d,0).map(v=>+v.toFixed(3)),want=pick(wood,wood,wood,wood,wood)
 assert.deepEqual(pick(fog,wood,fault,wood,wood),want);assert.deepEqual(pick(fog,wood,fog,fog,wood),want)
 assert.deepEqual(pick(grey,wood,grey,wood,fault),want);assert.equal(clearest([grey,grey],0),null)
 // The blue of MODIS has steps where its correction for haze does. They show on bare
 // ground, where that blue counts, but not in a forest.
 const steps=green=>{const [a,b]=(green>.5?[22,28]:[62,68]).map(blue=>wideLand(Array(5).fill(day(green>.5?40:110,70,blue)),0,green,[24,45,17]));return max(...a.map((v,i)=>abs(log(v/b[i]))))}
 assert(steps(.85)<1e-6&&steps(.2)>.03,'steps of the blue: '+[steps(.85),steps(.2)])
 // A veil that stays in all five Junes: the forest shows the Blue Marble instead, and
 // no more blue than leaves have for their green.
 const veiled=wideLand(Array(5).fill(day(150,150,156)),0,.8,[24,45,17]),[red,leaf,blue]=marbleColour([24,45,17]),most=.48*leaf
 assert(blue>most,'this forest needs no limit');[red,leaf,most].forEach((v,i)=>close(veiled[i],v,1e-6,'a veiled forest'))
}

// --- Geometry ---
// UTM against published positions: the CN Tower, and corners of three granules in
// the catalogue of the archive (upper left, lower left, lower right, upper right).
// The catalogue draws them one metre inside of the picture.
close(utm(43.642567,-79.387139,32617)[0],630084,1,'CN Tower');close(utm(43.642567,-79.387139,32617)[1],4833438,1,'CN Tower')
for(const [epsg,x,y,...corners] of [
 [32631,399960,5500020,1.61428647091779,49.644421246766726,1.6415595585268647,48.65702992832568,3.1325377696712735,48.66496416310583,3.1351997170542063,49.652634889881526],
 [32654,300000,4000020,138.77761489199077,36.124267208418296,138.80484069486783,35.13501116137792,140.0097096778842,35.15085199698541,139.9974176909883,36.14069288925992],
 [32632,300000,6900000,5.157454590015419,62.17849168228111,5.277962045344765,61.194982642149384,7.319668581073955,61.235702369257865,7.265136843157478,62.2209145941692]]){
 const far=109799
 for(const [i,[e,n]] of [[1,1],[1,far],[far,far],[far,1]].entries()){
   const got=utm(corners[2*i+1],corners[2*i],epsg)
   close(got[0],x+e,.001,'corner east');close(got[1],y-n,.001,'corner north')
 }
}
for(const p of places){
 const at=tangent(p)
 for(const [e,n] of [[0,0],[12345,-6789],[-600000,500000]]){const q=at(e,n),[a,b]=offset(p,q.lat,q.lon);close(a,e,.01,p.key);close(b,n,.01,p.key)}
 assert.equal(placeNear(p.lat+.05,p.lon-.05).key,p.key)
}
assert.equal(placeNear(0,0),null);assert.equal(placeNear(48.86,2.35,9e5).key,'paris')
assert(groundWords>=head+cells.length*many);cells.slice(1).forEach((c,i)=>assert.equal(c,2*cells[i]));assert.equal(home,cells[fine-1]*side/2)
assert(summer('2025-07-29',48)&&!summer('2026-10-11',35)&&summer('2025-01-10',-33)&&!summer('2025-07-10',-33))
// The same numbers in all three languages.
{
 const number=(text,name)=>{const [,base,n]=text.match(new RegExp(`(?:const ${name}=|#define ${name} )(?:(\\w+)\\+)?(\\d+)`));return +n+(base?number(text,base):0)}
 assert.equal(number(read('optics/ground.h','utf8'),'GROUND_HEAD'),head)
 for(const file of ['viewfinder','habitat','rain-district','sight']){
   const text=read('dist/'+file+'.wgsl','utf8')
   assert.equal(number(text,'surveyAt'),number(text,'groundAddress')+groundWords,file+': the globe begins where the squares end')
   // gpu.js lays them out one behind the other: lettering, substances, hulls, coast.
   assert.equal(4*number(text,'coastAt'),98304+18*320*180*4+substanceTable().byteLength+hullTable().byteLength,file+': the coast begins where the hulls end')
   assert.equal(4*(number(text,'groundAddress')-number(text,'coastAt')),maskBytes+512*512*4+4*1024*1024,file+': the squares begin where the largest chart ends')
 }
}

// --- Both kernels show each cell where it lies ---
// Cells that hold their own position as a colour. The root of what the camera sees,
// without the air, has to be the position under each pixel.
const lenses=['dist/lens.wasm','dist/lens-scalar.wasm'].map(f=>[f,engine(new WebAssembly.Module(read(f)))])
function painted(place,colour){
 const words=withHead(place,near)
 cells.forEach((cell,l)=>{for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const [r,g,b]=colour((i+.5-side/2)*cell,(side/2-j-.5)*cell).map(v=>round(255*min(1,max(0,v))))
   words[head+i+(j+l*side)*side]=r|g<<8|b<<16
 }})
 return words
}
// Around it a globe without clouds, mountains or lights.
const none=value=>new Uint8ClampedArray(4*2048*1024).fill(value),plain=packSurvey(2048,none(0),k=>none(k===2||k===3?128:0))
installSurvey(plain)
const paris=places.find(p=>p.key==='paris'),w=48,h=32
function film(lens,scene,options,samples=6){
 const {geometry,dynamic,params}=sceneFrame(scene,{aspect:w/h,instant:true,...options})
 lens.upload(geometry,dynamic,read('dist/type.bin'));lens.set(params)
 return {rgb:lens.batch(w,h,0,h,0,samples).slice().map(v=>v/samples),params}
}
for(const height of [3000,12000,60000,250000,900000]){
 // The focal length in pixels and the round Earth give the point under a pixel.
 installGround(paris,painted(paris,()=>[.3,.3,.3]))
 const at=()=>{const {scene,projection}=globe(paris.lat,paris.lon,height,12,w,h,{weather:0});return [scene,{projection}]}
 const focal=at()[0].orbitProjection.pose[14],R=6371000
 const under=(x,y)=>{const u=(x+.5-w/2)/focal,v=(h/2-y-.5)/focal,t=hypot(u,v),a=Math.atan(t),phi=Math.asin((R+height)/R*Math.sin(a))-a,d=R*Math.sin(phi)/t;return [u*d,v*d]}
 const half=min(.9*reach,under(w-1,h/2)[0]*1.15),spot=(e,n)=>[.2+.3*(1+e/half),.2+.3*(1+n/half),.5]
 for(const [name,lens] of lenses){
   const shown=words=>{installGround(paris,words);return film(lens,...at()).rgb}
   const dark=shown(painted(paris,()=>[0,0,0])),grey=shown(painted(paris,()=>[.6,.6,.6])),own=shown(painted(paris,spot))
   let worst=0,flat=0
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)for(const c of [0,1]){
     if(!(max(...under(x,y).map(abs))<.75*reach))continue
     const k=3*(x+y*w)+c,value=.6*sqrt(max(0,(own[k]-dark[k])/(grey[k]-dark[k])))
     worst=max(worst,abs(value-spot(...under(x,y))[c])/.3)
     flat=max(flat,abs(log((grey[k]-dark[k])/(grey[3*(w/2+h/2*w)+c]-dark[3*(w/2+h/2*w)+c]))))
   }
   if(process.env.SHOW)console.log(name,height,'half',round(half),'worst',worst.toFixed(4),'flat',flat.toFixed(3))
   // One part in fifty of the half picture. Two codes of a cell are one in seventy.
   assert(worst<.03,`${name} from ${height} m: a cell is off by ${worst.toFixed(3)} of half the picture`)
   assert(flat<.15,`${name} from ${height} m: a grey Earth has an edge of ${flat}`)
 }
}
// The same around the houses of a map. The street kernel meets the squares beyond
// its last house, in the plane of the map.
{
 const map=JSON.parse(read('dist/locations/paris.json')),lens=lenses[0][1],R=6371000,height=6000
 attach('paris',map)
 const s=street('paris','paris','2026-06-14',12);Object.assign(s,{weather:0,rain:0,haze:0,people:0,traffic:0,target:[0,height,0],yaw:0,pitch:PI/2,lens:24,focus:height})
 const city=buildCity(s,detailView(s)),focal=s.lens*filmScale({sensor:s.sensor,lens:1},w,h),under=(x,y)=>[(x+.5-w/2)/focal*height,(h/2-y-.5)/focal*height]
 const half=under(w-1,h/2)[0]*1.15,spot=(e,n)=>[.2+.3*(1+e/half),.2+.3*(1+n/half),.5]
 const shown=words=>{installGround(paris,words);return film(lens,s,{city},60)}
 const dark=shown(painted(paris,()=>[0,0,0])),grey=shown(painted(paris,()=>[.6,.6,.6])),own=shown(painted(paris,spot))
 assert.equal(own.params[1863],1,'the packet of a street knows its place')
 const off=[]
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(hypot(...under(x,y))>2700)for(const c of [0,1]){
   const k=3*(x+y*w)+c
   off.push(abs(.6*sqrt(max(0,(own.rgb[k]-dark.rgb[k])/(grey.rgb[k]-dark.rgb[k])))-spot(...under(x,y))[c])/.3)
 }
 process.env.SHOW&&console.log('street',off.length,mean(off),max(...off))
 assert(off.length>500&&mean(off)<.02&&max(...off)<.08,'around the map: '+mean(off)+' '+max(...off))
}

// --- A place and its squares belong together ---
{
 const seattle=places.find(p=>p.key==='seattle'),there=painted(seattle,()=>[.5,.5,.5]),here=painted(paris,()=>[.5,.5,.5])
 globalThis.document??={};chartCanvas()
 const {g,city}=waterfrontView(),gate={width:w,height:h},solver=coverage(gate),signal=AbortSignal.timeout(100000)
 const s={...g,...cameraPatch(g,{altitude:3000,pitch:-90,yaw:0},gate)}
 const solve=()=>solver(s,{},{side:1440,ground:{city,map:maps.get(g.key)}},signal)
 const packet=view=>sceneFrame(view.scene,{city:view.city,projection:view.projection,aspect:w/h,instant:true}).params
 // The view was solved while Paris was installed. The squares of Seattle arrive
 // before its packet is made, but the picture still gets those of Paris.
 installGround(paris,here)
 const view=await solve()
 assert.equal(view.projection.ground.place.key,'paris')
 installGround(seattle,there)
 assert.equal(packet(view)[1863],0,'the packet takes the squares of Paris for those of Seattle')
 const next=await solve(),now=packet(next),[e,n]=offset(seattle,g.lat,g.lon)
 assert.equal(next.projection.ground.place.key,'seattle');assert.equal(now[1863],1);close(now[1162],e,1,'east');close(now[1163],n,1,'north')
 // The street itself asks for what is installed at the same moment.
 assert.equal(sceneFrame(g,{city,aspect:w/h,instant:true}).params[1863],1)
 const p=new Float32Array(2048)
 placeGround(p,{lat:paris.lat+.1,lon:paris.lon},{place:paris});assert.equal(p[1863],1);close(p[1163],.1*PI/180*6371000,2,'north')
 placeGround(p,{lat:paris.lat+.5,lon:paris.lon},{place:paris});assert.equal(p[1863],0);placeGround(p,paris,null);assert.equal(p[1863],0)
}

// --- Loading ---
{
 const {groundFor:ask,grounded:held,onGround:tell}=await import('../dist/surroundings.js?loading'),saved=[globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap,console.warn]
 const waiting=[],settle=()=>new Promise(r=>setImmediate(r))
 globalThis.fetch=url=>new Promise((yes,no)=>waiting.push({file:String(url).split('/').at(-1),yes:()=>yes({ok:true,blob:async()=>0}),no:()=>no(Error('offline'))}))
 globalThis.createImageBitmap=async()=>({width:side,height:side*cells.length,close(){}})
 globalThis.OffscreenCanvas=class{constructor(w,h){this.n=4*w*h}getContext(){return {drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(this.n)})}}}
 console.warn=()=>{}
 let told=0;tell(()=>told++)
 const at=key=>{const p=places.find(q=>q.key===key);return ask(p.lat,p.lon)}
 // Every frame may ask. One request per picture goes out.
 for(let i=0;i<20;i++)at('paris')
 assert.deepEqual(waiting.map(q=>q.file).sort(),['cover-paris.webp','ground-paris.webp'])
 // Somebody flies on. The older answer comes last and must not replace the new one.
 at('tokyo');waiting.slice(2).forEach(q=>q.yes());await settle();await settle()
 assert.equal(held().place.key,'tokyo');waiting.slice(0,2).forEach(q=>q.yes());await settle();await settle()
 assert.equal(held().place.key,'tokyo','an old answer replaced the place that was asked for last');assert.equal(told,1)
 // After a failure it waits half a minute before it asks again.
 mock.timers.enable({apis:['setTimeout']})
 at('nyc');waiting.slice(4).forEach(q=>q.no());await settle();await settle();assert.equal(held().place.key,'tokyo')
 at('nyc');at('nyc');assert.equal(waiting.length,6,'it asks again at once');mock.timers.tick(30001);at('nyc');assert.equal(waiting.length,8)
 mock.timers.reset();[globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap,console.warn]=saved
}

// --- What ships ---
// Every square holds the mean of the finer one in its middle, the seam between both
// satellites is not seen, and neither is the rim to the cells of the globe.
await mountSurvey()
const globeWords=surveyed().base
function survey(lat,lon){
 const w=globeWords[0],k=min(w-1,max(0,round((lon+180)/360*w-.5)))+min(w/2-1,max(0,round((90-lat)/180*w/2-.5)))*w,v=globeWords[1+k]
 return {rgb:[0,8,16].map(s=>((v>>>s&255)/255)**2),water:globeWords[1+w*w/2+k]>>>31,lake:(globeWords[1+w*w/2+k]>>>24&127)/127}
}
for(const place of places){
 const {words}=await readGround(place.key),at=(l,i,j)=>{const v=words[head+i+(j+l*side)*side];return {rgb:[0,8,16].map(s=>((v>>>s&255)/255)**2),water:v>>>28,light:v>>>24&15}}
 const report=[]
 for(let l=fine;l<cells.length;l++){
   const off=[]
   for(let j=0;j<side;j+=3)for(let i=0;i<side;i+=3){
     const e=abs(i+.5-side/2)*cells[l],n=abs(j+.5-side/2)*cells[l]
     if(max(e,n)>.5*home)continue
     const own=at(l,i,j).rgb,four=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>at(l-1,2*i-side/2+a,2*j-side/2+b).rgb)
     own.forEach((v,c)=>off.push(sqrt(v)-sqrt(mean(four.map(q=>q[c])))))
   }
   report.push(+mean(off.map(abs)).toFixed(3))
   assert(mean(off.map(abs))<.03,`${place.key}: the square of ${cells[l]} m does not continue the finer one`)
 }
 // Land beyond the seam, in blocks, as both satellites saw it. The open sea is the same map.
 const point=tangent(place),rim=[],open=[]
 for(let j=8;j<side;j+=16)for(let i=8;i<side;i+=16){
   const e=(i+.5-side/2)*2560,n=(side/2-j-.5)*2560
   if(max(abs(e),abs(n))<4e5)continue
   const {lat,lon}=point(e,n),there=survey(lat,lon),own=[-3,0,3].flatMap(a=>[-3,0,3].map(b=>at(cells.length-1,i+a,j+b)))
   if(there.water&&own.every(q=>q.water===15))open.push(there.rgb.map((v,c)=>log((mean(own.map(q=>q.rgb[c]))+.003)/(v+.003))))
   if(!there.water&&there.lake<.02&&own.every(q=>q.water===0)&&mean(there.rgb)<.4)rim.push(there.rgb.map((v,c)=>log((mean(own.map(q=>q.rgb[c]))+.012)/(v+.012))))
 }
 const bias=[0,1,2].map(c=>rim.length?mean(rim.map(r=>r[c])):0),wet=[0,1,2].map(c=>open.length?mean(open.map(r=>r[c])):0)
 process.env.SHOW&&console.log(place.key,'nested',report.join(' '),'rim',rim.length,bias.map(v=>v.toFixed(2)).join(' '),'sea',open.length,wet.map(v=>v.toFixed(2)).join(' '))
 if(open.length>30)wet.forEach(v=>assert(abs(v)<.1,`${place.key}: the sea of the squares ends at their rim, ${wet}`))
 if(rim.length>30)bias.forEach(v=>assert(abs(v)<.08,`${place.key}: the rim of the squares shows on the globe, ${bias}`))
}
console.log('Colours of land, plants and water, UTM, both kernels, loading and the shipped squares passed.')
