import assert from 'node:assert/strict'
import {enrichCover,coverAt,settlement} from '../dist/land-cover.js'
import {plantCanopy} from '../dist/canopy.js'
import {beds} from '../dist/beds.js'
import {urbanHabitat} from '../dist/habitat.js'
import {createHabitat} from '../dist/ecology.js'
import {beePoint,bloomPoint,habitatView,pollinatorStudy} from '../dist/seasons.js'
import {shifted} from '../dist/relief.js'

const map=(props={})=>enrichCover({lat:46.127,lon:-121.234,ox:0,oz:0,biome:'forest',
 ground:{},buildings:[],roads:[],green:[],water:[],...props})
const rect=(x,z,w,h)=>[x,z,x+w,z,x+w,z+h,x,z+h]
const base=map({wild:true})
const track=map({roads:[[3,[400,0,400,88]]]})
const remote=map({buildings:[[6,rect(-380,-10,20,60)]]})
const scene={seed:8322,date:'2026-06-15'}
const view={x:0,z:0,altitude:0,pixels:1600}
const flowers=g=>beds([],g,scene,view,()=>false)
assert(base.trees.length>500&&base.trees.length<3000)
assert(new Set(base.trees.map(t=>t[4])).size>=3)
assert.deepEqual(track.trees,base.trees)
assert.deepEqual(remote.trees,base.trees)
assert(Number.isInteger(base.coverSeed))
assert.deepEqual(map({lon:base.lon+.001,coverSeed:base.coverSeed}).trees,base.trees)
for(const g of [base,track,remote]){
 assert.equal(settlement(g,0,0),0)
 assert.equal(coverAt(g,0,0),null)
 assert(flowers(g).length>0&&flowers(g).every(b=>!b.planter))
}
const road=map({roads:[[8,[-400,0,400,0]]]})
const lamps=[[0,.03,0,3,4.48,.02,60,0,1]]
let count=0
urbanHabitat(lamps,road,scene,view,()=>count++,[])
assert.equal(count,0,'a through road alone does not imply urban planters')
assert(road.trees.every(([,z])=>Math.abs(z)>4.48+1.8))
const edge=map({wild:true,buildings:[[15,rect(16,-70,24,150)]]})
assert(flowers(edge).some(b=>b.planter)&&flowers(edge).some(b=>!b.planter))
for(const {planter,anchor:[x,,z]} of flowers(edge))assert.equal(planter,settlement(edge,x,z)>.2)
const layout={water:[['water',rect(-320,-320,195,640)]],
 green:[['farmland',rect(-125,-320,110,640)],['wood',rect(125,-320,195,640)]],
 buildings:[[16,rect(-4,18,30,30)]],roads:[[6,[0,-80,35,10]]]}
const mixed=map(layout)
for(const g of [mixed,structuredClone(mixed)]){
 for(const [x,z,kind] of [[-240,0,'water'],[-98,0,'farmland'],[175,0,'wood'],[3,25,'building'],[35,10,'road'],[85,25,null]])
   assert.equal(coverAt(g,x,z),kind)
 assert(settlement(g,12,27)>.8)
 assert.equal(settlement(g,92,27),0)
 assert(settlement(g,12,63)<settlement(g,12,46))
 assert(g.trees.every(([x,z])=>x>=-15&&[null,'wood'].includes(coverAt(g,x,z))))
 assert(g.trees.filter(([x])=>x>=125).length>200)
}
for(const kind of ['sea','arid','tundra','meadow']){
 const g=map({biome:kind})
 if(kind==='sea'){assert.equal(g.trees.length+flowers(g).length,0);continue}
 assert(g.trees.length&&g.trees.length<base.trees.length)
 if(kind!=='meadow')assert(g.trees.every(([,,h,,s])=>h<2&&s===4))
}
assert.equal(map({relief:{base:2600,snow:2450}}).trees.length,0)
// The 192 m walk overlap must contain the identical stems, species, age
// and development. The district may be handed to a different worker.
const shiftedTrees=(ox,oz)=>{
 const [lat,lon]=shifted(base.lat,base.lon,ox,oz)
 const g=map({lat,lon,ox,oz,buildings:[[12,rect(67-ox,95-oz,21,35)]]})
 const overlap=g.trees.map(([x,z,...a])=>[x+ox,z+oz,...a])
   .filter(([x,z])=>Math.hypot(x-96,z-96)<130)
 assert(overlap.length>50)
 return [overlap,settlement(g,95-ox,97-oz)]
}
assert.deepEqual(shiftedTrees(0,0),shiftedTrees(192,192))
const grow=ground=>{
 const parts=[]
 plantCanopy(parts,{...base,ground,trees:[[12,4,8,.25,2]]},scene,view,[],2048,{})
 return parts
}
const flat=grow(null),slope=grow({n:3,step:16,y:[-4,0,4,-4,0,4,-4,0,4]})
assert(flat.length===slope.length&&flat.length>10)
assert(slope.every((p,i)=>Math.abs(p[1]-flat[i][1]-3)<1e-12))
function habitat(g){
 const box=(a,x,y,z,t,w,h,l,angle=0,k=0,c=0)=>a.push([x,y,z,t,w,h,l,Math.cos(angle),Math.sin(angle),k,c,0,0,0,0,1])
 const parts=[],hab=createHabitat(parts,box,g,scene,view,2400,{})
 return {parts,hab}
}
const soil=habitat(base)
assert(soil.parts.length>500&&soil.parts.every(p=>p[3]!==7&&p.every(Number.isFinite)))
assert.deepEqual(soil,habitat(track))
assert.deepEqual(soil,habitat(remote))
assert.deepEqual(habitat({...base,ground:{code:4}}),{parts:[],hab:null})
const hill=habitat({...base,ground:{n:3,step:100,y:Array(9).fill(4)}})
assert(hill.hab.nectar.length>0)
assert(hill.hab.nectar.every((p,i)=>Math.abs(p[1]-soil.hab.nectar[i][1]-4)<1e-12))
assert(hill.parts.every((p,i)=>Math.abs(p[1]-soil.parts[i][1]-4)<1e-12))
assert(hill.hab.flocks.every((f,i)=>f.y===soil.hab.flocks[i].y+4))
const houses=habitat(edge),upland=habitat({...edge,ground:{n:3,step:100,y:Array(9).fill(-6)}})
assert(houses.parts.some(p=>p[3]===7))
assert(upland.parts.every((p,i)=>Math.abs(p[1]-houses.parts[i][1]+6)<1e-12))
const flower=soil.hab.patches[0],raised=hill.hab.patches[0]
assert.equal(raised.anchor[1],5)
const lifted=(p,q)=>p.every((v,i)=>Math.abs(v-q[i]-(i===1?4:0))<1e-12)
for(const time of [0,1.8,4.8]){
 const s={...scene,alt:1,time,wildlife:1}
 assert(lifted(bloomPoint(s,0,raised),bloomPoint(s,0,flower)))
 assert(lifted(beePoint(s,raised),beePoint(s,flower)))
 for(const mode of ['flower','bee'])assert(lifted(habitatView(s,raised,mode).target,habitatView(s,flower,mode).target))
 const worker=patch=>{
   const points=[]
   let x,z
   pollinatorStudy({...s,target:patch.anchor},1600,32,(u,v)=>{x=u;z=v},
     (_,y)=>points.push([x,y,z]),()=>{},{patches:[patch]})
   return points
 }
 const before=worker(flower),after=worker(raised)
 assert(before.length>16&&before.length===after.length)
 assert(after.every((p,i)=>lifted(p,before[i])))
}
for(const kind of ['water','farmland','sand']){
 const land=[[kind,rect(-200,-200,400,400)]]
 const district=map(kind==='water'?{water:land}:{green:land})
 assert.equal(habitat(district).parts.length,0)
}
console.log('Remote roads, agricultural and urban cover, bare ground, forest continuity and intact sloping canopies passed.')
