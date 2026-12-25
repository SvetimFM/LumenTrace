// Walk and photograph through the same room. PROOFS=/tmp/proofs with
// SAMPLES=32 also reproduces the three 456 × 240 Seattle views as PPMs.
import {cityLimit,treeWords} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {addressHit} from '../dist/surface-site.js'
import {attach,street,buildCity,moving,tree} from '../dist/streets.js'
import {cafeRange,cafeView} from '../dist/cafe.js'
import {pierPoint,pierUV,shop,pendants} from '../dist/pier-site.js'
import {engine,develop,pack} from '../dist/world.js'
import {bindWorld,pier,universe,seattle} from '../dist/continuum.js'
import {frameFor} from '../dist/light-field.js'
import {sunlight} from '../dist/mapdata.js'
import {barriers,move,constrainAltitude} from '../dist/walk.js'
import {frameField,generateField} from '../dist/field.js'
import {findHabitat} from '../dist/seasons.js'

const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const type=read('dist/type.bin')
const w=seattle(universe(8322))
attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const s=bindWorld(street('seattle','Seattle waterfront'),w)
Object.assign(s,cafeView(s),{seed:w.seed})
sunlight(s)
const city=buildCity(s)
const grid=barriers(city.static)
assert(city.stats.cafe>200&&city.static.length<=treeWords(cityLimit))
const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
const paneErrors=[]
// A shade and the light sampled by every receiver must have the same ID.
const pendantIds=[]
for(let j=city.static[1];j<city.static.length;j+=16){
 const q=city.static.subarray(j,j+16)
 if(q[3]!==8)continue
 if(pendants.some(p=>Math.hypot(...pierPoint(s,...p).map((x,i)=>x-q[i]))<.001))pendantIds.push(q[11])
}
if(pendantIds.sort().join()!=='-1,-2,-3,-4')paneErrors.push(['pendant IDs',pendantIds])
const pos=s.target.slice()
const shift=(u,v)=>{
 const [x,,z]=pierPoint(s,u,0,v)
 move(grid,pos,x-pier.anchor[0],z-pier.anchor[2],city)
 return pierUV(pos[0],pos[2])
}
const [u,v]=shift(3.13,0)
near(u,2.5);near(v,shop.door)
near(shift(0,1.45)[1],-1.19)
const window=cafeView(s,'window')
near(pos[0],window.target[0]);near(pos[2],window.target[2])
assert(shift(-3,0)[0]>shop.front+.34,'Window shelf must stop a walking camera')
assert(shift(3,0)[0]<4.69,'Counter must block the service aisle')
assert(constrainAltitude(grid,pos,350)<3.25,'Ceiling failed to constrain upward motion')
assert(constrainAltitude(grid,[pos[0],110,pos[2]],1)>3.5,'Descent went through roof')
shift(0,-1.45)
assert(shift(-4.61,0)[0]<.1,'The door must also allow exit')
assert(cafeRange(s)<3)
assert.equal(cafeRange({...s,continuum:null}),cafeRange(s),'legacy direct view')
assert.equal(cafeRange({...s,key:'tokyo'}),Infinity)
assert.equal(pack(s)[53],4)
assert.equal(pack({...s,neon:0})[53],0)
for(const name of ['entrance','window','bee']){
 Object.assign(s,cafeView(s,name))
 const dynamic=moving(s,city),field=frameFor(s,city,dynamic,false,1440)
 const params=field?.params||pack(s)
 e.upload(field?.geometry||city.static,field?.dynamic||dynamic,type);e.set(params)
 const hit=e.pick(72,40,144,80)
 if(name==='entrance')assert(hit[1]>6,'Door obstructed')
 else{
   assert(findHabitat(s,city,hit)?.waterfront,'Autofocus must see through the glass · '+hit)
   assert(Math.abs(hit[1]-s.focus)<.06)
   const pane=e.pick(72,40,144,80,true)
   if(pane[5]!==7||pane[9]!==96||pane[1]>=hit[1])paneErrors.push(['glass',name,pane[5],pane[9],pane[1]])
   else assert.equal(addressHit(s,pane).mode,2)
   assert.deepEqual(e.pick(72,40,144,80),hit,'A pick cannot change the next focus ray')
 }
 if(name==='bee'){
   assert(field,'A 1050 mm lens should resolve the bee')
   let wings=0
   for(let i=0;i<144;i+=2)for(let j=0;j<80;j+=2){
     if(e.pick(i,j,144,80)[9]===86)wings++
   }
   assert(wings>1,'Individual wing must be pickable through glass')
   console.log('Picked',wings,'wing points from inside')
 }
 const film=e.batch(32,18,0,18,0,3)
 assert(film.every(v=>Number.isFinite(v)&&v>=0))
 if(process.env.PROOFS){
   const width=456,height=240,n=+(process.env.SAMPLES||32)
   const pixels=new Float32Array(3*width*height),rgba=new Uint8ClampedArray(4*width*height)
   for(let y=0;y<height;y+=20)pixels.set(e.batch(width,height,y,20,0,n),y*width*3)
   develop(rgba,pixels,width,height,n,s)
   mkdirSync(process.env.PROOFS,{recursive:true})
   write(join(process.env.PROOFS,'cafe-'+name+'.ppm'),Buffer.concat([
     Buffer.from('P6\n'+width+' '+height+'\n255\n'),Buffer.from(rgba.filter((_,i)=>i%4!==3))]))
 }
}

assert.deepEqual(paneErrors,[])

// An isolated full-height pane and a bright emitter on exactly one side.
// The experiment measures both camera branches without the district's fill.
const glass=[0,1,0,7,2,2,.005,1,0,0,96,0,0,0,0,1]
const camera={...street('seattle','Pane test'),yaw:0,pitch:0,target:[0,1,-1],
 lens:50,stop:16,focus:3,rain:0,weather:0,fill:0,alt:1,power:0,bounces:4}
const H=16,W=24,N=32
function signal(z,pane){
 const emitter=[0,1,z,8,4,4,.01,1,0,0,0,0,0,0,0,1]
 const empty=tree([])
 e.upload(tree(pane?[glass,emitter]:[emitter]),empty,type)
 e.set(pack(camera))
 const hits=e.pick(12,8,24,16)
 if(z>0)near(hits[1],2.99)
 const film=e.batch(W,H,0,H,0,N)
 let avg=0
 for(let i=0;i<W*H;i++)avg+=film[3*i+1]
 return avg/(W*H*N)
}
const direct=signal(2,false)
const transmission=signal(2,true)/direct
const reflection=(signal(-3,true)-signal(-3,false))/direct
assert(transmission>.84&&transmission<.99)
assert(reflection>.04&&reflection<.14)
console.log('Green glass transmission',transmission,'reflected increment',reflection)

const styles=new Set()
for(const id of ['quay','estuary']){
 const g=generateField(id)
 attach(id,g)
 const scene=frameField(street(id,id),id)
 scene.seed=g.seed
 let first
 for(const lens of [8,1200]){
   const district=buildCity({...scene,lens})
   const index=barriers(district.static)
   assert(district.shops.length>=2&&district.static.length<=treeWords(cityLimit))
   if(!first)first=district.shops
   else assert.deepEqual(district.shops,first,'The lens must not move doors')
   for(const shop of district.shops){
     const [x,y,z]=shop.door,a=shop.yaw,dx=Math.sin(a),dz=Math.cos(a)
     const p=[x-dx*2,y,z-dz*2]
     move(index,p,6*dx,6*dz,district)
     near(p[0],x+4*dx);near(p[2],z+4*dz)
     move(index,p,-6*dx,-6*dz,district)
     near(p[0],x-2*dx);near(p[2],z-2*dz)
     styles.add(shop.name)
   }
 }
 console.log(id,first.length,'open lots at 8 mm and 1,200 mm')
}
assert.equal(styles.size,3)
console.log('Pier Café, autofocus, collision and seeded storefront tests passed')
