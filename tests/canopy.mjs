import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {phenology,growTree,plantCanopy} from '../dist/canopy.js'
import {engine,pack,formats} from '../dist/world.js'
import {attach,buildCity,cameraTree,detailView,street,tree} from '../dist/streets.js'
import {generateField,frameField} from '../dist/field.js'
import {geometryID,mesh} from '../dist/stream.js'

const summer='2028-06-15',winter='2028-01-14',autumn='2028-10-18',spring='2028-04-01'
for(let j=0;j<366;j++){
 const date=new Date(Date.UTC(2028,0,1+j)).toISOString().slice(0,10)
 for(const lat of [-82,-45,0,45,82])for(let kind=0;kind<5;kind++){
   const state=phenology(date,lat,kind)
   for(const [key,v] of Object.entries(state))assert(v>=0&&v<=(key==='day'?366:1))
 }
}
assert.equal(phenology(winter,47).leaf,0)
assert.equal(phenology(summer,47).leaf,1)
assert.equal(phenology(winter,-47).leaf,1)
assert.equal(phenology(summer,-47).leaf,0)
assert(phenology(winter,47,2).leaf>.8)
assert(phenology(winter,0).leaf>.9)
assert(phenology(spring,47,3).bloom>.5)
assert(phenology(autumn,47).fall>.8)
const specimen={x:0,z:3,h:8.6,key:916421,species:0}
const canopy=growTree(specimen,summer,47,4),bare=growTree(specimen,winter,47,4)
const woody=q=>q[10]>=126
assert.deepEqual(canopy.filter(woody),bare.filter(woody))
assert(bare.every(woody))
assert(canopy.length>350&&canopy.length>bare.length)
assert.deepEqual(canopy,growTree(specimen,summer,47,4))
assert.notDeepEqual(canopy,growTree({...specimen,key:916422},summer,47,4))
for(const q of canopy){
 assert(q.every(Number.isFinite)&&q.length===16)
 assert(Math.abs(Math.hypot(q[7],q[8])-1)<.000001)
 assert(Math.abs(Math.hypot(q[14],q[15])-1)<.000001)
}
// Mirrored local origins must emit the same branches and leaf streams.
function shifted(dx){
 const A=[]
 plantCanopy(A,{lat:47,ox:dx,trees:[[101-dx,9,9,.91]],green:[],water:[],buildings:[]},
   {seed:2780,date:summer},{x:96-dx,z:0,pixels:1024},[],1000,{})
 return A.map(q=>q.map((n,i)=>+(i?n:n+dx).toFixed(6)))
}
assert.deepEqual(shifted(0),shifted(192))

// Two old links with only a position can straddle the Voronoi boundary
// of adjacent trees within the former half-metre cache cell.
{
 const map={trees:[[-2,2,9,1],[2,2,9,1]],green:[],water:[],buildings:[]}
 const origin={date:'2026-06-14',seed:8322,lens:35}
 function visit(x,site){
   const view=detailView({...origin,inspect:{point:[x,1,2],site}})
   const parts=[]
   plantCanopy(parts,map,origin,view,[],600,{})
   const counts=new Map()
   for(const {instance} of parts)counts.set(instance,(counts.get(instance)||0)+1)
   return {key:view.key,counts,stem:[...counts].sort((a,b)=>b[1]-a[1])[0][0]}
 }
 const a=visit(-.08),b=visit(.08)
 assert.notEqual(a.stem,b.stem)
 assert.notEqual(a.key,b.key,'Two non-equivalent inspected crowns shared one request key')
 const tree={instance:a.stem,type:9,theme:126}
 assert.deepEqual(visit(-1.8,tree),visit(1.8,tree),'Named tree lost its priority after moving the support')
 const insect={type:38,patch:{id:3},wing:2}
 assert.deepEqual(visit(-1.8,insect),visit(1.8,insect),'An unrelated tree tracked the flight path')
}
const lake=attach('canopy-test',generateField('alpine',8322))
const s=frameField(street('canopy-test','Lake',summer,13.5),'alpine')
Object.assign(s,{seed:8322,target:[-.25,1.55,-9.35],yaw:-.484,pitch:-.225,focus:12,lens:25,stop:4})
assert.notEqual(geometryID(s),geometryID({...s,date:winter}))
const view=detailView(s),city=buildCity(s,view)
assert(city.stats.trees>300&&city.stats.wood>1000&&city.stats.clusters>1000&&city.stats.fineTrees>=2)
assert(city.static.every(Number.isFinite)&&(city.static.length-city.static[1])/16<=30000)
assert.deepEqual((await mesh(s,lake,view)).static,city.static)
const e=engine(new WebAssembly.Module(readFileSync(process.env.CANOPY_WASM||'dist/lens.wasm')))
e.upload(city.static,tree([]));e.set(pack(s))
const energy=e.batch(96,64,0,64,0,1)
assert(energy.every(v=>v>=0&&Number.isFinite(v)))
e.upload(cameraTree(city.static,s,formats[0]))
assert.deepEqual(e.batch(96,64,0,64,0,1),energy)
let bark=0,lamina=0
for(let y=0;y<64;y++)for(let x=0;x<96;x++){
 const h=e.pick(x+.5,y+.5,96,64)
 if(h[9]===126)bark++
 if(h[9]===120)lamina++
 if(h[9]>=120)assert(Math.abs(Math.hypot(h[6],h[7],h[8])-1)<1e-4)
}
assert(bark>6&&lamina>180)
// Same shaded ground and camera, with a leaf volume between the ground and
// the sun. Both gaps and filtered leaf shadows must appear in a single shot.
Object.assign(s,{target:[0,1.5,-1.5],yaw:0,pitch:Math.PI/4,lens:44,alt:1.56,az:0,rain:0,weather:0,focus:2.2})
function shadow(geom){
 e.upload(tree(geom));e.set(pack(s))
 return e.batch(48,36,0,36,0,1)
}
const cluster=[0,4,0,9,1.12,.36,1.12,1,0,.725,120,100.232,0,0,0,1]
const clear=shadow([]),leaves=shadow([cluster])
const second=cluster.slice();second[1]=5;second[9]=.411
const layers=shadow([cluster,second])
let green=0,gaps=0,deep=0
for(let i=0;i<clear.length;i+=3){
 if(clear[i]===leaves[i])gaps++
 if(leaves[i]<clear[i]*.6&&leaves[i+1]/clear[i+1]>leaves[i]/clear[i])green++
 if(layers[i]<leaves[i]*.9)deep++
 assert(layers[i]<=leaves[i]+.0001)
}
assert(green>400&&gaps>50&&deep>200)
console.log('366 dates, hemisphere reversal, seed continuity, static BVH / camera traversal match, dappled and multilayer transmitted light passed',
 {trees:city.stats.trees,clusters:city.stats.clusters,wood:city.stats.wood,primaryWoodHits:bark,primaryLeafHits:lamina,gaps,green,deep})
