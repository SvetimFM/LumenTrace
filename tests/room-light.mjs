// A white plate lies on the tables of the rooms and says how much light it
// gets, by the kernel and in lux: as much as the use of the room asks for, by
// night from its lamps and by day with what comes in. ALL=1 measures the
// nearest room of every kind in every city, CITY and KIND name some, PRINT=1
// lists them all.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {kinds,countryOf} from '../dist/things.js'
import {place,halfSizes} from '../dist/stage.js'
import {become} from '../dist/catalogue.js'
import {luxPerUnit,lampLight,glowOf} from '../dist/practical.js'
import {outOf,within} from '../dist/premises.js'
import {roomsOf,cityAround} from './rooms-fixture.mjs'
import {furnish} from '../dist/furnish.js'
import {hallOf} from '../dist/halls.js'
import {interiors,uses} from '../dist/interiors.js'
const {hypot,PI,max,min,round,floor}=Math
const Y=([r,g,b])=>.2126*r+.7152*g+.0722*b
// In June it is not dark at ten in Paris, and a restaurant still turns its lamps down.
const WITHIN=1.5,SPOT=5,PLATES=16,NIGHT=23.5
const asked=({lux,day=lux},hour)=>hour===14?day:lux

// A lamp of so many lumens gives a point under it what a photometer would read.
const ground=place=>JSON.parse(read('dist/locations/'+place+'.json'))
kinds['test.plate']={id:9999,title:'White plate',group:'Samples',size:[0,0,0],source:'',high:.02,parts:'\n   box 0 .01 0 .1 .01 .1 plaster-smooth #ffffff'}
const core=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin'),W=10
function film(s,city,x,y,z,passes){
 Object.assign(s,{target:[x,y+1,z],yaw:0,pitch:PI/2,lens:200,stop:16,focus:1,objects:[]})
 const o=place(s,W,W,undefined,undefined,null,'Porcelain')
 become(o,'test.plate',{});Object.assign(o,{x,z,y:y-halfSizes(o)[1],angle:0});s.objects=[o]
 const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:1,bounces:5,instant:true})
 core.upload(geometry,dynamic,atlas);core.set(params)
 const f=core.batch(W,W,0,W,0,passes),sum=[0,0,0]
 for(let i=0;i<f.length;i++)sum[i%3]+=f[i]/passes/W/W
 return sum
}
// How bright the ceiling is above a point, seen from 1 m below it, and what it
// is made of, or null where something hangs before it.
function overhead(s,city,x,y,z){
 Object.assign(s,{target:[x,y-1,z],yaw:0,pitch:-PI/2,lens:200,stop:16,focus:1,objects:[]})
 const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:1,bounces:5,instant:true})
 core.upload(geometry,dynamic,atlas);core.set(params)
 let of=''
 for(const [i,j] of [[0,0],[W-1,0],[0,W-1],[W-1,W-1],[W>>1,W>>1]]){
   const h=core.pick(i,j,W,W),is=h[5]+' '+h[9]
   if(Math.abs(h[3]-y)>.03||of&&of!==is)return null
   of=is
 }
 const f=core.batch(W,W,0,W,0,16),sum=[0,0,0]
 for(let i=0;i<f.length;i++)sum[i%3]+=f[i]/16/W/W
 return {light:Y(sum),of}
}
const scene=(key,hour,date='2026-06-14')=>Object.assign(street(key,key,date,hour),{people:0,traffic:0,wildlife:0,rain:0})
const towns=['tokyo','paris','nyc','london','venice','seattle']
let white
{
 attach('seattle',ground('seattle'))
 const s=scene('seattle',23);s.target=[0,300,0]
 const city=buildCity(s),down=2.6,aside=.6,l2=down*down+aside*aside,lux=1000/(4*PI*l2)*down/Math.sqrt(l2)
 const none=film(s,{...city,indoors:[[0,340,0,-6,.1,0,0,0]]},0,299,0,300),lit=film(s,{...city,indoors:[[0,301.6,aside,-6,.1,...lampLight(1000,3000,.1)]]},0,299,0,300)
 white=(Y(lit)-Y(none))*luxPerUnit/lux
 assert(white>.75&&white<.85,'a white plate sends back '+white.toFixed(2)+' of the light')
 // Its colour is that of the lamp.
 const [r,g,b]=lit.map((v,i)=>v-none[i]),[R,G,B]=glowOf(3000)
 assert(Math.abs(r/g/(R/G)-1)<.05&&Math.abs(b/g/(B/G)-1)<.12,'the light of a lamp has another colour')
}
for(const [name,{kelvin}] of Object.entries(interiors))assert(kelvin>=1900&&kelvin<=6500,name+' has lamps of a colour that nobody sells')
for(const [name,{light}] of Object.entries(kinds))if(light)assert(light[3]>=.01&&light[3]<=.45&&light[5]>=1800&&light[5]<=6500,name+' is no lamp')

// Places all over the floor on which one can walk. Under a hanging lamp it is ten
// times as light as beside it, so a few of them say little about the mean.
function placesIn(room,country){
 const {q,a,b,d}=room,hall=hallOf(room),{reached}=furnish({...room,seed:q.seed,country,posts:hall?.posts,middle:hall?.middle},room.kind.plan),free=[]
 for(let U=a+.2;U<b-.1;U+=.2)for(let V=.4;V<d-.1;V+=.2)if(reached(U,V))free.push({u:U,v:V})
 return [...new Set([...Array(PLATES).keys()].map(i=>floor(free.length*((i+.5)*.618034%1))))].map(i=>free[i])
}
const rooms={}
for(const key of towns){
 if(process.env.CITY&&!process.env.CITY.split(',').includes(key))continue
 rooms[key]=roomsOf(key)
}
// One room of every kind, from city to city, or all of them.
const picked=Object.keys(interiors).filter(kind=>!process.env.KIND||process.env.KIND.split(',').includes(kind)).flatMap((kind,i)=>{
 const has=Object.keys(rooms).map((key,k)=>[key,rooms[key].list.find(r=>r.q.interior===kind)]).filter(q=>q[1])
 return process.env.ALL?has:has.length?[has[i%has.length]]:[]
}).sort((a,b)=>towns.indexOf(a[0])-towns.indexOf(b[0]))
const off=[],shares={14:[],[NIGHT]:[]},burnt=[];let plates=0,ceilings=0,brightest=0
for(const [key,room] of picked){
 const {q,kind}=room,spots=placesIn(room,rooms[key].country)
 if(!spots.length)continue
 let lamps
 for(const hour of [NIGHT,14]){
   const s=scene(key,hour),[x,z]=outOf(q,spots[spots.length>>1].u,spots[spots.length>>1].v)
   s.target=[x,1.62,z]
   const city=cityAround(s)
   assert(city.rooms.find(p=>p.i===q.i)?.open,`${key} ${q.interior}: nobody has built the room in which one stands`)
   const got=spots.map(p=>{const [X,Z]=outOf(q,p.u,p.v);return Y(film(s,city,X,(room.y??0)+.8,Z,20))/white*luxPerUnit})
   // A patch of sun behind the glass is no light that a lamp could take back. By
   // night the same place is not among the light ones.
   const half=list=>[...list].sort((a,b)=>a-b)[list.length>>1]
   if(hour===NIGHT)lamps=got
   const even=got.filter((v,i)=>hour===NIGHT||v<2.4*half(got)||lamps[i]>1.5*half(lamps)),mean=even.reduce((n,v)=>n+v,0)/even.length,share=mean/asked(uses[kind.use],hour)
   plates+=got.length;shares[hour].push(share)
   if(process.env.ALL||process.env.KIND||process.env.PRINT)console.log(key,q.interior,hour+' h',mean.toFixed(0)+' lux of',asked(uses[kind.use],hour),'x'+share.toFixed(2))
   if(share>WITHIN||share<1/WITHIN)off.push(`${key} ${q.interior} at ${hour} h: ${mean.toFixed(0)} lux, ${asked(uses[kind.use],hour)} asked for`)
   // The few lamps of the list stand for all that hang there. None of them may
   // burn a spot into the ceiling for the others. Beside a strip right below it, in a
   // hall that has one or two, it is up to 4.8 times as bright as elsewhere.
   if(hour===NIGHT&&!kind.hall){
     const mine=city.indoors.filter(p=>{const [u,v]=within(q,p[0],p[2]);return u>room.a&&u<room.b&&v>0&&v<room.d}),top=(room.y??0)+room.top,inRoom=(x,z)=>{const [u,v]=within(q,x,z);return u>room.a+.2&&u<room.b-.2&&v>.4&&v<room.d-.2}
     const [lx,,lz]=mine[0],near=[],far=[]
     for(let i=0;i<8;i++)for(const r of [.15,.3,.45]){const x=lx+r*Math.cos(i*PI/4),z=lz+r*Math.sin(i*PI/4);const c=inRoom(x,z)?overhead(s,city,x,top,z):null;if(c)near.push(c)}
     // Not in rows: the rails of the lamps are.
     for(let i=0;i<30;i++){const [x,z]=outOf(q,room.a+(room.b-room.a)*(i*.618034%1),room.d*(i+.5)/30);const c=mine.every(p=>hypot(p[0]-x,p[2]-z)>.9)&&inRoom(x,z)?overhead(s,city,x,top,z):null;if(c)far.push(c)}
     // A lamp let into the ceiling is not the ceiling.
     const often=[...far].sort((p,q)=>far.filter(r=>r.of===q.of).length-far.filter(r=>r.of===p.of).length)[0]?.of
     const lights=list=>list.filter(p=>p.of===often).map(p=>p.light).sort((p,q)=>p-q),beside=lights(near),away=lights(far)
     assert(far.length||mine.length>3,`${key} ${q.interior}: nobody sees its ceiling`)
     if(beside.length&&away.length>4){
       const a=beside[beside.length*3>>2],b=away[away.length>>1],ratio=a/b
       ceilings++;brightest=max(brightest,ratio)
       if(process.env.KIND)console.log('   ceiling beside a lamp',a.toFixed(3),'elsewhere',b.toFixed(3),'x'+ratio.toFixed(1))
       if(ratio>SPOT)burnt.push(`${key} ${q.interior} x${ratio.toFixed(1)}`)
     }
   }
 }
}
const middle=list=>list.sort((a,b)=>a-b)[list.length>>1]

// The sun comes in through the glass, as deep as it stands low, and no deeper.
let sunny=0,facing=0
if(rooms.paris&&!process.env.KIND){
 const s=scene('paris',18);s.target=[0,1.62,0];buildCity(s)
 const dx=Math.sin(s.az),dz=Math.cos(s.az)
 for(const room of rooms.paris.list.filter(r=>r.q.over!=='portal'&&!r.kind.hall&&r.q.nx*dx+r.q.nz*dz>.6).slice(0,10)){
   const {q,bays,glass}=room,pane=bays.find(p=>!p.door)
   if(!pane)continue
   const deep=(glass-.8)*(q.nx*dx+q.nz*dz)/Math.tan(s.alt),at=v=>{const [x,z]=outOf(q,pane.u,v);return [x,z]}
   const t=scene('paris',18),[x,z]=at(1);t.target=[x,1.62,z]
   const city={...cityAround(t),indoors:[]},read=v=>{const [X,Z]=at(v);return Y(film(t,city,X,(room.y??0)+.8,Z,48))/white*luxPerUnit}
   const near=read(.35),far=read(deep+.6);facing++
   if(near>800)sunny++
   assert(far<500,`${q.name}: the sun reaches ${(deep+.6).toFixed(1)} m into the room`)
 }
 assert(sunny>=3,`the sun shines into ${sunny} of ${facing} rooms that face it`)
}
delete kinds['test.plate']
assert(!burnt.length,'a lamp burns a spot into the ceiling: '+burnt.join('; '))
assert(!off.length,off.length+' of '+picked.length+' rooms have the wrong light: '+off.join('; '))
console.log(`room light: ${plates} plates in ${picked.length} rooms, by night ${middle(shares[NIGHT]).toFixed(2)} of what their use asks for in the middle, ${shares[NIGHT][0].toFixed(2)} to ${shares[NIGHT].at(-1).toFixed(2)}, by day ${middle(shares[14]).toFixed(2)}, ${shares[14][0].toFixed(2)} to ${shares[14].at(-1).toFixed(2)}, the sun shines into ${sunny} of ${facing} that face it, ${ceilings} ceilings at most ${brightest.toFixed(1)} times as bright beside a lamp`)
