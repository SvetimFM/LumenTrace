// The day of somebody who passes by: where they come from, where they go, and all
// the rest of it from midnight to midnight, whether anybody looks or not. Homes,
// shops, stations and parks are those of the map, the ways between them lie on its
// pavements and crossings, and nobody stands before a shut door. That this person
// lives here or works there is assumed, always.
import {lotSeed} from './architecture.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
import {survey,partsAt,openBefore,wallAhead} from './fabric.js?v=21db25e10399'
import {settleShops} from './shops.js?v=21db25e10399'
import {openFront,hasDoor,isOpen,outOf} from './premises.js?v=21db25e10399'
import {kindOf as roomOf} from './interiors.js?v=21db25e10399'
import {weekFrom,openAt} from './hours.js?v=21db25e10399'
import {kindOf as useOf,known} from './facts.js?v=21db25e10399'
import {carriageways} from './pavement.js?v=21db25e10399'
import {mapped} from './things.js?v=21db25e10399'
import {inside} from './mapdata.js?v=21db25e10399'
import {put,cellAt,around,spread,away} from './cells.js?v=21db25e10399'
const {abs,atan2,cos,floor,hypot,max,min,round,sin,sqrt,exp,PI}=Math
// Corners of the ways lie so far apart, two ways side by side join within LINK, and
// a door is no further than REACH from the pavement before it.
const STEP=6,LINK=6.5,GRID=7,REACH=15,ROAD=12

// ---- The pavements as a net

// Whether two lines cross.
function crossing(ax,az,bx,bz,[[cx,cz,dx,dz]]){
 const side=(px,pz,qx,qz,x,z)=>(qx-px)*(z-pz)-(qz-pz)*(x-px)
 return side(ax,az,bx,bz,cx,cz)*side(ax,az,bx,bz,dx,dz)<0&&side(cx,cz,dx,dz,ax,az)*side(cx,cz,dx,dz,bx,bz)<0
}
// Under a part of a house that begins above one's head one is out of doors.
const indoors=(map,x,z)=>partsAt(map,x,z).some(q=>!q.f.open&&q.base<2.2)
function groundOf(g,map){
 const roads=new Map()
 for(const [w,p,,bridge] of g.roads??[])if(!bridge)for(let i=2;i<p.length;i+=2){
   const h=w*.56,m=h+1,q=p.slice(i-2,i+2)
   spread(roads,min(q[0],q[2])-m,min(q[1],q[3])-m,max(q[0],q[2])+m,max(q[1],q[3])+m,ROAD,[q,h])
 }
 const line=(ax,az,bx,bz)=>{const l=hypot(bx-ax,bz-az);return [ax,az,(bx-ax)/l,(bz-az)/l,l]}
 return {
   inRoad:(x,z,m=0)=>(roads.get(cellAt(x,z,ROAD))??[]).some(([q,h])=>away(q,x,z)<h+m),
   overRoad:(ax,az,bx,bz)=>around(roads,(ax+bx)/2,(az+bz)/2,ROAD).some(q=>crossing(ax,az,bx,bz,q)),
   clear:(ax,az,bx,bz)=>{const [x,z,dx,dz,l]=line(ax,az,bx,bz);return !(l>.05)||wallAhead(map,x,z,dx,dz,l)>=l},
   // A mapped way through an arch meets walls and is outdoors all the same.
   outdoors:(ax,az,bx,bz)=>{
     const [x,z,dx,dz,l]=line(ax,az,bx,bz)
     if(!(l>.05))return true
     if(wallAhead(map,x,z,dx,dz,l)>=l)return !indoors(map,(ax+bx)/2,(az+bz)/2)
     for(let v=.4;v<l;v+=.8)if(indoors(map,x+dx*v,z+dz*v))return false
     return true
   }}
}
const onFoot=/^(?:footway|sidewalk|path|pedestrian|steps|crossing|island)$/
function netOf(g,city,map){
 const ground=groundOf(g,map),X=[],Z=[],up=[],line=[],cells=new Map(),ends=[],root=[]
 const top=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
 const add=(x,z,l,high)=>{const i=X.push(x)-1;Z.push(z);up.push(high?1:0);line.push(l);root.push(i);if(!high)put(cells,cellAt(x,z,GRID),i);return i}
 // From a to b along the corners of p between the i-th and the j-th.
 const join=(a,b,there,back=there,p=null,i=0,j=0)=>{if(a!==b){ends.push([a,b,there,back,p,i,j]);root[top(a)]=top(b)}}
 let lines=0
 // The rounds on which the crowd walks. Somebody may well go against the stream.
 for(const {xz,along,length,decks,high} of city.plan?.laps??[]){
   const n=along.length,l=++lines
   let first=-1,last=-1,from=0
   for(let i=0;i<n;i++)if(first<0||along[i]-along[from]>=STEP&&length-along[i]>STEP/2){
     const k=add(xz[2*i],xz[2*i+1],l,decks?.[i]||high?.[i]>.4)
     if(last<0)first=k;else join(last,k,along[i]-along[from],1.25*(along[i]-along[from]),xz,from,i)
     last=k;from=i
   }
   if(last>=0)join(last,first,length-along[from],1.25*(length-along[from]),xz,from,n)
 }
 // The ways of the map. Two of them meet where they share a corner.
 const corners=new Map()
 for(const [kind,,p,f] of g.paths??[])if(onFoot.test(kind)){
   const l=++lines,n=p.length/2
   let last=-1
   for(let i=0;i<n;i++){
     const x=p[2*i],z=p[2*i+1],key=(round(10*x)+32768)*65536+round(10*z)+32768
     let k=corners.get(key)
     if(k===undefined)corners.set(key,k=add(x,z,l,f?.bridge&&i&&i<n-1))
     if(last>=0){
       const ax=X[last],az=Z[last],d=hypot(x-ax,z-az)
       if(ground.outdoors(ax,az,x,z)){
         const many=max(1,round(d/STEP)),wait=(kind==='crossing'||ground.overRoad(ax,az,x,z)?6:0)/many
         let a=last
         for(let m=1;m<=many;m++){
           const b=m<many?add(ax+(x-ax)*m/many,az+(z-az)*m/many,l,f?.bridge||kind==='crossing'):k
           join(a,b,1.05*d/many+wait);a=b
         }
       }
     }
     last=k
   }
 }
 const across=(x,z,w,a)=>{
   const r=.56*w+.9,c=cos(a)*r,s=sin(a)*r
   join(add(x+c,z-s,++lines),add(x-c,z+s,++lines),2*r+6)
 }
 for(const {x,z,a,w} of city.crosses??[])across(x,z,w,a)
 for(const {w,tx} of city.routes??[])for(const q of tx)for(const m of q.marks??[])across(q.x+sin(q.a)*m.at,q.z+cos(q.a)*m.at,w,q.a)
 // A street without any of these has a strip beside its kerbs, and one crosses the
 // mouth of a side street at the corner.
 const taken=(x,z,r)=>around(cells,x,z,GRID).some(i=>hypot(X[i]-x,Z[i]-z)<r)
 const strips=[]
 for(const [w,p,,bridge,f] of g.roads??[])if(!bridge&&!/^(?:motorway|trunk_link|motorway_link)$/.test(f?.kind))for(const side of [1,-1]){
   const row=[],o=(.56*w+.9)*side
   for(let i=2;i<p.length;i+=2){
     const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],d=hypot(dx,dz),many=max(1,round(d/STEP))
     if(d>.1)for(let m=0;m<many;m++){
       const v=(m+.5)/many,x=p[i-2]+dx*v,z=p[i-1]+dz*v,a=x+dz/d*o,b=z-dx/d*o
       row.push([a,b,!ground.inRoad(a,b,.4)&&!indoors(map,a,b)&&!taken(a,b,4.5),x+dz/d*-o,z+dx/d*o])
     }
   }
   strips.push(row)
 }
 for(const row of strips){
   const l=++lines
   let last=-1,at=0
   for(const [i,[x,z,free,ox,oz]] of row.entries()){
     if(!free)continue
     const k=add(x,z,l),d=last<0?0:hypot(x-X[last],z-Z[last]),next=i-at===1
     if(last>=0&&(next?d<3*STEP:d<26&&row.slice(at+1,i).every(q=>ground.inRoad(q[0],q[1],.4)))&&ground.clear(X[last],Z[last],x,z))join(last,k,1.1*d+(next?0:6))
     if(!next||i===row.length-1)corner(k,ox,oz)
     last=k;at=i
   }
 }
 function corner(k,x,z){
   const other=around(cells,x,z,GRID).filter(i=>i!==k).map(i=>[hypot(X[i]-x,Z[i]-z),i]).sort((a,b)=>a[0]-b[0])[0]
   if(other?.[0]<5&&ground.clear(X[k],Z[k],X[other[1]],Z[other[1]]))join(k,other[1],hypot(X[k]-X[other[1]],Z[k]-Z[other[1]])+10)
 }
 // From one line over to the next beside it, but not over a road or through a wall.
 const n=X.length,done=new Set()
 for(let a=0;a<n;a++)if(!up[a]){
   const best=new Map()
   for(const b of around(cells,X[a],Z[a],GRID))if(line[b]!==line[a]){
     const d=hypot(X[b]-X[a],Z[b]-Z[a])
     if(d<LINK&&!(best.get(line[b])?.[0]<=d))best.set(line[b],[d,b])
   }
   for(const [d,b] of [...best.values()].sort((p,q)=>p[0]-q[0]).slice(0,4)){
     const key=min(a,b)*65536+max(a,b)
     if(done.has(key))continue
     done.add(key)
     if(ground.clear(X[a],Z[a],X[b],Z[b])&&!ground.overRoad(X[a],Z[a],X[b],Z[b]))join(a,b,1.3*d+1)
   }
 }
 // Only what hangs together counts: nobody sets out on a way that leads nowhere.
 const size=new Map()
 for(let i=0;i<n;i++)size.set(top(i),(size.get(top(i))??0)+1)
 const whole=[...size].sort((a,b)=>b[1]-a[1])[0]?.[0],main=Uint8Array.from({length:n},(_,i)=>+(top(i)===whole))
 const first=new Int32Array(n+1),to=new Int32Array(2*ends.length),cost=new Float32Array(2*ends.length),half=new Int32Array(2*ends.length)
 for(const [a,b] of ends){first[a+1]++;first[b+1]++}
 for(let i=0;i<n;i++)first[i+1]+=first[i]
 const at=first.slice()
 ends.forEach(([a,b,there,back],e)=>{
   let k=at[a]++;to[k]=b;cost[k]=there;half[k]=2*e
   k=at[b]++;to[k]=a;cost[k]=back;half[k]=2*e+1
 })
 return {...ground,n,runs:0,best:new Float64Array(n),by:new Int32Array(n),mark:new Int32Array(n),heap:new Int32Array(2*ends.length+1),rank:new Float64Array(2*ends.length+1),X:Float64Array.from(X),Z:Float64Array.from(Z),up,cells,ends,first,to,cost,half,main,parts:size}
}
// The shortest way from one corner of the net to another, as [x,z] places: none that
// costs more than `most`, and not over a corner that `barred` names.
function shortest(net,a,b,most=Infinity,barred){
 const {X,Z,ends,first,to,cost,half,best,by,mark,heap,rank}=net,run=++net.runs,tx=X[b],tz=Z[b]
 let many=0
 const push=(i,f)=>{
   let k=many++
   while(k){const p=(k-1)>>1;if(rank[p]<=f)break;heap[k]=heap[p];rank[k]=rank[p];k=p}
   heap[k]=i;rank[k]=f
 }
 const pop=()=>{
   const out=heap[0],i=heap[--many],f=rank[many]
   let k=0
   for(;;){let c=2*k+1;if(c>=many)break;if(c+1<many&&rank[c+1]<rank[c])c++;if(rank[c]>=f)break;heap[k]=heap[c];rank[k]=rank[c];k=c}
   heap[k]=i;rank[k]=f
   return out
 }
 best[a]=0;mark[a]=run;push(a,0)
 let found=a===b
 while(many&&!found){
   const f=rank[0],i=pop(),d=best[i],dx=X[i]-tx,dz=Z[i]-tz
   if(i===b){found=true;break}
   if(f>d+sqrt(dx*dx+dz*dz)+.001)continue
   for(let k=first[i];k<first[i+1];k++){
     const j=to[k],c=d+cost[k],x=X[j]-tx,z=Z[j]-tz,g=c+sqrt(x*x+z*z)
     if(g>most||mark[j]===run&&c>=best[j]||barred&&j!==b&&barred(X[j],Z[j]))continue
     mark[j]=run;best[j]=c;by[j]=half[k];push(j,g)
   }
 }
 if(!found)return null
 const out=[]
 for(let i=b;i!==a;){
   const h=by[i],[p,q,,,line,from,till]=ends[h>>1]
   out.push([X[i],Z[i]])
   if(line)for(let k=from+1;k<till;k++){const m=h&1?k:from+till-k;out.push([line[2*m],line[2*m+1]])}
   i=h&1?q:p
 }
 out.push([X[a],Z[a]])
 return out.reverse()
}

// ---- The places

// What each kind is good for. Lists of what is meant and not of what is not: whatever
// tells of somebody's faith, health, money or vote is in none of them, and a kind that
// a map brings along tomorrow is not either.
const words=text=>new Set(text.split(' '))
const eating=words('restaurant cafe fast_food food_court bakery pastry ice_cream deli coffee')
const drinking=words('bar pub nightclub biergarten music_venue')
const grown=words('bar pub nightclub biergarten music_venue wine alcohol beverages winery brewery karaoke_box')
const errands=words('supermarket convenience greengrocer bakery butcher deli books stationery clothes shoes florist hairdresser laundry dry_cleaning hardware doityourself department_store mall gift toys sports outdoor bicycle furniture marketplace variety_store cosmetics electronics seafood cheese pastry confectionery chocolate tea coffee wine music musical_instrument art antiques houseware household_linen kitchen kitchenware fabric sewing haberdashery newsagent post_office library copyshop photo pet spices second_hand candles bag leather perfumery watches hobby games video_games pasta farm pottery handicraft general kiosk')
const treats=words('bakery pastry ice_cream confectionery chocolate books stationery toys library convenience supermarket games hobby')
const sights=words('museum gallery cinema theatre arts_centre aquarium attraction library books marketplace department_store mall bowling_alley art')
const beds=words('hotel hostel guest_house')
const works={
 office:words('office coworking_space estate_agent travel_agency'),
 food:words('restaurant cafe fast_food food_court bakery pastry ice_cream deli caterer bar pub'),
 shop:errands,
 school:words('school college university'),study:words('university college library language_school music_school'),
 care:words('kindergarten childcare'),
 craft:words('tailor shoemaker joiner upholsterer bakery pastry locksmith key_cutter watchmaker sewing printing copyshop photographer electronics_repair car_repair bicycle brewery studio dry_cleaning laundry plumber interior_decoration'),
 transport:words('train_station'),public:words('library post_office museum townhall')}
// A name can say what the kind does not.
const quiet=/embass|ambassad|ambasciat|consul|\bvisas?\b|\bpart(?:y|i|ito|ei)\b|parliament|house of (?:commons|lords)|palace|minist|downing|cabinet office|secretary|\bfederal (?:bureau|reserve)|police|\bpolizia|def[ae]n[cs]e|\bbanks?\b|banque|banca|hsbc|credit|crédit|church|chapel|église|chiesa|cathedral|shrine|temple|mosque|synagogue|\bmission\b|catholi|christian|islam|jewish|theolog|seminar|medic|médic|clinic|clinique|hospital|hôpital|health|social serv|\brights\b|\bunion\b|syndicat|détective|神社|寺$|教会|党|銀行|病院|医院|クリニック|大使館|領事館|ライツ/i
// A pub may well be called The Church, but an attraction of that name is one.
const merry=new Set([...eating,...drinking,...beds])
const school=/^(?:school|college|university|kindergarten)$/
const useful=new Set([eating,drinking,errands,treats,sights,beds,...Object.values(works)].flatMap(kinds=>[...kinds]))

// How the map knows what a house is for. What only a book tells is not on the map.
const basis=f=>/^(?:mapped|from the map around it)$/.exec(known(f,'use'))?.[0]??'assumed'
// Everything that a day can lead to. A door is looked at when somebody wants to go
// there for the first time, and then it stays.
function placesOf(g,city,map,net){
 const seed=city.seed??+String(city.geometryID).split('|')[2],built=settleShops.kept(g,seed)&&mapped.kept(g,seed)
 // A thread that has not built the city settles the shops for itself, on a copy of the
 // map, so that nobody else gets what it guessed.
 const own=built?g:{...g},bands=()=>carriageways((g.roads??[]).map(([w,p])=>({w,tx:Array.from({length:p.length/2-1},(_,i)=>{
   const x=p[2*i],z=p[2*i+1],dx=p[2*i+2]-x,dz=p[2*i+3]-z;return {x,z,l:hypot(dx,dz),a:atan2(dx,dz)}})})))
 const shops=built?settleShops.kept(g,seed):settleShops(own,seed,map,bands()),spots=[],doors=new Map()
 for(const q of shops.doors)if(q.lot&&(!doors.has(q.lot)||q.main))doors.set(q.lot,q)
 const add=(kind,name,en,x,z,known,{place,...more})=>spots.push({place:{name:name??'',en,kind,x,z,known,door:null,far:undefined,hours:null,...place},said:[kind,name,en,more.q?.facts?.cuisine].join(' ').toLowerCase(),...more})
 for(const q of shops.every){
   const office=works.office.has(q.kind)
   if(!q.wall||!useful.has(q.kind)||!merry.has(q.kind)&&quiet.test(q.name+' '+(q.en??''))||q.level>0&&!office)continue
   add(q.kind,q.name,q.en,q.x,q.z,'mapped',{q,lot:q.lot,place:{i:q.i<(g.shops?.length??0)?q.i:undefined}})
 }
 for(const lot of map.lots)if(lot.base<1&&!lot.f.open&&lot.h>2.6){
   const use=useOf(lot.f)
   if(use==='flats'||use==='house')add('home','home',undefined,lot.X,lot.Z,basis(lot.f),{lot,home:true})
   else if(school.test(lot.f.use)&&!quiet.test(lot.f.name??''))add(lot.f.use,lot.f.name,lot.f.en,lot.X,lot.Z,basis(lot.f),{lot,school:true})
 }
 // Out of doors: benches, parks, and what stands on a square to be looked at.
 const outdoors=(kind,name,en,x,z,r)=>{
   const node=closest(net,x,z,r)
   if(node>=0)add(kind,name,en,x,z,'mapped',{node,open:true,tried:true})
 }
 const greens=(g.green??[]).filter(([kind])=>/park|garden/.test(kind)),squares=(g.areas??[]).filter(([kind,,f])=>/square|pedestrian|park|garden|playground/.test(kind)&&!quiet.test(f?.name??''))
 const over=(x,z)=>squares.find(([,p,f])=>f?.name&&inside(x,z,p))?.[2]
 for(const [x,z] of g.things?.bench??[]){const f=over(x,z);outdoors(greens.some(([,p])=>inside(x,z,p))?'park':'bench',f?.name,f?.en,x,z,8)}
 for(const [kind,p,f] of [...greens,...squares.filter(q=>q[2]?.name)]){
   // Where people walk in it, closest to its middle.
   let X=0,Z=0,best=null
   for(let i=0;i<p.length;i+=2){X+=2*p[i]/p.length;Z+=2*p[i+1]/p.length}
   for(let i=0;i<net.n;i++)if(net.main[i]&&!net.up[i]){const d=hypot(net.X[i]-X,net.Z[i]-Z);if((!best||d<best[0])&&inside(net.X[i],net.Z[i],p))best=[d,i]}
   if(best)outdoors(/square|pedestrian/.test(kind)?'square':'park',f?.name,f?.en,net.X[best[1]],net.Z[best[1]],1)
 }
 for(const kind of ['artwork','fountain'])for(const [x,z,f] of g.things?.[kind]??[])if(f?.name&&!quiet.test(f.name))outdoors(kind,f.name,f.en,x,z,9)
 // The ways out: down to the trains, onto a bus, or on along the street.
 const exits=[],leave=(by,stop,x,z,r)=>{const node=closest(net,x,z,r);if(node>=0)exits.push({by,stop:stop??'',node,x,z})}
 for(const [x,z,f] of g.things?.subway??[])leave('underground',f?.name,x,z,22)
 for(const q of shops.gates)if(q.kind==='train_station'&&q.X!==undefined)leave('train',q.name,q.X+q.nx*.6,q.Z+q.nz*.6,16)
 for(const [x,z,f] of g.things?.busstop??[])leave('bus',f?.name,x,z,12)
 const edge=[]
 for(let i=0;i<net.n;i++)if(net.main[i]&&!net.up[i]){const k=floor((atan2(net.X[i],net.Z[i])/PI+1)*7.999),d=hypot(net.X[i],net.Z[i]);if(!(edge[k]?.[0]>=d))edge[k]=[d,i]}
 for(const e of edge)if(e)exits.push({by:'foot',stop:'',node:e[1],x:net.X[e[1]],z:net.Z[e[1]]})
 return {spots,exits,doors,shops,own,seed,built}
}
// The corner of the net that somebody at this place steps onto, or -1.
function closest(net,x,z,r){
 const near=[]
 for(const i of around(net.cells,x,z,GRID,Math.ceil(r/GRID)))if(net.main[i]){const d=hypot(net.X[i]-x,net.Z[i]-z);if(d<=r)near.push([d,i])}
 near.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 for(const [d,i] of near.slice(0,8))if(d<.3||net.clear(x,z,net.X[i],net.Z[i])&&!net.overRoad(x,z,net.X[i],net.Z[i]))return i
 return -1
}
// The door of a place, and the pavement before it. False where nobody gets in.
function reachable(town,s){
 if(s.tried)return s.node>=0
 s.tried=true;s.node=-1
 const {net,map}=town,step=(x,z)=>{const node=closest(net,x,z,REACH);if(node>=0){s.node=node;s.place.door=[x,z]}return node>=0}
 if(s.q){
   // Who hangs out a plate only is behind the door of the house.
   const {country}=town.shops,front=hasDoor(s.q),q=front?openFront(s.q,town.own,town.seed,map,country):{...s.q,interior:roomOf(s.q,country)}
   isOpen(q,12,1)
   s.place.hours=q.week;s.place.hoursKnown=weekFrom(q.facts?.hours)?'mapped':'assumed'
   if(front)return !q.blocked&&step(...outOf(q,q.entry,-.4))
 }
 if(!s.lot)return false
 const door=town.doors.get(s.lot)
 if(door&&step(door.X+door.nx*.4,door.Z+door.nz*.4))return true
 // No door on the map: the wall that is closest to a pavement has it, beside the shops.
 let best=null
 for(const e of s.lot.edges){
   if(e.low>.6||e.l<1.8)continue
   for(const v of e.l>7?[.5,.25,.75]:[.5]){
     const at=e.l*v,x=e.x+e.dx*at+e.nx*.4,z=e.z+e.dz*at+e.nz*.4
     if(town.fronts.get(e)?.some(q=>abs(q.m-at)<q.w+.7)||openBefore(map,e,at,2)<1.5)continue
     const node=closest(net,x,z,REACH)
     if(node<0)continue
     const d=hypot(net.X[node]-x,net.Z[node]-z)
     if(!best||d<best.d-.01)best={d,node,x,z}
     break
   }
 }
 if(best){s.node=best.node;s.place.door=[best.x,best.z]}
 return !!best
}
const towns=new WeakMap()
export function townOf(g,city){
 if(towns.get(g)?.id===city.geometryID)return towns.get(g)
 const map=survey(g),net=netOf(g,city,map),town={id:city.geometryID,map,net,...placesOf(g,city,map,net),fronts:new Map(),names:[]}
 for(const q of town.shops.every)if(q.wall&&q.over!=='plate'&&q.over!=='floor')put(town.fronts,q.wall,q)
 for(const [,p,,,f] of g.roads??[])if(f?.name)town.names.push([p,f.name])
 for(const [,,p,f] of g.paths??[])if(f?.name)town.names.push([p,f.name])
 const pick=test=>town.spots.filter(test),of=set=>pick(s=>s.q&&set.has(s.place.kind))
 town.lists={home:pick(s=>s.home),eat:of(eating),bar:of(drinking),errand:of(errands),treat:of(treats),hotel:of(beds),
   green:pick(s=>s.open&&/park|bench|square/.test(s.place.kind)),sight:pick(s=>s.open&&/artwork|fountain|square|park/.test(s.place.kind)||s.q&&sights.has(s.place.kind))}
 for(const [kind,set] of Object.entries(works))town.lists['work '+kind]=pick(s=>(s.q||s.school)&&set.has(s.place.kind))
 towns.set(g,town)
 return town
}
// The street before a door.
function streetAt({names},[x,z]){
 let best=45,name=''
 for(const [p,n] of names){const d=away(p,x,z);if(d<best){best=d;name=n}}
 return name
}

// ---- The day

// The span of a week that an hour of a day lies in, on the clock of that day.
function spanAt(week,hour,day){
 let from=null,to=null
 for(const back of [1,0])for(const [a,b] of week[(day-back+7)%7])if(hour>=a-24*back&&hour<b-24*back){from=min(from??99,a-24*back);to=max(to??-99,b-24*back)}
 // Around the clock is one span and not seven.
 if(to>=24&&openAt(week,.01,day+1))to=48
 if(from<=0&&openAt(week,23.99,day+6))from=-24
 return from===null?null:[from,to]
}
const shifts={office:[9,17.5],shop:[10,19],food:[11,21.5],school:[8.3,15.6],study:[9.6,15.2],care:[8,16],craft:[7.5,16.5],transport:[6.5,15],public:[8.6,16.6]}
// How long at least, in hours. Nobody rides for half an hour to stay for five minutes.
const least={home:.3,work:1,errand:.1,meal:.35,rest:.12},leastAt=({place:{far}},what)=>max(least[what],far?far.minutes/30+.25:0)
// What somebody has in mind for that day, one thing after the other: until when, and
// from when where others wait for them. The place is a word that `lists` knows.
function intent(who,{day,hour,role},random,local){
 const out=[],around=(h,by)=>h+(random()*2-1)*by,add=(what,slot,until,from)=>out.push({what,slot,until,from})
 const {work={}}=who,weekend=day===0||day===6,stroll=/^(?:jogger|dog)$/.test(role)
 if(who.age<16){
   // A child that is out on a weekday morning has no school today.
   if(!weekend&&who.age>=3&&work.days?.length!==0&&!(hour>8.8&&hour<14.8)){
     add('home','home',8);add('work','work',around(15.3,.2),around(8.3,.1))
     if(random()<.6)random()<.5?add('rest','green',around(16.6,.2)):add('errand','treat',around(16,.2))
   }else{
     add('home','home',around(10.2,.5));add('rest','green',around(11.8,.3));add('home','home',around(14.6,.4));add(...random()<.5?['rest','sight']:['meal','eat'],around(16.4,.3))
   }
   add('home','home',24)
   return out
 }
 if(role==='suitcase'||work.kind==='visitor'&&random()<.12){
   if(hour<13){add('home','hotel',around(hour,.1));add('home','away',24)}
   else{add('home','away',around(hour,.1));add('home','hotel',around(18.8,.3));add('meal','eat',around(20.6,.3));add('home','hotel',24)}
   return out
 }
 if(work.kind==='visitor'){
   add('home','home',around(9.2,.6));if(random()<.4)add('meal','eat',around(10,.2))
   add('rest','sight',around(12,.3));add('meal','eat',around(13.3,.3));add('rest','sight',around(15.2,.4));add(...random()<.5?['errand','errand']:['rest','sight'],around(16.6,.3))
   add('home','home',around(19,.4));add('meal','eat',around(20.8,.4));add('home','home',24)
   return out
 }
 const [from,to]=work.hours??shifts[work.kind]??[],due=from!==undefined&&(work.days?work.days.includes(day):!weekend)&&!(stroll&&hour>from-1&&(hour<to||to<from))
 const evening=()=>{
   const pick=random(),young=who.age<21
   if(pick<.28)add('meal','eat',around(20.8,.4),around(19.4,.3))
   else if(pick<.36&&!young)add('meal','bar',around(22.6,.6),around(20.6,.4))
 }
 if(due&&to>from){
   add('home','home',from)
   if(local.work&&to-from>6.5&&from<11.5&&random()<.6){const noon=around(12.6,.5);add('work','work',noon,from);add('meal','eat',noon+.75);add('work','work',to)}
   else add('work','work',to,from)
   if(to<21.5){
     const pick=random()
     if(pick<.3)add('errand','errand',to+.6);else if(pick<.42&&to<17.5)add('rest','green',to+.7);else if(pick<.52&&to>17)add('meal','eat',to+1.4)
     if(to<17.6){add('home','home',around(18.8,.3));evening()}
     add('home','home',24)
   }
 }else if(due){add('work','work',to);add('home','home',from);add('work','work',24,from)}
 else{
   const early=who.age>64?1:0
   add('home','home',around(10.2-early,.6));add(...day===0&&random()<.5?['rest','green']:['errand','errand'],around(11.2-early,.3))
   if(random()<.4)add('meal','eat',around(12.9,.3));else add('home','home',around(14.4,.5))
   add('rest',random()<(weekend?.5:.7)?'green':'sight',around(16,.5));add('home','home',around(18.8,.4));evening();add('home','home',24)
 }
 return out
}
// The way somebody is on when we meet them: between two things of their day, or on an
// errand that is put in between. Returns which of its legs that is.
function meet(plan,who,{day,hour,role},random,local){
 let best=null
 for(let k=0;k<plan.length-1;k++){const at=plan[k+1].from!==undefined?plan[k+1].from-.25:plan[k].until,d=abs(at-hour);if((!best||d<best.d)&&plan[k].slot!==plan[k+1].slot)best={d,k}}
 const stroll=/^(?:jogger|dog|pram)$/.test(role)
 if(best&&best.d<.8&&!stroll)return best.k
 let i=plan.findIndex(s=>hour<s.until);if(i<0)i=plan.length-1
 const s=plan[i],child=who.age<16,late=hour>=(child?18.8:21.6)||hour<4.5,dawn=!late&&hour<7.2,pick=random()
 local[s.slot]=true
 let what='errand',slot=child?'treat':'errand',long=.25+.4*random()
 if(stroll){what='rest';slot='green';long=.1+.2*random()}
 else if(dawn||late&&who.age<21){what='rest';slot='away';long=dawn?5:2.2}
 else if(late){what='meal';slot='bar';long=2.2}
 else if(hour>11.4&&hour<14.3&&pick<.6||hour>18&&pick<.6||hour<10&&pick<.35){what='meal';slot='eat';long=.6+.5*random()}
 else if(s.what!=='work'&&pick>.75){what='rest';slot=pick>.87?'sight':'green';long=.5+.5*random()}
 const back=late||!stroll&&random()<.4,extra=back?{what,slot,until:hour,from:hour-long}:{what,slot,until:hour+long}
 plan.splice(i,1,{...s,until:back?hour-long:hour},extra,{...s,from:undefined,until:max(s.until,hour+long+.1)})
 return back?i+1:i
}
const farWords={home:'home',hotel:'the hotel',away:'friends'}
const rides={underground:[9,34],train:[14,52],bus:[8,30],foot:[6,16]},worth={underground:1,train:1,bus:.45,foot:.3}

export function planOf(who,sighting,town){
 const {x,z,angle=0,hour}=sighting,{net,lists}=town,day=new Date(sighting.date).getUTCDay(),child=who.age<16,role=sighting.role??''
 const random=rng(lotSeed(who.seed,round(20*x),round(20*z),round(60*hour)+7*day)),D=sin(angle),C=cos(angle)
 const local={home:random()<(child||who.age>66?.85:/^(?:jogger|dog|pram)$/.test(role)?.9:.5),work:random()<(child?.85:.7)}
 const still=sighting.pace===0,pace=sighting.pace>0?sighting.pace:1.3,usual=who.age>70?1.05:child?1.1:role==='jogger'||!(sighting.pace>.6)?1.35:pace
 if(!local.home&&!local.work)local[random()<.7?'work':'home']=true
 const plan=intent(who,{day,hour,role},random,local),kept=new Map(),used=new Set()
 // ---- which place
 const kindOfWork=child?who.age<6?'care':'school':who.work?.kind,likes=(who.likes??[]).map(l=>l.toLowerCase())
 const listOf=slot=>slot==='work'?lists['work '+kindOfWork]??[]:slot==='home'&&who.work?.kind==='visitor'?lists.hotel:lists[slot]??[]
 const allowed=s=>!(grown.has(s.place.kind)&&who.age<21)
 // Somebody who works there may be in before it opens, but not on a day on which it does not.
 const [begin,close]=who.work?.hours??shifts[kindOfWork]??[9,17],noon=close>begin?(begin+close)/2:begin+1
 const opened=(s,t,what)=>s.open||what==='home'||!s.place.hours||openAt(s.place.hours,what==='work'?noon:t,day)
 const steps=new Map()
 // The way between two spots, from door to door.
 const endOf=s=>s.at?[...s.place.door?[s.place.door]:[],s.at].reverse():[s.place.door??[s.place.x,s.place.z]]
 const between=(a,b)=>{
   const key=a.id*4096+b.id
   if(!steps.has(key)){const way=shortest(net,a.node,b.node);steps.set(key,way&&tidy([...endOf(a),...way,...endOf(b).reverse()]))}
   return steps.get(key)
 }
 let ids=0
 const own=s=>{const {place}=s;s.street??=streetAt(town,place.door??[place.x,place.z]);return {...s,place:{...place,street:s.street},id:++ids}}
 // One out of a list, by chance and by weight, that `fits` says yes to.
 function draw(list,weight,fits,tries=7){
   const w=list.map(weight)
   let sum=w.reduce((a,b)=>a+b,0)
   while(tries--&&sum>1e-9){
     let r=random()*sum,i=0
     while(i<w.length-1&&(r-=w[i])>0)i++
     const got=w[i]>0&&fits(list[i])
     if(got)return got
     sum-=w[i];w[i]=0
   }
   return null
 }
 const taste=({said,place:{name,kind}})=>(name?3:1)*(likes.some(l=>said.includes(l))?5:1)*(kind==='marketplace'&&(day===0||day===6)?6:1)
 // Beyond the map: she leaves it at a station, a stop or the end of a street.
 function beyond(slot,where,fits=s=>s){
   return draw(town.exits,e=>worth[e.by]*where(e.x,e.z),e=>{
     const [a,b]=rides[e.by],name=slot==='work'?child?who.age<6?'kindergarten':'school':{office:'the office',school:'school',study:'the university'}[kindOfWork]??'work':slot==='home'&&who.work?.kind==='visitor'?'the hotel':slot==='away'&&role==='suitcase'?'home':farWords[slot]
     const at=[e.x,e.z]
     return fits(own({node:e.node,place:{name,en:undefined,kind:slot==='work'?kindOfWork??'work':slot==='away'?'friends':slot,x:at[0],z:at[1],known:'assumed',door:null,far:{toward:at,minutes:round(a+(b-a)*random()),by:e.by,stop:e.stop},hours:null}}))
   },8)
 }
 // She has one home, one place of work and one bed in a hotel. Where a child lives
 // and learns is nobody's business: said of her own copy of the place, not of the
 // one that the town shares.
 const persistent=slot=>/^(?:home|work|hotel|away)$/.test(slot)
 const keep=(slot,s)=>{if(s&&persistent(slot)){if(child&&/^(?:home|work)$/.test(slot))s={...s,place:{...s.place,private:true}};kept.set(slot,s)}return s}
 // where: a weight by place, fits: what else must be true, asked last because it walks.
 function choose({what,slot},t,where,fits){
   if(kept.has(slot))return fits(kept.get(slot))
   const list=listOf(slot)
   let s=null
   if(slot!=='away'&&(local[slot]??true))s=draw(list,s=>{const w=used.has(s)||!allowed(s)||s.open&&(t<6||t>21.5)?0:where(s.place.x,s.place.z);return w&&w*taste(s)},s=>{
     if(!reachable(town,s)||!opened(s,t,what))return null
     const got=fits(own(s));if(got)used.add(s);return got
   })
   if(!s&&persistent(slot))s=beyond(slot,where,fits)
   return keep(slot,s)
 }
 const nearTo=a=>(X,Z)=>exp(-hypot(X-a.place.x,Z-a.place.z)/210)
 // ---- the way on which we meet her
 const legs=[]
 let k,origin,goal,start,end,way
 if(still){
   // She sits or stands: this place is a part of her day.
   let i=plan.findIndex(s=>hour<s.until);if(i<0)i=plan.length-1
   const s=plan[i],front=town.spots.map(s=>[s.q?hypot(s.place.x-x,s.place.z-z):99,s]).filter(([d,s])=>d<16&&allowed(s)).sort((a,b)=>a[0]-b[0]).map(p=>p[1]).find(s=>reachable(town,s)&&openAt(s.place.hours,hour,day))
   const serves=role==='waiter'||role==='clerk'
   let what='rest',spot
   if(front&&(serves||indoors(town.map,x,z)||eating.has(front.place.kind)||drinking.has(front.place.kind))){
     what=serves?'work':eating.has(front.place.kind)||drinking.has(front.place.kind)?'meal':'errand'
     spot={...own(front),at:[x,z]}
   }else{
     const seat=town.spots.find(s=>s.open&&hypot(s.place.x-x,s.place.z-z)<4)?.place
     spot=own({node:closest(net,x,z,30),open:true,place:{name:'',en:undefined,kind:'bench',known:'assumed',door:null,far:undefined,hours:null,...seat,x,z}})
   }
   if(spot.node<0)spot.node=nearest(net,x,z)
   start=hour-.12-.2*random();end=hour+.15+.25*random();k=i
   if(serves){kept.set('work',spot);const [a,b]=who.work?.hours??shifts.food;start=min(hour-.3,a);end=max(hour+.3,b);plan.splice(0,plan.length,{what:'home',slot:'home',until:start},{what:'work',slot:'work',until:end},{what:'home',slot:'home',until:24});k=1}
   else{plan.splice(i,1,{...s,until:start},{what,slot:'here',until:end},{...s,from:undefined,until:max(s.until,end+.1)});k=i+1;kept.set('here',spot)}
   if(start<=0){plan.splice(0,k);k=0}
   legs.push({from:max(0,start),to:min(24,end),what,spot})
   origin=goal=spot
 }else{
   k=meet(plan,who,{day,hour,role},random,local)
   const side=(sign,X,Z)=>{const dx=X-x,dz=Z-z,v=(dx*D+dz*C)*sign,u=abs(dx*C-dz*D);return v<14||u>1.75*v?0:exp(-hypot(dx,dz)/280)}
   const step=sign=>beside(net,x,z,D*sign,C*sign)
   const ahead=step(1),behind=step(-1),bar=sign=>(X,Z)=>{const dx=X-x,dz=Z-z;return (dx*D+dz*C)*sign<0&&hypot(dx,dz)<17}
   const straight=net.n&&net.clear(x-1.6*D,z-1.6*C,x+1.6*D,z+1.6*C)?1.6:0
   // Her way leads on from here and does not turn back.
   const half=(s,sign,free)=>{
     const node=sign>0?ahead:behind
     if(node<0||s.node<0)return null
     const most=free?Infinity:2*hypot(net.X[s.node]-x,net.Z[s.node]-z)+80,part=sign>0?shortest(net,node,s.node,most,free?null:bar(1)):shortest(net,s.node,node,most,free?null:bar(-1))
     if(!part)return null
     return sign>0?[...part,...endOf(s).reverse()]:[...endOf(s),...part]
   }
   const seek=(stay,sign,other)=>{
     let part=null
     const by=(X,Z)=>side(sign,X,Z),fits=s=>s.node!==other?.node&&(part=half(s,sign))?s:null
     // A door that is open when she gets there, or was when she left.
     const sure=s=>{
       if(!opened(s,hour+sign*.1,stay.what)||!fits(s))return null
       const t=hour+sign*(lengthOf(part)+4)/pace/3600
       return opened(s,t,stay.what)&&opened(s,t+sign*least[stay.what],stay.what)?s:null
     }
     // Where nothing suits she visits friends further away, in a dead end back the way she came.
     let s=choose(stay,hour,by,sure)
     if(!s&&!persistent(stay.slot)){Object.assign(stay,{what:'rest',slot:'away',...sign>0?{until:max(stay.until,hour+2.5)}:{from:hour-2.5}});s=choose(stay,hour,by,fits)}
     s??=beyond(stay.slot,()=>1,s=>s.node!==other?.node&&(part=half(s,sign,true))?s:null)
     return [keep(stay.slot,s),part]
   }
   const first=plan[k].what==='home'?1:-1,a=seek(first>0?plan[k]:plan[k+1],-first,null)
   const b=seek(first>0?plan[k+1]:plan[k],first,a[0])
   const [from,to]=first>0?[a,b]:[b,a]
   origin=from[0]??open(-1);goal=to[0]??open(1)
   const before=tidy([...from[1]??endOf(origin),...straight?[[x-straight*D,z-straight*C]]:[],[x,z]]),after=tidy([[x,z],...straight?[[x+straight*D,z+straight*C]]:[],...to[1]??endOf(goal)])
   way=[...before,...after.slice(1)]
   start=hour-lengthOf(before)/pace/3600;end=hour+lengthOf(after)/pace/3600
   legs.push(...clip({from:start,to:end,what:'walk',spot:goal,way,pace}))
 }
 // Nothing on the map there: the street simply goes on.
 function open(sign){return own({node:-1,place:{name:farWords[plan[k+(sign>0?1:0)].slot]??'friends',en:undefined,kind:'away',x:x+60*D*sign,z:z+60*C*sign,known:'assumed',door:null,far:{toward:[x+60*D*sign,z+60*C*sign],minutes:10,by:'foot',stop:''},hours:null}})}
 // ---- and from there on to midnight
 let at=goal,t=end
 for(let i=still?k:k+1,stay=plan[i];t<24;){
   const wait=still&&i===k,hours=!wait&&stay.what!=='work'&&stay.what!=='home'&&at.place.hours?spanAt(at.place.hours,min(t,23.99),day):null
   let next=plan[i+1],leave=wait?end:max(stay.until,t+leastAt(at,stay.what))
   if(!next){legs.push({from:t,to:24,what:stay.what,spot:at});break}
   if(hours)leave=min(leave,max(hours[1]-.02,t+.05))
   let route=null,to=null,go=leave
   for(;next;next=plan[++i+1]){
     if(kept.get(next.slot)===at){next.from=undefined;leave=max(leave,next.until);stay={...stay,until:leave};continue}
     to=choose(next,leave+.1,nearTo(at),s=>{
       if(s===at||!(route=between(at,s)))return null
       const takes=lengthOf(route)/usual/3600,ride=(s.place.far?.minutes??0)/60
       go=next.from===undefined?leave:min(max(next.from-takes-ride,t+leastAt(at,stay.what)),hours?hours[1]-.02:24)
       if(wait)go=end
       const there=go+takes
       return next.what==='home'||next.what==='work'||!s.place.hours||opened(s,there,next.what)&&opened(s,there+least[next.what],next.what)?s:null
     })
     if(to)break
   }
   if(!to){if(wait)t=end;legs.push({from:wait?legs.pop().from:t,to:24,what:stay.what,spot:at});break}
   if(!wait)legs.push({from:t,to:min(24,go),what:stay.what,spot:at})
   if(go>=24)break
   const takes=lengthOf(route)/usual/3600
   legs.push(...clip({from:go,to:go+takes,what:'walk',spot:to,way:route,pace:usual}))
   t=go+takes;at=to;stay=plan[++i]
 }
 // ---- and back to the midnight before
 at=origin;t=start
 for(let i=k,wait=still;t>0;wait=false){
   const stay=plan[i],prev=plan[i-1],before=max(0,t-.01),hours=!wait&&stay.what!=='work'&&stay.what!=='home'&&at.place.hours?spanAt(at.place.hours,before,day):null
   let come=wait?start:min(stay.from??(prev?prev.until+.15:0),t-leastAt(at,stay.what))
   if(hours)come=max(come,min(hours[0]+.02,t-.05))
   if(!prev||come<=0){if(!wait)legs.unshift({from:0,to:t,what:stay.what,spot:at});else legs[0].from=0;break}
   let route=null,from=null,j=i-1
   for(;j>=0;j--){
     const last=plan[j]
     if(kept.get(last.slot)===at){come=j?min(come,plan[j-1].until+.15):0;if(come<=0)break;continue}
     from=choose(last,come-.2,nearTo(at),s=>{
       if(s===at||!(route=between(s,at)))return null
       const left=come-lengthOf(route)/usual/3600
       return last.what==='home'||last.what==='work'||!s.place.hours||opened(s,left-.01,last.what)&&opened(s,left-least[last.what],last.what)?s:null
     })
     if(from)break
   }
   if(!from){if(!wait)legs.unshift({from:0,to:t,what:stay.what,spot:at});else legs[0].from=0;break}
   if(!wait)legs.unshift({from:come,to:t,what:stay.what,spot:at})
   const takes=lengthOf(route)/usual/3600
   legs.unshift(...clip({from:come-takes,to:come,what:'walk',spot:at,way:route,pace:usual}))
   t=come-takes;at=from;i=j
 }
 return legs.filter(l=>l.to-l.from>1e-7).map(({spot,...leg})=>{
   const {far}=spot.place
   leg.place=spot.place
   if(leg.what!=='walk'){leg.way=null;if(spot.at){leg.at=spot.at;leg.outside=!indoors(town.map,x,z)}if(far)leg.there=[leg.from>0?min(leg.to,leg.from+far.minutes/60):0,leg.to<24?max(leg.from,leg.to-far.minutes/60):24]}
   return leg
 })
}
// The corner of the net from which one goes on in this direction.
function beside(net,x,z,D,C){
 let best=null
 for(const i of around(net.cells,x,z,GRID,2)){
   if(!net.main[i])continue
   const dx=net.X[i]-x,dz=net.Z[i]-z,v=dx*D+dz*C,u=abs(dx*C-dz*D)
   if(v<2.2||v>16||u>1.5+.7*v)continue
   const cost=v+2.5*u
   if((!best||cost<best.cost)&&net.clear(x,z,net.X[i],net.Z[i])&&(net.inRoad(x,z)||!net.overRoad(x,z,net.X[i],net.Z[i])))best={cost,i}
 }
 if(best)return best.i
 let far=Infinity,at=-1
 for(let i=0;i<net.n;i++)if(net.main[i]&&!net.up[i]){const dx=net.X[i]-x,dz=net.Z[i]-z,d=hypot(dx,dz);if(d<far&&dx*D+dz*C>.6*d){far=d;at=i}}
 return at
}
function nearest(net,x,z){
 let far=Infinity,at=-1
 for(let i=0;i<net.n;i++)if(net.main[i]){const d=hypot(net.X[i]-x,net.Z[i]-z);if(d<far){far=d;at=i}}
 return at
}
// No place twice in a row.
const tidy=way=>way.filter(([x,z],i)=>!i||hypot(x-way[i-1][0],z-way[i-1][1])>.04)
// Of a walk over midnight the part that belongs to this day.
function clip(leg){
 const {from,to,way}=leg
 if(from>=0&&to<=24)return [leg]
 if(to<=0||from>=24)return []
 const m=milesOf(way),l=lengthOf(way),a=max(0,-from/(to-from))*l,b=min(1,(24-from)/(to-from))*l
 return [{...leg,from:max(0,from),to:min(24,to),way:[along(way,a),...way.filter((_,i)=>m[i]>a&&m[i]<b),along(way,b)]}]
}
// How far it is to every corner of a way, worked out once.
const measured=new WeakMap()
function milesOf(way){
 if(!measured.has(way)){
   const m=new Float64Array(way.length)
   for(let i=1;i<way.length;i++)m[i]=m[i-1]+hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1])
   measured.set(way,m)
 }
 return measured.get(way)
}
const lengthOf=way=>milesOf(way).at(-1)
function along(way,v){
 const m=milesOf(way)
 let a=0,b=way.length-1
 if(b<1)return way[0]
 while(b-a>1){const c=(a+b)>>1;if(m[c]<=v)a=c;else b=c}
 const f=min(1,max(0,(v-m[a])/(m[b]-m[a]||1)))
 return [way[a][0]+(way[b][0]-way[a][0])*f,way[a][1]+(way[b][1]-way[a][1])*f]
}

// ---- Where she is

// Which way one faces so far along a walk. She turns within a step, not in no time.
function heading(way,v){
 const [ax,az]=along(way,max(0,v-.5)),[bx,bz]=along(way,v+.5)
 return atan2(bx-ax,bz-az)
}
// Continuous in the hour. A walk knows how fast it is, `pace` is for one that does not.
export function whereAt(plan,hour,pace=1.3){
 hour=min(24,max(0,hour))
 let i=plan.findIndex(l=>hour<l.to);if(i<0)i=plan.length-1
 const leg=plan[i],{place}=leg
 if(leg.what==='walk'){
   const l=lengthOf(leg.way),v=l*(hour-leg.from)/(leg.to-leg.from),[x,z]=along(leg.way,v)
   return {x,z,angle:heading(leg.way,v),speed:leg.pace??pace,inside:null,leg}
 }
 // Within a house she is behind its door, beyond the map where she left it.
 const [x,z]=leg.at??place.door??place.far?.toward??[place.x,place.z],next=plan[i+1]?.way,last=plan[i-1]?.way
 return {x,z,angle:next?heading(next,0):last?heading(last,lengthOf(last)):0,speed:0,inside:!leg.outside&&(place.door||place.far)?place:null,leg}
}
