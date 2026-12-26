// Animals on four legs that have a place and a plan. A plan is a list of stays: for each
// stretch of time a spot of the home and something to do there, and one walk to the next
// spot. All of it follows from the seed and the number of the stretch, so any moment can be
// asked for by itself. A fright breaks the plan: the animal runs to where it is safe, stays
// there to look back, and takes the plan up again from there.
import {wayOf,onWay,strideOf} from './gaits.js?v=0e2865b371bb'
const {atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math,TAU=2*PI
const hash=(a,b=0,c=0)=>{const s=sin(a%9973*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
// What they do between walks, and how often: [act, share].
const habits={
 cat:[['sit',.3],['wash',.25],['lie',.3],['look',.15]],
 squirrel:[['graze',.45],['sit',.3],['look',.25]],
 hunter:[['look',.45],['sit',.3],['stand',.25]],
 grazer:[['graze',.65],['look',.2],['stand',.15]],
}
const habitOf=({name,eats=''})=>/cat|lion|tiger|leopard/.test(name)?'cat':/squirrel|rat$|rabbit|hedgehog/.test(name)?'squirrel':/fox|wolf|bear|raccoon|tyranno|raptor/.test(name)?'hunter':'grazer'
const restless={cat:95,squirrel:11,hunter:26,grazer:42}
// hip: how high the hips are. free(x,z): may it stand there. shade: how much it likes the
// middle of the home, where the sun is, is nobody's business yet.
export function strollFlock({seed=1,count=1,row,home,hip=.25,free=()=>true}){
 const kind=habitOf(row),SLOT=restless[kind]*(.8+.4*hash(seed,1)),walk=row.speeds.walk??.8,run=min(row.speeds.run??5,kind==='cat'||kind==='squirrel'?5.5:9),room=max(.5,home.r-.6*(row.long??.5))
 const spots=new Map(),ways=new Map(),safe=new Map()
 function spot(i,k){
   const key=i+','+k;let p=spots.get(key)
   if(p)return p
   if(home.line){
     // On top of a wall there is one good place, and whoever has it keeps it.
     const [x,z]=home.line,u=(2*hash(seed,2)-1)*max(0,home.r-.5)
     p=[home.x+u*x,home.z+u*z,atan2(x,z)+(hash(seed,3)<.5?PI:0)]
   }else for(let n=0;n<8;n++){
     // Squirrels stay near where they were, the others go anywhere.
     const a=TAU*hash(seed+i*17,k,n),d=room*sqrt(hash(seed+i*17,k,n+20))*(n>5?.5:.92);p=[home.x+d*sin(a),home.z+d*cos(a),TAU*hash(seed+i*17,k,n+40)]
     if(free(p[0],p[1]))break
   }
   if(spots.size>400)spots.clear()
   spots.set(key,p);return p
 }
 const clear=(x,z,X,Z)=>{const d=hypot(X-x,Z-z),n=max(1,floor(d/.45));for(let i=1;i<=n;i++)if(!free(x+(X-x)*i/n,z+(Z-z)*i/n))return false;return true}
 function actOf(i,k){let u=hash(seed+i*31,k,3);for(const [act,w] of habits[kind])if((u-=w)<=0)return act;return 'stand'}
 const go=(from,to)=>{
   const key=[...from,...to].map(v=>v.toFixed(3)).join()
   let w=ways.get(key)
   if(!w){
     if(ways.size>200)ways.clear()
     // Who stays where it is keeps looking the same way.
     ways.set(key,w=hypot(from[0]-to[0],from[1]-to[1])<1e-6?{long:0,from:to[2],to:to[2],at(_,o){[o[0],o[1],o[2]]=to;return o}}:wayOf(...from,...to,24,1.5*(row.long??.5)))
   }
   return w
 }
 // Away from a fright, as far as there is a free line, to a place that sees the home.
 function refuge(p,e){
   const key=p[0].toFixed(2)+p[1].toFixed(2)+e.time;let q=safe.get(key)
   if(q)return q
   const away=atan2(p[0]-e.at[0],p[1]-e.at[2]),far=kind==='cat'||kind==='squirrel'?11:26;let best=0
   q=[p[0],p[1],away]
   for(let n=0;n<11;n++){
     const a=away+(n%2?1:-1)*((n+1)>>1)*.26,x=s=>p[0]+s*sin(a),z=s=>p[1]+s*cos(a);let s=0
     while(s<far&&free(x(s+.5),z(s+.5)))s+=.5
     const good=s*(1-.05*n);if(good>best&&clear(x(s),z(s),home.x,home.z)){best=good;q=[x(s),z(s),a]}
   }
   if(safe.size>100)safe.clear()
   safe.set(key,q);return q
 }
 const o=[0,0],P=[0,0,0]
 function plan(i,t,from,until,off){
   const k=floor((t+off)/SLOT),t0=k*SLOT-off,A=from&&k<=until?from:spot(i,k-1),B=spot(i,k),way=go(A,B),L=strideOf(walk,hip),stay=SLOT*(.1+.25*hash(seed+i*13,k,5))
   const T=onWay(way.long,walk,L,t-t0-stay,o)
   const before=t<t0+stay
   // Who has far to go comes late, so everybody hurries just enough.
   if(stay+T>.96*SLOT){const v=walk*(stay+T)/(.8*SLOT),M=strideOf(v,hip);onWay(way.long,v,M,(t-t0-stay)*1,o);return {way,s:o[0],v:o[1],L:M,act:before?actOf(i,k-1):o[1]>.02?'go':actOf(i,k),since:before?9:max(0,t-t0-stay-way.long/v-1)}}
   return {way,s:o[0],v:o[1],L,act:before&&!(from&&k<=until)?actOf(i,k-1):before?'look':t-t0-stay<T?'go':actOf(i,k),since:before?SLOT*.3:max(0,t-t0-stay-T)}
 }
 function where(i,t,list,n=list.length,off=SLOT*hash(seed,i,8)){
   for(let j=n-1;j>=0;j--){
     const e=list[j],wait=.18+.2*hash(seed,i,j)
     if(t<=e.time+wait||t-e.time>4*SLOT+60)continue
     const was=where(i,e.time+wait,list,j,off);was.way.at(was.s,P)
     const p=[P[0],P[1],P[2]],d=hypot(p[0]-e.at[0],p[1]-e.at[2]),fear=(row.shy??4)*(.35+.9*e.loud)
     if(d>fear)continue
     const to=refuge(p,e),off2=floor((e.time+wait+off)/SLOT)+1,t1=off2*SLOT-off
     // It turns on its heel: the way begins the way it will run.
     const start=[p[0],p[1],to[2]],way=go(start,to),L=strideOf(run,hip)
     if(t<t1+.001||way.long<.3&&t<t1){const T=onWay(way.long,run,L,t-e.time-wait,o);return {way,s:o[0],v:o[1],L,act:o[1]>.02?'go':'look',since:max(0,t-e.time-wait-T)}}
     return plan(i,t,to,off2,off)
   }
   return plan(i,t,null,-1,off)
 }
 return {count,at:(t,list=[])=>Array.from({length:count},(_,i)=>where(i,t,home.line?[]:list))}
}
