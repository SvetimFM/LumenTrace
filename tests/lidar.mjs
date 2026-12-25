// The built city against a laser that flew over it. Every tenth block of 8 m
// was kept away from every fit (heldBack in dist/laser.js). Here those blocks
// are asked: how high is the house that stands there, and how high its roof
// over each spot? What answers are the finished solids, not the numbers that
// they were built from. The same is asked of the city without its laser.
//
// Level or pitched, and which way does its ridge run? optics/planes.py has laid
// a plane through the points at every metre of a roof. The finished solids are
// asked at the same places, in the same way.
//
// The boxes beyond the square are asked for their height, at blocks that were held
// back there.
//
// The trees are asked too: does one stand under each crown that the methods of
// optics/crowns.py found, is it as high and as wide, and does the laser see
// anything where the others stand?
//
// First of all the mathematics of dist/laser.js has to find a street that never
// was, from made-up points, as it would from those of any pin.
//
//   node tests/lidar.mjs [city ...] [--list]
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {survey,raise,lotKey} from '../dist/fabric.js'
import {unpack,loops,complete} from '../dist/facts.js'
import {inside} from '../dist/mapdata.js'
import {away} from '../dist/cells.js'
import {neighbourhood} from '../dist/neighbourhood.js'
import {treesOf} from '../dist/flora.js'
import {plantCanopy,treeKey} from '../dist/canopy.js'
import {gridOf,thickened,housesOf,thingsOn,treesIn,farTops,offsetOf,ownersOf,built,joined,even,heldBack} from '../dist/laser.js'
const {abs,min,max,floor,ceil,hypot,sqrt,round,sin,cos,atan,atan2,log,PI}=Math

function witness(city){
 const b=gunzipSync(readFileSync(`tests/reference/lidar-${city}.i16.gz`)),end=b.indexOf(10),head=JSON.parse(b.subarray(0,end))
 const raw=new Uint8Array(b.subarray(end+1)),all=new Int16Array(raw.buffer),spots=all.subarray(0,2*head.spots),m=head.ground
 const walk=list=>{const out=new Float32Array(list.length);let last=0;list.forEach((v,k)=>{if(v===-32768)out[k]=NaN;else{last+=v;out[k]=last/10+head.datum}});return out}
 return {...head,spots,ground:walk(all.subarray(2*head.spots,2*head.spots+m*m)),roofs:walk(all.subarray(2*head.spots+m*m))}
}
// The open ground at a place, between the four nearest cells.
function groundAt({ground,ground:{length},cell},x,z){
 const m=sqrt(length),half=m*cell/2,u=min(m-1.001,max(0,(x+half)/cell-.5)),v=min(m-1.001,max(0,(z+half)/cell-.5)),i=floor(u),j=floor(v),f=u-i,g=v-j,q=(a,b)=>ground[b*m+a]
 return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
}
const middle=list=>list.length?[...list].sort((a,b)=>a-b)[list.length>>1]:NaN
const share=(list,limit)=>list.filter(v=>v<=limit).length/max(1,list.length)

// Every lot as its nearest visitor sees it: raise() from 25 places, each of
// which looks only at what stands closest to it.
const box=(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0,vx=0,vz=0)=>{A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,vx,vz,0,1])}
const near=v=>max(-2,min(2,round(v/190)))
function solidsOf(g,s){
 const {lots}=survey(g),out=new Set()
 for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){
   const own=lots.filter(q=>near(q.X)===i&&near(q.Z)===j),mine=new Set(own.map(q=>lotKey(s.seed,q))),here=new Set(own),A=[],stats={roofs:0,detailed:0,footprints:0,distant:0}
   raise(A,box,s,g,{x:190*i,z:190*j,altitude:0,pixels:1e6},{size:Float32Array.from(lots,q=>here.has(q)?1e5:0),clear:()=>true},1e6,stats)
   // What somebody else looks at is a plain box here, and does not count.
   for(const q of A)if(mine.has(q.instance))out.add(q)
 }
 return out
}
// What a view straight down from high above draws of them, where all houses of
// the city share its solids.
function solidsFrom(up,g,s){
 const {static:a}=buildCity(s,detailView(Object.assign(s,{target:[0,up,0],pitch:1.52,lens:22,focus:up})),g),out=[]
 for(let k=a[1];k+16<=a.length;k+=16)if(hypot(a[k],a[k+2])<800&&!(a[k+3]===9&&a[k+10]>=120&&a[k+10]<=124))out.push([...a.subarray(k,k+16)])
 return out
}
// The highest solid over any place.
export const topsOf=(g,s,up)=>highest(up?solidsFrom(up,g,s):solidsOf(g,s))
function highest(solids){
 const cells=new Map(),size=4
 for(const q of solids){
   let x0,x1,z0,z1
   if(q[3]===21){[x0,x1]=[min(q[0],q[4],q[8]),max(q[0],q[4],q[8])];[z0,z1]=[min(q[2],q[6],q[13]),max(q[2],q[6],q[13])]}
   else{const r=hypot(q[4],q[6]);x0=q[0]-r;x1=q[0]+r;z0=q[2]-r;z1=q[2]+r}
   for(let a=floor(x0/size);a<=floor(x1/size);a++)for(let b=floor(z0/size);b<=floor(z1/size);b++){const k=a*8192+b,list=cells.get(k);if(list)list.push(q);else cells.set(k,[q])}
 }
 const over=(q,x,z)=>{
   const t=q[3]
   if(t===21){
     const [ax,ay,az]=q,[bx,by,bz]=[q[4],q[5],q[6]],[cx,cy,cz]=[q[8],q[12],q[13]],D=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
     if(abs(D)<1e-6)return -1
     const u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/D,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/D
     return u<-1e-4||v<-1e-4||u+v>1.0001?-1:ay+u*(by-ay)+v*(cy-ay)
   }
   const dx=x-q[0],dz=z-q[2],u=dx*q[7]-dz*q[8],v=dx*q[8]+dz*q[7]
   if(t===9){const d=1-(u/q[4])**2-(v/q[6])**2;return d<0?-1:q[1]+q[5]*sqrt(d)}
   if(t===22){
     const d=hypot(u/q[4],v/q[6]);if(d>1)return -1
     const taper=(q[11]>>2&63)/63
     return q[1]+q[5]*(taper&&d>1-taper?1-2*(d-1+taper)/taper:1)
   }
   // Two slabs that lean on each other are the roof of a far box.
   const [lean,flat]=t===7?q.slice(14):[0,1]
   return abs(u)<=q[4]&&abs(v)<=q[6]*flat?q[1]+(q[5]-v*lean)/flat:-1
 }
 return (x,z)=>{
   let y=0
   for(const q of cells.get(floor(x/size)*8192+floor(z/size))??[])y=max(y,over(q,x,z))
   return y
 }
}
// Which building of the map a spot belongs to, how far its wall is, and who else
// begins within a metre and a half.
function outlines(buildings){
 const cells=new Map(),size=16
 buildings.forEach((b,i)=>{
   const p=b[1];let x=1e9,z=1e9,X=-1e9,Z=-1e9
   for(let k=0;k<p.length;k+=2){x=min(x,p[k]);X=max(X,p[k]);z=min(z,p[k+1]);Z=max(Z,p[k+1])}
   for(let a=floor((x-2)/size);a<=floor((X+2)/size);a++)for(let c=floor((z-2)/size);c<=floor((Z+2)/size);c++){const k=a*8192+c;(cells.get(k)??cells.set(k,[]).get(k)).push(i)}
 })
 return (x,z)=>{
   const near=cells.get(floor(x/size)*8192+floor(z/size))??[],over=[],beside=[]
   let wall=9
   for(const i of near){
     const p=buildings[i][1],others=wall
     wall=9
     for(const r of loops(p))for(let k=0,m=r.length-2;k<r.length;m=k,k+=2){
       const dx=r[k]-r[m],dz=r[k+1]-r[m+1],t=min(1,max(0,((x-r[m])*dx+(z-r[m+1])*dz)/(dx*dx+dz*dz||1)));wall=min(wall,hypot(r[m]+t*dx-x,r[m+1]+t*dz-z))
     }
     if(inside(x,z,p))over.push(i)
     else if(wall<1.5)beside.push(i)
     wall=min(wall,others)
   }
   return {over,wall,beside}
 }
}

// A spot that a wall of the map runs through belongs to two roofs. A party wall
// is half a metre thick, half of it on either side of the line, and carries the
// chimneys of both houses. With half the diagonal of a cell that makes .6 m.
const WALL=.6
export function measure(city,record,{laser=true,wide=WALL,walls=true,up=0}={}){
 const seen=witness(city),raw=unpack(JSON.parse(record)),own=JSON.parse(record)
 if(!laser)delete own.laser
 const g=attach(city,own),s=street(city,city),top=topsOf(g,s,up),{lots}=survey(g),find=outlines(raw.buildings)
 // The ground of a building of the map, all its parts together: the average of
 // the open ground 2 m before its walls, as building codes count. Whatever a
 // laser measured says itself which ground it counts from, and that has to be
 // some ground beside the house.
 const given=new Map((laser&&raw.laser?.houses||[]).map((h,k)=>[h[0],raw.laser.zero+raw.laser.feet[k]/10])),odd=[]
 const wholes=new Map(),feet=new Map(),walled=i=>!(raw.buildings[i][5]?.open||raw.buildings[i][2]>2.2)
 raw.buildings.forEach((b,i)=>{const k=b[5]?.of?'w'+b[5].of:i;(wholes.get(k)??wholes.set(k,[]).get(k)).push(b)})
 const foot=i=>{
   const k=raw.buildings[i][5]?.of?'w'+raw.buildings[i][5].of:i
   if(!feet.has(k)){
     const list=[],free=[]
     for(const [,p,low=0] of wholes.get(k))if(low<2.3||wholes.get(k).length===1)for(const r of loops(p).slice(0,1))for(let a=0,m=r.length-2;a<r.length;m=a,a+=2){
       const dx=r[a]-r[m],dz=r[a+1]-r[m+1],l=hypot(dx,dz)
       for(let t=1;t<l;t+=3)for(const side of [-2,2]){const x=r[m]+dx*t/l+side*dz/l,z=r[m+1]+dz*t/l-side*dx/l;if(inside(x,z,p))continue;const y=groundAt(seen,x,z);list.push(y);if(!find(x,z).over.some(walled))free.push(y)}
     }
     const all=free.length>3?free:list,told=given.get(i)
     if(told<min(...all)-1||told>max(...all)+1)odd.push(i)
     feet.set(k,told??all.reduce((a,b)=>a+b,0)/all.length)
   }
   return feet.get(k)
 }
 // Of parts that stand on each other the one is seen that ends highest.
 const ends=i=>raw.buildings[i][0]||(raw.buildings[i][2]||0)+3.3*(raw.buildings[i][5]?.floors||1)
 const cellsOff=[],houses=new Map()
 for(let k=0;k<seen.spots.length/2;k++)for(let b=0;b<8;b++)for(let a=0;a<8;a++){
   const y=seen.roofs[64*k+8*b+a]
   if(y!==y)continue
   const x=8*seen.spots[2*k]+(2*a+(b&1)+.5)*.5,z=8*seen.spots[2*k+1]+(2*b+(a&1)+.5)*.5
   const {over,wall,beside}=find(x,z)
   if(!over.length||wall<wide||max(abs(x),abs(z))>470)continue
   const i=over.reduce((p,q)=>ends(q)>=ends(p)?q:p),up=y-foot(i)
   if(!(up>-9))continue
   // As the laser sees half a metre: the second highest of four places in it.
   const high=[[-.125,-.125],[.125,-.125],[-.125,.125],[.125,.125]].map(([u,v])=>top(x+u,z+v)).sort((p,q)=>q-p)[1]
   const own=houses.get(i)??houses.set(i,{i,seen:[],built:[],at:[],sea:[],beside:[],why:lots[i]?.f.why,f:raw.buildings[i][5]}).get(i)
   own.seen.push(up);own.built.push(high);own.at.push(x,z);own.sea.push(y);own.beside.push(beside);cellsOff.push([abs(up-high),own])
 }
 // The wall of a higher neighbour that stands a little over the line of the map
 // says nothing about how high this house is. How high the neighbour is, spots of
 // its own say, or the map.
 const peak=new Map([...houses.values()].flatMap(q=>q.beside.flat()).map(i=>[i,raw.buildings[i][0]>0?raw.buildings[i][0]+foot(i):0]))
 for(const q of houses.values())peak.set(q.i,max(peak.get(q.i)??0,...q.sea))
 for(const q of walls?houses.values():[]){
   const mid=middle(q.seen),own=q.seen.map((y,k)=>y<mid+3||!q.beside[k].some(j=>peak.get(j)>q.sea[k]-1))
   if(own.includes(false)){q.at=q.at.filter((_,k)=>own[k>>1]);for(const list of ['seen','built','sea','beside'])q[list]=q[list].filter((_,k)=>own[k])}
 }
 const at=(list,q)=>[...list].sort((a,b)=>a-b)[floor(q*(list.length-1))]
 const known=q=>!q.why,every=[...houses.values()].filter(q=>q.seen.length>=20).map(q=>({...q,want:at(q.seen,.97),got:at(q.built,.97)})),rows=every.filter(known)
 // Where the map stays, the laser may be wrong or late. How many these are, and
 // how far the two are apart, is told and not judged.
 const kept=every.filter(q=>!known(q))
 const off=rows.map(q=>abs(q.want-q.got)),cell=cellsOff.filter(([,q])=>known(q)).map(([d])=>d)
 return {city,lots:lots.length,houses:rows,kept,off,cell,odd,asked:feet.size,tops:{median:middle(off),near:share(off,1),wide:share(off,1.5)},roofs:{median:middle(cell),near:share(cell,1)}}
}

// The leaves of a finished tree from above: where their middle is, the radius of
// a circle of the same area, and how high they reach.
function crownOf(parts){
 const step=.25,cells=new Set()
 let top=0,X=0,Z=0
 for(const p of parts)if(p[10]>=120&&p[10]<=124){
   const [x,y,z,,a,b,l,c,s]=p,wide=hypot(a,b,l),long=hypot(l*p[15],b*p[14])
   top=max(top,y+hypot(b*p[15],l*p[14]))
   for(let i=floor((x-wide)/step);i<=(x+wide)/step;i++)for(let j=floor((z-wide)/step);j<=(z+wide)/step;j++){
     const dx=(i+.5)*step-x,dz=(j+.5)*step-z
     if(((dx*c-dz*s)/a)**2+((dx*s+dz*c)/long)**2<1)cells.add((i+4096)*8192+j+4096)
   }
 }
 for(const k of cells){X+=floor(k/8192)-4096;Z+=k%8192-4096}
 const n=cells.size
 return n?{x:(X/n+.5)*step,z:(Z/n+.5)*step,r:sqrt(n*step*step/PI),top}:null
}
// How much of the ground under the measured crowns lies under leaves from the
// air, in a view that has to share its solids among all houses and trees, and
// how many of its trees have to stay away.
export function fromAbove(city,record,{side=460,step=2}={}){
 const g=attach(city,JSON.parse(record)),s=street(city,city),view={...detailView(s),altitude:170},{static:a,stats}=buildCity(s,view),n=2*side/step,alone={}
 plantCanopy([],{...g,trees:treesOf.kept(g,s.seed)},s,view,[],1e6,alone)
 const under=new Uint8Array(n*n),leaves=new Uint8Array(n*n)
 const fill=(cells,x,z,reach,inIt)=>{for(let j=max(0,floor((z-reach+side)/step));j<min(n,(z+reach+side)/step);j++)for(let i=max(0,floor((x-reach+side)/step));i<min(n,(x+reach+side)/step);i++)if(inIt((i+.5)*step-side-x,(j+.5)*step-side-z))cells[j*n+i]=1}
 for(const [x,z,,,,,,,air] of treesOf.kept(g,s.seed))if(air?.length)fill(under,x+air[2],z+air[3],air[0],(u,v)=>hypot(u,v)<air[0])
 for(let k=a[1];k+16<=a.length;k+=16)if(a[k+3]===9&&a[k+10]>=120&&a[k+10]<=124)fill(leaves,a[k],a[k+2],max(a[k+4],a[k+6]),(u,v)=>((u*a[k+7]-v*a[k+8])/a[k+4])**2+((u*a[k+8]+v*a[k+7])/a[k+6])**2<1)
 let all=0,green=0
 under.forEach((q,k)=>{all+=q;green+=q&leaves[k]})
 return {share:green/all,trees:stats.trees,away:alone.trees-stats.trees,all:all*step*step}
}
export function crowns(city,record,{laser=true}={}){
 const b=gunzipSync(readFileSync(`tests/reference/crowns-${city}.i16.gz`)),end=b.indexOf(10),head=JSON.parse(b.subarray(0,end)),raw=new Uint8Array(b.subarray(end+1)),m=head.side
 const list=new Int16Array(raw.buffer,0,5*head.crowns),bits=raw.subarray(10*head.crowns),own=JSON.parse(record)
 if(!laser)delete own.laser
 const g=attach(city,own),s=street(city,city);buildCity(s)
 const rows=treesOf.kept(g,s.seed).filter(q=>hypot(q[0],q[1])<446&&q[4]!==4),trees=[]
 for(let i=-2;i<3;i++)for(let j=-2;j<3;j++){
   const mine=new Map(rows.filter(q=>near(q[0])===i&&near(q[1])===j).map(q=>[treeKey(s.seed,q[0],q[1]),{row:q,parts:[]}])),A=[]
   plantCanopy(A,{...g,trees:[...mine.values()].map(q=>q.row)},s,{x:190*i,z:190*j,altitude:0,pixels:900,nearest:false},[],1e6,{})
   for(const p of A)mine.get(p.instance)?.parts.push(p)
   for(const q of mine.values()){const c=crownOf(q.parts);if(c)trees.push({...c,row:q.row})}
 }
 // What is slim in a lane without a pavement is a pole with its wires: a seventh
 // of the slim marks in Tokyo, where they end at 12.5 m, and two elsewhere.
 const want=[],lanes=g.roads.filter(([w])=>w<=6)
 let poles=0
 for(let k=0;k<list.length;k+=5){
   const [x,z,h,r,alike]=list.subarray(k,k+5),q={x:x/10,z:z/10,h:h/10,r:r/10,alike}
   if(!(q.h>5&&q.r>1.5&&hypot(q.x,q.z)<440))continue
   if(q.r<2.2&&lanes.some(([w,p])=>away(p,q.x,q.z)<w/2+1))poles++
   else want.push(q)
 }
 for(const q of want){q.d=Infinity;for(const t of trees){const d=hypot(t.x-q.x,t.z-q.z);if(d<q.d){q.d=d;q.tree=t}}}
 // A tree stands where the laser saw something, if it did over a quarter of its
 // crown.
 const some=t=>{let n=0,all=0;for(let u=-3;u<4;u++)for(let v=-3;v<4;v++){const i=floor((t.x+2*u+head.half)/2),j=floor((t.z+2*v+head.half)/2);if(hypot(u,v)*2>max(2,t.r)||i<0||j<0||i>=m||j>=m)continue;const k=j*m+i;all++;n+=bits[k>>3]>>7-(k&7)&1}return n/all}
 // Where the map has several trunks under a crown, it is that of several trees.
 const many=(own.things.tree??[]),several=q=>many.filter(([x,z])=>hypot(x-q.x,z-q.z)<q.r).length>1
 const nothing=trees.filter(t=>hypot(t.x,t.z)<440&&some(t)<.25),hit=want.filter(q=>q.d<=2),alike=want.filter(q=>q.alike&&!several(q))
 return {city,trees,want,poles,nothing,all:share(want.map(q=>q.d),2),found:share(alike.map(q=>q.d),2),alike,with:share(want.filter(q=>q.alike).map(q=>q.d),2),bare:nothing.length/max(1,trees.length),tall:nothing.filter(t=>t.top>5).length/max(1,trees.filter(t=>t.top>5).length),high:middle(hit.map(q=>abs(q.h-q.tree.top))),wide:middle(hit.map(q=>abs(q.r-q.tree.r)))}
}

// Points as a laser would bring them back from a street that never was.
// How far the plane through the built roof around a place leans, east and north,
// if one fits as well as the laser's had to.
const disc=[];for(let v=-2;v<3;v++)for(let u=-2;u<3;u++)if(u*u+v*v<=4)disc.push([u/2,v/2])
function leanAt(top,x,z){
 const q=[]
 for(const [u,v] of disc){const y=top(x+u,z+v);if(y>.5)q.push([u,v,y])}
 if(q.length<8)return null
 const mean=k=>q.reduce((a,p)=>a+p[k],0)/q.length,mid=[mean(0),mean(1),mean(2)],sum=(j,k)=>q.reduce((a,p)=>a+(p[j]-mid[j])*(p[k]-mid[k]),0)
 const a=sum(0,0),b=sum(0,1),c=sum(1,1),d=sum(0,2),e=sum(1,2),D=a*c-b*b
 if(D<.1)return null
 const east=(d*c-e*b)/D,north=(e*a-d*b)/D
 return sqrt(max(0,sum(2,2)-east*d-north*e)/q.length)<.12?[east,north]:null
}
export function forms(city,text,{laser}){
 const file=gunzipSync(readFileSync(`tests/reference/planes-${city}.i16.gz`)),end=file.indexOf(10),told=new Int16Array(new Uint8Array(file.subarray(end+1)).buffer)
 const {buildings}=unpack(JSON.parse(text)),own=JSON.parse(text),stays=new Set((own.laser?.houses??[]).filter(h=>typeof h[2]==='string').map(h=>h[0]))
 if(!laser)delete own.laser
 const g=attach(city,own),s=street(city,city),high=topsOf(g,s),seen=new Map(),out=[]
 const top=(x,z)=>{const k=2*x*8192+2*z;let y=seen.get(k);if(y===undefined)seen.set(k,y=high(x,z));return y}
 const plans=buildings.map(([,p])=>{let area=0,box=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){area+=p[j]*p[i+1]-p[i]*p[j+1];box=[min(box[0],p[i]),min(box[1],p[i+1]),max(box[2],p[i]),max(box[3],p[i+1])]}return {p,walls:[...p,p[0],p[1]],area:abs(area)/2,box}})
 for(let k=0;k<told.length;k+=8){
   const [i,x,z,,share,slope,ridge,clear]=told.subarray(k,k+8),q=plans[i],[a,b,c,d]=q.box
   assert(hypot((a+c)/2-x/10,(b+d)/2-z/10)<.3,`${city}: building ${i} is another one now, run optics/planes.py again`)
   if(stays.has(i))continue
   const parts=plans.filter(o=>o!==q&&o.area<q.area&&o.box[0]<c&&o.box[1]<d&&o.box[2]>a&&o.box[3]>b),free=o=>(X,Z)=>away(o.walls,X,Z)>.75
   let n=0,steep=0,C=0,S=0
   for(let X=ceil(a);X<c;X++)for(let Z=ceil(b);Z<d;Z++){
     if(!inside(X,Z,q.p)||!free(q)(X,Z)||parts.some(o=>inside(X,Z,o.p)||!free(o)(X,Z)))continue
     const lean=leanAt(top,X,Z)
     if(!lean)continue
     n++
     if(atan(hypot(...lean))*180/PI>7){steep++;const w=2*atan2(lean[1],lean[0]);C+=cos(w);S+=sin(w)}
   }
   if(!n)continue
   const turn=abs((atan2(S,C)/2*180/PI+90-ridge+540)%180)
   out.push({i,share:share/100,slope:slope/10,built:steep/n,same:share>50===steep/n>.5,ridge:clear>80&&share>50?steep/n>.1?min(turn,180-turn):90:null})
 }
 const sure=out.filter(q=>abs(q.share-.5)>.15),lines=out.filter(q=>q.ridge!==null)
 return {houses:out,same:out.filter(q=>q.same).length/out.length,sure:sure.length,clear:sure.filter(q=>q.same).length/sure.length,lines:lines.length,ridges:lines.filter(q=>q.ridge<=10).length/lines.length}
}
// The parts of the houses: how many have several, which are smaller than 12 m2,
// which two level ones stand side by side with less than 1.5 m between them, and
// which have walls that cross.
function steps(text){
 const {laser:_,...own}=JSON.parse(text),map=unpack(own).buildings,n=map.length,g=complete(JSON.parse(text)),out={houses:0,small:[],low:[],knots:[],twice:[],empty:g.buildings.filter((b,i)=>!(b[0]>(b[2]||0)+.2)&&(map[i]?.[0]!==b[0]||map[i]?.[2]!==b[2])).map(b=>[b[0],b[2]])}
 const walls=p=>p.flatMap((x,i)=>i%2?[]:[[x,p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]]),deck=b=>b[0]-(b[5].parapet??0),area=p=>abs(walls(p).reduce((a,[x,z,X,Z])=>a+x*Z-X*z,0))/2
 // Half a metre of wall that both have.
 const touch=(p,q)=>walls(p).some(([x,z,X,Z])=>{const l=hypot(X-x,Z-z);return l>.1&&walls(q).some(([a,b,A,B])=>{const u=(s,t)=>((s-x)*(X-x)+(t-z)*(Z-z))/l,v=(s,t)=>abs((s-x)*(Z-z)-(t-z)*(X-x))/l;return v(a,b)<.15&&v(A,B)<.15&&min(l,max(u(a,b),u(A,B)))-max(0,min(u(a,b),u(A,B)))>.5})})
 const side=(a,b,c,d,e,f)=>(c-a)*(f-b)-(d-b)*(e-a),knot=([a,b,c,d],[e,f,g,h])=>side(a,b,c,d,e,f)*side(a,b,c,d,g,h)<0&&side(e,f,g,h,a,b)*side(e,f,g,h,c,d)<0
 let at=n
 for(const [i,,why,...parts] of g.laser.houses){
   // What hangs over a low part is a body of its own.
   if(typeof why!=='string'&&parts.length===1&&parts[0][7]!==undefined)at++
   if(typeof why==='string'||parts.length<2)continue
   const all=[g.buildings[i],...g.buildings.slice(at,at+=parts.length-1)];out.houses++
   for(const [k,b] of all.entries()){
     if(area(b[1])<11.8)out.small.push([i,area(b[1])])
     for(const r of loops(b[1])){const w=walls(r);if(w.some((p,k)=>w.slice(k+1).some(q=>knot(p,q))))out.knots.push(i)}
     for(const c of all.slice(k+1))if(b[5].roof==='flat'&&c[5].roof==='flat'&&abs(deck(b)-deck(c))<1.45&&touch(b[1],c[1]))(abs(deck(b)-deck(c))<.05?out.twice:out.low).push([i,b[0],c[0]])
   }
 }
 return {...out,parts:g.buildings.length-n+out.houses}
}
// The far boxes as they are drawn, each from a place above it. For some of them
// the witness has all the spots that were held back. What those say of a box is
// the height that no more than one in seven of them passes. A box that the laser
// could not measure keeps what the map has, and is not asked.
function beyond(city,text,{laser}){
 const file=gunzipSync(readFileSync(`tests/reference/far-${city}.i16.gz`)),told=new Int16Array(new Uint8Array(file.subarray(file.indexOf(10)+1)).buffer)
 const {laser:seen,...map}=JSON.parse(text),own=laser&&seen?{...map,laser:seen}:map,given=seen?.far,rows=unpack(structuredClone(map)).far.rows
 const g=attach(city,own),s=street(city,city),views=new Map(),step=460,tops=[],off=[],high=list=>[...list].sort((a,b)=>a-b)[round(.85*(list.length-1))]
 let left=0
 const above=(x,z)=>{
   const i=round(x/step),j=round(z/step),k=i+','+j
   if(!views.has(k)){
     const A=[],under=q=>{const r=hypot(q[4],q[6]);return q[1]+q[5]>2&&r<500&&max(abs(q[0]-i*step),abs(q[2]-j*step))<step/2+r}
     neighbourhood(A,box,s,g,{x:i*step,z:j*step,altitude:260,pixels:900});views.set(k,highest(A.filter(under)))
   }
   return views.get(k)(x,z)
 }
 for(let k=0;k<told.length;){
   const [x,z,n]=told.subarray(k,k+=3),want=[],got=[],i=rows.findIndex(r=>round(2*r[0])===x&&round(2*r[1])===z)
   assert(i>=0,city+': the witness has other boxes than the map')
   if(given&&!(given[i]>0)){k+=3*n;left++;continue}
   for(const end=k+3*n;k<end;k+=3){want.push(told[k+2]/10);got.push(above(2*(told[k]+(x>>2))+1,2*(told[k+1]+(z>>2))+1))}
   tops.push({x:x/2,z:z/2,want:high(want),got:high(got),row:[...rows[i].slice(0,5),given?.[i]*map.far.unit,,,,rows[i][5]]});want.forEach((y,i)=>off.push(abs(y-got[i])))
 }
 const by=tops.map(t=>abs(t.want-t.got))
 return {tops,left,top:middle(by),within:share(by,1.5),spots:off.length,off:middle(off),near:share(off,3)}
}
function madeUp({told=true,skip=null,lift=0,east=0,many=14,leafy=.7}={}){
 let seed=7
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const plan=(x,z,w,l,a)=>[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([u,v])=>[x+u*w*cos(a)+v*l*sin(a),z-u*w*sin(a)+v*l*cos(a)]),a=.44
 const over=(X,Z,x,z,w,l)=>abs(X-x)<w&&abs(Z-z)<l
 // A gable, its ridge along the longer side. A podium with a tower, a tank and an
 // antenna. A level roof with a lift house. One that the map has and nobody built. And one
 // whose ridge lies beside the middle, so that its eaves are not alike.
 const houses=[
   [plan(-40,20,11,6,a),(X,Z)=>{const u=(X+40)*cos(a)-(Z-20)*sin(a),v=(X+40)*sin(a)+(Z-20)*cos(a);return abs(u)<11&&abs(v)<6?9+4*(1-abs(v)/6):null}],
   [plan(20,30,20,14,0),(X,Z)=>over(X,Z,20,30,20,14)?over(X,Z,10,34,8,8)?40:over(X,Z,33,24,1.5,1)?11:over(X,Z,28,40,.6,.6)?17:8:null],
   [plan(-40,-30,9,9,0),(X,Z)=>over(X,Z,-40,-30,9,9)?over(X,Z,-42,-28,2,2)?18:15:null],
   [plan(30,-40,8,8,0),()=>null],
   [plan(-50,58,12,7,0),(X,Z)=>over(X,Z,-50,58,12,7)?13-.3*abs(Z-61):null]]
 // Two trees in the street, a bush on the podium, a net before the tower.
 const crowns=[[1,-30,14,4,4],[4,-52,10,3,3],[30,36,11,2,8.5]],net=(X,Z)=>over(X,Z,10,41,6,.8)
 // Where nobody told plants from walls, half of a crown sends back one echo like a
 // roof, and the edge of a roof splits a pulse like a crown. But leaves are rough,
 // and what goes on through them strikes others further down, then the ground.
 const at=(X,Z)=>{for(const [,q] of houses){const y=q(X,Z);if(y!==null)return y}return null},edge=(X,Z)=>[[.4,0],[-.4,0],[0,.4],[0,-.4]].some(([u,v])=>abs((at(X+u,Z+v)??0)-(at(X,Z)??0))>1)
 const x=[],z=[],y=[],kind=[],ret=[],put=(X,Z,Y,k,echo)=>{x.push(X+east);z.push(Z);y.push(Y+30+.06*(random()-.5)+(k!==2&&heldBack(X+east,Z)?lift:0));kind.push(told||k===2?k:1);ret.push(echo)}
 for(let i=0;i<many*160*160;i++){
   const X=160*(random()-.5),Z=160*(random()-.5),c=crowns.find(c=>hypot(X-c[0],Z-c[1])<c[3])
   const top=at(X,Z),split=!told&&random()<.5
   if(c&&random()<leafy){const [,,h,r,foot]=c,t=sqrt(1-(hypot(X-c[0],Z-c[1])/r)**2);const Y=(h+foot)/2+(h-foot)/2*t*(random()<.8?1:2*random()-1)-(told?0:random());put(X,Z,Y,5,split?17:49);if(!told&&!split){put(X,Z,Y-(Y-foot)*random(),5,50);put(X,Z,top??0,top===null?2:6,51)}}
   else if(net(X,Z)&&random()<.8)put(X,Z,34+4*random(),5,49)
   else put(X,Z,top??0,top===null?2:6,split&&edge(X,Z)?33:17)
 }
 const grid=thickened(gridOf({count:x.length,x,z,y,kind,ret},80),skip),list=houses.map(([ring])=>[0,ring,0,null,null,{from:[]}])
 const {rows,owners}=housesOf(grid,list,{year:2023,skip}),deck=new Float32Array(grid.n**2).fill(NaN)
 for(const r of rows)for(const p of r.parts??[]){
   const S=built(p.q,p),i0=round((p.q.x+80)/grid.cell),j0=round((p.q.z+80)/grid.cell)
   for(let k=0;k<S.length;k++)if(S[k]===S[k]){const m=(j0+(k/p.q.w|0))*grid.n+i0+k%p.q.w,v=S[k]+r.foot;if(!(deck[m]>=v))deck[m]=v}
 }
 // How far what is built lies from what stood there, at nine of ten places.
 const wrong=houses.map(([ring,at])=>{const list=[];for(let k=0;k<deck.length;k++){const X=(k%grid.n+.5)*grid.cell-80,Z=(floor(k/grid.n)+.5)*grid.cell-80,y=inside(X,Z,ring)?at(X,Z):null;if(y!==null)list.push(abs(deck[k]-30-y))}return list.sort((a,b)=>a-b)[floor(.9*list.length)]})
 // How many cells of the roofs pass for leaves, and how many of the two crowns.
 const cells=f=>{let n=0,all=0;for(let k=0;k<grid.n**2;k++){const X=(k%grid.n+.5)*grid.cell-80,Z=(floor(k/grid.n)+.5)*grid.cell-80;if(f(X,Z)){all++;n+=grid.tree[k]===grid.tree[k]}}return n/all}
 const leaves=[cells((X,Z)=>at(X,Z)>3&&!net(X,Z)&&!crowns.some(c=>hypot(X-c[0],Z-c[1])<c[3]+1)),cells((X,Z)=>crowns.slice(0,2).some(c=>hypot(X-c[0],Z-c[1])<.8*c[3]))]
 return {wrong,leaves,rows:rows.map(({i,why,foot,parts})=>({i,why,foot,parts:parts?.map(p=>[p.h,p.eave,p.roof,p.direction??null,p.n*grid.cell**2]).sort((a,b)=>a[0]-b[0])})),
   things:thingsOn(grid,deck,{skip}),trees:treesIn(grid,{trunks:[[0,-30],[60,60]],owners}),off:offsetOf(grid,list.map(b=>b[1])),far:[...farTops(grid,[[-40,20,11,6,a,0,0],[-40,-30,9,9,0,0,0],[30,-40,8,8,0,0,0],[20,30,20,14,0,0,0],[10,34,8,8,0,0,0]],skip).tops,...farTops(grid,[[20,30,20,14,0,0,60],[-40,-30,9,9,0,40,0]],skip).tops],block:farTops(grid,[[20,30,20,14,0,0,0]],skip),both:farTops(grid,[[20,30,20,14,0,0,0],[10,34,8,8,0,0,0]],skip)}
}
// A second street that never was, on a slope that climbs a metre in sixteen to
// the east. Here the map has heights, and parts that stand on each other.
function hillside(){
 let seed=11
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const plate=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],on=(X,Z,x,z,w,l)=>abs(X-x)<w&&abs(Z-z)<l,rise=X=>X/16,turn=PI/6
 const list=[
   // Twelve metres over the lower street, as the map says, and eleven over the average one.
   [12,plate(-55,42,12,10),0,{}],
   // A podium, a tower on it, and a crown on that. The map has all three too high,
   // and half of the crown is a shaft that goes down into the tower.
   [12,plate(10,42,22,16),0,{of:1}],[60,plate(10,42,9,9),12,{of:1}],[66,plate(10,42,5,5),60,{of:1}],
   // Two storeys, the lower one hidden by the upper. They end at 26 m, not at 34.
   [30,plate(55,42,8,8),0,{of:2}],[34,plate(55,42,8,8),30,{of:2}],
   // A step that runs aslant to all walls.
   [0,plate(-45,-40,14,14),0,{}],
   // A long low wall on a level roof. Nobody may look at the middle of it.
   [0,plate(12,-52,16,8),0,{}],
   // A low house, and a high one whose wall stands a metre and a half over the line.
   [0,plate(48,-42,6,8),0,{}],[0,plate(60,-42,6,8),0,{}],
   // A tower that the map has three metres higher than any street makes it.
   [120,plate(55,-8,8,8),0,{}],
   // A tower whose height nobody has mapped: they gave it to its podium.
   [0,plate(-40,0,8,8),0,{of:3}],[90,plate(-20,0,12,8),0,{of:3}],
   // A front that leans, before a tower that stands half a metre over its line.
   [90,plate(20,-10,20,8),0,{of:4}],[62,plate(20,-23,20,5),0,{of:4,roof:'skillion',roofHeight:54,direction:180}],
   // A steep gable that is ten metres lower than the map has it.
   [40,plate(-70,-10,9,4),0,{roof:'gabled',roofHeight:9}],
   // A roof like a cross between four low corners. A straight cut leaves it in three.
   [0,plate(-28,42,10,10),0,{}]].map(([h,p,base,f])=>[h,p,base,null,null,{from:[],...f}])
 const top=(X,Z)=>on(X,Z,-55,42,12,10)?rise(-67)+12:on(X,Z,10,42,5,5)?X<10?64:50:on(X,Z,10,42,9,9)?58:on(X,Z,10,42,22,16)?11:on(X,Z,55,42,8,8)?rise(55)+26
   :on(X,Z,-45,-40,14,14)?((X+45)*cos(turn)+(Z+40)*sin(turn)>2?20:12):on(X,Z,12,-52,16,8)?(on(X,Z,12,-52,14,.6)?12:10):on(X,Z,59.25,-42,6.75,8)?34:on(X,Z,48,-42,6,8)?13:on(X,Z,55,-8,8,8)?rise(55)+117:on(X,Z,-40,0,8,8)?rise(-40)+90:on(X,Z,-20,0,12,8)?rise(-20)+20:on(X,Z,20,-10.25,20,8.25)?rise(20)+90:on(X,Z,20,-23,20,5)?rise(20)+4+56*((Z+28)/10)**2:on(X,Z,-70,-10,9,4)?rise(-70)+30-9*abs(Z+10)/4:on(X,Z,-28,42,10,10)?rise(-28)+(abs(X+28)>2.5&&abs(Z-42)>2.5?12:22):null
 const x=[],z=[],y=[],kind=[],ret=[]
 for(let i=0;i<14*160*160;i++){const X=160*(random()-.5),Z=160*(random()-.5),h=top(X,Z);x.push(X);z.push(Z);y.push(30+(h??rise(X))+.06*(random()-.5));kind.push(h===null?2:6);ret.push(17)}
 const grid=gridOf({count:x.length,x,z,y,kind,ret},80),{rows}=housesOf(grid,list,{year:2023,skip:null}),deck=new Float32Array(grid.n**2).fill(NaN),wall=rows[7]
 for(const p of wall.parts)for(let k=0,S=built(p.q,p),i0=round((p.q.x+80)/grid.cell),j0=round((p.q.z+80)/grid.cell);k<S.length;k++)if(S[k]===S[k])deck[(j0+(k/p.q.w|0))*grid.n+i0+k%p.q.w]=S[k]+wall.foot
 // How much of the house with the step is built at the wrong height.
 const aslant=rows[6];let wrong=0,all=0
 for(let X=-58.5;X<-31;X++)for(let Z=-53.5;Z<-26;Z++){const p=aslant.parts.find(p=>inside(X,Z,p.ring));all++;wrong+=!p||abs(p.h+aslant.foot-30-top(X,Z))>.5}
 return {rows,wrong:wrong/all,things:thingsOn(grid,deck)}
}
// Two towers of 60 m that never were, in a survey that has not told plants from
// walls. One wears a screen of louvres around its lift house, one a blade that
// the map has with its true height. Every pulse that strikes a louvre goes on.
function crowned(){
 let seed=5
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const plate=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],on=(X,Z,x,z,w,l)=>abs(X-x)<w&&abs(Z-z)<l,x=[],z=[],y=[],kind=[],ret=[]
 // To the north a tower with a lattice mast and its platform, whose wall stands
 // two metres over the low house next door. To the south one whose three walls lean, and one that
 // hangs over a low part of its own. Between them a house with a low back, as high
 // as the map says, and one with a lift house, each beside a higher one.
 const slope={roof:'skillion',roofHeight:40,direction:90}
 const list=[[0,plate(-20,0,12,10),0,{}],[60,plate(20,0,12,10),0,{of:1}],[100,plate(20,0,3,8),60,{of:1,...slope}],[0,plate(-20,30,12,6),0,{}],[0,plate(4,30,12,6),0,{}],
   [62,plate(20,-30,12,6),0,{of:2}],...[11,20,29].map(x=>[100,plate(x,-30,2,6),60,{of:2,...slope}]),[15,plate(-20,-30,4,6),0,{of:3}],[60,plate(-10,-30,6,6),0,{of:3}],
   [14,plate(-28,17,4,5),0,{}],[20,plate(-20,17,4,5),0,{}],[0,plate(-8,17,4,5),0,{}],[25,plate(0,17,4,5),0,{}],
   // The map has it a metre too high, and knows better: it is a hundred.
   [100,plate(24,15,6,5),0,{}]].map(([h,p,base,f])=>[h,p,base,null,null,{from:[],...f}])
 for(let i=0;i<14*80*80;i++){
   const X=80*(random()-.5),Z=80*(random()-.5),louvre=on(X,Z,-20,0,8,6),house=on(X,Z,-20,0,12,10)||on(X,Z,20,0,12,10)||on(X,Z,-8,30,24,6)||on(X,Z,20,-30,12,6)||on(X,Z,-14,-30,10,6)
   const lean=[[20,0,3,8],[11,-30,2,6],[20,-30,2,6],[29,-30,2,6]].find(([x,z,w,l])=>on(X,Z,x,z,w,l)),row=on(X,Z,24,15,6,5)?99.1:on(X,Z,-24,17,8,5)?X>-24?20:X>-29?14:3:on(X,Z,-4,17,8,5)&&(X>-4?25:X>-7.5&&Z>12.5&&Z<20.5?15:10),north=on(X,Z,-8,30,24,6)&&(on(X,Z,4,30,2,2)?random()<.25?140:90+60*random():X>-10?90:8)
   x.push(X);z.push(Z);y.push(30+(louvre?70+5*random():lean?60+20*(1+(X-lean[0])/lean[2]):north||row||(house?60:0))+.06*(random()-.5));kind.push(house||row?1:2);ret.push(louvre?33:17)
 }
 return housesOf(gridOf({count:x.length,x,z,y,kind,ret},40),list,{year:2023,skip:null}).rows
}
// A street that nobody has sorted. Four crowns, one of them small, one at a wall
// and one below the plants on a front twice as high. And what else splits a
// pulse: a traffic light with two arms, a net over a stall, a railing, a scaffold
// of seven floors before a front, a sign with louvres that is solid on top, and a
// grating high over a flat roof that the map does not know. A pulse goes `way`
// metres through a crown from one echo to the next, on average.
function cluttered({many=17,way=2.5}={}){
 let seed=9
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647},x=[],z=[],y=[],kind=[],ret=[]
 const crowns=[[0,0,3.5,13,5],[0,-18,1.6,6,2.5],[-17.5,0,3.5,13.5,5],[16.8,14,3.2,9,3.5]],echoes=crowns.map(()=>[]),houses=[[-32,-20,12],[20,32,20]]
 for(let i=0;i<many*64*64;i++){
   const X=64*(random()-.5),Z=64*(random()-.5),up=[],roof=houses.find(([a,b])=>X>a&&X<b)
   const sign=abs(X-2)<3&&abs(Z-23)<3,grating=abs(X-2)<2.2&&abs(Z+27)<2.2,deck=sign?random()<.85?22:8:grating?5:0
   for(const [i,[u,v,r,top,foot]] of crowns.entries()){
     const d=((X-u)**2+(Z-v)**2)/r/r,half=(top-foot)/2*sqrt(max(0,1-d)),middle=(top+foot)/2
     if(!roof&&d<1)for(let h=middle+half+way*log(random());h>middle-half;h+=way*log(random())){up.push(h);echoes[i].push(h)}
   }
   if(abs(X-10)<.2&&abs(Z+15)<.2)up.push(8*random())
   else if(abs(Z+15)<.15&&X>10&&X<16||abs(X-10)<.15&&Z>-15&&Z<-10)up.push(8)
   if(abs(X+8)<2&&abs(Z-20)<2&&random()<.6)up.push(4.5+.1*(X+8))
   if(X>18.5&&X<20&&abs(Z)<4)for(let h=17.5;h>2;h-=2.5)if(random()<.4)up.push(h)
   if(X>-20.3&&X<-20&&random()<.6)up.push(13)
   if(X>19.2&&X<20&&Z>10&&Z<18&&random()<.7)up.push(20.5-2*random(),18-2*random())
   if(sign&&deck<9)up.push(21.5-2*random(),17-4*random())
   if(grating)up.push(18-.5*random(),17.2-.5*random())
   up.sort((a,b)=>b-a);up.push(roof?roof[2]:deck)
   for(const [k,h] of up.entries()){x.push(X);z.push(Z);y.push(h+.04*(random()-.5));kind.push(roof||deck||k<up.length-1?1:2);ret.push(up.length<<4|k+1)}
 }
 const grid=gridOf({count:x.length,x,z,y,kind,ret},32),rings=houses.map(([a,b])=>[a,-32,b,-32,b,32,a,32])
 return {trees:treesIn(grid,{owners:ownersOf(grid,rings)}).more,begins:echoes.map(q=>q.sort((a,b)=>a-b)[floor(q.length/20)])}
}
function mathematics(){
 const close=(a,b,by,what)=>assert(abs(a-b)<=by,`${what}: ${a} and not ${b}`),got=madeUp(),[gable,tower,level,none,aside]=got.rows
 for(const r of got.rows)close(r.foot,30,.05,'the ground')
 assert.equal(gable.parts.length,1);{const [h,eave,roof,turn]=gable.parts[0];assert.equal(roof,'gabled');close(h,13,.2,'the ridge');close(eave,9,.2,'the eaves');close(turn,.44*180/PI,3,'the way of the ridge')}
 assert.deepEqual(tower.parts.map(p=>p[2]),['flat','flat']);close(tower.parts[0][0],8,.1,'the podium');close(tower.parts[1][0],40,.1,'the tower');close(tower.parts[1][4],256,20,'its floor')
 assert.equal(level.parts.length,2);close(level.parts[0][0],15,.1,'the level roof');close(level.parts[1][0],18,.1,'the lift house');assert(level.parts.every(p=>p[4]>=12))
 assert.equal(none.why,'gone')
 // 4 m on one side of the ridge and 10 on the other: two slopes, or a gable and
 // what leans on it.
 assert.equal(aside.parts.length,2);assert(aside.parts.every(p=>p[2]!=='flat'));close(max(...aside.parts.map(p=>p[0])),13,.25,'a ridge beside the middle')
 for(const [k,most] of [.2,.2,.2,NaN,.2].entries())if(most)assert(got.wrong[k]<most,`house ${k} of the made-up street is built ${got.wrong[k].toFixed(2)} m wrong`)
 assert.equal(got.things.length,1);{const [x,z,w,l,,foot,top]=got.things[0];close(hypot(x-33,z-24),0,.4,'the tank');close(4*w*l,6,2.5,'its size');close(top-foot,3,.3,'its height')}
 // Parts as one: side by side, around a court, and not over a corner.
 const plate=(x,z,X,Z)=>[[x,z,X,z,X,Z,x,Z]]
 assert.equal(joined(plate(0,0,9,9),plate(9,2,15,6))[0].length,16);assert.equal(joined(plate(0,0,9,9),plate(9.05,0,15,9))[0].length,8)
 assert.deepEqual(joined([[0,0,9,0,9,9,6,9,6,3,3,3,3,9,0,9]],plate(3,6,6,9)).map(r=>r.length),[8,8]);assert.equal(joined(plate(0,0,9,9),plate(9,9,15,15)),null)
 // A small roof between two large ones: all three are even, or a step lies between them.
 {const row=[[0,20,10,1600],[20,24,11.1,320],[24,44,11.4,1600]].map(([x,X,eave,n])=>({roof:'flat',ring:plate(x,0,X,20)[0],eave,n}));even(row)
  for(const [a,b] of [[0,1],[1,2]])assert(row[a].eave===row[b].eave||abs(row[a].eave-row[b].eave)>=1.5,'roofs of '+row.map(p=>p.eave.toFixed(2)).join(', ')+' m side by side')}
 // One crown has a trunk on the map, one has none, and the map has a trunk without one.
 const {trunks,more}=got.trees;assert.equal(trunks[1],null);assert.equal(more.length,1)
 for(const [q,want] of [[trunks[0],[14,4,4,1,0]],[[more[0][2],more[0][3],more[0][4],more[0][0]-4,more[0][1]+52],[10,3,3,0,0]]]){close(q[0],want[0],.4,'a tree');close(q[1],want[1],.4,'its crown');close(q[3],want[3],.4,'its middle');close(q[4],want[4],.4,'its middle');assert(q[2]>want[2]-1&&q[2]<.7*want[0],'where its crown begins')}
 close(hypot(got.off.x,got.off.z),0,.12,'the map lies on the laser');close(madeUp({east:.7}).off.x,.7,.12,'a map that lies beside it')
 close(got.far[0],12.4,.5,'a far gable');close(got.far[1],15,.1,'a far level roof');close(got.far[3],8,.1,'a far podium');close(got.far[4],40,.1,'the far tower on it')
 // A block that the map has without its tower ends where that begins.
 close(got.block.tops[0],8,.1,'a far block');assert.equal(got.block.raised.length,1,'the tower on it');for(const [k,v] of [10,34,8,8,0,40,8].entries())close(got.block.raised[0][k],v,k<4?1.1:.1,'the tower on a far block')
 // Where the map has the tower too, it stands there once.
 assert.deepEqual(got.both.raised,[],'the tower on a far block stands there twice')
 // Nobody built one, one ends below what it is on, and one came after the flight.
 assert.deepEqual([got.far[2],...got.far.slice(5)],[0,0,0])
 // The same again, and also where nobody has told plants from walls.
 assert.deepEqual(madeUp(),got)
 const plain=madeUp({told:false})
 assert(plain.leaves[0]<.02&&plain.leaves[1]>.5,'an unsorted survey takes '+plain.leaves.map(v=>(100*v).toFixed(0)+' %').join(' of the roofs and ')+' of the crowns for leaves')
 for(const [i,r] of got.rows.entries()){const q=plain.rows[i];assert.equal(q.parts?.length,r.parts?.length,'a house of an unsorted survey');for(const [k,p] of (r.parts??[]).entries())close(q.parts[k][0],p[0],.2,'its height')}
 assert.equal(plain.trees.trunks[1],null);assert.equal(plain.trees.more.length,1,'crowns of an unsorted survey')
 for(const [k,by] of [.4,.65].entries()){close(plain.trees.trunks[0][k],trunks[0][k],by,'a tree of an unsorted survey');close(plain.trees.more[0][k+2],more[0][k+2],by,'a tree of an unsorted survey')}
 // And from three points a square metre, where half of what hits a crown goes through.
 const thin=madeUp({many:3,leafy:.5})
 for(const [i,r] of got.rows.entries()){const q=thin.rows[i];assert.equal(q.parts?.length,r.parts?.length,'a house of a thin survey');for(const [k,p] of (r.parts??[]).entries())close(q.parts[k][0],p[0],.15,'its height')}
 assert.equal(thin.trees.trunks[1],null);assert.equal(thin.trees.more.length,1,'crowns of a thin survey')
 for(const [k,by] of [.4,.6].entries()){close(thin.trees.trunks[0][k],trunks[0][k],by,'a tree of a thin survey');close(thin.trees.more[0][k+2],more[0][k+2],by,'a tree of a thin survey')}
 // A roof of glass, with the ground to be seen through it. Only its use tells it
 // from a grove in a court.
 {const n=80,hall=new Float32Array(n*n).fill(NaN),over=hall.slice(),low=hall.slice(),owners=new Uint16Array(n*n)
  for(let k=0;k<n*n;k++){const i=k%n,j=floor(k/n);if(i>19&&i<60&&j>29&&j<50){owners[k]=1;if((i+2*j)%5){over[k]=12;low[k]=j%2?12:5}else hall[k]=0}else hall[k]=0}
  const grid={n,cell:.5,half:20,m:10,roof:hall,tree:over,under:low,ground:new Float32Array(100)},found=glass=>treesIn(grid,{owners,glass}).more.length
  assert(found(null)>0);assert.equal(found(new Set([2])),found(null));assert.equal(found(new Set([1])),0,'trees in a hall of glass')}
 // Balconies up a wall of 20 m, a slim tree in the street before it, and a lamp.
 {const n=120,solid=new Float32Array(n*n),over=solid.slice().fill(NaN),low=over.slice(),owners=new Uint16Array(n*n),leaf=(x,z,w,l,h,foot)=>{for(let k=0;k<n*n;k++)if(abs((k%n+.5)/2-x)<w&&abs((floor(k/n)+.5)/2-z)<l){solid[k]=NaN;over[k]=h-(k%3)*.4;low[k]=foot}}
  for(let k=0;k<n*n;k++)if(k%n<40){owners[k]=1;solid[k]=20}
  leaf(21,20,1,3,18,3);leaf(26,40,1.5,1.5,14,4);leaf(40,20,.8,.8,17,5)
  const found=owners=>treesIn({n,cell:.5,half:30,m:15,roof:solid,tree:over,under:low,ground:new Float32Array(225)},{owners}).more
  assert.deepEqual(found(owners).map(q=>q.slice(0,2).map(Math.round)),[[-4,10]],'trees on a front and a tree before it');assert.equal(found(null).length,2)}
 // A thin crown is as full of holes as the low rim of another. It is a tree in
 // the open, and beside the other it is not.
 {const n=100,found=at=>{
   const solid=new Float32Array(n*n),over=solid.slice().fill(NaN),low=over.slice()
   for(let k=0;k<n*n;k++){const X=(k%n+.5)/2,Z=(floor(k/n)+.5)/2;if(hypot(X-15,Z-25)<4){over[k]=14-.05*hypot(X-15,Z-25)**2;low[k]=5}else if((k%n+floor(k/n))%2&&abs(X-at)<1.75&&abs(Z-25)<2.25){over[k]=7;low[k]=3}}
   return treesIn({n,cell:.5,half:25,m:13,roof:solid,tree:over,under:low,ground:new Float32Array(169)}).more.length}
  assert.equal(found(35),2,'a thin crown in the open');assert.equal(found(20.4),1,'the low rim of a crown')}
 // Lamps, nets, scaffolds and signs are no trees. In spring, with nine points on a square
 // metre, a bare crown is as wide as with leaves, and one tree.
 for(const [{trees,begins},want,what] of [[cluttered(),[[0,0,13,3.5],[0,-18,6,1.6],[-17.3,0,13.5,3.3],[16.7,14,9,3.1]],'a street full of clutter'],[cluttered({many:9,way:12}),[[0,0,13,3.5],[0,-18,6,1.6],[-17.3,0,13.5,3.3],[16.7,14,9,3.1]],'a loose survey in spring']]){
   assert.equal(trees.length,want.length,`trees in ${what}: ${trees.map(q=>q.map(v=>v.toFixed(1))).join(' | ')}`)
   want.forEach(([x,z,h,r],i)=>{const q=trees.find(q=>hypot(q[0]-x,q[1]-z)<1.2);assert(q,`no tree at ${x} ${z} in ${what}`)
     close(q[2],h,1.3,'how high it is in '+what);close(q[3],r,.45,'how wide it is in '+what);close(q[4],begins[i],.8,'where its crown begins in '+what)})}
 // What is held back is not seen: wrong there by 5 m, and every fit is the same.
 const {trees:_,off:__,...blind}=madeUp({skip:heldBack}),{trees:a,off:b,...lifted}=madeUp({skip:heldBack,lift:5})
 assert.deepEqual(lifted.rows.map(r=>r.parts),blind.rows.map(r=>r.parts));assert.deepEqual([lifted.things,lifted.far],[blind.things,blind.far])
 assert.notDeepEqual(madeUp({lift:5}).rows.map(r=>r.parts),got.rows.map(r=>r.parts))
 const hill=hillside(),[steep,podium,shaft,crown,lower,upper,step]=hill.rows
 // Map and laser agree, from the street that makes them agree.
 close(steep.foot,30-67/16,.6,'the street that a height counts from');close(steep.parts[0].h,12,.05,'a height that both have')
 // What stands on others goes down with them, and is no hole under a third.
 const high=q=>max(...q.parts.map(p=>p.h))
 for(const [q,y] of [[podium,41],[shaft,88],[crown,94]])close(high(q)+q.foot,y,.15,'the podium, the tower and the crown on the slope')
 for(const [q,on] of [[shaft,podium],[crown,shaft]])for(const p of q.parts)close(p.base,high(on),.05,'where it begins')
 {const under=shaft.parts.find(p=>inside(12.5,42,p.ring));assert(under,'a hole in a tower');close(under.h+shaft.foot,79.7,.15,'what lies under the shaft')}
 assert.equal(lower.why,'covered');close(lower.end,upper.parts[0].h-.3,.05,'where a hidden storey ends');assert(upper.parts[0].base<upper.parts[0].h)
 assert(step.parts.length<4&&hill.wrong<.03,`a step that runs aslant: ${step.parts.length} parts, ${(100*hill.wrong).toFixed(0)} % of them wrong`)
 {const [,,,tower,podium]=hill.rows.slice(8);close(tower.parts[0].h+tower.foot,30-40/16+90,.15,'a tower that nobody has measured');close(tower.parts[0].h,90,.15,'its height over the street that the height of its podium counts from');assert.equal(podium.why,undefined,'a podium with the height of its tower: '+podium.why);close(podium.parts[0].h+podium.foot,30-20/16+20,.15,'that podium')}
 {const [tower,front,gable]=hill.rows.slice(13);assert.equal(gable.why,undefined,'a gable lower than the map has it: '+gable.why);assert.equal(front.why,'steep','a front that leans: '+(front.why??JSON.stringify(front.parts.map(p=>[p.roof,p.h]))));assert.equal(tower.parts.length,1,'the tower behind it');close(tower.parts[0].h+tower.foot,30+20/16+90,.3,'how high that is')}
 {const {parts,foot}=hill.rows[16],high=parts.filter(p=>p.h>17);assert(parts.length===5&&high.length===1,`a roof like a cross is ${high.length} of ${parts.length} parts`);close(high[0].h+foot,30-28/16+22,.1,'how high it is');close(high[0].n*.25,175,12,'how large it is')}
 // The wall of a neighbour is no part of a house, and a house stands on a street.
 {const [low,,far]=hill.rows.slice(8);assert.equal(low.parts.length,1,'the wall of a higher neighbour');close(low.parts[0].h+low.foot,43,.1,'the house below it');assert(far.foot>30+47/16-.5,`a tower that stands ${(30+47/16-far.foot).toFixed(1)} m below every street`)}
 // From both sides the wall goes on for a metre where nobody may look.
 {let inner=0;for(let X=-2;X<26;X+=.1)if(heldBack(X,-52))inner+=.1;const long=hill.things.reduce((a,q)=>a+2*max(q[2],q[3]),0);assert(inner>7);close(long,28-inner+2,1.8,'a wall on a roof')
  for(const q of hill.things)close(2*min(q[2],q[3]),1.2,.25,'how thick it is')}
 // What is rough high above the street is steel and no crown of a tree, and it is
 // no higher than the last pulse that came back. The map keeps a blade.
 {const [screen,,blade,...rest]=crowned(),[deck,crown]=[...screen.parts].sort((a,b)=>a.h-b.h);assert.equal(screen.parts.length,2,'a tower with a screen of steel')
  close(deck.h,60,.1,'its roof');close(crown.h,73.8,1.6,'its screen');close(crown.n*.25,192,20,'how large that is');assert.equal(blade.why,'steep','a blade on a tower')
  const [low,tower,...drawn]=rest,[under,,back,,lift,,hundred]=drawn.splice(4),[wall]=low.parts.filter(p=>p.whose!==undefined)
  close(max(...low.parts.filter(p=>p!==wall).map(p=>p.h)),8,.1,'the house beside a tower');close(wall?.h??0,90,.1,'the wall of that tower over it');assert.equal(wall.whose,4,'whose wall that is')
  assert.deepEqual(tower.parts.map(p=>round(p.h)),[90],'a tower with a mast');assert.deepEqual(drawn.map(r=>r.why),Array(4).fill('steep'),'a tower whose walls lean')
  assert.deepEqual(under.parts.map(p=>[round(p.h),p.whose]),[[60,10]],'a low part under a tower')
  assert.equal(hundred.parts[0].h,100,'where the two agree, to a hundredth of a tower, the map keeps its word')
  for(const [q,what] of [[back,'a house with a low back'],[lift,'a house with a lift']]){assert.equal(q.parts.length,2,what);assert.deepEqual(q.parts.map(p=>p.whose),[undefined,undefined],what+' is its own')}}
 console.log('laser: a gable, a podium with its tower and a tank, a lift house, a ridge beside the middle, two trees and a house that is not there, all found in made-up points; no fit sees what is held back')
 console.log('laser: on a slope the street that a height counts from, a tower on a podium and a crown on both, a storey under another, a step aslant to all walls, a wall on a roof into the unknown')
}

// What is asked of every city: shares of the crowns, the houses, the ridges and
// the spots, and errors in metres.
const bar={crowns:.9,leaves:.8,ghosts:.05,height:1,radius:.7,forms:.95,ridges:.9,far:1.5,top:.5,tops:.9,roof:.6,roofs:.75}
// Where a city does not reach that yet, and what it must not fall behind. In New
// York and Tokyo nearly every 8 m of a roof have a step or a lift house of their
// own, so what is held back holds things that nobody saw. London has three points
// on a square metre, and light crowns let most of them through.
const open={
 nyc:{far:2.6,top:.61,tops:.72,roofs:.68},
 london:{crowns:.82,leaves:.7,forms:.93,tops:.84},
 tokyo:{tops:.68,roofs:.67}
}
const args=process.argv.slice(2),five=['seattle','nyc','paris','london','tokyo'].filter(c=>existsSync(`tests/reference/lidar-${c}.i16.gz`)),cities=args.filter(a=>!a.startsWith('-'))
const pc=v=>(100*v).toFixed(1).padStart(5)+' %',credits=readFileSync('dist/credits.txt','utf8').split('\n')
if(process.argv[1]===fileURLToPath(import.meta.url)){mathematics();const wrong=[],behind=[],must=(ok,what)=>{if(!ok)wrong.push(what)}
// More is better of a share, less of an error, and trees where nothing is.
const reach=(city,name,v,what)=>{const more=['crowns','leaves','forms','ridges','tops','roofs'].includes(name),good=limit=>more?v>=limit:v<=limit,own=open[city]?.[name];if(!good(bar[name]))behind.push(`${city} ${name} ${more||name==='ghosts'?pc(v).trim():v.toFixed(2)+' m'}`);must(good(own??bar[name]),what)}
// The table in the docs has the same numbers. Nobody else would notice an old one.
const table=readFileSync('docs/city.md','utf8').split('\n').filter(l=>l.startsWith('| ')).map(l=>l.split('|').slice(1,-1).map(q=>q.trim())),column=['','paris','seattle','nyc','london','tokyo'],was={}
const tell=(city,laser,row,v)=>{
 const now=row.endsWith('error')?v.toFixed(1)+' m':(100*v).toFixed(0)+' %'
 if(!laser){was[row]=now;return}
 const there=table.find(l=>l[0]===row)?.[column.indexOf(city)],own=`${now}, was ${was[row]}`
 must(there===own,`${city}: docs/city.md says of "${row}" ${there}. It is ${own}`)
}
for(const city of cities.length?five.filter(c=>cities.includes(c)):five){
 const text=readFileSync(`dist/locations/${city}.json`,'utf8'),survey=JSON.parse(text).laser
 // Whoever flew over it is named, with the licence and the address.
 if(survey){const line=credits.find(l=>l.startsWith(survey.source+' · '));must(/ · (Public domain|Licence Ouverte 2.0|Open Government Licence v3.0|CC BY 4.0|NOAA open data, free for any use) · https:\/\/\S+$/.test(line)&&line.includes(survey.year),`${city}: dist/credits.txt does not say who flew ${survey.source} in ${survey.year}`)}
 for(const laser of [false,true])if(existsSync(`tests/reference/crowns-${city}.i16.gz`)&&(!laser||text.includes('"trees":['))){
   const c=crowns(city,text,{laser})
   tell(city,laser,'Crowns with a tree under them',c.found);tell(city,laser,'Height of trees, typical error',c.high)
   console.log(`${city.padEnd(8)} ${laser?'measured':'before  '} trees: under ${pc(c.found)} of ${c.alike.length} crowns that every method finds, ${pc(c.with)} with those of several trunks, ${pc(c.all)} of all ${c.want.length}, without ${c.poles} poles | height off by ${c.high.toFixed(2)} m, radius by ${c.wide.toFixed(2)} m | ${c.nothing.length} of ${c.trees.length} where the laser saw nothing,${pc(c.bare)}, and${pc(c.tall)} of those over 5 m`)
   if(laser){const u=fromAbove(city,text);console.log(`${city.padEnd(8)} from the air ${u.trees} trees, leaves over ${pc(u.share)} of the ground under measured crowns`);reach(city,'leaves',u.share,`${city}: from the air only ${pc(u.share)} of the ground under crowns lies under leaves`);must(!u.away,`${city}: ${u.away} trees are missing from the air`)}
   if(args.includes('--list')&&laser)console.log('  ',c.alike.filter(q=>q.d>2).slice(0,30).map(q=>`${q.x.toFixed(0)},${q.z.toFixed(0)} h${q.h.toFixed(0)} r${q.r.toFixed(1)} d${q.d.toFixed(1)}`).join(' | '))
   if(!laser)continue
   reach(city,'crowns',c.found,`${city}: ${pc(1-c.found)} of the crowns have no tree`)
   // A tree that the map has and the laser did not see was planted since, or was
   // still too small for it. It stays, as a young one.
   reach(city,'ghosts',c.tall,`${city}: ${pc(c.tall)} of the trees over 5 m stand where the laser saw nothing`)
   reach(city,'height',c.high,`${city}: the trees are ${c.high.toFixed(2)} m too high or too low`)
   reach(city,'radius',c.wide,`${city}: the crowns are ${c.wide.toFixed(2)} m too wide or too narrow`)
 }
 for(const laser of [false,true])if(existsSync(`tests/reference/planes-${city}.i16.gz`)&&(!laser||text.includes('"laser":'))){
   const f=forms(city,text,{laser})
   tell(city,laser,"Level or pitched like the laser's",f.same)
   console.log(`${city.padEnd(8)} ${laser?'measured':'before  '} forms of ${f.houses.length} houses: level or pitched like the laser's ${pc(f.same)}, of ${f.sure} that are clearly one of them ${pc(f.clear)} | ${f.lines} ridges, within 10 degrees ${pc(f.ridges)}`)
   if(args.includes('--list')&&laser)for(const q of f.houses.filter(q=>!q.same).sort((a,b)=>abs(b.share-b.built)-abs(a.share-a.built)).slice(0,40))console.log('  ',q.i,'pitched',q.share.toFixed(2),'built',q.built.toFixed(2),'slope',q.slope.toFixed(0))
   if(!laser)continue
   reach(city,'forms',f.same,`${city}: ${pc(1-f.same)} of the houses are level where the laser saw them pitched, or the other way`)
   reach(city,'ridges',f.ridges,`${city}: ${pc(1-f.ridges)} of the ridges run another way`)
   const t=steps(text)
   console.log(`${city.padEnd(8)} measured ${t.houses} houses in ${t.parts} parts, none smaller than 12 m2, no level ones side by side with less than 1.5 m between them, ${t.twice.length} that are one roof in two parts`)
   must(!t.small.length,`${city}: parts that are too small: ${t.small.slice(0,9).join(' | ')}`)
   must(!t.empty.length,`${city}: parts that begin above their top: ${t.empty.slice(0,9).join(' ')}`)
   must(!t.knots.length,`${city}: walls that cross: ${t.knots.slice(0,9)}`)
   must(!t.low.length,`${city}: steps that are none: ${t.low.slice(0,9).join(' | ')}`)
   must(t.twice.length<=.005*t.parts,`${city}: one roof in two parts: ${t.twice.slice(0,9).join(' | ')}`)
 }
 for(const laser of [false,true])if(existsSync(`tests/reference/far-${city}.i16.gz`)&&(!laser||JSON.parse(text).laser?.far)){
   const b=beyond(city,text,{laser})
   tell(city,laser,'Boxes beyond the square, typical error',b.top)
   console.log(`${city.padEnd(8)} ${laser?'measured':'before  '} tops of ${b.tops.length} boxes beyond the square off by ${b.top.toFixed(2)} m, within 1.5 m ${pc(b.within)}, ${b.left} left to the map | ${b.spots} spots off by ${b.off.toFixed(2)} m, within 3 m ${pc(b.near)}`)
   if(args.includes('--list')&&laser)for(const t of [...b.tops].sort((p,q)=>abs(q.want-q.got)-abs(p.want-p.got)).slice(0,25))console.log('  ',t.row.slice(0,4).map(v=>v.toFixed(0)).join(' '),'laser',t.want.toFixed(1),'built',t.got.toFixed(1),'map',t.row[9]??'')
   if(laser)reach(city,'far',b.top,`${city}: the boxes beyond the square are off by ${b.top.toFixed(2)} m`)
 }
 for(const laser of [false,true]){
   if(laser&&!text.includes('"laser":'))continue
   const m=measure(city,text,{laser})
   tell(city,laser,'Tops of houses, typical error',m.tops.median);tell(city,laser,'Tops within 1.5 m',m.tops.wide);tell(city,laser,'Roofs within 1 m, spot by spot',m.roofs.near)
   console.log(`${city.padEnd(8)} ${laser?'measured':'before  '} tops of ${m.off.length} houses off by ${m.tops.median.toFixed(2)} m, within 1 m ${pc(m.tops.near)}, 1.5 m ${pc(m.tops.wide)} | ${m.cell.length} spots of roofs off by ${m.roofs.median.toFixed(2)} m, within 1 m ${pc(m.roofs.near)}`)
   if(args.includes('--list')&&laser)for(const q of [...m.houses].sort((a,b)=>abs(b.want-b.got)-abs(a.want-a.got)).slice(0,25))console.log('  ',q.i,'laser',q.want.toFixed(1),'built',q.got.toFixed(1),q.seen.length,'spots',q.f?.name??'')
   if(!laser)continue
   const by={};for(const q of m.kept)(by[q.why]??=[]).push(abs(q.want-q.got))
   console.log(`${city.padEnd(8)} the map stays for ${m.kept.length} more, of ${m.kept.length+m.houses.length} in all ${pc(share(m.off.concat(...Object.values(by)),1.5))} are within 1.5 m of the laser |`,Object.entries(by).map(([why,l])=>`${why} ${l.length}, off by ${middle(l).toFixed(1)} m`).join(' | '))
   if(args.includes('--list'))for(const q of m.kept.sort((a,b)=>abs(b.want-b.got)-abs(a.want-a.got)).slice(0,12))console.log('  ',q.i,q.why,'laser',q.want.toFixed(1),'built',q.got.toFixed(1),q.seen.length,'spots',q.f?.name??'')
   // Who stood here before is no part of what stands here now. A building with a
   // part as high as the map says was seen itself.
   {const raw=unpack(JSON.parse(text)),whole=k=>raw.buildings[k][5]?.of,high=new Map()
     for(const [k,,why,...parts] of raw.laser.houses)if(whole(k)&&typeof why!=='string')for(const p of parts)high.set(whole(k),max(high.get(whole(k))??0,p[0]))
     const seen=raw.laser.houses.filter(([k,,why])=>why==='before'&&high.get(whole(k))>=.9*raw.buildings[k][0]).map(([k])=>k)
     must(!seen.length,`${city}: said to be younger than the flight, but the laser saw another part of it: ${seen}`)}
   if(laser)must(m.odd.length<=.01*m.asked,`${city}: houses that stand on no street beside them: ${m.odd}`)
   reach(city,'top',m.tops.median,`${city}: the tops of the houses are off by ${m.tops.median.toFixed(2)} m`)
   reach(city,'tops',m.tops.wide,`${city}: ${pc(1-m.tops.wide)} of the houses are more than 1.5 m too high or too low`)
   reach(city,'roof',m.roofs.median,`${city}: the roofs are off by ${m.roofs.median.toFixed(2)} m`)
   reach(city,'roofs',m.roofs.near,`${city}: only ${pc(m.roofs.near)} of the roofs lie within 1 m of the laser`)
   const [drawn,seen]=[false,true].map(laser=>measure(city,text,{laser,up:350}).roofs.near)
   console.log(`${city.padEnd(8)} from 350 m up, where all houses share one budget, ${pc(seen)} of the spots are within 1 m of the laser, before ${pc(drawn)}`)
   must(seen>max(.4,2*drawn),`${city}: from 350 m up only ${pc(seen)} of the roofs lie within 1 m of the laser, by the map ${pc(drawn)}`)
 }
}
if(behind.length)console.log('laser: still short of what is asked of every city:',behind.join(', '))
assert(!wrong.length,'\n  '+wrong.join('\n  '))}
