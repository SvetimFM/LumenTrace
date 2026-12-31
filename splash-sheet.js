// An ejecta curtain parameterised by launch angle and release time.
// The ballistic packets in spray.js sample this same map. Stretching and
// capillarity set the lifetime of the sheet and gaps in its rim. All lengths are in metres, times in seconds.
import {packNormal,filmFacet} from './skin-words.js?v=a24778a34563'
const {hypot,sqrt,log,sin,cos,min,max,PI,floor,round}=Math
export const g=9.80665
const tension=.072,rho=1000
const clamp=x=>min(1,max(0,x))
// Average squared speed before the rim has chosen a wavelength. The
// release flux is proportional to .28+.72f; the angular flux to
// .41+.59g where g=(1+cos(phase))/2. Average short and long waves
// independently here. The packet sum below sets the actual mass.
function meanSquare(size,skew,carry){
 const f1=(.28/2+.72/3)/.64,f2=(.28/3+.72/4)/.64
 const g1=(.41/2+.59*3/8)/.705,g2=(.41*3/8+.59*5/16)/.705
 const c1=.7*(.69+.31*g1)
 const c2=(.7**2+.3**2/2)*(.69**2+2*.69*.31*g1+.31**2*g2)
 const sq=(x,y,z)=>x*x+y*y*f2+z*z*c2+2*(x*y*f1+(x+y*f1)*z*c1)
 return size*size*(sq(.84,0,3.92)*sq(1,-.58,0)+
   .5*(1+.35*skew)**2*sq(1.14,1.22,-.55)+.5*(1-.48*skew)**2*sq(1.52,.65,-.67))+
   carry*carry*sq(.084,0,.124)
}
const lipShare=.018
export const airShare=.09
export function launchMap(began,power,vx,vz,id){
 const size=sqrt(power),speed=hypot(vx,vz),skew=min(1,speed/10)
 const east=speed?vx/speed:0,north=speed?vz/speed:1,carry=min(speed,7)
 const seed=(id*3.31+began*18.5)%(2*PI)
 const start=.027*size,volume=airShare*(power/.35)**2/(rho*meanSquare(size,skew,carry))
 const radius=sqrt(lipShare*volume/(2*PI*PI*start))
 const modes=min(22,max(3,round(2*PI*start/(9.02*radius))))
 return {size,skew,east,north,carry,seed,start,modes,clock:min(1,size*1.7)}
}
// Advect the peaks by a smooth angular displacement. The derivative
// stays positive even for the shortest supported rim.
function phase(a,seed,modes){
 const warp=min(1,.24*modes)
 return modes*(a-seed)-warp*(.38*sin(3*a+seed)+.22*sin(7*a))
}
export function eject(map,a,f,out={}){
 const {size,skew,east,north,carry,seed,start,clock}=map
 const s=sin(a),c=cos(a)
 const lip=.5+.5*cos(3*a+seed),fray=.5+.5*cos(phase(a,seed,map.modes))
 const delay=(.006+.043*f)*clock
 // Late material forms the lower skirt. Project into the frame
 // of the entering object to get the two fans of an oblique hit.
 const crest=(.4+.6*lip)*(.69+.31*fray)
 const lift=size*(.84+3.92*crest)*(1-.58*f)
 const side=size*(1.14+1.22*f-.55*crest)*s*(1+.35*skew)
 const along=size*(1.52+.65*f-.67*crest)*c*(1-.48*skew)+carry*(.084+.124*crest)
 const lead=.28*delay*carry
 out.x=start*(s*north+c*east)+lead*east
 out.z=start*(c*north-s*east)+lead*north
 out.u=side*north+along*east;out.w=along*north-side*east
 out.lift=lift;out.delay=delay;out.flight=2*lift/g
 out.weight=(.28+.72*f)*(.41+.59*fray)
 out.f=f;out.angle=a
 return out
}

// Use the fastest inviscid Rayleigh-Plateau growth rate as a local
// breakup scale, with 1.8% of the ejected volume initially in the rim.
// Assume a cylinder whose length stretches as L/L0 = 1 + rate*t.
// Conservation gives r = r0 / sqrt(1 + rate*t), so the growth rate
// .343 sqrt(sigma/(rho r^3)) integrates to a power of 7/4. Invert it
// once for the age when a small corrugation reaches order one.
// This approximation does not resolve a cavity or a pressure jet.
export function breakup(map,a){
 const {volume,start,size,skew,seed}=map
 const fray=.5+.5*cos(phase(a,seed,map.modes))
 const r=sqrt(lipShare*volume*(.90+.2*fray)/(2*PI*PI*start))
 const gradient=3.92*.9*.845*sin(3*a+seed)
 const rate=size*hypot(1+.35*skew,gradient)/start
 const gain=.343*sqrt(tension/(rho*r*r*r))
 const threshold=-log(.153-.067*fray)
 return ((1+1.75*rate*threshold/gain)**(4/7)-1)/rate
}

const columns=96,rows=5,N=columns*rows
const xyz=new Float64Array(N*3),normals=new Uint32Array(N)
const air=new Uint8Array(N),depth=new Uint8Array(N),volume=new Float64Array(N)
const word=new Array(16),angleAt=new Float64Array(columns)
const row=(i,n)=>i===0?0:i===n?1:(i-.65)/(n-.65)
const ease=x=>x*x*(3-2*x)
export function drawCurtain(map,p,age,px,room,part,froth){
 const {start,size,seed,east,north,carry,clock,skew}=map
 const t=age-.006*clock,span=.043*clock
 if(t<=.0003||t>.157||px<37||room<64)return 0
 const steps=px>640&&room>=352?4:px>215&&room>=192?3:2
 const cap=sqrt(lipShare*map.volume/(2*PI*PI*start))
 const knots=room>=128&&px>170
 const segments=min(columns,floor(room/(2*steps+(knots?.6:0))),max(16,Math.ceil(.413*px)))
 const waves=map.modes
 const sites=segments>=5*waves?floor(segments/waves):0
 const count=sites?waves*sites:segments
 const skirt=clamp(t/span)
 // Round the t^(2/3) similarity law over one impact radius. Gravity
 // and drainage then reverse the motion of the lip. The fastest
 // packets escape over this wave and continue on their own.
 const arc=1.5*start*((1+1.55*size*t/start)**(2/3)-1)
 let wet=false,used=0
 for(let j=0;j<count;j++){
   const turn=sites?2*PI*j/sites:0
   // Allocate more triangles to the slender necks and place one column
   // exactly at each maximum of the launch flux.
   const at=seed+2*PI*j/count
   let a=at
   if(sites){
     const warp=min(1,.24*waves)
     for(let n=0;n<3;n++){
       const error=phase(a,seed,waves)-turn+.35*sin(turn)
       const slope=waves-warp*(1.14*cos(3*a+seed)+1.54*cos(7*a))
       a-=error/slope
     }
   }
   angleAt[j]=a
   const time=.48*breakup(map,a)+.26*(breakup(map,a-.104)+breakup(map,a+.104))
   const rim=clamp((t-1.35*time)/span)
   const weight=1-ease(rim)
   if(weight>0)wet=true
   const edge=sin(a),front=cos(a)
   const lip=cos(3*a+seed)
   // Short waves grow on a slower, oblique front. Strain spreads
   // their phases and promotes some of the tips at the expense of others.
   const fray=sites?cos(turn-.35*sin(turn)):0
   const bloom=.53+.34*cos(5*a+seed)+.13*sin(4*a)
   const grow=ease(clamp(.78*t/time))
   const finger=.76*bloom*(.5+.5*fray)**10*grow
   const crest=arc*(1.04+lip*.24+.074*fray*grow)
   const height=max(0,crest-.5*g*t*t)*weight
   const side=edge*(1+.35*skew),along=front*(1-.48*skew)
   const share=map.volume/(2*PI)*(.705+.295*fray)/.705*(skirt-rim)/.64
   const filled=(skirt-rim)*(.28+.36*(skirt+rim))/.64
   for(let i=0;i<=steps;i++){
     const k=j*rows+i,y=row(i,steps)
     const pull=weight*finger*(1-y)**6
     const r=arc*(.94-.12*lip+.031*fray*grow+.5*y**4-.17*y+.034*bloom+.24*pull)
     const lead=carry*t*(.13+.08*y*y)
     xyz[k*3]=p.x+start*(edge*north+front*east)+r*(side*north+along*east)+lead*east
     xyz[k*3+1]=p.y+(height+cap)*(1-y)-cap+arc*.58*pull
     xyz[k*3+2]=p.z+start*(front*north-edge*east)+r*(along*north-side*east)+lead*north
     const coverage=clamp(height/(cap*3))*clamp(4*(1-y))
     air[k]=16*round(15*coverage)+round((i===0?9+6*bloom:i===1?2+3*bloom:.98)*grow)
     if(i===0&&knots&&sites&&j%sites===0&&height>cap){
       const length=.48*arc*finger*weight
       const du=side*north+along*east,dw=along*north-side*east
       const slope=.31*sqrt(du*du+dw*dw),L=hypot(1,slope)
       const r=Math.cbrt(.75*lipShare*map.volume*filled*grow*bloom/(waves*PI))
       const x=xyz[k*3],y=xyz[k*3+1],z=xyz[k*3+2]
       const reach=length*L*.56,bead=.76*r,neck=sqrt(.48*r*r*r/max(.0001,reach+r))
       if(reach>bead*.72&&neck*px/size>.14){
         const m=sqrt(du*du+dw*dw)
         for(const [h,r,l] of [[.46*length,neck,reach+neck],[length,bead,bead*1.17]]){
           part([x+du*.31*h,y+h,z+dw*.31*h,9,r,r,l,dw/m,du/m,.7,froth,-7,0,0,-1/L,slope/L])
           used++
         }
       }
     }
     const dy=row(min(i+1,steps),steps)-row(max(0,i-1),steps)
     const f=rim+(skirt-rim)*y
     volume[k]=share*dy*(.28+.72*f)*(1-lipShare)
   }
 }
 if(!wet)return 0
 // Cross the azimuth and launch-time tangents, using centred
 // differences inside the sheet. Curl the outer edge over the rim.
 for(let j=0;j<count;j++)for(let i=0;i<=steps;i++){
   const k=j*rows+i
   const a=((j+count-1)%count*rows+i)*3,b=((j+1)%count*rows+i)*3
   const d=(k-(i>0?1:0))*3,e=(k+(i<steps?1:0))*3
   const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2]
   const u=xyz[e]-xyz[d],v=xyz[e+1]-xyz[d+1],w=xyz[e+2]-xyz[d+2]
   const area=hypot(y*w-z*v,z*u-x*w,x*v-y*u)
   const da=angleAt[(j+1)%count]-angleAt[(j+count-1)%count]+(j===0||j===count-1?2*PI:0)
   // Divide the local volume by the stretched area, in the same
   // one-sided or centred cell for both. Encode up to 6 mm of water.
   depth[k]=round(255*clamp(volume[k]*da/max(1e-14,.006*area)))
   const turn=i?0:2.73*hypot(x,y,z)
   normals[k]=packNormal(y*w-z*v-turn*u,z*u-x*w-turn*v,x*v-y*u-turn*w)
 }
 function triangle(a,b,c){
   const i=3*a,j=3*b,k=3*c
   const x=xyz[j]-xyz[i],y=xyz[j+1]-xyz[i+1],z=xyz[j+2]-xyz[i+2]
   const u=xyz[k]-xyz[i],v=xyz[k+1]-xyz[i+1],w=xyz[k+2]-xyz[i+2]
   if((y*w-v*z)**2+(z*u-x*w)**2+(x*v-y*u)**2<1e-12)return
   // Finish 96 reuses the two colour words. One byte per corner
   // in each, four bits each of coverage and aeration, then depth.
   filmFacet(word,xyz,normals,air,depth,a,b,c)
   part(word)
   used++
 }
 for(let j=0;j<count;j++)for(let i=0;i<steps;i++){
   const a=j*rows+i,b=(j+1)%count*rows+i
   triangle(a,b,a+1)
   triangle(b,b+1,a+1)
 }
 return used
}
