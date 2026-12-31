// What a script has to know about the shape of a solid. The kernels read the
// same sixteen words (optics/street.h, optics/solids.wgsl).

import {packNormal,unpackNormal,skinFacet} from './skin-words.js?v=a24778a34563'
const axisNormal=[0,0,0]
export function spinNormal(code,m){
 const [x,y,z]=unpackNormal(code,axisNormal)
 return packNormal(m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z)
}
// A rigid skin may arrive indexed. Keep the topology alongside the
// ordinary triangles. At each pose a shared corner turns exactly once,
// and every consumer sees the usual sixteen words in the usual order.
const sections=new WeakMap()
export function skinSection(out,P,N,C,index,matter){
 let list=sections.get(out)
 if(!list)sections.set(out,list=[])
 list.push({first:out.length,P,N,C,index,matter,xyz:new Float64Array(P.length),normals:new Uint32Array(N.length)})
 for(let i=0;i<index.length;i+=3){
   const q=[]
   skinFacet(q,0,P,N,C,index[i],index[i+1],index[i+2],matter)
   out.push(q)
 }
}
export function placedSkin(solids,word,emit,m,x,y,z,size,section=null){
 const list=sections.get(solids)
 if(!list)return 0
 let next=0
 for(const {first,P,N,C,index,matter,xyz,normals} of list){
   if(first!==next)break
   for(let j=0;j<N.length;j++){
     const k=3*j,u=P[k]*size,v=P[k+1]*size,w=P[k+2]*size
     xyz[k]=m[0]*u+m[3]*v+m[6]*w+x
     xyz[k+1]=m[1]*u+m[4]*v+m[7]*w+y
     xyz[k+2]=m[2]*u+m[5]*v+m[8]*w+z
     normals[j]=spinNormal(N[j],m)
   }
   if(section){
     const end=first+index.length/3
     let i=first
     while(i<end&&!solids[i].chart)i++
     if(i===end){
       section(xyz,normals,C,index,matter)
       next=end
       continue
     }
   }
   for(let i=0;i<index.length;i+=3){
     skinFacet(word,0,xyz,normals,C,index[i],index[i+1],index[i+2],matter)
     emit(word,solids[next++].chart)
   }
 }
 return next
}
// Half extents along the solid's own axes. A turned solid (22) and a limb (24)
// name their radii first and last and half their length between them, whichever
// way they lie.
export function extents(a,i=0){
 const w=a[i+4],h=a[i+5],l=a[i+6],axis=a[i+3]===22||a[i+3]===24?a[i+11]&3:0
 return axis===1?[h,w,l]:axis===2?[w,l,h]:[w,h,l]
}
// --- how it stands --------------------------------------------------------
// A solid is turned about the vertical (words 7 and 8, cosine and sine), tilted about its
// own x (words 14 and 15, sine and cosine) and, when it tumbles, rolled about its own z.
// The roll has no word of its own: it makes the two of the tilt (3+tan(roll/2)) times as
// long. The kernels read it in leanIn and leanOut. Only these solids can do that.
export const canRoll=type=>type===7||type===9||type===22||type===24||type===25
export const rolled=(a,i=0)=>a[i+14]*a[i+14]+a[i+15]*a[i+15]>2&&canRoll(a[i+3])
// The directions of its own three axes in the world: x, y and z, one after another.
export function frameOf(a,i=0,out=new Float64Array(9)){
 const c=a[i+7],s=a[i+8]
 let b=a[i+14],e=b?a[i+15]:1,C=1,S=0
 const long=b*b+e*e
 if(long>2){const m=Math.sqrt(long),k=m-3,g=1/(1+k*k);C=(1-k*k)*g;S=2*k*g;b/=m;e/=m}
 out[0]=C*c+S*b*s;out[1]=S*e;out[2]=S*b*c-C*s
 out[3]=C*b*s-S*c;out[4]=C*e;out[5]=C*b*c+S*s
 out[6]=e*s;out[7]=-b;out[8]=e*c
 return out
}
// Writes the words of such a frame. The way back from frameOf().
export function setFrame(a,i,m){
 const flip=m[4]<0?-1:1,b=-m[7],e=flip*Math.sqrt(Math.max(0,1-b*b))
 if(Math.abs(e)<1e-6){
   // It points straight up or down: turning and rolling are the same there.
   const l=Math.hypot(m[0],m[2])||1
   a[i+7]=m[0]/l;a[i+8]=-m[2]/l;a[i+14]=b<0?-1:1;a[i+15]=0
   return a
 }
 const l=Math.hypot(m[6],m[8])*flip,k=(m[1]/e)/(1+m[4]/e)
 a[i+7]=m[8]/l;a[i+8]=m[6]/l
 // The kernels ask the sine first whether there is anything to do: upside down it is not 0.
 if(Math.abs(k)<1e-6||!canRoll(a[i+3])){a[i+14]=e<0&&Math.abs(b)<1e-7?1e-7:b;a[i+15]=a[i+14]?e:1;return a}
 a[i+14]=(3+k)*(Math.abs(b)<1e-7?1e-7:b);a[i+15]=(3+k)*e
 return a
}
// The frame of a yaw, a pitch and a roll in radians, in the same order.
export function frameFrom(yaw,pitch=0,roll=0,out){
 const q=[0,0,0,7,1,1,1,Math.cos(yaw),Math.sin(yaw),0,0,0,0,0,Math.sin(pitch),Math.cos(pitch)],m=frameOf(pitch?q:Object.assign(q,{14:0}),0,out)
 if(!roll)return m
 const C=Math.cos(roll),S=Math.sin(roll)
 for(let k=0;k<3;k++){const x=m[k],y=m[3+k];m[k]=C*x+S*y;m[3+k]=C*y-S*x}
 return m
}
// And back: [yaw, pitch, roll].
export function anglesOf(m){
 const e=Math.hypot(m[6],m[8])
 return e<1e-6?[Math.atan2(-m[2],m[0]),m[7]<0?Math.PI/2:-Math.PI/2,0]:[Math.atan2(m[6],m[8]),Math.atan2(-m[7],e),Math.atan2(m[1],m[4])]
}
const own=new Float64Array(9),next=new Float64Array(9)
function moveCorner(a,m,x,y,z,i,j,k){
 const u=a[i],v=a[j],w=a[k]
 a[i]=m[0]*u+m[3]*v+m[6]*w+x
 a[j]=m[1]*u+m[4]*v+m[7]*w+y
 a[k]=m[2]*u+m[5]*v+m[8]*w+z
}
// Moves the solid at i of a drawing about its foot point as the frame m says and then to
// x, y, z. Triangles (20, 21 and 26) take their corners along. A solid that only turns stays
// upright, whatever the frame says.
export function moveSolid(a,i,m,x=0,y=0,z=0){
 const type=a[i+3]
 moveCorner(a,m,x,y,z,i,i+1,i+2)
 if(type===20||type===21||type===26){
   moveCorner(a,m,x,y,z,i+4,i+5,i+6)
   moveCorner(a,m,x,y,z,i+8,i+12,i+13)
   if(type===26){
     a[i+7]=spinNormal(a[i+7],m)
     a[i+14]=spinNormal(a[i+14],m)
     a[i+15]=spinNormal(a[i+15],m)
   }
   return a
 }
 if(!canRoll(type)&&type!==14&&type!==19){
   const l=Math.hypot(m[6],m[8]);if(l<1e-6)return a
   const c=a[i+7],s=a[i+8],C=m[8]/l,S=m[6]/l
   a[i+7]=c*C-s*S;a[i+8]=s*C+c*S
   return a
 }
 frameOf(a,i,own)
 for(let k=0;k<9;k+=3)for(let r=0;r<3;r++)next[k+r]=m[r]*own[k]+m[3+r]*own[k+1]+m[6+r]*own[k+2]
 return setFrame(a,i,next)
}
// Half the size of the box around it, along the axes of the world.
export function reachOf(a,i=0){
 const [w,h,l]=extents(a,i),m=frameOf(a,i,own)
 return [0,1,2].map(k=>Math.abs(m[k])*w+Math.abs(m[3+k])*h+Math.abs(m[6+k])*l)
}
const mapped=(a,i)=>a[i+3]===1&&a[i+11]===5
// The theme that names what a solid is made of: 200 and above a row of
// substance.js. A street keeps it in its fifteenth word, a mapped wall in its
// sixteenth.
export function themeOf(a,i=0){
 const type=a[i+3]
 return mapped(a,i)?200+readWall(a[i+15]).substance:type===3?a[i+14]>=200?a[i+14]:0:[2,7,9,21,22,24,25,26].includes(type)?a[i+10]:0
}
// compactBounds can promote grandchildren. The number of branch
// nodes no longer determines the number of solids. An optional
// camera traversal starts exactly where the packed solids end.
export const solidEnd=a=>a[2]||a.length

// Does any solid of a packed tree (streets.js) name what it is made of?
export function named(a){
 if(a?.[0])for(let i=a[1],end=solidEnd(a);i<end;i+=16)if(themeOf(a,i)>=200)return true
 return false
}
// A finish keeps its measured colour with a tenth word below 1, which only
// varies the tone. From 1 on the word is a linear colour of its own: square
// roots in 8 bits a channel.
export const tint=rgb=>1+rgb.reduce((k,v)=>256*k+Math.round(255*Math.sqrt(Math.max(0,Math.min(1,v)))),0)
// theme: what a pick found there. The frames and doors of a wall are painted.
export function tinted(a,i=0,theme=themeOf(a,i)){
 const own=themeOf(a,i)
 if(mapped(a,i))return theme===own?a[i+14]>=1:theme===200
 return own>=200&&a[i+3]!==3&&a[i+9]>=1
}
// The style of a mapped wall, see facadeStyles in substance.js.
export const styleOf=(a,i=0)=>mapped(a,i)?readWall(a[i+15]).style:undefined
// Bit 14 is spare above the two six-bit profiles. Mark canal
// retaining walls and timber piles for the intertidal finish.
export const MARINE=1<<14
// The twelfth word of a turned solid. axis: 0 upright, 1 across, 2 along.
// taper 1 is a cone, hole 0 a full body.
export const turned=(axis=0,taper=0,hole=0)=>axis+4*Math.round(63*taper)+256*Math.round(63*hole)
// The twelfth word of a limb: round across, between two round ends. taper: how
// much smaller the last end is than the first, 1 for a point. bulge: how far the
// way between them swells, .5 makes the middle of an even one 1.41 times as wide
// as its ends. Its half extents hold the widest place, ends included. The last
// end is the upper one, the one ahead or the one to the right.
export const limb=(axis=0,taper=0,bulge=0)=>axis+4*Math.round(63*taper)+256*Math.round(63*bulge)
// The twelfth word of a hull (25) is its row in hull.js, see hullId().
// The sixteenth word of a mapped wall (1 with the code 5): its substance, the
// style of its windows (facadeStyles in substance.js), the height of a storey
// and the width of a bay in metres, 0 for the bay of the style. Its fifteenth
// word is a colour or a tone as above, 0 for the substance's own. Word 10 is a
// number of the house from 0 to 1, word 11 the program of the rooms behind it
// plus 64 times the share of them that is lit in the evening, in sevenths.
export const wallWord=(id,style,rise,pitch=0)=>id+128*style+4096*Math.min(127,Math.round(16*rise))+524288*Math.min(31,Math.round(8*pitch))
export const readWall=w=>({substance:w%128,style:Math.floor(w/128)%32,rise:Math.floor(w/4096)%128/16,pitch:Math.floor(w/524288)/8})
// Boxes, turned solids, limbs and hulls stand in the way of people, cars and
// plants. The upright ones that are round are walked around like a post.
export const inTheWay=type=>type===7||type===22||type===24||type===25
export const roundPost=(a,i=0)=>(a[i+3]===22||a[i+3]===24)&&!(a[i+11]&3)
// Turns what a drawing has as solid number k/16 with whatever it belongs to, whose
// front points up by the angle with the cosine cl and the sine sl. That one stands at
// x, y, z and heads along c, d. What lies across it stays level.
export function pitched(out,k,cl,sl,x,y,z,c,d){
 const X=out[k]-x,Z=out[k+2]-z,v=X*d+Z*c,h=out[k+1]-y,w=v*cl-h*sl-v
 const n=sl*(out[k+7]*c+out[k+8]*d),m=Math.sqrt(1-n*n),a=out[k+14],b=out[k+15]
 out[k]+=w*d;out[k+1]=y+h*cl+v*sl;out[k+2]+=w*c
 out[k+14]=a*m-b*n;out[k+15]=b*m+a*n
}
// Lays something long that a drawing has as solid number k/16 where it lies when
// everything leans to the right of the heading c, d. Solids only turn and tilt:
// what is round about its length leans like this, whatever is not stays upright.
export function tip(out,k,cl,sl,c,d,axis=0){
 const C=out[k+7],S=out[k+8],sa=out[k+14],ca=out[k+15],up=axis?-sa:ca,flat=axis?ca:sa
 const x=flat*S,z=flat*C,across=x*c-z*d,ahead=x*d+z*c,a=across*cl+up*sl,h=up*cl-across*sl,X=a*c+ahead*d,Z=ahead*c-a*d,l=Math.hypot(X,Z)
 if(l<1e-6)return
 const m=X*S+Z*C<0?-1:1
 out[k+7]=m*Z/l;out[k+8]=m*X/l
 if(axis){out[k+14]=-h;out[k+15]=m*l}else{out[k+14]=m*l;out[k+15]=h}
}
