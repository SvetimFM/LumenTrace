// A town on its real ground. The height model knows the hill, the map knows the streets:
// here both become one surface on which a street climbs along its length and lies level
// from kerb to kerb, a house stands on one level at the height of its door, and a yard
// follows the hill. dist/earth-ground.js keeps it as the ground of the place. What
// streets.js, pavement.js and fabric.js build as if the town were level is laid on it by
// drape(). All of it depends on a point of the world and its neighbourhood alone, so two
// extracts of one town agree where they overlap.
import {boundsOf,cellAt,put as keep,covering} from './cells.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {heightAt} from './ground.js?v=1f299a82ae99'
import {within} from './water-levels.js?v=1f299a82ae99'
import {finish} from './parts.js?v=1f299a82ae99'
import {substanceId} from './substance.js?v=1f299a82ae99'
import {plots} from './famous.js?v=1f299a82ae99'
const {abs,min,max,hypot,floor,ceil,round,sin,cos,atan2,sqrt}=Math
const clamp=t=>max(0,min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
// The surface: 2 m between two points, 320 m to each side.
export const SIDE=321,PITCH=2,EDGE=PITCH*(SIDE-1)/2
// A town of which nine tenths lie within so many metres of height stays level: the height
// models are not better than that between houses.
const LEVEL=3.5
// So near a large water a height model mixes the quay with the water.
const SHORE=48
// Half a footway beside a carriageway, and how far a bank beside a street reaches.
const WALK=2.4,BANK=11
// How far around a large building a height model still has some of its roof.
const SMEAR=44
const area=p=>{let a=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1];return abs(a)/2}

// Where the public height tiles were flown with lasers or drawn from maps, they show the soil and
// not the roofs: the United States, England and Wales, Norway, Austria, Mexico, Canada, Australia
// and New Zealand (Terrain Tiles, data sources). There nothing is to be taken off.
// [south, north, west, east]
const soils=[[24.4,60,-141,-52],[51,71.5,-170,-129],[18.8,22.4,-160.5,-154.7],[14.5,32.8,-118.5,-86.7],[50.9,55.8,-5.4,1.8],[49.9,50.9,-5.8,.9],[57.9,64,4.4,11.2],[64,71.3,10,14],[66,71.3,14,20],[47.5,48.8,13.1,17],[46.7,47.5,10,16],[-44,-10,112,154],[-47.6,-34,166,179]]
export const bareEarth=(lat,lon)=>soils.some(([s,n,w,e])=>lat>=s&&lat<=n&&lon>=w&&lon<=e)
// Below a famous building, and as far around it as samples of 30 m carry its roof, the ground
// is what the land around it makes likely: a membrane between the heights at its rim.
function beneath(y,sites){
 const mask=[]
 for(const {p} of sites){
   const [x0,z0,x1,z1]=boundsOf(p)
   for(let j=1;j<wide-1;j++)for(let i=1;i<wide-1;i++){
     const x=(i-most)*cell,z=(j-most)*cell
     if(x>x0-SMEAR&&x<x1+SMEAR&&z>z0-SMEAR&&z<z1+SMEAR&&off(p,x,z)<SMEAR)mask.push(i+j*wide)
   }
 }
 if(!mask.length)return
 const cells=[...new Set(mask)],own=new Set(cells);let sum=0,n=0
 for(const k of cells)for(const d of [1,-1,wide,-wide])if(!own.has(k+d)){sum+=y[k+d];n++}
 if(!n)return
 for(const k of cells)y[k]=sum/n
 for(let t=0;t<400;t++){let most=0;for(const k of cells){const v=(y[k-1]+y[k+1]+y[k-wide]+y[k+wide])/4,d=1.7*(v-y[k]);y[k]+=d;most=max(most,abs(d))}if(most<.01)break}
}
// The hill without what stands on it. Radar and lasers from orbit see roofs and crowns.
// Where houses stand, a bump narrower than 80 m goes, but never more of it than the
// houses there are high. Then it is smoothed as far as 30 m samples are uncertain.
const cell=16,most=28,wide=2*most+1
function hill(g,height){
 let y=Float64Array.from({length:wide*wide},(_,i)=>height((i%wide-most)*cell,(floor(i/wide)-most)*cell))
 const bare=!g.laser&&bareEarth(g.lat,g.lon)
 if(!bare)beneath(y,plots(g).filter(q=>!q.court))
 let built=new Float64Array(wide*wide)
 for(const [h,p] of g.buildings){
   let x=0,z=0
   for(let i=0;i<p.length;i+=2){x+=2*p[i]/p.length;z+=2*p[i+1]/p.length}
   const i=round(x/cell)+most,j=round(z/cell)+most
   if(i>=0&&j>=0&&i<wide&&j<wide)built[i+j*wide]+=h*area(p)/(cell*cell)
 }
 const at=(f,i,j)=>f[max(0,min(wide-1,i))+wide*max(0,min(wide-1,j))]
 const pass=(f,taps)=>{
   const r=(taps.length-1)/2
   for(const [a,b] of [[1,0],[0,1]])f=f.map((_,k)=>{let s=0;for(let t=-r;t<=r;t++)s+=taps[t+r]*at(f,k%wide+a*t,floor(k/wide)+b*t);return s})
   return f
 }
 // The edge of a valley stays where it is: what lies far below or above does not count.
 const even=(f,taps)=>{
   for(const [a,b] of [[1,0],[0,1]])f=f.map((v,k)=>{let s=0,n=0;for(let t=-2;t<=2;t++){const q=at(f,k%wide+a*t,floor(k/wide)+b*t),w=taps[t+2]/(1+((q-v)/7)**4);s+=w*q;n+=w}return s/n})
   return f
 }
 const reach=(f,pick)=>{for(const [a,b] of [[1,0],[0,1]])f=f.map((v,k)=>{for(let t=-2;t<=2;t++)v=pick(v,at(f,k%wide+a*t,floor(k/wide)+b*t));return v});return f}
 built=pass(built,[.2,.2,.2,.2,.2])
 const open=bare?y:reach(reach(y,min),max)
 y=even(bare?y:y.map((v,k)=>max(open[k],v-1.3*built[k])),[1/16,4/16,6/16,4/16,1/16])
 // A quadratic spline: its slope has no steps, so neither has a street.
 return (x,z)=>{
   const u=x/cell+most,v=z/cell+most,i=round(u),j=round(v),a=u-i,b=v-j
   const s=[.5*(.5-a)**2,.75-a*a,.5*(.5+a)**2],t=[.5*(.5-b)**2,.75-b*b,.5*(.5+b)**2]
   let h=0
   for(let n=0;n<3;n++)for(let m=0;m<3;m++)h+=s[m]*t[n]*at(y,i+m-1,j+n-1)
   return h
 }
}
function* pieces(p,closed){
 for(let i=closed?0:2,j=closed?p.length-2:0;i<p.length;j=i,i+=2){
   const x=p[j],z=p[j+1],l=hypot(p[i]-x,p[i+1]-z)
   if(l>.05)yield {x,z,l,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l}
 }
}
// Calls back for every point of the surface that is at most r from a box.
function near(x0,z0,x1,z1,r,each){
 const m=(SIDE-1)/2,at=v=>max(0,min(SIDE-1,v))
 const a=at(ceil((x0-r)/PITCH)+m),b=at(floor((x1+r)/PITCH)+m),c=at(ceil((z0-r)/PITCH)+m),d=at(floor((z1+r)/PITCH)+m)
 if(x1+r<-EDGE||x0-r>EDGE||z1+r<-EDGE||z0-r>EDGE)return
 for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)each(i+j*SIDE,(i-m)*PITCH,(j-m)*PITCH)
}
// How far a point lies from a ring, less than zero inside.
export function off(p,x,z){
 let d=Infinity
 for(const e of pieces(p,true)){
   const u=x-e.x,v=z-e.z,t=max(0,min(e.l,u*e.dx+v*e.dz))
   d=min(d,hypot(u-t*e.dx,v-t*e.dz))
 }
 return inside(x,z,p)?-d:d
}

// The ground of a mapped town: {y, bed}. y: the surface, bed: how far the soil lies below
// it under a carriageway or a square, which lie in it. null: the town is level.
// height(x,z): the height model in metres above the pin, rough(x,z): the unevenness of
// open ground, dense(x,z): how built up it is.
// brink(x,z): how high the ground ends above a large water.
export function grade(g,height,{rough=()=>0,dense=()=>1,brink=()=>1.2}={}){
 const land=hill(g,height)
 const all=[],lakes=g.water.filter(q=>q[2]!=null).map(([,p])=>within(p,EDGE+1)).filter(p=>p.length>5)
 for(let x=-EDGE;x<=EDGE;x+=32)for(let z=-EDGE;z<=EDGE;z+=32)if(!lakes.some(p=>off(p,x,z)<SHORE))all.push(land(x,z))
 all.sort((a,b)=>a-b)
 if(!all.length||all[floor(.95*(all.length-1))]-all[floor(.05*all.length)]<LEVEL)return null
 const size=SIDE*SIDE,sum=new Float64Array(size),weight=new Float64Array(size),bed=new Float32Array(size),paved=new Float32Array(size),half=(SIDE-1)/2
 const add=(k,w,y)=>{sum[k]+=w*y;weight[k]+=w}
 // A street says for every point beside it: as high as my middle there. Beyond an end it
 // says so for the line that goes on, and is soon outvoted, so that two pieces of one
 // street agree at their joint and two streets meet halfway.
 for(const [w,p,,bridge,f] of g.roads){
   if(bridge)continue
   for(const e of pieces(p)){
     const h=.56*w,flat=h+(dense(e.x+e.dx*e.l/2,e.z+e.dz*e.l/2)>.1?WALK:.4),X=e.x+e.dx*e.l,Z=e.z+e.dz*e.l
     near(min(e.x,X),min(e.z,Z),max(e.x,X),max(e.z,Z),flat+BANK,(k,x,z)=>{
       const u=x-e.x,v=z-e.z,along=u*e.dx+v*e.dz,side=abs(u*e.dz-v*e.dx),over=max(0,-along,along-e.l),out=max(0,side-flat)
       if(over>flat+6)return
       const w=1/(1+(out*out+2.6*over*over)/4.8)**2
       if(w<.004)return
       add(k,w,land(e.x+e.dx*along,e.z+e.dz*along));paved[k]=max(paved[k],w)
       if(side<h&&over<.5)bed[k]=max(bed[k],.1*smooth((h-side)/.9))
     })
   }
 }
 // As high as the street before a front, and the bank that may rise behind its footway.
 const street=sum.map((v,k)=>weight[k]>.004?v/weight[k]+.1+.6*max(0,sqrt(4.8*(1/sqrt(max(.004,paved[k]))-1))-4):Infinity)
 const m=k=>[(k%SIDE-half)*PITCH,(floor(k/SIDE)-half)*PITCH],open=.03
 const y=new Float32Array(size),base=new Float32Array(size)
 for(let k=0;k<size;k++){
   const [x,z]=m(k)
   base[k]=land(x,z)
   y[k]=(sum[k]+open*base[k])/(weight[k]+open)
 }
 const grid={n:SIDE,step:PITCH,y},level=(x,z)=>max(abs(x),abs(z))<EDGE?heightAt(grid,x,z):land(x,z)
 // What is level in itself: courts and pitches, ponds, and every house at its door.
 const pad=(p,h,w,fall,r=3*fall,mine=()=>1)=>{
   const [x0,z0,x1,z1]=boundsOf(p)
   near(x0,z0,x1,z1,r,(k,x,z)=>{const d=max(0,off(p,x,z)),own=d<r?mine(k):0;if(own)add(k,own*w/(1+(d/fall)**2)**2,h)})
 }
 for(const [kind,p] of g.areas??[]){
   const flat=/^(?:pitch|track|playground|swimming_pool)$/.test(kind)
   if(!flat){
     const [x0,z0,x1,z1]=boundsOf(p)
     if(!/^(?:pier|bridge|steps|construction|brownfield|railway)$/.test(kind))near(x0,z0,x1,z1,0,(k,x,z)=>{if(inside(x,z,p))bed[k]=max(bed[k],.06)})
     continue
   }
   const all=[...pieces(p,true)].map(e=>level(e.x,e.z))
   if(max(...all)-min(...all)<7)pad(p,all.reduce((a,v)=>a+v,0)/all.length,.8,2.5)
 }
 // The doors know the shore already: a house beside a lake stands on its bank, not below it.
 shores()
 // A famous building stands on one level, and so does its forecourt. A height model has its
 // roof in it, and the bump that is left of that would lead up to its door.
 const sites=plots(g)
 for(const {p,front,court} of sites){
   const edge=[...pieces(p,true)].map(e=>[e.x+e.dx*e.l/2,e.z+e.dz*e.l/2]),up=front.filter(([x,z])=>max(abs(x),abs(z))<EDGE).map(q=>level(...q)).sort((a,b)=>a-b),[x0,z0,x1,z1]=boundsOf(p)
   if(!up.length||edge.filter(([x,z])=>g.water.some(([,q])=>inside(x,z,q))).length*4>edge.length)continue
   // A court is a gorge that the heights do not know: no path across it climbs over their slope.
   pad(p,up[up.length>>1],court?90:3,court?4:max(4,min(14,.12*hypot(x1-x0,z1-z0))))
 }
 const gone=p=>{const [x0,z0,x1,z1]=boundsOf(p);return sites.some(q=>inside((x0+x1)/2,(z0+z1)/2,q.p))}
 const doors=doorways(g,level,(x,z)=>{const i=round(x/PITCH)+half,j=round(z/PITCH)+half;return i<0||j<0||i>=SIDE||j>=SIDE?0:weight[i+j*SIDE]})
 // Where one outline lies within another, as a cathedral in the block around it, the smaller has the ground.
 const low=g.buildings.filter(b=>!((b[2]||0)>2.2)&&!b[5]?.open&&max(abs(b[1][0]),abs(b[1][1]))<EDGE+60&&!(sites.length&&gone(b[1]))).map(b=>({p:b[1],box:boundsOf(b[1]),up:b[5]?.up??0,size:area(b[1])})).sort((a,b)=>b.size-a.size)
 const owner=new Int32Array(size).fill(-1)
 for(const [i,{p,box:[x0,z0,x1,z1]}] of low.entries()){
   const x=(x0+x1)/2,z=(z0+z1)/2
   if(low.slice(0,i).some(({p,box:b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p)))near(x0,z0,x1,z1,5,(k,x,z)=>{if(off(p,x,z)<5)owner[k]=i})
 }
 // A whole block may be one outline, drawn over 13 m of hill. Such a block stands in the hill
 // on its upper side: only a house is worth a pit.
 const was=y.slice(),reach=(k,{up,size})=>size<900?1:1-smooth((was[k]-up-2.5)/2)
 for(const [i,q] of low.entries())pad(q.p,q.up,.45,1.3,3.9,k=>owner[k]<=i?reach(k,q):0)
 // Small waters lie in the ground beside them, at the height of the lowest bank.
 for(const row of g.water){
   if(row[2]!=null)continue
   const banks=[...pieces(row[1],true)].map(e=>level(e.x,e.z)).sort((a,b)=>a-b)
   if(!banks.length)continue
   // A brook runs down its valley: no sheet is level enough for all of it.
   if(banks.at(-1)-banks[0]>4&&area(row[1])>90){row[4]=true;continue}
   row[3]=round(100*(banks[floor(.1*banks.length)]-.06))/100
   pad(row[1],row[3]+.05,1.2,2)
 }
 for(let k=0;k<size;k++){
   const [x,z]=m(k)
   y[k]=(sum[k]+open*(base[k]+rough(x,z)*(open/(open+weight[k]))**2))/(weight[k]+open)
 }
 // No soil climbs the wall of a house: between two of them it lies as low as the lower one
 // needs, and the other stands on its plinth. Behind a house it is cut back to a bank.
 // Only a street that passes higher stays, and hides a cellar, and the ground before a door.
 const step=new Float32Array(size).fill(-Infinity)
 for(const [x0,z0,h] of doors)near(x0,z0,x0,z0,2.6,(k,x,z)=>{if(hypot(x-x0,z-z0)<2.6)step[k]=max(step[k],h)})
 for(const [i,q] of low.entries()){
   const {p,box:[x0,z0,x1,z1],up}=q
   near(x0,z0,x1,z1,7,(k,x,z)=>{
     const d=off(p,x,z)
     // Between a footway and a front lies no heap: a house whose door is on the street above
     // shows the lower one a wall down to its stones.
     if(d>-3&&!(step[k]>street[k]))y[k]=min(y[k],street[k])
     if(y[k]<=up+.05)return
     if(d<0&&owner[k]>i||d>2.4&&step[k]>up+.3)return
     const top=up+.05+.8*max(0,d-1.6)
     if(y[k]>top)y[k]=top+(y[k]-top)*max(smooth((paved[k]-.35)/.5),1-reach(k,q))
   })
 }
 shores()
 // The land around goes on from every sixteenth metre of the edge in straight lines.
 const last=SIDE-1,every=cell/PITCH
 for(const at of [t=>t,t=>last*SIDE+t,t=>t*SIDE,t=>last+t*SIDE]){
   for(let t=0;t<=last;t++){const a=floor(t/every)*every,b=min(last,a+every);y[at(t)]=y[at(a)]+(y[at(b)]-y[at(a)])*(t-a)/max(1,b-a);bed[at(t)]=0}
 }
 // Whose doorstep a lower neighbour has cut away goes down to the highest ground that is left.
 for(const [,,h,list] of doors){
   let top=-Infinity
   for(const [,p,b] of list)if(!(b>2.2)&&max(abs(p[0]),abs(p[1]))<EDGE-8){const side=turns(p);for(const e of pieces(p,true))if(e.l>1)for(const t of [.2,.5,.8])top=max(top,level(e.x+e.dx*t*e.l+.9*side*e.dz,e.z+e.dz*t*e.l-.9*side*e.dx))}
   if(top>-Infinity&&top<h-.15)for(const b of list)if(b[5])b[5].up=round(100*top)/100
 }
 return {y,bed}
 // The shore of a large water: a height model rarely has it where the map has it.
 function shores(){
   const decks=(g.areas??[]).map(([,p])=>({p,b:boundsOf(p)}))
   for(const [,p,h] of g.water){
     if(h==null)continue
     const r=48,q=within(p,EDGE+r)
     if(q.length<6)continue
     const [x0,z0,x1,z1]=boundsOf(q)
     const sides=[...pieces(q,true)]
     const cells=new Map(),grid=24
     for(const e of sides)for(const c of covering(min(e.x,e.x+e.dx*e.l)-r,min(e.z,e.z+e.dz*e.l)-r,max(e.x,e.x+e.dx*e.l)+r,max(e.z,e.z+e.dz*e.l)+r,grid))keep(cells,c,e)
     near(x0,z0,x1,z1,r,(k,x,z)=>{
       let d=Infinity
       for(const e of cells.get(cellAt(x,z,grid))??[]){const u=x-e.x,v=z-e.z,t=max(0,min(e.l,u*e.dx+v*e.dz));d=min(d,hypot(u-t*e.dx,v-t*e.dz))}
       // The sheet of the water ends the ground, so its last metres go on below it.
       // What the map lays out over the water, squares and piers, stays as high as the bank.
       const wet=inside(x,z,q),over=brink(x,z)
       if(wet){y[k]=d<4||weight[k]>.5||decks.some(({p,b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))?h+over:h;bed[k]=0}
       else if(d<r)y[k]=max(h+over*smooth(1-(d-20)/28),min(y[k],h+over+1.3*d))
     })
   }
 }
}
// A cathedral comes in many parts, and not all of them say whose they are. Those of one
// name that touch are one house, and so is what begins high above the ground over another.
function whole(groups){
 const rows=groups.map(list=>{
   const b=list.map(([,p])=>boundsOf(p)),low=min(...list.map(q=>q[2]||0)),big=list.reduce((a,q)=>area(q[1])>area(a[1])?q:a)
   return {list,low,name:list.find(q=>q[5]?.name)?.[5].name,x0:min(...b.map(q=>q[0])),z0:min(...b.map(q=>q[1])),x1:max(...b.map(q=>q[2])),z1:max(...b.map(q=>q[3])),p:big[1]}
 }),root=rows.map((_,i)=>i),top=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},names=new Map(),cells=new Map(),size=24
 for(const [i,q] of rows.entries()){
   if(q.name)keep(names,q.name,i)
   if(q.low<=2.2)for(const c of covering(q.x0,q.z0,q.x1,q.z1,size))keep(cells,c,i)
 }
 for(const same of names.values())for(const i of same)for(const j of same){
   const a=rows[i],b=rows[j]
   if(i<j&&a.x0<b.x1+1&&b.x0<a.x1+1&&a.z0<b.z1+1&&b.z0<a.z1+1)root[top(j)]=top(i)
 }
 for(const [i,q] of rows.entries())if(q.low>2.2){
   const x=(q.x0+q.x1)/2,z=(q.z0+q.z1)/2,j=(cells.get(cellAt(x,z,size))??[]).find(j=>rows[j].list.some(([,p])=>inside(x,z,p)))
   if(j!==undefined)root[top(i)]=top(j)
 }
 const out=new Map()
 for(const [i,q] of rows.entries()){const k=top(i),list=out.get(k);if(list)list.push(...q.list);else out.set(k,[...q.list])}
 return out.values()
}
// Every house stands at the height of the street before its door: the side that looks
// at the nearest street, or the door that the map knows. All parts of it stand together.
function doorways(g,level,street){
 const parts=new Map(),found=[]
 for(const b of g.buildings)keep(parts,b[5]?.of??b[1],b)
 const doors=new Map(),size=24
 for(const [x,z,f] of g.things?.entrance??[])keep(doors,cellAt(x,z,size),[x,z,/main|yes/.test(f?.is??'')])
 for(const list of whole([...parts.values()])){
   if(!list.some(([,p])=>max(abs(p[0]),abs(p[1]))<EDGE+40))continue
   let best=null,mean=0,n=0
   for(const [,p] of list)for(const e of pieces(p,true)){mean+=level(e.x+e.dx*e.l/2,e.z+e.dz*e.l/2);n++}
   mean/=max(1,n)
   for(const [,p,base] of list){
     const [x0,z0,x1,z1]=boundsOf(p),left=turns(p)
     for(const e of pieces(p,true)){
       const x=e.x+e.dx*e.l/2,z=e.z+e.dz*e.l/2,nx=left*e.dz,nz=-left*e.dx
       if(base>2.2)continue
       // The street that a wall looks at counts by how near it is and how much of it.
       // On a steep hill the door is not where the ground is highest or lowest.
       const score=street(x+1.5*nx,z+1.5*nz)*min(12,e.l)/(1+(level(x+.8*nx,z+.8*nz)-mean)**2/16)
       if(!best||score>best.score)best={score,x:x+.8*nx,z:z+.8*nz}
     }
     for(const c of covering(x0-1,z0-1,x1+1,z1+1,size))for(const [x,z,main] of doors.get(c)??[])if(x>x0-1&&x<x1+1&&z>z0-1&&z<z1+1&&abs(off(p,x,z))<1.2){
       const score=street(x,z)*(main?400:14)+(main?40:.5)
       if(!best||score>best.score)best={score,x,z}
     }
   }
   // Without a street it stands on the middle of its ground.
   const y=!best||best.score<.05?mean:level(best.x,best.z)
   for(const b of list)if(b[5])b[5].up=round(100*y)/100
   found.push([best?.x??NaN,best?.z??NaN,y,list])
 }
 return found
}
const turns=p=>{let a=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1];return a>0?1:-1}

// The surface as triangles, large where the hill is even and far, small where it bends:
// every triangle halves its longest side until it lies close enough. Two that share a side
// halve it together, so nothing gapes. keep: points of the edge that are always corners.
// Returns [corner, corner, corner] as numbers of points.
const TILE=32
export const facets=(grid,limit,view)=>facetsOf(grid,view)(limit)
// What each point is worth is found once, however often somebody then asks for fewer.
export function facetsOf({y,bed},{x=0,z=0,altitude=0}={},every=8){
 const n=SIDE,last=n-1,error=new Float32Array(n*n),half=last/2,high=y.map((v,k)=>v-bed[k])
 // Under a street the ground must not come through, and what it is like there nobody
 // sees. Beside one a footway hides a few centimetres.
 const beside=new Uint8Array(n*n)
 bed.forEach((v,k)=>{if(v>.03)for(const o of [-n-1,-n,-n+1,-1,1,n-1,n,n+1])if(k+o>=0&&k+o<n*n)beside[k+o]=1})
 const wrong=(k,v)=>bed[k]>.03?max(0,v-y[k]+.3*bed[k],high[k]-.06-v):v>high[k]?v-high[k]:max(0,high[k]-v-(beside[k]?.05:0))
 // How large an error looks: metres for each metre of distance.
 const seen=Float32Array.from({length:n*n},(_,k)=>1/max(9,hypot((k%n-half)*PITCH-x,(floor(k/n)-half)*PITCH-z,altitude)-6))
 for(let t=0;t<=last;t+=every)for(const k of [t,last*n+t,t*n,last+t*n])error[k]=Infinity
 const mid=(a,b)=>(a+b)/2,legs=(a,c)=>abs(a%n-c%n)+abs(floor(a/n)-floor(c/n))
 // From the smallest triangles up: a point is worth its own error and that of all points
 // that need it.
 const visit=(a,b,c)=>{
   // a, b: the long side, c: the right angle, as x+y*n.
   const leg=legs(a,c)
   if(leg<2)return
   const m=mid(a,b)
   if(legs(c,m)>1){
     visit(c,a,m);visit(b,c,m)
     error[m]=max(error[m],error[mid(c,a)],error[mid(b,c)])
   }
   error[m]=max(error[m],wrong(m,(high[a]+high[b])/2)*seen[m])
 }
 const roots=[]
 for(let j=0;j<last;j+=TILE)for(let i=0;i<last;i+=TILE){
   const a=i+j*n,b=a+TILE,c=a+TILE*n,d=c+TILE
   if((i+j)/TILE%2)roots.push([a,d,b],[d,a,c]);else roots.push([c,b,a],[b,c,d])
 }
 // Errors cross from tile to tile over their common sides: twice settles it.
 const settle=()=>{for(const [a,b,c] of roots)visit(a,b,c)}
 settle()
 for(let k=0;k<6;k++){const before=error.slice();settle();if(before.every((v,i)=>v===error[i]))break}
 const cut=limit=>{
   const out=[],split=(a,b,c)=>{
     const m=mid(a,b)
     if(legs(a,c)>1&&error[m]>limit){split(c,a,m);split(b,c,m)}else out.push([a,b,c])
   }
   for(const [a,b,c] of roots)split(a,b,c)
   return out
 }
 return limit=>{
   let low=.0007,list=cut(low)
   if(list.length>limit){
     let top=.05
     for(let k=0;k<9;k++){const m=sqrt(low*top),q=cut(m);if(q.length>limit)low=m;else{top=m;list=q}}
     if(list.length>limit)list=cut(top)
   }
   return list
 }
}

// Lays the solids from `first` on, which stand as if the town were level, on the land:
// small ones rise with it, long ones lean along their length and bend where it bends, flat
// triangles become facets. Whoever has its true height already is `fixed`.
// land(x,z): the ground, view: who looks, as nobody sees a centimetre from afar.
const paint=()=>finish(substanceId('paint'),null,.5)
export function drape(A,first,land,view){
 const more=[],slack=(x,z)=>max(.012,.0011*hypot(x-view.x,z-view.z,view.altitude||0)),count=A.length
 for(let i=first;i<count;i++){
   const q=A[i]
   if(q.fixed){delete q.fixed;continue}
   if(q[3]===2){
     const list=sheet([[q[0],q[2]],[q[4],q[5]],[q[6],q[8]]],q[1],land,slack).map(([a,b,c])=>[...a,21,...b,0,c[0],q[9],q[10],0,c[1],c[2],0,0])
     for(const t of list)t.instance=q.instance
     A[i]=list[0]
     for(let k=1;k<list.length;k++)more.push(list[k])
     continue
   }
   const list=bent(q,land,slack(q[0],q[2]))
   A[i]=list[0]
   for(let k=1;k<list.length;k++)more.push(list[k])
 }
 for(const q of more)A.push(q)
}
// Three corners [x, z] on the land. Whether a side is halved depends on that side alone,
// so two triangles that share it stay together.
function sheet(t,top,land,slack,deep=0){
 let side=-1,long=2.2
 if(deep<7)for(let k=0;k<3;k++){
   const [x,z]=t[k],[X,Z]=t[(k+1)%3],l=hypot(X-x,Z-z)
   if(l<=long)continue
   const a=land(x,z),b=land(X,Z),off=max(...[.25,.5,.75].map(f=>abs(a+(b-a)*f-land(x+(X-x)*f,z+(Z-z)*f))))
   if(off>slack((x+X)/2,(z+Z)/2)||l>40){side=k;long=l}
 }
 if(side<0)return [t.map(([x,z])=>[x,land(x,z)+top,z])]
 const a=t[side],b=t[(side+1)%3],c=t[(side+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 return [...sheet([a,m,c],top,land,slack,deep+1),...sheet([m,b,c],top,land,slack,deep+1)]
}
function bent(q,land,slack){
 const [x,y,z,type]=q
 let [,,,,w,h,l,c,s]=q
 const leaning=abs(q[14])>1e-5&&type!==1,flat=type===16
 if(max(w,l)<.45||type!==7&&!flat||leaning&&w>l){
   const o=q.slice();o[1]+=land(x,z);o.instance=q.instance;o.station=q.station
   return [o]
 }
 // A box leans along its length.
 if(w>l&&!leaning){[w,l]=[l,w];[c,s]=[-s,c]}
 // What lies on the ground reaches into it, as that may fall away beside it.
 let low=0
 if(!flat&&!leaning&&h>.04&&abs(y-h)<.03)low=.16
 const slope=leaning?-q[14]/q[15]:0,L=l*(leaning?q[15]:1),n=max(1,ceil(2*L/1.5)),at=k=>-L+2*L*k/n
 const ys=Array.from({length:n+1},(_,k)=>land(x+s*at(k),z+c*at(k))),out=[],look=flat?paint():[q[9],q[10]]
 for(let i=0;i<n;){
   let j=i+1
   while(j<n){
     let fits=true
     for(let k=i+1;k<=j&&fits;k++)fits=abs(ys[i]+(ys[j+1]-ys[i])*(k-i)/(j+1-i)-ys[k])<=slack
     if(!fits)break
     j++
   }
   const u=at(i),v=at(j),m=(u+v)/2,rise=(ys[j]-ys[i])/(v-u)+slope,k=hypot(1,rise),o=q.slice()
   o[0]=x+s*m;o[1]=y-low+slope*m+(ys[i]+ys[j])/2+(flat?.004:0);o[2]=z+c*m
   o[3]=7;o[4]=w;o[5]=h+low;o[6]=(v-u)/2*k+(n>1?.012:0);o[7]=c;o[8]=s;o[9]=look[0];o[10]=look[1]
   o[14]=-rise/k;o[15]=1/k
   if(i===0)o.instance=q.instance
   o.station=q.station
   out.push(o)
   i=j
 }
 return out
}
// A street near the eye, as wide as it is and bent as the land is, so that rails, lines
// and a second street that crosses it meet it everywhere. A box would lie level across.
export function strip(x,z,dx,dz,l,half,top,land,slack){
 const at=(d,side)=>[x+dx*d+dz*side,z+dz*d-dx*side],a=at(0,-half),b=at(0,half),c=at(l,half),d=at(l,-half)
 return [[a,b,c],[a,c,d]].flatMap(t=>sheet(t,top,land,slack))
}
// The pieces of a street along its middle: [from, to, height, height], as long as the
// street is straight enough.
export function bends(x,z,dx,dz,l,land,slack,most=24){
 const n=max(1,ceil(l/1.5)),ys=Array.from({length:n+1},(_,k)=>land(x+dx*l*k/n,z+dz*l*k/n)),out=[]
 for(let i=0;i<n;){
   let j=i+1
   while(j<n&&(j+1-i)*l/n<=most){
     let fits=true
     for(let k=i+1;k<=j&&fits;k++)fits=abs(ys[i]+(ys[j+1]-ys[i])*(k-i)/(j+1-i)-ys[k])<=slack
     if(!fits)break
     j++
   }
   out.push([l*i/n,l*j/n,ys[i],ys[j]]);i=j
 }
 return out
}

// Solids from `first` on go up by so much: a house stands level on its hill.
export function lift(A,first,up){
 if(up)for(let i=first;i<A.length;i++){
   const q=A[i]
   q[1]+=up
   if(q[3]===21){q[5]+=up;q[12]+=up}
 }
}
// The walls between a house and the ground that falls away below it, along those of its
// sides where it does: [from, to, foot] in metres along the side, as high as the house
// stands. wet(x,z): the level of a water there.
export function plinthOf(e,up,land,wet){
 const parts=max(1,min(8,ceil(e.l/5))),out=[]
 for(let i=0;i<parts;i++){
   const a=e.l*i/parts,b=e.l*(i+1)/parts,x=t=>e.x+e.dx*t+.12*e.nx,z=t=>e.z+e.dz*t+.12*e.nz,m=(a+b)/2,pool=wet(x(m)+.4*e.nx,z(m)+.4*e.nz)
   const foot=min(land(x(a),z(a)),land(x(m),z(m)),land(x(b),z(b)),pool==null?Infinity:pool-.3)
   if(foot<up-.04)out.push([a,b,foot-.25])
 }
 return out
}
