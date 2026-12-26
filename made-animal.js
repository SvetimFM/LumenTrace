// Animals that somebody has asked for: the kind `animal` of scene.made. "Ten elephants on
// the bridge" are ten records. Each has its place and does there what its kind does: it
// grazes, looks about, washes. does.path sends it along a way with feet that do not slide,
// does.roam lets it wander within so many metres. The skins themselves are drawn by
// animals.js with everything else that lives.
import {beatOf,species,speciesOf} from './species.js?v=1f299a82ae99'
import {drawBeast,beastOf,beastLevel,has as beast} from './beasts.js?v=1f299a82ae99'
import {drawBird,birdOf,birdLevel,MODES,lookOf} from './birds.js?v=1f299a82ae99'
import {drawSwimmer,swimmerKit,has as swimmer} from './swimmers.js?v=1f299a82ae99'
import {drawFlutter,flutterKit,flutterLevel,has as flutter} from './flutters.js?v=1f299a82ae99'
import {strideOf} from './gaits.js?v=1f299a82ae99'
import {strollFlock} from './strollers.js?v=1f299a82ae99'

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
// Draws the animals among the records. begin(first,end,record). Returns the next free place.
export function drawAsked(s,scale,parts,at,free,begin,ground=()=>0){
 const mine=(s.made??[]).filter(r=>r.what.startsWith('animal:'))
 if(!mine.length)return at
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
   const px=scale*max(row.long,row.span??0,row.tall)/max(.15,hypot(x-cx,y-cy,z-cz)),room=free-(at-first)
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
     const kit=birdOf(row),level=fit(birdLevel(px),[60,260,900,2000,4000]);if(level<0)continue
     const flies=v>2.2||r.at[1]>ground(r.at[0],r.at[2])+30&&!way,slot=t*.21+own*9,peck=!v&&hash(id,floor(slot))<.45
     S.set([x,y,z,v*sin(yaw),0,v*cos(yaw),yaw,0,0,v?flies?MODES.flap:MODES.walk:peck?MODES.peck:MODES.stand,flies?t*beatOf(row,v)+own:go/(row.stride??.8*row.long),flies?1:0,flies?.7:0,v?t%60+2:slot%1/.21])
     end=drawBird(parts,at,kit,S,0,level,t,id,1)
   }else if(kind==='swimmer'){
     const kit=swimmerKit(row),level=fit(px<20?0:px<60?1:px<200?2:px<700?3:4,[130,420,1100,2600,4600]);if(level<0)continue
     // Without a way it swims on the spot. Its lowest point is where the record says.
     const beat=max(.12,v?v/(.7*row.long):.22*(row.speeds.swim??.5)/(.7*row.long))
     S.set([x,y+.5*row.tall+(v?0:.04*row.tall*sin(t*.7+own*6)),z,0,0,v,yaw,.04*sin(t*.4+own*9),0,7,t*beat+own,0,v?1:.45,1])
     end=drawSwimmer(parts,at,kit,S,0,level,t,id)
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
