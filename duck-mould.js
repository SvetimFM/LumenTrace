// A hollow bath toy. The thin vinyl skin is moulded in one piece from
// keel to crown. Keep the eight simple volumes of toys.js for hydrostatics
// at every distance. Both meshes meet the sole and eyes at the same height.
import {packNormal,packColour} from './skin-words.js?v=a24778a34563'
import {skinSection} from './solids.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {cos,sin,PI,min,max,floor}=Math
const plastic=substanceId('plastic-gloss')
const lemon=[.967,.559,.004]
// Millimetres above the sole, half beam, stern, bow, lift of the tail.
// Spacing follows curvature around the tip, nape and shoulders.
const shape=[
 [0,0,0,0,0],[2,34,-44,42,0],[8,55,-73,69,0],
 [19,75,-99,90,0],[34,88,-119,105,0],[50,97,-132,117,1],
 [65,100,-141,124,5],[80,100,-150,127,12],[94,97,-159,127,22],
 [105,92,-168,124,34],[112,87,-170,121,40],[117,82,-154,118,36],
 [122,77,-125,114,24],[127,71,-86,111,11],[133,64,-46,108,3],
 [139,56,-15,109,0],[145,50,2,112,0],[152,50,6,118,0],
 [161,56,4,125,0],[174,64,-1,131,0],[190,70,-5,135,0],
 [204,71,-6,136,0],[219,68,-3,133,0],[234,61,4,126,0],
 [247,50,15,115,0],[257,36,29,101,0],[264,19,46,84,0],[266,0,65,65,0]
]
// The section splines of the upper and lower lip, from hinge to tip.
// Distance forwards, half width, bottom and top of the section.
const mandibles=[
 [[111,0,190,190],[118,25,187,197],[125,37,185,203],
  [137,39,184,204],[148,36,184,201],[158,35,185,197],
  [168,32,186,196],[176,26,187,196],[181,15,188,194],[183,0,191,191]],
 [[111,0,179,179],[119,26,174,188],[126,35,171,186],
  [137,37,170,186],[151,34,171,186],[163,32,173,187],
  [172,28,176,188],[178,18,179,189],[180,0,184,184]]
]
function spline(rows,t){
 const i=min(rows.length-2,floor(t)),f=t-i,a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)]
 return b.map((v,k)=>{
   const step=c[k]-v,s=.5*(c[k]-a[k]),end=.5*(d[k]-v)
   return v+f*(s+f*(3*step-2*s-end+f*(s+end-2*step)))
 })
}
function shoulder([height,width,back,front,lift],a){
 const s=sin(a),c=cos(a),rear=max(0,-c)
 const z=.5*((1-c)*back+(1+c)*front),y=height+lift*rear**4
 const x=s*width*(1-.005*lift*rear*rear)
 return [x,y,z]
}
const lip=([z,w,low,high],a)=>{
 const c=cos(a),s=sin(a)
 return [-s*w,.5*((1-c)*low+(1+c)*high)+.003*w*w*s*s,z]
}
// Closed sections wind around the surface. One shared vertex closes
// each end. The two parametric tangents determine smooth normals along
// both sides of the join, even under the curled tip of the tail.
function shell(out,point,rings,steps,colour,axis){
 const n=2+(rings-1)*steps,P=new Float64Array(3*n),N=new Uint32Array(n),C=new Uint32Array(n)
 const at=(i,j)=>i===0?0:i===rings?n-1:1+(i-1)*steps+(j%steps)
 const index=new Uint16Array(6*(rings-1)*steps)
 let next=0
 const tri=(a,b,c)=>{index[next++]=a;index[next++]=b;index[next++]=c}
 const ink=packColour(...colour)
 for(let i=0;i<=rings;i++){
   const t=i/rings,pole=i===0||i===rings,h=.0001
   for(let j=0;j<(pole?1:steps);j++){
     const a=j*2*PI/steps,k=at(i,j),p=point(t,a)
     P[3*k]=p[0]*.001;P[3*k+1]=p[1]*.001;P[3*k+2]=p[2]*.001
     if(pole){
       const dir=i===0?-1:1
       N[k]=packNormal(axis[0]*dir,axis[1]*dir,axis[2]*dir)
     }else{
       const e=point(t,a+h),w=point(t,a-h),north=point(t+h,a),south=point(t-h,a)
       const x=e[0]-w[0],y=e[1]-w[1],z=e[2]-w[2]
       const u=north[0]-south[0],r=north[1]-south[1],l=north[2]-south[2]
       N[k]=packNormal(y*l-z*r,z*u-x*l,x*r-y*u)
     }
     C[k]=ink
   }
 }
 for(let i=0;i<rings;i++)for(let j=0;j<steps;j++){
   const a=at(i,j),b=at(i,j+1),c=at(i+1,j+1),d=at(i+1,j)
   if(i)tri(a,b,c)
   if(i+1<rings)tri(a,c,d)
 }
 skinSection(out,P,N,C,index,plastic)
}
// Work in the hull's own meridians. A fluted pad follows the taper
// of the flank and sinks below the surface all the way round its lip.
function wing(t,a,side){
 const r=sin(t*PI),u=r*cos(a),v=r*sin(a)*side
 const wave=cos(8*v+.5*u),rear=max(0,u+.15)
 const tip=u+rear*.026*wave
 const row=7.3+.77*tip+2.42*v
 const p=shoulder(spline(shape,row),(PI/2+.595*tip)*side)
 const full=-cos(PI*t)
 const rise=-3+15.3*full+1.85*full*rear*wave
 p[0]+=side*rise
 return p
}
export function mould(out,paint,level){
 const fine=level>1,colour=paint??lemon
 shell(out,(t,a)=>shoulder(spline(shape,(shape.length-1)*t),a),fine?shape.length-1:15,fine?28:16,colour,[0,1,0])
 for(const [i,profile] of mandibles.entries()){
   const point=(t,a)=>lip(spline(profile,t*(profile.length-1)),a)
   shell(out,point,fine?profile.length-1:5,fine?16:10,i?[.88,.122,.008]:[.985,.205,.006],[0,0,1])
 }
 for(const side of [-1,1])shell(out,(t,a)=>wing(t,a,side),fine?9:6,fine?20:10,
   paint??[.993,.467,.007],[side,0,0])
}
