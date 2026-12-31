// Where the animals of a town are at home, read from its map: open ground where birds
// can feed and get away, lawns, water, and the air over the roofs. The camera has no say
// in it. The places lie in a grid that is fixed to the land, so a walk that lays the map
// anew finds the same flocks where it left them. All coordinates here are those of the
// land (ox and oz of the map are added).
import {clearOf,dryAt,onRoad} from './traffic.js?v=a24778a34563'
import {indoorsAt} from './fabric.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {widthAt} from './junctions.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
const {abs,ceil,cos,floor,hypot,max,min,PI,round,sin}=Math,TAU=2*PI
const REACH=230,CELL=38,SKY=150,STEP=6

function* cellsOf(p,step,ox,oz,reach){
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(let i=0;i<p.length;i+=2){x0=min(x0,p[i]);x1=max(x1,p[i]);z0=min(z0,p[i+1]);z1=max(z1,p[i+1])}
 for(let i=floor((max(-reach,x0)+ox)/step);i<=floor((min(reach,x1)+ox)/step);i++)
   for(let j=floor((max(-reach,z0)+oz)/step);j<=floor((min(reach,z1)+oz)/step);j++)yield [i,j]
}
// How high whatever flies has to be to clear the roofs and the trees: one number for
// each square of six metres.
function skyline(g,lots,trees,ox,oz){
 const i0=floor((ox-REACH-60)/STEP),j0=floor((oz-REACH-60)/STEP),n=ceil(2*(REACH+60)/STEP)+1,top=new Float32Array(n*n)
 const put=(i,j,y)=>{i-=i0;j-=j0;if(i>=0&&j>=0&&i<n&&j<n)top[i*n+j]=max(top[i*n+j],y)}
 for(const {p,h} of lots)for(const [i,j] of cellsOf(p,STEP,ox,oz,REACH+60)){
   const x=i*STEP-ox,z=j*STEP-oz
   if([[.5,.5],[.05,.05],[.95,.05],[.05,.95],[.95,.95]].some(([u,v])=>inside(x+u*STEP,z+v*STEP,p)))put(i,j,h)
 }
 // A slender tower may miss all five points of its square. Its corners do not.
 for(const {p,h} of lots)for(let k=0;k<p.length;k+=2)put(floor((p[k]+ox)/STEP),floor((p[k+1]+oz)/STEP),h)
 for(const [x,z,h] of trees??[])put(floor((x+ox)/STEP),floor((z+oz)/STEP),h)
 if(g.ground?.y)for(let i=0;i<n;i++)for(let j=0;j<n;j++)top[i*n+j]+=heightAt(g.ground,(i+i0+.5)*STEP-ox,(j+j0+.5)*STEP-oz)
 return {i0,j0,n,top}
}
export function clearance(sky){
 const {i0,j0,n,top}=sky
 return (x,z)=>{
   const i=floor(x/STEP)-i0,j=floor(z/STEP)-j0
   return i>=0&&j>=0&&i<n&&j<n?top[i*n+j]:0
 }
}

// Where a bird of a flock may sit and watch: on the edge of a roof that looks at the
// place, on lanterns, bollards and statues. [x,y,z,heading], a few for each place.
const POST=/^(lamp\.lantern|bollard|statue|memorial|post|column|clock\.)/
function perchesOf(home,lots,things,level,ox,oz){
 const r=rng(lotSeed(home.seed,0,0,1935)),x=home.x-ox,z=home.z-oz,edges=[],posts=[]
 for(const lot of lots){
   if(hypot(lot.X-x,lot.Z-z)>lot.reach+38||lot.f.open||!(lot.eave>2.6)||lot.eave>32)continue
   for(const e of lot.edges)for(const [a,b,low] of e.runs??[]){
     if(b-a<1.6||low>.5*lot.eave)continue
     const u=a+(b-a)*(.12+.76*r()),X=e.x+u*e.dx,Z=e.z+u*e.dz,d=hypot(X-x,Z-z),facing=((x-X)*e.nx+(z-Z)*e.nz)/(d||1)
     if(d<38&&facing>.35)edges.push([d*(.7+.6*r()),[X-.07*e.nx+ox,lot.eave+.04,Z-.07*e.nz+oz,Math.atan2(e.nx,e.nz)]])
   }
 }
 for(const q of things??[]){
   const d=hypot(q.x-x,q.z-z)
   if(d<26&&POST.test(q.kind)&&q.row?.high&&(q.copies??1)<2)posts.push([d*(.7+.6*r()),[q.x+ox,level(q.x,q.z)+(q.high??q.row.high),q.z+oz,TAU*r()]])
 }
 const near=(list,n)=>list.sort((a,b)=>a[0]-b[0]).slice(0,n).map(q=>q[1])
 return [...near(posts,4),...near(edges,9)]
}
export function roostsOf(city,g,s,{lots=[],trees,things,level=()=>0,pools=[],walls=[]}){
 const ox=g.ox||0,oz=g.oz||0,best=new Map(),homes=[]
 const open=(x,z,r)=>clearOf(city,x,z,r)&&dryAt(city,x,z)&&!onRoad(city,x,z)&&!indoorsAt(city.survey,x,z)
 // As wide as there is room, up to some six metres around.
 function room(x,z){
   if(!open(x,z,.35))return 0
   let r=0
   for(const next of [1.6,2.6,3.8,5.2,6.8]){
     for(let k=0;k<12;k++)if(!open(x+next*sin(k*PI/6),z+next*cos(k*PI/6),.3))return r
     r=next
   }
   return r
 }
 function settle(kind,i,j,x,z,least=2.6){
   const r=room(x,z),key=kind+i+','+j,old=best.get(key)
   if(r>=least&&(!old||r>old.r+.01))best.set(key,{kind,i,j,x:x+ox,z:z+oz,r})
 }
 for(const [list,kinds,kind] of [[g.areas,/^(pedestrian|square|footway|pier)$/,'square'],[g.green,/^(park|grass|garden|meadow|recreation_ground|village_green)$/,'lawn']])
   for(const [name,p] of list??[])if(kinds.test(name))for(const [i,j] of cellsOf(p,CELL,ox,oz,REACH)){
     const r=rng(lotSeed(s.seed,i,j,kind==='lawn'?1931:1930))
     for(let k=0;k<7;k++){
       const x=(i+r())*CELL-ox,z=(j+r())*CELL-oz
       if(inside(x,z,p))settle(kind,i,j,x,z)
     }
   }
 // Where a town has no squares, wide pavements do.
 for(const path of city.routes??[])if(!path.circuit)for(const side of [1,-1])for(let at=9;at<path.d-9;at+=11){
   const far=widthAt(path,at)*.56+3.4,[x,z]=city.sample(path,at,side*far)
   if(abs(x)>REACH||abs(z)>REACH)continue
   settle('square',floor((x+ox)/CELL),floor((z+oz)/CELL),x,z)
 }
 waterside(best,pools,s.seed,ox,oz,city)
 // Beside a house wall, away from the traffic: where a cat sits.
 for(const lot of lots)if(lot.edges&&!lot.f.open)for(const e of lot.edges)for(const [a,b] of e.runs??[]){
   if(b-a<3)continue
   // An alley leaves less room than a yard.
   for(const off of [3.2,2.1]){
     const u=(a+b)/2,x=e.x+u*e.dx+off*e.nx,z=e.z+u*e.dz+off*e.nz,i=floor((x+ox)/CELL),j=floor((z+oz)/CELL)
     if(abs(x)<REACH*.6&&abs(z)<REACH*.6&&!best.has('corner'+i+','+j)&&rng(lotSeed(s.seed,round(x+ox),round(z+oz),1938))()<.3)settle('corner',i,j,x,z,1.6)
   }
 }
 for(const q of best.values()){
   const seed=lotSeed(s.seed,q.i,q.j,{lawn:1933,square:1932,water:1937,corner:1939}[q.kind]),r=rng(seed)
   // Neighbours do not share a crumb.
   if([...homes].some(o=>hypot(o.x-q.x,o.z-q.z)<o.r+q.r+4))continue
   homes.push({kind:q.kind,x:q.x,z:q.z,r:q.r,y:q.y,seed,lot:r()})
   if(q.kind==='water'||q.kind==='corner')continue
   homes.at(-1).perches=perchesOf(homes.at(-1),lots,things,level,ox,oz)
 }
 // A wall that is not too high is the best seat of a cat: it sees everybody and nobody gets it.
 for(const w of walls){
   if(w.l<1.6||w.top<.5||w.top>2.2)continue
   const u=w.l/2,x=w.x+w.dx*u,z=w.z+w.dz*u,i=round(2*(x+ox)),j=round(2*(z+oz))
   if(abs(x)>REACH*.6||abs(z)>REACH*.6||homes.some(o=>o.kind==='wall'&&hypot(o.x-x-ox,o.z-z-oz)<18))continue
   const seed=lotSeed(s.seed,i,j,1940),r=rng(seed)
   homes.push({kind:'wall',x:x+ox,z:z+oz,r:w.l/2,y:level(x,z)+w.top,line:[w.dx,w.dz],seed,lot:r()})
 }
 // Over the roofs there is always room.
 for(let i=floor((ox-REACH)/SKY);i<=floor((ox+REACH)/SKY);i++)for(let j=floor((oz-REACH)/SKY);j<=floor((oz+REACH)/SKY);j++){
   const seed=lotSeed(s.seed,i,j,1934),r=rng(seed),x=(i+.2+.6*r())*SKY,z=(j+.2+.6*r())*SKY
   let wet=1e9
   for(const w of city.water??[])wet=min(wet,hypot(max(w.x-x+ox,0,x-ox-w.X),max(w.z-z+oz,0,z-oz-w.Z)))
   homes.push({kind:'sky',x,z,r:55,seed,lot:r(),wet})
   // What needs the whole sky, a cloud of starlings or geese on their way, has one for
   // every nine of these.
   if(i%3===0&&j%3===0)homes.push({kind:'wide',x,z,r:70,seed:lotSeed(s.seed,i,j,1941),lot:r(),wet})
 }
 return {homes,sky:skyline(g,lots,trees,ox,oz)}
}

function waterside(best,pools,seed,ox,oz,city){
 // Water near the bank, where people throw bread and where a duck can go ashore.
 for(const [,p,y] of pools)for(const [i,j] of cellsOf(p,CELL,ox,oz,REACH)){
   const r=rng(lotSeed(seed,i,j,1936)),key='water'+i+','+j
   for(let k=0;k<6;k++){
     const x=(i+r())*CELL-ox,z=(j+r())*CELL-oz
     if(!inside(x,z,p))continue
     let free=0
     for(const next of [1.6,2.8,4.4,6.4,9]){
       let all=true
       for(let a=0;a<12&&all;a++){const X=x+next*sin(a*PI/6),Z=z+next*cos(a*PI/6);all=inside(X,Z,p)&&(!city||clearOf(city,X,Z,.3))}
       if(!all)break
       free=next
     }
     const old=best.get(key)
     if(free>=2.8&&free<9&&(!old||free>old.r))best.set(key,{kind:'water',i,j,x:x+ox,z:z+oz,r:free,y})
   }
 }
}

// A lake without streets has the same shoreline test. A flock belongs
// to a cell of the world grid, even when a new tile moves the local origin.
export function lakeRoosts(g,s,pools){
 const best=new Map(),homes=[],ox=g.ox||0,oz=g.oz||0
 waterside(best,pools,s.seed,ox,oz)
 for(const {x,y,z,r,i,j} of best.values()){
   if(homes.some(o=>hypot(o.x-x,o.z-z)<o.r+r+4))continue
   const seed=lotSeed(s.seed,i,j,1937)
   homes.push({kind:'water',x,y,z,r,seed,lot:rng(seed)()})
 }
 return {ox,oz,homes,waterOnly:true,sky:skyline(g,[],g.trees,ox,oz)}
}
