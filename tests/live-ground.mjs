// The ground of a live map. It ends where the water begins, it is paved in a
// dense town and nowhere else, and parks and beaches keep the line of the map.
import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {tilesOf,box,ring} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {density} from '../dist/land-cover.js'
import {groundMesh,lawnOf,PAVED,BEACH} from '../dist/earth-ground.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {invented} from '../dist/relief.js'
import {inside,unproject} from '../dist/mapdata.js'
import {substanceId} from '../dist/substance.js'
import {rng} from '../dist/world.js'

const home=unproject(8415.026,5384.026)
// Blocks of 32 m on streets every 48 m, around an open square of 144 m. A park
// of 200 m on the hills to the north, a river, a beach, a suburb to the east
// and a small village to the west.
const blocks=[];for(let i=-4;i<=4;i++)for(let j=-4;j<=2;j++)if(Math.abs(i)>1||Math.abs(j+1)>1)blocks.push([{render_height:18},'area',box(i*48,j*48,16)])
const village=[[-330,-20],[-345,20],[-318,45],[-352,70],[-325,95]].map(([x,z])=>[{render_height:7},'area',box(x,z,6)])
const suburb=Array.from({length:35},(_,i)=>[{render_height:7},'area',box(236+26*(i%5),-22+26*Math.floor(i/5),6)])
const park=box(20,260,170,70),bank=[-600,-300,600,-260,600,-420,-600,-420],sand=[-600,-292,600,-252,600,-262,-600,-302]
const town={building:[...blocks,...village,...suburb],
 transportation:[-216,-120,120,216].map(x=>[{class:'minor'},'line',[x,-220,x,120]]),
 landcover:[[{class:'wood'},'area',park],[{class:'sand',subclass:'beach'},'area',sand]],
 landuse:[[{class:'commercial'},'area',box(270,-130,30,60)],[{class:'residential'},'area',box(-330,40,60,80)]],
 water:[[{class:'river'},'area',bank],[{class:'lake'},'area',ring(60,270,24)]]}
const get=tilesOf(home,town),land=invented('alpine',7)
const map=relief=>district({kind:'map',lat:home[0],lon:home[1],relief:!!relief},(a,b,_,from)=>extract(a,b,get,from),async()=>relief)
const under=(f,x,z)=>f.filter(q=>{
 const ax=q[4]-q[0],az=q[6]-q[2],bx=q[8]-q[0],bz=q[13]-q[2],D=ax*bz-bx*az,u=((x-q[0])*bz-bx*(z-q[2]))/D,v=(ax*(z-q[2])-(x-q[0])*az)/D
 return u>=0&&v>=0&&u+v<=1
})
let points=0
for(const relief of [undefined,land]){
 const g=await map(relief),f=groundMesh(g,'2026-06-14',5200),r=rng(3)
 assert(f.every(q=>q.length===16&&q.every(Number.isFinite)),'every value is a number')
 assert(f.every(q=>(q[6]-q[2])*(q[8]-q[0])-(q[4]-q[0])*(q[13]-q[2])>0),'all of it faces up')
 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
 const sands=g.green.filter(q=>q[0]==='sand'&&!lawnOf(g,q[1])),woods=g.green.filter(q=>q[0]==='wood'&&!lawnOf(g,q[1]))
 for(let i=0;i<4000;i++){
   const x=1100*(r()-.5),z=1100*(r()-.5),here=under(f,x,z)
   assert.equal(here.length,wet(x,z)?0:1,`${wet(x,z)?'land over the water':'one ground'} at ${x}, ${z}`)
   if(!here.length)continue
   points++
   const kind=here[0][11],beach=sands.some(([,p])=>inside(x,z,p)),wood=woods.some(([,p])=>inside(x,z,p))
   assert.equal(kind===BEACH,beach,`beach at ${x}, ${z}`)
   if(wood&&!beach)assert.equal(kind,g.ground.code+3,`turf in the park at ${x}, ${z}`)
 }
 const kind=(x,z)=>under(f,x,z)[0][11]
 // The square belongs to the town, and so does land that the map calls
 // commercial, though it lacks the houses. A field beside the village does not.
 for(const [x,z] of [[0,-48],[40,-20],[-30,-80],[24,24],[-100,-130],[270,-130],[285,-100]])assert.equal(kind(x,z),PAVED,`paved at ${x}, ${z}`)
 for(const [x,z] of [[-290,30],[-338,45],[-400,30],[275,56],[301,30],[345,-130]])assert.notEqual(kind(x,z),PAVED,`open land at ${x}, ${z}`)
 // Gardens have trees, streets and squares have none that the map lacks.
 const wild=g.trees.filter(([x,z])=>x>225&&x<320&&z>-35&&z<150).length,paved=g.trees.filter(([x,z])=>density(g,x,z)>=.97&&!g.green.some(([,p])=>inside(x,z,p))).length
 assert(wild>8&&paved<wild/4,`${wild} trees in the gardens, ${paved} on paving`)
 if(!relief)continue
 assert(woods.length,'the park rises with its hill')
 // As it is drawn: facets with the look of a street, and of measured sand.
 attach('test',g)
 const s=street('test','x','2026-06-14',14),{static:q}=buildCity(s),looks=new Set()
 for(let i=q[1];i<q.length;i+=16)if(q[i+3]===21&&!q[i+1]&&!q[i+5]&&!q[i+12])looks.add(q[i+10]-200)
 assert(looks.has(substanceId('asphalt-worn')))
 const shore=new Set();for(let i=q[1];i<q.length;i+=16)if(q[i+3]===21&&q[i+10]===200+substanceId('sand'))shore.add(i)
 assert(shore.size>20,'the beach is sand')
 assert((q.length-q[1])/16<=cityLimit)
}
// A map without facts keeps the terrain it always had, bit for bit.
const old={lat:47,lon:8.2,ox:0,oz:0,biome:'forest',relief:land,green:[['sand',box(-60,-120,40,30)],['grass',box(120,120,50)]],
 water:[['lake',ring(-140,90,50)]],buildings:Array.from({length:24},(_,i)=>[9,box(-40+(i%6)*26,-30+Math.floor(i/6)*26,8),0]),roads:[[6,[-300,-40,300,20],0,0]]}
const plain=await district({kind:'map',lat:47,lon:8.2,relief:true},async()=>structuredClone(old),async()=>land)
const digest=createHash('sha256')
for(const limit of [5200,15000])digest.update(new Uint8Array(Float32Array.from(groundMesh(plain,'2026-06-14',limit).flat()).buffer))
assert.equal(digest.digest('hex').slice(0,16),'3438130bc51160e0')
console.log(`live ground: ${points} places on dry land, each with one ground of the right kind`)
