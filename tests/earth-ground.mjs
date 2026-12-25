import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterAt} from '../dist/water.js'
import {district} from '../dist/district.js'
import {reliefAt} from '../dist/relief.js'
import {heightAt,n,step,half} from '../dist/ground.js'
import {groundMesh} from '../dist/earth-ground.js'
import {attach,street,buildCity,detailView,wander} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {clearance} from '../dist/earth-flight.js'
import {advance,scheduled} from '../dist/stream.js'
import {engine} from '../dist/world.js'
import {place,moveOnScreen,propFloor} from '../dist/stage.js'
import {translate} from '../dist/gizmo.js'

const date='2026-06-15',job={kind:'map',lat:35.5131,lon:138.7519,relief:true}
const {relief}=JSON.parse(read('dist/locations/fuji.json'))
relief.y=Float32Array.from(relief.y)
const empty=()=>({roads:[],buildings:[],green:[],water:[]})
const engines=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const font=read('dist/type.bin')
function frame(g,values={}){
 attach('fixture',g)
 const s=street('fixture','Remote pin',date,4.25,69*Math.PI/180,false)
 Object.assign(s,{lens:6,pitch:0,seed:8322,relief:true,...values})
 const city=buildCity(s,detailView(s,2558))
 const {geometry,dynamic,params}=sceneFrame(s,{city,side:2558,aspect:2558/1036})
 assert.equal(params[63],g.ground.code)
 for(const e of engines){e.upload(geometry,dynamic,font);e.set(params)}
 return {s,city,params}
}
function close(a,b,epsilon=.0001){assert(Math.abs(a-b)<epsilon,a+' differs from '+b)}
function survey(g){
 const {s,city}=frame(g)
 close(clearance(s),1.62)
 assert(g.wild&&g.trees.length>50)
 assert.equal(city.lamps.length,0)
 const a=city.static
 assert((a.length-a[1])/16<=cityLimit)
 for(let j=a[1];j<a.length;j+=16)assert(!(a[j+3]===7&&a[j+10]===91),'unexpected planter')
 const hits={}
 for(let x=0;x<2558;x+=10)for(let y=520;y<1036;y+=10){
   const [,,X,Y,Z,k]=engines[0].pick(x,y,2558,1036)
   hits[k]=(hits[k]||0)+1
   if(k===20&&Math.max(Math.abs(X),Math.abs(Z))<310)close(Y,heightAt(s.ground,X,Z),.004)
 }
 assert(!hits[0]&&!hits[-1]&&hits[20]>5000)
 return hits
}
const bare=await district(job,empty,()=>relief)
const track=await district(job,()=>({...empty(),roads:[[3,[400,0,400,88]]]}),()=>relief)
assert.deepEqual(track.ground,bare.ground)
assert.deepEqual(track.trees,bare.trees)
const hits=survey(track)
assert.deepEqual(hits,survey(bare))
console.log('6 mm at 04:15, with and without a 3 m track 400 m away',hits)

// The BVH may use a different number of outer rings per detail tier. Only
// the horizon is open. Include packed normals in the seam comparison.
for(const budget of [5200,8000,15000]){
 const mesh=groundMesh(track,date,budget),vertices=new Map(),edges=new Map(),distance=[]
 assert(mesh.length<=budget)
 function id(...p){
   if(!vertices.has(p.join())){vertices.set(p.join(),vertices.size);distance.push(Math.hypot(p[0],p[2]))}
   return vertices.get(p.join())
 }
 function edge(x,y){
   const key=Math.min(x,y)*65536+Math.max(x,y)
   edges.set(key,(edges.get(key)||0)+1)
 }
 for(const t of mesh){
   assert(t.every(Number.isFinite))
   assert((t[6]-t[2])*(t[8]-t[0])>(t[4]-t[0])*(t[13]-t[2]))
   const a=id(t[0],t[1],t[2],t[7]),b=id(t[4],t[5],t[6],t[14]),c=id(t[8],t[12],t[13],t[15])
   edge(a,b);edge(b,c);edge(c,a)
 }
 for(const [k,count] of edges){
   if(count===2)continue
   assert.equal(count,1)
   close(distance[k>>16],249*143);close(distance[k%65536],249*143)
 }
}
// Feed the actual reprojection a synthetic eastward rise in metres.
const slope=await reliefAt(0,0,async(z,x)=>Float32Array.from({length:65536},(_,i)=>
  500+((x-2**(z-1))*256+i%256)*2**(12-z)*2))
assert.equal(slope.local.length,n*n)
assert(slope.local[half*n] < -10&&slope.local[half*n+n-1]>10)
const slopes=await district(job,()=>({...empty(),green:[['farmland',[-320,-320,320,-320,320,320,-320,320]]]}),()=>slope)
const mixed=await district(job,()=>({...empty(),roads:[[7,[125,-310,125,310]]],
 water:[['lake',[-133,40,-80,40,-80,95,-133,95]]],buildings:[[12,[80,-56,91,-56,91,-39,80,-39]]]}),()=>slope)
for(const [x,z] of [[125,0],[125,77],[-115,83],[85,-50]])close(heightAt(mixed.ground,x,z),0)
assert(heightAt(mixed.ground,-155,-88)<-4)
assert(heightAt(mixed.ground,225,0)>4)
for(const x of [-103,102]){
 const y=heightAt(slopes.ground,x,11)+1.62
 const {params}=frame(slopes,{target:[x,y,11],pitch:1.34,forecast:3})
 assert(params[60]<0)
 for(const e of engines){
   const [,,X,Y,Z,kind]=e.pick(401,221,802,442)
   assert.equal(kind,20)
   close(Y,heightAt(slopes.ground,X,Z))
 }
}
const sea=await district({kind:'synthetic',home:{lat:0,lon:-145,biome:'sea'},seed:8322})
frame(sea,{lens:50,waves:0})
for(const e of engines){
 const [,,x,y,z,kind]=e.pick(500,301.75,1000,600)
 assert.equal(kind,4)
 assert(Math.hypot(x,z)>500)
 close(y,-(x*x+z*z)/12742000)
 assert.equal(e.pick(500,299,1000,600)[5],-1)
}
const g=await district({...job,relief:false},empty)
const {s}=frame(g)
s.relief=false
s.target=[201,heightAt(g.ground,201,9)+1.62,9]
s.objects.push({x:224,y:heightAt(g.ground,224,13)+.75,z:13})
const old=s.ground
assert.equal(advance(s,undefined,j=>district(j,empty)),false)
await scheduled(s).ready
assert.equal(advance(s),true)
assert.notEqual(s.ground,old)
for(let i=-80;i<80;i+=step)close(heightAt(s.ground,i,15),heightAt(old,i+192,15))
close(clearance(s),1.62)
close(s.objects[0].y-heightAt(s.ground,32,13),.75)
const coast=frame(sea,{lens:50,waves:1}).s
for(const e of engines){
 const [,,x,y,z,kind]=e.pick(500,301.75,1000,600)
 assert.equal(kind,4)
 assert(Math.hypot(x,z)>500)
 close(y,waterAt(coast,x,z).height)
}
console.log('Watertight LODs, DEM, signed picks, local foundations, ocean, weather and streaming continuity passed')

// An edited light and a structure should obey the same local height
// control as the camera, including on the negative side of a slope.
for(const x of [-100,115]){
 const {s}=frame(slopes,{target:[x,heightAt(slopes.ground,x,6)+1.62,6],pitch:.85})
 const o=place(s,160,90)
 moveOnScreen(s,o,{...o},15,500,160,90)
 close(o.y,propFloor(s,o))
 translate(s,o,{...o},{key:'y',units:1,dx:0,dy:-1,depth:5,forward:0},0,100)
 close(o.y,propFloor(s,o))
}
const p=wandering(track)
assert(p.scouted&&p.ground===track.ground)
close(clearance(p),1.62)
function wandering(g){
 attach('fixture',g)
 return wander(street('fixture','Remote pin',date,4.25,0,false),8347)
}
