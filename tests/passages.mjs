// A way that the map leads through a house stays open: the lanes under
// Venetian houses, an arcade, a street under an arch. The house above it, its
// other walls and the people in it know about it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,moving,places} from '../dist/streets.js'
import {survey,houseAt,lowWalls} from '../dist/fabric.js'
import {crossed,cellAt} from '../dist/cells.js'
import {lookAround} from '../dist/sightline.js'
import {inside} from '../dist/mapdata.js'
const {abs,sin,cos,hypot,min,max}=Math
const solids=a=>{const out=[];for(let k=a[1];k+16<=a.length;k+=16)out.push(a.subarray(k,k+16));return out}
// How far a level ray gets between walls and boxes.
function free(list,x,z,dx,dz,y,reach){
 let best=reach
 for(const q of list){
   if(q[3]!==1&&q[3]!==7||abs(y-q[1])>q[5]||hypot(q[0]-x,q[2]-z)>reach+hypot(q[4],q[6]))continue
   const X=x-q[0],Z=z-q[2],u=X*q[7]-Z*q[8],v=X*q[8]+Z*q[7],a=dx*q[7]-dz*q[8],b=dx*q[8]+dz*q[7]
   let from=0,to=best
   for(const [p,d,h] of [[u,a,q[4]],[v,b,q[6]]]){
     if(abs(d)<1e-9){if(abs(p)>h)to=-1;continue}
     const s=(-h-p)/d,t=(h-p)/d
     from=max(from,min(s,t));to=min(to,max(s,t))
   }
   if(from<to)best=min(best,from)
 }
 return best
}
// 1. One house over a lane, one beside it, and an arcade along a front.
const house=(ring,h,f={})=>[h,ring,0,null,null,{use:'residential',floors:Math.round(h/3.5),...f}]
const map=()=>({version:2,lat:51.5,lon:-.12,roads:[],wholes:[],water:[],green:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],
 buildings:[house([-10,20,10,20,10,30,-10,30],14),house([-30,-30,-12,-30,-12,0,-30,0],14,{name:'Market'})],
 paths:[['footway',3,[0,8,0,42],{}],['sidewalk',3,[-13.4,-36,-13.4,6],{covered:1}]]})
attach('lane',map())
const s={...street('lane','lane'),target:[0,1.6,12]},city=buildCity(s),list=solids(city.static)
assert(free(list,0,12,0,1,1.6,40)>=40,'a wall closes the lane')
assert(free(list,6,12,0,1,1.6,40)<9,'the wall beside the lane is gone')
assert(free(list,0,12,0,1,6,40)<9,'there is no house over the lane')
assert(free(list,0,25,1,0,1.6,9)<2.2,'a passage without a side')
assert(free(list,0,12,.02,1,3.1,40)>12,'the passage is too low')
// Out of the arcade between its piers, but not through its back wall.
const open=[-4,-9,-13,-17,-21,-25].filter(z=>[-.6,0,.6].some(d=>free(list,-13.4,z+d,1,0,1.6,20)>=20)).length
assert(open>=5,'the arcade is closed: '+open)
assert(free(list,-13.4,-14,-1,0,1.6,20)<2.2,'the arcade has no back wall')
assert(free(list,-13.4,-34,0,1,1.6,34)>=34,'something stands in the arcade')
// Who stands in a passage is out of doors and looks out at its end. This block
// fills the whole view, so nobody else sees the house behind it.
const g=attach('lane',{...map(),buildings:[house([-34,-20,34,-20,34,60,-34,60],40),house([-8,90,8,90,8,100,-8,100],9)],paths:[['footway',3,[0,-60,0,130],{}]]})
const {size}=lookAround(survey(g),{x:0,z:0,altitude:0,pixels:1024},g)
assert(size[1]>20,'nobody in the lane sees the house at its end: '+size[1])
// A street that runs along just inside a front, and through a thin wall across
// it. Neither walls nor piers stand on it, but the house beside it is still there.
attach('front',{...map(),buildings:[house([0,-20,16,-20,16,20,0,20],12),house([-9,40,9,40,9,40.7,-9,40.7],9)],paths:[],roads:[[5,[.9,-70,.9,70],0,0,{kind:'residential'}]]})
const row=solids(buildCity({...street('front','front'),target:[.9,1.6,-30]}).static)
for(const x of [-.6,0,.9,2])assert(free(row,x,-60,0,1,1.6,120)>=120,`something stands in the street, ${x} m from its front`)
assert(free(row,8,-60,0,1,1.6,120)<41,'the house beside the street is gone')
// Shops that stand on a bridge. The covered way between them is open, and the
// water under it knows nothing of it.
const shops=survey(attach('bridge',{...map(),buildings:[[14,[-8,-6,8,-6,8,6,-8,6],6,null,null,{use:'retail',floors:2}],[6,[-9,-12,9,-12,9,12,-9,12],0,null,null,{use:'roof',open:1,layer:1}]],paths:[],
 decks:[['path',3,[0,-30,0,-9],{bridge:1,up:[6,6],top:6}],['path',3,[0,-9,0,9],{bridge:1,covered:1,up:[6,6],top:6}],['path',3,[0,9,0,30],{bridge:1,up:[6,6],top:6}]]}))
const up=solids(buildCity({...street('bridge','bridge'),target:[0,7.6,-20]}).static)
assert(free(up,0,-20,0,1,7.6,40)>=40,'the way between the shops on a bridge is closed')
assert(free(up,4,-20,0,1,7.6,40)<15,'the shops on the bridge are gone')
assert(free(up,0,0,1,0,7.6,9)<2.2,'the way through the shops has no side')
assert(free(up,0,-20,1e-9,1,12,40)<15,'there is no house over the way on the bridge')
assert(free(up,-12,2,1,0,3,24)>=24,'a wall of the shops reaches down to the water')
const tops=up.filter(q=>(q[3]===1||q[3]===7)&&abs(q[0]*q[7]-(q[2]+8)*q[8])<q[4]&&abs(q[0]*q[8]+(q[2]+8)*q[7])<q[6]).map(q=>q[1]+q[5]).filter(y=>abs(y-6)<.05).sort()
assert(tops.length===1||tops.at(-1)-tops.at(-2)>.01,'the deck lies in the plane of the roof that carries it: '+tops)
assert(lowWalls(shops).every((v,i,a)=>i%6||abs(v)>8.5||abs(a[i+1])>11.5),'a wall on the bridge stands in the way below it')
// A way and a wall that cross meet in one cell, also where both only cut its corner.
for(let n=0;n<4000;n++){
 const [x,z,a,l]=[371*n%900-450,517*n%900-450,n*2.399,n*7%180/2],dx=Math.sin(a),dz=Math.cos(a),own=crossed(x,z,dx,dz,l,9)
 assert.equal(new Set(own).size,own.length,'a line comes to a cell twice')
 for(let k=0;k<=l*8;k++)assert(own.includes(cellAt(x+dx*min(l,k/8),z+dz*min(l,k/8),9)),`a line of ${l} m from ${x} ${z} misses a cell`)
}
// 2. The real ones, and nobody but in them is inside a house.
let through=0,raised=0,people=0,indoors=0
for(const key of ['venice','seattle','tokyo','london']){
 attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json')))
 const g=places.get(key),{lots}=survey(g),s=street(key,key)
 const city=buildCity(s),near=new Map()
 for(const lot of lots)for(const w of lot.ways??[]){
   if(w.l<3)continue
   // The view that stands before it.
   const view={x:Math.round(w.x/48)*48,z:Math.round(w.z/48)*48,altitude:0,pixels:1024},k=view.x+','+view.z
   if(!near.has(k)&&near.size>5&&lot.base<=2.2)continue
   if(!near.has(k))near.set(k,solids(buildCity(s,view).static))
   if(lot.base>2.2)raised++
   // Stairs fill the lower part of a passage. A wall would fill all of it.
   const mid=(w.right-w.left)/2,got=Math.max(...[w.foot+1.7,w.high-.45].flatMap(y=>[-.5,0,.5].map(d=>free(near.get(k),w.x+w.dx*.2+w.dz*(mid+d),w.z+w.dz*.2-w.dx*(mid+d),w.dx,w.dz,y,w.l-.4))))
   assert(got>.6*(w.l-.4),`${key}: the passage at ${w.x.toFixed(0)} ${w.z.toFixed(0)} is closed after ${got.toFixed(1)} of ${w.l.toFixed(1)} m`)
   through++
 }
 for(const time of [0,19,77]){
   moving({...s,time},city)
   for(const a of city.population??[]){
     // Those in the shops belong there (spots.mjs).
     if(a.spot?.room)continue
     people++
     const q=houseAt(survey(g),a.x,a.z)
     // A shoulder may touch a wall, nobody stands in a room, and a roof garden has its
     // guests on the roof.
     if(q&&!(a.spot?.floor>q.eave-.1)&&[[.4,0],[-.4,0],[0,.4],[0,-.4]].every(([u,v])=>inside(a.x+u,a.z+v,q.p)))indoors++
   }
 }
}
assert(through>25&&raised>4,`only ${through} passages, ${raised} of them on bridges`)
assert.equal(indoors,0,indoors+' of '+people+' people and cars are inside a house')
console.log(`passages: ${through} mapped ways lead through a house, ${raised} of them on a bridge, ${people} people and cars, none of them behind a wall`)
