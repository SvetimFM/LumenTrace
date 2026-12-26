// The houses of a map as sound meets them: walls with a height in a grid of cells. What
// stands between two places, by how much the way over it or around it is longer, and how
// far the walls of a street are apart. Built from the outlines alone, within milliseconds.
import {crossed,spread} from './cells.js?v=1f299a82ae99'
const {hypot,min,max,abs,sin,cos,PI}=Math
const cell=16,known=new WeakMap()
export function obstacles(map){
 const key=map.buildings
 if(!key)return null
 if(known.has(key))return known.get(key)
 const cells=new Map(),walls=[]
 for(const [h,p,base=0,,,f] of key){
   // What hangs above the street or has no walls lets the sound through.
   if(f?.open||base>2.5||!(h>2)||!(p?.length>5))continue
   const house={h,p},n=p.length
   for(let i=0;i<n;i+=2){
     const x=p[i],z=p[i+1],X=p[(i+2)%n],Z=p[(i+3)%n],l=hypot(X-x,Z-z)
     if(l<.05)continue
     const e={x,z,dx:(X-x)/l,dz:(Z-z)/l,l,h,house}
     walls.push(e)
     // A short wall in every cell of its box, a long one in those that it crosses.
     if(l<cell)spread(cells,min(x,X),min(z,Z),max(x,X),max(z,Z),cell,e)
     else for(const c of crossed(x,z,e.dx,e.dz,l,cell)){const list=cells.get(c);if(list)list.push(e);else cells.set(c,[e])}
   }
 }
 const out={cells,walls};known.set(key,out);return out
}
// Every wall that a line on the map runs through: [how far along, wall].
function through({cells},x,z,X,Z){
 const l=hypot(X-x,Z-z),out=[]
 if(!(l>.01)||!(l<1e5))return out
 const dx=(X-x)/l,dz=(Z-z)/l
 for(const c of crossed(x,z,dx,dz,l,cell))for(const e of cells.get(c)??[]){
   const D=dx*e.dz-dz*e.dx
   if(abs(D)<1e-6)continue
   const u=((e.x-x)*e.dz-(e.z-z)*e.dx)/D,v=((e.x-x)*dz-(e.z-z)*dx)/D
   if(u>.02&&u<l-.02&&v>=0&&v<=e.l&&!out.some(o=>o[1]===e))out.push([u,e])
 }
 return out
}
// By how much the way of a sound from a to b is longer than the straight one, because of
// the houses between them: over the roofs or around the corner that costs least. 0: free.
export function detour(field,a,b){
 if(!field)return 0
 const l=hypot(b[0]-a[0],b[2]-a[2]),met=through(field,a[0],a[2],b[0],b[2])
 let any=false
 for(const [u,e] of met)if(a[1]+(b[1]-a[1])*u/l<e.h){any=true;break}
 if(!any)return 0
 const straight=hypot(l,b[1]-a[1])
 // Over the roofs: a thread that is pulled tight across all of them.
 const line=[[0,a[1]]]
 for(const p of [...met.map(([u,e])=>[u,e.h]).sort((p,q)=>p[0]-q[0]),[l,b[1]]]){
   while(line.length>1){
     const [u,v]=line.at(-2),[s,t]=line.at(-1)
     if((t-v)*(p[0]-u)<=(p[1]-v)*(s-u))line.pop();else break
   }
   line.push(p)
 }
 let over=0;for(let i=1;i<line.length;i++)over+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
 // Around the first or the last house, if nothing else is in the way.
 let round=Infinity
 for(const {house} of new Set([met.reduce((m,o)=>o[0]<m[0]?o:m)[1],met.reduce((m,o)=>o[0]>m[0]?o:m)[1]])){
   let left=0,right=0,L=0,R=0
   for(let i=0;i<house.p.length;i+=2){
     // How far each corner lies beside the straight way.
     const x=house.p[i],z=house.p[i+1],side=((x-a[0])*(b[2]-a[2])-(z-a[2])*(b[0]-a[0]))/l,way=hypot(x-a[0],z-a[2])+hypot(b[0]-x,b[2]-z)
     if(side>left){left=side;L=way}
     if(side<right){right=side;R=way}
   }
   for(const w of [L,R])if(w)round=min(round,hypot(w,b[1]-a[1]))
 }
 // More than two houses: the street behind the first corner does not lead there.
 const houses=new Set(met.map(o=>o[1].house)).size
 return max(.01,min(over,round+(houses>1?6*(houses-1):0))-straight)
}
// What stands around a place, in so many directions: [how far, wall or null].
export function around(field,x,y,z,reach=60,n=16){
 return Array.from({length:n},(_,i)=>{
   const a=2*PI*(i+.5)/n
   if(!field)return [reach,null]
   let best=[reach,null]
   for(const [u,e] of through(field,x,z,x+reach*sin(a),z+reach*cos(a)))if(u<best[0]&&e.h>y)best=[u,e]
   return best
 })
}
// A street as a room without a ceiling: how wide and high it is, how much of it is open,
// how long it rings (Sabine) and which area would swallow as much.
export function canyon(rays,reach=60){
 const n=rays.length,hit=rays.filter(r=>r[1]),shut=hit.length/n
 if(!hit.length)return {wide:2*reach,high:0,shut:0,rings:0,area:Infinity}
 const near=hit.length/hit.reduce((s,[d])=>s+1/max(1.5,d),0),wide=2*near,high=min(35,hit.reduce((s,[,e])=>s+e.h,0)/hit.length)
 // Walls of houses swallow a tenth and more, with their windows, ledges and recesses.
 const area=wide*wide*1.03+4*wide*high*(.1*shut+1-shut)
 return {wide,high,shut,area,rings:.161*wide*wide*high/area}
}
// The mirror image of a source in a wall, if the wall is there where the sound meets it.
export function image(e,from,to){
 const nx=e.dz,nz=-e.dx,a=(from[0]-e.x)*nx+(from[2]-e.z)*nz,b=(to[0]-e.x)*nx+(to[2]-e.z)*nz
 if(a*b<=0)return null
 const x=from[0]-2*a*nx,z=from[2]-2*a*nz,u=abs(b)/(abs(a)+abs(b)),X=to[0]+(x-to[0])*u,Z=to[2]+(z-to[2])*u
 const v=(X-e.x)*e.dx+(Z-e.z)*e.dz
 return v<0||v>e.l||to[1]+(from[1]-to[1])*u>e.h?null:[x,from[1],z]
}
