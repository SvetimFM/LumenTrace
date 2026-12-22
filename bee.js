import {wingSection,macroVeins,wingAxes,wingPitch} from './wing.js?v=2dd5bd0e76d4'
import {wingStrip,beeWing} from './continuum.js?v=2dd5bd0e76d4'
// Both detail levels use the same feeding clock and analytic wing angle.
// The offset is relative to the interpolated flower heads, in garden axes.
export function pollinatorFlight(t){
 const stop=Math.floor(t/3.6),from=(stop%3+3)%3
 const phase=Math.min(1,Math.max(0,(t-stop*3.6-2.08)/1.52))
 const lift=Math.sin(Math.PI*phase)**2
 return {from,to:(from+1)%3,f:phase*phase*(3-2*phase),lift,
   x:lift*.013*Math.sin(t*11),y:lift*(.067+.007*Math.sin(t*19)),z:-lift*.163}
}
export function wingAngle(t,lift){
 return .094+.032*Math.sin(13*t)+Math.min(1,8*lift)*.85*Math.sin(2*Math.PI*195*t)
}

// All geometry is in the pollinator's body frame. +Y points to the head,
// +Z away from the flower. Save the hinge ranges before appending the body.
export function wingPoint(id,x,y){
 const hind=Math.abs(id)===2,side=Math.sign(id),[dx,dy]=wingAxes(hind)
 const y0=hind?173:163,root=hind?.0005:.0019
 const u=x*.001,v=(y-y0)*.001
 return [side*(.001+.001*(dx*u-dy*v)),root-.001*(dy*u+dx*v),
   (hind?.00135:.00149)+.00051*u*u+.0059*v*v]
}
export function workerBee({b,patch,vertex,tri,tube,verts,nextPart,random,world}){
 const {sin,cos,sqrt,PI}=Math,tau=2*PI
 const dark=[.017,.009,.004],ochre=[.66,.265,.031],honey=[.96,.53,.085],edge=[.108,.051,.022]
 const mix=(a,k)=>a.map(x=>x*k)
 for(const side of [-1,1]){
   // Each membrane has an orthogonal, metric chart. Encode identity
   // directly on the moving triangles, including the raised vein tubes.
   for(const hind of [true,false]){
     const id=side*(hind?2:1),strip=wingStrip(id),[dx,dy]=wingAxes(hind),pitch=wingPitch(hind)
     // The seed fits exactly in one f32 leaf attribute. Both cameras
     // read it from the wing's own address, including in a second bed.
     const film=beeWing(world,id).seed
     const y0=hind?173:163
     const position=(x,y)=>wingPoint(id,x,y)
     const nu=hind?22:36,nv=hind?10:9
     for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
       const u=.5-.5*cos(PI*i/nu),x=.25+998.5*u,y=wingSection(x,j/nv,hind),v=(y-y0)*.001
       const a=(-dx*1.02*u+dy*11.8*v)/(pitch*pitch),d=(dy*1.02*u+dx*11.8*v)/(pitch*pitch)
       const t=1/sqrt(1+a*a+d*d)
       const k=vertex(position(x,y),[side*a*t,d*t,t],x*.001,y*.001-strip)
       if(i*j===0)continue
       const l=k-nv-1
       const tint=j===nv||j===1?[.19,.21,.23]:[.34,.38,.42]
       tri(k-1,k,l,38,tint,film);tri(k-1,l,l-1,38,tint,film)
     }
     // Connect neighbouring rings. The former per-segment tubes left
     // wedges at bends and their flat chords floated above the hindwing.
     // Sample the rib apex at the same 0.76 r height as the microscope.
     const ribs=macroVeins(hind),ribColor=[.197,.062,.014]
     function ring(x,y,r,tx,ty){
       const a=verts.length/8,length=Math.hypot(tx,ty),wx=-ty/length,wy=tx/length
       // Transverse direction in the wing plane and the local surface
       // normal, transformed from the same chart as the membrane mesh.
       const m=[side*(dx*wx-dy*wy)/pitch,-(dy*wx+dx*wy)/pitch,0]
       const u=x*.001,v=(y-y0)*.001
       const X=side*(-dx*1.02*u+dy*11.8*v)/(pitch*pitch),Y=(dy*1.02*u+dx*11.8*v)/(pitch*pitch)
       const inv=1/sqrt(1+X*X+Y*Y),n=[X*inv,Y*inv,inv]
       for(const [lateral,height] of [[1,0],[0,1],[-1,0],[0,-1]]){
         const U=Math.max(0,Math.min(999,x+lateral*r*wx)),V=y+lateral*r*wy
         const p=position(U,V)
         p[2]+=height*.76*r*pitch*1e-6
         vertex(p,height?mix(n,height):mix(m,lateral),U*.001,V*.001-strip)
       }
       return a
     }
     let prev
     for(let i=0;i<ribs.length;i++){
       const [x,y,u,v,r]=ribs[i],next=ribs[i+1]
       const join=next&&next[0]===u&&next[1]===v&&next[4]===r
       const a=prev??ring(x,y,r,u-x,v-y)
       const end=join?ring(u,v,r,next[2]-x,next[3]-y):ring(u,v,r,u-x,v-y)
       for(let j=0;j<4;j++){
         const k=(j+1)%4
         tri(a+j,a+k,end+j,38,ribColor);tri(end+j,a+k,end+k,38,ribColor)
       }
       prev=join?end:undefined
     }
   }
   if(side<0)b.split=verts.length-b.start
 }
 b.body=verts.length-b.start
 const bulb=(p,r,m,c,n=12)=>patch(n,m===36?9:8,(u,v)=>{
   const a=u*tau,t=.001+v*(PI-.002)
   return [p[0]+r[0]*cos(a)*sin(t),p[1]+r[1]*cos(t),p[2]+r[2]*sin(a)*sin(t)]
 },m,c)
 // Overlapping dark tergites with bands of copper hair.
 for(let i=0;i<6;i++){
   const j=i/6,f=t=>.0028*sqrt(Math.max(.001,1-((t-.36)*1.54)**2))
   for(const rim of [false,true]){
     patch(22,3,(u,v)=>{
       const t=j+((rim?.64:0)+v*(rim?.37:.66))/6
       const r=f(t)*(1+.026*sin(v*PI))
       return [cos(tau*u)*r,-.0017-t*.0077,.87*sin(tau*u)*r-.00062*t*t]
     },32,rim?(i<4?honey:ochre):i===0?ochre:dark)
   }
 }
 bulb([0,0,0],[.0028,.0032,.0026],32,[.22,.078,.013],20)
 bulb([0,.0042,0],[.00248,.00205,.00193],32,dark,20)
 for(const side of [-1,1]){
   bulb([.00159*side,.00429,.00065],[.001,.00155,.00125],36,[.016,.007,.005])
   const root=[side*.00054,.0052,.0013],joint=[side*.00141,.00671,.0027]
   tube(root,joint,.00011,32,dark,5)
   tube(joint,[side*.00303,.00864,.00184],.000094,32,edge,5)
   for(let i=0;i<3;i++){
     const k=1-i,y=.00165*k
     const knee=[side*(.00333+.00073*i),y*1.62,-.0019]
     const ankle=[side*(.004+.0007*i),k*.00446,-.00426]
     const foot=[side*.00455,k*.00604,-.00606]
     tube([0,y,-.00073],knee,.0004,32,dark)
     tube(knee,ankle,.00028,32,edge)
     tube(ankle,foot,.000141,32,dark)
     if(i===2)bulb(ankle,[.00094,.00108,.00079],32,honey)
   }
 }
 tube([0,.0054,0],[0,.0061,-.00591],.000152,32,edge,5)
 // A sampled hair has a tapered, sun-catching edge. Keep the original
 // root samples and part numbers, including those in old tracked photographs.
 // Additional roots follow the original sequence after the last old hair.
 b.coat=verts.length-b.start
 const hairs=[]
 for(let i=0;i<1230;i++){
   const a=random()*tau,t=random()*2-1,r=sqrt(1-t*t)
   const x=r*cos(a),z=r*sin(a),v=[.00279*x,.00319*t,.0026*z]
   const l=.00024+.00052*random(),c=mix(random()<.5?ochre:honey,.27+.85*random())
   const span=.000019+.000008*(.5+.5*sin(i*1.618))
   const lean=sin(a*5+2.1*t)
   hairs.push({v,x,z,t,l,c,span,lean,a,part:nextPart()})
 }
 // Assign IDs before sorting. A dense leaf now covers only a tuft in
 // rest space, including when the worker turns to face the next flower.
 function tuft(points){
   if(points.length>16){
     const range=[0,1,2].map(axis=>{
       let low=1,high=-1
       for(const {v} of points){low=Math.min(low,v[axis]);high=Math.max(high,v[axis])}
       return high-low
     })
     const axis=range.indexOf(Math.max(...range))
     points.sort((a,b)=>a.v[axis]-b.v[axis]||a.part-b.part)
     const half=16*Math.round(points.length/32)
     tuft(points.slice(0,half));tuft(points.slice(half))
     return
   }
   for(const {v,x,z,t,l,c,span,lean,a,part} of points){
     const normal=k=>{
       const u=x-k*sin(a),w=z+k*cos(a),d=1/Math.hypot(u,t,w)
       return [u*d,t*d,w*d]
     }
     const j=vertex(v,normal(-.78),0,0)
     vertex([v[0]-span*sin(a),v[1],v[2]+span*cos(a)],normal(.78),0,1)
     vertex([v[0]+l*(x-.18*lean*z),v[1]+l*(t-.58),v[2]+l*(z+.18*lean*x)],normal(0),1,0)
     tri(j,j+1,j+2,32,c,part)
   }
 }
 tuft(hairs)
 b.bee=true
}
