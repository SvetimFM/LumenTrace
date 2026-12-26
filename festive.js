// Lights over the shopping streets at the end of the year: strings of bulbs from
// wall to wall, from late November to the 6th of January, in Japan until Christmas.
// Regent Street has had them since 1954, other towns from about then. That this
// street has some is assumed. They glow when it gets dark, like every lamp.
import {wallAhead} from './fabric.js?v=0e2865b371bb'
import {standsAt} from './pavement.js?v=0e2865b371bb'
import {cultureAt} from './cultures.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
const {abs,min,max,round,hypot,sin,cos}=Math
const keep=/London|British|Paris|France|Central Europe|Bohemia|Alps|Nordic|Italy|Venice|Spain|Greek|Greece|Eastern Europe|Holland|New York|Seattle|San Francisco|United States|North America|Australia/
export const since=1954
// Whether they hang in this town on this day.
export function litUp(date,culture){
 if(+date.slice(0,4)<since)return false
 const day=date.slice(5)
 return keep.test(culture.name)?day>='11-22'||day<='01-06':/Tokyo|Japan/.test(culture.name)&&day>='11-15'&&day<='12-25'
}
const step=19,reach=150,BULB=85
export function hangLights(A,box,s,g,map,view,paths,floor,room,stats){
 if(!litUp(s.date,cultureAt(g.lat,g.lon))||view.altitude)return
 const places=[]
 for(const {tx,w,bridge,facts} of paths){
   if(bridge||!facts?.name||w<4||w>30)continue
   for(const {x,z,l,a} of tx)for(let v=step/2;v<l;v+=step){
     const X=x+sin(a)*v,Z=z+cos(a)*v,d=hypot(X-view.x,Z-view.z)
     if(d>reach||places.some(p=>hypot(p.X-X,p.Z-Z)<step*.7))continue
     // Both ends hang on a house, or there is no string.
     const nx=cos(a),nz=-sin(a),right=wallAhead(map,X,Z,nx,nz,20),left=wallAhead(map,X,Z,-nx,-nz,20)
     if(right<20&&left<20&&right+left>5)places.push({X,Z,nx,nz,a,right,left,d})
   }
 }
 const end=A.length+min(room,900)
 let n=0
 for(const {X,Z,nx,nz,a,right,left,d} of places.sort((p,q)=>p.d-q.d)){
   const wide=right+left,gap=d<50?.6:1.2,bulbs=max(4,round(wide/gap)),wires=d<50?8:0
   if(A.length+bulbs+wires>end)break
   const r=rng(lotSeed(s.seed,round(X),round(Z),1954)),base=standsAt(g.ground,floor,X,Z)+6.4+.6*r(),sag=.035*wide
   const at=t=>{const u=-left+wide*t;return [X+nx*u,base-4*sag*t*(1-t),Z+nz*u]}
   for(let i=0;i<wires;i++){
     const p=at(i/wires),q=at((i+1)/wires)
     box(A,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,7,.009,.009,wide/wires/2,a+Math.PI/2,.05,0)
   }
   for(let i=0;i<bulbs;i++){
     const [x,y,z]=at((i+.5)/bulbs)
     box(A,x,y-.05,z,7,.032,.04,.032,a,.75+.25*r(),BULB)
   }
   n++
 }
 if(n)stats.festive=n
}
