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
export function workerBee({b,patch,vertex,tri,tube,verts,random}){
 const {sin,cos,sqrt,PI}=Math,tau=2*PI
 const dark=[.017,.009,.004],ochre=[.66,.265,.031],honey=[.96,.53,.085],edge=[.108,.051,.022]
 const mix=(a,k)=>a.map(x=>x*k)
 for(const side of [-1,1]){
   for(const fore of [false,true]){
     function vein(u,v){
       const w=(fore?.0028:.00165)*(.032+(.39+.61*u)*sin(PI*u)**.48)
       return [side*(.001+u*(fore?.0125:.0089)),(fore?.0019:.0005)-(fore?.0043:.006)*u+v*w,.00135+.00051*u*u+.00017*v*v+(fore?.00014:0)]
     }
     const nu=22,nv=10
     for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
       const x=i/nu,y=2*j/nv-1
       const k=vertex(vein(x,y),[-side*x*.08,-.1*y,.996],x,y)
       if(i*j===0)continue
       const a=k-nv-1
       const foil=[.43+.09*cos(8*x-y),.34+.12*x,.24+.22*x+.09*y]
       const color=j===nv||j===1?edge:mix(foil,.84+.11*sin(j*1.1))
       tri(k-1,k,a,38,color);tri(k-1,a,a-1,38,color)
     }
     for(const [u,v,x,y] of [[0,0,.37,0],[.37,0,.58,.42],[.58,.42,.81,.58],[.81,.58,.97,0],[.42,-.5,.37,0],[.42,-.5,.72,-.51],[.72,-.51,.84,-1],[.72,-.51,.81,.58],[.58,.42,.53,-.52],[.37,0,.32,1]]){
       const p=vein(u,v),q=vein(x,y)
       p[2]+=.000046;q[2]+=.000046
       tube(p,q,.000049,38,edge,4)
     }
   }
   if(side<0)b.split=verts.length-b.start
 }
 b.body=verts.length-b.start
 const bulb=(p,r,m,c,n=10)=>patch(n,7,(u,v)=>{
   const a=u*tau,t=.001+v*(PI-.002)
   return [p[0]+r[0]*cos(a)*sin(t),p[1]+r[1]*cos(t),p[2]+r[2]*sin(a)*sin(t)]
 },m,c)
 // Overlapping dark tergites with bands of copper hair.
 for(let i=0;i<6;i++){
   const j=i/6,f=t=>.0028*sqrt(Math.max(.001,1-((t-.36)*1.54)**2))
   for(const rim of [false,true]){
     patch(18,3,(u,v)=>{
       const t=j+((rim?.64:0)+v*(rim?.37:.66))/6
       const r=f(t)*(1+.026*sin(v*PI))
       return [cos(tau*u)*r,-.0017-t*.0077,.87*sin(tau*u)*r-.00062*t*t]
     },32,rim?(i<4?honey:ochre):i===0?ochre:dark)
   }
 }
 bulb([0,0,0],[.0028,.0032,.0026],32,[.24,.09,.016],16)
 bulb([0,.0042,0],[.00248,.00205,.00193],32,dark,16)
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
 for(let i=0;i<650;i++){
   const a=random()*tau,t=random()*2-1,r=sqrt(1-t*t)
   const x=r*cos(a),z=r*sin(a),v=[.00279*x,.00319*t,.0026*z]
   const l=.00024+.00052*random(),c=mix(random()<.5?ochre:honey,.27+.85*random())
   const j=vertex(v,[x,t,z],0,0)
   vertex([v[0]-.00013*z,v[1]-.00006,v[2]+.00013*x],[x,t,z],0,1)
   vertex([v[0]+l*x,v[1]+l*(t-.54),v[2]+l*z],[x,t,z],1,0)
   tri(j,j+1,j+2,32,c)
 }
 b.bee=true
}
