// Ways that the map leads through a house: a lane under Venetian rooms, a
// street under an arch, a sidewalk in an arcade, a bridge between the shops
// that stand on it. The walls that such a way meets get an opening as high as
// the storeys it needs, a house has a ceiling over it, and a side that runs
// along the front stands on piers.
import {inside} from './mapdata.js?v=a24778a34563'
import {crossed,put} from './cells.js?v=a24778a34563'
const {abs,min,max,hypot,ceil,round}=Math

const kinds=new Set(['footway','sidewalk','pedestrian','path','cycleway','steps','road'])
const BAY=3.9,PIER=.52

// Adds to every lot its `ways` [{x,z,dx,dz,l,left,right,foot,high,walls}] and to its
// edges their `gaps` [from, to, height, piers, how deep the arcade is].
export function openPassages(g,{lots,cells,cell,courts=[]}){
 const found=[]
 // Above the street only a covered way leads through a house, one that stands
 // about as high as the way.
 const walks=[...g.paths.filter(q=>kinds.has(q[0])&&(!q[3]?.bridge||q[3].covered)),...(g.decks??[]).filter(q=>q[0]==='path'&&q[3]?.covered)]
 const ways=[...courts.map(q=>({...q.way})),...g.roads.filter(r=>!r[3]).map(([w,p])=>({p,w:1.12*w+.9,foot:0,clear:4.2,covered:true,road:true})),
   ...walks.map(([kind,w,p,f])=>({p,w:min(6,w||(f?.covered?3.2:2.4)),foot:min(...f?.up??[0]),clear:2.35+(f?.top||0),covered:!!f?.covered,shy:kind==='sidewalk'}))]
 for(const way of ways){
   const {p}=way,at=[],met=new Map(),sum=[0]
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=hypot(dx,dz)
     sum.push(sum.at(-1)+l)
     if(l<.02)continue
     for(const c of crossed(x,z,dx/l,dz/l,l,cell))for(const e of cells.get(c)??[]){
       if(abs(e.low-way.foot)>2.2||e.lot.f.open)continue
       const D=(dx*e.dz-dz*e.dx)
       if(abs(D)<1e-9)continue
       const t=((e.x-x)*e.dz-(e.z-z)*e.dx)/D,u=((e.x-x)*dz-(e.z-z)*dx)/D
       if(t<-.02||t>1.02||u<-.02||u>e.l+.02)continue
       const s=sum.at(-2)+l*min(1,max(0,t)),list=met.get(e.lot)
       if(!list)met.set(e.lot,[s]);else if(!list.some(v=>abs(v-s)<.02))list.push(s)
     }
   }
   const total=sum.at(-1)
   way.sum=sum;way.met=met
   for(const [lot,list] of met){
     const cuts=[0,...list.sort((a,b)=>a-b),total]
     // A pinnacle over an arch or a thin wall, in the middle of a street.
     const thin=way.road&&2*min(lot.plan.w,lot.plan.l)<1.4
     for(let i=1;i<cuts.length;i++){
       const from=cuts[i-1],to=cuts[i]
       if(to-from<(thin?.1:1.4)||!inside(...spot(p,sum,(from+to)/2),lot.p))continue
       // A map drawn by hand leads some sidewalks a little into the wall.
       let deep=0
       for(let k=1;k<8;k++)deep=max(deep,depth(lot,...spot(p,sum,from+(to-from)*k/8)))
       if(!thin&&deep<(way.covered?.5:way.shy?1.3:.8))continue
       const ends=[from<.01?depth(lot,...spot(p,sum,0)):0,to>total-.01?depth(lot,...spot(p,sum,total)):0]
       found.push({way,lot,from,to,sum,ends})
     }
   }
 }
 // A piece of a way that lies wholly in the house meets none of its walls. It
 // goes on from one that does.
 const starts=new Map(),corner=(x,z)=>round(10*x)+','+round(10*z)
 for(const way of ways)for(const i of [0,way.p.length-2])put(starts,corner(way.p[i],way.p[i+1]),way)
 for(const {way:{p},lot,from,to,sum,ends} of found)for(const i of [0,1])if(ends[i]>=.7)for(const way of starts.get(corner(...spot(p,sum,i?to:from)))??[]){
   const total=way.sum.at(-1)
   if(way.met.has(lot)||!(total>.2)||abs(lot.base-way.foot)>2.2||!inside(...spot(way.p,way.sum,total/2),lot.p))continue
   way.met.set(lot,[])
   found.push({way,lot,from:0,to:total,sum:way.sum,ends:[0,total].map(d=>depth(lot,...spot(way.p,way.sum,d)))})
 }
 // A way that stops in the middle of a house is no passage, unless another
 // one goes on from there.
 const goesOn=(q,i)=>q.ends[i]<.7||found.some(o=>o!==q&&o.lot===q.lot&&near(o.way.p,...spot(q.way.p,q.sum,i?q.to:q.from),.4))
 const laid=found.filter(q=>goesOn(q,0)&&goesOn(q,1)),streets=laid.filter(q=>q.way.road),wings=new Map()
 for(const q of laid)lay(q)
 // A house that a laser saw in parts is one house. A street that leads through
 // one of them takes its width from those beside it.
 if(g.laser&&streets.length)for(const lot of lots)if(lot.f.flown&&lot.f.of&&lot.base<2.2)put(wings,lot.f.of,lot)
 const more=[]
 for(const q of streets)for(const lot of wings.get(q.lot.f.of)??[])if(takes(q,lot)&&!laid.some(o=>o.way===q.way&&o.lot===lot))more.push({...q,lot})
 for(const q of more)lay(q)
 for(const lot of new Set([...found,...more].map(q=>q.lot)))if(lot.ways)for(const e of lot.edges)open(e,lot)
}
// Whether a street that leads through one part of a house lies in another one
// too, up to where one that comes in askew is clear of it.
function takes({way:{p,w},sum,from,to},lot){
 // Neither is any place on it farther from its middle than half its length.
 const [mx,mz]=spot(p,sum,(from+to)/2)
 if(hypot(mx-lot.X,mz-lot.Z)>lot.reach+(to-from+w)/2+.4*w+1)return false
 for(let s=from-w/2;s<to+w/2;s++){
   const [x,z]=spot(p,sum,s-.1),[X,Z]=spot(p,sum,s+.1),l=hypot(X-x,Z-z)||1
   for(const v of [-.4,-.2,0,.2,.4])if(inside(x+(Z-z)/l*v*w,z-(X-x)/l*v*w,lot.p))return true
 }
 return false
}

// A hand-modelled facade can replace several map lots at once. Its
// solid masonry must still leave room for the mapped ways through those
// lots. Work in each wall's own frame. Cut a lintel above the way and
// retain the walls to either side. Aligned walls only, so an oblique
// crossing cannot remove a large triangular piece of unrelated masonry.
export function openMasonry(solids,ways,base){
 let list=solids
 for(const way of ways){
   const end=base+way.high,foot=base+way.foot
   const shift=(way.right-way.left)/2,half=(way.left+way.right)/2
   const x=way.x+way.dx*way.l/2+shift*way.dz,z=way.z+way.dz*way.l/2-shift*way.dx
   const parts=[]
   for(const p of list){
     const low=p[1]-p[5],high=p[1]+p[5]
     if(p[3]!==7||p[14]||p.lamp||low>=end||high<=foot){parts.push(p);continue}
     const c=p[7],d=p[8],w=p[4],l=p[6]
     const du=Math.abs(way.dx*c-way.dz*d),dv=Math.abs(way.dx*d+way.dz*c)
     if(min(du,dv)>.08){parts.push(p);continue}
     const u=(x-p[0])*c-(z-p[2])*d,v=(x-p[0])*d+(z-p[2])*c
     const W=(.5*way.l+.25)*du+half*dv,L=(.5*way.l+.25)*dv+half*du
     const a=max(-w,u-W),b=min(w,u+W),i=max(-l,v-L),j=min(l,v+L)
     if(a>=b||i>=j){parts.push(p);continue}
     function slab(x0,x1,z0,z1,y0,y1){
       if(min(x1-x0,z1-z0,y1-y0)<.005)return
       const q=p.slice(),X=(x0+x1)/2,Z=(z0+z1)/2
       q[0]+=X*c+Z*d;q[1]=(y0+y1)/2;q[2]+=Z*c-X*d
       q[4]=(x1-x0)/2;q[5]=(y1-y0)/2;q[6]=(z1-z0)/2
       parts.push(q)
     }
     slab(-w,w,-l,l,end,high)
     slab(-w,w,-l,l,low,foot)
     const y0=max(low,foot),y1=min(high,end)
     slab(-w,a,-l,l,y0,y1);slab(b,w,-l,l,y0,y1)
     slab(a,b,-l,i,y0,y1);slab(a,b,j,l,y0,y1)
   }
   list=parts
 }
 return list
}
function lay({way,lot,from,to,sum}){
 const {p,w}=way,rise=lot.rise,tall=lot.eave-lot.base
 let high=lot.base+rise*ceil((way.clear+.3-lot.base)/rise)
 if(high>lot.eave-.6)high=max(min(way.clear+.3,lot.eave-.12),lot.eave-.6)
 if(tall<1.9)return
 for(let i=1;i<sum.length;i++){
   const a=max(from,sum[i-1]),b=min(to,sum[i])
   if(b-a<.1)continue
   const l=sum[i]-sum[i-1],dx=(p[2*i]-p[2*i-2])/l,dz=(p[2*i+1]-p[2*i-1])/l
   const q={x:p[2*i-2]+dx*(a-sum[i-1]),z:p[2*i-1]+dz*(a-sum[i-1]),dx,dz,l:b-a,left:w/2,right:w/2,foot:way.foot,high,arcade:[],
     first:a<=from+.01,last:b>=to-.01,road:way.road}
   // Which side has no room for a wall of its own? There the front is open.
   // A street keeps its width, and nothing stands on it.
   if(!way.road)for(const side of ['left','right']){
     const m=side==='left'?-1:1
     let out=0,n=0
     for(let d=.5;d<q.l;d+=1,n++){
       const X=q.x+dx*d+m*dz*(w/2+.45),Z=q.z+dz*d-m*dx*(w/2+.45)
       out+=!inside(X,Z,lot.p)
     }
     if(q.l<2||out<.55*n)continue
     for(const e of lot.edges){
       if(abs(e.dx*dz-e.dz*dx)>.25)continue
       const u0=(e.x-q.x)*dx+(e.z-q.z)*dz,u1=u0+e.l*(e.dx*dx+e.dz*dz),v=((e.x+e.dx*e.l/2-q.x)*dz-(e.z+e.dz*e.l/2-q.z)*dx)*m
       const lo=max(0,min(u0,u1)),hi=min(q.l,max(u0,u1))
       if(hi-lo<1.6||v<.2||v>w/2+.6)continue
       q[side]=max(v,.4)
       const s=e.dx*dx+e.dz*dz>0?1:-1,f=s>0?lo-u0:u0-hi,t=s>0?hi-u0:u0-lo
       q.arcade.push([e,max(.05,f),min(e.l-.05,t),m])
     }
   }
   ;(lot.ways??=[]).push(q)
 }
}
// Where a wall lies in the way of a passage.
function open(e,lot){
 if(e.gaps)return
 const gaps=[]
 for(const q of lot.ways){
   for(const [o,a,b] of q.arcade)if(o===e&&b-a>1)gaps.push([a,b,q.high,max(1,round((b-a)/BAY)),q.left+q.right])
   const D=e.dx*q.dz-e.dz*q.dx,v0=(e.x-q.x)*q.dz-(e.z-q.z)*q.dx
   let a,b
   if(abs(D)<.3){
     // It runs along the way: at its side it stays, in the middle of a street not.
     if(!q.road||abs(v0+D*e.l/2)>q.left-.6)continue
     a=0;b=e.l
   }else{
     // The part of the wall between the sides, not beyond the ends.
     a=(-q.left-v0)/D;b=(q.right-v0)/D
     if(a>b)[a,b]=[b,a]
   }
   const u0=(e.x-q.x)*q.dx+(e.z-q.z)*q.dz,c=e.dx*q.dx+e.dz*q.dz,A=q.first?-.9:-.1,B=q.l+(q.last?.9:.1)
   // The wall through which the way comes in or goes out, even askew.
   const m=-v0/D,at=u0+c*m,through=abs(D)>=.3&&m>-.05&&m<e.l+.05&&(q.first&&abs(at)<.9||q.last&&abs(at-q.l)<.9)
   if(through){
   }else if(abs(c)>.02){
     const s=(A-u0)/c,t=(B-u0)/c
     a=max(a,min(s,t));b=min(b,max(s,t))
   }else if(u0<A||u0>B)continue
   // Not even a corner post stands on a street.
   a=max(q.road&&a<=0?0:.1,a);b=min(e.l-(q.road&&b>=e.l?0:.1),b)
   if(b-a>.3)gaps.push([a,b,q.high,0])
 }
 if(!gaps.length)return
 gaps.sort((a,b)=>a[0]-b[0])
 const out=[]
 for(const q of gaps){
   const p=out.at(-1)
   if(p&&q[0]<p[1]+.3&&(!p[3]||!q[3])){p[1]=max(p[1],q[1]);p[2]=max(p[2],q[2]);p[3]=0}
   else if(!p||q[1]>p[1]+.6)out.push([max(q[0],p?p[1]+.3:0),q[1],q[2],q[3],q[4]])
 }
 e.gaps=out.filter(q=>q[1]-q[0]>.3)
 if(!e.gaps.length)e.gaps=null
}

// The pieces of a wall from `foot` to `top` around its gaps: [from, to, foot,
// top, pier]. A gap ends at a storey, so the windows above run on.
export function around([from,to,foot],gaps,top){
 const list=(gaps??[]).filter(q=>q[2]>foot+.4&&q[0]<to-.1&&q[1]>from+.1)
 if(!list.length)return [[from,to,foot,top,false]]
 const high=max(...list.map(q=>q[2])),out=high<top-.05?[[from,to,high,top,false]]:[]
 let at=from
 for(const [a,b,h,bays] of list){
   const u=max(from,a),v=min(to,b)
   if(u-at>.05)out.push([at,u,foot,min(high,top),false])
   if(h<high-.05)out.push([u,v,h,high,false])
   for(let k=0;k<=bays&&bays;k++){
     const m=min(v-PIER/2,max(u+PIER/2,u+(v-u)*k/bays))
     out.push([m-PIER/2,m+PIER/2,foot,h,true])
   }
   at=v
 }
 if(to-at>.05)out.push([at,to,foot,min(high,top),false])
 return out
}
// The walls beside a passage, without the parts where another one joins it.
export function sides(lot){
 if(lot.sides)return lot.sides
 const out=[]
 for(const q of lot.ways)for(const m of [-1,1]){
   const open=q.arcade.filter(a=>a[3]===m).length
   if(open)continue
   const off=m<0?-q.left:q.right,free=[]
   for(let d=.125;d<q.l;d+=.25){
     const X=q.x+q.dx*d+q.dz*off,Z=q.z+q.dz*d-q.dx*off
     free.push(inside(X,Z,lot.p)&&!lot.ways.some(o=>o!==q&&within(o,X,Z,-.06))&&!lot.deck?.stairs.some(o=>within(o,X,Z,.1)))
   }
   for(let i=0;i<free.length;){
     if(!free[i]){i++;continue}
     let j=i;while(j<free.length&&free[j])j++
     const a=i*.25,b=min(q.l,j*.25)
     if(b-a>.3)out.push([q.x+q.dx*(a+b)/2+q.dz*off,q.z+q.dz*(a+b)/2-q.dx*off,(b-a)/2,q.dx,q.dz,q.high])
     i=j
   }
 }
 return lot.sides=out
}
function within({x,z,dx,dz,l,left,right,road,first,last},X,Z,m=0,mouth=road){
 const u=(X-x)*dx+(Z-z)*dz,v=(X-x)*dz-(Z-z)*dx
 // What comes through a wall askew is open up to that wall.
 return u>-m-.02-(mouth&&first?left:0)&&u<l+m+.02+(mouth&&last?right:0)&&v>-left-m&&v<right+m
}
// Whether a point lies in a passage of a house, or in its mouth.
export const inPassage=(lot,x,z)=>!!lot.ways?.some(q=>within(q,x,z,.1,true))

function spot(p,sum,d){
 let i=1
 while(i<sum.length-1&&sum[i]<d)i++
 const l=sum[i]-sum[i-1]||1,k=(d-sum[i-1])/l
 return [p[2*i-2]+(p[2*i]-p[2*i-2])*k,p[2*i-1]+(p[2*i+1]-p[2*i-1])*k]
}
function depth(lot,x,z){
 let best=Infinity
 for(const e of lot.edges){
   const v=min(e.l,max(0,(x-e.x)*e.dx+(z-e.z)*e.dz))
   best=min(best,hypot(e.x+e.dx*v-x,e.z+e.dz*v-z))
 }
 return best
}
function near(p,x,z,r){
 for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz)||1,v=min(l,max(0,((x-p[i-2])*dx+(z-p[i-1])*dz)/l))
   if(hypot(p[i-2]+dx*v/l-x,p[i-1]+dz*v/l-z)<r)return true
 }
 return false
}
