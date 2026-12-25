// Dogs on a lead. A breed is a row of data. One drawing and one way to go serve them all.
//   tall     height at the withers in metres, the middle of what its standard asks for
//            (fci.be: 122, 111, 166, 297, 161, 172, 101, 345, 257. That of the dachshund,
//            148, names no height, so it is assumed)
//   long     from the point of the shoulder to that of the buttock, in heights, from the
//            same standards: "slightly longer than high" is 1.06, 10 to 11 is 1.1
//   deep     from the withers to the brisket, wide: the chest, both in heights. This and
//            all that follows is estimated from the text of the standard
//   legs     how thick a leg is, neck: how long, how thick and how steep (degrees)
//   head     how long, how wide, how high, and what share of its length the muzzle has,
//            with its width and its height
//   ear      where its middle is (to the side as a share of the head, up, ahead), its
//            half sizes, how much narrower it is on top, and how it is turned
//   tail     a line of points: how high, how far ahead of the hips, how thick
//   ruff     long hair at its neck, chest and trousers
//   coats    colours of its back, of its legs with muzzle and chest, and of its head,
//            fur: a substance
//   share    how many of all dogs, home: how many times as many in that country (assumed)
import {solidsOf,setPart} from './parts.js?v=e4181a4310c5'
import {packed,roleOf} from './vehicles.js?v=e4181a4310c5'
import {finishTone} from './facts.js?v=e4181a4310c5'
import {substanceId} from './substance.js?v=e4181a4310c5'
const {abs,acos,atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},round=a=>a-2*PI*Math.round(a/(2*PI))
export const breeds=[
 {name:'labrador',tall:.555,long:1.08,deep:.5,wide:.32,legs:.041,neck:[.27,.125,44],head:[.42,.23,.22,.42,.125,.14],ear:[.98,-.01,.08,.02,.085,.055,.35,8,0],
  tail:[[.9,-.17,.055],[.74,-.36,.045],[.62,-.6,.02]],coats:['17171a 17171a 17171a','d9bd8c e2cba2 d3b482','c79a62 d2ab78 c0925a','4a2f22 4a2f22 452b1f'],fur:'felt',share:12},
 {name:'golden retriever',tall:.56,long:1.09,deep:.49,wide:.33,legs:.043,neck:[.27,.13,46],head:[.42,.23,.23,.43,.12,.135],ear:[.98,0,.08,.022,.08,.055,.3,8,0],
  tail:[[.88,-.17,.05],[.76,-.38,.055],[.66,-.64,.02]],ruff:.6,coats:['cf9a56 ddb47a c98f4b','dcb98a e8d0aa d6b07e','b8783c c98f55 b27236'],fur:'hair',share:8},
 {name:'german shepherd',tall:.6,long:1.13,deep:.47,wide:.29,legs:.04,neck:[.3,.12,46],head:[.42,.21,.2,.47,.105,.12],ear:[.52,.15,.06,.024,.085,.045,.86,0,6],
  tail:[[.86,-.17,.05],[.64,-.33,.055],[.42,-.42,.05],[.33,-.52,.02]],ruff:.35,coats:['1d1a18 b98a54 5a4430','26211d a67a4a 6a4f35'],fur:'hair',share:6},
 {name:'border collie',tall:.52,long:1.1,deep:.47,wide:.3,legs:.038,neck:[.29,.12,42],head:[.41,.21,.2,.44,.1,.115],ear:[.62,.12,.05,.024,.06,.045,.7,14,10],
  tail:[[.84,-.17,.045],[.62,-.34,.055],[.42,-.42,.055],[.4,-.56,.02]],ruff:.8,coats:['18181b e6e4de 1a1a1d','18181b e6e4de 1a1a1d','5a3826 e6e0d6 5a3826'],fur:'hair',share:6},
 {name:'beagle',tall:.365,long:1.08,deep:.52,wide:.36,legs:.05,neck:[.28,.13,50],head:[.5,.25,.24,.43,.14,.155],ear:[1,-.05,.1,.02,.13,.075,.3,6,0],
  tail:[[.9,-.16,.045],[1.08,-.27,.04],[1.27,-.31,.022]],coats:['2a2320 e8e2d6 a9743f','a9743f ece6da b07c46'],fur:'felt',share:7},
 {name:'poodle',tall:.4,long:1.04,deep:.45,wide:.34,legs:.06,neck:[.36,.14,64],head:[.46,.26,.29,.46,.1,.11],ear:[1,-.05,.08,.04,.14,.08,.2,6,0],
  tail:[[.92,-.15,.05],[1.12,-.2,.07],[1.22,-.22,.06]],ruff:.5,coats:['e9e3d6 e9e3d6 e9e3d6','1a1a1c 1a1a1c 1a1a1c','a36a42 ab744c a36a42','8b8a8a 949393 8b8a8a'],fur:'hair',share:8},
 {name:'french bulldog',tall:.3,long:1.07,deep:.57,wide:.52,legs:.072,neck:[.2,.2,42],head:[.46,.42,.38,.24,.3,.24],ear:[.55,.25,.05,.05,.13,.075,.45,0,4],
  tail:[[.82,-.18,.045],[.76,-.24,.035]],coats:['c8a071 cba67b c49a69','2a2724 332f2b 282522','e6dfd3 e8e2d8 3a342f','8d8a88 95928f 8d8a88'],fur:'felt',share:12},
 {name:'jack russell',tall:.28,long:1.15,deep:.5,wide:.36,legs:.055,neck:[.3,.13,52],head:[.52,.27,.25,.42,.145,.155],ear:[.9,.08,.09,.022,.07,.06,.3,16,14],
  tail:[[.92,-.17,.05],[1.12,-.24,.045],[1.22,-.25,.03]],coats:['ece7dc ece7dc a56f3e','ece7dc ece7dc 2a2522'],fur:'felt',share:10},
 {name:'dachshund',tall:.22,long:1.75,deep:.65,wide:.46,legs:.075,neck:[.42,.17,48],head:[.7,.3,.29,.48,.165,.18],ear:[1,-.05,.12,.028,.17,.11,.25,6,0],
  tail:[[.92,-.18,.06],[.84,-.5,.045],[.8,-.86,.02]],coats:['8a4a26 935430 8a4a26','1c1a1a a8703c 1f1c1b'],fur:'felt',share:7},
 {name:'shiba',tall:.38,long:1.1,deep:.48,wide:.37,legs:.05,neck:[.24,.15,50],head:[.44,.29,.26,.4,.13,.135],ear:[.56,.15,.05,.03,.075,.05,.84,0,14],
  tail:[[.94,-.17,.06],[1.14,-.2,.075],[1.24,-.06,.075],[1.12,.06,.05]],coats:['c4793a ecdcc2 c4793a','c4793a ecdcc2 c4793a','201c1a c79a68 26211e'],fur:'hair',share:4,home:{jp:7}},
].map(asBreed)
// The shoulders are so far ahead of the hips. The solver has a body for each end.
export function asBreed(q,id){
 const base=(q.long-.34)*q.tall
 return {...q,id,base,ahead:base,radius:.05+.19*q.tall,own:.07+.22*q.tall,pet:true}
}
export function breedOf(seed,country){
 const share=q=>q.share*(q.home?.[country]??1)
 let k=seed*719.3%1*breeds.reduce((n,q)=>n+share(q),0)
 return breeds.find(q=>(k-=share(q))<0)??breeds[0]
}

// --- the drawing ----------------------------------------------------------
// Joints of a dog that stands, in heights at the withers: y and v. Its hips are at v 0,
// and its hind feet a little behind them.
const TOE=-.11
function jointsOf({long,deep}){
 const b=long-.34,elbow=1-deep+.03,hip=.5+.47*elbow
 return {b,elbow:[elbow,b-.03],pivot:[elbow+.28,b-.05],wrist:[.34*elbow,b],toeF:[0,b+.035],hip:[hip,0],knee:[.62*hip,.12],hock:[.31*hip,-.17],toeH:[0,TOE]}
}
const names=['trunk','neck','head','tail',...['LH','LF','RH','RF'].flatMap(l=>['upper','lower','cannon','paw','whole'].map(p=>p+l))]
export const dogBones=Object.fromEntries(names.map((n,i)=>[n,i]))
const SIZE=5
// Every block hangs on one bone. The text draws the dog as it stands.
function drawing(r){
 const J=jointsOf(r),{b}=J,{deep,wide,legs:l,neck:[N,thick,steep],head:[hl,hw,hh,snout,mw,mh],ear,tail,ruff=0}=r
 const low=1-deep,a=steep*PI/180,ny=1-deep*.34,nv=b+.01,hy=ny+N*sin(a),hv=nv+N*cos(a),u=wide*.34,over=1+.12*ruff
 // Round ends have their middle on the joints, so that two pieces share a ball.
 const line=(p,q,r0,r1,role,more='')=>{
   const n=hypot(...p.map((v,i)=>q[i]-v)),far=(a,b,r)=>a.map((v,i)=>v+(v-b[i])*r/n)
   return `arm ${far(p,q,r0).join(' ')} ${far(q,p,r1).join(' ')} ${r0} ${role} >${max(0,1-r1/r0).toFixed(3)} ${more}`
 }
 const along=(p,q,w,l,t,role,more='')=>{const h=hypot(p[1]-q[1],p[2]-q[2])/2;return `limb ${p[0]} ${(p[1]+q[1])/2} ${(p[2]+q[2])/2} ${w} ${h+l*.6} ${l} ${role} >${t} t${180/PI*atan2(q[2]-p[2],q[1]-p[1])} ${more}`}
 const blocks=[
  {bone:'trunk',at:[J.hip[0],0],text:`limb-v 0 ${1-deep*.49} ${b-.17} ${wide/2*over} .34 ${deep*.49} paint >.3 b.3 r180
   limb-v 0 ${1-deep*.36} ${b*.32} ${wide*.4*over} ${b*.4+.14} ${deep*.32} paint
   ball 0 ${.985-deep*.36} -.01 ${wide*.43*over} ${deep*.36} .185 paint
   limb-v 0 ${low+deep*.17} ${b*.74} ${wide*.33} ${b*.28+.04} ${deep*.15} paint2 t-6 @2
   ball 0 ${1-deep*.58} ${b+.07} ${wide*.38*over} ${deep*.35} ${.1+.05*ruff} paint2 @2
   ${ruff>.4?`ball 0 ${1-deep*.28} ${b+.08} ${wide*.52} ${.2+.04*ruff} ${.12+.05*ruff} paint2 @2`:''}`},
  {bone:'neck',at:[ny,nv],text:`${line([0,ny,nv],[0,hy,hv],thick*over,thick*.76,'paint')}
   ${line([0,ny-.07,nv+.05],[0,hy-.05,hv],thick*.8*over,thick*.62,'paint2','@2')}
   strut 0 ${ny+.5*N*sin(a)} ${nv+.5*N*cos(a)} 0 ${ny+.62*N*sin(a)} ${nv+.62*N*cos(a)} ${thick*over*.96} leather-black #7a2430 @2`},
  {bone:'head',at:[hy,hv],text:`ball 0 ${hy+.02} ${hv+hl*(1-snout)*.4} ${hw/2} ${hh/2} ${hl*(1-snout)*.62} paint3
   limb-v 0 ${hy-.025} ${hv+hl*(1-snout*.66)} ${mw/2} ${hl*snout*.66} ${mh/2} paint2 >.24
   ball 0 ${hy-.025+mh*.2} ${hv+hl-.014} ${mw*.2} ${mw*.17} .02 rubber #0c0c0d @2
   ball ${hw*.33} ${hy+hh*.2} ${hv+hl*(1-snout)*.86} .017 .017 .014 plastic-gloss #0e0b09 | @2
   limb-v 0 ${hy-.025-mh*.36} ${hv+hl*(1-snout*.72)} ${mw*.38} ${hl*snout*.55} ${mh*.2} paint2 @4
   limb ${ear[0]*hw/2} ${hy+ear[1]} ${hv+ear[2]} ${ear.slice(3,6).join(' ')} paint3 >${ear[6]} r${ear[7]} t${-ear[8]} | @1`},
  {bone:'tail',at:tail[0],text:tail.slice(1).map((q,i)=>line([0,tail[i][0],tail[i][1]],[0,q[0],q[1]],tail[i][2],min(tail[i][2],q[2]),i&&i===tail.length-2?'paint2':'paint',i?'@1':'')).join('\n')},
 ]
 for(const [side,s] of [['L',-1],['R',1]]){
   const U=s*u,at=([y,v])=>[U,y,v],[fe,fp,fw,ft,hh2,hk,ho,ht]=[J.elbow,J.pivot,J.wrist,J.toeF,J.hip,J.knee,J.hock,J.toeH]
   blocks.push(
    {bone:'upper'+side+'F',at:fp,text:along([U*.86,fp[0]+.03,fp[1]],[U*.98,fe[0],fe[1]],wide*.18,.115,.45,'paint')+' @1'},
    {bone:'lower'+side+'F',at:fe,text:line(at(fe),at(fw),l*1.35*over,l*.86,'paint2','@2')},
    {bone:'cannon'+side+'F',at:fw,text:line(at(fw),[U,l*.9,ft[1]-.03],l*.88,l*.78,'paint2','@2')},
    {bone:'paw'+side+'F',at:ft,text:`limb-v ${U} ${l*.8} ${ft[1]} ${l*1.08} ${l*1.65} ${l*.8} paint2 @2`},
    {bone:'whole'+side+'F',at:fp,text:line(at(fp),[U,l,ft[1]-.02],l*1.5,l,'paint2','@-2')},
    {bone:'upper'+side+'H',at:hh2,text:along([U*.9,hh2[0]+.02,hh2[1]],at(hk),wide*.2,.135,.38,'paint')},
    {bone:'lower'+side+'H',at:hk,text:line(at(hk),at(ho),l*1.6*over,l*.75,ruff>.4?'paint':'paint2','@2')},
    {bone:'cannon'+side+'H',at:ho,text:line(at(ho),[U,l*.9,ht[1]-.03],l*.8,l*.72,'paint2','@2')},
    {bone:'paw'+side+'H',at:ht,text:`limb-v ${U} ${l*.76} ${ht[1]} ${l} ${l*1.55} ${l*.76} paint2 @2`},
    {bone:'whole'+side+'H',at:hk,text:line(at(hk),[U,l,ht[1]-.02],l*1.5,l*.9,'paint2','@-2')})
 }
 return blocks
}
const templates=[],put=(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,0,0,0,1])
// The solids of a breed, in the shape that vehicles.js writes: a bone takes the place
// of an axle.
export function dogOf(id,make=true){
 if(templates[id]||!make)return templates[id]
 const row=breeds[id],k=row.tall,list=[],axles=[],fur=substanceId(row.fur)
 for(const {bone,at,text} of drawing(row)){
   axles.push({at:[0,at[0]*k,at[1]*k],bone:dogBones[bone],r:1,steer:0,rise:0})
   for(const p of solidsOf(text,['paint','paint2','paint3'])){
     const A=[]
     if(p.role)p.id=fur
     p.y-=at[0];p.v-=at[1]
     for(const n of ['u','y','v','w','h','l'])p[n]*=k
     setPart(A,put,p,{x:0,y:0,z:0,yaw:0},{},[])
     for(const q of A)list.push({q,level:p.level,job:roleOf(p.role),axle:axles.length-1,section:0,side:0})
   }
 }
 return templates[id]={row,...packed(list,axles),axles,hinges:[],lights:[0,0]}
}
export const coatOf=(row,seed)=>row.coats[floor(seed*431.9%1*row.coats.length)].split(' ').map(c=>finishTone(parseInt(c,16),substanceId(row.fur)))

// --- how they go ----------------------------------------------------------
// Dogs of 22 kg that walk at 1 m/s take .74 m for all four feet, and each fore foot is
// down for .63 of that time, each hind foot for .60. Those of 6.5 kg trot at that speed,
// with .45 m, .47 and .41 (Kano et al. 2016, BMC Vet Res 12:2). Collies walk at 1.32 m/s
// with .55 and .50 and trot at 2.32 with .42 and .35 (Carr et al. 2015, PLoS ONE
// 10:e0145396). So what they do follows from the speed for their size, as it does in
// other animals (Alexander and Jayes 1983). In a walk a fore foot comes down a quarter
// of the time after the hind foot of its side, in a trot with the one across
// (Catavitello et al. 2015, PLoS ONE 10:e0133936).
const G=9.81,froude=(v,h)=>v*v/(G*h),trots=f=>smooth((f-.33)/.07)
export const strideOf=(v,h)=>2.4*h*max(.01,froude(v,h))**.34
// How long after its hind foot the fore foot of a side comes down in a dog that goes at
// this speed.
export const lagOfFeet=(v,h)=>.25+.25*trots(froude(v,h))
// The share of the time that a foot is down. fore: 1 for a fore foot.
export function downOf(v,h,fore){
 const f=min(1.2,froude(v,h)),t=trots(f)
 return (1-t)*(.71-.46*f)+t*(.49-.065*f)-(fore?0:.04+.024*t)+.1*smooth(1-v/.5)
}
// Feet in the order left hind, left fore, right hind, right fore.
const after=(i,lag)=>(i>1?.5:0)+(i&1?lag:0),slots=[9,11,13,16],frac=x=>x-floor(x)
// Where foot i of a dog comes down whose hips are at x, z then, or `left` metres before.
const land=[0,0]
function landing(row,i,x,z,a,v,left){
 const h=row.tall,fore=i&1,far=v*v/2,on=(fore?row.base+.035*h:TOE*h)+min(far,left)+min(far,(fore?.5:.6)*downOf(v,h,fore)*strideOf(v,h)),m=(i>1?1:-1)*row.wide*.34*h
 land[0]=x+on*sin(a)+m*cos(a);land[1]=z+on*cos(a)-m*sin(a)
}
export function startDog(data,j,seed,x,z,a,v,row,lag){
 const phase=1+seed*7919%1,L=strideOf(v,row.tall)
 for(let i=0;i<4;i++){
   const back=frac(phase-after(i,lag))*(v<.1?0:L)
   landing(row,i,x-back*sin(a),z-back*cos(a),a,v,0)
   data[j+slots[i]]=land[0];data[j+slots[i]+1]=land[1]
 }
 data[j+8]=phase;data[j+15]=a
}
// From the state `old` to `data`, in which the solver has already written where the hips
// are now. aim: from there to the shoulders.
export function goOn(data,j,old,row,lag,aim,dt){
 const h=row.tall,x0=old[j+1],z0=old[j+2],a0=old[j+15],x=data[j+1],z=data[j+2],a=a0+round(aim-a0),way=hypot(x-x0,z-z0),v=way/dt
 const s0=old[j+4],s=s0+max(-4*dt,min(4*dt,v-s0)),from=old[j+8]
 for(let i=8;i<18;i++)data[j+i]=old[j+i]
 let to=from+way/strideOf((s0+s)/2,h)
 if(v<.1){
   // Standing: finish the step, and put feet back that are far from their place.
   let far=0
   for(let i=0;i<4;i++){landing(row,i,x,z,a,0,0);far=max(far,hypot(old[j+slots[i]]-land[0],old[j+slots[i]+1]-land[1]))}
   const up=p=>[0,1,2,3].some(i=>frac(p-after(i,lag))>=downOf(0,h,i&1))
   let gap=0
   while(gap<1&&up(from+gap))gap+=.01
   to=from+(far>.13*h?1.5*dt:min(gap,1.5*dt))
 }
 to=Math.fround(to)
 for(let i=0;i<4;i++){
   const t=after(i,lag),n=floor(to-t)
   if(n<=floor(from-t))continue
   const f=(n+t-from)/(to-from)
   landing(row,i,x0+f*(x-x0),z0+f*(z-z0),a0+f*(a-a0),s0+f*(s-s0),0)
   data[j+slots[i]]=land[0];data[j+slots[i]+1]=land[1]
 }
 data[j+4]=s;data[j+8]=to;data[j+15]=a
}
// How far behind or ahead of its hip a hind foot may stand, in heights of the dog.
const legOf=({hip:A,knee:E,hock:C,toeH:T})=>hypot(A[0]-E[0],A[1]-E[1])+hypot(E[0]-C[0],E[1]-C[1])+hypot(C[0]-T[0],C[1]-T[1])
function stretch(row){
 const J=row.joints??=jointsOf(row)
 return row.stretch??=.93*sqrt((.99*legOf(J))**2-J.hip[0]**2)
}
// Between two ticks, f of the way from the first to the second: every foot stands on its
// print or is on the way to the next one.
export const newTrot=()=>({phase:0,pace:0,heading:0,x:0,z:0,feet:[0,1,2,3].map(()=>({s:-1,x:0,z:0,X:0,Z:0}))})
export function dogAt(out,p,q,j,f,row,lag){
 const h=row.tall,lerp=i=>p[j+i]+f*(q[j+i]-p[j+i]),from=p[j+8],phase=lerp(8),v=lerp(4),a=lerp(15),x=lerp(1),z=lerp(2)
 out.phase=phase;out.pace=v;out.heading=a;out.x=x;out.z=z
 for(let i=0;i<4;i++){
   const t=after(i,lag),down=downOf(v,h,i&1),struck=floor(phase-t)>floor(from-t)||f===1,k=j+slots[i],s=struck?q:p,u=frac(phase-t),o=out.feet[i]
   o.x=o.X=s[k];o.z=o.Z=s[k+1];o.s=-1
   // Who slows down is down for a larger share of a stride that began as a long one, and
   // who is pulled back has the feet ahead: a foot comes up when its leg is stretched.
   const L=strideOf(v,h),off=(x-o.x)*sin(a)+(z-o.z)*cos(a)+(i&1?row.base:0),over=(abs(off)-(i&1?.55:stretch(row))*h)/L,lifts=over>0?min(down,u-over):down
   if(u<=lifts)continue
   landing(row,i,x,z,a,v,(1-u)*L)
   o.s=(u-lifts)/(1-lifts);o.X=land[0];o.Z=land[1]
 }
 return out
}

// --- from the state to a posture -------------------------------------------
// For every bone: how high, how far ahead of the hips, how far it leans ahead, how far
// it is turned to the right, and how far it is off to the right.
export const newDog=()=>({bones:new Float64Array(SIZE*names.length),collar:[0,0,0]})
const joint=[0,0]
// The joint between two bones of the lengths a and b that lead from p to q, bent to the
// side of `way`.
function bend(py,pv,qy,qv,a,b,way){
 const dy=qy-py,dv=qv-pv,d=max(1e-6,min(a+b-1e-6,hypot(dy,dv))),e=(a*a-b*b+d*d)/(2*d),o=way*sqrt(max(0,a*a-e*e)),l=hypot(dy,dv)||1
 joint[0]=py+(dy*e-dv*o)/l;joint[1]=pv+(dv*e+dy*o)/l
}
export function dogPose(p,row,w,ground,time,seed){
 const B=p.bones,k=row.tall,J=row.joints??=jointsOf(row),c=cos(w.heading),d=sin(w.heading),{x,z,phase,pace}=w,lively=smooth(pace/.5),brisk=smooth((froude(pace,k)-.5)/.6)
 const set=(n,y,v,lean=0,turn=0,off=0)=>{const i=SIZE*dogBones[n];B[i]=y;B[i+1]=v;B[i+2]=lean;B[i+3]=turn;B[i+4]=off}
 const paws=[0,0,0,0],lean=(from,to,y0,v0,y1,v1)=>atan2(v0-v1,y0-y1)-atan2(from[1]-to[1],from[0]-to[0])
 const place=w.feet.map((f,i)=>{
   // Who is fast pulls the foot off the ground, so that it does not stay behind.
   const e=f.s<0?0:smooth(f.s)*(1-brisk)+(1-(1-f.s)**1.6)*brisk,X=f.x+e*(f.X-f.x)-x,Z=f.z+e*(f.Z-f.z)-z,y0=ground(f.x,f.z),y1=f.s<0?y0:ground(f.X,f.Z),y=y0+e*(y1-y0)
   paws[i]=y
   return {v:X*d+Z*c,u:X*c-Z*d-(i>1?1:-1)*row.wide*.34*k,y:y+(f.s<0?0:sin(PI*f.s)*((i&1?.12:.08)*k*lively+.03*k+.5*abs(y1-y0)))}
 })
 // The trunk rides on its feet, the shoulders on the fore ones. On a slope the hips sink
 // as far as a hind foot that stands far away asks for.
 const whole=.985*legOf(J)*k,sinks=max(0,...[0,2].map(i=>w.feet[i].s<0?(paws[0]+paws[2])/2+J.hip[0]*k-place[i].y-sqrt(max(0,whole*whole-place[i].v**2)):0))
 const bob=.012*k*lively*cos(4*PI*phase),rear=(paws[0]+paws[2])/2-sinks+bob-.012*k*lively,front=(paws[1]+paws[3])/2+bob-.012*k*lively,pitch=-atan2(front-rear,row.base),cp=cos(pitch),sp=sin(pitch)
 const body=([y,v])=>{const h=(y-J.hip[0])*k;v*=k;return [rear+J.hip[0]*k+h*cp-v*sp,h*sp+v*cp]}
 set('trunk',...body(J.hip),pitch)
 const [ny,nv]=[1-row.deep*.34,J.b+.01],steep=row.neck[2]*PI/180
 // Now and then somebody who stands smells at the ground.
 const nose=smooth(3*sin(time*.31+seed*57)-1.7)*(1-lively),look=(1-nose)*(.45*sin(time*.23+seed*91)*sin(time*.41+seed*31))*(1-.6*lively)
 const nod=pitch+.12*lively+.035*lively*sin(4*PI*phase)+nose*(steep+1.15),tip=nod*.35+nose*.35+.05*sin(time*.5+seed*20)
 const [y1,v1]=body([ny,nv]),a=PI/2-steep+nod,l=row.neck[0]*k
 set('neck',y1,v1,nod,.4*look)
 // The head sits on the end of the neck, wherever that is.
 const f=l*sin(a)
 set('head',y1+l*cos(a),v1+f*cos(.4*look),tip,look,f*sin(.4*look))
 p.collar[0]=y1+.62*l*cos(a);p.collar[1]=v1+.62*f;p.collar[2]=.25*f*look
 const [ty,tv]=body(row.tail[0])
 set('tail',ty,tv,pitch+.06*lively*sin(4*PI*phase+1),(.12+.3*smooth(sin(time*.37+seed*13)))*sin(time*(7+3*seed)))
 for(let i=0;i<4;i++){
   const {u,y}=place[i],s=w.feet[i].s,up=s<0?0:sin(PI*s),leg='LLRR'[i]+'HFHF'[i],fore=i&1
   const [A,E,C,T]=fore?[J.pivot,J.elbow,J.wrist,J.toeF]:[J.hip,J.knee,J.hock,J.toeH],[ay,av]=body(A)
   // A hind foot in the air comes along with the hip as soon as the leg is stretched.
   const far=fore||s<0?Infinity:sqrt(max(0,whole*whole-(ay-y)**2)),v=max(av-far,min(av+far,place[i].v))
   const long=hypot(A[0]-E[0],A[1]-E[1])*k,fine=hypot(E[0]-C[0],E[1]-C[1])*k,last=hypot(C[0]-T[0],C[1]-T[1])*k,own=atan2(C[1]-T[1],C[0]-T[0])
   // How far the foot is behind its place, as an angle about the shoulder or the hip.
   const back=atan2(av-(v-(T[1]-A[1])*k),ay-y),rise=min(1,up*lively*1.2)
   const m=own+(fore?1.3*back+1.35*rise:back>0?1.7*back+.8*rise:1.1*back+.8*rise),cy=y+last*cos(m),cv=v+last*sin(m)
   // The shoulder blade glides along the ribs and the upper arm with it, so there is
   // always enough of a fore leg.
   const reach=hypot(cy-ay,cv-av),upper=fore?max(long,reach-.995*fine):long,glides=1-long/upper
   bend(ay,av,cy,cv,upper,fine,fore?1:-1)
   const [ey,ev]=joint
   set('upper'+leg,ay+glides*(ey-ay),av+glides*(ev-av),lean(A,E,ay,av,ey,ev),0,.25*u)
   set('lower'+leg,ey,ev,lean(E,C,ey,ev,cy,cv),0,.65*u)
   set('cannon'+leg,cy,cv,m-own,0,u)
   set('paw'+leg,y,v,s<0?0:.8*rise*(fore?1:.7),0,u)
   const K=fore?A:E,[ky,kv]=fore?[ay,av]:[ey,ev]
   set('whole'+leg,ky,kv,lean(K,T,ky,kv,y,v),0,.6*u)
 }
 return p
}
// A lead from the hand at P to the collar at Q, both in the frame of the drawing, in n
// pieces. Whoever holds it takes up most of the slack. Calls add(point, point) for each.
export function lead(P,Q,n,add){
 const far=hypot(P[0]-Q[0],P[1]-Q[1],P[2]-Q[2]),sag=sqrt(.375*far*(.05*far+.02))
 const at=t=>[P[0]+t*(Q[0]-P[0]),P[1]+t*(Q[1]-P[1])-4*sag*t*(1-t),P[2]+t*(Q[2]-P[2])]
 for(let i=0;i<n;i++)add(at(i/n),at((i+1)/n))
}
