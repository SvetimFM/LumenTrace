// Animals that somebody has asked for: the kind `animal` of scene.made. "Ten elephants on
// the bridge" are ten records. Each has its place and does there what its kind does: it
// grazes, looks about, washes. does.path sends it along a way with feet that do not slide,
// does.roam lets it wander within so many metres. The skins themselves are drawn by
// animals.js with everything else that lives.
import {beatOf,species,speciesOf} from './species.js?v=a24778a34563'
import {drawBeast,beastOf,beastLevel,has as beast} from './beasts.js?v=a24778a34563'
import {drawBird,birdOf,birdLevel,MODES,lookOf,solidsOf} from './birds.js?v=a24778a34563'
import {drawSwimmer,swimmerKit,has as swimmer} from './swimmers.js?v=a24778a34563'
import {drawFlutter,flutterKit,flutterLevel,has as flutter} from './flutters.js?v=a24778a34563'
import {facetsOf,skinOf} from './skin.js?v=a24778a34563'
import {geometrySide} from './spatial.js?v=a24778a34563'
import {formats} from './world.js?v=a24778a34563'
import {waterBase} from './water.js?v=a24778a34563'
import {shoalAt,hasShoal} from './shoal.js?v=a24778a34563'
import {strideOf} from './gaits.js?v=a24778a34563'
import {rideWave} from './afloat.js?v=a24778a34563'
import {strollFlock} from './strollers.js?v=a24778a34563'

const {abs,atan2,cos,floor,hypot,max,min,PI,round,sin}=Math,TAU=2*PI
const hash=(a,b=0)=>{const s=sin(a%9973*127.1+b*311.7)*43758.5453;return s-floor(s)}
const solverOf=row=>beast(row.name)?'beast':swimmer(row.name)?'swimmer':flutter(row.name)?'flutter':row.plan==='bird'&&lookOf(row.name)?'bird':null
const box=row=>{const w=(row.size?.[0]??.3*row.long)/2;return {lo:[-w,0,-row.long/2],hi:[w,row.tall,row.long/2]}}
export const rowOf=r=>speciesOf(String(r.what).slice(7))
let list=null
export default {kind:'animal',own:true,
 names:()=>list??=species.filter(solverOf).map(row=>({name:row.name,label:row.label,words:[...row.words,row.latin.toLowerCase(),'animal'],size:[row.size?.[0]??.3*row.long,row.tall,row.long],group:'Animals'})),
 build:()=>[],
 box:r=>{const row=rowOf(r);return row?box(row):{lo:[-.2,0,-.2],hi:[.2,.4,.2]}},
 moves:()=>true,
}
// Sizes in steps of a tenth, so that a herd of all sizes needs few skins.
const grade=k=>max(.05,k<.3?round(k*20)/20:round(k*10)/10)
const sized=new Map()
function rowAt(row,k){
 if(k===1)return row
 const key=row.name+k
 let r=sized.get(key)
 if(!r)sized.set(key,r={...row,long:row.long*k,tall:row.tall*k,size:row.size?.map(v=>v*k),span:row.span*k,area:row.area*k*k,stride:row.stride&&row.stride*k})
 return r
}
// A way along the corners of does.path: straight, with the heading eased round the corners.
const ways=new WeakMap()
function wayAlong(d){
 let way=ways.get(d)
 if(way)return way
 const p=d.loop?[...d.path,d.path[0]]:d.path,at=[0]
 for(let i=1;i<p.length;i++)at.push(at[i-1]+hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]))
 const long=at.at(-1)||1,head=i=>atan2(p[i+1][0]-p[i][0],p[i+1][2]-p[i][2]),n=p.length-1
 const find=s=>{let i=0;while(i<n-1&&s>at[i+1])i++;return i}
 const wrap=s=>d.loop?(s%long+long)%long:max(0,min(long,s))
 way={long,at(s,o){
   s=wrap(s)
   const i=find(s),l=at[i+1]-at[i]||1,t=(s-at[i])/l,h=head(i),ease=min(l/2,1.5),u=s-at[i]
   o[0]=p[i][0]+(p[i+1][0]-p[i][0])*t;o[1]=p[i][2]+(p[i+1][2]-p[i][2])*t
   const other=u<ease?(i?head(i-1):d.loop?head(n-1):h):l-u<ease?(i<n-1?head(i+1):d.loop?head(0):h):h,k=u<ease?.5-u/ease/2:l-u<ease?.5-(l-u)/ease/2:0
   let q=other-h;q-=TAU*round(q/TAU);o[2]=h+q*k
   return o
 },high(s){s=wrap(s);const i=find(s);return p[i][1]+(p[i+1][1]-p[i][1])*(s-at[i])/(at[i+1]-at[i]||1)}}
 ways.set(d,way);return way
}
const acts={cat:['sit','wash','lie','look'],beast:['graze','stand','look','graze'],hunter:['look','stand','roar','look']}
const S=new Float32Array(14),pose=new Float64Array(8),P=[0,0,0],roams=new Map()
const swimLevel=px=>px<19?0:px<56?1:px<164?2:px<430?3:4
const cost=(kit,level)=>facetsOf(kit.spec,level)
// A close view can afford a finer head without leaving the rest
// of the school with only silhouettes. Hold the ceiling steady
// through turns. The angular scale is independent of render size.
export function animalBudget(s,scale,live){
 if(!live)return 7000
 if(!hasShoal(s))return 3000
 return scale>=1.5*geometrySide?7000:5100
}
// Estimate the apparent direction of a swimmer through a level
// interface. The cone encloses either orientation of the film and
// the radius of the skin. Keep a silhouette outside it for the sun.
function gateOf(s){
 const [,w,h]=formats[s.sensor||0],slope=.5*hypot(w,h)/(s.lens||30)
 const [x,y,z]=s.target,yaw=round(20*(s.yaw||0))/20,pitch=round(20*(s.pitch||0))/20
 const u=sin(yaw),v=cos(yaw),c=cos(pitch),d=sin(pitch)
 const level=waterBase(s,x,z)
 return (p,L)=>{
   const X=p[0]-x,Z=p[2]-z,D=u*X+v*Z,H=y-level
   const depth=level-p[1],r=hypot(X,Z)
   // One fixed-point correction to the apparent depth is enough
   // here. Leave room for waves and the quantised camera angle.
   const f=max(.01,H+.65*depth)
   const Y=depth>0&&H>0?H+depth/Math.sqrt(1.333**2+(1.333**2-1)*(r/f)**2):y-p[1]
   const ahead=D*c+Y*d,off=hypot(X*v-Z*u,D*d-Y*c)
   const margin=max(.01,ahead)*slope+.51*L+.044*hypot(r,Y)
   const rim=max(0,(off-margin)/(.36*margin+.03))
   return .001+.999/(1+4*(off/margin)**4+26*rim**2)
 }
}
// Allocate a silhouette to each visible member before refining any
// one animal. The largest projected facets go first. The school cannot
// thin out just because its nearest member is filling the frame.
function dress(school,s,scale,free){
 const plan=new Map(),[x,y,z]=s.target
 let reserved=0
 if(school){
   const visible=[],inFrame=gateOf(s)
   for(const {body,state} of school.values()){
     const px=scale*body.L/max(.15,hypot(x-state[0],y-state[1],z-state[2]))
     if(px<1.5)continue
     const row=speciesOf(body.name),kit=swimmerKit(rowAt(row,body.L/row.long))
     visible.push({state,px,importance:px*px*inFrame(state,body.L),kit,id:body.id,level:0,goal:swimLevel(px),n:cost(kit,0)})
   }
   visible.sort((a,b)=>b.px-a.px)
   for(const f of visible)if(f.n<=free-reserved){plan.set(f.id,f);reserved+=f.n}
   for(;;){
     let next,priority=0
     for(const f of plan.values()){
       if(f.level>=f.goal||cost(f.kit,f.level+1)-f.n>free-reserved)continue
       const q=f.importance/f.n
       if(q>priority){priority=q;next=f}
     }
     if(!next)break
     reserved-=next.n;next.n=cost(next.kit,++next.level);reserved+=next.n
   }
   // Give the first skin cast to the largest visible subject.
   // Record order may start with a small fish behind the lens.
   let first
   for(const f of plan.values())if(!first||f.importance>first.importance)first=f
   if(first)skinOf(first.kit.bodies,first.kit.spec,first.level)
 }
 return {plan,reserved}
}
// Draws the animals among the records. begin(first,end,record). Returns the next free place.
export function drawAsked(s,scale,parts,at,free,begin,ground=()=>0,water=null){
 const mine=(s.made??[]).filter(r=>r.what.startsWith('animal:'))
 if(!mine.length)return at
 const school=shoalAt(s),outfit=dress(school,s,scale,free)
 const [cx,cy,cz]=s.target,first=at,far=mine.map(r=>[hypot(r.at[0]-cx,r.at[1]-cy,r.at[2]-cz),r]).sort((a,b)=>a[0]-b[0])
 for(const [,r] of far){
   const base=rowOf(r);if(!base)continue
   const k=grade(typeof r.size==='number'?r.size:1),row=rowAt(base,k),kind=solverOf(base),id=r.id,t=s.time,d=r.does,own=hash(id)
   let x=r.at[0],y=r.at[1],z=r.at[2],yaw=r.turn?.[0]??0,v=0,way=null,go=0,rise=null
   if(d?.path?.length>1){
     way=wayAlong(d);v=+d.speed||(kind==='bird'||kind==='flutter'?row.speeds.fly:kind==='swimmer'?row.speeds.swim:row.speeds.walk)||1
     go=v*t;if(!d.loop&&go>way.long){go=way.long;v=0}
     way.at(go,P);x=P[0];z=P[1];yaw=P[2];y=way.high(go);rise=way.high
   }
   const swimming=outfit.plan.get(id)
   if(school?.has(id)&&!swimming)continue
   if(swimming)outfit.reserved-=swimming.n
   const px=swimming?.px??scale*max(row.long,row.span??0,row.tall)/max(.15,hypot(x-cx,y-cy,z-cz)),room=free-(at-first)-outfit.reserved
   if(px<1.5)continue
   const fit=(level,costs)=>{while(level>0&&costs[level]>room)level--;return costs[level]>room?-1:level}
   let end=at
   if(kind==='beast'){
     const kit=beastOf(row),level=fit(beastLevel(px),[130,420,1100,2600,4600]);if(level<0)continue
     const list=/cat|lion|tiger|leopard/.test(row.name)?acts.cat:/wolf|fox|bear|tyranno|raptor/.test(row.name)?acts.hunter:acts.beast,slot=(t+own*50)/(14+12*own),act=list[floor(hash(id,floor(slot))*4)]
     let a={way:way??{long:0,at(_,o){o[0]=x;o[1]=z;o[2]=yaw;return o}},s:go,v,L:v?strideOf(v,kit.hip):undefined,act:v?'go':act,since:slot%1*(14+12*own)},floor_=rise?()=>y:()=>y
     if(d?.roam>0){
       const key=[id,x,z,d.roam,row.name,k].join()
       let f=roams.get(key);if(!f){if(roams.size>300)roams.clear();roams.set(key,f=strollFlock({seed:id*977+5,row,hip:kit.hip,home:{x,z,r:+d.roam}}))}
       a=f.at(t,s.startles??[])[0];floor_=(X,Z)=>y+ground(X,Z)-ground(x,z)
     }
     end=drawBeast(parts,at,kit,{...a,time:t,seed:id},level,floor_)
   }else if(kind==='bird'){
     const kit=birdOf(row)
     const flies=v>2.2||r.at[1]>ground(r.at[0],r.at[2])+30&&!way,slot=t*.21+own*9,peck=!v&&hash(id,floor(slot))<.45
     // Feet and folded wings vary with the species. Fit the actual mesh.
     let level=birdLevel(px)
     while(level>=0&&solidsOf(kit,level,!flies)>room)level--
     if(level<0)continue
     S.set([x,y,z,v*sin(yaw),0,v*cos(yaw),yaw,0,0,v?flies?MODES.flap:MODES.walk:peck?MODES.peck:MODES.stand,flies?t*beatOf(row,v)+own:go/(row.stride??.8*row.long),flies?1:0,flies?.7:0,v?t%60+2:slot%1/.21])
     if(water&&row.speeds.swim&&!flies){
       const level=water.level(x,z)
       if(level!=null&&abs(level-y)<.08){
         S[1]=level+.004;S[9]=MODES.swim;S[10]=t*max(.36,v/(.7*row.long))+own
         rideWave(S,0,row,water.waves)
       }
     }
     end=drawBird(parts,at,kit,S,0,level,t,id,1)
   }else if(kind==='swimmer'){
     const kit=swimming?.kit??swimmerKit(row)
     let level=swimming?.level??swimLevel(px)
     while(level>=0&&cost(kit,level)>room)level--
     if(level<0)continue
     if(!swimming){
       // Without a way it swims on the spot. Its lowest point is where the record says.
       const beat=max(.12,v?v/(.7*row.long):.22*(row.speeds.swim??.5)/(.7*row.long))
       S.set([x,y+.5*row.tall+(v?0:.04*row.tall*sin(t*.7+own*6)),z,0,0,v,yaw,.04*sin(t*.4+own*9),0,7,t*beat+own,0,v?1:.45,1])
     }
     end=drawSwimmer(parts,at,kit,swimming?.state??S,0,level,t,id)
   }else if(kind==='flutter'){
     const kit=flutterKit(row),level=fit(flutterLevel(px),[30,80,260,600]);if(level<0)continue
     const f=t*1.3+own*20,sway=v?0:min(.5,6*row.long)
     pose.set([x+sway*sin(f),y+.5*row.tall+sway*.5*sin(f*1.7),z+sway*sin(f*.77+1),v?yaw:f*.8,0,.2*sin(f*2),t*(row.beat??20)+own,1])
     end=drawFlutter(parts,at,kit,pose,level)
   }
   if(end>at)begin(at,end,{made:r.id,name:row.name,label:row.label,seed:id,i:0})
   at=end
 }
 return at
}
