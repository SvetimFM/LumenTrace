// How wide a carriageway can be. A map rarely says it: a number of lanes, a
// crossing or the class of a street give a first width. What stands beside
// the street knows better. A row of trees, lamps, hydrants and post boxes
// follows the kerb, and no house stands on the asphalt.
import {cellAt,put,covering} from './cells.js?v=21db25e10399'
const {abs,min,max,hypot,floor,ceil,round}=Math
const beside=['tree','lamp','hydrant','postbox','bench','bin','bollard','column','kiosk','phone','cabinet','bicycles','meter','poster','busstop','subway','vending','board','recycling']
const size=24,keep=(cells,x,z,item)=>put(cells,cellAt(x,z,size),item)
// The value that a tenth of a list stays under: one odd tree is no kerb.
const low=list=>list.sort((a,b)=>a-b)[floor(list.length*.12)]??Infinity

export function fitRoads(g,houses=g.buildings){
 const things=new Map(),walls=new Map()
 for(const kind of beside)for(const q of g.things?.[kind]??[])keep(things,q[0],q[1],q)
 for(const [,p,base] of houses)if(!(base>2.2))for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz)
   if(l<.3)continue
   const e=[x,z,dx,dz],n=ceil(l/size)
   for(let k=0;k<=n;k++)keep(walls,x+dx*k/n,z+dz*k/n,e)
 }
 let fitted=0
 for(const r of g.roads){
   const [w,p,,bridge,f]=r
   if(bridge||f?.how==='width')continue
   const half=w*.56,near=[],hard=[],seen=new Set()
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
     if(l<.3)continue
     const dx=(p[i]-x)/l,dz=(p[i+1]-z)/l,n=max(1,round(l/6)),step=l/n
     // A wall farther away than the kerb can be says nothing. The others are
     // asked once for a piece of the street, each for the places that it faces.
     const gaps=new Array(n).fill(Infinity),m=half+3
     for(let from=0;from<n;from+=8){
       const to=min(n,from+8),ax=x+dx*step*from,az=z+dz*step*from,bx=x+dx*step*to,bz=z+dz*step*to
       for(const key of covering(min(ax,bx)-m,min(az,bz)-m,max(ax,bx)+m,max(az,bz)+m,size)){
         for(const q of things.get(key)??[]){
           const u=(q[0]-x)*dz-(q[1]-z)*dx,v=(q[0]-x)*dx+(q[1]-z)*dz
           if(v<0||v>l||abs(u)<.45*half||abs(u)>half+2.5||seen.has(q))continue
           seen.add(q);near.push(abs(u))
         }
         for(const [ex,ez,wx,wz] of walls.get(key)??[]){
           // Along the street and to its right, both ends of the wall.
           const v=(ex-x)*dx+(ez-z)*dz,u=(ex-x)*dz-(ez-z)*dx,dv=wx*dx+wz*dz,du=wx*dz-wz*dx
           if(abs(dv)<1e-6||u>m&&u+du>m||u<-m&&u+du<-m)continue
           const last=min(to-1,floor(max(v,v+dv)/step-.5))
           for(let k=max(from,ceil(min(v,v+dv)/step-.5));k<=last;k++)gaps[k]=min(gaps[k],abs(u+du*((k+.5)*step-v)/dv))
         }
       }
     }
     hard.push(...gaps)
   }
   // Nobody counts the lanes of a roundabout alike.
   const least=max((/kerbs|walks/.test(f?.how)?.72:.55)*half,f?.ring?0:1.2*(f?.lanes??0),1.3)
   const fit=max(least,min(half,low(near)-.42,low(hard)-.12))
   if(fit<half-.05){r[0]=round(fit/.56*100)/100;fitted++}
 }
 return fitted
}
