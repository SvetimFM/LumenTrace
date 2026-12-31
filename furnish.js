// How the things of a room stand in it. The plan of a kind of interior
// (dist/interiors.js) is a few lines of text, no code. One thing to do on a
// line, in this order, each in the space that the lines before it have left:
//   run SIDE names   side by side along a wall, as many as fit
//   isles names      lines of things across the floor with aisles between them
//   rows names       rows on both sides of a way in the middle, all looking the
//                    same way, as in a church or a class, on one side only
//                    where the room is too narrow for that
//   fill names       in what is still free, not in perfect rows
//   spot PLACE name  one thing at a place
//   hang names       from the ceiling
//   wall SIDE names  on a wall, above what stands there
//   on HOST names    on the tops of what stands already
// SIDE    bar (the long wall farther from the door), seat (the other one), back,
//         front (below the window), long (both long walls), all (without front),
//         window (the wall with the windows of a room upstairs, or else the back)
// PLACE   window, corner, door, back, centre, bar, seat
// names   a|b|c takes turns, for a spot the first of them that fits, a?b one of
//         them for the whole room. name$rrggbb
//         has that colour, name=substance is made of it, $r1|r2 of the room's
//         own choice: a set of chairs has one colour.
// Options, a word and its number in metres:
//   from1.5 to-1   the part of a wall, from the front or from the left, a number
//                  below 0 counts from the other end, to70% is a share of it
//   off1.2         so far from the wall: a counter with room behind it for those
//                  who serve and a way for them to get there
//   behind         at the wall behind such a counter, and only there
//   keep.9         stays free before it, for those who stand there
//   gap.1          between two of them, aisle1.2 between two lines
//   n4 %.8         at most so many, and each with that chance
//   y1.6           how high, y60% of a room that may be very high, p2.2 how far
//                  from one to the next
//   turn180        turned from the way it would look by itself
//   loose.05       out of line, and a little turned, as things in use are
//   over=a|b       above every one of these, over=door above the door
//   plain          neither stretched nor squeezed to fill the wall
//   line           what hangs does so in one line along the middle, without a
//                  gap if it joins
//   main           what the room is there for: all else goes before it does
//   either         with its long side to the wall if that fits, as a bed in a corner
//   wide5 slim5    only in a room at least 5 m wide, only in one that is not,
//   deep6 flat6    and the same for its depth
// Names of dist/interiors.js `sets` are small groups: a table with its chairs.
import {kinds,parse} from './things.js?v=a24778a34563'
import {drawnAt,setPart} from './parts.js?v=a24778a34563'
import {support} from './solid-outline.js?v=a24778a34563'
import {extents,inTheWay} from './solids.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {sets} from './interiors.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
const {abs,min,max,sin,cos,floor,ceil,round,hypot}=Math
const RAD=Math.PI/180,CELL=.1
// A room upstairs says where its windows are, and the ways into other rooms:
// windows:[{side,from,to,sill,head,deep,way}], side back, left, right or front,
// from and to along that wall. What is higher than the sill stays deep away from
// it (half a metre if nobody says), and nothing hangs there. A way has a sill of
// 0 and way:true: the furniture leaves a path from the door to it.
// Half the width of a person, as dist/walk.js has it, and a hand's breadth.
export const BODY=.34,EASE=.04
// A way for one person, and the least room behind a counter for those who serve.
const WAY=.9,SERVE=.85,TIGHT=.06
// Only the first thing of a group: a counter for whom there is no room for stools.
const alone=p=>({...p,parts:[p.parts[0]],box:turnBox(p.parts[0].o.box,p.parts[0].u,p.parts[0].v,p.parts[0].turn)})

// Does a solid stand in the way of people? The rule of dist/walk.js.
export const stops=(q,foot=0)=>inTheWay(q[3])&&(q[10]<101||q[10]>=200)&&abs(q[14])<.1&&q[1]+extents(q)[1]>foot+.36&&q[1]-extents(q)[1]<foot+2.25
const outlines=new Map(),push=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
const nothing=()=>[Infinity,-Infinity,Infinity,-Infinity]
const boxOf=list=>list.reduce((b,q)=>[min(b[0],q[0]-support(q,[-1,0,0])),max(b[1],q[0]+support(q,[1,0,0])),min(b[2],q[2]-support(q,[0,0,-1])),max(b[3],q[2]+support(q,[0,0,1]))],nothing())
const joined=list=>list.reduce((b,q)=>[min(b[0],q[0]),max(b[1],q[1]),min(b[2],q[2]),max(b[3],q[3])],nothing())
// What a row covers of the floor, as a whole and where nobody can walk:
// [least u, most u, least v, most v]. high: its top, low: its lowest point.
export function outlineOf(name){
 let o=outlines.get(name)
 if(o)return o
 if(!kinds[name])throw Error('No such thing: '+name)
 const row=parse(kinds[name]),A=[]
 for(const p of row.solids)if(drawnAt(p,1))setPart(A,push,p,{x:0,y:0,z:0,yaw:0,seed:1},{},[])
 const way=A.filter(q=>stops(q))
 o={row,box:boxOf(A),foot:way.length?boxOf(way):null,high:max(...A.map(q=>q[1]+support(q,[0,1,0]))),low:min(...A.map(q=>q[1]-support(q,[0,-1,0])))}
 outlines.set(name,o)
 return o
}
// The box about a turned box. A thing at turn 0 looks away from the front.
const turnBox=([a,b,c,d],u,v,turn)=>{
 const C=cos(turn*RAD),S=sin(turn*RAD),m=(a+b)/2,n=(c+d)/2,w=(b-a)/2,l=(d-c)/2,W=abs(w*C)+abs(l*S),L=abs(w*S)+abs(l*C)
 return [u+m*C+n*S-W,u+m*C+n*S+W,v-m*S+n*C-L,v-m*S+n*C+L]
}

// name$rrggbb|rrggbb=substance: a thing, its colour and what it is made of.
function named(word,pick){
 const [,name,colours,material]=/^([^$=]+)(?:\$([0-9a-f|]+))?(?:=([a-z-]+))?$/.exec(word)??[]
 if(!name)throw Error('No such name in a plan: '+word)
 const list=colours?.split('|'),f={}
 if(list)f.colour=parseInt(list[floor(pick*list.length)],16)
 if(material){f.material=substanceId(material);if(f.material===undefined)throw Error('No such substance: '+material)}
 return {name,f}
}
// A group of things, or a single one.
export function pieceOf(word,pick=0,country=''){
 const {name,f}=named(word,pick),text=sets[name+'/'+country]??sets[name]
 const parts=text?text.trim().split('\n').map(line=>{
   const [first,u,v,turn,...rest]=line.trim().split(/\s+/),own=named(first,pick),q={name:own.name,f:{...f,...own.f},u:+u,v:+v,turn:+turn,y:0,share:1,loose:0}
   for(const o of rest)if(o==='top')q.top=true;else if(o[0]==='y')q.y=+o.slice(1);else if(o[0]==='%')q.share=+o.slice(1);else if(o[0]==='&')q.loose=+o.slice(1);else throw Error('A group has a word that nobody can read: '+o)
   if(![q.u,q.v,q.turn,q.y,q.share,q.loose].every(Number.isFinite))throw Error('A group has a line that nobody can read: '+line.trim())
   return q
 }):[{name,f,u:0,v:0,turn:0,y:0,share:1,loose:0}]
 for(const q of parts)q.o=outlineOf(q.name)
 // What stands on the table does so on its first thing.
 for(const q of parts)if(q.top)q.y+=parts[0].o.row.tops?.[0]?.[1]??parts[0].o.high
 const box=joined(parts.filter(q=>q.y<1.9).map(q=>turnBox(q.o.box,q.u,q.v,q.turn))),{row}=parts[0].o
 // tall: without what lies on its table, which may do so before a window.
 return {name,parts,box,row,joins:!!row.joins,high:max(...parts.map(q=>q.y+q.o.high)),tall:max(...parts.filter(q=>q.y<.3||q.y>1).map(q=>q.y+q.o.high))}
}

const words=new Map(),acts=['run','isles','rows','fill','spot','hang','wall','on']
const sidesNamed=['bar','seat','back','front','long','all','window'],places={run:sidesNamed,wall:sidesNamed,spot:['window','corner','door','back','centre','bar','seat']}
export function readPlan(text){
 let plan=words.get(text)
 if(plan)return plan
 plan=text.trim().split('\n').map(line=>{
   const [act,...rest]=line.trim().split(/\s+/),q={act}
   if(!acts.includes(act))throw Error('A plan has a line that nobody can read: '+line.trim())
   if(['run','spot','wall','on'].includes(act))q.at=rest.shift()
   if(places[act]&&!places[act].includes(q.at)||!rest.length)throw Error('A plan has a line without a place or a name: '+line.trim())
   // Six digits after a bar are one more colour, anything else one more name.
   q.names=(rest.shift()??'').split('?').map(v=>v.split('|').reduce((list,w)=>/^[0-9a-f]{6}$/.test(w)&&list.length?[...list.slice(0,-1),list.at(-1)+'|'+w]:[...list,w],[]))
   for(const o of rest){
     const [,word,number,part]=/^(from|to|off|keep|gap|aisle|turn|loose|wide|slim|deep|flat|n|%|y|p)(-?[\d.]+)(%?)$/.exec(o)??[]
     if(word)q[word==='%'?'share':word]=part?{part:number/100}:+number
     else if(o==='plain'||o==='behind'||o==='line'||o==='main'||o==='either')q[o]=true
     else if(o.startsWith('over='))q.over=o.slice(5)
     else throw Error('A plan has an option that nobody can read: '+o)
   }
   return q
 })
 words.set(text,plan)
 return plan
}

// The things of a room: [{name,o,f,u,v,y,turn,su,seed,cord}] in its own frame,
// and the places where somebody sits or stands. The same room is always the same.
export function furnish({a,b,d,top,door,seed,country='',front=.17,posts=[],clear=[],middle=null,windows=null},text){
 const random=rng(lotSeed(seed,0,0,551)),v0=front,nu=max(1,ceil((b-a)/CELL-.001)),nv=max(1,ceil((d-v0)/CELL-.001))
 // Two maps of the floor: where something stands, and what has to stay free, 1
 // for everybody, 2 behind a counter.
 const solid=new Uint8Array(nu*nv),keep=new Uint8Array(nu*nv),groups=[],hung=[]
 // Even the thinnest thing takes one cell.
 const span=(p,q,o,n)=>{const i=floor((p-o)/CELL+.3);return [max(0,i),min(n,max(i+1,ceil((q-o)/CELL-.3)))]}
 const some=([p,q,r,s],f)=>{
   const [i0,i1]=span(p,q,a,nu),[j0,j1]=span(r,s,v0,nv)
   for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)if(f(j*nu+i))return true
   return false
 }
 const mark=(layer,r,value=1)=>{some(r,k=>{layer[k]=layer[k]===1?1:value})}
 const within=([p,q,r,s])=>p>=a-.02&&q<=b+.02&&r>=v0-.02&&s<=d+.02
 // How high a thing may be, where a window or a way asks for it.
 const lower=windows?.length?new Float32Array(nu*nv).fill(99):null
 const free=(r,behind,high=0)=>within(r)&&!some(r,k=>solid[k]||(behind?keep[k]!==2:keep[k])||lower&&lower[k]<high),open=r=>!some(r,k=>solid[k])
 const pad=([p,q,r,s],m)=>[p-m,q+m,r-m,s+m]
 // Columns stand before anything else does.
 for(const r of posts)mark(solid,r)
 // Whoever opens the door has room inside.
 const {u:du,half:dw}=door
 const beside=windows?dw+.05:max(.75,dw+.05)
 mark(keep,[du-beside,du+beside,v0,v0+(door.deep??1.35)])
 // Where people walk through, as to the stairs, nothing is parked.
 for(const r of clear)mark(keep,r)
 // In a room that is much wider than deep the counter faces the door, and what
 // else would stand at the back goes to one side.
 const width=b-a,deep=d-v0,flat=deep<4.6&&width>1.4*deep
 const barLeft=abs((b-du)-(du-a))<.3?random()<.5:du-a>b-du,far=barLeft?'left':'right',other=barLeft?'right':'left'
 const sideOf=at=>at==='bar'?(flat?'back':far):at==='seat'?other:at==='window'?windows?.find(w=>!w.way)?.side??'back':at==='back'&&flat&&!windows?far:at
 const sidesOf=at=>at==='long'?[far,other]:at==='all'?['left','back','right']:[sideOf(at)]
 // A point at a wall: t along it, o from it, and the way that looks inward.
 const onWall=(side,t,o)=>side==='left'?[a+o,v0+t,90]:side==='right'?[b-o,v0+t,-90]:side==='back'?[a+t,d-o,180]:[a+t,v0+o,0]
 const across=side=>side==='back'||side==='front',lengthOf=side=>across(side)?width:deep,depthOf=side=>across(side)?deep:width
 const strip=(side,t,T,o,O)=>{const [u,v]=onWall(side,t,o),[U,V]=onWall(side,T,O);return [min(u,U),max(u,U),min(v,V),max(v,V)]}
 // Where the windows and the ways are, along their walls.
 const holes={left:[],right:[],back:[],front:[]}
 for(const {side,from,to,sill=0,head=2.05,deep:far=.5,way}of windows??[]){
   const o=across(side)?a:v0,hole=[max(0,from-o),min(lengthOf(side),to-o)],r=strip(side,...hole,0,far)
   holes[side].push([...hole,sill,head])
   some(r,k=>{lower[k]=min(lower[k],sill)})
   if(way)mark(keep,r)
 }
 if(windows)holes.front.push([du-dw-.08-a,du+dw+.08-a,0,(door.tall??2.05)+.08])
 // t runs from left to right as whoever looks at the wall from outside sees it
 // or the other way round: things keep their own right side by this sign.
 const hand=side=>side==='left'||side==='back'?-1:1
 const place=(piece,u,v,turn,{su=1,loose=0,rank=0}={})=>{
   const own=[]
   for(const q of piece.parts){
     const lot=[random(),random(),random(),random()]
     if(lot[0]>=q.share)continue
     const wild=q.loose||loose,pu=q.u*su+wild*(2*lot[1]-1),pv=q.v+wild*(2*lot[2]-1),C=cos(turn*RAD),S=sin(turn*RAD)
     own.push({name:q.name,o:q.o,f:q.f,u:u+pu*C+pv*S,v:v-pu*S+pv*C,y:q.y,turn:turn+q.turn+wild*160*(2*lot[3]-1),su:q.o.row.joins?su:1,seed:floor(random()*2**32),cord:0})
   }
   const group={piece,own,u,v,turn,su,rank,name:piece.name,on:[]}
   groups.push(group)
   // r: where nobody can walk. A crate or a cushion takes its place as well.
   for(const q of own)if(q.y<1.9){
     const wide=b=>turnBox(b.map((x,i)=>i<2?x*q.su:x),q.u,q.v,q.turn)
     if(q.o.foot)q.r=wide(q.o.foot)
     if(q.o.high>.06)mark(solid,wide(q.o.box))
   }
   return group
 }
 const pieces=({names})=>{const list=names[floor(random()*names.length)],pick=random();return list.map(w=>pieceOf(w,pick,country))}
 const spanOf=(q,L)=>{const at=x=>x.part?x.part*L:x<0?L+x:x;return [at(q.from??0),min(L,q.to===undefined?L:at(q.to))]}
 const called=(g,list)=>list.includes(g.name)||list.includes(g.piece.parts[0].name)

 function run(q,side){
   const gap=q.gap??0,{behind}=q,counter=q.off>.5&&!behind,boxed=p=>({p,box:turnBox(p.box,0,0,turn)}),deepest=list=>max(...list.map(({box})=>box[3]-box[2]))
   let turn=q.turn??0,list=pieces(q).map(boxed)
   // A table that would reach across a narrow room stands along its wall. What
   // has a back never turns it to the room.
   if(!counter&&!behind&&!list[0].p.joins&&depthOf(side)<deepest(list)+WAY){
     turn+=90
     const along=list.map(({p})=>boxed(p))
     if(deepest(along)+WAY<=depthOf(side))list=along;else turn-=90
   }
   if(counter&&depthOf(side)<SERVE+deepest(list)+WAY)list=list.map(({p})=>boxed(alone(p)))
   const wide=({box})=>box[1]-box[0],depth=deepest(list),least=min(...list.map(wide)),joins=list[0].p.joins&&!q.plain&&!(turn%180)
   const ahead=behind?0:q.keep??(list[0].p.row.stands||list[0].p.row.seats?.length?.7:0)
   // In a narrow room there is less space behind the counter, never less than
   // one person needs, and before it only the way along it.
   const off=counter?max(SERVE,min(q.off,depthOf(side)-depth-max(ahead,WAY)-.05)):q.off??0
   if(behind&&served[side]-depth<.6)return 0
   let [from,to]=spanOf(q,lengthOf(side)),left=q.n??99,next=0
   const all=left
   let last=0
   if(q.to?.part)to=max(to,from+least+.02)
   // Those who serve get behind the counter at its far end.
   if(counter&&lengthOf(side)-to<WAY)to=lengthOf(side)-WAY
   if(counter&&across(side)&&from<WAY&&du>(a+b)/2){to+=from<.05?WAY:0;from=max(from,WAY)}
   // Before a window goes what is low enough for it, beside it the rest.
   const highs=list.map(({p})=>p.tall),lowest=min(...highs),highest=max(...highs)
   const under=e=>{
     if(!lower)return 99
     let most=99
     some(strip(side,e,e+CELL,off,off+depth),k=>{most=min(most,lower[k])})
     return most>=highest?99:highs.filter(h=>h<=most).length
   }
   const every=list
   const fits=e=>free(strip(side,e,e+CELL,off,off+depth),behind,lowest)&&(!ahead||open(strip(side,e,e+CELL,off+depth,min(off+depth+ahead,depthOf(side)-.02))))
   for(let t=from;t<to-.05&&left>0;){
     let e=t
     const roof=under(t)
     while(e+CELL<=to+.001&&fits(e)&&under(e)===roof)e+=CELL
     const L=e-t
     if(roof<99){const some=[...highs].sort((p,q)=>p-q)[roof-1];list=every.filter(({p})=>p.tall<=some)}else list=every
     if(!list.length){t=max(e,t+CELL);continue}
     if(L<least*(joins?.8:1)){t=max(e+(lower?0:CELL),t+CELL);continue}
     // As many as fit. What belongs side by side is stretched to end at the wall.
     const plan=[]
     let used=0
     while(plan.length<left){
       const p=list[next%list.length],w=wide(p),more=w+(plan.length?gap:0)
       if(used+more>L+(joins?.35*w:.001))break
       plan.push(p);used+=more;next++
     }
     // Only what belongs side by side gives way, a chest between shelves keeps its size.
     const total=su=>plan.reduce((n,o)=>n+wide(o)*(o.p.joins?su:1),gap*max(0,plan.length-1)),flex=()=>plan.reduce((n,o)=>n+(o.p.joins?wide(o):0),0)
     while(joins&&plan.length&&total(.72)>L+.001){plan.pop();next--}
     if(!plan.length){t=max(e+(lower?0:CELL),t+CELL);continue}
     const su=joins&&flex()&&(plan.length<left||total(1)>L)?min(1.2,max(.72,(L-total(0))/flex())):1
     const slack=max(0,L-total(su)),more=joins||q.plain?0:min(gap||.3,slack/(plan.length+1))
     let at=t+(joins||q.plain?0:(slack-more*(plan.length-1))/2)
     const start=at
     for(const {p,box} of plan){
       const own=p.joins?su:1,w=(box[1]-box[0])*own
       if(random()<(q.share??1)){
         // The middle of its box comes to the middle of its part of the wall.
         const m=(box[0]+box[1])/2*own,[u,v,way]=onWall(side,at+w/2+hand(side)*-m*(side==='front'||side==='right'?1:1),off-box[2]+.005)
         place(p,u,v,way+turn,{su:own,loose:q.loose,rank:joins?2:1})
       }
       at+=w+gap+more
     }
     if(off>.5)mark(keep,strip(side,start,at,0,off),2)
     if(ahead)mark(keep,strip(side,start,at,off+depth,off+depth+ahead))
     left-=plan.length;last=at
     t=e+(lower?0:CELL)
   }
   if(counter&&left<all){
     served[side]=off
     // The way in for those who serve, at the far end, stays free.
     mark(keep,strip(side,last,min(last+WAY,lengthOf(side)),0,off+depth))
   }
   return all-left
 }
 // A counter that finds no room at its wall stands at another one, and what
 // belongs behind it goes with it.
 const served={},moved={}
 function runs(q){
   for(const side of sidesOf(q.at)){
     if(q.behind)run(q,moved[side]??side)
     else if(q.off>.5){
       const walls=[side,...['back',far,other].filter(o=>o!==side)],at=walls.find(o=>run(q,o))??walls.find(o=>run({...q,from:0,to:undefined},o))
       if(at)moved[side]=at
     }
     else run(q,side)
   }
 }
 function isles(q){
   const list=pieces(q),aisle=q.aisle??1.2,w=max(...list.map(p=>p.box[3]-p.box[2])),l=list[0].box[1]-list[0].box[0],tall=max(...list.map(p=>p.tall)),[from,to]=spanOf(q,deep)
   // Lines run from the door to the back, so that one sees into the aisles. As
   // many as the free width takes, with the same way between all of them.
   const clear=u=>{
     const strip=t=>[u-aisle+.02,u+w+aisle-.02,v0+t,v0+t+CELL],own=t=>[u,u+w,v0+t,v0+t+CELL]
     let t=from
     while(t<to&&!(free(own(t),false,tall)&&open(strip(t))))t+=CELL
     let e=t
     while(e+CELL<=to&&free(own(e),false,tall)&&open(strip(e)))e+=CELL
     return [t,e]
   }
   let next=0,lines=0
   const good=[],done=[]
   for(let u=a;u+w<=b+.001;u+=CELL){const [t,e]=clear(u);good.push({u,t,e,n:floor((e-t)/l+.02)})}
   const usable=good.filter(g=>g.n>0)
   if(!usable.length)return
   const first=usable[0].u,last=usable.at(-1).u,count=1+floor((last-first)/(w+aisle)+.001)
   for(let i=0;i<count&&lines<(q.n??99);i++){
     const u=count>1?first+(last-first)*i/(count-1):(first+last)/2,g=usable.reduce((p,o)=>abs(o.u-u)<abs(p.u-u)?o:p)
     if(done.some(o=>abs(o-g.u)<w+aisle-.2))continue
     done.push(g.u)
     const n=g.n,s=(g.e-g.t-n*l)/2,turned=q.turn??0
     for(let j=0;j<n;j++){
       const p=list[next++%list.length],m=(p.box[0]+p.box[1])/2,k=(p.box[2]+p.box[3])/2
       place(p,g.u+w/2-k,v0+g.t+s+l*(j+.5)+m,90+turned,{rank:2,loose:q.loose})
     }
     mark(keep,[g.u-aisle,g.u+w+aisle,v0+g.t+s,v0+g.e-s])
     lines++
   }
 }
 // Pews and desks: the same number on both sides of the way to the front.
 function rows(q){
   const list=pieces(q),way=q.aisle??1.3,off=q.off??.95,A=middle?middle[0]+.08:a+off,B=middle?middle[1]-.08:b-off,c=(A+B)/2,l=max(...list.map(p=>p.box[3]-p.box[2])),pitch=q.p??max(.92,l+.05),[from,to]=spanOf(q,deep)
   const least=min(...list.map(p=>(p.box[1]-p.box[0])*(p.joins?.72:1))),both=(B-A-way)/2>=least-.05
   const blocks=both?[[A,c-way/2],[c+way/2,B]]:du>(a+b)/2?[[A,b-way]]:[[a+way,B]]
   let next=0,left=q.n??99
   for(let v=v0+from;v+l<=v0+to+.001&&left>0;v+=pitch,left--)for(const [s,e] of blocks){
     // Of several lengths the one that fits best.
     const L=e-s,wide=p=>p.box[1]-p.box[0],p=list[0].joins?list.reduce((a,b)=>abs(Math.log(L/wide(b)))<abs(Math.log(L/wide(a)))?b:a):list[next++%list.length]
     const w=wide(p),n=p.joins?max(1,round(L/w)):floor((L+.05)/(w+.05)),su=p.joins?min(1.2,max(.72,L/(n*w))):1
     for(let i=0;i<n;i++){
       const u=p.joins?s+L/2+(i-(n-1)/2)*w*su:s+L*(i+.5)/n,r=[u-w*su/2,u+w*su/2,v,v+l]
       if(r[0]<s-.05||r[1]>e+.05||!free(r,false,p.tall)||random()>=(q.share??1))continue
       place(p,u-(p.box[0]+p.box[1])/2*su,v-p.box[2],q.turn??0,{su,loose:q.loose,rank:2})
     }
   }
 }
 function fill(q){
   const list=pieces(q),gap=q.gap??WAY,w=min(...list.map(p=>p.box[1]-p.box[0])),l=min(...list.map(p=>p.box[3]-p.box[2]))
   const [from,to]=spanOf(q,deep),steps=(L,s)=>max(1,floor((L+gap)/(s+gap))),nx=steps(width,w),nz=steps(to-from,l)
   let left=q.n??99,next=floor(random()*list.length)
   for(let j=nz-1;j>=0;j--)for(let i=0;i<nx&&left>0;i++){
     if(random()>=(q.share??1))continue
     const p=list[next%list.length],wild=min(.12,gap*.12)
     // A group can stand either way round, and along a room that is too narrow
     // for it to stand across and leave a way past.
     ways:for(const across of q.turn?[0]:[0,90]){
       const box=across?turnBox(p.box,0,0,across):p.box,W=box[1]-box[0],D=box[3]-box[2]
       const u0=a+W/2+(width-W)*(nx>1?i/(nx-1):.5),z0=v0+from+D/2+(to-from-D)*(nz>1?j/(nz-1):.5)
       if(W>width||D>to-from)continue
       for(const [x,z] of [[0,0],[.25,0],[-.25,0],[0,.25],[0,-.25],[.5,0],[-.5,0],[0,.5],[0,-.5],[.5,.5],[-.5,.5]]){
         const u=min(max(u0+x+wild*(2*random()-1),a+W/2),b-W/2),v=min(max(z0+z+wild*(2*random()-1),v0+D/2),d-D/2),r=[u-W/2,u+W/2,v-D/2,v+D/2]
         if(!free(r,false,p.tall)||!open(pad(r,gap-.03))||nx<2&&j<nz-1&&max(r[0]-a,b-r[1])<min(gap,.85))continue
         const half=random()<.5&&!q.turn,s=half?-1:1,m=(box[0]+box[1])/2,n=(box[2]+box[3])/2
         place(p,u-s*m,v-s*n,(q.turn??across)+(half?180:0),{loose:q.loose})
         next++;left--
         break ways
       }
     }
   }
 }
 const spot=q=>{for(const p of pieces(q))if(stand(p,q))return}
 function stand(p,q){
   const turned=q.turn??0,box=turnBox(p.box,0,0,turned),W=box[1]-box[0],m=(box[0]+box[1])/2,tries=[]
   const wallAt=(side,t)=>{const [u,v,way]=onWall(side,t+hand(side)*-m,(q.off??0)-box[2]+.01);tries.push([u,v,way+turned])}
   const along=(side,list)=>{for(const k of list)wallAt(side,W/2+.02+k*max(0,lengthOf(side)-W-.04))}
   const away=du-a>b-du,centred=[.5,.35,.65,.2,.8,.05,.95]
   if(q.at==='window')along(windows?sideOf('window'):'front',away?[0,.12,.25,.4,.75,1]:[1,.88,.75,.6,.25,0])
   else if(q.at==='door')for(const far of [.8,1.1,1.5])for(const s of away?[1,-1]:[-1,1])wallAt('front',du+s*(far+W/2)-a)
   else if(q.at==='corner'){along('back',away?[0,1]:[1,0]);along(away?'left':'right',[1,.8]);along(away?'right':'left',[1,.7,0])}
   else if(q.at==='centre'){for(const k of [.5,.6,.42,.7,.34])for(const x of [.5,.4,.6,.3,.7])tries.push([a+width*x-m,v0+deep*k-(box[2]+box[3])/2,turned])}
   else along(sideOf(q.at),centred)
   // Its long side first: the way past it is wider.
   if(q.either){
     const [A,B,C,D]=p.box,W=D-C,L=B-A,long=[],back=(turn,u,v)=>{const [i,,k]=turnBox(p.box,0,0,turn);long.push([u-i,v-k,turn])}
     for(const v of [d-L-.01])for(const [turn,u] of away?[[90,a+.01],[-90,b-W-.01]]:[[-90,b-W-.01],[90,a+.01]])back(turn,u,v)
     for(const k of [1,.85,.7,.5,.25,0])for(const turn of [180,0])for(const u of away?[a+.01,b-L-.01]:[b-L-.01,a+.01])back(turn,u,v0+.01+k*max(0,deep-W-.02))
     tries.unshift(...long)
   }
   for(const [u,v,turn] of tries){
     const r=turnBox(p.box,u,v,turn)
     if(!free(r,false,p.tall)||q.gap&&!open(pad(r,q.gap)))continue
     place(p,u,v,turn,{loose:q.loose,rank:q.main?20:1})
     const ahead=q.keep??(p.row.stands?.length?.7:0)
     if(ahead)mark(keep,turnBox([p.box[0],p.box[1],p.box[3],p.box[3]+ahead],u,v,turn))
     return true
   }
 }
 // The grid of ceiling lights and the lights above counters are
 // independent. Leave the first fixture and its cord clear when both
 // layouts choose the same space.
 const lights=[]
 function mount(p){
   if(p.o.row.light){
     const {o,u,v,y,turn,su,cord}=p
     const [x,X,z,Z]=turnBox(o.box.map((n,i)=>i<2?n*su:n),u,v,turn)
     const low=y+o.low,high=y+o.high+cord
     if(lights.some(b=>x<b.X&&X>b.x&&z<b.Z&&Z>b.z&&low<b.high&&high>b.low))return false
     lights.push({x,X,z,Z,low,high})
   }
   hung.push(p)
   return true
 }
 // What hangs: over things that stand, or in a net below the ceiling.
 function hang(q){
   const list=pieces(q),at=[]
   if(q.over==='door')at.push([du,.32,0])
   else if(q.over){for(const g of groups)if(called(g,q.over.split('|')))at.push([g.u,g.v,g.turn])}
   else if(q.line){const p=q.p??4.5,n=max(1,round((deep-1)/p)),c=middle?(middle[0]+middle[1])/2:(a+b)/2;for(let j=0;j<n;j++)at.push([c,v0+.5+(deep-1)*(j+.5)/n,q.turn??90])}
   else{
     const p=q.p??2.4,nx=max(1,round(width/p)),nz=max(1,round((deep-.6)/p))
     for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)at.push([a+width*(i+.5)/nx,v0+.3+(deep-.6)*(j+.5)/nz,q.turn??90])
   }
   // What is one piece all along the room is as long as it needs to be.
   const long=p=>q.line&&p.row.joins?(deep-1)/at.length/(p.box[1]-p.box[0]):1
   const n=min(q.n??99,at.length)
   for(let i=0;i<n;i++){
     const [u,v,turn]=at[floor((i+.5)*at.length/n)],p=list[i%list.length],{o}=p.parts[0],y=q.y?min(q.y.part?q.y.part*top:q.y,top-o.high-.03):top-o.high-.005
     if(random()>=(q.share??1))continue
     mount({name:p.parts[0].name,o,f:p.parts[0].f,u,v,y,turn,su:long(p),seed:floor(random()*2**32),cord:o.row.cord!==undefined?max(0,top-y-o.high):0})
   }
 }
 const covered={}
 function wall(q,side){
   if(side==='front'&&!windows)return
   const L=lengthOf(side),[from,to]=spanOf(q,L),list=pieces(q).filter(p=>p.box[1]-p.box[0]<=to-from),y=q.y??1.2,own=covered[side]??=[],gap=q.gap??.15
   if(!list.length)return
   // Does something stand before this part of the wall that would hide it?
   const hidden=(t,T,y,h)=>groups.some(g=>g.own.some(o=>{
     const r=turnBox(o.o.box.map((x,i)=>i<2?x*o.su:x),o.u,o.v,o.turn),s=strip(side,t,T,0,.4)
     return r[0]<s[1]-.02&&r[1]>s[0]+.02&&r[2]<s[3]-.02&&r[3]>s[2]+.02&&o.y+o.o.high>y+.02&&o.y+o.o.low<y+h
   }))
   const pierced=(t,T,y,h)=>holes[side].some(([s,e,l,k])=>t<e+.04&&T>s-.04&&y<k&&y+h>l)
   let at=from,left=q.n??99,next=0
   const spots=[]
   while(at<to&&spots.length<left){
     const p=list[next%list.length],w=p.box[1]-p.box[0],h=p.high
     if(at+w>to+.001)break
     const bad=y+h>top-.02||hidden(at,at+w,y,h)||pierced(at,at+w,y,h)||own.some(([s,e,l,k])=>at<e+gap-.01&&at+w>s-gap+.01&&y<k&&y+h>l)
     if(bad){at+=CELL;continue}
     spots.push({p,at,w,h});next++
     at+=max(q.p??0,w+(p.joins?0:gap))
   }
   // In the middle of what is free rather than all at one end.
   const slack=spots.length&&!spots[0].p.joins&&!own.length?min(.5,max(0,to-spots.at(-1).at-spots.at(-1).w)/2):0
   for(let {p,at,w,h} of spots){
     if(slack&&!hidden(at+slack,at+slack+w,y,h)&&!pierced(at+slack,at+slack+w,y,h))at+=slack
     if(random()>=(q.share??1))continue
     const {o,f,name}=p.parts[0],m=(p.box[0]+p.box[1])/2,[u,v,turn]=onWall(side,at+w/2+hand(side)*-m,-p.box[2]+.004)
     if(!mount({name,o,f,u,v,y,turn,su:1,seed:floor(random()*2**32),cord:0}))continue
     own.push([at,at+w,y,y+h])
   }
 }
 function on(q){
   const list=pieces(q),hosts=groups.filter(g=>called(g,q.at.split('|'))&&g.piece.parts[0].o.row.tops)
   if(!hosts.length)return
   const slots=hosts.flatMap(g=>g.piece.parts[0].o.row.tops.map(t=>({g,t,used:g.used??=[]}))),count=q.n??slots.length
   for(let i=0;i<count;i++){
     const p=list[i%list.length],w=(p.box[1]-p.box[0])/2,l=(p.box[3]-p.box[2])/2,skip=random()>=(q.share??1),shift=random()
     if(skip)continue
     for(let k=0;k<slots.length;k++){
       const {g,t:[u,y,v,W,D],used}=slots[(floor((i+.5)*slots.length/count)+k)%slots.length],su=g.su
       if(w>W*su+.08||l>D+.12)continue
       const room=max(0,W*su-w),x=[(2*shift-1)*.5,-.6,.6,-1,1,0,-.3,.3].map(f=>f*room).find(x=>used.every(([a,b])=>x+w<a||x-w>b))
       if(x===undefined)continue
       used.push([x-w-.02,x+w+.02])
       const turned=g.turn+(q.turn??0),C=cos(g.turn*RAD),S=sin(g.turn*RAD),pu=u*su+x,pv=v+(2*random()-1)*max(0,D-l)*.5,m=(p.box[0]+p.box[1])/2,n=(p.box[2]+p.box[3])/2
       for(const r of p.parts){
         const c=cos(turned*RAD),z=sin(turned*RAD),ru=r.u-m,rv=r.v-n
         g.on.push({name:r.name,o:r.o,f:r.f,u:g.u+pu*C+pv*S+ru*c+rv*z,v:g.v-pu*S+pv*C-ru*z+rv*c,y:y+r.y+.001,turn:turned+r.turn+(q.loose??.04)*160*(2*random()-1),su:1,seed:floor(random()*2**32),cord:0})
       }
       break
     }
   }
 }
 for(const q of readPlan(text)){
   if(width<(q.wide??0)||width>=(q.slim??99)||deep<(q.deep??0)||deep>=(q.flat??99))continue
   if(q.act==='run')runs(q)
   else if(q.act==='wall')for(const side of sidesOf(q.at))wall(q,side)
   else ({isles,rows,fill,spot,hang,on})[q.act](q)
 }

 // From the door one gets everywhere. What closes off a part of the floor goes.
 const near=new Uint8Array(nu*nv),seen=new Uint8Array(nu*nv),m=BODY+EASE,at=k=>[a+(k%nu+.5)*CELL,v0+(floor(k/nu)+.5)*CELL]
 const from=(r,k)=>{const [u,v]=at(k);return hypot(max(r[0]-u,0,u-r[1]),max(r[2]-v,0,v-r[3]))}
 // near: 2 where nobody fits, 1 where it is too tight to miss it.
 const removed=[]
 for(let turn=0;turn<14;turn++){
   near.fill(0);seen.fill(0)
   for(let k=0;k<nu*nv;k++){
     const [u,v]=at(k),wall=min(u-a,b-u,d-v,u<du-dw+m||u>du+dw-m?v-v0:9)
     near[k]=wall<m?2:wall<m+TIGHT?1:0
   }
   for(const o of [...posts,...groups.flatMap(g=>g.own.filter(q=>q.r).map(q=>q.r))])some(pad(o,m+.15),k=>{const r=from(o,k);near[k]=max(near[k],r<m?2:r<m+TIGHT?1:0)})
   const queue=[]
   for(let j=0;j<min(6,nv);j++)for(let i=0;i<nu;i++){const k=j*nu+i;if(near[k]<2&&!seen[k]&&abs(at(k)[0]-du)<max(.12,dw-m+.06)){seen[k]=1;queue.push(k)}}
   for(let n=0;n<queue.length;n++){
     const k=queue[n],i=k%nu
     for(const o of [i>0?k-1:-1,i<nu-1?k+1:-1,k-nu,k+nu])if(o>=0&&o<nu*nv&&near[o]<2&&!seen[o]){seen[o]=1;queue.push(o)}
   }
   const lost=[]
   for(let k=0;k<nu*nv;k++)if(!near[k]&&!seen[k])lost.push(k)
   // A way that nobody gets to weighs more than a corner.
   const cut=(windows??[]).filter(w=>w.way).flatMap(({side,from,to})=>{
     const o=across(side)?a:v0,m=(from+to)/2-o,[u,v]=onWall(side,m,.5),k=floor((v-v0)/CELL)*nu+floor((u-a)/CELL)
     return seen[k]?[]:[k]
   })
   lost.push(...cut)
   if(lost.length<8&&!cut.length)break
   // The least important of the things that lie between the two parts.
   const lies=(r,list)=>list.some(k=>{const [u,v]=at(k);return u>r[0]&&u<r[1]&&v>r[2]&&v<r[3]})
   let worst=null
   // Upstairs a second look reaches a cell farther: a bicycle across a hall can end
   // between two of them.
   for(const more of windows?[.15,.3]:[.15])if(!worst)for(const [n,g] of groups.entries()){
     const own=g.own.filter(q=>q.r).map(q=>pad(q.r,m+more))
     if(!own.some(r=>lies(r,lost)))continue
     const between=own.some(r=>some(r,k=>seen[k]))?1:0,score=1000*between-100*g.rank+n/100
     if(!worst||score>worst.score)worst={g,n,score}
   }
   if(!worst)break
   removed.push(groups.splice(worst.n,1)[0].name)
 }
 const reached=(u,v)=>{const i=floor((u-a)/CELL),j=floor((v-v0)/CELL);return i>=0&&i<nu&&j>=0&&j<nv&&!!seen[j*nu+i]}
 return {items:[...groups.flatMap(g=>[...g.own,...g.on]),...hung],groups,hung,removed,reached,spots:spotsOf(groups,reached,(u,v)=>within([u,u,v,v])&&open([u-.05,u+.05,v-.05,v+.05]))}
}
// Where one sits, serves, queues and looks, in the frame of the room. Only what
// somebody can get to: a seat has free floor within a step. Behind a counter it
// is enough that nothing stands there, those who serve have their own way in.
function spotsOf(groups,reached,empty){
 const out=[],near=(u,v,r)=>{for(let x=-r;x<=r+.01;x+=.1)for(let z=-r;z<=r+.01;z+=.1)if(reached(u+x,v+z))return true;return false}
 for(const g of groups)for(const q of g.own){
   const {row}=q.o,C=cos(q.turn*RAD),S=sin(q.turn*RAD),at=(u,v)=>[q.u+u*q.su*C+v*S,q.v-u*q.su*S+v*C]
   for(const [i,[u,y,v,turn]] of (row.seats??[]).entries()){const [x,z]=at(u,v);if(near(x,z,.6))out.push({u:x,v:z,y:q.y+y,turn:q.turn+turn,act:'sit',kind:q.name,seed:q.seed,i})}
   for(const [i,[u,v,turn,act]] of (row.stands??[]).entries()){const [x,z]=at(u,v);if((act==='serve'?empty:reached)(x,z))out.push({u:x,v:z,y:0,turn:q.turn+turn,act,kind:q.name,seed:q.seed,i})}
 }
 return out
}
