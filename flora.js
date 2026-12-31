// The trees of a mapped city. The map says where they stand, often what they
// are and how tall. The canopy grows them. What a genus is like: dist/genus.js
import {treeIn} from './tree-years.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {loops,signed} from './facts.js?v=a24778a34563'
import {countryOf} from './things.js?v=a24778a34563'
import {onCarriageway} from './pavement.js?v=a24778a34563'
import {lotSeed,placeSeed,perWorld} from './architecture.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,put,around,away,boundsOf,covering} from './cells.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {genera,trunkOf,wideOf,wideFor} from './genus.js?v=a24778a34563'
export {genera}
const {abs,min,max,hypot,floor,ceil,round,exp,log,sin,cos,PI}=Math

// What stands in the streets of a country where nobody wrote it down.
const usual={uk:'platanus 5 tilia 3 acer 2 prunus 2 betula 1 fraxinus 1',us:'gleditsia 4 platanus 3 pyrus 2 quercus 3 acer 3 ginkgo 1 tilia 1',
 fr:'platanus 5 tilia 3 aesculus 2 styphnolobium 1 acer 1',jp:'zelkova 4 ginkgo 3 prunus 3 cinnamomum 2 platanus 1 acer 1',it:'celtis 3 tilia 3 platanus 2 pinus 2 quercus 1',
 '':'acer 3 tilia 3 platanus 2 quercus 2 betula 1 prunus 1 fraxinus 1'}
const genusOf=f=>genera.get((f?.species??'').split(' ')[0].toLowerCase())
const draw=(words,random)=>{
 const q=words.split(' ');let sum=0
 for(let i=1;i<q.length;i+=2)sum+=+q[i]
 sum*=random()
 for(let i=1;i<q.length;i+=2)if((sum-=+q[i])<0)return genera.get(q[i-1])
 return genera.get(q[0])
}
// Rows for the canopy: [x, z, height, seed 0..1, habit, crown, autumn, whence,
// measured crown, genus, half the thickness of the trunk]. What is not mapped comes from
// the nearest tree that is, else from the country. Where a laser went over the city, a
// tree has the crown that it saw: [radius, foot, metres east and north of the trunk].
// A relocated trunk also keeps the original survey point at index 11.
// What people walk around: every trunk. A bush gives way.
export function trunksOf(trees){
 const out=[]
 for(const [x,z,,,kind,,,,,,r] of trees)if(kind!==4)out.push(x,z,1.05*r,1.05*r,1,0)
 return out
}
export const treesOf=perWorld((g,world,map,ground)=>{
 const out=[],culture=cultureAt(g.lat,g.lon),town=culture.name,country=countryOf(culture),known=new Map(),size=60
 const said=(g.things?.tree??[]).filter(q=>q[2]?.why!=='gone').map(([x,z,f])=>({x,z,f:f??{},row:genusOf(f)}))
 for(const q of said)if(q.row||q.f.h)put(known,cellAt(q.x,q.z,size),q)
 // The nearest of up to nine cells that has what is asked for.
 const beside=(x,z,want)=>{
   let best=null,d=Infinity
   for(const q of around(known,x,z,size))if(want(q)){
     const r=hypot(q.x-x,q.z-z)
     if(r>.01&&r<d){d=r;best=q}
   }
   return best
 }
 // Houses by the cells that they reach. Thousands of trees ask for them.
 // One in steps is one outline, unless a part of it hangs or it has a yard.
 const houses=new Map(),parts=new Set(),plot=(p,X,Z,r)=>{for(const k of covering(X-r,Z-r,X+r,Z+r,24))put(houses,k,{p,X,Z,r})}
 for(const {X,Z,f:{block}} of map.lots)if(block?.full){
   const own=[map.lots[block.first].house,...map.lots.slice(block.first,block.first+block.many)]
   if(!own.every(o=>o.base<2.5))continue
   for(const o of own)parts.add(o)
   plot(block.p,X,Z,1.2+block.p.reduce((r,_,i,p)=>i%2?r:max(r,hypot(p[i]-X,p[i+1]-Z)),0))
 }
 for(const o of map.lots)if(o.base<2.5&&!parts.has(o))plot(o.p,o.X,o.Z,o.reach+1.2)
 const walled=(x,z,space=1.2)=>(houses.get(cellAt(x,z,24))??[]).some(({p,X,Z,r})=>hypot(X-x,Z-z)<=r&&(inside(x,z,p)||inside(x+space,z,p)||inside(x-space,z,p)||inside(x,z+space,p)||inside(x,z-space,p)))
 function plant(x,z,f,row,from){
   const random=rng(placeSeed(world,g,x,z,611)),v=random()
   const near=row?null:beside(x,z,q=>q.row)
   row??=f.leaf==='n'?genera.get('pinus'):near&&random()<.75?near.row:draw(usual[country],random)
   // A trunk of a metre around belongs to a tree of about twelve metres.
   let h=f.air?.[0]||f.h||f.girth&&26*(1-exp(-.62*f.girth))
   if(!h){
     const peer=beside(x,z,q=>q.f.h&&q.row===row)
     h=(peer?peer.f.h*(.86+.28*random()):row.high*(.62+.5*random()))
   }
   if(f.why&&!f.h)h=min(h,4.5)
   // The girth that the map has, unless somebody wrote a centimetre for a metre.
   const like=trunkOf(h,row.kind,row.name),said=f.girth/(2*PI),trunk=said>.25*like&&said<4*like?said:like*(.88+.24*random())
   const own=wideOf(row.name,row.kind),wide=f.crown?max(.5*own,min(1.8*own,wideFor(f.crown,h,row.kind))):own
   // Younger in an earlier year, older in a later one, and not there before it was planted.
   const share=f.why==='planted'?1:treeIn(g.year,town,v)
   if(!share)return
   h=min(h*share,1.15*max(h,row.high))
   out.push([x,z,min(f.air?70:45,max(1.6,h)),v,row.kind,wide,f.green?0:row.turn,from,f.air&&(share===1?f.air.slice(1):[f.air[1]*share,f.air[2]*share,...f.air.slice(3)]),row.name,trunk*share])
 }
 // A crown has its trunk below it, or where there is ground next to that: beside
 // the wall, the kerb or the water that it hangs over. On a bridge there is no
 // ground: what stands there by itself is a lamp. Its piers are dry land on the
 // map, small islands with their middle below the deck.
 const spans=[...g.roads.filter(q=>q[3]).map(([w,p])=>[p,w/2+1]),...g.paths.filter(q=>q[3]?.bridge).map(([,w,p])=>[p,(w||3)/2+1])].map(([p,w])=>({p,w,b:boundsOf(p)})),wet=polyBounds(g.water)
 const over=(x,z)=>spans.some(({p,w,b})=>x>b[0]-w&&x<b[2]+w&&z>b[1]-w&&z<b[3]+w&&away(p,x,z)<w)
 const heart=q=>[0,1].map(k=>q.reduce((a,v,i)=>i%2===k?a+v:a,0)/q.length*2),piers=spans.length?g.water.flatMap(([,p])=>loops(p).slice(1)).filter(q=>abs(signed(q))<300&&over(...heart(q))):[]
 const free=(x,z,space)=>!onCarriageway(ground.roads,x,z,space??.8)&&!over(x,z)&&!piers.some(p=>inside(x,z,p))&&!covered(wet,x,z,0)&&!walled(x,z,space)
 // Search outwards from a survey point, at the map's decimetre precision.
 const nearby=(x,z,r,from=0,space)=>{
   for(let d=from;d<=r;d+=.5)for(let i=0,n=space?ceil(24*d)+8:d?ceil(5*d)+3:1;i<n;i++){
     const u=round(10*(x+d*sin(2*PI*i/n)))/10,v=round(10*(z+d*cos(2*PI*i/n)))/10
     if(free(u,v,space))return [u,v]
   }
   return null
 }
 // A few trees of the map stand in a house, a river or a street of the same map: one of the
 // two was drawn a little aside. They get the nearest place that is free, or none.
 for(const q of said){
   const amiss=covered(wet,q.x,q.z,0)||onCarriageway(ground.roads,q.x,q.z,-.2)||(houses.get(cellAt(q.x,q.z,24))??[]).some(o=>inside(q.x,q.z,o.p))
   let at=amiss?nearby(q.x,q.z,4,.5):[q.x,q.z]
   // A narrow planted strip can hold a trunk even when there is no
   // pavement around it. Sample this last gap every 25 cm or less,
   // allowing for basal flare and a further 15 cm of clearance.
   if(!at&&q.f.air){
     const radius=q.f.girth?q.f.girth/(2*PI):trunkOf(q.f.air[0],q.row?.kind,q.row?.name)
     at=nearby(q.x,q.z,4,.5,.15+1.25*radius)
   }
   // A crown over a wide road may be all we can reliably place. Give
   // it the same search as a measured tree missing from the map.
   if(!at&&q.f.air){
     const [,r,,dx=0,dz=0]=q.f.air
     at=nearby(q.x+dx,q.z+dz,r+2)
   }
   if(!at)continue
   // In another year it may not have been planted yet.
   const before=out.length
   plant(...at,q.f,q.row,'mapped')
   if(amiss&&out.length>before){
     const tree=out.at(-1),crown=tree[8]
     tree.push([q.x,q.z])
     // Only the trunk had to move. The survey expresses the centre
     // of the crown as an offset from the original mapped position.
     if(crown){
       crown[2]=(crown[2]??0)+q.x-at[0]
       crown[3]=(crown[3]??0)+q.z-at[1]
     }
   }
 }
 const rows=(g.edges??[]).filter(([kind,,,f])=>kind==='tree_row'&&f?.species)
 // In a lane without a pavement no tree has room. What is slim there is a pole
 // with its wires or a lamp: 300 of them in Tokyo, a dozen in each other city.
 const about=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[.7,-.7],[-.7,.7],[-.7,-.7]],pole=(x,z,r)=>{
   const near=r<1.9?about.map(([u,v])=>onCarriageway(ground.roads,x+u,z+v)).filter(Boolean):[]
   return near.length>0&&near.every(q=>q.h<3.4)
 }
 for(const [x,z,h,r,foot,told] of g.found??[]){
   if(pole(x,z,r))continue
   const at=nearby(x,z,r+2)
   if(!at)continue
   const row=rows.find(([,,p])=>away(p,...at)<4)
   plant(...at,{...told,air:[h,r,foot,x-at[0],z-at[1]]},genusOf(told)??genusOf(row?.[3]),'air')
 }
 if(!g.laser?.trees)for(const [kind,h,p,f] of g.edges??[])if(kind==='tree_row')for(let i=2,left=4;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz)
   for(;left<l;left+=8){
     const x=round(10*(p[i-2]+dx*left/l))/10,z=round(10*(p[i-1]+dz*left/l))/10
     if(!said.some(q=>hypot(q.x-x,q.z-z)<4))plant(x,z,h?{h}:{},genusOf(f),'row')
   }
   left-=l
 }
 // A wood is full of trees, and so is a park unless its trees are mapped.
 for(const [kind,p,word] of g.green)if(word!=='far'&&(kind==='wood'||['park','garden','scrub','shrubbery'].includes(word))){
   const b=[Infinity,Infinity,-Infinity,-Infinity]
   for(let i=0;i<p.length;i+=2){b[0]=min(b[0],p[i]);b[1]=min(b[1],p[i+1]);b[2]=max(b[2],p[i]);b[3]=max(b[3],p[i+1])}
   if(b[0]>420||b[1]>420||b[2]<-420||b[3]<-420)continue
   if(kind!=='wood'&&word!=='scrub'&&word!=='shrubbery'&&said.some(q=>q.x>b[0]&&q.x<b[2]&&q.z>b[1]&&q.z<b[3]&&inside(q.x,q.z,p)))continue
   const low=word==='scrub'||word==='shrubbery'
   if(g.laser?.trees&&!low)continue
   const step=low?4:kind==='wood'?7:11
   // The outline of a park takes in its ponds.
   const pools=g.water.filter(([,q])=>q.some((x,i)=>!(i%2)&&x>b[0]&&x<b[2]&&q[i+1]>b[1]&&q[i+1]<b[3])||inside((b[0]+b[2])/2,(b[1]+b[3])/2,q))
   for(let i=floor(max(-420,b[0])/step);i<=min(420,b[2])/step;i++)for(let j=floor(max(-420,b[1])/step);j<=min(420,b[3])/step;j++){
     const random=rng(lotSeed(world,i,j,613)),x=round(10*step*(i+random()))/10,z=round(10*step*(j+random()))/10
     if(random()<(low?.45:.25)||!inside(x,z,p)||onCarriageway(ground.roads,x,z,.8)||pools.some(([,q])=>inside(x,z,q)))continue
     if(walled(x,z))continue
     if(low)out.push([x,z,.7+1.5*random(),random(),4,1,.3,'park',undefined,'',.02]);else plant(x,z,{},null,'park')
   }
 }
 return out
})
