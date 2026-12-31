// How somebody holds themselves who does not walk: at the wheel, on a saddle, on a
// bench, behind a counter. Each is a row of data, for somebody 1.75 m tall, and
// people.js bends knees and elbows to it. Metres and radians in the frame of the
// person: u to the right, y up, v ahead.
import {doneIn} from './bygone-dress.js?v=a24778a34563'
import {every,busy} from './sipping.js?v=a24778a34563'
import {stroke} from './rowing.js?v=a24778a34563'
const {abs,min,max,sin,cos,asin,sqrt,floor,PI}=Math
// The ways to hold a hand: open, closed around something upright or a handle, flat on
// something, closed over a bar, wrapped around a cup.
export const holds={open:0,round:1,flat:2,over:3,cup:4}
// What the hands do. From the waist, along the trunk: how far out, up and ahead the
// wrist is, how far the hand bends on from the arm. `lap` ones are taken from the
// hips and do not lean with the trunk. A hand that is not named hangs. Whoever is
// deeper from front to back than .15, or wider at the hips than .19 (`beside`), has
// the hands so much further out.
//   head     how far one looks down, wave: how far a hand goes to and fro, every so
//            many seconds, busy: for which share of them, still: the hand that does
//            not (0 left), elbow: where to it points, thing: the upper and the lower end
//            of what both hold, hold: how the left and the right hand are held
const both=(u,y,v,more)=>({left:[-u,y,v],right:[u,y,v],...more})
export const gestures={
 rests:{},
 lap:both(.1,.1,.27,{lap:true,grip:.06,head:.12,hold:'flat flat'}),
 knees:both(.13,.1,.36,{lap:true,grip:.3,head:.06,hold:'flat flat'}),
 table:both(.15,.26,.36,{lap:true,grip:0,head:.08,hold:'flat flat'}),
 folded:{left:[.05,.095,.205],right:[-.06,.135,.165],grip:.05,head:.02,elbow:[1,-1,.35]},
 pockets:both(.185,-.1,.06,{grip:.1,head:.05,beside:true,hold:'round round'}),
 behind:{left:[-.04,-.06,-.17],right:[.05,-.03,-.19],grip:0,head:.02,back:true},
 phone:{right:[.07,.2,.27],grip:-.6,head:.42,hold:'open round',holds:'phone'},
 typing:{left:[-.06,.17,.25],right:[.075,.18,.26],grip:-.5,head:.45,holds:'phone'},
 call:{right:[.13,.5,.09],grip:-1.1,head:.02,elbow:[.35,-1,.9],hold:'open round',holds:'phone'},
 reading:both(.13,.18,.3,{grip:-.6,head:.36,holds:'book'}),
 drinking:{right:[.14,.165,.226],head:.05,hold:'open cup',holds:'cup',every,busy},
 photo:{left:[-.075,.5,.24],right:[.085,.5,.24],grip:-.9,head:-.02,elbow:[.5,-1,.2],holds:'camera'},
 serving:{left:[-.2,.06,.3],right:[.18,.08,.33],grip:-.1,head:.24,wave:[.09,.03,.1],every:3.1},
 talking:{left:[-.19,.08,.2],right:[.17,.18,.27],grip:-.5,head:0,wave:[.06,.09,.05],every:1.7},
 strap:{right:[.13,.62,.16],grip:-.2,head:.1,hold:'open round'},
 snap:{left:[-.07,.42,.31],right:[.085,.42,.31],grip:-.9,head:.03,elbow:[.4,-1,0],holds:'phone'},
 map:both(.2,.2,.3,{grip:-.6,head:.4,holds:'map'}),
 point:{right:[.35,.4,.55],grip:.05,head:-.02,elbow:[.5,-1,0],wave:[.05,.05,0],every:5,busy:.5},
 flag:{right:[.24,.64,.13],grip:-.2,head:-.04,elbow:[.6,-1,.2],hold:'open round',holds:'flag'},
 guitar:{left:[-.41,.2,.25],right:[.12,.055,.235],grip:.1,head:.16,wave:[.012,-.07,0],every:.62,still:0,hold:'round open',holds:'guitar',thing:[-.6,.31,.19,.36,-.09,.2]},
}
const at=[0,0,0],none=[0,0,0]
// A place seen from the waist of somebody whose hips and trunk are set.
export function fromWaist(p,s,u,y,v){
 const sa=sin(p.chestLean),ca=cos(p.chestLean),sy=sin(p.chestYaw),cy=cos(p.chestYaw),f=y*sa+v*ca
 const waist=s.waist-p.slump
 at[0]=p.hips[0]+u*cy+f*sy;at[1]=p.hips[1]+waist*cos(p.lean)+y*ca-v*sa;at[2]=p.hips[2]+waist*sin(p.lean)+f*cy-u*sy
 return at
}
const put=(p,j,u,y,v)=>{const h=p.hand[j]??={u:0,y:0,v:0};h.u=u;h.y=y;h.v=v}
// Hands and head of a gesture, on top of any posture. time and seed: for whoever
// moves them.
export function gesture(p,s,name,time=0,seed=0){
 const g=gestures[name],k=s.stature/1.75
 if(!g)throw Error('Nobody does that: '+name)
 const deep=g.lap?0:g.back?min(0,.15*k-s.rear):max(0,s.front-.15*k),wide=g.beside?max(0,s.side-.19*k):0
 const x=g.every?(time/g.every+seed*7.3)%1/(g.busy??1):0,w=x<1?.5-.5*cos(2*PI*x):0
 for(let j=0;j<2;j++){
   const h=j?g.right:g.left
   // Keep a loaded hand down at the handle. The free one can still
   // gesture or bring a phone to the ear.
   if(!h||s.carries?.[j])continue
   const m=j===g.still?none:g.wave??none,u=(h[0]+m[0]*w)*k+(j?wide:-wide),y=(h[1]+m[1]*w)*k,v=(h[2]+m[2]*w)*k+deep
   if(g.lap)put(p,j,p.hips[0]+u,p.hips[1]+y,p.hips[2]+v)
   else put(p,j,...fromWaist(p,s,u,y,v))
   // For a cup the pose solver needs the progress of the lift.
   p.grip[j]=g.holds==='cup'?w:g.grip??0;p.hold[j]=g.hold?holds[g.hold.split(' ')[j]]:0
 }
 [p.elbows[0],p.elbows[1],p.elbows[2]]=g.elbow??(g.back?[.6,-1,-1]:[.45,-1,-.5])
 p.headLean=(g.head??.04)+.02*sin(seed*33)-(g.holds==='cup'?.135*w*w:0)
 if(g.thing){const [a,b,c,d,e,f]=g.thing.map(x=>x*k);p.thing=[...fromWaist(p,s,a,b,c+deep),...fromWaist(p,s,d,e,f+deep)]}
}
// Where the trunk leans, the head stays upright and looks about a little.
function look(p,time,seed,much=1){
 p.headYaw=much*(.42*sin(seed*57+time*.31)*sin(seed*91+time*.083)+.12*sin(seed*13))
}
// Somebody on a seat whose top is `seat` above the floor. lean: of the trunk, below
// zero against a backrest. ahead: how far the feet are before the knees, apart:
// how far they are from the middle.
export function sit(p,s,{seat,floor=0,v=0,lean=-.08,ahead=.04,apart=.1,time=0,seed=0}){
 const hip=seat+s.seat,shin=s.shin,up0=floor+s.ankle+sqrt(max(.01,shin*shin-ahead*ahead))-hip
 // Knees are as high as the shins let them, or the feet do not reach the floor.
 // Whoever is too short for a seat has its front edge and stands on tiptoe: a thigh
 // does not go through what it lies on.
 const edge=min(1,max(0,-up0-.05)/.07)
 v+=.13*edge;lean+=max(0,-lean)*edge
 let tip=0
 for(let i=0;i<3&&up0<-.02;i++)tip=min(.5,asin(max(0,min(1,(s.ankle*(1-cos(tip))-up0-.02)/s.toe))))
 const rise=s.ankle*cos(tip)+s.toe*sin(tip),high=floor+rise,up=up0+rise-s.ankle,far=sqrt(max(.01,s.thigh**2-min(up,s.thigh)**2))+ahead
 p.hips[0]=0;p.hips[1]=hip+.014*edge;p.hips[2]=v;p.slump=s.slump
 p.yaw=0;p.lean=.6*lean;p.chestYaw=0;p.chestLean=lean+.006*sin(time*1.5+seed*40)
 p.knees=.1;p.upright=0
 for(let j=0;j<2;j++){
   const m=j?1:-1,f=p.foot[j],o=.03*sin(seed*71+j*2)
   f.u=m*apart;f.y=high;f.v=v+far+o;f.yaw=m*.14;f.lean=tip
   const a=p.arm[j];a.ahead=-lean*.5;a.out=s.out;a.bend=.4;p.hand[j]=null;p.grip[j]=0;p.hold[j]=0
 }
 look(p,time,seed)
}
// Somebody who stands on a floor, with the weight now on one leg and now on the
// other. toes: how far one foot is before the other.
export function stand(p,s,{floor=0,v=0,lean=.02,apart=.1,toes=0,time=0,seed=0}){
 const side=sin(2*PI*(time/17+seed*3.1)),shift=.03*max(-1,min(1,3*side))
 p.hips[0]=shift;p.hips[1]=floor+s.ankle+(s.thigh+s.shin)*.985;p.hips[2]=v-.01;p.slump=0
 p.yaw=0;p.lean=.02;p.chestYaw=0;p.chestLean=lean+.004*sin(time*1.5+seed*40);p.knees=.06;p.upright=0
 for(let j=0;j<2;j++){
   const m=j?1:-1,f=p.foot[j]
   f.u=m*apart;f.y=floor+s.ankle;f.v=v+toes*m*(seed*17%1<.5?.5:-.5);f.yaw=m*.13;f.lean=0
   const a=p.arm[j];a.ahead=.03;a.out=s.out;a.bend=.22;p.hand[j]=null;p.grip[j]=-.08;p.hold[j]=0
 }
 look(p,time,seed)
}
// The hands of whoever walks on what they push or pull. hold: where the left and the
// right wrist are, in the frame of the thing.
export function pushing(p,s,hold,{x,y,z,c,d},X,Z,heading){
 const C=cos(heading),S=sin(heading),both=hold[0]&&hold[1]
 for(let j=0;j<2;j++){
   if(!hold[j])continue
   const [u,h,v]=hold[j],dx=x+u*c+v*d-X,dz=z-u*d+v*c-Z
   put(p,j,dx*C-dz*S,y+h,dx*S+dz*C)
   p.grip[j]=both?.12:-.5;p.hold[j]=both?holds.over:holds.round
 }
 // Whoever has both hands on a low bar leans over it, and closes them around it.
 if(both){
   const ahead=.07*cos(.12),u=ahead*(d*C-c*S),v=ahead*(d*S+c*C)
   p.fist=[0,1].map(j=>[p.hand[j].u+u,p.hand[j].y-.07*sin(.12),p.hand[j].v+v])
   p.chestLean+=max(0,min(.3,.9*(p.hips[1]+.02-y-hold[0][1])+.05));[p.elbows[0],p.elbows[1],p.elbows[2]]=[.35,-1,-.7]
   stoop(p,s,.97*(s.upper+s.fore))
 }
}
// Whoever stands on a kerb while the thing is down in the road bends to it, only as
// far as the arms are too short. arm: how far away the wrists may be.
function stoop(p,s,arm){
 const {lean,chestLean}=p,far=l=>{
   p.lean=lean+.7*l;p.chestLean=chestLean+l
   const [u,y,v]=fromWaist(p,s,s.shoulders,s.shoulder,s.back)
   return max(...p.hand.map((h,j)=>sqrt(((j?u:-u)-h.u)**2+(y-h.y)**2+(v-h.v)**2)))
 }
 if(far(0)<=arm)return
 let low=0,high=.5
 for(let i=0;i<9;i++){const l=(low+high)/2;if(far(l)>arm)low=l;else high=l}
 far(high)
}
// Somebody who pulls something: the right arm hangs down and back to its handle.
export function pulling(p,s){
 const l=.96*(s.upper+s.fore),[u,y,v]=fromWaist(p,s,s.shoulders,s.shoulder,s.back)
 put(p,1,u+.1*l,y-.93*l,v-.35*l)
 p.grip[1]=-.5;p.hold[1]=holds.round
}
// The hand on the side of the dog holds its lead, in front of the hip. side: 1 for the
// right one.
export function leading(p,s,side){
 const j=side>0?1:0,k=s.stature/1.75
 put(p,j,side*(s.shoulders+.09*k),p.hips[1]+.07*k,.21*k)
 p.grip[j]=-.35;p.hold[j]=holds.round
}
// Somebody in a wheelchair, who drives it with the hands on the hoops of its wheels:
// a push goes 1.3 metres, and then the hands come back above them.
export function wheeling(p,s,{seat,step,rims:[u,h,v,r]},floor,way,time,seed){
 sit(p,s,{seat:floor+seat,floor:floor+step,lean:-.1,ahead:.16,apart:.1,time,seed})
 const x=(way/1.3+seed)%1,push=x<.55,f=push?x/.55:1-(x-.55)/.45,a=-.5+1.35*(f*f*(3-2*f))
 for(let j=0;j<2;j++){const m=j?1:-1,off=push?.02:.05;put(p,j,m*(u+off),floor+h+(r+off)*cos(a)+.05,v+(r+off)*sin(a));p.grip[j]=1.1;p.hold[j]=holds.round}
 p.chestLean+=.16*f;[p.elbows[0],p.elbows[1],p.elbows[2]]=[.5,-.4,-1]
}
// Leans the trunk until the arms reach what the hands hold: neither stretched nor
// folded. hands: where the wrists are.
export function reach(p,s,hands,[from,to],share=.9){
 const arm=(s.upper+s.fore)*share
 let best=Infinity,lean=from
 for(let i=0;i<=16;i++){
   const l=from+(to-from)*i/16
   p.lean=.7*l;p.chestLean=l
   const [u,y,v]=fromWaist(p,s,s.shoulders,s.shoulder,s.back),d=abs(max(...hands.map(([U,Y,V],j)=>sqrt(((j?u:-u)-U)**2+(y-Y)**2+(v-V)**2)))-arm)
   if(d<best-1e-6){best=d;lean=l}
 }
 p.lean=.7*lean;p.chestLean=lean
 for(let j=0;j<2;j++)put(p,j,...hands[j])
 p.elbows[0]=.5;p.elbows[1]=-1;p.elbows[2]=-.3
}

// What people do with their hands who sit, stand or wait somewhere, by lot.
const idle=Object.fromEntries(Object.entries({
 sit:'lap phone lap folded lap reading typing lap talking',
 table:'table drinking talking phone table drinking talking typing reading',
 ride:'strap phone strap rests strap folded',
 wait:'phone rests folded pockets rests behind typing pockets call phone',
 boarding:'phone rests folded pockets rests behind typing pockets folded phone rests behind',
 queue:'rests phone folded pockets rests typing',
 look:'rests behind folded pockets photo rests',
 serve:'serving',
 talk:'talking',
 listen:'rests folded pockets behind rests drinking pockets',
 watch:'rests folded pockets phone behind',
 pose:'rests behind folded rests pockets',
 photograph:'snap photo snap',
 film:'snap',
 show:'phone',
 map:'map',
 point:'point',
 guide:'flag',
 play:'guitar',
}).map(([act,list])=>[act,list.split(' ')]))
export const pastime=(act,seed,climate='')=>doneIn(climate,idle[act]?.[floor(seed*7919%1*idle[act].length)],seed)
// Somebody at a place of their own (spots.js), on a seat or on their feet. What has
// a back is leant against, and before a table one sits upright.
// Feet that would dangle from a high stool stand on its ring.
export const ringOf=(s,seat)=>seat>.56?max(0,seat-.97*(s.shin+s.ankle)):0
const backless=/^(table|stool|pouf)|plain|shop/
export function resting(p,s,{act,kind,y,floor:base},does,time,seed){
 if(act==='sit'){
   const seat=y-base,upright=does==='table'||does==='drinking'||backless.test(kind)
   sit(p,s,{seat,floor:ringOf(s,seat),lean:upright?.03+.1*(seed*17%1):-.1-.1*(seed*17%1),ahead:.02+.16*(seed*23%1)*(upright?.5:1),apart:.09+.07*(seed*29%1),time,seed})
   // A hand that does nothing lies in the lap.
   gesture(p,s,does==='drinking'&&/^(seating|table)/.test(kind)?'table':'lap',time,seed)
 }else stand(p,s,{apart:.09+.05*(seed*29%1),toes:.12*(seed*23%1),lean:act==='serve'?.1:.02,time,seed})
 gesture(p,s,does,time,seed)
}

// --- aboard -------------------------------------------------------------
// Hands on a wheel that is turned. They stay near a quarter to three.
function hold(p,s,{u,y,v,r,tilt},off,steer,[from,to]){
 const st=sin(tilt),ct=cos(tilt),k=s.stature/1.75,turn=max(-.55,min(.55,2.2*steer))
 // The rim is .94 r from the middle of a wheel.
 p.fist=[-1.25,1.25].map(a=>[u-off+sin(a+turn)*.94*r,y+cos(a+turn)*.94*r*ct,v+cos(a+turn)*.94*r*st])
 reach(p,s,p.fist.map(([u,y,v])=>[u,y+.07*k*st,v-.07*k*ct]),[from,to],.84)
 p.grip[0]=p.grip[1]=-.25;p.hold[0]=p.hold[1]=holds.round;p.elbows[0]=.6
}
// Both hands on what moves a streetcar.
function levers(p,s,{levers:[u,y,v,middle=0]},c){
 const k=s.stature/1.75
 p.fist=[-1,1].map(m=>[middle+m*u-c.u,y+PALM,v-.012])
 reach(p,s,p.fist.map(([u,y,v])=>[u,y,v-.075*k]),[-.08,.2],.8)
 p.grip[0]=p.grip[1]=.06;p.hold[0]=p.hold[1]=holds.over;p.headLean=.06
}
// Under a low roof somebody tall has the seat lower, and leans further back: by how
// much lower, how far, and how far instead of `most`.
const above=(s,c,l)=>c.y+s.seat+s.above-s.slump+s.crown+.015-s.waist*(1-cos(.6*l))-s.neck*(1-cos(l))-c.roof,LOW=.06
// The hips are so much further ahead for whoever leans far back.
const lounge=l=>.2*max(0,-.3-l)
// How far back a head can lean until it touches what is behind it.
function rest(s,c){
 let l=-.62
 while(l<0&&c.v+lounge(l)+s.waist*sin(.6*l)+s.neck*sin(l)-.115*s.stature/1.75<c.wall)l+=.02
 return l
}
function under(s,c,lean,most){
 const last=rest(s,c)
 lean=max(last,lean)
 const low=max(0,min(LOW,above(s,c,lean)))
 return [low,...[lean,most].map(l=>{while(l>last&&above(s,c,l)>low)l-=.04;return max(last,l)}),last]
}
// Is there a way for them to sit there with their hat on?
export const fitsUnder=(s,c)=>above(s,c,rest(s,c))<=LOW
const ball=s=>.62*s.toe
// The middle of a hand that lies on a bar is that much above the middle of the bar.
const PALM=.02
// An ankle over the ball of a foot that points down.
const over=(s,lean)=>[s.ankle*cos(lean)+ball(s)*sin(lean),ball(s)*cos(lean)-s.ankle*sin(lean)]
// How high the hips of a rider are above the saddle, which gives a little.
const perch=s=>s.seat-.008
// How much higher than drawn a saddle has to be: over the lowest pedal the knee
// stays a little bent. free: also for legs that no saddle fits.
export function saddleFor(s,t,free){
 const {ride,crew:[c]}=t
 if(!ride?.crank)return 0
 const [up,back]=over(s,.35),y=ride.feet[1]-ride.crank+.012+up,D=.965*(s.thigh+s.shin),dv=c.v-ride.feet[2]+back
 const rise=y+sqrt(max(.01,D*D-dv*dv))-perch(s)-c.y
 return free?rise:max(-.13,min(.07,rise))
}
// Balance over the feet on a tilting deck. Only the part of the
// vertical through the hips that still lies inside the stance can
// be followed. Let the knees yield, and the arm take up the rest.
function brace(p,s,c,doing){
 const across=sin(doing.heel||0),forward=sin(doing.dive||0)
 if(Number.isFinite(c.roof))p.hips[1]=min(p.hips[1],max(p.hips[1]-.14,c.roof-s.above-(s.crown??0)-.035))
 if(!across&&!forward)return
 const leg=.985*(s.thigh+s.shin),shift=v=>leg*v/sqrt(1+v*v*144)
 p.hips[0]-=shift(across);p.hips[2]+=shift(forward)
 p.hips[1]=min(p.hips[1],...p.foot.map((q,j)=>q.y+sqrt(max(.04,leg*leg-(q.v-p.hips[2])**2-(q.u-p.hips[0]-(j?s.hips:-s.hips))**2))))
}
// At a vertical rail the grip height follows the passenger's reach.
// Keep the hand fixed while the deck rolls under the other shoulder.
function grasp(p,s,c,seed){
 const [x,z]=c.post,j=x>0?1:0
 if(s.carries?.[j])return
 const y=min(c.y+s.stature*(.75+.13*(seed*211.2%1)),(c.roof??Infinity)-.36)
 // The palm and the four curled fingers straddle the pole.
 const u=(j?1:-1)*.019*s.stature/1.75,v=-.4*s.hand
 put(p,j,x+u,y,z+v)
 p.fist=[null,null];p.fist[j]=[x,y,z];p.fist.rail={j,u,v}
 p.hold[j]=holds.round
 p.elbows[0]=.55;p.elbows[1]=-1;p.elbows[2]=-.5
}
// Whoever is on a vehicle. c: their place, t: the drawing of its kind, doing: what
// it does at this moment, speed: how fast, act: what a passenger does. The person
// is c.u beside the middle, and a passenger is posed as if at v 0.
export function aboard(p,s,c,t,doing,speed,act,time,seed){
 const {row,helm,ride}=t,k=s.stature/1.75,v=c.act==='sit'||c.act==='ride'?0:c.v,closed=/car|truck/.test(row.plan),still=smooth(1-speed/.9)
 p.thing=p.fist=null
 if(c.act==='drive'||c.act==='sit'){
   const [low,back,most,last]=under(s,c,closed?-.3:-.08,-.1)
   sit(p,s,{seat:c.y-low,floor:row.floor??c.y-(closed?.26:.45),v:v+lounge(back),lean:back,ahead:closed?.3:row.floor?.2:.05,time,seed})
   if(c.act==='sit')gesture(p,s,act,time,seed)
   else if(helm){hold(p,s,helm,c.u,doing.steer,closed?[max(last,min(-.32,most-.02)),most]:[-.2,.12]);p.headLean=.02;p.headYaw=.3*p.headYaw+max(-.6,min(.6,1.3*doing.steer))}
   else levers(p,s,row,c)
 }else if(c.act==='ride'){
   stand(p,s,{floor:c.y,v,apart:.13,time,seed})
   if(row.plan==='boat')brace(p,s,c,doing)
   gesture(p,s,act,time,seed)
   if(act==='strap'&&c.post)grasp(p,s,c,seed)
 }else if(c.act==='steer'){
   stand(p,s,{floor:c.y,v:c.v,apart:.14,time,seed})
   if(row.plan==='boat')brace(p,s,c,doing)
   hold(p,s,helm,c.u,doing.steer,[0,.2]);p.headLean=.02
 }else if(c.act==='row'){
   const o=stroke(row,doing.way),f=o.sweep,x=o.u-c.u
   stand(p,s,{floor:c.y,v:c.v,apart:.135,toes:.51,time:0,seed:.3})
   // Follow the inboard end. Turn the shoulders with the handle.
   p.hips[0]=.375*(x+.18*o.du);p.hips[2]=c.v+.052+.077*f
   p.lean=.18+.17*f;p.chestLean=.315+.264*f
   p.chestYaw=-.75*Math.atan2(o.dv,o.du)
   p.headLean=.03;p.headYaw*=.4
   p.hips[1]=c.y+s.ankle+min(...p.foot.map((q,j)=>sqrt((.985*(s.thigh+s.shin))**2-(q.v-p.hips[2])**2-(q.u-p.hips[0]-(j?s.hips:-s.hips))**2)))
   // In the palm frame the grip is .41 hand lengths forward
   // and the wrist rests one shaft radius above the contact.
   const flat=Math.hypot(o.du,o.dv),a=o.du/flat,b=-o.dv/flat
   const depth=.023,advance=.41*s.hand
   const shaft={c:a,d:b,flat,rise:o.dy,u:-advance*b-depth*a*o.dy,y:depth*flat,v:-advance*a+depth*b*o.dy}
   // Lower the pelvis as needed for the lower of the two wrists.
   for(let j=0;j<2;j++){
     const along=.37*k*j
     const u=x+along*o.du+shaft.u,h=o.y+along*o.dy+shaft.y,v=o.v+along*o.dv+shaft.v
     const [U,H,V]=fromWaist(p,s,j?s.shoulders:-s.shoulders,s.shoulder,s.back)
     const rest=(.973*(s.upper+s.fore))**2-(u-U)**2-(v-V)**2
     p.hips[1]+=min(0,h-H+sqrt(max(0,rest)))
     put(p,j,u,h,v)
     p.hold[j]=holds.over
   }
   p.elbows[0]=.7;p.elbows[1]=-1;p.elbows[2]=-.2
   p.thing=[x,o.y,o.v,o.tipU-c.u,o.tipY,o.tipV]
   p.thing.shaft=shaft
 }else if(c.act==='haul'){
   // Between the shafts of a cart. A foot that stands stays where it is on the ground.
   const runs=row.top>1.8,far=(runs?2.1:1.3)*k,down=runs?.4:.6,[hu,hy,hv]=row.push,lively=smooth(speed/.5),ahead=hv>c.v
   stand(p,s,{floor:c.y,v:c.v,apart:.075,lean:(ahead?.06:.13)*lively+.02,time,seed})
   for(let j=0;j<2;j++){
     const f=((doing.way/far+j*.5+seed)%1+1)%1,on=f/down,off=(f-down)/(1-down),roll=lively*(on<1?.6*smooth((on-.6)/.4):.6*(1-off)+(runs?.5:.2)*sin(PI*off)),[up,back]=over(s,roll),q=p.foot[j]
     q.v=c.v+far*down*(on<1?.5-on:smooth(off)-.5)+ball(s)-back;q.y=c.y+up+(on<1?0:(runs?.13:.06)*lively*sin(PI*off));q.lean=roll;q.yaw*=.3
   }
   p.hips[1]=min(p.hips[1],...p.foot.map((q,j)=>q.y+sqrt(max(.04,(.985*(s.thigh+s.shin))**2-(q.v-p.hips[2])**2-(q.u-p.hips[0]-(j?s.hips:-s.hips))**2))))
   for(let j=0;j<2;j++){put(p,j,(j?1:-1)*hu,hy+PALM,hv+(ahead?-.03:-.07)*k);p.grip[j]=.05;p.hold[j]=holds.over}
   p.elbows[0]=.5;p.elbows[1]=-1;p.elbows[2]=-.7;p.headLean=.02
 }else{
   // On two wheels: hands on the bars, which turn, and a foot on the ground for
   // whoever stands still.
   const bars=ride.pivot??row.front,sa=sin(doing.steer),ca=cos(doing.steer),[hu,hy,hv]=ride.hands,kerb=t.hand>0?0:1
   p.fist=[-1,1].map(m=>[m*hu*ca+(hv-bars)*sa,hy+PALM,bars+(hv-bars)*ca-m*hu*sa-.012])
   const hands=p.fist.map(([u,y,v])=>[u,y,v-.075*k])
   if(c.act==='scoot'){
     stand(p,s,{floor:c.y,v:c.v,apart:.045,toes:.26,lean:.04,time:0,seed:.3})
     reach(p,s,hands,[0,.25],.8)
   }else{
     const seat=c.y+doing.saddle+perch(s),pedal=2*PI*(doing.drawn??doing.way)/(ride.gear??1)
     p.hips[0]=0;p.hips[1]=seat;p.hips[2]=c.v;p.slump=0;p.yaw=p.chestYaw=0;p.knees=ride.crank?.03:.12;p.upright=0
     reach(p,s,hands,ride.trunk,.9)
     for(let j=0;j<2;j++){
       const m=j?1:-1,f=p.foot[j],a=pedal+(j?0:PI),lean=ride.crank?.17+.2*cos(a-.5):.05,[up,back]=over(s,lean),crank=ride.crank??0
       f.u=m*ride.feet[0];f.y=ride.feet[1]-crank*cos(a)+.012+up;f.v=ride.feet[2]-crank*sin(a)-back;f.yaw=m*.08;f.lean=lean
     }
   }
   p.grip[0]=p.grip[1]=.06;p.hold[0]=p.hold[1]=holds.over;p.headLean=.02;p.headYaw=max(-.5,min(.5,1.2*doing.steer))+.2*sin(seed*57+time*.31)
   if(helm)hold(p,s,helm,c.u,doing.steer,ride.trunk)
   else if(still>0){
     // Astride the frame, or still on a saddle that is low enough.
     const f=p.foot[kerb],m=kerb?1:-1,leg=.985*(s.thigh+s.shin)+s.ankle,low=ride.crank?1:0,to=[m*(ride.crank?.13:.3),s.ankle,c.v+(ride.crank?.2:.12)]
     p.hips[0]+=still*(m*.05*low);p.hips[2]+=still*.22*low
     p.hips[1]+=still*(min(p.hips[1],leg-.015)-p.hips[1])*(low||c.act==='scoot'?1:0)
     f.u+=still*(to[0]-f.u);f.y+=still*(to[1]-f.y);f.v+=still*(to[2]-f.v);f.yaw=m*.12;f.lean*=1-still
     if(low)reach(p,s,hands,ride.trunk,.9)
   }
 }
}
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
