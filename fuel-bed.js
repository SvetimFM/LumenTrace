// Endpoints and radius in the hearth frame, in metres. The lower pair
// rests on the hearth floor and rim, the upper pair on the splits below.
export const billets=[
 [[-.186,.13355,-.312],[-.076,.07911,.33],.087],
 [[.113,.08313,-.316],[.187,.08334,.281],.09],
 [[-.305,.20956,.176],[.303,.18971,-.167],.072],
 [[-.243,.23202,-.23],[.164,.34988,.238],.065]
]

const {exp,cos,sin,hypot,min,max,sqrt}=Math
// Two Gauss points on each centreline, weighted by projected area.
// A uniform shower has no preferred side, even in an asymmetric stack.
const wood=[]
let area=0
for(const [[x,y,z],[X,Y,Z],radius] of billets){
 const weight=radius*hypot(X-x,Y-y,Z-z)
 for(const t of [.5-.5/sqrt(3),.5+.5/sqrt(3)]){
   wood.push({x:x+t*(X-x),z:z+t*(Z-z),weight})
   area+=weight
 }
}
for(const a of wood)a.weight/=area
const point=[{x:0,z:0,weight:1}]
export function fuelBed(split,k,yaw){
 const c=k*cos(yaw),s=k*sin(yaw)
 let x=0,z=0
 const cells=(split?wood:point).map(a=>{
   const dx=c*a.x+s*a.z,dz=c*a.z-s*a.x
   x+=dx*a.weight;z+=dz*a.weight
   return {dx,dz,w:a.weight,spray:0,power:1,stone:0,mist:0}
 })
 for(const a of cells){a.x=a.dx-x;a.z=a.dz-z}
 return cells
}

// In units of the fuel response time, each piece obeys
//    P' = T - P + exchange * (mean(P) - P).
// Heat shared by the bed cancels from the sum. Only two decays
// remain, one for the mean and one for departures from the mean.
// Keep the first moment too, so an old spark knows where it began.
const b=1.32
// P is the area-weighted fire output. H is heat in the bed, with
// 5 H' = P - H. Then C = (P + 4 H) / 5 satisfies 5 C' = T - C.
// Neighbour exchange cancels. The smouldering threshold is a model
// parameter in these normalised units, not a temperature in kelvins.
export const sustain=.15
export const storedHeat=(cells,power)=>(power+4*cells.reduce((s,a)=>s+a.w*a.stone,0))/5
export function coolTime(reserve,target){
 if(target>=sustain)return Infinity
 if(reserve<=sustain)return 0
 return 5*Math.log1p((reserve-sustain)/(sustain-target))
}
export function fuelTarget(cells,rain,load){
 let target=0
 for(const a of cells){
   a.target=1-min(1,load(max(0,a.spray)+rain))
   target+=a.target*a.w
 }
 return cells.every(a=>a.target===cells[0].target)?cells[0].target:target
}
export function advanceFuel(cells,dt,power,rain,load,memory){
 return heatFuel(cells,dt,power,fuelTarget(cells,rain,load),memory)
}
// An exhausted source can still evaporate water. Keep a.target as
// the fraction untouched by spray even after the heat supply stops.
export function heatFuel(cells,dt,power,target,memory){
 const mean=power-target,e=exp(-dt),d=exp(-b*dt)
 // H' = (P-H)/5 stores heat in the bed. Vapour follows the
 // available heat and the intercepted fraction of water, then
 // disperses. These are response times, not boiling temperatures.
 const h=exp(-.2*dt),m=exp(-2.5*dt)
 const U=2.5*(e-m)/1.5,V=2.5*(d-m)/(2.5-b),W=2.5*(h-m)/2.3
 let oldX=0,oldZ=0,wantX=0,wantZ=0
 for(const a of cells){
   const vary=target?(a.target-target)/b:0,steady=target+vary,mode=a.power-power-vary
   if(memory){
     oldX+=a.x*a.w*(a.power-power);oldZ+=a.z*a.w*(a.power-power)
     wantX+=a.x*a.w*vary;wantZ+=a.z*a.w*vary
   }
   const u=-.25*mean,v=.2/(.2-b)*mode,w=a.stone-steady-u-v
   const vapour=steady*(1-m)+(.55*mean+.45*u)*U+(.55*mode+.45*v)*V+.45*w*W
   a.mist=max(0,m*a.mist+(1-a.target)*vapour)
   a.stone=max(0,steady+u*e+v*d+w*h)
   a.power=min(1,max(0,steady+mean*e+mode*d))
 }
 if(memory)Object.assign(memory,{oldX,oldZ,wantX,wantZ,target})
 return target
}

export function vapourOf(p){
 let dx=0,dz=0,x=0,z=0,steam=0
 for(const a of p.cells){
   dx+=a.x*a.w*(a.power-p.power);dz+=a.z*a.w*(a.power-p.power)
   x+=a.x*a.w*a.mist;z+=a.z*a.w*a.mist;steam+=a.w*a.mist
 }
 p.dx=dx/max(.0001,p.power);p.dz=dz/max(.0001,p.power)
 p.mistX=x/max(.0001,steam);p.mistZ=z/max(.0001,steam)
 p.vapour=steam
}

// Where the power-weighted centre lay within an earlier interval.
export function burningAt(a,t,power){
 const d=exp(-b*t),p=max(.0001,power)
 return [(a.wantX+(a.oldX-a.wantX)*d)/p,(a.wantZ+(a.oldZ-a.wantZ)*d)/p]
}
