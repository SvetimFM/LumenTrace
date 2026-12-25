import {cityLimit} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {generateField,frameField} from '../dist/field.js'
import {quayside} from '../dist/harbour.js'
import {inside} from '../dist/mapdata.js'
import {buildCity,attach,street} from '../dist/streets.js'

function box(items,x,y,z,t,w,h,l,a,k,m){
 items.push([x,y,z,t,w,h,l,Math.cos(a),Math.sin(a),k,m,0,0,0,0,1])
}
function bounds(p){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
 for(let i=0;i<p.length;i+=2){
   x=Math.min(x,p[i]);z=Math.min(z,p[i+1]);X=Math.max(X,p[i]);Z=Math.max(Z,p[i+1])
 }
 return {x,z,X,Z}
}
function overlaps(a,b,margin=0){
 return a.x<b.X+margin&&a.X>b.x-margin&&a.z<b.Z+margin&&a.Z>b.z-margin
}
function fitting(g,view,limit){
 const items=[]
 const n=quayside(items,box,g,view,limit)
 assert.equal(n,items.length)
 assert(n<=Math.min(limit,1200))
 for(const p of items){
   assert(p.length===16&&p.every(Number.isFinite))
   if(p[3]!==2){
     assert(p[4]>0&&p[5]>0&&p[6]>0)
     assert(Math.abs(Math.hypot(p[14],p[15])-1)<1e-6)
   }
 }
 return items
}
function banks(g){
 return g.wharves.map(({x,z,yaw,key,length})=>[x+g.ox,z+g.oz,yaw,key,length])
   .filter(([x,z])=>Math.max(Math.abs(x),Math.abs(z))<222)
}
for(const field of ['estuary','quay']){
 let spans=0
 for(const seed of [undefined,1,41534,1234567]){
   const home=generateField(field,seed)
   assert.deepEqual(banks(home),banks(generateField(field,seed,192,-192)))
   for(const [ox,oz] of [[0,0],[-384,192],[1920,-1536]]){
     const g=generateField(field,seed,ox,oz),water=g.water.map(([,p])=>bounds(p))
     const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
     assert(water.length&&g.wharves.length)
     for(const {x,z,yaw} of g.wharves){
       // Longitudinal extents of a canal are clipped at the tile edge.
       if(Math.max(Math.abs(x),Math.abs(z))>450)continue
       assert(wet(x+Math.cos(yaw),z-Math.sin(yaw)))
       assert(!wet(x-Math.cos(yaw),z+Math.sin(yaw)))
     }
     const lanes=g.roads.map(([width,p,,bridge])=>{
       const [x,z,X,Z]=p
       assert((x===X)!==(z===Z))
       const route=bounds(p)
       assert.equal(water.some(w=>overlaps(route,w)),!!bridge,'Only bridges cross water')
       if(bridge){
         spans++
         assert(!wet(x,z)&&wet((x+X)/2,(z+Z)/2)&&!wet(X,Z))
         if(Math.max(...p.map(Math.abs))<400)for(const [u,v] of [[x,z],[X,Z]]){
           assert(g.roads.some(([w,q,,b])=>!b&&w===width&&
             (q[0]===u&&q[1]===v||q[2]===u&&q[3]===v)),'Approach must meet bridge')
         }
       }
       return {route,margin:width*.56+1}
     })
     for(const [,p,base] of g.buildings)if(!base){
       const lot=bounds(p)
       assert(!water.some(w=>overlaps(lot,w)))
       assert(!lanes.some(({route,margin})=>overlaps(lot,route,margin)),'Keep a footway beside each lot')
     }
     for(const limit of [47,183,431,1200,2000]){
       fitting(g,{x:96,z:96,altitude:0,pixels:2048},limit)
       fitting(g,{x:-144,z:-96,altitude:97,pixels:512},limit)
     }
   }
 }
 const g=attach(field,generateField(field)),s=frameField(street(field,field),field)
 s.seed=g.seed
 const city=buildCity(s)
 assert(city.stats.wharf>0&&city.stats.wharf<=1200)
 assert(city.static.every(Number.isFinite)&&(city.static.length-city.static[1])/16<=cityLimit)
 console.log(field,spans,'spans checked across 12 districts,',city.stats.wharf,'waterfront primitives at opening')
}
