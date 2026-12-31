// What grows close to the ground and on walls, and what the trees drop: hedges, beds,
// climbers, weeds and fallen leaves. Each is one box full of leaves (type 9, theme
// 130), which the kernels fill cell by cell (optics/verdure.wgsl).
import {phenology} from './canopy.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {countryOf} from './things.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {readWall} from './solids.js?v=a24778a34563'
import {wears,autumnOf} from './leaves.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {min,max,round,floor,hypot,atan2,abs}=Math
const clamp=v=>min(1,max(0,v))

export const THICKET=130
export const kinds=['box','yew','privet','beech','ivy','creeper','bedding','geranium','bulbs','azalea','litter','weeds']
// cover: how many of the cells hold a leaf. tint: how far the leaves have turned, for an
// evergreen how much is young. bloom: how many shoots flower. For fallen leaves tint is their
// green beside their red, and the last word holds outline and red.
export const leafCode=(kind,cover,tint=0,bloom=0)=>kinds.indexOf(kind)+16*round(31*clamp(cover))+512*round(63*clamp(tint))+32768*(kind==='litter'?bloom:round(63*clamp(bloom)))
export const readLeaves=code=>({kind:kinds[code&15],cover:(code>>4&31)/31,tint:(code>>9&63)/63,bloom:(code>>15&63)/63})

// Hedges by country, the common ones more often. Clipped they are as high as this where
// the map does not say. Hornbeam is as good as beech: both keep their brown leaves.
const usual={uk:'privet privet yew box beech',fr:'beech beech box privet yew',us:'yew box privet privet',jp:'azalea azalea azalea box',it:'box privet privet yew','':'privet beech yew box'}
const high={box:.8,yew:1.5,privet:1.35,beech:1.6,azalea:.75}
const named={buxus:'box',taxus:'yew',ligustrum:'privet',fagus:'beech',carpinus:'beech',rhododendron:'azalea',ilex:'box',thuja:'yew',prunus:'privet'}
// What a hedge looks like on a day. Beech turns in autumn and holds its dry leaves until
// the buds open, privet loses some in the cold, the others are green all year and pale
// where they have just grown.
export function hedgeOf({x,z,h,f},g,date){
 const lat=g.lat??45,list=(usual[countryOf(cultureAt(g.lat,g.lon))]??usual['']).split(' ')
 const kind=named[(f?.species??f?.genus??'').split(' ')[0].toLowerCase()]??list[lotSeed(7,round(4*x),round(4*z),523)%list.length]
 const {bud,fall,day}=phenology(date,lat,0),young=bud*clamp(1-(day-125)/60)*(day>90?1:0)
 return {kind,height:h||high[kind],code:kind==='beech'?leafCode(kind,.97-.2*clamp(fall-bud+1),max(fall,1-bud)):leafCode(kind,kind==='privet'?.97-.3*(1-bud):.98,.75*young)}
}
// One straight piece of it, as wide as it can be clipped.
export function growHedge(A,box,g,date,{h,f,root,X,Z,l,a,base}){
 const {kind,height,code}=hedgeOf({x:root[0],z:root[1],h,f},g,date),half=min(.38,.16+.17*height)
 box(A,X,base+height/2,Z,9,half,height/2,l/2+.6*half,a,lotSeed(3,round(8*X),round(8*Z),29)/4294967296,THICKET,code)
 return kind
}

// Leaves lie under the crown that has dropped them and lee of it: the wind of autumn comes from
// the west in these latitudes. They stay on grass and in gutters, and a street is swept.
const outline=[0,1,0,0,2,0,1,0]
const look=(genus,kind)=>{
 const {shape,turned:[r,g]}=wears(genus,kind)
 return {tint:g/r,form:outline[shape]+4*max(0,min(15,round((r-.12)/.04)))}
}
const share=(date,lat,kind,v,genus)=>{
 const {drop,day,fall}=phenology(date,lat,kind,v,autumnOf(genus))
 // By the end of January the wet has taken most of them.
 return drop>0?drop*(1-.55*clamp((day-335)/45)):day<60&&fall<.01&&abs(lat)>28?.4*clamp((58-day)/50):0
}
const nine=[0,-1,1].flatMap(a=>[0,-1,1].map(b=>[a,b]))
// level: how high the ground is at a place. onWay: the carriageway there, if any.
export function litter({g,date,view,trees,roads,level,onWay,limit=700,reach=75}){
 const out=[],lat=g.lat??45,near=[],walls=polyBounds(g.buildings),wet=polyBounds(g.water),lawns=polyBounds(g.green)
 for(const t of trees){
   const [x,z,h,v,kind,wide,turn,,air,genus]=t
   if(kind===2&&genus!=='larix'&&genus!=='metasequoia'&&genus!=='taxodium'||kind===4||turn<.12)continue
   const d=hypot(x-view.x,z-view.z)
   if(d>reach)continue
   const much=share(date,lat,kind,v,genus)
   if(much>.03)near.push({x,z,d,much,...look(genus,kind),v,r:min(9,1.15*(air?.[0]??.36*h*(wide??1)))})
 }
 near.sort((a,b)=>a.d-b.d||a.x-b.x||a.z-b.z)
 const taken=new Set()
 for(const {x,z,much,tint,form,v,r} of near){
   if(out.length>=limit)break
   const side=4.8
   // One grid for all trees, so that two crowns do not strew the same ground twice.
   const X=x+.35*r,Z=z
   for(let i=floor((X-r)/side);i<=(X+r)/side;i++)for(let j=floor((Z-r)/side);j<=(Z+r)/side;j++){
     const u=(i+.5)*side,w=(j+.5)*side,far=hypot(u-X,w-Z)/r,key=i+','+j
     if(far>1||taken.has(key)||out.length>=limit)continue
     taken.add(key)
     strew(u,w,side/2,1,(1-.85*far*far)*much,tint,form,v)
   }
 }
 // A tile lies on one level. Where a kerb runs through it, it falls into four.
 function strew(x,z,half,depth,much,tint,shape,v){
   const at=nine.map(([a,b])=>[x+.96*a*half,z+.96*b*half])
   const closed=at.map(([a,b])=>covered(walls,a,b,.12)||covered(wet,a,b,.1)),levels=at.map(([a,b])=>level(a,b))
   if(closed.every(Boolean))return
   if(closed.some(Boolean)||levels.some(y=>abs(y-levels[0])>.012)){
     if(depth>3)return
     for(const a of [-.5,.5])for(const b of [-.5,.5])strew(x+a*half,z+b*half,half/2,depth+1,much,tint,shape,v)
     return
   }
   const way=onWay(x,z),green=levels[0]<=.02&&!way&&covered(lawns,x,z,0)
   const cover=much*(green?.62:way?.09:.26)*(half<1?1.25:1)
   if(cover<.02||out.length>=limit)return
   out.push([x,levels[0]+(green?.035:.016),z,half*1.06,half*1.06,0,cover,tint,shape,(v*7.31+x*.137+z*.071)%1])
 }
 // The wind sweeps the carriageway and leaves a line along the kerb.
 for(const t of near){
   if(out.length>=limit)break
   for(const q of roads.list){
     if(q.t.bridge)continue
     const a=t.x-q.x,b=t.z-q.z,s=a*q.dx+b*q.dz,off=a*q.dz-b*q.dx,side=off<0?-1:1
     if(abs(off)<q.h||abs(off)>q.h+3.6||s<-t.r||s>q.l+t.r)continue
     const lo=max(.3,s-.8*t.r),hi=min(q.l-.3,s+1.1*t.r)
     if(hi-lo<1)continue
     const m=(lo+hi)/2,k=side*(q.h-.2),x=q.x+q.dx*m+q.dz*k,z=q.z+q.dz*m-q.dx*k,key='k'+round(x/3)+','+round(z/3)
     if(taken.has(key)||level(x,z)>.02)continue
     taken.add(key)
     out.push([x,.05,z,.21,(hi-lo)/2,atan2(q.dx,q.dz),min(1,1.15*t.much),t.tint,t.form,t.v])
   }
 }
 return out
}
export function strewLeaves(A,box,rows){
 for(const [x,y,z,w,l,a,cover,tint,shape,k] of rows)box(A,x,y,z,9,w,.02,l,a,k,THICKET,leafCode('litter',max(.04,cover),tint,shape))
}

// How green the lawns of a country are in the middle of each month, where they are mown and
// seldom watered. Those of London stay green in winter and those of Tokyo, of zoysia, sleep like
// straw. In Seattle it hardly rains from July to September. Then how many daisies and
// dandelions of seven stand in them, from the month when they begin.
const turf={
 uk:['.76 .74 .8 .9 .96 .9 .76 .7 .8 .88 .86 .8','2 3 5 7 5 3 2 1','2 6 4 1 0 0 0 0'],
 fr:['.7 .7 .78 .9 .94 .84 .66 .6 .72 .84 .8 .74','2 3 5 6 4 2 1 1','3 6 3 1 0 0 0 0'],
 us:['.34 .32 .42 .74 .92 .9 .8 .76 .82 .8 .62 .44','0 0 1 2 2 2 1 0','1 5 5 1 0 0 0 0'],
 jp:['.1 .1 .18 .46 .76 .92 .96 .94 .86 .6 .34 .16','0 0 0 0 0 0 0 0','1 3 3 1 0 0 0 0'],
 it:['.52 .54 .68 .88 .92 .84 .7 .66 .76 .82 .72 .58','2 4 5 4 2 1 0 1','4 5 2 1 0 0 0 0'],
 west:['.86 .86 .9 .96 .94 .8 .5 .34 .44 .74 .88 .88','2 4 6 6 4 2 0 0','2 6 5 2 0 0 0 0'],
 warm:['.82 .82 .84 .88 .9 .92 .92 .92 .92 .9 .88 .84','0 0 0 0 0 0 0 0','0 0 0 0 0 0 0 0'],
}
const mean=(row,day)=>{const t=(day-15.5)/30.42+12,i=floor(t),a=row[i%12],b=row[(i+1)%12];return a+(b-a)*(t-i)}
// green, cut (1 to 7, about a centimetre each above two) and the flowers. Grass grows fastest
// in May and stands still in winter.
export function lawnOn(g,date){
 const culture=cultureAt(g.lat,g.lon),row=turf[culture.name==='Seattle'?'west':countryOf(culture)]??turf[abs(g.lat??45)<27?'warm':'fr']
 const {day}=phenology(date,g.lat),[green,daisies,gold]=row.map(v=>v.split(' ').map(Number))
 const by=list=>round(mean([0,0,...list,0,0],day)),growth=mean([0,0,.4,.9,1,.8,.4,.2,.5,.4,.1,0],day)
 return {green:mean(green,day),cut:1+round(2*growth),daisies:by(daisies),gold:by(gold)}
}
export const lawnWord=({green,cut,daisies,gold})=>min(.995,green)+2*(cut+8*daisies+64*gold)
export const lawnGround=({green})=>-.01-green
// What nobody mows, by the kind of ground and the word of the map for it.
export const tall=([kind,,word])=>/^(?:scrub|shrubbery|heath|meadow|grassland|wood|forest|wetland)$/.test(word??kind)
export const isBed=([,,word])=>word==='flowerbed'
// Where a lawn is worn down to the soil: before benches, in gates and about the foot of trees.
// Outlines of six corners, none like the other.
const bared=new WeakMap()
export function worn(g){
 if(bared.has(g))return bared.get(g)
 const out=[],list=polyBounds(g.green.filter(q=>q[0]!=='sand'&&!tall(q)&&!isBed(q)))
 const patch=(x,z,r)=>{
   if(!covered(list,x,z,0))return
   const v=i=>lotSeed(i,round(20*x),round(20*z),811)/4294967296,p=[]
   for(let i=0;i<6;i++){const q=r*(.72+.5*v(i)),a=(i+.6*v(i+9))*1.0472;p.push(x+q*Math.cos(a),z+q*Math.sin(a))}
   out.push({x,z,p})
 }
 for(const [kind,r] of [['bench',1.05],['gate',1.3],['tree',.72]])for(const [x,z,f] of g.things?.[kind]??[])if(f?.why!=='gone')patch(x,z,r)
 bared.set(g,out)
 return out
}

// A mapped flower bed: bulbs from the middle of March, bedding plants from the end of May
// until the frost, and pansies with much bare soil between them in winter.
export function bedOn(date,lat){
 const {day}=phenology(date,lat),later=(abs(lat)-48)*1.1
 if(day>74+later&&day<128+later){const v=clamp(min(day-74-later,128+later-day)/14);return {kind:'bulbs',height:.2+.16*v,cover:.62,tint:0,bloom:.75*v}}
 if(day>=146&&day<304){const v=clamp((day-138)/40);return {kind:'bedding',height:.16+.2*v,cover:.6+.36*v,tint:.25*clamp((day-262)/40),bloom:(.3+.34*v)*(1-.6*clamp((day-270)/34))}}
 return {kind:'bedding',height:.12,cover:.34,tint:.1,bloom:.24}
}
export function plantBeds(A,box,g,date,view,limit,level=()=>0,reach=80){
 const {kind,height,cover,tint,bloom}=bedOn(date,g.lat??45),list=polyBounds(g.green.filter(isBed)).map(q=>({...q,d:hypot(max(0,q.x-view.x,view.x-q.X),max(0,q.z-view.z,view.z-q.Z))})).filter(q=>q.d<reach).sort((a,b)=>a.d-b.d||a.x-b.x||a.z-b.z)
 let n=0
 for(const {p} of list){
   // The rows follow its longest side.
   let long=0,c=1,s=0
   for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,x=p[j]-p[i],z=p[j+1]-p[i+1],l=hypot(x,z);if(l>long){long=l;c=x/l;s=z/l}}
   let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity
   for(let i=0;i<p.length;i+=2){const u=p[i]*c+p[i+1]*s,v=p[i+1]*c-p[i]*s;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}
   const own=lotSeed(5,round(4*p[0]),round(4*p[1]),77)/4294967296
   const set=(u,v,h)=>{
     const at=[[0,0],[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>{const U=u+a*h,V=v+b*h;return [U*c-V*s,V*c+U*s]}),held=at.map(([x,z])=>inside(x,z,p))
     if(!held.some(Boolean)||n>=limit)return
     if(!held.every(Boolean)){if(h>.24)for(const a of [-.5,.5])for(const b of [-.5,.5])set(u+a*h,v+b*h,h/2);return}
     const [x,z]=at[0]
     box(A,x,level(x,z)+height/2,z,9,h,height/2,h,atan2(-s,c),.98*own+n%600/65536,THICKET,leafCode(kind,cover,tint,bloom))
     n++
   }
   for(let u=u0+.8;u<u1+.8;u+=1.6)for(let v=v0+.8;v<v1+.8;v+=1.6)set(u,v,.8)
 }
 return n
}

// Climbers. Ivy is green all year, creeper turns red in October and is bare in winter. One
// wall in so many has one, by country.
const climbed={uk:.3,fr:.16,us:.14,it:.2,jp:.1}
export function climberOf(x,z,g,date,share=1){
 const v=i=>lotSeed(i,round(4*x),round(4*z),907)/4294967296
 if(v(1)>share*(climbed[countryOf(cultureAt(g.lat,g.lon))]??.14))return null
 if(v(2)<.72)return {kind:'ivy',k:v(3),code:leafCode('ivy',.94,.2)}
 const {leaf,fall}=phenology(date,g.lat??45,0,v(4))
 return leaf>.08?{kind:'creeper',k:v(3),code:leafCode('creeper',.94*leaf,fall)}:null
}
// On a wall in a garden or between two of them, over its whole height.
export function growOver(A,box,g,date,{root,X,Z,l,a,base,top}){
 const q=top>=1.1&&climberOf(root[0],root[1],g,date,1.4)
 if(q)box(A,X,base+top/2+.03,Z,9,l/2,top/2+.05,.22,a+1.5707963,(q.k*61+lotSeed(1,round(8*X),round(8*Z),31)/4294967296)%1,THICKET,q.code)
}
// Which side of a wall of a house is the open air: 1 along its normal, -1 against it, 0 where
// both sides or neither lie in a house. Nothing may grow into a room.
export function openSide(walls,q){
 const r=q[6]+.3,at=n=>covered(walls,q[0]+n*r*q[8],q[2]+n*r*q[7],0)
 return at(1)===at(-1)?0:at(1)?-1:1
}
// The feet of the walls about the view, nearest first, always in the same order.
function feet(A,g,view,reach,fits){
 const walls=polyBounds(g.buildings),out=[]
 for(const q of A){
   if(q[3]!==1||q[11]!==5||q[4]<.6||q[6]>.2||q[1]-q[5]>.6||!fits(q))continue
   const d=hypot(q[0]-view.x,q[2]-view.z)
   if(d>reach)continue
   const n=openSide(walls,q)
   if(n)out.push({d,q,n})
 }
 return out.sort((a,b)=>a.d-b.d||a.q[0]-b.q[0]||a.q[2]-b.q[2])
}
const doorsOf=g=>[...(g.shops??[]).map(q=>[q[1],q[2]]),...g.things?.entrance??[]]
// On the walls of houses that have neither window nor door, and where there is no shop.
export function climb(A,box,g,date,view,limit,reach=80){
 const doors=doorsOf(g),walls=polyBounds(g.buildings)
 let n=0
 for(const {q,n:side} of feet(A,g,view,reach,q=>q[4]>=1.3&&q[5]>=1.2&&readWall(q[15]).style===0)){
   if(n>=limit)break
   if(doors.some(([x,z])=>hypot(x-q[0],z-q[2])<q[4]+1.5))continue
   const c=climberOf(q[0],q[2],g,date)
   if(!c)continue
   const height=min(2*q[5]-.1,3+9*c.k),wide=min(q[4]-.05,2.5+4*c.k),out=side*(q[6]+.07)
   // The next house may begin before this wall ends.
   if([-1,0,1].some(e=>covered(walls,q[0]+out*q[8]+e*wide*q[7],q[2]+out*q[7]-e*wide*q[8],0)))continue
   box(A,q[0]+out*q[8],q[1]-q[5]+height/2,q[2]+out*q[7],9,wide,height/2,.09,atan2(q[8],q[7]),c.k,THICKET,c.code)
   n++
 }
 return n
}

// Weeds in the joints: at the foot of a wall, where nobody treads and the rain runs down, and
// about the foot of street trees. They sprout in April and the frost takes most of them.
// Even a 14 cm tuft still occupies two pixels at 64 m on a 960 px focal
// plane. Keep those across a square, always giving the nearest walls priority.
// How many metres of wall in a hundred have them, by country, is assumed.
const joints={uk:.3,fr:.26,us:.3,it:.4,jp:.14}
export function weeds(A,box,g,date,view,{trees=[],level=()=>0,onWay=()=>false,limit=160,reach=64}={}){
 const {day}=phenology(date,g.lat??45),grown=clamp((day-95)/45)*(1-.8*clamp((day-300)/40)),cover=.1+.5*grown,rows=[]
 const share=(joints[countryOf(cultureAt(g.lat,g.lon))]??.28)*(.35+.65*grown),doors=doorsOf(g),wet=polyBounds(g.water),walls=polyBounds(g.buildings)
 for(const {q,n} of feet(A,g,view,reach,()=>true)){
   const pieces=max(1,round(q[4]/1.1)),half=q[4]/pieces,out=n*(q[6]+.045)
   for(let i=0;i<pieces&&rows.length<limit;i++){
     const s=(2*i+1)*half-q[4],x=q[0]+s*q[7]+out*q[8],z=q[2]-s*q[8]+out*q[7],v=lotSeed(1,round(8*x),round(8*z),409)/4294967296
     if(v>share||doors.some(([a,b])=>hypot(a-x,b-z)<half+1)||covered(wet,x,z,.1)||covered(walls,x,z,0)||onWay(x,z))continue
     const y=level(x,z),tall=.035+.05*grown*(.5+v/share)
     // Only where the wall stands on the ground, not over a passage.
     if(q[1]-q[5]>y+.12)continue
     rows.push([x,y+tall,z,min(half,1.1),tall,.05,atan2(q[8],q[7]),v/share])
   }
 }
 for(const [x,z,h] of trees){
   if(rows.length>=limit)break
   if(hypot(x-view.x,z-view.z)>reach||covered(polyBounds(g.green),x,z,0)||onWay(x,z)||covered(walls,x,z,.6))continue
   const v=lotSeed(2,round(8*x),round(8*z),409)/4294967296,tall=.03+.05*grown
   if(v<1.6*share)rows.push([x,level(x,z)+tall,z,.5,tall,.5,0,v])
 }
 for(const [x,y,z,w,h,l,a,k] of rows)box(A,x,y,z,9,w,h,l,a,min(.999,k),THICKET,leafCode('weeds',cover))
 return rows.length
}

// A street tree stands in a square of earth that lies along its kerb, with a rim of granite.
// Where no carriageway is near, or no paving, a tree has none. Which way the kerb is, and how
// far, is asked of the ground itself. Assumed: 1.2 m wide, as is usual, less at a near kerb.
const wide=.6,ring=[...Array(24).keys()].map(i=>[Math.sin(i*Math.PI/12),Math.cos(i*Math.PI/12)])
export function kerbBeside(x,z,onWay,reach=3.5){
 for(let r=.25;r<=reach;r+=.25){
   const hit=ring.filter(([a,b])=>onWay(x+r*a,z+r*b))
   if(!hit.length)continue
   const nx=hit.reduce((v,q)=>v+q[0],0),nz=hit.reduce((v,q)=>v+q[1],0),l=hypot(nx,nz)
   return l>.01?{nx:nx/l,nz:nz/l,far:r}:null
 }
 return null
}
export function treePits(A,box,g,view,{trees,level,onWay,limit=120,reach=45}){
 const lawns=polyBounds(g.green),walls=polyBounds(g.buildings),soil=200+substanceId('soil'),stone=200+substanceId('granite-grey')
 let count=0
 const near=trees.map(t=>({t,d:hypot(t[0]-view.x,t[1]-view.z)})).filter(q=>q.d<reach&&q.t[4]!==4).sort((a,b)=>a.d-b.d)
 for(const {t:[x,z],d} of near){
   if(count+5>limit)break
   if(onWay(x,z)||covered(lawns,x,z,0)||covered(walls,x,z,.75))continue
   const kerb=kerbBeside(x,z,onWay)
   if(!kerb||kerb.far<.5)continue
   const {nx,nz,far}=kerb,front=min(wide,far-.3),half=(front+wide)/2,off=(front-wide)/2,X=x+off*nx,Z=z+off*nz,a=atan2(nx,nz),y=level(x,z)
   box(A,X,y+.002,Z,7,wide,.01,half,a,.5,soil);count++
   if(d>25)continue
   for(const e of [-1,1]){
     box(A,X+e*half*nx,y+.004,Z+e*half*nz,7,wide+.05,.014,.05,a,.5,stone)
     box(A,X+e*wide*nz,y+.004,Z-e*wide*nx,7,.05,.014,half-.05,a,.5,stone)
     count+=2
   }
 }
 return count
}

// Boxes with geraniums before some windows, from the first floor up. They come out after the
// last frosts of the middle of May and go in with the first of October. The kernels lay the
// windows on a wall from its style (optics/facade.wgsl), so this is the same sum for the
// styles with single windows: pitch corner pier wide sill rail, metres. A front with a
// balcony along a storey (first, last) keeps it free there. How many windows have a box, by
// country, is assumed: whole flats have them, others none.
export const sashes={1:[2.7,.3,.5,1.2,.9,0,0,0],5:[2.7,.45,.5,1.25,.1,.95,2,2],6:[2.7,.4,.5,1.12,.45,.8,1,0],7:[2.7,.35,.5,1.12,.65,0,0,0],8:[2.1,.4,.5,1.06,.5,0,0,0]}
const boxed={uk:.09,fr:.13,us:.05,it:.2,jp:.03}
// The windows of a wall above the ground floor, each as its place along the wall, the height
// of its sill or rail above the foot of the wall, and half its width.
export function windowsOf(q,street=0){
 const {style,rise,pitch:own}=readWall(q[15]),row=sashes[style]
 if(!row)return []
 const [usualPitch,corner,pier,wide,sill,rail,first,last]=row,want=max(1,rise),storeys=max(1,floor(2*q[5]/want+.5)),tall=2*q[5]/storeys,room=2*q[4]-2*corner,out=[]
 let pitch=own||usualPitch
 const bays=room>.7*pitch&&tall>.6*want?floor(room/pitch+.5):0
 if(!bays)return out
 pitch=room/bays
 const half=min(wide,pitch-pier)/2
 for(let j=0;j<storeys;j++){
   const level=floor((q[1]-q[5]-street)/tall+j+.5)
   if(level<1||half<.3||first&&level===first||last&&storeys-j===last)continue
   for(let b=0;b<bays;b++)out.push({s:corner+(b+.5)*pitch-q[4],y:j*tall+(rail||sill),half,level,flat:floor(b/2)})
 }
 return out
}
export function windowBoxes(A,box,g,date,view,{level=()=>0,limit=80,reach=45}={}){
 const {day}=phenology(date,g.lat??45)
 if(day<136||day>288)return 0
 const share=boxed[countryOf(cultureAt(g.lat,g.lon))]??.08,walls=polyBounds(g.buildings),clay=200+substanceId('terracotta'),full=clamp((day-126)/40),rows=[]
 for(const q of A){
   if(q[3]!==1||q[11]!==5||q[4]<.6||q[6]>.2||!sashes[readWall(q[15]).style])continue
   const far=hypot(q[0]-view.x,q[2]-view.z)
   if(far>reach+q[4])continue
   const n=openSide(walls,q)
   if(!n)continue
   for(const {s,y,half,level:storey,flat} of windowsOf(q,level(q[0],q[2]))){
     const v=i=>lotSeed(i,round(4*q[0])+97*flat,round(4*q[2])+storey,613)/4294967296
     if(v(1)>share)continue
     const out=n*(q[6]+.12),x=q[0]+s*q[7]+out*q[8],z=q[2]-s*q[8]+out*q[7],d=hypot(x-view.x,z-view.z)
     // The house next door may begin here.
     if(d<reach&&!covered(walls,x,z,0))rows.push({d,x,y:q[1]-q[5]+y,z,half:half-.06,a:atan2(q[8],q[7]),k:v(2)})
   }
 }
 rows.sort((a,b)=>a.d-b.d||a.x-b.x||a.y-b.y)
 let count=0
 for(const {x,y,z,half,a,k} of rows){
   if(count+2>limit)break
   box(A,x,y+.075,z,7,half,.075,.085,a,k,clay)
   box(A,x,y+.15+.09+.05*full,z,9,half+.04,.09+.05*full,.13,a,.98*k,THICKET,leafCode('geranium',.7+.25*full,.15,.3+.35*full))
   count+=2
 }
 return count
}
