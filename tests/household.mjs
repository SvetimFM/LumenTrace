// What stands in flats has the sizes that are published for it, stands on the floor or
// belongs on a wall, and costs no more than a street full of windows can pay for.
import assert from 'node:assert/strict'
import {household} from '../dist/household.js'
import {kinds,parse} from '../dist/things.js'
import {outlineOf} from '../dist/furnish.js'
const {max}=Math
const names=Object.keys(household),size=name=>{const {box,high,low}=outlineOf(name);return {w:box[1]-box[0],d:box[3]-box[2],h:high,low}}
let most=0,dearest='',near=0,far=0,said=0
const ids=new Set()
for(const name of names){
 assert.equal(kinds[name],household[name],name+' is one of the things')
 const row=parse(household[name]),[least,middle,all]=row.cost,n=max(middle,all),o=size(name)
 near+=n;far+=least
 if(n>most){most=n;dearest=name}
 assert(n<=40,`${name} has ${n} solids near`)
 assert(least<=n,`${name} is dearer far away`)
 // On the floor, or on what it hangs from.
 assert(row.wall||name==='paper.holder'||o.low>-.016,`${name} is ${o.low.toFixed(3)} m in the floor`)
 assert(o.h<=(row.high??9)+.25,`${name} is ${o.h.toFixed(2)} m high and says ${row.high}`)
 if(row.id!==undefined){
   assert(row.id>=1000&&row.id<1200&&!ids.has(row.id),name+' has a number of its own')
   ids.add(row.id)
   // The size that the catalogue tells people is the one that is drawn.
   for(const [i,k] of ['w','h','d'].entries())if(row.size[i]){assert(row.source,name+' says where its size is from');const [least,largest]=[row.size[i]].flat().length>1?row.size[i]:[row.size[i],row.size[i]];assert(o[k]>least*.95&&o[k]<largest*1.05,`${name}: ${k} is ${o[k].toFixed(2)}, said ${row.size[i]}`);said++}
 }
}
// The least and the most of width, depth and height that is published, in metres. What
// hangs over (a duvet, a tap, a handle) may add a hand's breadth.
const published=[
 // EN 1116: units of 60 cm, 60 deep, the worktop at 85 or 90 cm.
 ['kitchen.unit',[.6,.6],[.58,.66],[.85,.92]],['kitchen.drawers',[.6,.6],[.58,.66],[.85,.92]],['kitchen.hob',[.6,.6],[.58,.66],[.85,1.05]],
 // EN 1116: wall units 30 to 35 cm deep. DIN EN 60335-2-31: 65 cm between a hood and a hob of gas.
 ['kitchen.wall',[.6,.6],[.3,.38],[.6,.95]],
 // DIN 18022, mattresses of 90, 140 and 160 by 200 cm with a frame around them.
 ['bed.single',[.9,1.05],[2,2.15],[.4,1.15]],['bed.queen',[1.4,1.6],[2,2.2],[.4,1.25]],['bed.double.unmade',[1.4,1.9],[2,2.25],[.4,1.25]],
 // EN 747: a rail at least 1.4 m above the floor needs a ladder, head room above it.
 ['bunk',[.9,1.35],[2,2.15],[1.4,1.95]],
 // EN 716: 120 x 60 cm of mattress for the smallest.
 ['cot',[.6,.8],[1.2,1.35],[.8,1.1]],
 // Neufert, Architects' Data: baths 170 x 75, basins 60 x 55, wash-hand basins 40 to 45 wide.
 ['bathtub',[1.6,1.8],[.7,.85],[.5,.95]],['basin.bath',[.55,.65],[.48,.62],[1.7,2]],['basin.small',[.36,.5],[.25,.4],[1.4,1.7]],
 // EN 997 and DIN 18040: a pan 36 cm wide, 65 to 70 cm out of the wall with its cistern.
 ['toilet',[.35,.42],[.6,.72],[.75,1.05]],
 // DIN EN 14428: trays of 80 to 90 cm.
 ['shower',[.8,.95],[.8,.95],[1.9,2.2]],
 // EN 527-1: 74 cm for a desk, 160 x 80 in offices.
 ['desk.office',[1.4,1.65],[.7,.9],[.74,1.3]],['desk.home',[1.1,1.3],[.55,.7],[.72,.76]],
 // DIN 68890: wardrobes 60 cm deep, for a hanger is 45 cm wide.
 ['wardrobe',[.9,1.1],[.56,.68],[1.9,2.4]],
 // EN 60601-2-52: beds for patients about 100 x 215 cm.
 ['bed.hospital',[.9,1.1],[2.05,2.35],[.6,1.3]],
]
for(const [name,...limits] of published){
 const o=size(name)
 for(const [i,k] of ['w','d','h'].entries())assert(o[k]>=limits[i][0]-.005&&o[k]<=limits[i][1]+.005,`${name}: ${k} is ${o[k].toFixed(3)}, published ${limits[i]}`)
}
// Four people have elbow room of 60 cm each at a table for them (Neufert).
for(const [name,people] of [['table.small',2],['table.round',4],['table.family',4],['table.meeting',6]]){const {w,d}=size(name);assert(name==='table.round'?Math.PI*w/people>.6:2*(w+d)/people>.6,name)}
console.log(names.length,'things,',ids.size,'of them with a number,',said,'sizes as they are said,',published.length,'as they are published;',(near/names.length).toFixed(1),'solids each near,',(far/names.length).toFixed(1),'far, at most',most,'('+dearest+')')
