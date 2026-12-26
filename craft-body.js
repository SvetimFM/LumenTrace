// What a visitor sees of the craft that carries them: the rim of the basket, the nose and
// the wing, the gull before them. Drawings in the words of parts.js, set at any angle.
//   u to the right, y up from where it touches the ground, v ahead, in metres
import {solidsOf,setPart} from './parts.js?v=0e2865b371bb'
import {air} from './aircraft.js?v=0e2865b371bb'
const {cos,sin,hypot,cbrt,max,min}=Math
const each=(list,line)=>list.map(line).join('\n')
const both=text=>text+'\n'+text.replace(/^(\s*\w+(?:-\w+)?) (\S+) (.*)$/gm,(all,shape,u,rest)=>`${shape} ${-u} ${rest}`)
// A Cessna 172 from the left seat (sizes as in aircraft.js, the rest measured on its
// three-view drawing by eye): the cowling, the panel, the wing over one's head with its strut.
const plane=`box 0 1.16 2.72 .5 .24 .72 car-paint #f1f0ea
 box 0 1.405 2.7 .4 .03 .7 car-paint #f1f0ea
 box 0 1.2 2.75 .505 .05 .7 car-paint #a3262b
 ball 0 1.18 3.5 .15 .15 .2 car-paint #a3262b
 box 0 1.24 1.98 .52 .2 .02 plastic-matte #202225
 box 0 1.45 2.02 .53 .012 .12 plastic-matte #131416
 ${each([-.4,-.27,-.14],u=>each([1.35,1.215],y=>`log ${u} ${y} 1.955 .052 .01 .052 plastic-matte #08090a
 log ${u} ${y} 1.946 .046 .004 .046 plastic-matte #2e3134
 box ${u} ${y+.012} 1.941 .003 .026 .001 enamel #f4f4ee r0`))}
 box .12 1.3 1.955 .09 .07 .008 glass-tinted #0c1a26
 log -.28 1.2 1.86 .016 .1 .016 stainless-steel
 arm -.4 1.24 1.76 -.4 1.12 1.76 .014 plastic-matte #0c0d0e
 arm -.16 1.24 1.76 -.16 1.12 1.76 .014 plastic-matte #0c0d0e
 arm -.4 1.12 1.76 -.16 1.12 1.76 .014 plastic-matte #0c0d0e
 box 0 2.2 .85 .56 .05 .82 car-paint #f1f0ea
 ${both(`strut .54 1.44 2.08 .5 2.14 1.55 .02 car-paint #e6e5df
 strut .56 1.4 .55 .53 2.14 .5 .025 car-paint #e6e5df
 box .56 1.05 1.2 .02 .34 .85 car-paint #f1f0ea
 box .535 1.4 1.2 .03 .015 .85 plastic-matte #2a2c30
 strut .58 .82 1.05 2.72 2.13 1.02 .035 car-paint #f1f0ea
 box 1.85 2.22 1 1.3 .07 .76 car-paint #f1f0ea
 box 4.32 2.27 .98 1.18 .055 .62 car-paint #f1f0ea
 box 1.85 2.22 1.72 1.3 .035 .05 car-paint #a3262b
 box 4.32 2.27 1.58 1.18 .03 .04 car-paint #a3262b`)}`
// An ASK 21 class two-seater from the front seat, all glass above the elbows. The red
// thread on the canopy shows where the air comes from.
const glider=`ball 0 .52 2.75 .33 .34 1.75 plastic-gloss #f6f6f2
 box 0 .76 3.0 .19 .1 .02 plastic-matte #1b1c1f
 box 0 .87 3.03 .2 .012 .07 plastic-matte #101113
 ${each([-.1,0,.1],u=>`log ${u} .79 2.975 .042 .008 .042 plastic-matte #2e3134
 box ${u} .803 2.965 .003 .022 .001 enamel #f4f4ee`)}
 arm 0 1.12 3.35 0 1.13 3.19 .0035 wool-carpet #c81e1e
 arm 0 .9 3.42 0 1.12 3.35 .005 stainless-steel
 ${both(`arm .3 .86 1.75 .25 .86 2.95 .02 plastic-gloss #f6f6f2
 arm .25 .86 2.95 0 .84 3.6 .02 plastic-gloss #f6f6f2
 box 2.6 .84 1.35 2.3 .06 .47 plastic-gloss #f6f6f2
 box 6.7 .98 1.32 1.8 .045 .33 plastic-gloss #f6f6f2`)}`
// Wicker, leather and four poles, as every basket is made.
const basket=`box 0 .1 0 .62 .05 .76 plywood
 ${both(`box .64 .6 0 .035 .5 .8 rattan
 log .64 1.12 0 .055 .82 .055 leather-brown
 arm .62 1.1 .76 .42 2.2 .42 .022 leather-brown #6b4a2f
 arm .62 1.1 -.76 .42 2.2 -.42 .022 leather-brown #6b4a2f
 log .42 2.2 0 .02 .44 .02 stainless-steel
 arm .42 2.2 .42 1.9 5.2 1.9 .006 steel-painted #3a3d40
 arm .42 2.2 -.42 1.9 5.2 -1.9 .006 steel-painted #3a3d40
 rod .17 2.34 0 .11 .2 .11 stainless-steel o.8`)}
 ${each([.79,-.79],v=>`box 0 .6 ${v} .62 .5 .035 rattan
 bar 0 1.12 ${v} .055 .64 .055 leather-brown
 bar 0 2.2 ${v*.53} .02 .42 .02 stainless-steel`)}
 rod -.46 .5 -.58 .13 .38 .13 stainless-steel
 rod .46 .5 -.58 .13 .38 .13 stainless-steel`
const envelope=`ball 0 13.6 0 9.3 8.6 9.3 linen #d8432c
 rod 0 13.6 0 9.34 .9 9.34 linen #f2c14a`
const flame=both(`glow .17 3.05 0 .13 .62 .13 -
 tube .17 2.75 0 .07 .3 .07 -`)
// The step before the door of the capsule, 39 km up, and its two rails.
const step=`box 0 .1 .78 .42 .04 .3 aluminium #d9dbdd
 ${each([.6,.7,.8,.9,1],v=>`bar 0 .15 ${v} .008 .4 .008 rubber #26272a`)}
 ${both(`arm .5 .1 .5 .5 2.35 .42 .045 plastic-gloss #f2f2ee
 arm .5 2.35 .42 0 2.62 .4 .045 plastic-gloss #f2f2ee
 arm .47 .95 .62 .47 1.5 .58 .014 car-paint #d9a514
 arm .47 .95 .62 .47 .95 .5 .014 car-paint #d9a514
 arm .47 1.5 .58 .47 1.5 .47 .014 car-paint #d9a514
 box .82 1.2 .3 .32 1.25 .16 plastic-gloss #f2f2ee`)}`
// A herring gull from behind: white below and behind, a grey back, black tips.
const gull=`ball 0 .02 0 .065 .062 .2 linen #f7f7f4
 ball 0 .055 -.02 .058 .042 .16 linen #aeb4b9
 ball 0 .06 .2 .038 .038 .06 linen #fafaf7
 limb-v 0 .053 .275 .011 .034 .011 plastic-gloss #e2a21c >.5
 box 0 .02 -.25 .055 .006 .075 linen #fbfbf8`
const arm=`box .14 .008 .02 .15 .009 .075 linen #aab0b6
 box .14 .008 -.06 .15 .005 .014 linen #f4f4f0`
const hand=`box .13 0 .012 .14 .007 .056 linen #a7adb3
 box .125 0 -.045 .13 .004 .012 linen #f4f4f0
 box .3 0 -.004 .055 .005 .036 linen #1a1b1d`
const drawn=new Map()
const put=(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,0,0,0,1])
function solids(text){
 let A=drawn.get(text)
 if(!A){drawn.set(text,A=[]);for(const p of solidsOf(text,[]))setPart(A,put,p,{x:0,y:0,z:0,yaw:0},{},[])}
 return A
}
// Where something stands and how it is turned. pitch: nose up, roll: right side down.
export function frame(x,y,z,yaw,pitch=0,roll=0){
 const S=sin(yaw),C=cos(yaw),p=sin(pitch),q=cos(pitch),b=sin(roll),a=cos(roll),U=[-S*p,q,-C*p]
 return {o:[x,y,z],r:[C*a-U[0]*b,-U[1]*b,-S*a-U[2]*b],u:[U[0]*a+C*b,U[1]*a,U[2]*a-S*b],v:[S*q,p,C*q]}
}
const to=({r,u,v},a,b,c)=>[0,1,2].map(i=>r[i]*a+u[i]*b+v[i]*c)
// A part of it with a frame of its own, at a place of the first one: a wing at its shoulder.
export function joined(f,a,b,c,roll,turn=0){
 const g=frame(0,0,0,turn,0,roll),o=to(f,a,b,c)
 return {o:f.o.map((n,i)=>n+o[i]),r:to(f,...g.r),u:to(f,...g.u),v:to(f,...g.v)}
}
// A solid only turns and tilts. Its longest side lies exactly where it belongs, and what
// that leaves over is a twist about this side, which nobody sees on a pole or a wing.
export function placed(q,f){
 const out=q.slice(),[,,,type,w,h,l,C,S]=q,sa=q[14],ca=q[15],o=to(f,q[0],q[1],q[2]),round=type===22||type===24
 for(let i=0;i<3;i++)out[i]=f.o[i]+o[i]
 let axis=round?q[11]&3:type===7&&w>l&&w>h?1:type===7&&h>3*max(w,l)?0:2
 if(axis===1){
   // Across becomes along: the same solid, a quarter turn further.
   if(round)out[11]++
   else{out[4]=l;out[6]=w}
 }
 const [x,y,z]=axis===0?to(f,sa*S,ca,sa*C):axis===1?to(f,C,0,-S):to(f,ca*S,-sa,ca*C),flat=hypot(x,z)
 if(axis===0){
   const [X,,Z]=to(f,S,0,C),k=hypot(X,Z)||1
   if(flat<1e-4){out[7]=Z/k;out[8]=X/k;out[14]=0;out[15]=1}
   else{const m=X*x+Z*z<0?-1:1;out[7]=m*z/flat;out[8]=m*x/flat;out[14]=m*flat;out[15]=y}
 }else{
   out[7]=flat<1e-6?1:z/flat;out[8]=flat<1e-6?0:x/flat;out[14]=-y;out[15]=flat
 }
 return out
}
// The film of helium has room for what it becomes in thin air, and hangs like a drop
// before that. How wide it is when it holds as much as at the start (StratoCat: 64.6 m
// is its radius up there).
const gasAt=y=>{const r=min(64.6,64.6*cbrt(air(38969).density/air(max(0,y)).density));return {r,high:70+min(1,r/64.6)*20}}
// All solids of a craft. riding: craft, at, yaw, pitch, roll, flap (radians), beat (0 to 1),
// burning.
export function bodyOf({craft,at,yaw=0,pitch=0,roll=0,flap=0,beat=0,burning=false}){
 if(!at)return []
 const f=frame(...at,yaw,pitch,roll),set=(text,g=f)=>solids(text).map(q=>placed(q,g))
 if(craft==='plane')return set(plane)
 if(craft==='glider')return set(glider)
 if(craft==='balloon'){
   return [...set(basket),...set(envelope),...burning?set(flame):[]]
 }
 if(craft==='stratos'){
   const {r,high}=gasAt(at[1]),y=high+r
   return [...set(step),...set(`ball 0 ${y.toFixed(1)} 0 ${r.toFixed(1)} ${(r*1.02).toFixed(1)} ${r.toFixed(1)} paper #f3f5f6
 strut 0 4 0 0 ${high.toFixed(1)} 0 .05 cotton #e8e4d8`)]
 }
 if(craft==='gull'){
   // Down fast and up slowly, the hand a little behind the arm (Pennycuick 2008).
   const lift=.1+beat*.62*sin(flap),bend=-.16-beat*(.12+.42*max(0,cos(flap))),out=set(gull)
   for(const m of [1,-1]){
     const shoulder=joined(f,m*.045,.05,.06,-lift,m>0?0:Math.PI)
     const wing=m>0?shoulder:{...shoulder,v:shoulder.v.map(n=>-n)}
     const wrist=joinedWing(wing,.28,bend)
     out.push(...set(arm,wing),...set(hand,wrist))
   }
   return out
 }
 return []
}
// The outer wing hangs on the inner one. Both frames point outwards, on the left side too.
function joinedWing(g,far,bend){
 const a=cos(bend),b=sin(bend),mix=(p,q,m,n)=>p.map((k,i)=>k*m+q[i]*n)
 return {o:g.o.map((n,i)=>n+g.r[i]*far),r:mix(g.r,g.u,a,b),u:mix(g.u,g.r,a,-b),v:g.v}
}
