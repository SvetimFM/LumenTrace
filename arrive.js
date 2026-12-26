// Where somebody first stands in a town that they have chosen by its name. The point of a
// gazetteer is the middle of a word on a map, a car park as often as a market. So look at
// the streets around it, both ways along each, and take the one with the most to see:
// fronts on both sides, shops, a long view, a hill or water at its end.
import {put,around,cellAt,boundsOf,spread} from './cells.js?v=0e2865b371bb'
import {inside} from './mapdata.js?v=0e2865b371bb'
import {landAt} from './earth-ground.js?v=0e2865b371bb'
const {abs,min,max,hypot,atan2,sin,cos,exp,PI}=Math
const size=24,most=170,sight=240
const quiet={pedestrian:.3,living_street:.22,residential:.12,tertiary:.15,secondary:.08,minor:.12,primary:0,service:-.35,track:-.3,trunk:-.5,motorway:-2}
export function viewpoint(g,{reach=most}={}){
 const land=(x,z)=>landAt(g,x,z),houses=new Map(),shops=new Map(),trees=new Map()
 for(const b of g.buildings){
   if((b[2]||0)>2.5)continue
   const [x0,z0,x1,z1]=boundsOf(b[1])
   if(x1<-reach-sight||x0>reach+sight||z1<-reach-sight||z0>reach+sight)continue
   spread(houses,x0,z0,x1,z1,size,b[1])
 }
 for(const q of g.shops??[])put(shops,cellAt(q[1],q[2],size),q)
 for(const q of g.trees??[])put(trees,cellAt(q[0],q[1],size),q)
 const built=(x,z)=>(houses.get(cellAt(x,z,size))??[]).some(p=>inside(x,z,p)),water=g.water.map(([,p])=>({p,b:boundsOf(p)}))
 const wet=(x,z)=>water.some(({p,b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))
 let best=null
 const ways=[...g.roads.map(([w,p,,bridge,f])=>({w,p,bridge,kind:f?.kind})),...(g.paths??[]).filter(q=>q[0]==='pedestrian').map(([,w,p,f])=>({w:w||4,p,bridge:f?.bridge||f?.covered,kind:'pedestrian'}))]
 for(const {w,p,bridge,kind} of ways){
   if(bridge||w<2.5)continue
   for(let i=2;i<p.length;i+=2){
     const l=hypot(p[i]-p[i-2],p[i+1]-p[i-1]),dx=(p[i]-p[i-2])/l,dz=(p[i+1]-p[i-1])/l
     if(l<6)continue
     for(let d=min(l/2,5);d<l;d+=14){
       const x=p[i-2]+dx*d,z=p[i-1]+dz*d,r=hypot(x,z)
       if(r>reach||built(x,z))continue
       for(const way of [1,-1]){
         const u=dx*way,v=dz*way,base=land(x,z)
         let free=6,fronts=0,sides=0,sea=0
         while(free<sight&&!built(x+u*free,z+v*free))free+=6
         for(let a=8;a<=72;a+=8)for(const side of [-1,1]){
           sides++
           for(let o=w/2+1.5;o<w/2+13;o+=3)if(built(x+u*a+v*side*o,z+v*a-u*side*o)){fronts++;break}
         }
         for(let a=30;a<free;a+=15)if(wet(x+u*a,z+v*a)){sea=1;break}
         let trade=0,green=0
         for(const [list,add] of [[shops,q=>{trade+=near(q[1]-x,q[2]-z,u,v)}],[trees,q=>{green+=near(q[0]-x,q[1]-z,u,v)}]])for(const q of around(list,x+u*24,z+v*24,size,1))add(q)
         const end=min(free,120),drop=base-land(x+u*end,z+v*end)
         // To look down a hill is better than up, and up is better than nothing.
         const score=.9*min(1,free/150)+1.1*fronts/sides+.5*min(1,trade/5)+.15*min(1,green/5)+(quiet[kind]??0)+.5*min(1,max(drop,-.6*drop)/9)+.45*sea-.9*(r/reach)**2-(w>16?.3:0)
         if(!best||score>best.score+1e-9)best={score,x,z,u,v,w,drop,end,free}
       }
     }
   }
 }
 if(!best)return null
 const {x,z,u,v,w,drop,end}=best,side=beside(x,z,u,v,w,(x,z)=>built(x,z)||wet(x,z))
 // From there across to the far end of the street.
 const yaw=atan2(u,v)-atan2(side,70)
 return {x:x+v*side,z:z-u*side,yaw,pitch:max(-.12,min(.16,.62*atan2(drop,end)))-.015,score:best.score}
}
// On the footway, not before the cars, where there is one: metres to the side of the middle.
function beside(x,z,u,v,w,shut,ways=[-1,1]){
 for(const o of [w*.56+.9,w*.38])for(const m of ways){
   const X=x+v*m*o,Z=z-u*m*o
   if(!shut(X,Z)&&!shut(X+v*m*.7,Z-u*m*.7)&&!shut(X+u*3,Z+v*3))return m*o
 }
 return 0
}
const near=(x,z,u,v)=>{const a=x*u+z*v,b=abs(x*v-z*u);return a>2&&a<48&&b<16?1:0}
// A pin in a carriageway steps out of it, before a car comes, and looks along the street.
function aside(s,g,{d,X,Z,u,v,w,bridge}){
 if(bridge||w<3||d>w*.56+.3)return s
 if(u*sin(s.yaw)+v*cos(s.yaw)<0){u=-u;v=-v}
 const shut=(x,z)=>g.buildings.some(b=>!(b[2]>2.5)&&inside(x,z,b[1]))||g.water.some(([,p])=>inside(x,z,p))
 const own=(s.target[0]-X)*v-(s.target[2]-Z)*u>0?1:-1,side=beside(X,Z,u,v,w,shut,[own,-own])
 if(!side)return s
 s.target=[X+v*side,1.62+landAt(g,X+v*side,Z-u*side),Z-u*side];s.yaw=atan2(u,v)-atan2(side,70)
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
// A pin in a field has no street to look along. Then the eye turns to where there is something
// to see: the village, the hill behind it, water, land that falls away, with a tree beside it
// rather than right before it. The pin itself stays where somebody has put it.
export function outlook(s,g){
 const [x,,z]=s.target
 let road=null
 for(const [w,p,,bridge] of g.roads)for(let i=2;i<p.length;i+=2){
   const u=p[i]-p[i-2],v=p[i+1]-p[i-1],l=hypot(u,v)||1,k=max(0,min(1,((x-p[i-2])*u+(z-p[i-1])*v)/(l*l)))
   const X=p[i-2]+k*u,Z=p[i-1]+k*v,d=hypot(X-x,Z-z)
   if(d<105&&!(road?.d<=d))road={d,X,Z,u:u/l,v:v/l,w,bridge}
 }
 if(road)return aside(s,g,road)
 const n=36,homes=new Float32Array(n),trees=new Float32Array(n),shut=new Float32Array(n),eye=1.62+landAt(g,x,z)
 const add=(list,q,r,u,v)=>{for(let i=0;i<n;i++){const a=i*2*PI/n,c=(u*sin(a)+v*cos(a))/r;if(c>.8)list[i]+=q*exp(-(1-c)/.06)}}
 for(const [,p] of g.buildings){
   const u=p[0]-x,v=p[1]-z,r=hypot(u,v)
   if(r>12&&r<450)add(homes,1/(1+(r/160)**2),r,u,v)
 }
 for(const [a,b,h] of g.trees??[]){
   const u=a-x,v=b-z,r=hypot(u,v)
   if(r>.5&&r<140&&h>2.5)add(r<h?shut:trees,1,r,u,v)
 }
 let best=null
 for(let i=0;i<n;i++){
   const a=i*2*PI/n,u=sin(a),v=cos(a)
   let up=-1,low=0,sea=0
   for(let d=40;d<=300;d+=20){
     const y=landAt(g,x+u*d,z+v*d);up=max(up,(y-eye)/d);low=max(low,(eye-y)/d)
     if(d<200&&g.water.some(([,p])=>inside(x+u*d,z+v*d,p)))sea=1
   }
   for(let d=2;d<=26&&shut[i]<1;d+=3)if(g.buildings.some(([,p])=>inside(x+u*d,z+v*d,p)))shut[i]+=1.2-d/30
   // A slope right before the eye is no view.
   const wall=max(0,landAt(g,x+u*14,z+v*14)-eye)
   const open=1-.85*min(1,shut[i]),score=open*(1.2*(1-exp(-homes[i]/2))+.3*(1-exp(-trees[i]/3))+.4*sea+.5*min(1,max(0,up)/.2)+.35*min(1,low/.12))-.3*min(1,shut[i])-wall
   if(!best||score>best.score+1e-9)best={score,a,up}
 }
 s.yaw=best.a>PI?best.a-2*PI:best.a
 s.pitch=max(-.12,min(.05,-.5*atan2(best.up,1)))
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
// Turns a scene that has just been made to that view.
export function arrive(s,g){
 if(g.wild||s.field||!g.roads?.length)return s
 const q=viewpoint(g)
 if(!q)return s
 s.target=[q.x,1.62+landAt(g,q.x,q.z),q.z];s.yaw=q.yaw;s.pitch=q.pitch;s.lens=26;s.focus=14
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
