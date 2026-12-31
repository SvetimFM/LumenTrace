// Where every bird of a group is at an absolute time. Arithmetic only: no browser, no drawing.
//
// The same seed, time and startles give the same birds to the last bit, whatever was asked
// before. So nothing here is carried from picture to picture except plans that anybody
// would make again in the same way:
//   on a square, time is cut into epochs. Each begins when the whole flock goes up of itself,
//   and where it comes down again depends on the seed and the number of the epoch alone. In
//   between, birds decide one after the other in the order of time, and every decision is kept.
//   in the air, most birds follow curves that are known for all times.
//
// A bird is 14 numbers:
//   0-2 place: the height of the feet on the ground or a perch, of the body's centre in the
//       air. A swimmer uses the waterline. The first two are `stand` metres apart at the moment of the change
//   3-5 velocity · 6 heading, 0 looks along +z, positive turns to +x · 7 pitch, up positive ·
//   8 bank, right wing down positive · 9 mode · 10 phase: beats of the wings in the air (it goes
//   on in a glide, where the effort is 0), pairs of steps on the ground (`stride` metres each) ·
//   11 how far the wings are open · 12 effort, the share of the full beat · 13 seconds in this mode
//   (one peck takes PECK seconds). A dabbling bird uses effort for how far it dips.
const {abs,atan2,asin,cos,sin,floor,hypot,imul,max,min,PI,sqrt,atan,tan}=Math
export const MODES={stand:0,walk:1,peck:2,flap:3,glide:4,rise:5,land:6,swim:7,preen:8,perch:9,dabble:10}
export const STRIDE=14,PECK=.6
const G=9.81,TAU=2*PI

// --- chance ---------------------------------------------------------------
const bits=new Float64Array(1),words=new Uint32Array(bits.buffer)
function mix(a,b){
 a=imul(a^a>>>16^imul(b|0,0x9e3779b1),0x85ebca6b);a=imul(a^a>>>13,0xc2b2ae35)
 return (a^a>>>16)>>>0
}
function seedOf(x){bits[0]=+x||0;return mix(words[0]^0x5bd1e995,words[1])}
const dice=(key,a,b)=>mix(mix(key,a+1),b+7)/4294967296

// --- curves ---------------------------------------------------------------
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const turn=a=>a-TAU*Math.round(a/TAU)
// A step from 0 to 1 whose speed and acceleration begin and end with 0.
let J0=0,J1=0,J2=0
function ramp(x,T){
 if(x<=0){J0=J1=J2=0;return}
 if(x>=T){J0=1;J1=J2=0;return}
 const u=x/T
 J0=u*u*u*(10+u*(6*u-15));J1=30*u*u*(1-u)*(1-u)/T;J2=60*u*(1-u)*(1-2*u)/(T*T)
}
// Place, velocity and acceleration of the bird in hand.
const S=new Float64Array(9)
// The curve of least jerk between two states: six coefficients for each axis.
function fit(q,o,T,p0,v0,a0,p1,v1,a1){
 const h=p1-p0-T*(v0+.5*a0*T),k=(v1-v0-a0*T)*T,l=(a1-a0)*T*T,T3=T*T*T
 q[o]=p0;q[o+1]=v0;q[o+2]=.5*a0
 q[o+3]=(10*h-4*k+.5*l)/T3;q[o+4]=(7*k-15*h-l)/(T3*T);q[o+5]=(6*h-3*k+.5*l)/(T3*T*T)
}
function onCurve(q,o,t){
 for(let a=0;a<3;a++,o+=6){
   const b=q[o+1],c=q[o+2],d=q[o+3],e=q[o+4],f=q[o+5]
   S[a]=q[o]+t*(b+t*(c+t*(d+t*(e+t*f))))
   S[a+3]=b+t*(2*c+t*(3*d+t*(4*e+t*5*f)))
   S[a+6]=2*c+t*(6*d+t*(12*e+t*20*f))
 }
}
// The hardest pull on a curve, seen at eight moments.
function pull(q,o,T){
 let m=0
 for(let i=0;i<=8;i++){
   const t=T*i/8;let s=0
   for(let a=0;a<3;a++){const j=o+6*a,x=2*q[j+2]+t*(6*q[j+3]+t*(12*q[j+4]+t*20*q[j+5]));s+=x*x}
   if(s>m)m=s
 }
 return sqrt(m)
}

// --- the bird ---------------------------------------------------------------
// What a species says, with a rock pigeon for all it does not say. Stand (feet to centre) and
// the step are assumed from the size.
export function bodyOf(row={}){
 const s=row.speeds??{},long=row.long??.33,b=row.beat??6.5
 const cruise=b.cruise??(+b||6.5)
 return {walk:s.walk||.3,fly:s.fly||13,beat:cruise,burst:b.take??b.burst??row.takeoff??1.38*cruise,
  span:row.span??.67,mass:row.mass??.35,shy:row.shy??3,long,
  stand:row.stand??(row.tall?.52*row.tall:.37*long),stride:row.stride??.79*long*sqrt((s.walk||.3)/.3)}
}
// How high somebody must fly to stay over the roofs within d of a point.
function over(clear,x,z,d){
 let top=-1e9
 if(clear)for(let i=0;i<49;i++){const s=d*sqrt((i+.5)/49)*1.02,a=2.39996*i;top=max(top,clear(x+s*sin(a),z+s*cos(a)))}
 return top
}
// Writes a bird in the air from S. fade: 0 where it is not flying in earnest yet (leaving
// the ground), so that nothing jumps.
function fly(out,o,body,mode,phase,open,effort,progress,steer,toward,rear){
 const vx=S[3],vy=S[4],vz=S[5],level=hypot(vx,vz),speed=hypot(level,vy)
 let h=level>1e-6?atan2(vx,vz):toward
 // Right of the heading is (cos h, -sin h).
 const side=level>1e-6?(S[6]*vz-S[8]*vx)/level:0
 if(steer<1)h=toward+steer*turn(h-toward)
 const slow=1-smooth(speed/(.5*body.fly))
 for(let i=0;i<6;i++)out[o+i]=S[i]
 out[o+6]=turn(h)
 out[o+7]=rear*(.95*slow+(1-slow)*.7*(speed>1e-6?asin(vy/speed):0))
 // Lift leans into the turn until its level part is v^2/r.
 out[o+8]=atan(side/G)*smooth(level/(.3*body.fly))
 out[o+9]=mode;out[o+10]=phase;out[o+11]=open;out[o+12]=effort;out[o+13]=progress
}

// --- a flock on a square ------------------------------------------------------
// One decision of a bird: a row of numbers.
const [DECIDED,START,KIND,X,Z,Y,H,TURN,TT,K,L,V,TW,ACT,TA,PH,EX,EZ,EY,EH,TOUCH,W]=Array(22).keys()
const LEG=0,AIR=1,SIT=2,RAMP=.3
// What a bird has of a flight.
const [OX,OY,OZ,LAG,WX,WY,WZ,PX,PY,PZ,SX,SY,SZ,SH,PERCH,LAND,LT,OFF,JOIN,LX,LY,LZ,OLD,WING,RISE,DOWN,FW]=[...Array(25).keys(),42,60]
const PUSH=.11,FLARE=1.1,EVERY=240,BOARD=9.5
// The ground that a bird takes until it decides again: a line (start, way, length squared),
// how far its bend leaves the line, and a circle around it all.
const PLOT=9
const NONE=[]
// ground: how high the ground is, free: whether a bird may walk there, clear: how high the
// roofs are (the ground where there are none), perches: [x, y, z, yaw], yaw: where a bird
// looks that sits there, away from the wall. Startles that are older than the last flight of
// the whole flock (rises, up to seven minutes back) may be forgotten. If a younger one is taken
// off the list, the birds that it moved are elsewhere.
export function squareFlock({seed=1,count=40,row,home,ground=()=>0,free=()=>true,perches=[],clear=null}){
 const body=bodyOf(row),key=seedOf(seed),{long,stand,stride}=body,step=stride/2
 // Some .3 m apart, closer only where there is no room.
 const sep=min(.9*long,.62*sqrt(PI*home.r*home.r/count)),size=sqrt(long/.33)
 const roof=(x,z)=>clear?clear(x,z):-1e9
 const starts=k=>EVERY*(k+.15+.7*dice(key,k,11))
 const epochs=[]
 let clock=0

 // Everything that belongs to the time between two flights of the whole flock.
 function epochOf(k){
   let e=null
   for(const q of epochs)if(q.k===k)e=q
   if(!e){
     e={k,key:mix(key,k),t0:starts(k),t1:starts(k+1),seen:[],done:0,flights:[],rows:Array.from({length:count},()=>new Float64Array(24*W)),
       n:new Int32Array(count),next:new Float64Array(count),A:new Float64Array(PLOT*count),boarded:null,stamp:0,used:0}
     if(epochs.length>3)epochs.splice(epochs.reduce((b,q,i)=>q.used<epochs[b].used?i:b,0),1)
     epochs.push(e)
     const all=Array.from({length:count},(_,i)=>i)
     launch(e,all,null,e.t0,all.map(()=>e.t0))
   }
   e.used=++clock
   return e
 }
 // Takes over the startles that fall into the epoch. What was decided before the first
 // that is new stays as it is.
 function hear(e,startles){
   let m=0
   for(let i=0;i<startles.length;i++){
     const s=startles[i]
     if(!(s.time>=e.t0&&s.time<e.t1))continue
     const o=e.seen[m]
     if(!o||o.time!==s.time||o.swoop!==s.swoop||o.loud!==s.loud||o.at[0]!==s.at[0]||o.at[1]!==s.at[1]||o.at[2]!==s.at[2]){
       forget(e,m,o?min(o.time,s.time):s.time)
       e.seen.push({time:s.time,loud:s.loud,swoop:s.swoop,at:[...s.at]})
     }
     m++
   }
   if(m<e.seen.length)forget(e,m,e.seen[m].time)
 }
 function forget(e,m,time){
   e.seen.length=m
   if(e.done<=m&&!e.flights.some(f=>f.cause>=m)&&!late(e,time))return
   e.done=min(e.done,m);e.stamp++
   for(let i=0;i<count;i++){
     const r=e.rows[i]
     while(e.n[i]>1){
       const o=(e.n[i]-1)*W
       if(r[o+DECIDED]>time||r[o+KIND]===AIR&&e.flights[r[o+K]].cause>=m)e.n[i]--
       else break
     }
     settle(e,i)
   }
   while(e.flights.length&&e.flights.at(-1).cause>=m)e.flights.pop()
 }
 function late(e,time){
   for(let i=0;i<count;i++)if(e.rows[i][(e.n[i]-1)*W+DECIDED]>time)return true
   return false
 }
 // When a bird decides again and which part of the ground it takes until then.
 function settle(e,i){
   const r=e.rows[i],o=(e.n[i]-1)*W,A=e.A
   if(r[o+KIND]===AIR){
     const f=e.flights[r[o+K]],q=f.rows,j=i*FW
     e.next[i]=q[j+LAND]+q[j+LT]
     const far=q[j+PERCH]>=0?1e6:0
     plot(A,i,q[j+SX]+far,q[j+SZ],q[j+SX]+far,q[j+SZ],0)
   }else if(r[o+KIND]===SIT){e.next[i]=1e300;plot(A,i,1e6,0,1e6,0,0)}
   else{
     e.next[i]=r[o+START]+r[o+TT]+r[o+TW]+r[o+TA]
     plot(A,i,r[o+X],r[o+Z],r[o+EX],r[o+EZ],abs(r[o+K])*r[o+L]*r[o+L]/8)
   }
 }
 function plot(A,i,x,z,ex,ez,sag){
   const a=PLOT*i,u=ex-x,w=ez-z
   A[a]=x;A[a+1]=z;A[a+2]=u;A[a+3]=w;A[a+4]=u*u+w*w;A[a+5]=sag;A[a+6]=x+.5*u;A[a+7]=z+.5*w;A[a+8]=.5*sqrt(u*u+w*w)+sag
 }
 function newRow(e,i){
   const n=e.n[i]++
   if((n+1)*W>e.rows[i].length){const r=new Float64Array(2*e.rows[i].length);r.set(e.rows[i]);e.rows[i]=r}
   e.rows[i].fill(0,n*W,(n+1)*W)
   return n*W
 }
 // Decisions fall in the order of time, so that whoever decides knows what the others do.
 function advance(e,t){
   const next=e.next
   for(;;){
     let i=0
     for(let j=1;j<count;j++)if(next[j]<next[i])i=j
     const s=e.seen[e.done]
     if(s&&s.time<next[i]){
       if(s.time>t)return
       e.done++;alarm(e,s,e.done-1)
     }else if(next[i]<=t)decide(e,i,next[i])
     else return
   }
 }

 // --- on the ground
 const inside=(x,z)=>(x-home.x)**2+(z-home.z)**2<=home.r*home.r&&free(x,z)
 // Is there anybody within the distance d of a way of n points?
 const way=new Float64Array(32)
 function crowded(e,i,n,d){
   const A=e.A,mx=way[2*(n>>1)],mz=way[2*(n>>1)+1]
   let far=0
   for(let k=0;k<n;k++)far=max(far,hypot(way[2*k]-mx,way[2*k+1]-mz))
   far+=d
   for(let a=0,end=PLOT*count,own=PLOT*i;a<end;a+=PLOT){
     const dx=A[a+6]-mx,dz=A[a+7]-mz,reach=far+A[a+8]
     if(dx*dx+dz*dz>reach*reach||a===own)continue
     const x=A[a],z=A[a+1],u=A[a+2],w=A[a+3],l=A[a+4],gap=d+A[a+5]
     for(let k=0;k<n;k++){
       const p=way[2*k]-x,q=way[2*k+1]-z,s=l>0?max(0,min(1,(p*u+q*w)/l)):0,g=p-s*u,h=q-s*w
       if(g*g+h*h<gap*gap)return true
     }
   }
   return false
 }
 let AX=0,AZ=0
 // A bend of constant curvature k from (0,0) towards h, s metres on.
 function bend(h,k,s){
   if(abs(k)<1e-4){AX=s*sin(h);AZ=s*cos(h)}
   else{AX=(cos(h)-cos(h+k*s))/k;AZ=(sin(h+k*s)-sin(h))/k}
 }
 function decide(e,i,t){
   const from=(e.n[i]-1)*W,wasAir=e.rows[i][from+KIND]===AIR,o=newRow(e,i),r=e.rows[i],n=e.n[i]
   const roll=m=>dice(e.key,i*977+n,m)
   r[o+DECIDED]=r[o+START]=t;r[o+TOUCH]=-1e9
   if(wasAir){
     const f=e.flights[r[from+K]],q=f.rows,j=i*FW
     r[o+X]=r[o+EX]=q[j+SX];r[o+Z]=r[o+EZ]=q[j+SZ];r[o+Y]=r[o+EY]=q[j+SY];r[o+H]=r[o+EH]=q[j+SH];r[o+TOUCH]=t
     if(q[j+PERCH]>=0){r[o+KIND]=SIT;r[o+TURN]=turn(perches[q[j+PERCH]][3]-q[j+SH]);r[o+EH]=perches[q[j+PERCH]][3];return settle(e,i)}
     r[o+TA]=.5+1.2*roll(0)
     return settle(e,i)
   }
   const x=r[from+EX],z=r[from+EZ],h=r[from+EH]
   r[o+X]=r[o+EX]=x;r[o+Z]=r[o+EZ]=z;r[o+Y]=r[o+EY]=r[from+EY];r[o+PH]=r[from+PH]+r[from+L]/stride;r[o+H]=r[o+EH]=h
   // Where to: on as before, now and then about, and back when it has strayed.
   if(roll(1)<.8)for(let m=0;m<6;m++){
     const u=roll(10*m+20),dx=home.x-x,dz=home.z-z,stray=hypot(dx,dz)/home.r
     let a=u<.16?(1.1+1.8*roll(10*m+21))*(roll(10*m+22)<.5?-1:1):m?(roll(10*m+21)-.5)*(.6+1.1*m):0
     if(stray>.75&&u>.4)a=turn(atan2(dx,dz)-h)+1.6*(roll(10*m+21)-.5)
     const steps=2+floor(10*roll(10*m+23)**2)>>min(m>>1,2)||1,l=steps*step,k=(roll(10*m+24)-.5)*min(2.4,2/l),c=min(12,2+floor(l/(.4*sep)))
     let ok=true
     for(let s=1;s<=c&&ok;s++){bend(h+a,k,l*s/c);way[2*s-2]=x+AX;way[2*s-1]=z+AZ;ok=inside(x+AX,z+AZ)}
     if(!ok||crowded(e,i,c,sep))continue
     r[o+TURN]=a;r[o+TT]=a?.12+abs(a)/4.5:0;r[o+K]=k;r[o+L]=l
     r[o+V]=min(body.walk*(.8+.5*roll(3)),l/RAMP);r[o+TW]=l/r[o+V]+RAMP
     r[o+EX]=way[2*c-2];r[o+EZ]=way[2*c-1];r[o+EY]=ground(r[o+EX],r[o+EZ]);r[o+EH]=turn(h+a+k*l)
     break
   }
   const u=roll(4),v=roll(5)
   if(u<.62){r[o+ACT]=MODES.peck;r[o+TA]=PECK*(1+floor(4*v*v))}
   else if(u<.69){r[o+ACT]=MODES.preen;r[o+TA]=2.5+6*v}
   else r[o+TA]=.3+2.6*v*v
   settle(e,i)
 }
 function onGround(e,i,o,t,out,p){
   const r=e.rows[i];let u=t-r[o+START],h=r[o+H],mode=MODES.stand,x=r[o+X],z=r[o+Z],y=r[o+Y],vx=0,vy=0,vz=0,phase=r[o+PH],since=u
   if(r[o+KIND]===SIT){
     h+=r[o+TURN]*smooth(u/.7);mode=MODES.perch
     // It preens for a while in some half minutes.
     const c=floor(t/31),b=8+17*dice(key,i,c),l=t-31*c-b
     if(u>5&&l>0&&l<3+5*dice(key,i,c+5e5)){mode=MODES.preen;since=l}
   }else if(u<r[o+TT])h+=r[o+TURN]*smooth(u/r[o+TT])
   else if((u-=r[o+TT])<r[o+TW]){
     const v=r[o+V],T=r[o+TW],s=u<RAMP?.5*v*u*u/RAMP:u<T-RAMP?v*(u-.5*RAMP):r[o+L]-.5*v*(T-u)*(T-u)/RAMP,go=u<RAMP?v*u/RAMP:u<T-RAMP?v:v*(T-u)/RAMP
     bend(h+r[o+TURN],r[o+K],s);h+=r[o+TURN]+r[o+K]*s;x+=AX;z+=AZ;vx=go*sin(h);vz=go*cos(h);y=ground(x,z)
     const d=.01,a=sin(h)*d,b=cos(h)*d
     vy=go*(ground(x+a,z+b)-ground(x-a,z-b))/(2*d)
     phase+=s/stride;mode=MODES.walk;since=u
   }else{x=r[o+EX];z=r[o+EZ];y=r[o+EY];h=r[o+EH];phase+=r[o+L]/stride;u-=r[o+TW];since=u;if(u<r[o+TA])mode=r[o+ACT]}
   const down=t-r[o+TOUCH],fold=down<.4?1-smooth(down/.4):0
   out[p]=x;out[p+1]=y;out[p+2]=z;out[p+3]=vx;out[p+4]=vy;out[p+5]=vz;out[p+6]=turn(h);out[p+7]=.95*fold;out[p+8]=0
   out[p+9]=mode;out[p+10]=phase;out[p+11]=fold;out[p+12]=fold;out[p+13]=since
 }

 // --- who goes up
 const near=new Int32Array(7*count),when=new Float64Array(count),then=new Float64Array(count),state=new Float32Array(STRIDE*count)
 // Seven nearest of everybody on the ground (Ballerini et al. 2008: six or seven).
 function company(P,up){
   for(let i=0;i<count;i++){
     const d=[1e9,1e9,1e9,1e9,1e9,1e9,1e9]
     for(let k=0;k<7;k++)near[7*i+k]=-1
     if(up[i])continue
     for(let j=0;j<count;j++)if(j!==i&&!up[j]){
       const a=P[14*i]-P[14*j],b=P[14*i+1]-P[14*j+1],c=P[14*i+2]-P[14*j+2],s=a*a+b*b+c*c
       if(s>=d[6])continue
       let k=6
       for(;k&&d[k-1]>s;k--){d[k]=d[k-1];near[7*i+k]=near[7*i+k-1]}
       d[k]=s;near[7*i+k]=j
     }
   }
 }
 // The alarm runs from bird to bird. ease: how readily they follow.
 function spread(k,ease){
   for(let round=0;round<30;round++){
     let more=false
     then.set(when)
     for(let i=0;i<count;i++){
       if(when[i]<1e9)continue
       let c=0,first=1e9
       for(let m=0;m<7;m++){const j=near[7*i+m];if(j>=0&&then[j]<1e9){c++;first=min(first,then[j])}}
       if(c&&c/7*ease>.55*dice(k,i,51)){when[i]=first+.05+.1*dice(k,i,52);more=true}
     }
     if(!more)return
   }
 }
 function alarm(e,s,cause){
   const up=new Uint8Array(count),k=mix(seedOf(s.time),e.key),reach=body.shy*(1+s.loud),[x,y,z]=s.at
   let any=false
   for(let i=0;i<count;i++){
     when[i]=1e9
     const q=find(e,i,s.time)
     // Already committed to launch? Another alarm during the short
     // reaction delay cannot start a second flight from the same feet.
     if(e.rows[i][(e.n[i]-1)*W+KIND]===AIR){up[i]=1;continue}
     onGround(e,i,q,s.time,state,14*i)
     const d=hypot(state[14*i]-x,state[14*i+1]-y,state[14*i+2]-z)
     if(d<reach){
       if(s.swoop){
         // Heads down and birds looking away hear it from their neighbours.
         const j=i*STRIDE,h=state[j+6]
         if(d>.55*reach&&(state[j+9]===MODES.peck||state[j+9]===MODES.preen||
             (x-state[j])*sin(h)+(z-state[j+2])*cos(h)<-.45*d))continue
       }
       when[i]=.05+.4*d/reach+.15*dice(k,i,50);any=true
     }
   }
   if(!any)return
   company(state,up);spread(k,.7+.9*s.loud)
   const who=[]
   for(let i=0;i<count;i++)if(when[i]<1e9&&!up[i])who.push(i)
   launch(e,who,s,s.time,who.map(i=>s.time+when[i]),cause)
 }

 // --- a flight: up, round over the square, down
 // The way of the flock is a circle that breathes. Birds keep their places in it as seen
 // from the ground, not from the flock: so all turn with the same radius, as pigeons do
 // (Pomeroy and Heppner 1992, Auk 109:256).
 function launch(e,who,cause,t0,off,index=-1){
   const k=mix(seedOf(t0),e.key),roll=m=>dice(k,4099,m),n=who.length,f={cause:index,t0,k,rows:new Float64Array(count*FW)}
   const flat=.42
   let wide=.75*body.span+.75*size,a=wide*(n*.62)**(1/3)*1.2
   let cx=0,cz=0
   if(cause)for(const i of who){cx+=state[14*i]/n;cz+=state[14*i+2]/n}
   f.away=cause&&hypot(cx-cause.at[0],cz-cause.at[2])>.2?atan2(cx-cause.at[0],cz-cause.at[2]):TAU*roll(0)
   f.spin=roll(1)<.5?-1:1
   // As wide a turn as the speed asks for, a tighter and slower one where houses stand close.
   const speed=.84*body.fly,full=speed*speed/(G*.72),base=ground(home.x,home.z);let best=1e9
   f.x=home.x;f.z=home.z;f.e=.12+.08*roll(4);f.tight=1
   for(const s of [1,.8,.64,.5,.4,.32,.25]){
     // In a yard they fly closer together too.
     const R=full*s,close=min(1,.35+1.1*s),wing=close*a;let top=-1e9
     if(clear)for(let i=0;i<20;i++)for(const d of [-R*f.e-wing,0,R*f.e+wing+body.span])top=max(top,roof(f.x+(R+d)*sin(i*TAU/20),f.z+(R+d)*cos(i*TAU/20)))
     const need=max(8+8*roll(2),top-base+2.5+flat*wing),cost=max(0,need-13)+6*(1-s)
     if(cost<best-1e-9){best=cost;f.R=R;f.high=need;f.tight=close}
   }
   wide*=f.tight;a*=f.tight
   f.rate=f.spin*min(speed,sqrt(G*f.R*.95))/f.R
   f.base=base;f.climb=max(5.5,f.high/2.1)
   const lap=TAU/abs(f.rate);f.leave=max(9.8+3*roll(3),f.climb+2)
   f.low=clear?min(f.high,max(7,f.high-9)):min(f.high,6.5)
   f.w=abs(f.rate)*(.55+.5*roll(5));f.psi=TAU*roll(6)
   f.phi=f.away-f.spin*PI/2-f.rate*3.6
   const lead=TAU*roll(7),lu=.022*sin(lead),lw=.022*cos(lead)
   // Places in the flock: a flat cloud, nobody closer than the wings allow.
   const q=f.rows,put=[]
   for(let m=0;m<n;m++){
     const i=who[m],j=i*FW;let best=-1
     for(let c=0;c<9;c++){
       const h=TAU*dice(k,i,100+3*c),y=2*dice(k,i,101+3*c)-1,s=a*dice(k,i,102+3*c)**(1/3),l=sqrt(1-y*y)*s
       const x=l*sin(h),z=l*cos(h),v=y*s*flat;let d=1e9
       for(const p of put)d=min(d,(q[p+OX]-x)**2+(1.6*(q[p+OY]-v))**2+(q[p+OZ]-z)**2)
       if(d>best){best=d;q[j+OX]=x;q[j+OY]=v;q[j+OZ]=z}
       if(d>wide*wide)break
     }
     put.push(j)
     q[j+LAG]=q[j+OX]*lu+q[j+OZ]*lw
     for(let c=0;c<3;c++){q[j+WX+c]=1+.8*dice(k,i,130+c);q[j+PX+c]=TAU*dice(k,i,133+c)}
     q[j+OFF]=off[m]
   }
   f.wave=.22*wide
   places(e,f,who,cause)
   for(let m=0;m<n;m++)descend(f,who[m],lap)
   const id=e.flights.push(f)-1
   for(let m=0;m<n;m++){
     const i=who[m],o=newRow(e,i),r=e.rows[i]
     r[o+DECIDED]=t0;r[o+START]=off[m];r[o+KIND]=AIR;r[o+K]=id
     settle(e,i)
   }
 }
 // Where they come down: loosely together, away from what frightened them, some on perches.
 function places(e,f,who,cause){
   const q=f.rows,k=f.k,A=e.A,n=who.length,flying=new Uint8Array(count),taken=new Set(),X=[],Z=[]
   for(const i of who)flying[i]=1
   for(let i=0;i<count;i++)if(!flying[i]&&e.n[i]){
     const r=e.rows[i],o=(e.n[i]-1)*W
     if(r[o+KIND]===AIR){const p=e.flights[r[o+K]].rows[i*FW+PERCH];if(p>=0){taken.add(p);continue}}
     if(r[o+KIND]===SIT){let b=0,d=1e9;perches.forEach((p,j)=>{const s=hypot(p[0]-r[o+X],p[1]-r[o+Y],p[2]-r[o+Z]);if(s<d){d=s;b=j}});taken.add(b);continue}
     {const a=PLOT*i;X.push(A[a],A[a]+A[a+2]);Z.push(A[a+1],A[a+1]+A[a+3])}
   }
   const shun=cause?min(2.2*body.shy*(1+.5*cause.loud),1.1*home.r):0
   const safe=(x,z)=>!cause||hypot(x-cause.at[0],z-cause.at[2])>shun
   const any=(i,m)=>{const a=TAU*dice(k,i,m),s=home.r*.97*sqrt(dice(k,i,m+1));AX=home.x+s*sin(a);AZ=home.z+s*cos(a)}
   const heaps=[],H=max(1,min(6,Math.round(n/22)))
   for(let h=0;h<H;h++){
     let bx=home.x,bz=home.z,b=-1
     for(let m=0;m<24;m++){any(5000+h,200+2*m);if(!inside(AX,AZ))continue;const d=cause?hypot(AX-cause.at[0],AZ-cause.at[2]):1;if(d>b){b=d;bx=AX;bz=AZ}if(safe(AX,AZ))break}
     heaps.push(bx,bz)
   }
   const loose=1.25*sep*sqrt(n/H)
   for(const i of who){
     const j=i*FW;q[j+PERCH]=-1
     if(perches.length&&dice(k,i,300)<.16){
       const c=floor(perches.length*dice(k,i,301)),p=perches[c]
       if(!taken.has(c)&&safe(p[0],p[2])){taken.add(c);q[j+PERCH]=c;q[j+SX]=p[0];q[j+SY]=p[1];q[j+SZ]=p[2];continue}
     }
     const h=floor(H*dice(k,i,302));let best=-1e9,x=home.x,z=home.z
     for(let m=0;m<40;m++){
       if(m<26){const s=loose*(.5+.06*m)*sqrt(-2*Math.log(1-.98*dice(k,i,310+2*m)))*.8,a=TAU*dice(k,i,311+2*m);AX=heaps[2*h]+s*sin(a);AZ=heaps[2*h+1]+s*cos(a)}
       else any(i,310+2*m)
       if(!inside(AX,AZ))continue
       let d=1e9
       for(let c=0;c<X.length;c++)d=min(d,(X[c]-AX)**2+(Z[c]-AZ)**2)
       d=sqrt(d)
       const score=min(0,d-1.12*sep)*10+(safe(AX,AZ)?0:-2)
       if(score>best){best=score;x=AX;z=AZ}
       if(score>=0)break
     }
     // Nowhere is free: any free place at all.
     for(let m=0;best<-1e8&&m<400;m++){any(i,900+2*m);if(inside(AX,AZ)){x=AX;z=AZ;best=0}}
     X.push(x);Z.push(z);q[j+SX]=x;q[j+SZ]=z;q[j+SY]=ground(x,z)
   }
 }
 // The place of a bird in the turning flock.
 function wheel(f,j,t){
   const q=f.rows,u=t-f.t0,w=u-q[j+LAG],k=f.rate,a=f.phi+k*w,s=sin(a),c=cos(a),b=f.w*w+f.psi,g=f.R*f.e
   const m=f.R+g*sin(b),m1=g*f.w*cos(b),m2=-g*f.w*f.w*sin(b)
   S[0]=f.x+m*s+q[j+OX];S[3]=m1*s+m*k*c;S[6]=m2*s+2*m1*k*c-m*k*k*s
   S[2]=f.z+m*c+q[j+OZ];S[5]=m1*c-m*k*s;S[8]=m2*c-2*m1*k*s-m*k*k*c
   ramp(w,f.climb)
   const lift=f.high-3;S[1]=f.base+3+lift*J0+q[j+OY];S[4]=lift*J1;S[7]=lift*J2
   ramp(w-f.leave+5,6)
   const sink=f.low-f.high;S[1]+=sink*J0;S[4]+=sink*J1;S[7]+=sink*J2
   for(let i=0;i<3;i++){const w=q[j+WX+i],p=w*u+q[j+PX+i],d=f.wave*sin(p);S[i]+=d;S[3+i]+=f.wave*w*cos(p);S[6+i]-=d*w*w}
 }
 const tries=new Float64Array(3*64),line=new Float64Array(18)
 // How far a curve dips into roofs or the ground. The ends are where they have to be.
 function dips(q,o,T,from,to){
   let deep=0
   const n=clear?22:9
   for(let i=1;i<n;i++){
     const t=T*i/n;onCurve(q,o,t)
     const low=ground(S[0],S[2])+stand*1.2
     deep+=max(0,low-S[1])*4
     if(clear&&t>from&&t<T-to){
       // Room for a wing on the side away from the square.
       const x=S[0]-home.x,z=S[2]-home.z,w=1+body.span/(hypot(x,z)+.01)
       deep+=max(0,max(roof(S[0],S[2]),roof(home.x+x*w,home.z+z*w))+.8-S[1])
     }
   }
   return deep
 }
 // Down: it leaves the turn where the way to its place asks for the least effort.
 function descend(f,i,lap){
   const q=f.rows,j=i*FW,x=q[j+SX],y=q[j+SY]+stand,z=q[j+SZ],perch=q[j+PERCH]>=0?perches[q[j+PERCH]]:null
   let n=0
   const glide=(at,T,Q,o)=>{
     wheel(f,j,at)
     let dx=x-S[0],dz=z-S[2],d=hypot(dx,dz)||1;dx/=d;dz/=d
     // A perch is reached from the side it looks to.
     if(perch){dx=.4*dx-.6*sin(perch[3]);dz=.4*dz-.6*cos(perch[3]);d=hypot(dx,dz)||1;dx/=d;dz/=d}
     fit(Q,o,T,S[0],S[3],S[6],x,0,-3.2*dx);fit(Q,o+6,T,S[1],S[4],S[7],y,0,1.6);fit(Q,o+12,T,S[2],S[5],S[8],z,0,-3.2*dz)
     AX=dx;AZ=dz
   }
   for(let a=0;a<12;a++)for(const T of [3.1,3.8,4.6,5.5]){
     const at=f.t0+f.leave+lap*(a+dice(f.k,i,400))/12
     glide(at,T,line,0);tries[3*n]=at;tries[3*n+1]=T;tries[3*n+2]=pull(line,0,T)+.12*a;n++
   }
   let best=1e9,ba=tries[0],bt=tries[1]
   for(let c=0;c<14;c++){
     let m=0
     for(let a=1;a<n;a++)if(tries[3*a+2]<tries[3*m+2])m=a
     const p=tries[3*m+2]
     if(p>1e8||p>best)break
     glide(tries[3*m],tries[3*m+1],line,0)
     const deep=dips(line,0,tries[3*m+1],0,perch?1.2:.5),cost=p+12*deep
     if(cost<best){best=cost;ba=tries[3*m];bt=tries[3*m+1]}
     tries[3*m+2]=1e9
     if(!deep)break
   }
   glide(ba,bt,q,j+DOWN);q[j+LAND]=ba;q[j+LT]=bt;q[j+SH]=atan2(AX,AZ)
 }
 // Up: a leap, then the way into the flock. was: the state it starts from.
 const was=new Float32Array(STRIDE)
 function climb(e,p,f,i,row){
   const q=f.rows,j=i*FW,t=q[j+OFF]
   const flying=stateOf(p,i,t,row,was,0)
   q[j+OLD]=was[6]
   let P,v=0
   if(flying){q[j+WING]=1;P=0;for(let a=0;a<9;a++)line[a]=S[a]}
   else{
     // From a ledge it goes the way that the ledge looks, not into the wall.
     const perched=p.rows[i][(row<0?find(p,i,t):row)+KIND]===SIT;let h=f.away+1.1*(dice(f.k,i,500)-.5)
     if(perched)h=was[6]+max(-.9,min(.9,.5*turn(h-was[6])))
     const up=(2.2+.35*dice(f.k,i,501))*size,on=(1.35+.35*dice(f.k,i,502))*size
     q[j+WING]=0;P=PUSH*size
     q[j+LX]=on*sin(h);q[j+LY]=up;q[j+LZ]=on*cos(h)
     line[0]=was[0]+.5*P*q[j+LX];line[1]=was[1]+stand+.5*P*up;line[2]=was[2]+.5*P*q[j+LZ]
     line[3]=q[j+LX];line[4]=up;line[5]=q[j+LZ];line[6]=3.5*sin(h);line[7]=.6;line[8]=3.5*cos(h)
   }
   let best=1e9
   for(const T of [3,3.5,4,4.6,5.2,6,7]){
     const o=j+RISE,Q=trial
     wheel(f,j,t+P+T)
     for(let a=0;a<3;a++)fit(Q,6*a,T,line[a],line[3+a],line[6+a],S[a],S[3+a],S[6+a])
     const cost=pull(Q,0,T)+12*dips(Q,0,T,.4,0)+.4*T
     if(cost<best){best=cost;q[j+JOIN]=t+P+T;for(let a=0;a<18;a++)q[o+a]=Q[a]}
   }
 }
 const trial=new Float64Array(18)
 function inAir(e,f,i,t,out,p){
   const q=f.rows,j=i*FW,off=q[j+OFF],age=t-off,P=q[j+WING]?0:PUSH*size,land=q[j+LAND],left=land+q[j+LT]-t
   // What holds after the flock has gathered must not ask when this bird left: a seek does not know it.
   let steer=1,rear=1,open=1,first=0,mode=MODES.flap,since=t-f.t0
   if(t<q[j+JOIN]){
     if(age<P){
       const s=age*age/(2*P)
       S[0]=was0(e,f,i,0)+q[j+LX]*s;S[1]=was0(e,f,i,1)+q[j+LY]*s;S[2]=was0(e,f,i,2)+q[j+LZ]*s
       S[3]=q[j+LX]*age/P;S[4]=q[j+LY]*age/P;S[5]=q[j+LZ]*age/P;S[6]=q[j+LX]/P;S[7]=q[j+LY]/P;S[8]=q[j+LZ]/P
     }else onCurve(q,j+RISE,age-P)
     if(!q[j+WING]){
       steer=smooth(age/.4);rear=smooth(age/.16);open=smooth(age/.12)
       first=age<.5?1:1-smooth((age-.5)/3.5);if(age<1.2){mode=MODES.rise;since=age}
     }
   }else if(t<land)wheel(f,j,t)
   else onCurve(q,j+DOWN,t-land)
   const u=t-f.t0
   // The beat: fast at first, then as in a cruise, faster again when it brakes.
   let phase=body.beat*u+dice(f.k,i,600)
   {const x=min(u,4);phase+=(body.burst-body.beat)*(x-x*x/8)}
   if(left<FLARE)phase+=.35*body.beat*(FLARE-left)**2/(2*FLARE)
   // It rests on its wings now and then while the flock comes round, and on the way down.
   const c=4.2+2.4*dice(f.k,i,601),y=(u+c*dice(f.k,i,602))/c,g=(y-floor(y))*c
   let rest=u>5.5?smooth((g-c+1.7)/.25)*(1-smooth((g-c+.25)/.25)):0
   rest*=1-smooth((S[4]-.4)/1.2)
   rest=max(rest,smooth((t-land-.3)/.4))
   let effort=(.42+.12*max(-1,min(1.5,S[4])))*(1-rest)
   effort=max(effort,first,left<FLARE+.3?smooth((FLARE+.3-left)/.6):0)
   if(left<FLARE){mode=MODES.land;since=FLARE-left;steer=1-smooth((.7-left)/.5)}
   else if(mode!==MODES.rise&&effort<.08){mode=MODES.glide;since=t>land?t-land-.3:max(0,g-c+1.7)}
   fly(out,p,body,mode,phase,open*(1-.22*rest*(left>FLARE?1:left/FLARE)),effort,since,steer,left<1?q[j+SH]:q[j+OLD],rear)
 }
 // Where it stood when it leapt, from the curve that begins at the end of the leap.
 const was0=(e,f,i,a)=>{const q=f.rows,j=i*FW;return q[j+RISE+6*a]-.5*PUSH*size*q[j+LX+a]}

 // The row that holds at a time: the last that has begun.
 function find(e,i,t){
   const r=e.rows[i];let a=0,b=e.n[i]-1
   if(r[b*W+START]<=t)return b*W
   while(a<b){const m=a+b+1>>1;if(r[m*W+START]<=t)a=m;else b=m-1}
   return a*W
 }
 // Writes bird i of an epoch. Says whether it flies.
 function stateOf(e,i,t,row,out,p){
   const o=row<0?find(e,i,t):row,r=e.rows[i]
   if(r[o+KIND]!==AIR){onGround(e,i,o,t,out,p);return false}
   const f=e.flights[r[o+K]]
   if(!f.rows[i*FW+JOIN]&&f.cause>=0)climb(e,e,f,i,o-W)
   inAir(e,f,i,t,out,p)
   return true
 }
 // The first seconds of an epoch need to know where the flock was in the one before.
 function board(e,startles){
   const p=epochOf(e.k-1);hear(p,startles);advance(p,e.t0+1.2)
   if(e.boarded===p&&e.from===p.stamp)return p
   const f=e.flights[0],k=f.k,up=new Uint8Array(count);let one=0
   for(let i=0;i<count;i++){
     when[i]=1e9
     if(stateOf(p,i,e.t0,-1,state,14*i)){up[i]=1;when[i]=0}
     if(dice(k,i,53)>dice(k,one,53))one=i
   }
   // One goes, the rest follow: a wave through the flock.
   for(let i=0;i<count;i++)if(!up[i])when[i]=min(.9,.05+.075*hypot(state[14*i]-state[14*one],state[14*i+2]-state[14*one+2])+.2*dice(k,i,54))
   for(let i=0;i<count;i++){f.rows[i*FW+OFF]=e.rows[i][START]=e.t0+when[i];climb(e,p,f,i,-1)}
   e.boarded=p;e.from=p.stamp
   return p
 }
 const out0=new Float32Array(count*STRIDE)
 return {
  count,stand,stride,body,
  at(t,startles=NONE,out=out0){
   let k=floor(t/EVERY)
   if(t<starts(k))k--
   const e=epochOf(k)
   hear(e,startles);advance(e,t)
   const p=t<e.t0+BOARD?board(e,startles):null
   for(let i=0;i<count;i++){
     if(p&&t<e.rows[i][START])stateOf(p,i,t,-1,out,i*STRIDE)
     else stateOf(e,i,t,-1,out,i*STRIDE)
   }
   return out
  },
  // When the whole flock goes up of itself for the last time before t.
  rises(t){let k=floor(t/EVERY);if(t<starts(k))k--;return starts(k)},
 }
}

// --- a peregrine and the pigeons it watches ----------------------------------
// A half turn over the roofs can be exchanged for a dive, a low pass over
// one bird and a climb. Match position, velocity and acceleration at all
// three joins. The other half of the circuit stays untouched.
const RADIUS=22,DOWN_TIME=2.8,SWEEP=6.6,OMEGA=PI/SWEEP
function circleAbove(home,route,t){
 const a=route.angle+OMEGA*t,x=RADIUS*sin(a),z=RADIUS*cos(a)
 S[0]=home.x+x;S[1]=route.high;S[2]=home.z+z
 S[3]=OMEGA*z;S[4]=0;S[5]=-OMEGA*x
 S[6]=-(OMEGA**2)*x;S[7]=0;S[8]=-(OMEGA**2)*z
}
function passAt(path,t){
 if(t<DOWN_TIME)onCurve(path,0,t)
 else onCurve(path,18,t-DOWN_TIME)
}
function approach(home,route,point,clear){
 const path=new Float64Array(36),a=route.angle,velocity=[-13*sin(a),0,-13*cos(a)]
 for(let i=0;i<=1;i++){
   circleAbove(home,route,i*SWEEP)
   for(let k=0;k<3;k++){
     const p=point[k],v=velocity[k],g=k===1?12:0
     if(i)fit(path,18+6*k,SWEEP-DOWN_TIME,p,v,g,S[k],S[k+3],S[k+6])
     else fit(path,6*k,DOWN_TIME,S[k],S[k+3],S[k+6],p,v,g)
   }
 }
 if(max(pull(path,0,DOWN_TIME),pull(path,18,SWEEP-DOWN_TIME))>3*G)return null
 // Check the actual curve over the map's six-metre cells. Include a wing
 // either side. If even one roof or crown blocks the way the dive is off.
 for(let i=0;i<=320;i++){
   passAt(path,i*SWEEP/320)
   if(S[1]<1.2+max(clear(S[0]-.7,S[2]-.7),clear(S[0]+.7,S[2]-.7),
                    clear(S[0]-.7,S[2]+.7),clear(S[0]+.7,S[2]+.7)))return null
 }
 return path
}
// Where can a bird get down into a square? This is tested once per home.
// Storms, night, the absence of pigeons and the territory are up to animals.js.
export function huntingGround(home,base,clear){
 let high=base+21
 for(let i=0;i<112;i++){
   const a=TAU*i/112
   for(const r of [RADIUS-1.5,RADIUS,RADIUS+1.5])
     high=max(high,clear(home.x+r*sin(a),home.z+r*cos(a))+3)
   if(high>base+37)return null
 }
 const start=TAU*dice(home.seed,8,3)
 for(let i=0;i<16;i++){
   const route={high,angle:start+2.39996*i}
   if(approach(home,route,[home.x,base+2.8,home.z],clear))return route
 }
 return null
}

export function peregrinePair(prey,row,home,route,clear,ground){
 const body=bodyOf(row),first=6+8*dice(home.seed,6,3),every=12*SWEEP
 const flock=new Float32Array(prey.count*STRIDE),one=new Float32Array(STRIDE)
 // Look for the most exposed pigeon, favouring one busy feeding. The
 // victim is chosen from its position now. Nobody knows its next decision.
 function scout(time,cues){
   prey.at(time,cues,flock)
   const targets=[]
   for(let i=0;i<flock.length;i+=STRIDE){
     const x=flock[i],z=flock[i+2],mode=flock[i+9]
     if(mode!==MODES.walk&&mode!==MODES.stand&&mode!==MODES.peck&&mode!==MODES.preen)continue
     if(abs(flock[i+1]-ground(x,z))>.1)continue
     let cover=0
     for(let j=0;j<flock.length;j+=STRIDE)if(i!==j){
       const d=(x-flock[j])**2+(flock[i+1]-flock[j+1])**2+(z-flock[j+2])**2
       if(d<9)cover+=1/(1+d)
     }
     targets.push({i,score:cover-(mode===MODES.peck?.75:0)})
   }
   targets.sort((a,b)=>a.score-b.score)
   for(const {i} of targets){
     const point=[flock[i],flock[i+1]+2.8,flock[i+2]]
     const path=approach(home,route,point,clear)
     if(!path)continue
     // The approaching silhouette crosses the pigeons' warning range.
     // Pass the actual position to the ordinary neighbour alarm, which
     // sees the birds where they are then, not at the time of commitment.
     let dt=0
     for(;dt<DOWN_TIME;dt+=1/80){
       passAt(path,dt)
       if(hypot(S[0]-point[0],S[1]-point[1]+2.8,S[2]-point[2])<2.25*prey.body.shy)break
     }
     return {time,path,target:i/STRIDE,cue:{time:time+dt,at:[S[0],S[1],S[2]],loud:1.6,swoop:true}}
   }
 }
 // Replay the same small event list for drawings, sound and contacts. Every
 // natural mass takeoff resets the flock. Its first seconds can still depend
 // on the epoch before it. A changed startle can change the choice of prey.
 let epoch,known=[],cues=[],passes=[],next
 function plan(t,list){
   const start=prey.rises(t-BOARD)
   if(start!==epoch||list.length!==known.length||list.some((s,i)=>{
     const a=known[i]
     return a.time!==s.time||a.loud!==s.loud||a.at.some((x,k)=>x!==s.at[k])
   })){
     epoch=start;known=list.map(s=>({...s,at:[...s.at]}));cues=known.slice();passes=[]
     next=Math.ceil((start-first)/every)
   }
   while(first+next*every<=t){
     const time=first+next++*every
     if(time-prey.rises(time)<BOARD||prey.rises(time+SWEEP)>time)continue
     const dive=scout(time,cues)
     if(dive){passes.push(dive);cues.push(dive.cue);cues.sort((a,b)=>a.time-b.time)}
   }
   return passes.find(p=>p.time<=t&&p.time+SWEEP>=t)
 }
 const hunter={count:1,first,every,at(t,list=NONE,out=one){
   const dive=plan(t,list)
   if(dive)passAt(dive.path,t-dive.time)
   else circleAbove(home,route,(t-first)%every)
   const effort=smooth(S[4]/5),fold=smooth(-S[4]/10)
   fly(out,0,body,effort>.05?MODES.flap:MODES.glide,body.beat*(t%1000),1-.53*fold,effort,1,1,0,1)
   return out
 }}
 return {hunter,prey:{...prey,at(t,list=NONE,out){plan(t,list);return prey.at(t,cues,out)}}}
}


// --- birds that are always in the air ------------------------------------------
// kind: gulls, swifts, crows (these take perches too), skein or murmuration. They do not mind startles.
export function airFlock(o){return kinds[o.kind??'gulls'](o)}
const kinds={gulls,swifts,crows,skein,murmuration}

// Gulls circle where the air rises, drift with the wind, and slide over to the next place,
// with a few beats on the way. A place and a time for each are drawn from the seed, so the
// way between them is known for all times without going there.
function gulls({seed=1,count=6,row,home,clear=null}){
 const body=bodyOf({long:.4,span:1.05,mass:.28,beat:3.1,shy:8,...row,speeds:{walk:.5,fly:10,...row?.speeds}}),key=seedOf(seed)
 const SLOT=44,wind=TAU*dice(key,0,1),blow=.6+.85*dice(key,0,2),wx=blow*sin(wind),wz=blow*cos(wind)
 const v=.92*body.fly,flat=v*v/G,mates=3
 // A place: its number, x, z, height at the start and at the end, the middle of its time,
 // when it is reached and left, the angle then, rate, radius. Two are kept for each bird, of even and odd number.
 const P=11,places=new Float64Array(2*count*P).fill(NaN),line=new Float64Array(count*19).fill(NaN),spot=new Float64Array(4)
 function draw(i,n){
   // Birds share a place in small companies, one above the other. The next place lies on
   // another side of the home, so that there is a way to go.
   const g=floor(i/mates),a=TAU*(dice(key,900+g,1)+.382*n+.12*dice(key,900+g,n*5)),s=home.r*(.42+.45*dice(key,900+g,n*5+1)),low=home.y??0
   spot[0]=home.x+s*sin(a)+6*(dice(key,i,n*5)-.5);spot[1]=home.z+s*cos(a)+6*(dice(key,i,n*5+1)-.5)
   spot[2]=flat/(.36+.3*dice(key,i,n*5+2))
   const over=clear?max(clear(spot[0],spot[1]),clear(spot[0]+spot[2],spot[1]),clear(spot[0]-spot[2],spot[1]),clear(spot[0],spot[1]+spot[2]),clear(spot[0],spot[1]-spot[2]))+5:-1e9
   spot[3]=max(over,low+(i%mates)*3+8*dice(key,i,n*5+3))
 }
 // From circle n to the next in a straight line that touches both: heading and seconds, as
 // seen from the air, which moves with the wind.
 let to=0,long=0
 function link(i,n,s){
   draw(i,n);const x=spot[0],z=spot[1],R=spot[2]
   draw(i,n+1);const u=spot[0]-x-wx*SLOT,w=spot[1]-z-wz*SLOT,d=hypot(u,w)||1,e=max(-.9,min(.9,s*(spot[2]-R)/d))
   to=atan2(u,w)-asin(e);long=max(2.5,min(.6*SLOT,d*sqrt(1-e*e)/v))
 }
 // Where the circle n of a bird is left and reached.
 function place(i,n){
   const o=(2*i+(n&1))*P
   if(places[o]===n)return o
   const q=places,t=SLOT*(n+dice(key,i,77)*.9),s=dice(key,900+floor(i/mates),2)<.5?-1:1
   link(i,n-1,s);const h0=to-s*PI/2,t0=t-(SLOT-long)/2
   link(i,n,s);const h1=to-s*PI/2,t1=t+(SLOT-long)/2
   draw(i,n)
   // As many rounds as make the circle nearly as wide as it was drawn.
   let d=(h1-h0)*s;d-=TAU*floor(d/TAU)
   d+=TAU*max(d>PI?0:1,Math.round((v/spot[2]*(t1-t0)-d)/TAU))
   q[o]=n;q[o+1]=spot[0];q[o+2]=spot[1];q[o+3]=spot[3];q[o+4]=spot[3]+min(16,.55*(t1-t0));q[o+5]=t;q[o+6]=t0;q[o+7]=t1;q[o+8]=h0;q[o+9]=s*d/(t1-t0);q[o+10]=v*(t1-t0)/d
   return o
 }
 function circle(o,t){
   const q=places,k=q[o+9],a=q[o+8]+k*(t-q[o+6]),R=q[o+10],s=sin(a),c=cos(a),u=t-q[o+5]
   S[0]=q[o+1]+R*s+wx*u;S[3]=R*k*c+wx;S[6]=-R*k*k*s
   S[2]=q[o+2]+R*c+wz*u;S[5]=-R*k*s+wz;S[8]=-R*k*k*c
   ramp(t-q[o+6],q[o+7]-q[o+6]);const d=q[o+4]-q[o+3]
   S[1]=q[o+3]+d*J0;S[4]=d*J1;S[7]=d*J2
 }
 const out0=new Float32Array(count*STRIDE),keep=new Float64Array(9)
 return {count,stand:body.stand,stride:body.stride,body,
  at(t,_,out=out0){
   for(let i=0;i<count;i++){
     const n=floor(t/SLOT-dice(key,i,77)*.9+.5)
     let o=place(i,n),way=0,since=0
     const q=places
     if(t>=q[o+6]&&t<=q[o+7])circle(o,t)
     else{
       const late=t>q[o+7],a=late?o:place(i,n-1),b=late?place(i,n+1):o,m=late?n:n-1,l=i*19,t0=q[a+7],T=q[b+6]-t0
       if(line[l]!==m){
         circle(a,t0);keep.set(S);circle(b,t0+T)
         for(let c=0;c<3;c++)fit(line,l+1+6*c,T,keep[c],keep[3+c],keep[6+c],S[c],S[3+c],S[6+c])
         line[l]=m
       }
       onCurve(line,l+1,t-t0)
       way=min(smooth((t-t0)/.8),smooth((t0+T-t)/.8));since=t-t0
     }
     // Bouts of beats: most of the time between circles, seldom in them.
     const c=5.2+2.6*dice(key,i,81),y=t/c+dice(key,i,82),f=floor(y),x=(y-f)*c,long=way>.5?.62*c:dice(key,i*31+5,f)<.5?2.1:0
     const beat=long?smooth(x/.35)*(1-smooth((x-long+.35)/.35)):0
     const mode=beat>.05?MODES.flap:MODES.glide
     fly(out,i*STRIDE,body,mode,body.beat*t+dice(key,i,83),1-.08*beat,.5*beat,mode===MODES.flap?x:long?x-long:x,1,0,1)
   }
   return out
  }}
}

// Two turning arrows, one long and one short that turns the other way, and a slow rise and
// fall: a way that never ends, seldom comes back to the same place, and whose speed stays
// within v +- w. sprint: the share by which the speed swings besides.
function roaming({x,y,z,R,r,v,w,high=0,sprint=0,key,g}){
 const roll=m=>dice(key,700+g,m),side=roll(0)<.5?-1:1,A=side*v/R,B=-side*w/r,a=TAU*roll(1),b=TAU*roll(2),C=.21+.12*roll(3),c=TAU*roll(4),D=.27+.2*roll(5),d=TAU*roll(6)
 return t=>{
   const p=D*t+d,u=t+sprint/D*sin(p),u1=1+sprint*cos(p),u2=-sprint*D*sin(p)
   const e=A*u+a,f=B*u+b,h=C*u+c,s1=sin(e),c1=cos(e),s2=sin(f),c2=cos(f),s3=sin(h),c3=cos(h)
   const X=R*A*c1+r*B*c2,Z=-R*A*s1-r*B*s2,Y=high*C*c3,U=u1*u1
   S[0]=x+R*s1+r*s2;S[1]=y+high*s3;S[2]=z+R*c1+r*c2
   S[3]=X*u1;S[4]=Y*u1;S[5]=Z*u1
   S[6]=-(R*A*A*s1+r*B*B*s2)*U+X*u2;S[7]=-high*C*C*s3*U+Y*u2;S[8]=-(R*A*A*c1+r*B*B*c2)*U+Z*u2
 }
}
// Beats in bouts: c seconds from one to the next, the share of them that it beats. Leaves
// the effort in BEAT and the seconds since it began or stopped in BOUT.
let BEAT=0,BOUT=0
function bout(t,c,share,off){
 const y=t/c+off,x=(y-floor(y))*c,on=share*c
 BEAT=share>=1?1:smooth(x/.15)*(1-smooth((x-on+.15)/.15));BOUT=BEAT>.05?x:x-on
}

// Swifts chase each other round a tower or over the roofs: one leads, the others are on the
// same way a moment later. They lean far into the turns and scream past at up to twice the
// speed of a bird that feeds.
function swifts({seed=1,count=8,row,home,clear=null}){
 const body=bodyOf({long:.165,span:.4,mass:.038,beat:8,shy:38,...row,speeds:{fly:9.7,...row?.speeds}}),key=seedOf(seed),party=9,ways=[]
 // 1.8 g at the fastest and tightest.
 const v=1.25*body.fly,w=.2*v,sprint=.35,R=max(1.05*(v*(1+sprint))**2/(1.8*G),.42*home.r),r=.3*R
 const y=max(home.y??0,over(clear,home.x,home.z,R+r+3)+7)
 for(let g=0;g*party<count;g++)ways.push(roaming({x:home.x,y:y+3*g,z:home.z,R:R*(1-.1*g/(1+g)),r,v,w,high:3.5,sprint,key,g}))
 const out0=new Float32Array(count*STRIDE)
 return {count,stand:body.stand,stride:body.stride,body,
  at(t,_,out=out0){
   for(let i=0;i<count;i++){
     const rank=i%party
     ways[i/party|0](t-.2*rank-.14*dice(key,i,1))
     // Each cuts the corners in its own way.
     for(let a=0;a<3;a++){const k=.9+.9*dice(key,i,2+a),p=k*t+TAU*dice(key,i,5+a),m=a===1?.5:.75;S[a]+=m*sin(p);S[3+a]+=m*k*cos(p);S[6+a]-=m*k*k*sin(p)}
     bout(t,1.6+1.2*dice(key,i,8),.55,dice(key,i,9))
     fly(out,i*STRIDE,body,BEAT>.05?MODES.flap:MODES.glide,body.beat*t+dice(key,i,10),1,.6*BEAT,BOUT,1,0,1)
   }
   return out
  }}
}

// Geese in a V. Whoever flies behind has its wing tip in the rising air beside the wing ahead,
// and beats when the wave of that wing reaches it (Portugal et al. 2014, Nature 505:399).
// The skein flies a ring of a kilometre that leads over home, so it comes by every few
// minutes and never has to vanish.
function skein({seed=1,count=17,row,home,clear=null}){
 const body=bodyOf({long:.95,span:1.6,mass:4,beat:4.3,shy:20,...row,speeds:{walk:.7,fly:16.5,...row?.speeds}}),key=seedOf(seed)
 const v=body.fly,R=max(480,4*home.r),side=dice(key,0,1)<.5?-1:1,a=TAU*dice(key,0,2),x=home.x-R*sin(a),z=home.z-R*cos(a)
 // The arms are never equally long. Their angle: 35 to 50 degrees on each side (assumed).
 const left=max(count>2?1:0,Math.round((count-1)*(.35+.3*dice(key,0,3)))),slope=1/tan(.61+.26*dice(key,0,4)),apart=.93*body.span
 let top=home.y??60
 if(clear)for(let i=0;i<96;i++)top=max(top,clear(x+R*sin(i*TAU/96),z+R*cos(i*TAU/96))+25)
 const out0=new Float32Array(count*STRIDE)
 return {count,stand:body.stand,stride:body.stride,body,round:TAU*R/v,
  // When it is over home.
  passes:t=>TAU*R/v*Math.round(t/(TAU*R/v)-dice(key,0,5))+TAU*R/v*dice(key,0,5),
  at(t,_,out=out0){
   const lap=TAU*R/v
   for(let i=0;i<count;i++){
     const arm=i===0?0:i<=left?-1:1,rank=i===0?0:i<=left?i:i-left,back=rank*apart*slope+(i?.25*(dice(key,i,1)-.5):0),off=arm*rank*apart
     // Right of the way is outside where the ring turns left.
     const q=R-side*off,k=side*v/R,b=a+k*(t-dice(key,0,5)*lap-back/v),s=sin(b),c=cos(b)
     S[0]=x+q*s;S[3]=q*k*c;S[6]=-q*k*k*s;S[2]=z+q*c;S[5]=-q*k*s;S[8]=-q*k*k*c;S[1]=top-.02*back;S[4]=S[7]=0
     for(let m=0;m<3;m++){const w=.35+.3*dice(key,i,2+m),p=w*t+TAU*dice(key,i,5+m);S[m]+=.11*sin(p);S[3+m]+=.11*w*cos(p);S[6+m]-=.11*w*w*sin(p)}
     fly(out,i*STRIDE,body,MODES.flap,body.beat*(t-back/v),1,.55,t,1,0,1)
   }
   return out
  }}
}

// Crows sit, look about, and fly straight to the next perch with even beats.
// Without perches they take places on the roofs, or at the height of home.
function crows({seed=1,count=3,row,home,clear=null,perches=[]}){
 const body=bodyOf({long:.48,span:.91,mass:.566,beat:4.2,shy:15,...row,speeds:{walk:.8,fly:13.5,...row?.speeds}}),key=seedOf(seed),SLOT=58
 const L=6,W=6+L+36,rows=new Float64Array(count*W).fill(NaN),spot=new Float64Array(4),from=new Float64Array(4)
 function seat(i,n,to){
   const m=floor(perches.length/count)
   if(m>0||perches.length){const p=perches[m>0?i+count*floor(m*dice(key,i,2*n)):(i+n)%perches.length];for(let a=0;a<4;a++)to[a]=p[a]??0;return}
   const s=home.r*sqrt(dice(key,i,2*n)),a=TAU*dice(key,i,2*n+1)
   to[0]=home.x+s*sin(a);to[2]=home.z+s*cos(a);to[1]=clear?clear(to[0],to[2]):home.y??0;to[3]=TAU*dice(key,i,2*n+1e6)
 }
 // The way from seat n-1 to seat n: a leap, up into a cruise, down with wide wings.
 function plan(i,n){
   const o=i*W,q=rows
   if(q[o]===n)return o
   seat(i,n-1,from);seat(i,n,spot)
   const dx=spot[0]-from[0],dz=spot[2]-from[2],d=hypot(dx,dz)
   q[o]=n;q[o+1]=SLOT*(n+.7*dice(key,i,n+2e6));q[o+2]=q[o+3]=0;q[o+4]=from[3];q[o+5]=spot[3]
   for(let a=0;a<3;a++){q[o+6+a]=from[a];q[o+9+a]=spot[a]}
   if(d<4)return o
   const s=dx/d,c=dz/d,v=min(body.fly,d/3.4),y0=from[1]+body.stand,y1=spot[1]+body.stand
   // Over whatever stands in between.
   let top=max(y0,y1)+min(6,.09*d)
   if(clear)for(let k=2;k<23;k++)top=max(top,clear(from[0]+dx*k/24,from[2]+dz*k/24)+2.5)
   const T0=max(2.6,1.35*.5*d/v,(top-y0)/2),T1=max(2.6,1.35*.5*d/v,(top-y1)/3)
   q[o+2]=T0;q[o+3]=T1
   const mx=from[0]+.5*dx,mz=from[2]+.5*dz,P=PUSH,on=1.7,up=2
   fit(q,o+12,T0,from[0]+.5*P*on*s,on*s,3*s,mx,v*s,0);fit(q,o+18,T0,y0+.5*P*up,up,.5,top,0,0);fit(q,o+24,T0,from[2]+.5*P*on*c,on*c,3*c,mz,v*c,0)
   fit(q,o+30,T1,mx,v*s,0,spot[0],0,-3*s);fit(q,o+36,T1,top,0,0,y1,0,1.6);fit(q,o+42,T1,mz,v*c,0,spot[2],0,-3*c)
   return o
 }
 const out0=new Float32Array(count*STRIDE)
 return {count,stand:body.stand,stride:body.stride,body,
  at(t,_,out=out0){
   for(let i=0;i<count;i++){
     let n=floor(t/SLOT);if(t<SLOT*(n+.7*dice(key,i,n+2e6)))n--
     const o=plan(i,n),q=rows,p=i*STRIDE,u=t-q[o+1],P=PUSH,T0=q[o+2],T1=q[o+3],end=T0?P+T0+T1:0,h=T0?atan2(q[o+9]-q[o+6],q[o+11]-q[o+8]):q[o+5]
     if(u>=end){
       // After landing it folds its wings and turns to where the perch looks.
       const s=u-end,f=T0&&s<.45?1-smooth(s/.45):0,c=floor(t/23),l=t-23*c-3-15*dice(key,i,c+3e6),preen=s>4&&l>0&&l<4
       for(let a=0;a<3;a++){out[p+a]=q[o+9+a];out[p+3+a]=0}
       out[p+6]=turn(h+turn(q[o+5]-h)*smooth(s/.9));out[p+7]=.95*f;out[p+8]=0;out[p+9]=preen?MODES.preen:MODES.perch;out[p+10]=0;out[p+11]=out[p+12]=f;out[p+13]=preen?l:s
       continue
     }
     const left=end-u
     if(u<P){for(let a=0;a<3;a++){const v=q[o+13+6*a];S[a]=q[o+12+6*a]-.5*P*v+.5*v*u*u/P;S[3+a]=v*u/P;S[6+a]=v/P}}
     else if(u<P+T0)onCurve(q,o+12,u-P)
     else onCurve(q,o+30,u-P-T0)
     const steer=u<1?smooth(u/.5):1-smooth((.7-left)/.5),down=smooth((u-P-T0-.35*T1)/.5)
     const effort=max(u<2?1-.5*smooth((u-.6)/1.4):0,left<FLARE+.3?smooth((FLARE+.3-left)/.6):0,.5*(1-down))
     const mode=left<FLARE?MODES.land:u<1.2?MODES.rise:effort<.08?MODES.glide:MODES.flap
     const x=min(u,4),phase=body.beat*u+(body.burst-body.beat)*(x-x*x/8)
     fly(out,p,body,mode,phase,u<P?smooth(u/P):1,effort,mode===MODES.land?FLARE-left:u,steer,u<1?q[o+4]:h,smooth(u/.16))
   }
   return out
  }}
}

// Starlings before they go to roost. Each minds only its seven nearest, however far they are
// (Ballerini et al. 2008, PNAS 105:1232): it flies as they do, does not lose them and keeps
// out of their way, more so ahead and behind than beside. What the whole flock does, its way
// round the roost and how far it stretches, is known for all times. What the birds do in it
// is counted in ticks of an eighth of a second, in episodes that all begin from one relaxed
// flock. While an episode ends, the next has begun already, and every bird changes over to
// its place there. So a seek never counts more than an episode.
function murmuration({seed=1,count=300,row,home,clear=null}){
 const body=bodyOf({long:.21,span:.4,mass:.083,beat:10,shy:8,...row,speeds:{walk:.5,...row?.speeds,fly:10}}),key=seedOf(seed),N=count
 const HZ=8,DT=1/HZ,LONG=18,OVER=6,TICKS=(LONG+OVER)*HZ+4,K=9,MIND=7
 // Nearest neighbours .9 m apart, .34 birds in a cubic metre, and 1 : 2.8 : 5.6: from the ten
 // flocks of Ballerini et al. 2008 (Animal Behaviour 76:201, table 1).
 const DENSE=.34,AIM=.9,I1=(N/DENSE/(PI/6*2.8*5.6))**(1/3),halves=[.58*I1,1.35*I1,2.5*I1]
 const v=body.fly,R=max(26,.62*home.r),r=max(6,.13*home.r)
 const y=max(home.y??0,over(clear,home.x,home.z,R+r+halves[2])+halves[0]*1.5+9)
 const roam=roaming({x:home.x,y,z:home.z,R,r,v,w:.16*v,high:min(5,.08*home.r),key,g:0})
 // A turn runs through the flock: whoever is on one side begins it a little earlier.
 const lead=TAU*dice(key,0,1),lx=.013*sin(lead),lz=.013*cos(lead)
 // The hull at a time: half sizes and how it lies. It breathes and swings round slowly, and
 // waves run along it: to the side, up and down, and in its width.
 const hull=new Float64Array(8),beats=[0,1,2,3,4,5,6,7].map(i=>[.13+.16*dice(key,1,i),TAU*dice(key,2,i)])
 function shape(t){
   const b=i=>sin(beats[i][0]*t+beats[i][1]),a=b(0)*.16,c=b(1)*.2
   hull[0]=halves[0]*(1+a);hull[1]=halves[1]*(1+c);hull[2]=halves[2]*(1-.5*a-.6*c+.12*b(2))
   const h=.02*t+.55*b(3)+beats[5][1];hull[3]=sin(h);hull[4]=cos(h)
   hull[5]=.24*t+beats[6][1];hull[6]=.31*t+beats[7][1];hull[7]=-.19*t+beats[4][1]+1.2*b(4)
 }
 // At the share p of its length: how far its middle lies aside and up, and how wide it is.
 let aside=0,above=0,broad=1,plain=false
 function wave(p){
   if(plain){aside=above=0;broad=1;return}
   aside=.75*hull[1]*sin(1.7*p+hull[5]);above=.7*hull[0]*sin(2.1*p+hull[6]);broad=1+.42*sin(2.4*p+hull[7])
 }
 // From shares of the hull to metres.
 function placed(X,o,p,s,q){
   wave(p);q=q*hull[1]*broad+aside;p*=hull[2]
   X[o]=p*hull[3]+q*hull[4];X[o+1]=s*hull[0]+above;X[o+2]=p*hull[4]-q*hull[3]
 }
 // --- one tick. X: places as seen from the point that leads the flock, V: velocities.
 const dist=new Float64Array(K),A=new Float64Array(3*N),will=new Float64Array(2*N)
 for(let i=0;i<N;i++){will[2*i]=1.1+.9*dice(key,i,40);will[2*i+1]=TAU*dice(key,i,41)}
 const heads=new Int32Array(4096),links=new Int32Array(N),cells=new Int32Array(3*N)
 function neighbours(X,near){
   const c=2.5*AIM
   heads.fill(-1)
   for(let i=0;i<N;i++){
     const a=floor(X[3*i]/c),b=floor(X[3*i+1]/c),d=floor(X[3*i+2]/c),h=(imul(a,73856093)^imul(b,19349663)^imul(d,83492791))&4095
     cells[3*i]=a;cells[3*i+1]=b;cells[3*i+2]=d;links[i]=heads[h];heads[h]=i
   }
   for(let i=0;i<N;i++){
     const x=X[3*i],y=X[3*i+1],z=X[3*i+2],a=cells[3*i],b=cells[3*i+1],d=cells[3*i+2],o=K*i
     let n=0
     const take=j=>{
       const p=X[3*j]-x,q=X[3*j+1]-y,s=X[3*j+2]-z,l=p*p+q*q+s*s
       if(n===K&&l>=dist[K-1])return
       let k=n<K?n++:K-1
       for(;k&&dist[k-1]>l;k--){dist[k]=dist[k-1];near[o+k]=near[o+k-1]}
       dist[k]=l;near[o+k]=j
     }
     for(let g=1;;g++){
       n=0
       if(g>2){for(let j=0;j<N;j++)if(j!==i)take(j);break}
       for(let u=-g;u<=g;u++)for(let v=-g;v<=g;v++)for(let w=-g;w<=g;w++){
         const h=(imul(a+u,73856093)^imul(b+v,19349663)^imul(d+w,83492791))&4095
         for(let j=heads[h];j>=0;j=links[j])if(j!==i&&cells[3*j]===a+u&&cells[3*j+1]===b+v&&cells[3*j+2]===d+w)take(j)
       }
       // Nobody outside the cells may be nearer than those that were found.
       if(n===K&&dist[K-1]<=(g*c)**2)break
     }
     for(;n<K;n++)near[o+n]=i
   }
 }
 function tick(X,V,near,t,n,own,seats){
   roam(t);shape(t)
   if(n%4===0){neighbours(X,near);if(seats)for(let i=0;i<N;i++)placed(seats,3*i,calm[3*i],calm[3*i+1],calm[3*i+2])}
   const e=hypot(S[3],S[4],S[5]),ux=S[3]/e,uy=S[4]/e,uz=S[5]/e,sh=hull[3],ch=hull[4]
   for(let i=0;i<N;i++){
     const o=3*i,x=X[o],y=X[o+1],z=X[o+2]
     let ax=0,ay=0,az=0,mx=0,my=0,mz=0,cx=0,cy=0,cz=0
     for(let k=0;k<K;k++){
       const j=3*near[K*i+k],p=X[j]-x,q=X[j+1]-y,s=X[j+2]-z
       if(k<MIND){mx+=V[j];my+=V[j+1];mz+=V[j+2];cx+=p;cy+=q;cz+=s}
       // Someone ahead or behind counts as nearer than someone beside.
       const l=p*p+q*q+s*s,g=p*ux+q*uy+s*uz,d=sqrt(max(1e-6,l-.55*g*g))
       if(d<REACH){
         const f=PRESS*(1-d/REACH)**2/sqrt(l+1e-6);ax-=f*(p-.3*g*ux);ay-=f*(q-.3*g*uy);az-=f*(s-.3*g*uz)
       }
       if(l<.36){const f=26*(.6-sqrt(l))/sqrt(l+1e-6);ax-=f*p;ay-=f*q;az-=f*s}
     }
     ax+=1.5*(mx/MIND-V[o])+.05*cx/MIND-.45*V[o];ay+=1.5*(my/MIND-V[o+1])+.05*cy/MIND-.5*V[o+1];az+=1.5*(mz/MIND-V[o+2])+.05*cz/MIND-.45*V[o+2]
     // It likes its part of the flock a little, so that it need not go far when the episode changes.
     if(seats){ax+=.12*(seats[o]-x);ay+=.12*(seats[o+1]-y);az+=.12*(seats[o+2]-z)}
     // Whoever is outside of the hull comes back in.
     const a=x*sh+z*ch,b=x*ch-z*sh,p=a/hull[2]
     wave(max(-1.2,min(1.2,p)))
     const q=(b-aside)/(hull[1]*broad),s=(y-above)/hull[0],m=sqrt(p*p+q*q+s*s)
     if(m>.9){const f=-PULL*(m-.9)/m;const g=f*p*1.2,h=f*q*1.3;ax+=g*sh+h*ch;az+=g*ch-h*sh;ay+=2.6*f*s}
     // And everybody has a will of its own.
     const w=will[2*i],c=own+will[2*i+1]
     A[o]=ax+1.5*sin(w*t+c);A[o+1]=ay+.9*sin(.8*w*t+2*c);A[o+2]=az+1.5*sin(1.13*w*t+3*c)
   }
   for(let i=0;i<3*N;i++){V[i]+=DT*max(-9,min(9,A[i]));X[i]+=DT*V[i]}
 }
 const REACH=1.5*AIM,PRESS=5,PULL=7
 // The relaxed flock, in shares of the hull, which has no waves yet.
 let calm=null
 function relaxed(){
   if(calm)return calm
   const X=new Float64Array(3*N),V=new Float64Array(3*N),near=new Int32Array(K*N);shape(0);plain=true
   for(let i=0;i<N;i++){
     const c=2*dice(key,i,20)-1,a=TAU*dice(key,i,21),s=.95*dice(key,i,22)**(1/3),l=sqrt(1-c*c)*s
     placed(X,3*i,l*sin(a),c*s,l*cos(a))
   }
   for(let n=0;n<90;n++)tick(X,V,near,0,n,0)
   for(let i=0;i<N;i++){
     const x=X[3*i],z=X[3*i+2],p=(x*hull[3]+z*hull[4])/hull[2];wave(p)
     X[3*i]=p;X[3*i+2]=(x*hull[4]-z*hull[3]-aside)/(hull[1]*broad);X[3*i+1]=(X[3*i+1]-above)/hull[0]
   }
   plain=false
   return calm=X
 }
 const episodes=[]
 let clock=0
 function episode(k,until){
   let e=episodes.find(q=>q.k===k)
   if(!e){
     const c=relaxed()
     // Two are heard at a time. The oldest gives its memory to the new one.
     if(episodes.length<3)episodes.push(e={X:new Float64Array(3*N),V:new Float64Array(3*N),near:new Int32Array(K*N),seats:new Float64Array(3*N),ways:new Float32Array(3*N*TICKS)})
     else e=episodes.reduce((a,b)=>b.used<a.used?b:a)
     e.k=k;e.t0=k*LONG-OVER;e.n=1;e.V.fill(0);shape(e.t0)
     for(let i=0;i<N;i++)placed(e.X,3*i,c[3*i],c[3*i+1],c[3*i+2])
     e.ways.set(e.X)
   }
   e.used=++clock
   for(;e.n<=until;e.n++){tick(e.X,e.V,e.near,e.t0+(e.n-1)*DT,e.n-1,TAU*dice(key,k,60),e.seats);e.ways.set(e.X,3*N*e.n)}
   return e
 }
 const out0=new Float32Array(N*STRIDE),B=new Float64Array(9),M=new Float64Array(12)
 // Ticks are the knots of a cubic B-spline: velocity and pull are smooth as well.
 function read(e,t){
   const x=(t-e.t0)*HZ,j=floor(x),u=x-j,w=1-u
   M[0]=w*w*w/6;M[1]=(3*u*u*u-6*u*u+4)/6;M[2]=(3*w*w*w-6*w*w+4)/6;M[3]=u*u*u/6
   M[4]=-w*w/2*HZ;M[5]=(3*u*u-4*u)/2*HZ;M[6]=(4*w-3*w*w)/2*HZ;M[7]=u*u/2*HZ
   M[8]=w*HZ*HZ;M[9]=(3*u-2)*HZ*HZ;M[10]=(3*w-2)*HZ*HZ;M[11]=u*HZ*HZ
   return 3*N*j
 }
 function add(e,o,i,f,g,h){
   const q=e.ways
   for(let a=0;a<3;a++){
     const j=o+3*i+a,p=q[j],r=q[j+3*N],s=q[j+6*N],t=q[j+9*N]
     const x=M[0]*p+M[1]*r+M[2]*s+M[3]*t,v=M[4]*p+M[5]*r+M[6]*s+M[7]*t,w=M[8]*p+M[9]*r+M[10]*s+M[11]*t
     B[a]+=f*x;B[3+a]+=f*v+g*x;B[6+a]+=f*w+2*g*v+h*x
   }
 }
 return {count,stand:body.stand,stride:body.stride,body,episode:LONG,change:OVER,
  at(t,_,out=out0){
   const k=floor(t/LONG),e=episode(k,floor((t-k*LONG+OVER)*HZ)+3),late=(k+1)*LONG-OVER,x=t-late
   const f=x>=0?episode(k+1,floor(x*HZ)+3):null
   let g0=0,g1=0,g2=0
   if(f){ramp(x,OVER);g0=J0;g1=J1;g2=J2}
   for(let i=0;i<N;i++){
     B.fill(0)
     add(e,read(e,t),i,1-g0,-g1,-g2)
     if(f)add(f,read(f,t),i,g0,g1,g2)
     const d1=1-lx*B[3]-lz*B[5],d2=-lx*B[6]-lz*B[8]
     roam(t-lx*B[0]-lz*B[2])
     for(let a=0;a<3;a++){S[6+a]=S[6+a]*d1*d1+S[3+a]*d2+B[6+a];S[3+a]=S[3+a]*d1+B[3+a];S[a]+=B[a]}
     bout(t,2.2+2*dice(key,i,30),.8,dice(key,i,31))
     fly(out,i*STRIDE,body,BEAT>.05?MODES.flap:MODES.glide,body.beat*t+dice(key,i,32),1-.25*(1-BEAT),.5*BEAT,BOUT,1,0,1)
   }
   return out
  }}
}
