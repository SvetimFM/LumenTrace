// The land of the whole Earth in cells of 1.2 km: where a tile lies, what a worker lays
// out around a point, what both kernels make of a coast, which squares a view asks for,
// and what ships.
import assert from 'node:assert/strict'
import {mock} from 'node:test'
import {existsSync,readFileSync as read,readdirSync} from 'node:fs'
import {tile,rim,wide,levels,rows,columns,tileAt,boxOf,name,exists,locate,levelOf,squaresAround,banksAround} from '../dist/country.js'
import {tiles} from '../dist/country-tiles.js'
import {head,tangent,offset,places,withHead,installGround,blur,bestGround,placeGround} from '../dist/surroundings.js'
import {installSurvey,packSurvey,surveyed} from '../dist/earth-survey.js'
import {orbitView,groundOf} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {mountSurvey,mountCountry,readGround,landTile,landCover,globe} from './survey-fixture.mjs'
const {abs,sqrt,log,sin,cos,min,max,round,floor,hypot,random,PI}=Math,show=(...a)=>process.env.SHOW&&console.log(...a)
const mean=v=>v.reduce((s,x)=>s+x,0)/v.length,turn=x=>((x+180)%360+360)%360-180
const code=(w,c)=>(w>>>8*c)&255

// --- Tiles ---
// Every point of the Earth lies in one tile of each level, inside of its box, and cells
// are about as wide as they are high.
for(let z=0;z<levels;z++){
 for(let k=0;k<4000;k++){
   const lat=180*random()-90,lon=360*random()-180,{y,x,u,v}=tileAt(z,lat,lon),[w,s,e,n]=boxOf(z,y,x)
   assert(u>=0&&u<tile&&v>=0&&v<tile&&x<columns(z,y)&&y<rows(z))
   assert(abs(lat-(n-(n-s)*v/tile))<1e-6&&abs(turn(lon-(w+(e-w)*u/tile)))<1e-6,'the box of the tile has the point elsewhere')
 }
 const high=180/rows(z)
 for(let y=1;y<rows(z)-1;y++){
   const across=lat=>360/columns(z,y)*cos(lat*PI/180)/high,edges=[90-y*high,90-(y+1)*high],widest=max(...edges.map(across),edges[0]*edges[1]<0?across(0):0)
   assert(widest<=1+1e-9&&widest>.85,`level ${z}, row ${y}: cells ${widest} times as wide as high`)
 }
}
assert.deepEqual([640,1280,2560,5120].map(levelOf),[0,0,1,2])

// --- Squares around a point ---
// Made up land whose colour says where it is, with water east of a winding line. The
// tiles are as the bake writes them, with a rim of two cells.
const bank=lat=>8*sin(lat/9),wave=(lat,lon)=>[90+60*sin(lat*.7),90+60*sin(34*lon*PI/180+1),90+60*sin(lat*.5+2)]
async function made(z,y,x){
 const [w,,e,n]=boxOf(z,y,x,rim),high=180/rows(z)/tile,out={ground:new Uint8ClampedArray(8*wide*wide),cover:new Uint8ClampedArray(4*wide*wide)}
 for(let j=0,k=0;j<wide;j++)for(let i=0;i<wide;i++,k++){
   const lat=n-(j+.5)*high,lon=turn(w+(i+.5)*(e-w)/wide),wet=max(0,min(1,.5+(turn(lon-around.lon)-bank(lat))*111*cos(lat*PI/180)/2.4))
   const c=wave(lat,lon);out.ground.set(c,4*k);out.ground.set(c.map(v=>v/2),4*(k+wide*wide))
   out.cover.set([round(15*wet)*17,round(4+3*sin(lat))*17,wet?255:0],4*k)
 }
 return out
}
let around
// In the middle of four tiles, on the date line, on ice, in the south and on the equator.
for(const place of [{lat:45,lon:11.25*3.98},{lat:20,lon:179.9},{lat:80.5,lon:-20},{lat:-41,lon:174},{lat:.01,lon:-60}]){
 around=place
 const side=256,cells=[640,1280,2560,5120],words=await squaresAround(place,{side,cells},made),point=tangent(place)
 for(const [l,cell] of cells.entries()){
   const z=levelOf(cell),q=locate(z,place,side,cell),off=[],bits=[]
   for(let n=0;n<4000;n++){
     const i=random()*side|0,j=random()*side|0,k=i+j*side,p=point((i+.5-side/2)*cell,(side/2-j-.5)*cell),a=tileAt(z,p.lat,p.lon),w=words[head+l*side*side+k]
     assert(a.y===q.where[k]>>8&&a.x===(q.where[k]&255)&&abs(a.u-q.u[k])<1e-3&&abs(a.v-q.v[k])<1e-3||a.u<.01||a.u>tile-.01,'the quick way leads to another cell')
     const wet=max(0,min(1,.5+(turn(p.lon-place.lon)-bank(p.lat))*111*cos(p.lat*PI/180)/2.4)),part=w>>>28
     off.push(abs(part/15-wet))
     // One cell of land beside the bank and one of water have the colour of their own side.
     const seen=wave(p.lat,p.lon).map(v=>part>7?v/2:v);seen.forEach((v,c)=>bits.push(abs(code(w,c)-v)))
   }
   const worst=max(...bits);show(place.lat,place.lon,cell,'share',mean(off).toFixed(4),max(...off).toFixed(3),'colour',mean(bits).toFixed(2),worst.toFixed(1))
   assert(mean(off)<.01&&mean(bits)<1.5&&worst<(cell<5000?6:14),`${place.lat} ${place.lon}, cells of ${cell} m: ${mean(off)} of the water and ${worst} codes of colour are elsewhere`)
 }
}
// Where there is no tile lies the open sea, in the colour that the globe has there. Cells
// of the globe that hold a coast do not count, ice does.
{
 const fill=(v,n=4*2048*1024)=>new Uint8ClampedArray(n).fill(v),sea=fill(0),set=(lat,lon,c)=>{const x=round((lon+180)/360*2048-.5),y=round((90-lat)/180*1024-.5);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)sea.set([...c,255],4*(x+i+(y+j)*2048))}
 for(let i=0;i<sea.length;i+=4)sea.set([0,20,34,255],i)
 set(10,20,[42,50,52]);set(10,30,[200,210,220])
 const survey=packSurvey(2048,fill(90),k=>fill(k===4?255:0),sea),at=async lon=>{const w=(await squaresAround({lat:10,lon},{side:128,cells:[640]},async()=>null,survey))[head+64+64*128];return [0,1,2].map(c=>code(w,c))}
 assert.deepEqual(await at(0),[0,20,34]);assert.deepEqual(await at(20),[0,20,34],'a coast shines into the sea');assert.deepEqual(await at(30),[200,210,220],'the ice is gone')
}
// How far the water of a tile has a colour of its own, and how far that of the open sea.
{
 const fill=v=>new Uint8ClampedArray(4*2048*1024).fill(v),sea=fill(0);for(let i=0;i<sea.length;i+=4)sea.set([0,20,34],i)
 const survey=packSurvey(2048,fill(90),k=>fill(k===4?255:0),sea),place=around={lat:45,lon:11.25*3.98},side=128,lay=own=>squaresAround(place,{side,cells:[640]},async(...q)=>{const t=await made(...q);for(let i=2;i<t.cover.length;i+=4)t.cover[i]*=own;return t},survey)
 const alone=await lay(1)
 for(const own of [0,.4]){
   const words=await lay(own);let worst=0,wet=0
   for(let k=head;k<words.length;k++)if(words[k]>>>28===15){wet++;[0,20,34].forEach((v,c)=>worst=max(worst,abs(code(words[k],c)-sqrt((1-own)*v*v+own*code(alone[k],c)**2))))}
   assert(wet>3000&&worst<1.6,`water with ${own} of its own colour is ${worst} codes off in ${wet} cells`)
 }
}
// The same bank for a pin that stands on it.
{
 around={lat:45,lon:44.8}
 const land=await banksAround(45,44.8+bank(45),40000,async(...q)=>(await made(...q)).cover)
 for(const d of [-.3,-.1,-.01,.01,.1,.3])for(const lat of [44.8,45,45.2])assert.equal(land(lat,44.8+bank(lat)+d)>.5,d<0,'the bank is elsewhere')
}

// --- Both kernels draw a bank as a line ---
// Bright land and black water in cells of 640 m, seen from 60 km through pixels of less than 100 m.
const lenses=['dist/lens.wasm','dist/lens-scalar.wasm'].map(f=>[f,engine(new WebAssembly.Module(read(f)))]),type=read('dist/type.bin')
const none=v=>new Uint8ClampedArray(4*2048*1024).fill(v),plain=packSurvey(2048,none(0),k=>none(k===2||k===3?128:0))
installSurvey(plain)
{
 const place={key:'line',lat:48,lon:10,layout:{side:256,cells:[640,1280,2560,5120],source:1222,shaded:0}},side=256,w=48,h=8,height=60000;let pixel
 // A line that crosses the cells at a slant, as the composition leaves it.
 const edge=n=>300+.13*n,share=(e,n)=>max(0,min(1,.5+(e-edge(n))/1500))
 const words=withHead(place,place.layout,new Uint32Array(head+4*side*side))
 const paint=(land,sea)=>{const out=words.slice();for(let l=0;l<4;l++)for(let j=0;j<side;j++)for(let i=0;i<side;i++){const cell=640<<l,s=round(15*share((i+.5-side/2)*cell,(side/2-j-.5)*cell)),v=s>7?sea:land;out[head+i+(j+l*side)*side]=(v|v<<8|v<<16|s<<28)>>>0}return out}
 for(const [file,lens] of lenses){
   const film=words=>{
     installGround(place,words)
     const {scene,projection}=globe(place.lat,place.lon,height,12,w,h,{weather:0,rain:0,haze:0,eye:{lat:place.lat,lon:place.lon},manualHeading:true,yaw:0,pitch:PI/2,lens:900})
     pixel=height/scene.orbitProjection.pose[14]
     const {geometry,dynamic,params}=sceneFrame(scene,{projection,aspect:w/h,instant:true});lens.upload(geometry,dynamic,type);lens.set(params)
     return lens.batch(w,h,0,h,0,16).slice()
   }
   const both=film(paint(150,0)),grey=film(paint(150,150)),dark=film(paint(0,0));assert(pixel>40&&pixel<100)
   for(let y=0;y<h;y++){
     const land=Array.from({length:w},(_,x)=>{const k=3*(x+y*w);return (both[k]-dark[k])/(grey[k]-dark[k])}),north=(h/2-y-.5)*pixel
     // Where half is land, and over how many pixels it changes.
     const at=land.findIndex(v=>v<.5),line=(at-.5-(.5-land[at])/(land[at-1]-land[at])+.5-w/2)*pixel,soft=land.filter(v=>v>.1&&v<.85).length
     show(file,'row',y,'bank at',line.toFixed(0),'m, is',edge(north).toFixed(0),'soft over',soft)
     assert(abs(line-edge(north))<90,`${file}: the bank lies ${line-edge(north)} m off`)
     assert(soft<=3,`${file}: the bank is ${soft} pixels wide`)
     assert(min(...land.slice(0,at-3))>.75&&max(...land.slice(at+3))<.12,file+': land and water keep their colours up to the bank')
   }
 }
}

// --- Which squares a view asks for ---
{
 const at=(lat,lon,height,extra={})=>groundOf(orbitView({...universe(8322),...pier,lat,lon,eye:{lat,lon},progress:orbitProgress(height),lens:35,manualHeading:true,yaw:0,pitch:PI/2,...extra},900,600))
 const from=(points,held=null,scene=null)=>bestGround(points,held,scene)
 // Far out the cells of the globe will do. The first picture asks for nothing.
 assert.equal(from(at(41,14,13400000)),null)
 const italy=from(at(41,14,300000));assert(italy.layout&&hypot(italy.lat-41,(italy.lon-14)*.75)<4)
 // They stay while somebody looks around, and follow a flight.
 for(const [lat,lon] of [[41.5,14],[41,15],[40,13]])assert.equal(from(at(lat,lon,300000),italy),italy,'the squares follow every step')
 const moved=from(at(41,28,300000),italy);assert(moved!==italy&&abs(moved.lon-28)<4,'the squares stay behind')
 assert(blur(at(41,14,300000),italy)<blur(at(41,14,300000),null)-1)
 // A built-in place is sharper from low, and from a height the wider land.
 assert.equal(from(at(48.87,2.3,60000)).key,'paris');assert.equal(from(at(48.87,2.3,60000),italy).key,'paris');assert(from(at(48.87,2.3,2500000)).layout)
 // What stands on the ground has to lie within the finest part.
 const pin={lat:40.2,lon:12.6},own=from(at(40.3,12.7,20000),italy,pin);assert(own!==italy&&max(...offset(own,pin.lat,pin.lon).map(abs))<41000,'the squares do not hold the pin')
 const p=new Float32Array(2048);placeGround(p,pin,{place:own});assert.equal(p[1863],1);placeGround(p,pin,{place:italy});assert.equal(p[1863],0)
 // From far away nobody needs the narrow cells.
 assert.deepEqual(from(at(41,14,6200000))?.layout.cells,[2560,5120])
}

// --- Loading ---
{
 const saved=[globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap,globalThis.Worker,console.warn],jobs=[],settle=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r))}
 globalThis.fetch=async()=>{throw Error('offline')};globalThis.createImageBitmap=async()=>{throw Error()};globalThis.OffscreenCanvas=class{};console.warn=()=>{}
 globalThis.Worker=class{constructor(){this.on=true}postMessage(m){jobs.push({...m,worker:this,done:()=>this.onmessage({data:{out:new Uint32Array(head+m.layout.cells.length*m.layout.side**2)}}),failed:()=>this.onmessage({data:{error:'offline'}})})}terminate(){this.on=false}}
 const {countryFor:ask,grounded:held,onGround:tell}=await import('../dist/surroundings.js?country');let told=0;tell(()=>told++)
 // Every frame may ask. The worker gets one job at a time, and then the last one.
 for(let i=0;i<9;i++)ask(41,14,64);await settle();assert.equal(jobs.length,1)
 for(const lon of [30,40,50,60])for(let i=0;i<3;i++)ask(41,lon,64);await settle();assert.equal(jobs.length,1,'the worker drowns in jobs')
 jobs[0].done();await settle();assert.equal(held(),null,'an old answer was installed');assert.equal(jobs.length,2);assert.equal(jobs[1].place.lon,60)
 jobs[1].done();await settle();assert.equal(held().place.lon,60);assert.equal(told,1)
 const f=new Float32Array(held().words.buffer,0,head);assert(abs(f[2]-cos(41*PI/180))<1e-6&&f[5]===640&&held().words[0]===4+256*64,'the squares do not say where they lie')
 // A scene in the middle of them keeps them.
 ask(41.05,60.1,64);await settle();assert.equal(jobs.length,2)
 // After a failure it waits half a minute.
 mock.timers.enable({apis:['setTimeout']});ask(0,0,64);await settle();jobs[2].failed();await settle();ask(0,0,64);await settle();assert.equal(jobs.length,3,'it asks again at once')
 mock.timers.tick(30001);ask(0,0,64);await settle();assert.equal(jobs.length,4);mock.timers.reset()
 ;[globalThis.fetch,globalThis.OffscreenCanvas,globalThis.createImageBitmap,globalThis.Worker,console.warn]=saved
}

// --- What ships ---
{
 // The list names every picture, and no other is there.
 const files=new Set(readdirSync('dist/land')),listed=tiles.split(' ')
 for(const q of listed)for(const kind of ['ground','cover'])assert(files.delete(`${kind}-${q}.webp`),q+' is missing')
 assert.equal(files.size,0,'tiles that nobody asks for: '+[...files].slice(0,5))
 // Neighbours agree about the cells on both sides of their seam.
 const off=[]
 for(const [z,y,x] of [[0,3,12],[0,4,14],[0,8,9],[1,2,7],[2,1,4]]){
   const a=await landCover(z,y,x),b=await landCover(z,y,x+1);if(!a||!b)continue
   for(let j=0;j<wide;j+=3)for(let i=0;i<2*rim;i++)off.push(abs(a[4*(tile+i+j*wide)]-b[4*(i+j*wide)])/255)
 }
 assert(off.length>1000&&mean(off)<.02,'the tiles do not fit together: '+mean(off))
 await mountSurvey()
 const middle=v=>[...v].sort((a,b)=>a-b)[v.length>>1],shifts=[]
 for(const place of places){
   const {words}=await readGround(place.key),side=512,fine=(l,i,j)=>words[head+i+(j+l*side)*side]
   const {words:own}=await mountCountry(place.lat,place.lon,{cells:[1280]}),same=[],tone=[]
   // Water: the map of the streets has the banks to the metre. In cells of 1280 m, as far as 300 km.
   for(let j=21;j<side-21;j++)for(let i=21;i<side-21;i++){const a=fine(7,i,j)>>>28,b=own[head+i+j*side]>>>28;same.push(a>11&&b<4||a<4&&b>11?0:1)}
   // Land: Sentinel-2 in cells of 160 m, in blocks of 5 km.
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
     const s=[[],[],[]],m=[[],[],[]];let wet=0
     for(let j=0;j<32;j++)for(let i=0;i<32;i++){const w=fine(4,x*32+i,y*32+j);wet+=w>>>28;for(let c=0;c<3;c++)s[c].push((code(w,c)/255)**2)}
     for(let j=0;j<4;j++)for(let i=0;i<4;i++){const w=own[head+224+x*4+i+(224+y*4+j)*side];wet+=w>>>28;for(let c=0;c<3;c++)m[c].push((code(w,c)/255)**2)}
     if(!wet)tone.push([0,1,2].map(c=>log((mean(m[c])+.01)/(mean(s[c])+.01))))
   }
   const right=mean(same),shift=tone.length>9?[0,1,2].map(c=>middle(tone.map(t=>t[c]))):[]
   show(place.key,'water and land where the map has them',(100*right).toFixed(2)+' %','land against Sentinel-2',tone.length,shift.map(v=>v.toFixed(2)).join(' '))
   if(!process.env.SHOW){assert(right>.995,`${place.key}: ${right} of the water is where the map has it`);shift.forEach(v=>assert(abs(v)<.37,`${place.key}: the land has another colour, ${shift}`))}
   if(shift.length)shifts.push(shift)
 }
 // Sentinel-2 saw some of them later in the summer. Together they show the same colours.
 [0,1,2].forEach(c=>assert(abs(mean(shifts.map(s=>s[c])))<.08,'the land has other colours than Sentinel-2 sees: '+shifts.map(s=>s[c])))
}
console.log('Tiles, squares around a point, both kernels, the choice, loading and the shipped land passed.')
