// How people are built and how they hold themselves. Three small programs, and
// everything that makes one person differ from the next is data:
//   bodyOf()    a body, from the measures of people who were measured (bodies.js)
//   dressed()   the solids of a body in its clothes (wardrobe.js), bone by bone
//   pose()      where the bones are, from where the hips, the feet and the hands
//               are: knees and elbows follow
// Metres and radians, in the frame of the person: u to the right, y up from the
// ground, v ahead. A bone has a frame of its own, with its origin at the joint it
// starts from and y pointing back along it, up in whoever stands.
import {openCanopy,holdingUp,duckUnder} from './umbrella.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {measures,men,women,boys,girls} from './bodies.js?v=a24778a34563'
import {agesOf,clearTransmission,outfitOf} from './wardrobe.js?v=a24778a34563'
import {solidsOf,setPart,finish} from './parts.js?v=a24778a34563'
import {turned,limb,tip,pitched,extents} from './solids.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {hullId,hulls} from './hull.js?v=a24778a34563'
import {face,faceOf,faceZone,fitBeard,locks,moves,reach,spectacles,upTo} from './faces.js?v=a24778a34563'
const {abs,min,max,sqrt,atan2,sin,cos,exp,log,floor,round,PI}=Math,hypot=(x,y,z=0)=>sqrt(x*x+y*y+z*z)
const at=Object.fromEntries(measures.map((m,i)=>[m,i])),K=men.axes.length
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const between=(list,x,k)=>{
 let i=1
 while(i<list.length-1&&list[i][0]<x)i++
 const a=list[i-1],b=list[i],f=max(0,min(1,(x-a[0])/(b[0]-a[0])))
 return a[k]+(b[k]-a[k])*f
}
// Children are not small adults. By age: how large the head is against that of an
// adult, how much of the stature is above the seat, and how wide they are for
// their size. Assumed, after general tables of growth.
const young=[[2,.86,.585,1.09],[4,.9,.565,1.03],[6,.925,.55,.99],[8,.94,.54,.97],[10,.955,.53,.96],[12,.97,.522,.95],[14,.985,.516,.95],[16,.995,.52,.97],[18,1,.523,1]]

// A body: every measure in metres, the weight in kilograms. sex: 0 a woman, 1 a
// man. Without a sex and an age both are drawn as well.
export function bodyOf(seed,given={}){
 const r=rng(floor(seed*4294967296)>>>0)
 for(let i=0;i<3;i++)r()
 // Nobody is further from the mean than two and a half spreads.
 const gauss=()=>max(-2.5,min(2.5,sqrt(-2*log(1-r()))*cos(2*PI*r())))
 const sex=given.sex??+(r()<.5),age=given.age??16+62*r()**1.25,p=sex?men:women
 const common=Array.from({length:K},gauss),b={sex,age}
 for(let i=0;i<measures.length;i++){
   let z=p.rest[i]*gauss()
   for(let k=0;k<K;k++)z+=p.axes[k][i]*common[k]
   b[measures[i]]=p.median[i]*exp(p.spread[i]*z)/1000
 }
 b.weight*=100
 if(age<18){
   const chart=sex?boys:girls,L=between(chart,age,1),M=between(chart,age,2),S=between(chart,age,3)
   const z=max(-2.4,min(2.4,(log(b.stature*1000/p.median[0])/p.spread[0])))
   const tall=M*(1+L*S*z)**(1/L)/1000,grown=b.stature,size=tall/grown
   const head=between(young,age,1),share=between(young,age,2),wide=between(young,age,3)
   const legs=(tall-share*tall)/(grown-b.sitting),trunk=share*tall/b.sitting
   for(const m of measures){
     if(/^(head|crown|face|cheeks|ear|eyes)/.test(m))b[m]*=head
     else if(/^(crotch|hip$|knee|ankle|popliteal|seatknee|seatcalf|foot)/.test(m))b[m]*=legs
     else if(/^(shoulder|nape|stature)/.test(m))b[m]=tall-(grown-b[m])*(.35*head+.65*size)
     else if(/^(sitting|eye$)/.test(m))b[m]*=trunk
     else if(m==='weight')b[m]*=size**2.3*wide
     else b[m]*=size*wide
   }
   b.stature=tall
 }
 return b
}

// The bones, and which way they are held: a link lies between two joints, a
// block has a heading and leans. rump and hem lie on the pelvis: on a seat the one
// gives way and the other rides up.
export const bones='pelvis chest head neck thighL thighR shinL shinR footL footR upperL upperR foreL foreR handL handR skirt legL legR thing rump hem tail'.split(' ')
const B=Object.fromEntries(bones.map((b,i)=>[b,i]))
// What is seen of somebody through the windows of a car, and of a bus.
const mask=list=>list.split(' ').reduce((m,b)=>m|1<<B[b],0),above='chest head neck upperL upperR foreL foreR handL handR'
// What hangs on other bones is not seen from far away.
const few=mask('chest head skirt tail legL legR')
export const upperHalf=mask(above),standingHalf=mask(above+' rump hem skirt tail thighL thighR')
// What somebody sees of themselves.
export const headless=~mask('head neck')
// How much of a person is worth drawing, from the pixels that a metre takes.
export const detailOf=m=>m<10?0:m<35?1:m<90?2:m<230?3:4
const sides=Object.fromEntries('thigh shin leg foot upper fore hand'.split(' ').map(n=>[n,[B[n+'L'],B[n+'R']]])),side=(name,k)=>sides[name][k]
// What the skeleton measures between its joints. The hip lies as high as the
// bone that one feels at the side, the shoulder a hand below its top.
export function skeletonOf(b,sole=.025){
 const hip=b.hip-.012*b.stature/1.75,knee=b.knee-.016,k=b.stature/1.75
 return {sole,hip:hip+sole,hips:.255*b.hipwide,thigh:hip-knee,shin:knee-b.ankle,ankle:b.ankle+sole,
   waist:b.crotch+.15*b.stature-hip,shoulder:b.shoulder-.04*k-(b.crotch+.15*b.stature),shoulders:b.acromia/2-.028*k,back:-.012*k,
   upper:b.upperarm-.03*k,fore:b.forearm,hand:b.hand,side:b.hipwide*.5,cuff:b.wrist/TWO,
   // How far the sole reaches ahead of the ankle and behind it.
   toe:.211*b.foot/.27,heel:.075*b.foot/.27,
   neck:b.shoulder+.012*k-(b.crotch+.15*b.stature),above:b.stature-hip,
   // above: from the hips to the top of the head. nod: from the top of the neck to
   // the middle of the head, up and ahead.
   nod:.055*k,head:b.stature-.1165*tallHead(b)-(b.shoulder+.012*k),stature:b.stature}
}
// Heads are drawn .154 wide, .2 long and .231 from the chin to the top. The
// middle of the ear is .131 below the top, the chin a tenth of a metre more.
const tallHead=b=>(b.crown+.1*(b.age<18?between(young,b.age,1):b.stature/1.75))/.231

const TWO=2*PI,HAND=8
const named=text=>text.split(' ').map(hullId)
// Rows of hull.js for a trunk, of men and children and of women, for what hangs from
// it over the hips and for skirts. The rows say how wide and how deep each is at
// which height, and dressed() finds the one that goes on where the other ends.
const trunks=[named('trunk-82 trunk-90 trunk-96 trunk-100'),named('blouse-80 blouse-88 blouse-95 blouse-100')]
const hems=named('hem-70-75 hem-70-88 hem-80-80 hem-80-92 hem-90-86 hem-90-97 hem-100-90 hem-100-100'),skirts=named('skirt-60 skirt-70 skirt-80 skirt-90')
const waists=named('hips-70 hips-80 hips-90 hips-100'),[band]=named('band'),cutsOf=new Map(hulls.map(h=>[h.id,h.cuts]))
// How far a row reaches to the side, ahead and back at a height, all as shares of its
// half extents.
function section(id,y){
 const r=[1,1,1]
 for(const [a,b,c,k] of cutsOf.get(id))if(!a||!c){const i=a?0:c>0?1:c<0?2:-1;if(i>=0)r[i]=min(r[i],(k-b*y)/abs(a||c))}
 return r
}
// The height at which it is as wide as that, on its way up.
const heightOf=(id,wide)=>cutsOf.get(id).reduce((h,[a,b,c,k])=>a&&!c&&b>0?min(h,(k-a*wide)/b):h,1)
const nearest=(list,f)=>list.reduce((p,q)=>f(q)<f(p)?q:p)
const put=(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,0,0,0,1])
// How much wider than its larger end a limb gets on its way (solids.wgsl).
function widest(taper,bulge){
 const b=-taper/2,a=1+b,belly=2*bulge,g=belly-b*b,t=max(-1,a*b/max(1e-6,g))
 return sqrt(a*a+belly+t*(2*a*b-g*t))
}
// The solids of a person: every part belongs to a bone and is there from the
// level `lo` to the level `hi`. complete: with all that is only seen from the level 2 on.
export function dressed(b,look,complete=true){
 const s=skeletonOf(b,look.feet?.sole??.012),parts=[],k=b.stature/1.75
 const add=(bone,q,lo,hi=4)=>parts.push({bone,q,lo,hi})
 // Something round along a bone from y0 down to y1, r0 wide above and r1 below:
 // a limb, or with flat ends a cuff, a leg of trousers, a skirt.
 function tube(bone,y0,y1,r0,r1,[tone,theme],{lo=0,hi=4,belly=0,flat=false,squash=1,u=0,v=0,axis=0,hole=0}={}){
   const big=max(r0,r1),small=min(r0,r1),taper=1-small/big,over=r0>r1
   const wide=flat?big:big*widest(taper,belly),end=flat?0:sqrt(squash),high=y0+r0*end,low=y1-r1*end
   const code=flat?turned(axis,taper,hole):limb(axis,taper,belly),q=[u,(high+low)/2,v,flat?22:24,wide,(high-low)/2,wide*squash,1,0,tone,theme,code,0,0,over?0:0,over?-1:1]
   if(axis===1){q[0]=(y0+y1)/2;q[1]=u}
   add(bone,q,lo,hi)
 }
 // Small things in the words of parts.js. scale: of their place and size, least: from
 // which level on they are drawn at all.
 function bits(bone,text,cover,[su,tall,sv]=[1,1,1],[y,z]=[0,0],before,least=0){
   for(const p of solidsOf(text,Object.keys(cover),before)){
     const A=[]
     if(p.role)p.id=0
     setPart(A,put,p,{x:0,y,z,yaw:0,su,tall,sv},{},[])
     for(const q of A){
       if(p.role)[q[9],q[10]]=cover[p.role]
       // Upright volumes of hair have the width and depth of the head.
       // setPart otherwise keeps both radii fixed, as for a metal post.
       if(bone===B.head&&p.role==='hair'&&p.shape==='limb'){q[4]*=su;q[6]*=sv}
       // The rim is the lens perimeter, so its ellipse must stretch
       // with both head dimensions. Keep only its thickness fixed.
       if(p.role==='frame'&&p.shape==='log'){q[4]*=su;q[6]*=tall}
       if(bone===B.head&&q[3]===9&&faceZone[p.role]){
         q[11]=faceZone[p.role]+(look.stubble&&(p.role==='jaw'||p.role==='chin')?64:0)
       }
       add(bone,q,max(least,p.level),upTo[p.role]??4)
       if(moves[p.role])parts.at(-1).move=moves[p.role]
     }
   }
 }
 const {skin,hair,top,over,bottom,feet,hat,extra}=look,shell=over??top,{apron}=extra
 const bare=[skin,297],inside=top??over
 // The trunk: chest, waist and hips, with what lies over them. The arms hang beside
 // it and make its shoulders.
 const loose=shell.loose,cloth=shell.cover,under=bottom.cover,tail=shell.long??0,skirted=bottom.skirt
 const hips=b.hipwide/2+max(.008,bottom.loose),seat=b.seatdeep/2+max(.008,bottom.loose),tucked=!over&&!!shell.tucked&&!(bottom.leg===0&&!skirted)
 // Both thighs together are as wide as the hips: each is deeper than it is wide.
 const around=b.thigh/TWO,thigh=min(around,b.hipwide/2-s.hips+.004*k),flat=min(1.3,sqrt(2*around*around-thigh*thigh)/thigh)
 // A shirt that is tucked in goes straight down into the waistband.
 const rim=tucked?0:hips+.004+.3*loose+(tail<.14?.5*(shell.flare??0):0),deep=tucked?0:max(seat,(thigh+bottom.loose)*flat+.012*k)+.004+.3*loose
 // Cloth hangs from the chest to the hips and is no narrower than a waist between
 // them. fit: how much of the way in it goes with the waist.
 const own=b.waistwide/2*(b.sex?.96:.86)+loose,broad=min(b.chestwide/2+.014*k+loose,s.shoulders+.022*k+.3*loose),fit0=shell.fit??(over?.35:.75)
 const waist=max(own,own*fit0+.49*(broad+(rim||.93*hips))*(1-fit0)),chest=max(broad,waist),thick=b.chestdeep/2+loose
 const top0=s.shoulder+.088*k+.4*loose,low=-.035*k,tall=(top0-low)/2,at0=(top0+low)/2
 // A back stays where it is: whoever is stouter is so ahead.
 const zc=s.back+.004*k+.7*max(0,thick-loose-.13*k)
 // The two pieces of a trunk meet a little above the lower edge of the upper one.
 const meet=-.015*k,Y=(meet-at0)/tall,row=nearest(trunks[b.sex||b.age<13?0:1],id=>abs(section(id,Y)[0]-waist/chest))
 const [sw,sf,sb]=section(row,Y),girth=chest*sw,flank=thick*(sf+sb)/2,mid=zc+thick*(sf-sb)/2
 // How far the trunk with its clothes reaches: hands lie on it, not in it.
 s.front=zc+thick;s.rear=thick-zc
 add(B.chest,[0,at0,zc,25,chest,tall,thick,1,0,...cloth,row,0,0,0,1],1)
 // What hangs over the hips. Its top is hidden in the trunk, and where it comes out
 // it is as wide and as deep as the trunk: a crease, no ledge.
 const drop=tucked?-.085*k:min(max(tail,-.02)*(s.thigh+s.shin),tail<.14?.13*k:.03*k),y0=s.waist+meet
 const shapes=hems.map(id=>{
   const Y=max(.25,heightOf(id,min(1,girth/rim))),[w,f,r]=section(id,Y),l=2*flank/(f+r)
   return {id,Y,h:(y0+drop)/(1+Y),w:max(girth/w,tucked?0:rim),l:max(l,tucked?0:deep),miss:abs(girth/w-rim)+max(0,l-deep)+4*max(0,deep-l)}
 }),hem=nearest(shapes,q=>q.miss)
 // Trousers around the hips, whose waistband closes around what is tucked in.
 const less=tucked?0:.004,seats=waists.map(id=>{
   const [w,f,r]=section(id,1),wide=max(hips-less,tucked?(hem.w+.003)/w:0),l=max(seat-less,tucked?(2*hem.l+.006)/(f+r):0)
   return {id,wide,l,w,z:tucked?mid-(f-r)/2*l:-.01*k,miss:tucked?abs(wide*w-hem.w)+2*(wide-hips):abs(w-.9)}
 }),trousers=nearest(seats,q=>q.miss)
 s.side=max(trousers.wide,hem.w);s.ride=max(0,drop)
 add(B.hem,[0,hem.h-drop,mid,25,hem.w,hem.h,hem.l,1,0,...cloth,hem.id,0,0,0,1],1)
 // Bands around it: a belt, stripes, the seams of a quilt, by their height over the
 // waist. Those below it go around the hips.
 for(const [y,h,out,lo=3,cover=shell.cover2] of [...shell.bands??[],...(apron?[[.02,.011,.004,2,apron.cover]]:[])]){
   const low=y<0,Y=low?(y0+y*k-hem.h+drop)/hem.h:(y+.02)/.21-1,[wide,front,back]=section(low?hem.id:row,Y),l=low?hem.l:thick
   add(low?B.hem:B.chest,[0,low?y0+y*k:at0+Y*tall,(low?mid:zc)+(front-back)/2*l,25,(low?hem.w:chest)*wide+out,h,(front+back)/2*l+out,1,0,...cover,band,0,0,0,1],lo)
 }
 // From their waistband down to where the legs part. Under something that hangs over
 // them only their lower end is seen.
 {
   const {id,wide,l,z}=trousers,top=min((b.sex?.13:.15)*k,tucked?9:.8*hem.h-drop),low=-.053*k-.5*bottom.loose
   add(B.rump,[0,(top+low)/2,z,25,wide,(top-low)/2,l,1,0,...(tail<.14?under:cloth),id,0,0,0,1],1)
   if(tucked&&bottom.belt){
     const [w,f,r]=section(id,1-.066*k/(top-low))
     add(B.rump,[0,top-.014*k,z+(f-r)/2*l,25,w*wide+.003,.019*k,(f+r)/2*l+.003,1,0,...bottom.belt,band,0,0,0,1],2)
   }
 }
 // How far the arms have to hang away from it.
 s.out=max(.06,min(.26,max((s.side+.03*k-s.shoulders)/(s.upper+.55*s.fore),(chest+.02*k-s.shoulders)/(.8*s.upper))))
 // Legs of trousers, or legs.
 // On a seat a thigh is pressed flat, and a back is shorter than in whoever stands:
 // by so much that the head is as high as in people who were measured sitting.
 const ahead=(thigh+bottom.loose)*flat;s.press=min(1,(b.clearance/2+bottom.loose)/ahead)
 s.seat=ahead*s.press-.0015*k;s.slump=max(0,s.seat+s.above-b.sitting)
 s.sag=max(0,s.seat-.053*k-.5*bottom.loose);s.ride=max(0,s.ride-s.seat)
 // A shin begins as wide as the knee and has its calf a third of the way down.
 const knee=b.lowthigh/TWO*.94,shin=b.shin/TWO,belly=max(0,min(.3,((b.calf/TWO/knee)**2-((2+shin/knee)/3)**2)/1.78)),leg=bottom.leg??1,wide=bottom.wide??.02
 const calf=bottom.hose??bare,whole=leg>.55?under:calf
 // Where a thigh goes on in the shin both are as wide and as deep.
 const L=s.thigh+s.shin,oval=1/sqrt(flat)
 for(let j=0;j<2;j++){
   const T=side('thigh',j),S=side('shin',j),foot=side('foot',j)
   // From far away a leg ends where the shoe does.
   tube(side('leg',j),-.0,-L-.9*s.ankle,thigh*.92,.045*k,whole,{hi:0})
   if(leg>.02){
     const end=min(1,leg*L/s.thigh)
     // Shorts begin inside what is around the hips.
     if(end<.98)tube(T,.03*k,-s.thigh*end,min(thigh+bottom.loose,trousers.wide-s.hips-.002),knee+(thigh-knee)*(1-end)+bottom.loose+.012,under,{lo:1,flat:true,squash:flat})
     else tube(T,-.02*k,-s.thigh,thigh+bottom.loose,(knee+bottom.loose)*oval,under,{lo:1,squash:flat})
     if(end<.98)tube(T,-s.thigh*.5,-s.thigh,thigh*.86,knee,calf,{lo:1})
   }else tube(T,-.02*k,-s.thigh,thigh,knee*oval,calf,{lo:1,squash:flat})
   const down=(leg*L-s.thigh)/s.shin
   if(down>.2)tube(S,.0,-s.shin*min(1.03,down),(knee+bottom.loose)*oval-.002,(shin+wide)*oval,under,{lo:1,flat:true,squash:flat})
   if(down<.9)tube(S,0,-s.shin,knee*(leg>.02?1:oval),shin*1.02,calf,{lo:1,belly,squash:leg>.02?1:flat})
   else if(down<1.0)tube(S,-s.shin*.7,-s.shin,shin,shin,calf,{lo:3})
   bits(foot,feet.text,feet.covers,[b.sole/.1,s.ankle/.098,b.foot/.27],undefined,undefined,1)
   if(feet.shaft)tube(S,-s.shin*(1-feet.shaft),-s.shin,shin+.022*k,shin+.016*k,feet.cover,{lo:2,flat:true})
 }
 // A skirt, the tails of a coat: from the hips to a hem that the legs can move in.
 // One half goes with the leg that is ahead and one with the leg behind. On a seat
 // it is no deeper than the thighs under it.
 s.lap=1;s.drapes=[]
 // How far a leg reaches ahead of its bone at the hip, the knee and the ankle.
 s.legs=[ahead,(knee+bottom.loose)/oval,(shin+(leg>.9?wide:0))/oval]
 // front: only that half of it, from the waist on, an apron.
 // cone: how far it stands out at its hem, from the waist on, trail: from the knee on.
 const spread=(long,flare,cover,out,front,{cone,trail}={})=>{
   const from=front?s.waist+.02*k:.012*k,w=max(hem.w,hips)+out,l=max(hem.l,seat)+out,id=nearest(skirts,id=>abs(section(id,1)[0]-w/(w+flare))),top=section(id,1)[0]
   s.lap=min(s.lap,(s.seat+.02*k)*top/l);s.drapes.push([long*L,l,l/top])
   if(cone){
     const y0=s.waist-.01*k,r0=hips*.8+out
     for(const [bone,less] of front?[[B.skirt,.004]]:[[B.skirt,0],[B.tail,.003]])tube(bone,y0,-long*L+less,r0,cone*k-less,cover,{lo:front||bone===B.tail?1:0,flat:true,squash:front?.96:.92,v:front?mid+.012*k:mid})
     return
   }
   for(const [bone,less] of front?[[B.skirt,0]]:[[B.skirt,0],[B.tail,.002]])add(bone,[0,(from-long*L)/2,front?mid+.4*l:mid,25,(front?.94:1)*w/top-less,(from+long*L)/2-less,(front?.62:1)*l/top-less,1,0,...cover,id,0,0,0,1],front||bone===B.tail?1:0)
   if(trail){const [r]=section(id,-.1);for(const bone of [B.skirt,B.tail])tube(bone,-.55*long*L,-long*L-.001,r*w/top*.99,trail*k,cover,{lo:bone===B.tail?1:0,flat:true,squash:min(1,l/w*1.1),v:mid})}
 }
 // What is worn below stays below.
 if(skirted)spread(skirted.long,tail>=.3?min(skirted.flare,.8*(shell.flare??.03)*skirted.long/tail):skirted.flare,under,tail>=.14||!tucked?-.008*k:0,false,bottom)
 if(tail>=.14)spread(tail,shell.flare??.03,cloth,0,false,shell)
 if(apron)spread(apron.long,apron.flare??.012,apron.cover,.007*k,true,apron)
 // Arms: sleeves as long as they are, the inner one a little longer, and skin.
 const biceps=b.biceps/TWO*.9,elbow=.043*k,lowarm=b.lowarm/TWO*.92,wrist=b.wrist/TWO
 const arm=s.upper+s.fore,sleeve=(shell.sleeve??1)*arm,inner=over&&top?(top.sleeve??1)*arm:0
 s.cuff=sleeve>=.94*arm?wrist+.8*(shell.sleeves??.012)+.006*k:wrist+.004*k
 // The sleeve cap turns with the upper arm. Its seam across the
 // shoulder stays on the chest, even when the elbow swings forward.
 if(sleeve>.05&&complete){
   const seam=shell.sleeves??.012
   add(B.chest,[0,s.shoulder-.011*k,s.back,9,s.shoulders+.049*k+.8*seam,.094*k+.45*seam,
     min(.9*thick,.115*k+seam),1,0,...cloth,0,0,0,0,1],2)
 }
 for(let j=0;j<2;j++){
   const U=side('upper',j),F=side('fore',j),H=side('hand',j),w=shell.sleeves??.012,cloth=shell.arms??shell.cover
   if(sleeve>.05){
     const end=min(s.upper,sleeve)
     // The top of the arm is no higher than the top of the shoulder.
     const round=max(biceps+.8*w,b.deltoids/2-s.shoulders+.5*w),from=-(round-.028*k-.2*w),short=end<s.upper-.02
     // A short one is open at its end.
     if(short){
       add(U,[0,from,0,9,round,round,round,1,0,...cloth,0,0,0,0,1],1)
       tube(U,from,-end,round,biceps+w+.006,cloth,{lo:1,flat:true})
     }else tube(U,from,-end,round,elbow+w,cloth,{lo:1})
     if(sleeve>s.upper+.03){
       const cut=min(s.fore*.985,sleeve-s.upper),last=(cut>s.fore*.8?wrist:lowarm*.92)+w*.8+.003
       tube(F,0,-cut+last,elbow+w,last,cloth,{lo:1})
       tube(F,-cut+last*1.6,-cut,last+.001,last+.001,cloth,{lo:2,flat:true})
     }
   }
   if(shell.cuff)bits(F,shell.cuff,{cloth})
   if(sleeve<s.upper-.02)tube(U,-(biceps-.02*k),-s.upper,sleeve>.05?biceps:.97*(b.deltoids/2-s.shoulders),elbow*.95,bare,{lo:1,belly:.05})
   if(inner>sleeve+.005&&inner>s.upper)tube(F,-s.fore*.8,-min(s.fore,inner-s.upper+.004),wrist+.012,wrist+.012,top.cover,{lo:3,flat:true})
   if(sleeve<arm*.93)tube(F,0,-s.fore,elbow*.96,wrist,bare,{lo:1,belly:max(0,min(.3,((lowarm/elbow/.96)**2-.82)/1.7))})
   else tube(F,-s.fore*.8,-s.fore,wrist*1.05,wrist*.98,bare,{lo:3})
   for(const [i,[q,lo,hi]] of handOf(b,extra.gloves??bare,j).entries())parts.push({bone:H,q,lo,hi,hand:i})
 }
 // The neck, down into the collar, the head and the face.
 tube(B.neck,.036*k,-(s.nod+.075*k),b.neck/TWO*.86,b.neck/TWO*1.02,bare,{lo:2,v:-.009*k,squash:.95})
 const scale=[b.headwide/.154,tallHead(b),b.headlong/.199]
 const jaw=look.stubble?[look.stubble,297]:bare,rouged=[look.flush??look.shade,297]
 const covers={crownSkin:bare,jaw,chin:jaw,cheek:rouged,ear:rouged,skin:bare,shade:[look.shade,297],lips:[look.lips,297],hair:[hair.colour,298],brow:[look.brow,298],iris:[look.iris,200+substanceId('plastic-gloss')],white:[look.white,200+substanceId('plastic-gloss')],
   flush:[look.flush??look.shade,297],lid:bare,under:[look.under??look.shade,297],lip2:[look.lips,297],lash:[look.lash??look.brow,298],pupil:finish(substanceId('plastic-gloss'),0x0b0908),deep:[look.deep??look.shade,297],almond:[look.iris,200+substanceId('plastic-gloss')],
   hair2:[hair.colour2??hair.colour,298],hair3:[hair.colour3??hair.colour,298],
   hat:hat?.cover,hat2:hat?.cover2,dark:[.4,290],visor:finish(substanceId('plastic-gloss'),0x0d1014),cloth,cloth2:inside.cover,inner:inside.cover}
 const known=Object.fromEntries(Object.entries(covers).filter(([,c])=>c))
 const features=faceOf(b,scale,look.seed)
 s.rim=extra.held?.find(q=>q.side===1&&q.rim)?.rim
 s.lip=[features.mouth*scale[1],(features.front(0,features.mouth)+.006)*scale[2]]
 const firstFace=parts.length
 bits(B.head,face(b,scale,look.seed,features),known,scale)
 if(complete){
   s.portrait={F:features,scale}
   for(let i=firstFace;i<parts.length;i++){
     const q=parts[i].q,role=q[11]&63
     parts[i].mask=q[3]!==9||role!==32
   }
 }
 if(look.beard){
   const start=parts.length
   bits(B.head,look.beard,known,scale)
   for(let i=start,end=parts.length;i<end;i++){
     const part=parts[i],q=part.q
     if(complete&&q[0]===0){
       const width=1000*q[4]/scale[0],height=1000*q[5]/scale[1]
       // Follow the fitted lips and jaw in a close portrait. Leave
       // the separate side whiskers and the tiers seen from afar.
       if(q[3]===24&&(q[11]&3)===1){
         s.portrait.moustache={width:height,height:width}
         part.mask=true
       }else if(q[3]===9||q[3]===24){
         s.portrait.beard={width,drop:max(0,height-1000*q[1]/scale[1]-116),round:q[3]===9}
         part.mask=true
       }
     }
     const other=fitBeard(features,scale,q)
     if(other){add(B.head,other,part.lo);parts.at(-1).mask=part.mask}
   }
 }
 const from=parts.length
 if(hair.text)bits(B.head,hat?.hides?hair.under??'':hair.text,known,scale)
 // Individual strands on the distant head and the loose hair.
 if(!hat?.hides)bits(B.head,locks(hair.name,look.seed??0),known,scale)
 if(complete&&!hat?.hides&&hair.text&&!['afro','curls','bald with a rim','receding'].includes(hair.name)){
   s.portrait.comb=true
   const hem=hair.hang
   if(hem)s.portrait.hem=hem
   // Keep the tail, bun and braids. Long locks and crown form one
   // continuous surface in a portrait and its old locks farther away.
   for(let i=from;i<parts.length;i++){
     const q=parts[i].q
     const knot=(hair.name==='ponytail'||hair.name==='bun')&&q[2]<-.06*scale[2]
     if(hem||hair.name==='pixie'||!knot&&q[1]>.020*scale[1])parts[i].mask=true
   }
 }
 if(hat?.text)bits(B.head,hat.text,known,scale)
 if(extra.glasses){
   // The pane pass already accounts for reflection at the two faces
   // of a lens and a small loss through the clear substrate. Store
   // the additional absorption needed for the pupil's light budget.
   const loss=1-min(1,(extra.transmission??clearTransmission)/clearTransmission)
   bits(B.head,spectacles(features,extra.glasses),{...known,frame:extra.frame,sunLens:[loss,96],clearLens:[0,96]},scale)
 }
 // How far hair and hat are higher than the head.
 s.crown=max(0,...parts.filter(p=>p.bone===B.head).map(({q})=>q[1]+extents(q)[1]))-.1165*scale[1]
 // What lies on the trunk: collars, buttons, straps, a bag on the back. It is
 // written for one that is .35 wide, .276 deep and .42 high, from .02 below the
 // waist, and lies on that wherever it says +f or +b.
 const fit=[chest/.175,tall/.21,thick/.138],place=[low+.02*fit[1],zc]
 const form=[{type:25,u:0,y:.19,v:0,w:.175,h:.21,l:.138,turn:0,tilt:0,row},
   {type:25,u:0,y:(hem.h-drop-s.waist-place[0])/fit[1],v:(mid-zc)/fit[2],w:hem.w/fit[0],h:hem.h/fit[1],l:hem.l/fit[2],turn:0,tilt:0,row:hem.id}]
 const lies=(g,text)=>bits(B.chest,(complete?text:text.replace(/^.*@[2-4].*\n?/gm,'')).replace(/=open(-high)?/g,b.sex||b.age<13?'$&':'$&-blouse'),{...known,cloth:g.cover,cloth2:g.cover2??g.cover,dark:g.dark??[.4,290],inner:g.inner??inside.cover},fit,place,form)
 for(const g of [over,top])if(g?.text&&(g===shell||g.shows))lies(g,g===shell?g.text:g.shows)
 if(apron?.text)lies(apron,apron.text)
 for(const g of extra.worn??[]){
   lies(g,g.text)
   // What hangs at the hip lies on it, however wide that is.
   if(g.hip)bits(B.rump,g.hip,{...known,cloth:g.cover,cloth2:g.cover2??g.cover},[s.side/.19,k,hem.l/.13])
 }
 // A hand that hangs is closed around what it carries.
 s.carries=[0,1].map(j=>+(extra.held??[]).some(g=>g.side===j&&g.at==='hand'&&g.name!=='cup of coffee'))
 for(const g of extra.held??[])bits(g.whole?B.thing:side('hand',g.side),g.text,{...known,cloth:g.cover,cloth2:g.cover2??g.cover},undefined,undefined,undefined,g.whole?1:2)
 // An umbrella over the head, from the hand that holds it.
 if(look.umbrella!=null){
   const steel=finish(substanceId('steel-painted'),0x2a2b2e)
   const {length,height,radius}=s.umbrella=openCanopy(k)
   add(B.thing,[0,length,0,15,radius,height,radius,1,0,look.umbrella,1,0,0,0,0,1],0)
   tube(B.thing,length+height+.012,-.05*k,.005,.005,steel,{lo:2,flat:true})
   tube(B.thing,.055*k,-.084*k,.011*k,.011*k,[.3,290],{lo:3})
   // The runner takes the load from eight spreaders. Their outer
   // ends meet the ribs at a fixed fraction of the radius.
   const hinge=length+.61*height,r=.61*radius,up=length+sqrt(1-.61*.61)*height-hinge-.003
   tube(B.thing,hinge+.01,hinge-.033,.012,.012,steel,{lo:3,flat:true})
   tube(B.thing,length+height+.015,length+height-.009,.01,.014,steel,{lo:3,flat:true})
   if(complete)for(let i=0;i<8;i++){
     const c=cos(i*PI/4),d=sin(i*PI/4),l=hypot(up,r)
     add(B.thing,[.5*r*d,hinge+.5*up,.5*r*c,22,.0022,.5*l,.0022,c,d,...steel,turned(0,0,0),0,0,r/l,up/l],4)
   }
 }
 // A body of a few pixels: trunk and head are enough.
 {
   const low=-(s.waist-.02*k)
   tube(B.chest,s.shoulder-.06*k,low,max(chest,s.shoulders+.03*k),hips*.95,cloth,{hi:0,squash:min(1,thick/chest)})
 }
 return kitOf(parts,s,b,look,complete)
}
// A hand from the wrist down, in one of six ways to hold it:
//   0 open, its palm to the thigh     1 closed around something upright, or a handle
//   2 flat on something, palm down    3 closed over a bar, palm down
//   4 a cup with the axis along v       5 an umbrella handle
// All have the same number of parts. postures.js names them.
function handOf(b,cover,j,hold=0){
 const m=j?1:-1,h=b.hand,w=b.palm/2,k=b.stature/1.75,shut=hold&1,down=hold===2||hold===3,parts=[]
 // Where a part is: towards the side of the palm, away from the wrist, towards the
 // thumb. Half its thickness, length and breadth, how much narrower one end is (the
 // further one below zero), and how far it leans: away from the thumb, or with the palm
 // down towards the palm.
 const part=(lo,hi,p,y,t,thick,long,broad,taper,lean=0)=>{
   const s=taper<0?-1:1
   parts.push([[-m*(down?t:p),-y*h,down?-p:t,24,down?broad:thick,long*h,down?thick:broad,1,0,...cover,limb(0,abs(taper),0),0,0,s*sin(lean),s*cos(lean)],lo,hi])
 }
 if(hold===5){
   // The shaft runs across the fist, from little finger to thumb.
   part(2,2,.023*k,.38,0,.027*k,.31,w,.09)
   part(3,4,0,.28,0,.016*k,.31,w*.97,.17)
   part(3,3,.045*k,.42,0,.010*k,.13,w*.86,0)
   for(let i=0;i<4;i++){
     const r=.0094*k*(i===3?.88:1)
     part(4,4,.045*k,.42,w*(.7-.46*i),r,.133,r,-.093)
   }
   part(3,4,.024*k,.287,1.02*w,.011*k,.097,.011*k,-.1,.37)
   return parts
 }
 // The cup is wider than a handle. The fingertips rest on the
 // outside of the wall. The thumb crosses the near side along u.
 if(hold===4){
   part(2,2,.002,.047/h,0,.02,.057/h,w,.08)
   part(3,4,0,.041/h,0,.014*k,.052/h,w*.97,.12)
   part(3,3,.006,.102/h,0,.011*k,.033/h,w*.92,0)
   for(let i=0;i<4;i++){
     const r=.0093*k*(i===3?.87:1)
     part(4,4,.008-.0018*i,(.099-.002*i)/h,w*(.7-.46*i),r,[.035,.038,.034,.027][i]/h,r,-.14)
   }
   parts.push([[-m*.034,-.042,.4*w,24,.0105*k,.034,.011*k,1,0,...cover,limb(1,.09,0),0,0,0,1],3,4])
   return parts
 }
 part(2,2,shut?.012*k:0,shut?.32:.5,0,(shut?.027:.017)*k,shut?.32:.5,w*.88,shut?.1:-.15)
 part(3,4,0,.28,0,.0172*k,.31,w*.97,.2)
 if(hold===1)part(3,3,.029*k,.42,0,.0105*k,.13,w*.86,0)
 else if(shut)part(3,3,.026*k,.58,0,.0105*k,.14,w*.86,0,1.2)
 else part(3,3,.003*k,.72,.004,.0118*k,.27,w*.84,-.24,down?.1:.12)
 for(let i=0;i<4;i++){
   const r=.0092*k*(i===3?.88:1),l=shut?.13:[.215,.24,.225,.18][i],t=w*(.7-.46*i),lean=down?shut?1.15+.05*i:.1:shut?0:.05+.07*i
   if(hold===1)part(4,4,.029*k,.42,t,1.08*r,l,1.08*r,0)
   else part(4,4,.004*k+(down?l*h*sin(lean):0),.53+l*cos(lean),t,r,l,r,-.12,lean)
 }
 const thumb=[[.012,.34,1.02,.17,-.43],[.036,.36,.72,.125,-.3],[.006,.31,1.18,.16,.1],[.03,.38,1.04,.14,.85]][hold]
 part(3,4,thumb[0]*k,thumb[1],thumb[2]*w,.0105*k,thumb[3],.0112*k,-.1,thumb[4])
 return parts
}
// Both hands of somebody in one of these ways, made when it is first needed.
const heldIn=(kit,hold)=>kit.hands[hold]??=Float32Array.from([0,1].flatMap(j=>handOf(kit.b,kit.look.extra.gloves??[kit.look.skin,297],j,hold)).flatMap(([q])=>q))
function kitOf(parts,s,b,look,complete){
 // Parts that stay together in the list stay together in the hierarchy.
 const order=[B.head,B.neck,B.chest,B.upperL,B.foreL,B.handL,B.upperR,B.foreR,B.handR,B.rump,B.hem,B.skirt,B.tail,B.thighL,B.shinL,B.footL,B.legL,B.thighR,B.shinR,B.footR,B.legR,B.thing]
 const rank=new Map(order.map((v,i)=>[v,i]))
 parts=parts.filter(p=>p.lo<=(complete?4:1))
 parts.sort((p,q)=>rank.get(p.bone)-rank.get(q.bone))
 // What there is from afar has the first numbers and keeps them when the rest is made.
 const list=[...parts.filter(p=>p.lo<2),...parts.filter(p=>p.lo>1)],number=new Map(list.map((p,i)=>[p,i]))
 const levels=(complete?[0,1,2,3,4]:[0,1]).map(l=>Uint8Array.from(parts.filter(p=>p.lo<=l&&p.hi>=l),p=>number.get(p)))
 const portrait=complete&&s.portrait?{...s.portrait,joint:1+list.findIndex(p=>p.mask),pieces:levels[4].filter(i=>!list[i].mask)}:null
 return {portrait,whole:complete,n:list.length,q:Float32Array.from(list.flatMap(p=>p.q)),bone:Uint8Array.from(list,p=>p.bone),hand:Int8Array.from(list,p=>p.hand==null?-1:p.hand+(p.bone===B.handR?HAND:0)),hands:[],move:Uint8Array.from(list,p=>p.move??0),levels,counts:levels.map(l=>l.length),s,b,look,
   plain:[...levels[0]].every(i=>few>>list[i].bone&1)}
}
// Collars, buttons, faces and fingers of somebody are only made when they come so close
// that one sees them.
function later(kit){
 const all=()=>{const {s,...rest}=dressed(kit.b,kit.look);return Object.assign(kit,rest)}
 for(const name of ['levels','counts'])for(const l of [2,3,4])Object.defineProperty(kit[name],l,{get:()=>all()[name][l]})
 return kit
}

// Somebody, for good: the same number always gives the same person. climate and
// role say what they put on. make: whether somebody unknown is dressed, which takes a
// moment, or left out.
const wardrobe=new Map()
export function personOf(seed,climate='mild',role='',given,make=true){
 const key=seed+climate+role
 let kit=wardrobe.get(key)
 if(!kit&&make){
   const b=bodyOf(seed,given??agesOf(role,seed,climate))
   kit=later(dressed(b,outfitOf(seed,b,climate,role),false))
   if(wardrobe.size>4096)wardrobe.clear()
   wardrobe.set(key,kit)
 }
 return kit
}

// --- how the bones lie --------------------------------------------------
// Eight numbers a bone: its origin, the cosine and sine of its heading and of how
// far it leans, and how far it is stretched ahead (a skirt over a step).
export const frames=new Float64Array(8*bones.length)
const F=frames
function block(b,x,y,z,yaw,lean,stretch=1){
 const j=8*b
 F[j]=x;F[j+1]=y;F[j+2]=z;F[j+3]=cos(yaw);F[j+4]=sin(yaw);F[j+5]=sin(lean);F[j+6]=cos(lean);F[j+7]=stretch
}
// A point of a bone.
const px=(b,u,y,v)=>{const j=8*b;return F[j]+u*F[j+3]+(y*F[j+5]+v*F[j+6])*F[j+4]}
const py=(b,u,y,v)=>{const j=8*b;return F[j+1]+y*F[j+6]-v*F[j+5]}
const pz=(b,u,y,v)=>{const j=8*b;return F[j+2]-u*F[j+4]+(y*F[j+5]+v*F[j+6])*F[j+3]}
// A link from one joint to the next. One that hangs straight has no heading of
// its own and takes the one of the body, c and d.
function link(b,ax,ay,az,bx,by,bz,c,d){
 const x=ax-bx,y=ay-by,z=az-bz,l=hypot(x,y,z)||1,j=8*b,flat=hypot(x,z)/l
 let C=c,S=d
 const w=smooth((flat-.015)/.045)
 if(w>0){
   const m=(x*d+z*c<0?-1:1)*w/(flat*l)
   C=c*(1-w)+z*m;S=d*(1-w)+x*m
   const n=hypot(C,S)||1
   C/=n;S/=n
 }
 let sa=(x*S+z*C)/l,ca=y/l
 const n=hypot(sa,ca)||1
 F[j]=ax;F[j+1]=ay;F[j+2]=az;F[j+3]=C;F[j+4]=S;F[j+5]=sa/n;F[j+6]=ca/n;F[j+7]=1
}
// A drink follows the hand up. The nearest point of the rim then
// stays on the moving lips as the wrist turns. Work back to a wrist
// target before solving the arm. The hand can turn around the cup
// while the lip remains on the near side of its circular rim.
function drinking(s,p,goal){
 const w=p.grip[1],reach=smooth(w/.84),tilt=.37*reach+.34*smooth((w-.84)/.16)
 const h=cupHand,yaw=p.chestYaw-.98+reach*(.56*(p.headYaw-p.chestYaw)-.47)
 const [U,Y,v,radius]=s.rim,C=h.c=cos(yaw),S=h.d=sin(yaw)
 const a=h.sa=-cos(tilt),b=h.ca=-sin(tilt)
 const uN=sin(p.headYaw-yaw),yN=a*cos(p.headYaw-yaw)
 const r=radius/hypot(uN,yN)
 const u=U-r*uN,y=Y-r*yN,x=y*a+v*b
 const [height,out]=s.lip
 const X=px(B.head,0,height,out)-u*C-x*S
 const top=py(B.head,0,height,out)-y*b+v*a
 const Z=pz(B.head,0,height,out)+u*S-x*C
 const arc=.042*4*reach*(1-reach)
 h.u=goal.u+reach*(X-goal.u)+arc*sin(p.chestYaw)
 h.y=goal.y+reach*(top-goal.y)
 h.v=goal.v+reach*(Z-goal.v)+arc*cos(p.chestYaw)
 return h
}
const cupHand={}

// The joint between two bones of the lengths a and b that lead from P to Q, on
// the side of the direction (x, y, z). Too far a goal is reached for in vain.
const joint=[0,0,0,0,0,0]
function bend(Px,Py,Pz,Qx,Qy,Qz,a,b,x,y,z){
 let dx=Qx-Px,dy=Qy-Py,dz=Qz-Pz,l=hypot(dx,dy,dz)||1e-9
 const far=(a+b)*.9995,near=abs(a-b)*1.02+1e-4,d=min(far,max(near,l))
 dx/=l;dy/=l;dz/=l
 const along=(a*a-b*b+d*d)/(2*d),off=sqrt(max(0,a*a-along*along)),k=x*dx+y*dy+z*dz
 x-=k*dx;y-=k*dy;z-=k*dz
 const n=off/(hypot(x,y,z)||1)
 joint[0]=Px+dx*along+x*n;joint[1]=Py+dy*along+y*n;joint[2]=Pz+dz*along+z*n
 joint[3]=Px+dx*d;joint[4]=Py+dy*d;joint[5]=Pz+dz*d
}
// Everything that a posture says. foot: where its ankle is, its heading, and how
// far its toes point down. hand: where the wrist is, or null for an arm that
// swings: how far the upper arm is ahead, how far it is away from the body, how
// far the elbow is bent. grip: how far a hand leans on from its forearm. fist: where
// the middle of each closed hand has to be, or null: the wrist is then where that
// needs it. thing: the
// upper and the lower end of what both hands hold, or null for an umbrella. slump:
// how much shorter the back is than in whoever stands.
// hold: in which of the six ways each hand is held. A flat one and one over a bar are
// level, and their grip says how far the fingers point down.
export function newPose(){return {hips:[0,0,0],slump:0,yaw:0,lean:0,chestYaw:0,chestLean:0,headYaw:0,headLean:0,knees:.04,
 foot:[{u:-.09,y:.09,v:0,yaw:-.1,lean:0},{u:.09,y:.09,v:0,yaw:.1,lean:0}],
 hand:[null,null],arm:[{ahead:0,out:.1,bend:.2},{ahead:0,out:.1,bend:.2}],elbows:[.35,-1,-.5],grip:[0,0],hold:[0,0],fist:null,upright:0,thing:null,gaze:[0,0],convergence:0,shut:0,brow:0,open:0}}
export const gripOf=j=>holding[j]
const holding=[0,0],closed=[0,0,0]
let shaft=null,rail=null,shelter=null
// far: only what somebody consists of who is drawn at the level 0 and holds nothing.
// What the face of whoever was posed last does: where the eyes look, to the right
// and up, how far they are shut, how far the brows are up, how far the mouth
// is open and the reciprocal viewing distance of a shared fixation point.
const mien=[0,0,0,0,0,0]
export function pose(s,p,far=false){
 shelter=null
 shaft=p.thing?.shaft??null
 rail=p.fist?.rail??null
 mien[0]=p.gaze?.[0]??0;mien[1]=p.gaze?.[1]??0;mien[2]=p.shut??0;mien[3]=p.brow??0;mien[4]=p.open??0;mien[5]=p.convergence??0
 const {hips:[hu,hy,hv],yaw,lean,chestYaw,chestLean,headYaw,headLean}=p,k=s.stature/1.75,waist=s.waist-p.slump-(s.umbrella?duckUnder(s,p.hand[1],hy):0)
 block(B.pelvis,hu,hy,hv,yaw,lean)
 block(B.chest,px(B.pelvis,0,waist,0),py(B.pelvis,0,waist,0),pz(B.pelvis,0,waist,0),chestYaw,chestLean)
 // The neck leans half as much ahead as the chest does.
 const nx=px(B.chest,0,s.neck,s.back+.004),ny=py(B.chest,0,s.neck,s.back+.004),nz=pz(B.chest,0,s.neck,s.back+.004)
 const half=.5*chestLean+.3*headLean+.2,cy=cos(chestYaw),sy=sin(chestYaw)
 const ax=nx+s.nod*sin(half)*sy,ay=ny+s.nod*cos(half),az=nz+s.nod*sin(half)*cy
 const rise=s.head-s.nod*.98,ahead=.012*k,ch=cos(headLean),sh=sin(headLean),cw=cos(headYaw),sw=sin(headYaw)
 block(B.head,ax+(rise*sh+ahead*ch)*sw,ay+rise*ch-ahead*sh,az+(rise*sh+ahead*ch)*cw,headYaw,headLean)
 if(!far)link(B.neck,ax,ay,az,nx,ny,nz,cy,sy)
 const c=cos(yaw),d=sin(yaw)
 for(let j=0;j<2;j++){
   const m=j?1:-1,f=p.foot[j],Hx=px(B.pelvis,m*s.hips,0,0),Hy=py(B.pelvis,m*s.hips,0,0),Hz=pz(B.pelvis,m*s.hips,0,0)
   // Knees point where the feet do, or outward for those who sit so.
   const a=.5*(yaw+f.yaw)+m*p.knees
   bend(Hx,Hy,Hz,f.u,f.y,f.v,s.thigh,s.shin,sin(a),.35,cos(a))
   const [Kx,Ky,Kz,Ax,Ay,Az]=joint
   link(side('thigh',j),Hx,Hy,Hz,Kx,Ky,Kz,c,d)
   link(side('shin',j),Kx,Ky,Kz,Ax,Ay,Az,c,d)
   link(side('leg',j),Hx,Hy,Hz,Ax,Ay,Az,c,d)
   block(side('foot',j),Ax,Ay,Az,f.yaw,f.lean)
   if(far)continue
   // The arm. Its shoulder follows the chest.
   const Sx=px(B.chest,m*s.shoulders,s.shoulder,s.back),Sy=py(B.chest,m*s.shoulders,s.shoulder,s.back),Sz=pz(B.chest,m*s.shoulders,s.shoulder,s.back)
   const cup=j===1&&s.rim&&p.hold[1]===4&&p.hand[1]
   const cover=j===1&&s.umbrella&&p.hand[1]?.cover
   if(cover)shelter=holdingUp(s,p.hand[1],F[8*B.head],F[8*B.head+1],F[8*B.head+2],Sx,Sy,Sz)
   const goal=cover?shelter:cup?drinking(s,p,p.hand[1]):p.hand[j],U=side('upper',j),R=side('fore',j),fist=goal&&p.fist?.[j]
   for(let again=fist&&!rail?4:0;again>=0;again--){
   let ex,ey,ez,wx,wy,wz
   if(goal){
     const [eu,eh,ev]=p.elbows
     if(cover){
       const e=goal.elbow
       bend(Sx,Sy,Sz,goal.u,goal.y,goal.v,s.upper,s.fore,e[0],e[1],e[2])
     }else if(cup){
       // Bias the free elbow direction towards a straight wrist.
       bend(Sx,Sy,Sz,goal.u,goal.y,goal.v,s.upper,s.fore,goal.sa*goal.d+.45*cy,goal.ca-.55,goal.sa*goal.c-.45*sy)
     }else bend(Sx,Sy,Sz,goal.u,goal.y,goal.v,s.upper,s.fore,m*eu*cy+ev*sy,eh,ev*cy-m*eu*sy)
     ;[ex,ey,ez,wx,wy,wz]=joint
   }else{
     const {ahead:t,bend:e}=p.arm[j],q=t+e
     // Let the free wrist pass round the hem. In the hip frame,
     // solve the outward swing needed by the cuff as the hand passes
     // the widest part of the garment. Held targets still drive IK.
     const reach=(Sx-hu)*d+(Sz-hv)*c+s.upper*sin(t)+s.fore*sin(q)
     const next=m*((Sx-hu)*c-(Sz-hv)*d),depth=s.side+s.cuff+.012*k
     const gap=depth*sqrt(max(0,1-(reach/(depth+.124*k))**2))-next
     const turn=.55-1.55*smooth((e-.48)/.44)
     // A straight, adducted arm is a prescribed anatomical pose.
     // Fade in the clearance over the first three degrees of swing.
     const room=smooth(p.arm[j].out/.052)*max(0,gap)/(s.upper+s.fore*.55*turn)
     const out=max(p.arm[j].out,min(.411,room*1.046)),co=cos(out),o2=out*.55,sideways=s.upper*sin(out)*m,ahead1=s.upper*co*sin(t)
     ex=Sx+sideways*cy+ahead1*sy;ey=Sy-s.upper*co*cos(t);ez=Sz-sideways*sy+ahead1*cy
     const sideways2=sin(o2)*m*turn,g=s.fore*sideways2
     const reach2=s.fore*sqrt(1-sideways2*sideways2),h=reach2*sin(q)
     wx=ex+g*cy+h*sy;wy=ey-reach2*cos(q);wz=ez-g*sy+h*cy
   }
   link(U,Sx,Sy,Sz,ex,ey,ez,cy,sy)
   link(R,ex,ey,ez,wx,wy,wz,cy,sy)
   const r=8*R,h=8*side('hand',j),g=p.grip[j],cg=cos(g),sg=sin(g)
   F[h]=wx;F[h+1]=wy;F[h+2]=wz;F[h+3]=F[r+3];F[h+4]=F[r+4]
   // Under an arm that hangs almost straight, a hand on a bar points ahead as the
   // body does, not to the side that the arm leans to.
   if(fist){
     const w=smooth((abs(F[r+5])-.1)/.35),C=F[r+3]*w+cy*(1-w),S=F[r+4]*w+sy*(1-w),n=hypot(C,S)||1
     F[h+3]=C/n;F[h+4]=S/n
   }
   holding[j]=cover?5:p.hold[j]||(goal?0:s.carries[j])
   if(cup||cover){F[h+3]=goal.c;F[h+4]=goal.d;F[h+5]=goal.sa;F[h+6]=goal.ca}
   else if(holding[j]>1){F[h+5]=F[r+5]>(fist?.5:0)?cg:-cg;F[h+6]=sg}
   else{F[h+5]=F[r+5]*cg-F[r+6]*sg;F[h+6]=F[r+6]*cg+F[r+5]*sg}
   if(shaft){
     // The wrists have already been placed by the shared handle.
     F[h+3]=shaft.c;F[h+4]=shaft.d;F[h+5]=-1;F[h+6]=0
   }
   if(rail?.j===j){F[h+3]=1;F[h+4]=0;F[h+5]=-1;F[h+6]=0}
   if(!goal&&s.carries[j]){
     // Gravity holds the handle nearly upright. Only a fraction of the
     // forearm swing reaches the bag, in the plane of the stride.
     F[h+3]=cy;F[h+4]=sy
     F[h+5]=.23*F[h+5];F[h+6]=sqrt(1-F[h+5]*F[h+5])
   }
   F[h+7]=1
   if(again){fistOf(j,closed);goal.u+=fist[0]-closed[0];goal.y+=fist[1]-closed[1];goal.v+=fist[2]-closed[2]}
   }
 }
 // A skirt hangs from the hips. Its front gives way to the leg that pushes it ahead,
 // its back to the one behind.
 {
   const a=8*B.thighL,b=8*B.thighR,up=min(-F[a+5]*(F[a+3]*c+F[a+4]*d),-F[b+5]*(F[b+3]*c+F[b+4]*d)),on=smooth((up-.6)/.2)
   if(s.drapes.length){
     const push=[0,0]
     for(const [long,deep,hem] of s.drapes)for(let j=0;j<2;j++){
       const T=8*side('thigh',j),S=8*side('shin',j),A=8*side('foot',j),at=i=>[(F[i]-hu)*d+(F[i+2]-hv)*c,hy-F[i+1]]
       let last=at(T)
       for(const [i,p] of [[1,at(S)],[2,at(A)]]){
         const f=p[1]>long?(long-last[1])/max(.01,p[1]-last[1]):1
         if(f<=0)break
         const v=last[0]+f*(p[0]-last[0]),y=max(.12,last[1]+f*(p[1]-last[1])),r=s.legs[i-1]+f*(s.legs[i]-s.legs[i-1]),room=deep+(hem-deep)*min(1,y/long)-r-.004
         push[0]=max(push[0],(v-room)/y);push[1]=max(push[1],(-v-room)/y)
         last=p
       }
     }
     // On a seat it lies on the thighs, which are ahead of the hips.
     const f=(F[a+6]+F[b+6])/2,n=hypot(up,f)
     for(let i=0;i<2;i++){
       const k=8*[B.skirt,B.tail][i],t=min(1.2,push[i])*(i?1:-1),l=hypot(1,t)
       F[k]=hu;F[k+1]=hy;F[k+2]=hv;F[k+3]=c;F[k+4]=d;F[k+5]=t/l;F[k+6]=1/l;F[k+7]=1
       if(on>0){F[k+1]+=.01*on;F[k+5]=-up/n;F[k+6]=f/n;F[k+7]=s.lap}
     }
   }
   if(far)return
   F[a+7]=F[b+7]=1+(s.press-1)*on
   block(B.rump,hu,hy-on*s.sag,hv,yaw,lean)
   block(B.hem,hu,hy+on*s.ride,hv,yaw,lean)
 }
 // What a hand holds upright, or both hold across.
 const h=8*B.handR,t=p.thing
 if(shelter){
   const {a,b,e,c,d,sa,ca}=shelter
   const l=.42*s.hand,r=.026*k,X=shelter.flat,T=shelter.roll
   const x=F[h]-l*sa*d-r*(X*c-T*ca*d),y=F[h+1]-l*ca-r*T*sa,z=F[h+2]-l*sa*c+r*(X*d+T*ca*c)
   block(B.thing,x,y,z,atan2(a,e),atan2(hypot(a,e),b))
 }else if(t)link(B.thing,t[0],t[1],t[2],t[3],t[4],t[5],c,d)
 else block(B.thing,F[h]-.07*k*F[h+5]*F[h+4],F[h+1]-.07*k*F[h+6],F[h+2]-.07*k*F[h+5]*F[h+3],chestYaw,p.upright)
}
// Where the middle of a closed hand is as the bones lie now, in the frame of the body.
export function fistOf(j,out){
 const h=8*side('hand',j)
 if(shaft){
   out[0]=F[h]-shaft.u;out[1]=F[h+1]-shaft.y;out[2]=F[h+2]-shaft.v
   return out
 }
 if(rail?.j===j){
   out[0]=F[h]-rail.u;out[1]=F[h+1];out[2]=F[h+2]-rail.v
   return out
 }
 out[0]=F[h]-.07*F[h+5]*F[h+4];out[1]=F[h+1]-.07*F[h+6];out[2]=F[h+2]-.07*F[h+5]*F[h+3]
 return out
}
// Writes the parts of one person into `out` from the solid number `n`, as the
// bones lie now, and returns the number behind them. `note` hears which part it is.
// mask: a bit for every bone that can be seen. lean: how far somebody on two wheels
// leans to the right with them. climb: how far the floor under them rises ahead.
export function setPerson(out,n,kit,level,{x,y=0,z,c,d,vx=0,vz=0,lean=0,climb=0,aperture=32},note,only=-1,mask=-1,covered=0,omit=null){
 const close=level===5,list=close?kit.portrait.pieces:kit.levels[level],{bone,hand}=kit,cl=cos(lean),sl=sin(lean),cc=cos(climb),sc=sin(climb)
 for(let i=only<0?0:only,end=only<0?list.length:only+1;i<end;i++){
   const p=only<0?list[i]:only,f=8*bone[p]
   if(!(mask>>bone[p]&1)||omit?.[p]||covered>>bone[p]&1&&hand[p]>=0)continue
   const way=hand[p]<0?0:holding[hand[p]<HAND?0:1],q=way?heldIn(kit,way):kit.q,j=16*(way?hand[p]:p)
   note?.(n,p+1)
   let u=q[j],h=q[j+1],v=q[j+2]*F[f+7]
   if(way===5&&shelter){
     const tmp=shelter.flat*u+shelter.roll*v
     v=shelter.flat*v-shelter.roll*u;u=tmp
   }
   if(shaft&&way){
     // Roll about the fore-aft direction so each fingertip follows
     // the slope of the handle. In this grip +v points up.
     const side=shaft.flat*u-shaft.rise*v
     v=shaft.rise*u+shaft.flat*v;u=side
   }
   const m=kit.move[p]
   if(m){
     // An eye turns in its place: the iris and the pupil go over the ball. Lids come
     // down, brows go up, the lower lip goes down.
     if(m===1)v+=mien[2]*reach.lid
     else if(m===6)v+=mien[2]*reach.lash
     else if(m<4){const r=m===2?reach.iris:reach.pupil,a=sin(mien[0]),b=sin(mien[1]);u+=r*a;h+=r*b;v-=r*(1-sqrt(max(0,1-a*a-b*b)))}
     else if(m===4)h+=mien[3]*reach.brow
     else h-=mien[4]*reach.lip
   }
   const C=F[f+3],S=F[f+4],sa=F[f+5],ca=F[f+6]
   const w=h*sa+v*ca,Z=F[f+2]-u*S+w*C,k=16*n++
   let X=F[f]+u*C+w*S,Y=F[f+1]+h*ca-v*sa
   if(lean){const t=X*cl+Y*sl;Y=Y*cl-X*sl;X=t}
   out[k]=x+X*c+Z*d;out[k+1]=y+Y;out[k+2]=z-X*d+Z*c;out[k+3]=q[j+3]
   out[k+4]=q[j+4];out[k+5]=q[j+5];out[k+6]=q[j+6]*F[f+7]
   const C1=C*c-S*d,S1=S*c+C*d,sp=q[j+14],cp=q[j+15]
   let C2=q[j+7],S2=q[j+8],lift=sa*cp+ca*sp,level=ca*cp-sa*sp
   if(C2<.995&&sa){
     // A part that is turned on its bone. No solid rolls, so its longer side gets
     // the direction that it has to have, and where it has turned by a quarter
     // for that, what was its breadth is its depth.
     const tall=q[j+5]>=q[j+6],a=tall?sp:cp,b=tall?cp:-sp,x=a*S2,z=b*sa+a*C2*ca,y=b*ca-a*C2*sa,r=hypot(x,z)
     if(tall&&r<.12){lift=x*S2+z*C2;level=y}
     else{
       const s=x*S2+z*C2<0&&tall?-1:1,X=s*x/r,Z=s*z/r
       if(tall&&abs(X*S2+Z*C2)<.7&&q[j+3]!==25){out[k+4]=q[j+6];out[k+6]=q[j+4]}
       C2=Z;S2=X;lift=tall?s*r:-y;level=tall?y:r
     }
     const n=hypot(lift,level);lift/=n;level/=n
   }
   out[k+7]=C1*C2-S1*S2;out[k+8]=S1*C2+C1*S2
   out[k+9]=q[j+9];out[k+10]=q[j+10];out[k+11]=q[j+11];out[k+12]=vx;out[k+13]=vz
   out[k+14]=lift;out[k+15]=level
   if(close&&q[j+3]===9&&q[j+11]===32&&q[j+10]===289){
     // A nearby face draws both eyes to the same point. Divide
     // the target ray by its forward range before subtracting the
     // signed offset of this eye, so a distant gaze has no parallax.
     const gaze=atan2(sin(mien[0])-q[j]*mien[5],cos(mien[0]))
     const u=max(1,min(511,round(448*sin(gaze))+256)),v=max(1,min(511,round(512*sin(mien[1]))+256))
     out[k+9]=kit.look.iris
     out[k+11]=-(u+512*v+262144*aperture)
   }
   if(shaft&&way)tip(out,k,shaft.flat,-shaft.rise,C1,S1)
   if(lean&&rods>>bone[p]&1)tip(out,k,cl,sl,c,d)
   if(climb)pitched(out,k,cc,sc,x,y,z,c,d)
 }
 return n
}
const rods=mask('neck thighL thighR shinL shinR upperL upperR foreL foreR legL legR')
