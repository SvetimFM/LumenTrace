// Where people walk along a street, worked out once for each map. Beside every
// kerb lie a few lanes that lead round whatever stands there: trees, posts,
// benches, walls. One goes up the street and one comes back beside it, so that
// people keep to their side, and a pair of them is a round: nobody comes out of
// nowhere, and nobody has a goal inside a post. Metres.
import {gap,sidewalk,widthAt} from './junctions.js?v=a24778a34563'
import {roomFor,clearOf,onRoad} from './traffic.js?v=a24778a34563'
import {curbLine,drivePose,lanesOf} from './lanes.js?v=a24778a34563'
const {abs,min,max,floor,round,atan2,hypot,sin,cos,sqrt,PI}=Math
const sat=x=>min(1,max(0,x)),wrap=a=>a-2*PI*round(a/(2*PI))
// Places across the pavement every quarter of a metre, from the kerb outwards.
const cell=.25,first=.4,across=17
// How far from the middle of the street one of them is. On a bridge the rails
// stand inside the deck: people walk on it, all of them further in, and draw in
// some metres before.
const inwards=2.75
function onDeck(path,pos){
 let shoulder=0
 for(const span of path.spans){
   if(span[0]>pos+7)break
   const f=sat(1-max(span[0]-pos,pos-span[1])/7)
   shoulder=max(shoulder,f*f*(3-2*f))
 }
 return shoulder
}
const offsetAt=(path,pos,j)=>widthAt(path,pos)*.56+first+cell*j-inwards*onDeck(path,pos)
const bridgeAt=(path,pos)=>(path.tx.find(t=>t.d+t.l>=pos)||path.tx.at(-1)).bridge
// A street that ends at another one ends in the middle of it. Nobody walks up to
// there.
function carriageway(city,path,x,z){
 for(const other of city.routes)if(other!==path)for(const e of other.tx){
   const X=x-e.x,Z=z-e.z,v=X*sin(e.a)+Z*cos(e.a)
   if(v>-1&&v<e.l+1&&abs(X*cos(e.a)-Z*sin(e.a))<.56*(e.w??other.w)+.5)return true
 }
 return false
}
// The lanes of all streets that are planned so far. Two of them may cross at a
// corner, but no lane lies on one that somebody uses the other way.
function register(){
 const cells=new Map(),key=(i,j)=>i*65536+j
 return {
   add(x,z,a,owner){
     const k=key(floor(x),floor(z)),cell=cells.get(k)??[]
     cells.set(k,cell);cell.push(x,z,cos(a),sin(a),owner)
   },
   taken(x,z,a,owner){
     const c=cos(a),d=sin(a),I=floor(x),J=floor(z)
     for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++){
       const cell=cells.get(key(i,j))
       if(cell)for(let k=0;k<cell.length;k+=5)
         if(cell[k+4]!==owner&&abs(cell[k+2]*c+cell[k+3]*d)>.7&&(cell[k]-x)**2+(cell[k+1]-z)**2<.49)return true
     }
     return false
   }
 }
}
// Which of them are free, for each metre of one side of a street: 0 not, 1 yes, 2
// with nothing anywhere near. dear: people wait for a crossing there, and whoever
// passes goes behind them if there is room. bent: the street turns before the next
// metre. Beside the outer side of the bend that one is several metres away.
function openings(city,path,m,sample,lanes,owner){
 const n=floor(path.d)+1,free=new Uint8Array(n*across),dear=new Uint8Array(n*across),bent=new Uint8Array(n)
 for(let i=0;i<n;i++){
   const e=path.tx.find(t=>t.d+t.l>=i)||path.tx.at(-1),wide=(e.room?.[m>0?1:0]??9)-.3,ending=min(i,path.d-i)<24
   // On a deck there is room between the rail and whatever drives there.
   const deck=onDeck(path,i),rail=.56*widthAt(path,i)-.55,drives=max(...lanesOf(path,city.left).map(abs))+1.7
   for(let j=0;j<across&&(j<2||first+cell*j<wide);j++){
     const out=offsetAt(path,i,j)
     if(deck&&(out<drives||deck>.6&&out>rail))continue
     const [x,z,a]=sidewalk(path,i,m,offsetAt(path,i,j),sample)
     if(!roomFor(city,x,z,.34,e.bridge)||ending&&carriageway(city,path,x,z)||lanes.taken(x,z,a,owner))continue
     free[i*across+j]=2
     // A post can stand between two metres.
     if(!clearOf(city,x,z,.86))free[i*across+j]=+[-.5,-.25,.25,.5].every(k=>{
       const [X,Z]=sidewalk(path,i+k,m,offsetAt(path,i+k,j),sample)
       return clearOf(city,X,Z,.33)
     })
     for(const k of city.crosses){
       const X=x-k.x,Z=z-k.z,c=cos(k.a),d=sin(k.a)
       if(abs(X*d+Z*c)<1.5&&abs(abs(X*c-Z*d)-.56*k.w-1)<1.2&&abs(cos(a)*c+sin(a)*d)>.7)dear[i*across+j]=1
     }
   }
 }
 for(let i=0;i+1<n;i++){
   const e=path.tx.find(t=>t.d+t.l>=i)||path.tx.at(-1),o=path.tx.find(t=>t.d+t.l>=i+1)||path.tx.at(-1)
   if(e===o||abs(sin(e.a-o.a))<.03)continue
   bent[i]=1
   for(let j=0;j<across;j++)if(free[i*across+j]&&free[(i+1)*across+j]){
     const [x,z]=sidewalk(path,i,m,offsetAt(path,i,j),sample),[X,Z]=sidewalk(path,i+1,m,offsetAt(path,i+1,j),sample)
     if(!clearWay(city,x,z,X,Z,.42))free[i*across+j]=free[(i+1)*across+j]=0
   }
 }
 return {n,free,dear,bent}
}
// Is there nothing in the way from one place straight to another?
function clearWay(city,x,z,X,Z,radius){
 for(let k=0,m=Math.ceil(hypot(X-x,Z-z)/.25);k<=m;k++)if(!clearOf(city,x+(X-x)*k/m,z+(Z-z)*k/m,radius))return false
 return true
}
// The best way through: near the place that it would like, around what stands
// there, and clear of the lanes that come the other way.
function thread({n,free,dear},want,others){
 const cost=new Float32Array(n*across),back=new Int8Array(n*across)
 for(let i=0;i<n;i++)for(let j=0;j<across;j++){
   const k=i*across+j
   let c=abs(j*cell+first-want)+(free[k]?4*dear[k]:900)
   for(const [o,near] of others)if(abs(o[i]-j)*cell<near)c+=400
   if(i){
     let best=Infinity
     for(let d=-1;d<=1;d++){
       if(j+d<0||j+d>=across)continue
       const v=cost[k-across+d]+1.5*abs(d)
       if(v<best){best=v;back[k]=d}
     }
     c+=best
   }
   cost[k]=c
 }
 const out=new Float32Array(n)
 let j=0
 for(let k=1;k<across;k++)if(cost[(n-1)*across+k]<cost[(n-1)*across+j])j=k
 for(let i=n-1;i>=0;i--){out[i]=j;j+=back[i*across+j]}
 return out
}
// Quarter metres are too coarse to walk along: a lane eases from one place to the
// next, but not across the corner of a wall. shut: the metres where nobody gets
// through anyway.
function ease(city,path,m,{n,free,bent},raw,sample){
 const out=raw.map((_,i)=>{let sum=0;for(let k=-2;k<=2;k++)sum+=raw[min(n-1,max(0,i+k))];return sum/5}),shut=new Uint8Array(n)
 const open=i=>{
   if(bent[i]){
     const [x,z]=sidewalk(path,i,m,offsetAt(path,i,out[i]),sample),[X,Z]=sidewalk(path,i+1,m,offsetAt(path,i+1,out[i+1]),sample)
     return clearWay(city,x,z,X,Z,.3)
   }
   if(free[i*across+raw[i]]===2&&free[(i+1)*across+raw[i+1]]===2&&abs(out[i]-raw[i])<1.6&&abs(out[i+1]-raw[i+1])<1.6)return true
   for(let k=0;k<4;k++){
     const pos=i+k/4,[x,z]=sidewalk(path,pos,m,offsetAt(path,pos,out[i]+(out[i+1]-out[i])*k/4),sample)
     if(!clearOf(city,x,z,.3))return false
   }
   return true
 }
 for(let pass=0;pass<3;pass++)for(let i=0;i<n-1;i++)if(!open(i)){
   if(pass===2)shut[i]=1
   else for(let k=max(0,i-1-pass);k<=min(n-1,i+2+pass);k++)out[k]=raw[k]
 }
 return {raw,out,shut}
}
// The stretches where all of these lanes are free and clear of one another.
function stretches({n,free},lanes,others,cut,least){
 const out=[]
 let since=-1
 for(let i=0;i<=n;i++){
   const open=i<n&&!cut(i)&&lanes.every(({raw,shut},k)=>free[i*across+raw[i]]&&!shut[i]&&others[k].every(([q,near])=>abs(q[i]-raw[i])*cell>=near))
   if(open){if(since<0)since=i}
   else if(since>=0){
     if(i-1-since>=least)out.push([since,i-1])
     since=-1
   }
 }
 return out
}
// A round as a table: up one lane and back on the other. Whoever walks there is at
// so many metres of it. stops: the kerbs in the order in which they are met, room:
// how far one can go aside there, to the left and to the right, before one meets
// something that stands for good, roads: where it leads over a road, begin and end
// of each stretch.
function lap(city,{free},path,m,up,down,lo,hi,sample){
 const js=path.junctions.filter(j=>j.at-gap(j,1)>lo+1&&j.at+gap(j,-1)<hi-1)
 for(const j of path.junctions)if(!js.includes(j)){
   if(j.at-gap(j,1)<=lo+1&&j.at+gap(j,-1)>lo)lo=j.at+gap(j,-1)
   else if(j.at+gap(j,-1)>=hi-1&&j.at-gap(j,1)<hi)hi=j.at-gap(j,1)
 }
 lo=Math.ceil(lo);hi=floor(hi)
 // At its ends one turns round, so there is nothing between the two lanes.
 const open=i=>{
   for(let j=min(up.raw[i],down.raw[i]);j<=max(up.raw[i],down.raw[i]);j++)if(!free[i*across+j])return false
   return true
 }
 while(lo<hi&&!open(lo))lo++
 while(hi>lo&&!open(hi))hi--
 if(hi-lo<9)return null
 const at=[],decks=[],room=[],wheels=[],n=hi-lo
 let d=0
 const kerbs=[]
 for(const dir of [1,-1])for(let i=0;i<=n;i++){
   const pos=dir>0?lo+i:hi-i
   for(const j of js){
     const edge=j.at-dir*gap(j,dir)
     if((pos-edge)*dir>=0&&(pos-dir-edge)*dir<0)kerbs.push({at:d,span:gap(j,1)+gap(j,-1)})
   }
   const {raw,out}=dir>0?up:down,j=at.length-3,place=j=>sidewalk(path,pos,m,offsetAt(path,pos,j),sample)
   const [x,z,a]=place(out[pos])
   if(j>=0){
     // On the inside of a bend a line beside it runs back for a moment.
     const X=x-at[j],Z=z-at[j+1],l=hypot(X,Z)
     if(l<.02||i&&X*sin(a)*dir*m+Z*cos(a)*dir*m<.3*l)continue
     d+=l
   }
   at.push(x,z,d);decks.push(+!!bridgeAt(path,pos))
   // As far as the places beside this one are free as well. Out on a road one goes
   // round whatever stands there.
   const street=onRoad(city,x,z)&&!decks.at(-1)
   wheels.push(+street)
   const sides=[-1,1].map(way=>{
     if(street){
       let u=0
       while(u<2.6&&clearOf(city,x+cos(a)*(u+.4)*way,z-sin(a)*(u+.4)*way,.32))u+=.4
       return u
     }
     let j=raw[pos]
     while(j+way>=0&&j+way<across&&free[pos*across+j+way]&&abs(j+way-out[pos])<6)j+=way
     const [X,Z]=place(j)
     return (j-out[pos])*way>0?min(1.3,hypot(X-x,Z-z)):0
   })
   room.push(...dir*m>0?sides:sides.reverse())
 }
 const out={...ring(at,decks,kerbs),room:Float32Array.from(room)},roads=[],near=(q,way)=>{
   for(let k=0;k<12;k++){const [x,z]=onLap(out,q+way*.1);if(!onRoad(city,x,z))break;q+=way*.1}
   return q
 }
 for(let i=1;i<wheels.length;i++)if(wheels[i]&&!wheels[i-1]){
   let j=i
   while(j+1<wheels.length&&wheels[j+1])j++
   roads.push(near(out.along[i],-1),near(out.along[j],1))
 }
 return {...out,roads:Float32Array.from(roads),...endsOf(out,(x,z,i)=>roomFor(city,x,z,.3,decks[i]))}
}
export function ring(at,decks,stops){
 const n=at.length/3,l=hypot(at[0]-at.at(-3),at[1]-at.at(-2)),xz=new Float32Array(2*n),along=new Float32Array(n)
 let near=Infinity
 for(let i=0;i<n;i++){
   xz[2*i]=at[3*i];xz[2*i+1]=at[3*i+1];along[i]=at[3*i+2]
   near=min(near,hypot(at[3*i],at[3*i+1]))
 }
 return {length:at.at(-1)+l,xz,along,stops,decks:decks.some(b=>b)?Uint8Array.from(decks):null,near}
}
// The pieces of a round near a place q, each from one corner to the next, and where
// somebody is beside it. visit(corner, next corner, share of the piece, how far they
// are to the right of it, how far beyond its end, its direction) returns true when it
// has seen enough.
function pieces({xz,along,length},q,a,visit){
 const n=along.length
 q-=floor(q/length)*length
 let lo=0,hi=n
 while(hi-lo>1){const c=(lo+hi)>>1;if(along[c]<=q)lo=c;else hi=c}
 for(let k=4;k>=-4;k--){
   const i=(lo+k+n)%n,j=(i+1)%n,X=xz[2*j]-xz[2*i],Z=xz[2*j+1]-xz[2*i+1],l=hypot(X,Z)
   if(l<1e-3)continue
   const d=X/l,c=Z/l,x=a.x-xz[2*i],z=a.z-xz[2*i+1],v=x*d+z*c,on=min(l,max(0,v))
   if(visit(i,j,on/l,x*c-z*d,v-on,d,c))return
 }
}
// Where on their round somebody is who was at `at` a moment ago, and how much
// further from it than there is room beside it. A round that turns back passes the
// same place twice, so the shortest way to it is not all that counts. Nobody gets to the
// lane on the other side but round the turn, and nobody who has been round it is on the
// first one again. At an ordinary corner they are where they are closest to: those who
// cut it would else be behind the place that they walk towards, and circle round it.
const here=[0,0]
export function placeOn(lap,at,a){
 const {along,length}=lap,h=onLap(lap,at)[2],D=sin(h),C=cos(h)
 let best=Infinity,to=at
 pieces(lap,at,a,(i,j,f,u,over,d1,c1)=>{
   const side=+(u>0),there=along[i]+f*((j?along[j]:length)-along[i]),jump=lagOf(lap,there,at),d=u*u+over*over+(jump<0?.5:.24*max(0,-d1*D-c1*C))*jump*jump
   if(d<best){best=d;to=there;here[1]=max(0,abs(u)-besides(lap,i,j,side))}
 })
 here[0]=to
 return here
}
// How far one can go straight on where a round turns, over its whole width there: to
// PAST at most, and no further than nothing stands there. free(x, z, corner). For the
// pieces that lead across from one lane to the other, how far back from there nothing
// stands between the two: more than 0 where back is to the right of them. And how much
// of the first (on) is of any use: beside the next piece there has to be room for it.
// Without that somebody is in a corner, and whoever comes behind shuts them in.
const PAST=.45
export function endsOf({xz,room},free){
 const n=xz.length/2,past=new Float32Array(n).fill(PAST),across=new Float32Array(n),to=(i,j)=>{const x=xz[2*j]-xz[2*i],z=xz[2*j+1]-xz[2*i+1],l=max(1e-6,hypot(x,z));return [x/l,z/l]}
 for(let i=0;i<n;i++){
   const [p,q]=[(i+n-1)%n,(i+1)%n].map(j=>{const x=xz[2*i]-xz[2*j],z=xz[2*i+1]-xz[2*j+1],l=max(1e-6,hypot(x,z));return [x/l,z/l]})
   if(p[0]*q[0]+p[1]*q[1]<-.8)continue
   // Whoever comes from there has the right on the other side than who goes back.
   for(const [d,c,left,right] of [[...p,room[2*i],room[2*i+1]],[...q,room[2*i+1],room[2*i]]])for(let v=.15;v<=past[i]+.001;v+=.15){
     const m=max(1,Math.ceil((left+right)/.3))
     for(let k=0;k<=m;k++){const u=(left+right)*k/m-left;if(!free(xz[2*i]+u*c+v*d,xz[2*i+1]-u*d+v*c,i)){past[i]=max(0,v-.15);break}}
   }
 }
 for(let i=0;i<n;i++){
   const j=(i+1)%n,[px,pz]=to((i+n-1)%n,i),[d,c]=to(i,j),[qx,qz]=to(j,(j+1)%n),u=px*c-pz*d
   if(px*qx+pz*qz>-.3||abs(u)<.6)continue
   const side=u>0?-1:1,l=hypot(xz[2*j]-xz[2*i],xz[2*j+1]-xz[2*i+1]),m=max(1,Math.ceil(l/.3)),k=side>0?1:0,most=min(room[2*i+k],room[2*j+k])
   let back=.15
   while(back<=most&&Array.from({length:m+1},(_,k)=>k*l/m).every(v=>free(xz[2*i]+v*d+side*back*c,xz[2*i+1]+v*c-side*back*d,i)))back+=.15
   across[i]=side*max(.01,min(most,back-.15))
 }
 const lap={room,past,across},on=past.map((far,j)=>{
   const i=(j+n-1)%n,k=(j+1)%n,[d,c]=to(i,j),[D,C]=to(j,k),turn=D*c-C*d
   return min(far,abs(turn)<1e-3||d*D+c*C<0&&abs(turn)<.3?far:besides(lap,j,k,+(turn<0))/abs(turn))
 })
 return {past,across,on}
}
// How far aside of a piece of a round one can be: as far as there is room at both its
// ends, and where it leads across the way as far as nothing stands on or back.
function besides({room,past,across},i,j,side){
 const back=across?.[i]
 if(back)return back>0===side>0?abs(back):min(past[i],past[j])
 return min(room[2*i+side],room[2*j+side])
}
// How long something may be that goes round here with somebody, between its two ends:
// as long as there is room across where the round turns back. Where it is so narrow
// that nobody goes aside, nothing does.
export function easeOf({xz,room}){
 const n=xz.length/2,to=(i,j)=>{const x=xz[2*j]-xz[2*i],z=xz[2*j+1]-xz[2*i+1],l=max(1e-6,hypot(x,z));return [x/l,z/l,l]}
 let ease=Infinity
 for(let i=0;i<n;i++){
   if(room[2*i]+room[2*i+1]<.3)return 0
   const a=(i+n-3)%n,b=(i+2)%n,[d,c]=to(a,(a+1)%n),[D,C]=to(b,(b+1)%n)
   if(d*D+c*C>-.3)continue
   const [x,z,l]=to(a,b),u=l*(x*c-z*d),side=+(u<0)
   ease=min(ease,abs(u)+room[2*a+side]+room[2*b+side])
 }
 return ease
}
// How far apart two can be who meet on this round, between their middles: the distance of
// its two lanes and the room beyond both, where that is least.
export function wideOf({xz,room}){
 const n=xz.length/2,cells=new Map(),key=(x,z)=>round(x/2)*8192+round(z/2)
 for(let i=0;i<n;i++){const k=key(xz[2*i],xz[2*i+1]);cells.has(k)?cells.get(k).push(i):cells.set(k,[i])}
 let wide=Infinity
 for(let i=0;i<n;i++){
   const k=(i+1)%n,x=xz[2*i],z=xz[2*i+1],d=xz[2*k]-x,c=xz[2*k+1]-z,l=hypot(d,c)
   if(l>1e-3)for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const j of cells.get(key(x+2*p,z+2*q))??[]){
     const m=(j+1)%n,D=xz[2*m]-xz[2*j],C=xz[2*m+1]-xz[2*j+1],L=hypot(D,C),X=x-xz[2*j],Z=z-xz[2*j+1],v=(X*D+Z*C)/L
     if(!(d*D+c*C<-.5*l*L)||v<0||v>L)continue
     const u=(X*C-Z*D)/L,outer=+(u<0)
     wide=min(wide,abs(u)+room[2*i+outer]+min(room[2*j+outer],room[2*m+outer]))
   }
 }
 return wide
}
// How far one place of a round is behind another, the shorter way round.
export const lagOf=({length},q,at)=>q-at-length*round((q-at)/length)
// How much room there is at a place of a round on its left and on its right. None
// where it turns back.
export function roomAt(lap,q){
 const {along,length,room}=lap,n=along.length,turn=onLap(lap,q+1.5)[2]-onLap(lap,q-2.5)[2]
 if(cos(turn)<-.3)return [0,0]
 q-=floor(q/length)*length
 let a=0,b=n,left=Infinity,right=Infinity
 while(b-a>1){const c=(a+b)>>1;if(along[c]<=q)a=c;else b=c}
 for(let k=-1;k<3;k++){const i=2*((a+k+n)%n);left=min(left,room[i]);right=min(right,room[i+1])}
 return [left,right]
}
// The nearest place in one piece of a round, and how far away it is.
function into(lap,i,j,f,u,over,d,c){
 const {xz,past,on}=lap,most=besides(lap,i,j,+(u>0)),U=min(most,max(-most,u)),V=min(on?.[j]??PAST,max(-(past?.[i]??PAST),over))
 return [xz[2*i]+f*(xz[2*j]-xz[2*i])+U*c+V*d,xz[2*i+1]+f*(xz[2*j+1]-xz[2*i+1])-U*d+V*c,abs(u-U)+abs(over-V)]
}
// Back to where one can walk. There is room around each metre of the last few, and
// one may be in any of them.
export function keepTo(lap,at,a){
 let best=[0,0,Infinity]
 pieces(lap,at,a,(...piece)=>{
   const to=into(lap,...piece)
   if(to[2]<best[2])best=to
   return to[2]<=.001
 })
 if(best[2]<=.001)return false
 a.x=best[0];a.z=best[1]
 return true
}
// Where somebody is after the next `step` metres who wants to get to (X, Z), a place of
// the round at `to`: on the shortest way that has room all along, straight there or round
// the corners between. From one piece to the next there is as much room as both of them
// have. A line between two such openings never leaves the round, so nobody ends up
// before a post that stands between them and where they are going. It starts from the
// last piece that they are in, or beside by a few centimetres, which can lie behind the
// one that they are closest to. Who is past the opening to a later one, but beside it,
// goes straight into it where the piece that they are in has room as far as there.
// Third comes the place of the round where that makes them be. In an alley where both
// lanes are the same ground that is on the way back as soon as where they are going is:
// if they were still on the way there they would turn round again and again.
export function through(lap,at,a,to,X,Z,step){
 const {xz,along,length,past}=lap,n=along.length,later=[]
 let from=-1,best=Infinity,x0=a.x,z0=a.z,on=at
 pieces(lap,at,a,(i,j,f,u,over,d,c)=>{
   const [x,z,out]=into(lap,i,j,f,u,over,d,c)
   if(out<best){best=out;from=i;on=along[i]+f*((j?along[j]:length)-along[i])}
   if(out<=.05)return true
   // Not beyond where they are going: that may be the way back.
   if(lagOf(lap,to,along[i])>=0)later.push([i,x,z])
 })
 if(best>.05||lagOf(lap,on,at)<0||lagOf(lap,to,on)<0)on=at
 const towards=(x,z,X,Z,l)=>{const d=max(1e-6,hypot(X-x,Z-z));return [x+(X-x)*l/d,z+(Z-z)*l/d,on]}
 if(from<0)return towards(a.x,a.z,X,Z,step)
 for(const [i,x,z] of best<=.05?later:[]){
   const k=(i+n-1)%n,j=(i+1)%n,d=(xz[2*i]-xz[2*k])/(hypot(xz[2*i]-xz[2*k],xz[2*i+1]-xz[2*k+1])||1)+(xz[2*j]-xz[2*i])/(hypot(xz[2*j]-xz[2*i],xz[2*j+1]-xz[2*i+1])||1),c=(xz[2*i+1]-xz[2*k+1])/(hypot(xz[2*i]-xz[2*k],xz[2*i+1]-xz[2*k+1])||1)+(xz[2*j+1]-xz[2*i+1])/(hypot(xz[2*j]-xz[2*i],xz[2*j+1]-xz[2*i+1])||1)
   if((a.x-xz[2*i])*d+(a.z-xz[2*i+1])*c<=0)continue
   let free=false
   pieces(lap,at,{x,z},(...piece)=>piece[0]===from&&(free=into(lap,...piece)[2]<=.05,true))
   if(!free)continue
   const l=hypot(x-a.x,z-a.z)
   if(l>=step)return towards(a.x,a.z,x,z,step)
   step-=l;from=i;x0=x;z0=z
   break
 }
 const left=[],right=[]
 to-=floor(to/length)*length
 for(let k=0,i=from;;k++){
   const j=(i+1)%n,end=j?along[j]:length
   if(to>=along[i]&&to<=end)break
   // The goal is not ahead.
   if(k>9)return towards(a.x,a.z,X,Z,step)
   const m=(j+1)%n,x=xz[2*j]-xz[2*i],z=xz[2*j+1]-xz[2*i+1],l=hypot(x,z)||1,p=xz[2*m]-xz[2*j],q=xz[2*m+1]-xz[2*j+1],o=hypot(p,q)||1
   const c=z/l+q/o,d=x/l+p/o,w=hypot(c,d),turn=(x*q-z*p)/(l*o)
   i=j
   if(w<.3)continue
   // On the outer side one can only go as far as one can go straight on there.
   const reach=abs(turn)>1e-3?2*(past?.[j]??PAST)/sqrt(max(1e-6,4-w*w)):Infinity,b=(j+n-1)%n
   const L=min(besides(lap,b,j,0),besides(lap,j,m,0),turn<0?reach:Infinity),R=min(besides(lap,b,j,1),besides(lap,j,m,1),turn>0?reach:Infinity)
   left.push(xz[2*j]-L*c/w,xz[2*j+1]+L*d/w);right.push(xz[2*j]+R*c/w,xz[2*j+1]-R*d/w)
 }
 left.push(X,Z);right.push(X,Z)
 // A cord pulled tight between the two: where it first touches a corner.
 let x=x0,z=z0,u=x,v=z
 for(let k=0;k<left.length;){
   let l=k,r=k,m=k+2,turn=-1
   const beyond=(i,list,p,q)=>(p-x)*(list[i+1]-z)-(q-z)*(list[i]-x)
   for(;m<left.length;m+=2){
     if(beyond(r,right,right[m],right[m+1])<=0){if(beyond(l,left,right[m],right[m+1])<0){turn=l;x=left[l];z=left[l+1];break}r=m}
     if(beyond(l,left,left[m],left[m+1])>=0){if(beyond(r,right,left[m],left[m+1])>0){turn=r;x=right[r];z=right[r+1];break}l=m}
   }
   if(turn<0)break
   const l1=hypot(x-u,z-v)
   if(l1>=step)return towards(u,v,x,z,step)
   step-=l1;u=x;v=z;k=turn+2
 }
 return towards(u,v,X,Z,step)
}
// The rest of the way over a road, for somebody who is on it or `near` metres
// before it: visit(x, z, X, Z, metres to there) for every piece of it.
export function overRoad(lap,p,near,visit){
 const {roads,length}=lap,base=floor(p/length)*length
 p-=base
 for(let i=0;i<roads.length;i+=2){
   const end=roads[i+1]
   if(p>=end||p<roads[i]-near)continue
   let [x,z]=onLap(lap,p+base)
   for(let s=p;s<end;){
     const at=s-p
     s=min(end,s+2.5)
     const [X,Z]=onLap(lap,s+base)
     visit(x,z,X,Z,at,roads[i]-p)
     x=X;z=Z
   }
   return true
 }
 return false
}
// The place on a round: x, z, heading, whether it is on a bridge, and how high the
// steps and bridges are that it leads over.
const spot=[0,0,0,0,0]
export function onLap(lap,q){
 const {xz,along,length,decks,high}=lap,n=along.length
 q-=floor(q/length)*length
 let a=0,b=n
 while(b-a>1){const c=(a+b)>>1;if(along[c]<=q)a=c;else b=c}
 b=(a+1)%n
 const dx=xz[2*b]-xz[2*a],dz=xz[2*b+1]-xz[2*a+1],f=(q-along[a])/max(1e-6,(b?along[b]:length)-along[a])
 spot[0]=xz[2*a]+dx*f;spot[1]=xz[2*a+1]+dz*f;spot[2]=atan2(dx,dz);spot[3]=decks?decks[a]:0
 spot[4]=high?high[a]+(high[b]-high[a])*f:0
 return spot
}
// All rounds of a map. A narrow pavement has one pair of lanes, a wide one three.
export function planLaps(city,sample){
 const laps=[],side=city.left?-1:1,lanes=register()
 for(const path of city.routes){
   if(path.circuit){
     // Round a whole block, in both directions side by side.
     const kerb=curbLine(path),n=round(kerb.d)
     for(const dir of [1,-1])for(const far of [.32,.95]){
       const at=[],decks=[]
       let d=0
       for(let i=0;i<n;i++){
         const s=kerb.d*(dir>0?i:n-i)/n,[x,z,a]=drivePose(kerb,s),bridge=kerb.tx.find(t=>t.d+t.l>=s)?.bridge,u=dir*side*(bridge?.3:far)
         const X=x+cos(a)*u,Z=z-sin(a)*u,j=at.length-3
         if(j>=0){const l=hypot(X-at[j],Z-at[j+1]);if(l<.02)continue;d+=l}
         at.push(X,Z,d);decks.push(+!!bridge)
       }
       laps.push({...ring(at,decks,[]),route:path.index,m:dir,k:far>.5?1:0,of:2})
     }
     continue
   }
   path.spans??=path.tx.filter(e=>e.bridge).map(e=>[e.d,e.d+e.l])
   const crossings=path.junctions.filter(j=>j.group>=4)
   const narrow=i=>crossings.some(j=>i>j.at-gap(j,1)&&i<j.at+gap(j,-1))||path.spans.some(p=>p[0]<i+7&&p[1]>i-7)&&widthAt(path,i)<7.8
   for(const m of [1,-1]){
     const owner=2*path.index+(m>0?1:0),open=openings(city,path,m,sample,lanes,owner),there=[],back=[]
     const smooth=raw=>ease(city,path,m,open,raw,sample)
     // Upwards on the right, where people drive on the right.
     const out=m*side
     for(const [k,far] of [.4,1.15,1.9].entries()){
       const up=thread(open,1.75+out*far,back.map(o=>[o,.68]))
       const down=thread(open,1.75-out*far,[...there,up].map(o=>[o,.68]))
       const pair=[up,down].map(smooth),list=stretches(open,pair,[[...back,down].map(o=>[o,.68]),there.map(o=>[o,.68])],narrow,k?30:14)
       // Another pair that lies on the first one is none.
       if(!list.length||k&&there.some(o=>o.reduce((n,v,i)=>n+(abs(v-up[i])<2),0)>.6*o.length))break
       there.push(up);back.push(down)
       for(const [lo,hi] of list){
         const l=lap(city,open,path,m,...pair,lo,hi,sample)
         if(!l)continue
         laps.push({...l,route:path.index,m,k})
         for(let i=0;i<l.along.length;i++){
           const j=(i+1)%l.along.length
           lanes.add(l.xz[2*i],l.xz[2*i+1],atan2(l.xz[2*j]-l.xz[2*i],l.xz[2*j+1]-l.xz[2*i+1]),owner)
         }
       }
     }
   }
 }
 return laps
}
