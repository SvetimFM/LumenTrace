// Form numbers and parameter order are part of the shared photograph format.
// Each plan is local to the object. Moving it across a streamed tile, changing
// the world clock, or replacing the material cannot change its geometry.
import {lotSeed} from './architecture.js?v=40ca1b4d972e'

export const FIRST_STRUCTURE=10
export function structureNames(){return ['Arcade','Truss','Tower','Atrium','Canopy']}
const end=FIRST_STRUCTURE+structureNames().length
export const structural=form=>Number.isInteger(form)&&form>=FIRST_STRUCTURE&&form<end
const integer=(x,min,max,fallback)=>Number.isInteger(x)&&x>=min&&x<=max?x:fallback
export function structureRecipe(o){
 return [integer(o.planSeed,1,4096,1001),integer(o.modules,2,7,4),integer(o.rise,65,160,100)]
}
export function restoreStructure(o,recipe){
 const [planSeed,modules,rise]=Array.isArray(recipe)&&recipe.length===3?recipe:[]
 ;[o.planSeed,o.modules,o.rise]=structureRecipe({planSeed,modules,rise})
 return o
}

const {cos,sin,atan2,hypot,abs,min,max,PI}=Math
// All linear members lie in local X–Y or parallel to Z. Local depth is
// extruded by the same oriented box primitive as the lettering renderer.
// A hard upper bound on the module count keeps even 24 plans inside the BVH.
export function structureGeometry(form,recipe){
 const [seed,n,rise]=recipe,scale=rise/100
 const random=(channel,index=0)=>lotSeed(seed,form,index,channel)/4294967296
 const parts=[]
 const box=(x,y,z,w,h,d,t=0)=>parts.push([x,y,z,w,h,d,t])
 function beam(x,y,X,Y,z,r,d=r){
   const dx=X-x,dy=Y-y
   if(abs(dy)<1e-7)box((x+X)/2,y,z,abs(dx)/2+r*.35,r,d)
   else if(abs(dx)<1e-7)box(x,(y+Y)/2,z,r,abs(dy)/2+r*.35,d)
   else box((x+X)/2,(y+Y)/2,z,d,r,hypot(dx,dy)/2+r*.35,-atan2(dy,dx))
 }
 const sides=[-1,1]
 if(form===10){
   // Repeated masonry bays with a continuous vault. An elliptic arch and
   // a pointed arch share spring lines, piers and the same bearing course.
   const pitch=.96+.32*random(1),depth=.31+.28*random(2),span=n*pitch/2
   const spring=(.88+.37*random(3))*scale,crown=(.3+.37*random(4))*scale
   const peak=random(5)<.42?.46:0,thick=.056+.039*random(6)
   for(let j=0;j<=n;j++){
     const x=j*pitch-span
     box(x,spring/2,0,thick,spring/2,depth)
     box(x,.057,0,thick+.06,.057,depth+.05)
     box(x,spring,0,thick+.045,.047,depth+.04)
     if(j===n)break
     let a=x,b=spring
     for(let i=1;i<=8;i++){
       const angle=PI*i/8,c=cos(angle),X=x+pitch*(1-c)*.5
       const Y=spring+crown*(sin(angle)*(1-peak)+(1-abs(c))*peak)
       beam(a,b,X,Y,0,thick*.79,depth)
       a=X;b=Y
     }
     box(x+pitch/2,spring+crown,0,.071,.091,depth+.037)
   }
   box(0,spring+crown+.089,0,span+thick,.042,depth)
   box(0,spring+crown+.152,0,span+thick+.046,.025,depth+.07)
 }else if(form===11){
   // Tied bowstring / polygonal truss. Each tie shares its end nodes
   // with a pair of ribs. The deck and end stools span both trusses.
   const bays=n*2,pitch=.52+.21*random(1),span=pitch*n,depth=.39+.21*random(2)
   const deck=.33+.31*random(3),height=(.55+.66*random(4))*scale
   const profile=random(5)<.5?u=>1-u*u:u=>min(1,2*(1-abs(u)))
   const top=i=>deck+height*(.29+.71*profile(i/n-1))
   const alternate=random(6)<.5
   for(const s of sides){
     const x=s*(span-.097)
     box(x,deck/2,0,.104,deck/2,depth+.038)
     box(x,.027,0,.165,.027,depth+.101)
     box(0,deck,s*depth,span+.04,.056,.044)
   }
   box(0,deck,0,span+.051,.031,depth)
   for(let i=0;i<=bays;i++){
     const x=pitch*i-span,Y=top(i)
     if(i>0&&i<bays&&i%2===0)box(x,Y,0,.022,.022,depth)
     for(const s of sides){
       const z=s*depth
       beam(x,deck,x,Y,z,.023)
       if(i===bays)continue
       const q=top(i+1),up=alternate?i%2===0:i>=n
       beam(x,Y,x+pitch,q,z,.036)
       beam(x,up?deck:Y,x+pitch,up?q:deck,z,.019)
     }
   }
 }else if(form===12){
   // A vertical circulation core supports a stack of habitable terraces.
   // The open perimeter, expressive slab edges and recessed floors make
   // this readable in silhouette as well as through the camera at ground.
   const pitch=(.75+.24*random(1))*scale,d=.58+.31*random(2)
   const lean=random(3)<.5?-1:1,setback=.07+.27*random(4)
   const bands=random(5)<.5,top=n*pitch
   box(0,top/2,.19,.215,top/2,.25)
   for(let i=0;i<n;i++){
     const x=(bands?(i%2?.13:-.13):.18*i/n)*lean
     const w=.93-setback*(i/n),y=i*pitch,wall=d*(.7+.14*random(6,i))
     box(x,y+.033,0,w,.033,d)
     box(x*.65,y+pitch/2,.055,w*.66,pitch/2,wall-.12)
     for(const s of sides){
       box(x+s*(w-.074),y+pitch/2,-d+.064,.036,pitch/2,.036)
       box(x+s*(w-.074),y+pitch/2, d-.064,.036,pitch/2,.036)
       box(x+s*(w-.034),y+.137,0,.018,.078,d-.064)
     }
     box(x,y+.188,-d+.032,w-.036,.019,.021)
     for(let f=0;f<3;f++)box(x+(f-1)*.32,y+pitch/2,-wall+.171,.016,pitch/2,.04)
   }
   box(.11*lean,top,0,1-setback,.064,d+.04)
   box(0,top+.154,.13,.32,.114,.27)
   box(.163*lean,top+.29,.14,.017,.23+.21*random(7),.017)
 }else if(form===13){
   // A clear-span winter garden. Rib count changes the length while
   // ridge, purlins and sill lines retain the same cross section.
   const radius=.89+.35*random(1),span=n*(.26+.14*random(2))
   const spring=(.7+.45*random(3))*scale,arch=(.56+.58*random(4))*scale
   const point=i=>[-radius*cos(i*PI/8),spring+arch*sin(i*PI/8)]
   for(let j=0;j<=n;j++){
     const z=span*(2*j/n-1)
     for(const s of sides)box(s*radius,spring/2,z,.038,spring/2,.038)
     for(let i=0;i<8;i++)beam(...point(i),...point(i+1),z,.034)
   }
   for(const s of sides){
     box(s*radius,.046,0,.071,.046,span+.063)
     box(s*radius,spring,0,.049,.045,span+.051)
     box(s*radius,spring*.41,0,.021,.024,span)
   }
   for(let j=1;j<8;j++){
     const [x,y]=point(j)
     box(x,y,0,.017,j===4?.039:.022,span+.061)
   }
 }else if(form===14){
   // Rippled sunshade. Every louvre bears on both curved edge beams.
   const bays=3*n,span=n*(.31+.17*random(1)),depth=.64+.43*random(2)
   const lift=1.37+.36*random(3),phase=random(4)*PI*2,freq=PI*(.8+random(5)*1.62)
   const y=i=>(lift+.214*sin(phase+freq*i/bays))*scale
   const step=2*span/bays,x=i=>i*step-span
   const foot=random(6)>.5?.49:.2
   for(const s of sides){
     const z=depth*s
     for(let i=0;i<bays;i++)beam(x(i),y(i),x(i+1),y(i+1),z,.029,.035)
     for(const i of [2,bays-2]){
       const u=x(i),v=y(i)*.57
       box(u,v/2,z,.043,v/2,.048)
       box(u,.03,z,.079,.03,.08)
       for(const sign of sides){
         const j=i+sign*min(2,Math.ceil(bays*foot/3))
         beam(u,v,x(j),y(j),z,.035,.038)
       }
     }
   }
   for(let j=0;j<=bays;j++)box(x(j),y(j)+.049,0,.031+.015*random(7),.039,depth+.16)
 }
 // Keep the lower bearing plane at −half[1]. This also makes a ground
 // contact invariant possible when the user changes the seed or rise.
 let low=Infinity,high=-Infinity
 const half=[0,0,0]
 for(const [x,y,z,w,h,l,t] of parts){
   const a=abs(sin(t)),b=abs(cos(t)),dy=h*b+l*a
   low=min(low,y-dy);high=max(high,y+dy)
   half[0]=max(half[0],abs(x)+(t?h*a+l*b:w))
   half[2]=max(half[2],abs(z)+(t?w:l))
 }
 for(const p of parts)p[1]-=(high+low)/2
 half[1]=(high-low)/2
 return {parts,half}
}
