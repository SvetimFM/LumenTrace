// Markets: the stalls under a market roof and on a market square, the stand of a
// shop that the map shows without a house, carts at the kerb. The map has the
// market, its roof or the shop. What stands there, and where, is assumed.
// Data first: which stand a trade has and who sells at the kerb in which
// country. One program sets all of them out, in rows with aisles between them,
// clear of walls, doors, streets, water, trees and whatever else stands there.
import {filled} from './years.js?v=0e2865b371bb'
import {canopyPosts,indoorsAt,wallAhead} from './fabric.js?v=0e2865b371bb'
import {onCarriageway,raisedWays,pierPlaces} from './pavement.js?v=0e2865b371bb'
import {kinds,parse,footprints} from './things.js?v=0e2865b371bb'
import {lotSeed,placeSeed} from './architecture.js?v=0e2865b371bb'
import {inside} from './mapdata.js?v=0e2865b371bb'
import {polyBounds,covered} from './habitat.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
import {around,boundsOf,spread} from './cells.js?v=0e2865b371bb'
const {abs,min,max,sin,cos,hypot,atan2,floor,round,ceil,PI}=Math

// Which stand a trade has in the open or under a roof: a row of `kinds` and the
// words of the map. Several of one kind stand together where the map has a hall
// full of them.
export const stands={
 'stall.fish':'seafood fishmonger',
 'stall.fruit':'greengrocer farm',
 'stall.flowers':'florist garden_centre',
 'stall.food':'restaurant fast_food cafe bar pub ice_cream bakery confectionery coffee tea deli',
 'booth.tickets':'ticket',
 'booth.shop':'jewelry watches clothes shoes bag gift cosmetics perfumery sports shop houseware fashion_accessories toys variety_store art antiques books stationery',
}
const halls={food_court:'stall.food'}
// One colour for the cloth and the paint of each.
const colours={
 'stall.fruit':[0x2f6b3a,0xa8342a,0xc87a2a,0x3a6a5a],'stall.fish':[0x2a5a8a,0x3a7a8a,0x9a3430],'stall.flowers':[0x2f5f45,0x3a4a44,0x7a2f3a],
 'stall.goods':[0x8a2f2a,0x2a3f5a,0xb87a2a,0x4a5a3a],'stall.food':[0xb8322a,0x2f5a4a,0xe0a030,0x2a3f5a],'cart.food':[0xc8281e,0x1c4f9a,0xe8b820,0x3a7a4a],
 'cart.nuts':[0x8a2f2a,0x2f4f3a,0xb87a2a],'cart.crepes':[0x2f4a6a,0x8a2f2a,0x2f5a45],'booth.tickets':[0x2f4a6a,0x2f5a45,0x7a2f2a],'booth.shop':[0x3a2a20,0x24382c,0x5a2a24,0x2a2c30],
}
// What is sold on a market with such a name. The first line that fits.
export const markets=[
 [/pesc|fish|魚/i,'stall.fish stall.fish stall.fish stall.fruit'],
 [/fiori|flower|花/i,'stall.flowers stall.flowers stall.fruit'],
 [/winter|noël|christmas|craft/i,'stall.goods stall.food stall.goods'],
 [/./,'stall.fruit stall.fruit stall.flowers stall.goods stall.fish stall.goods'],
]
const MARKET=/mercato|market|marché|mercado|markt|市場/i,FOOD=/^(?:seafood|greengrocer|farm|marketplace)$/
// Who sells at the kerb: a stand, how far from one to the next, the share of
// those places where one stands and the least width of the sidewalk. New York
// wants 12 feet, and more has to be left beside the cart than one person needs.
export const vendors={
 us:[['cart.food',72,.3,4.6]],
 uk:[['cart.nuts',85,.4,4]],
 fr:[['cart.crepes',120,.22,6]],
}
// What stands on a square, and on how many of them.
export const squares={
 it:['stall.goods stall.goods stall.flowers stall.fruit',.75],
 uk:['stall.food stall.flowers',.6],
 fr:['stall.flowers',.4],
 us:['stall.flowers booth.tickets',.35],
}
// Room before a stall for those who buy, behind it for those who sell, beside
// it, and between two rows that look at each other.
const FRONT=1.7,BACK=.7,SIDE=.4,AISLE=2.4,REACH=330

// A large roof rests on a post every few metres along its sides, where no
// street runs below it and no house stands. The corners have theirs anyway.
export function setPosts(g,map,roads){
 const water=polyBounds(g.water)
 for(const lot of map.lots){
   const {plan,p,f}=lot,own=f.open&&!lot.posts?canopyPosts(lot):[]
   if(!own.length||max(plan.w,plan.l)<4.5)continue
   const c=cos(plan.a),s=sin(plan.a),w=plan.w-.35,l=plan.l-.35,nw=ceil(2*w/6.5),nl=ceil(2*l/6.5),out=[...own]
   for(let i=0;i<=nw;i++)for(let j=0;j<=nl;j++){
     if((i===0||i===nw)&&(j===0||j===nl))continue
     // Inside there are some only below a wide roof.
     if(i>0&&i<nw&&j>0&&j<nl&&(i+j)%2)continue
     const u=w*(2*i/nw-1),v=l*(2*j/nl-1),x=plan.x+u*c+v*s,z=plan.z+v*c-u*s
     if(!inside(x,z,p)||onCarriageway(roads,x,z,.6)||indoorsAt(map,x,z)||covered(water,x,z,0))continue
     if(around(map.cells,x,z,map.cell,1).some(e=>e.low<2.6&&!e.lot.f.open&&cuts([x,z,.1,.1,1,0],e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l,1.1)))continue
     out.push([x,z])
   }
   lot.posts=out
 }
}

// Do two boxes on the ground, [x,z,half,half,cos,sin], come closer than gap?
export function meet([x,z,w,l,c,s],[X,Z,W,L,C,S],gap=0){
 const dx=X-x,dz=Z-z,p=abs(c*C+s*S),q=abs(c*S-s*C)
 return abs(dx*c-dz*s)<w+W*p+L*q+gap&&abs(dx*s+dz*c)<l+W*q+L*p+gap&&abs(dx*C-dz*S)<W+w*p+l*q+gap&&abs(dx*S+dz*C)<L+w*q+l*p+gap
}
// Does a line run through such a box, or closer to it than gap?
export function cuts([x,z,w,l,c,s],X,Z,U,V,gap=0){
 const u0=(X-x)*c-(Z-z)*s,v0=(X-x)*s+(Z-z)*c,du=(U-X)*c-(V-Z)*s,dv=(U-X)*s+(V-Z)*c
 // Between which shares of the line it is within the width, and within the length.
 let a=0,b=1
 for(let i=0;i<2;i++){
   const p=i?v0:u0,d=i?dv:du,h=(i?l:w)+gap
   if(abs(d)<1e-9){if(abs(p)>=h)return false;continue}
   const s=(-h-p)/d,t=(h-p)/d
   a=max(a,min(s,t));b=min(b,max(s,t))
 }
 return a<b
}
// A box moved along its own sides and with other half sizes.
const part=([x,z,,,c,s],u,v,w,l)=>[x+c*u+s*v,z-s*u+c*v,w,l,c,s]
const corners=([x,z,w,l,c,s])=>[[0,0],[-w,-l],[w,-l],[w,l],[-w,l],[0,-l],[0,l],[-w,0],[w,0]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])

// Everything that is in the way of a stall, in cells.
const CELL=8
function yard(g,map,roads,shops,list){
 const boxes=new Map(),lines=new Map(),water=polyBounds(g.water)
 const box=(q,own)=>{const r=hypot(q[2],q[3]);spread(boxes,q[0]-r,q[1]-r,q[0]+r,q[1]+r,CELL,{q,own})}
 const line=(p,gap)=>{for(let i=2;i<p.length;i+=2)spread(lines,min(p[i-2],p[i])-1,min(p[i-1],p[i+1])-1,max(p[i-2],p[i])+1,max(p[i-1],p[i+1])+1,CELL,[p[i-2],p[i-1],p[i],p[i+1],gap])}
 const flat=footprints(list)
 for(let i=0;i<flat.length;i+=6)box(flat.slice(i,i+6))
 for(const [x,z] of g.things?.tree??[])box([x,z,.25,.25,1,0])
 for(const lot of map.lots)if(lot.f.open)for(const [x,z] of canopyPosts(lot))box([x,z,.12,.12,1,0])
 for(const [x,z,w,c,s] of pierPlaces(g,map))box([x,z,w,w,c,s])
 for(const p of raisedWays(g,map).spans)box([p.x+p.dx*p.l/2,p.z+p.dz*p.l/2,p.half+.4,p.l/2+.4,p.dz,p.dx])
 // Nobody sells before the front of somebody else.
 for(const q of shops?.every??[])if(q.wall&&!q.level)box([q.X+q.nx*1.3,q.Z+q.nz*1.3,q.w,1.3,q.nz,q.nx])
 for(const [kind,,p] of g.edges??[])if(!/^(?:kerb|tree_row|platform|pier)$/.test(kind))line(p,.3)
 for(const [,,p] of g.paths??[])line(p,.55)
 const crossings=g.things?.crossing??[]
 // The body of a stall and the room before it. wall: how far from the houses.
 const free=(q,wall=.3)=>{
   const [x,z,w,l]=q,front=part(q,0,l+FRONT/2,w,FRONT/2),reach=ceil((hypot(w,l+FRONT)+wall+1)/CELL)
   const at=corners(q)
   if(at.some(([X,Z])=>onCarriageway(roads,X,Z,.25)||indoorsAt(map,X,Z)||covered(water,X,Z,0)))return false
   for(const e of around(map.cells,x,z,map.cell,ceil(6/map.cell)))if(e.low<2.6&&!e.lot.f.open){
     const X=e.x+e.dx*e.l,Z=e.z+e.dz*e.l
     if(cuts(q,e.x,e.z,X,Z,wall)||cuts(front,e.x,e.z,X,Z))return false
   }
   for(const [X,Z,U,V,gap] of around(lines,x,z,CELL,reach))if(cuts(q,X,Z,U,V,gap)||gap<.5&&cuts(front,X,Z,U,V))return false
   return !around(boxes,x,z,CELL,reach).some(({q:o,own})=>meet(q,o,.25)||meet(front,o)||own&&meet(q,own))
 }
 return {free,crossings,
   // One more stands there now.
   take(q){box(q,part(q,0,q[3]+FRONT/2,q[2],FRONT/2))}}
}

// The stalls of a map: [{kind,x,z,yaw,colour,name}], with the name of the shop
// whose stand it is. The same map and world always get the
// same ones, wherever the camera is.
export function stalls(g,world,{map,shops,roads,country,list}){
 const out=[],{free,take,crossings}=yard(g,map,roads,shops,list),bodies=new Map()
 const near=(x,z)=>max(abs(x),abs(z))<REACH,random=(x,z,n)=>rng(lotSeed(placeSeed(world,g,x,z,981),0,0,n))
 const bodyOf=kind=>{if(!bodies.has(kind))bodies.set(kind,parse(kinds[kind]).foot);return bodies.get(kind)}
 const stand=(kind,x,z,yaw,wall,name)=>{
   const [w,l]=bodyOf(kind),q=[x,z,w,l,cos(yaw),sin(yaw)]
   if(!free(q,wall))return false
   const all=colours[kind]
   take(q);out.push({kind,x,z,yaw,colour:all[floor(random(x,z,5)()*all.length)],name})
   return true
 }
 // Rows in a box {x,z,a,w,l}, as many as it takes, every second one looking the
 // other way, with a way through after every fourth stall.
 const rows=({x,z,a,w,l},names,share,seen=()=>true)=>{
   if(w<l){a+=PI/2;[w,l]=[l,w]}
   const r=random(x,z,1),W=max(...names.map(k=>bodyOf(k)[0])),L=max(...names.map(k=>bodyOf(k)[1])),deep=2*L+BACK,c=cos(a),s=sin(a)
   let n=0
   while((n+1)*deep+ceil((n+1)/2)*AISLE<=2*l-.2)n++
   const single=!n&&2*l>2*L+.1
   if(single)n=1
   if(!n)return 0
   const total=n*deep+ceil(n/2)*AISLE,pitch=2*W+SIDE,places=[]
   for(let u=-w+W+.4,i=0;u<=w-W-.4;u+=pitch+(++i%4?0:1.6))places.push(u)
   const spare=places.length?(w-W-.4-places.at(-1))/2:0,before=out.length
   for(const [i,u] of places.entries())for(let k=0;k<n;k++){
     const down=k%2,v=single?0:-total/2+k*deep+ceil(k/2)*AISLE+(down?L:BACK+L),kind=names[(floor(i/2)+2*k+floor(r()*1.2))%names.length],there=r()<share
     const U=u+spare+.15*(r()-.5),V=v+.12*(r()-.5),X=x+U*c+V*s,Z=z+V*c-U*s,turn=.05*(r()-.5)
     if(!there||!seen(X,Z))continue
     if(!stand(kind,X,Z,a+(down?PI:0)+turn)&&single)stand(kind,X,Z,a+PI+turn)
   }
   return out.length-before
 }
 const wallAt=(x,z)=>{
   let best=null
   for(const e of around(map.cells,x,z,map.cell,ceil(24/map.cell)))if(e.low<2.2&&!e.lot.f.open){
     const v=min(e.l,max(0,(x-e.x)*e.dx+(z-e.z)*e.dz)),d=hypot(e.x+e.dx*v-x,e.z+e.dz*v-z)
     if(!best||d<best.d)best={d,a:atan2(-e.dz,e.dx)}
   }
   return best?.a??0
 }
 const every=shops?.every??[],sellers=every.filter(q=>FOOD.test(q.kind)||MARKET.test(q.name??'')),loose=every.filter(q=>!q.wall&&!q.level&&near(q.x,q.z)&&!indoorsAt(map,q.x,q.z)),done=new Set()
 // Roofs that belong to a market, by their own name or by what is sold there.
 for(const lot of map.lots){
   const {f,plan,p,base,h}=lot
   if(!f.open||base>.5||h<2.7||h>12||plan.area<55||!near(plan.x,plan.z))continue
   const own=loose.filter(q=>inside(q.x,q.z,p)),far=hypot(plan.w,plan.l)+24
   const said=MARKET.test(f.name??'')?f.name:sellers.some(q=>hypot(q.x-plan.x,q.z-plan.z)<far)?'market':''
   if(!said||own.length>4||plan.area>2500)continue
   const names=markets.find(([word])=>word.test(said))[1].split(' ')
   rows(plan,names,.86,(x,z)=>inside(x,z,p))
   for(const q of own)done.add(q)
 }
 // A market square, a hall full of cooks, and the stand of a single shop.
 for(const q of loose){
   if(done.has(q))continue
   const a=wallAt(q.x,q.z),names=q.kind==='marketplace'?markets.find(([word])=>word.test(q.name||'x'))[1]:halls[q.kind]
   if(names){rows({x:q.x,z:q.z,a,w:13,l:9.5},names.split(' '),.85);continue}
   const kind=Object.keys(stands).find(k=>stands[k].split(' ').includes(q.kind))
   if(!kind)continue
   const r=random(q.x,q.z,2)
   search:for(let d=0;d<=6;d+=.75)for(let i=0;i<(d?8:1);i++){
     const t=i*PI/4+r(),x=q.x+d*sin(t),z=q.z+d*cos(t)
     for(let k=0;k<4;k++)if(stand(kind,x,z,a+k*PI/2,1.2,q.name))break search
   }
 }
 // Squares. Not in the middle of the way, and not close to a house.
 const [sold,often]=squares[country]??[]
 if(sold)for(const [kind,p] of g.areas??[]){
   if(kind!=='pedestrian'&&kind!=='square')continue
   const b=boundsOf(p),x=(b[0]+b[2])/2,z=(b[1]+b[3])/2
   let area=0
   for(let i=0,n=p.length;i<n;i+=2)area+=p[i]*p[(i+3)%n]-p[(i+2)%n]*p[i+1]
   if(abs(area)/2<320||!near(x,z))continue
   const r=random(x,z,3),names=sold.split(' '),name=names[floor(r()*names.length)]
   if(r()>often)continue
   for(let n=0,left=abs(area)/2>1500?3:1;n<40&&left>0;n++){
     const X=b[0]+(b[2]-b[0])*r(),Z=b[1]+(b[3]-b[1])*r()
     if(inside(X,Z,p)&&stand(name,X,Z,wallAt(X,Z)+(r()<.5?0:PI),2.3))left--
   }
 }
 // Carts at the kerb, with their long side to it and their front to those who walk.
 for(const [kind,step,share,wide] of vendors[country]??[])for(const q of roads.list){
   const f=q.path.facts??{}
   if(q.t.bridge||q.l<9||q.h<2.4||f.walk==='n'||q.t.near>REACH)continue
   const [,l]=bodyOf(kind)
   for(let at=(step-q.t.d%step)%step;at<q.l-3;at+=step)for(const side of [-1,1]){
     const nx=side*q.dz,nz=-side*q.dx,r=random(q.x+q.dx*at+nx,q.z+q.dz*at+nz,4)
     if(r()>share)continue
     // Along the kerb to the next place that is free.
     for(const more of [0,3,-3,6,-6]){
       const d=at+more+2*(r()-.5)
       if(d<2||d>q.l-2)continue
       const x=q.x+q.dx*d+nx*(q.h+.35+l),z=q.z+q.dz*d+nz*(q.h+.35+l)
       if(!near(x,z)||crossings.some(p=>hypot(p[0]-x,p[1]-z)<5)||out.some(o=>o.kind===kind&&hypot(o.x-x,o.z-z)<step*.45))continue
       if(wallAhead(map,q.x+q.dx*d+nx*q.h,q.z+q.dz*d+nz*q.h,nx,nz,wide+1)<wide)continue
       if(stand(kind,x,z,atan2(nx,nz)))break
     }
   }
 }
 // In a town that is only half built fewer come to sell. Which ones stays the same.
 const full=filled(g)
 return full<1?out.filter(q=>random(q.x,q.z,6)()<full):out
}
