import assert from 'node:assert/strict'
import {facade,outward} from '../dist/envelope.js'
import {roofKit} from '../dist/architecture.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {frameField,generateField} from '../dist/field.js'
import {barriers,move} from '../dist/walk.js'
import {shopPlan,fitShop} from '../dist/storefront.js'

function box(A,x,y,z,type,w,h,l,a,k,m,code=0){
 A.push([x,y,z,type,w,h,l,Math.cos(a),Math.sin(a),k,m,code,0,0,0,1])
}
const valid=p=>p.every(Number.isFinite)&&p.slice(4,7).every(x=>x>0)
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b)

// World positions and the shader's projection must agree in both windings
// on an oblique wall, including when the camera crosses the patch boundary.
for(const dir of [-1,1])for(const k of [.23,.74]){
 const a=.673,l=21.1,c=Math.cos(a),s=Math.sin(a)
 const parts=(ox,oz,limit=127)=>{
   const A=[]
   facade(A,box,{mx:83.84-ox,mz:-65.921-oz,a,l,h:25,base:0,dir,k,key:3,region:0,ppm:40,d:11,limit,ox,oz})
   assert(A.every(valid)&&A.length<=limit)
   for(const p of A){p[0]+=ox;p[2]+=oz}
   return A
 }
 const base=parts(0,0),shift=parts(192,-192)
 assert.equal(base.length,shift.length)
 base.flat().forEach((x,i)=>near(x,shift.flat()[i]))
 const modern=k>.59
 const bays=base.filter(p=>modern?p[4]===.038:p[5]===.063)
 assert(bays.length>=6)
 for(const p of bays){
   const u=dir*(p[0]*c-p[2]*s)
   const window=u/(modern?1.38+.38*k:1.92+.78*k)+k*7-(modern?0:.5)
   near(window,Math.round(window))
 }
 for(const limit of [0,1,2,13,53])parts(192,-192,limit)
}

// Check that a door points at an actual street segment. It must reject
// perpendicular crossings, a short road that ends early and a back lane.
for(const angle of [.359,-1.824]){
 const c=Math.cos(angle),s=Math.sin(angle)
 const point=(x,z)=>[33+c*x+s*z,-41-s*x+c*z]
 const road=(x,z,u,v)=>[7,[...point(x,z),...point(u,v)]]
 const p=[...point(-10,0),...point(10,0),...point(10,16),...point(-10,16)]
 const roads=[road(-31,-9,-2,-9),road(0,-20,0,-2)]
 assert.equal(outward(p),-1)
 assert.equal(shopPlan({roads},p,812),null)
 roads.push(road(-55,-8,58,-10))
 for(const key of [212,1141,812]){
   const plan=shopPlan({roads},p,key)
   near(plan.separation,8+110/113)
   near(plan.x,33);near(plan.z,-41)
   const A=[]
   const store=fitShop(A,box,plan,12,.47,1,0)
   assert(A.every(valid)&&store.pieces<400)
   for(const [x,y,z,type,w,h] of A){
     if((type===1||type===7)&&y-h<2.16&&y+h>.35)
       assert(Math.abs((x-33)*c-(z+41)*s)-w>.65||(x-33)*s+(z+41)*c>5,'clear door')
   }
 }
}

// A close roof and a horizon replacement obey their individual allowances.
const p=[-12,-9,12,-9,12,9,-12,9]
for(const budget of [1,2,4,8,11,18])for(const h of [20,120]){
 const signatures=new Set()
 for(let i=0;i<23;i++){
   const A=[]
   roofKit(A,box,{h,p,X:0,Z:0},i/23,1,0,budget,true,19)
   assert(A.every(valid)&&A.length<=budget)
   signatures.add(JSON.stringify(A.map(row=>row.slice(0,7))))
 }
 if(budget>=8&&h===120)assert(signatures.size>=6)
}
// Regression for planters obstructing otherwise clear doors. Exercise real
// collisions from 2 m outside each doorway through to 4 m inside, then exit.
const seeds=process.env.FULL?[1,2,3,7,11,55,100,777,8282,8708,10112,27128,38847,91881]:[7,55,38847,91881]
let checked=0
for(const id of ['quay','estuary'])for(const seed of seeds){
 const g=attach(id,generateField(id,seed))
 const s=frameField(street(id,id),id)
 s.seed=g.seed
 const city=buildCity(s),walls=barriers(city.static)
 for(const {door:[x,y,z],yaw} of city.shops){
   const dx=Math.sin(yaw),dz=Math.cos(yaw),p=[x-2*dx,y,z-2*dz]
   for(const sign of [1,-1]){
     move(walls,p,6*dx*sign,6*dz*sign,city)
     near(p[0],x+(1+3*sign)*dx);near(p[2],z+(1+3*sign)*dz)
   }
   checked++
 }
}
assert(checked>=20)
console.log('Mullion and sill alignment, patch continuity, rooftop budgets, and',checked,'clear shop approaches passed')
