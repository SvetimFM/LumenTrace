// Houses where the map has only the streets of a village. Many places are
// mapped like that. What is set here is made up from what is usual in the
// region (`homes` in dist/cultures.js), and everybody who asks is told so.
// Nothing here looks at where a map begins or ends, only at what lies around a
// place. So two maps that lie over each other get the same houses.
import {cellAt,cellKey,put,spread,covering,boundsOf} from './cells.js?v=e4181a4310c5'
import {inside,project,meters} from './mapdata.js?v=e4181a4310c5'
import {lotSeed,roofPlan} from './architecture.js?v=e4181a4310c5'
import {rng} from './world.js?v=e4181a4310c5'
import {cultureAt,homes} from './cultures.js?v=e4181a4310c5'
import {substanceId} from './substance.js?v=e4181a4310c5'
import {complete} from './facts.js?v=e4181a4310c5'
const {min,max,abs,floor,ceil,round,hypot,sin,cos,atan2}=Math

// Buildings of a map are complete for 445 m, so up to here a place knows its
// neighbours. What is set beyond is a box like all of the distance.
const whole=372,edge=445,size=40,unit=24
const lined=new Set(['residential','living_street','unclassified','tertiary','secondary','primary'])
const minor=new Set(['residential','living_street'])
// Half the way between the kerbs, before a street was fitted between houses.
const half={residential:3.3,living_street:2.7,unclassified:2.8,tertiary:4.5,secondary:5.1,primary:6.2}
// A lawn of natural land may have a village on it. A park, a field and a wood do not.
const wild=new Set(['grassland','heath','scrub','sand','desert','bare_rock','shrubbery','tundra','grass'])
const row=(name,table=homes)=>{for(const k in table)if(k.split('|').includes(name))return table[k];return table['*']}
const cm=v=>round(100*v)/100

// How well the tile of a place is mapped. The tile in which a place lies is
// always loaded as a whole, and so the answer is the same from everywhere.
// `streets` has the metres of minor street in each cell of 40 m, `built` how
// many mapped houses.
function survey(g,[lat,lon]){
 const {ox=0,oz=0}=g,[x0,y0]=project(lat,lon),m=meters(lat)
 const streets=new Map(),built=new Map(),tiles=new Map()
 const tile=(i,j)=>floor(x0+(i+.5)*size/m)*32768+floor(y0-(j+.5)*size/m)
 const count=p=>{
   for(let i=2;i<p.length;i+=2){
     const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],l=hypot(dx,dz),n=ceil(l/10)
     for(let k=0;k<n;k++){
       const key=cellAt(p[i-2]+dx*(k+.5)/n+ox,p[i-1]+dz*(k+.5)/n+oz,size)
       streets.set(key,(streets.get(key)??0)+l/n)
     }
   }
 }
 for(const [,p,,bridge,f] of g.roads)if(minor.has(f?.kind)&&!bridge)count(p)
 for(const [w,p] of g.far.roads)if(abs(w-5.8)<.01||abs(w-5.8*.72)<.01||w===6)count(p)
 const house=(x,z)=>{const key=cellAt(x+ox,z+oz,size);built.set(key,(built.get(key)??0)+1)}
 // The same middle as that of a box in the distance, which is all that is left of it there.
 for(const b of g.buildings){const {x,z}=roofPlan(b[1]);house(x,z)}
 for(const [x,z] of g.far.rows)house(x,z)
 const beside=(i,j)=>{let sum=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)sum+=built.get(cellKey(i+a,j+b))??0;return sum},housed=(i,j)=>beside(i,j)>0?1:0
 // More street than one road through the country has.
 const settled=new Map(),dense=(i,j)=>{
   const key=cellKey(i,j)
   if(!settled.has(key)){
     let sum=0
     for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)sum+=streets.get(cellKey(i+a,j+b))??0
     settled.set(key,sum>310)
   }
   return settled.get(key)
 }
 for(const key of streets.keys()){
   const i=round(key/8192),j=key-8192*i
   if(!dense(i,j))continue
   const k=tile(i,j),row=tiles.get(k)??[0,0]
   row[0]++;row[1]+=housed(i,j);tiles.set(k,row)
 }
 return {
   thin:[...tiles.values()].some(([n,k])=>k<.5*n)||!tiles.size,
   dense:(x,z)=>dense(floor((x+ox)/size),floor((z+oz)/size)),
   // Whether the houses of the streets around a place are missing.
   bare(x,z){
     const i=floor((x+ox)/size),j=floor((z+oz)/size),own=tile(i,j),[n,k]=tiles.get(own)??[0,0]
     // Three houses in the block, and whoever drew them has drawn the others.
     if(n>12&&k>=.5*n||beside(i,j)>2)return false
     let all=0,seen=0
     for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)if(streets.has(cellKey(i+a,j+b))&&tile(i+a,j+b)===own){all++;seen+=housed(i+a,j+b)}
     return seen<.35*all
   }
 }
}

// Everything that no house may touch, by cells: lines with half their width, and rings.
function obstacles(g){
 const cells=new Map(),add=(x,z,X,Z,r,item)=>{
   if(max(x,X)+r>-900&&min(x,X)-r<900&&max(z,Z)+r>-900&&min(z,Z)-r<900)spread(cells,min(x,X)-r,min(z,Z)-r,max(x,X)+r,max(z,Z)+r,unit,item)
 }
 const line=(p,r,road)=>{for(let i=2;i<p.length;i+=2)add(p[i-2],p[i-1],p[i],p[i+1],r,{x:p[i-2],z:p[i-1],X:p[i],Z:p[i+1],r,road})}
 const areas=[]
 const ring=(p,r)=>{for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)add(p[j],p[j+1],p[i],p[i+1],r,{x:p[j],z:p[j+1],X:p[i],Z:p[i+1],r});areas.push({p,b:boundsOf(p)})}
 for(const [w,p,,,f] of g.roads)line(p,max(.56*w,half[f?.kind]??0)+1,1)
 for(const [w,p] of g.far.roads)line(p,.56*w+1,1)
 for(const [,w,p] of g.paths??[])line(p,(w||2.2)/2+.8)
 for(const [,p] of g.rails??[])line(p,5)
 for(const [,w,p] of g.decks??[])line(p,(w||3)/2+3)
 for(const [,,p] of g.edges??[])line(p,.6)
 for(const [,p] of g.water)ring(p,4)
 for(const [,p] of g.areas??[])ring(p,1.5)
 const homes=(g.lands??[]).filter(([kind])=>kind==='residential').map(([,p])=>({p,b:boundsOf(p)}))
 for(const [kind,p] of g.lands??[])if(kind!=='residential')ring(p,2)
 for(const [kind,p,word] of g.green)if(word!=='far'&&!(kind!=='wood'&&kind!=='forest'&&kind!=='farmland'&&kind!=='wetland'&&wild.has(word??kind)))ring(p,2)
 for(const b of g.buildings)ring(b[1],5)
 for(const [x,z,w,l] of g.far.rows){const r=hypot(w,l)+3;add(x,z,x,z,r,{x,z,X:x,Z:z,r})}
 for(const list of [...Object.values(g.things??{}),g.shops?.map(q=>[q[1],q[2]])??[]])for(const [x,z] of list)if(Number.isFinite(x))add(x,z,x,z,1.5,{x,z,X:x,Z:z,r:1.5})
 const covers=(list,x,z)=>list.some(({p,b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))
 return {
   home:(x,z)=>covers(homes,x,z),
   covered:(x,z)=>covers(areas,x,z),
   // Whether a box of half sides w, l along (dx,dz) and across meets any of it.
   meets(x,z,w,l,dx,dz,but){
     const r=hypot(w,l),seen=new Set()
     for(const key of covering(x-r,z-r,x+r,z+r,unit))for(const q of cells.get(key)??[]){
       if(q.road&&but||seen.has(q))continue
       seen.add(q)
       const a=q.x-x,b=q.z-z,c=q.X-x,d=q.Z-z
       if(cuts(a*dx+b*dz,b*dx-a*dz,c*dx+d*dz,d*dx-c*dz,w+q.r,l+q.r))return true
     }
     return covers(areas,x,z)
   }
 }
}
// Whether a piece of a line comes into a box around the origin.
function cuts(x,z,X,Z,w,l){
 let a=0,b=1
 for(const [p,d,r] of [[x,X-x,w],[z,Z-z,l]]){
   if(abs(d)<1e-9){if(abs(p)>r)return false;continue}
   const s=(-r-p)/d,t=(r-p)/d
   a=max(a,min(s,t));b=min(b,max(s,t))
 }
 return a<=b
}
// Two boxes, each with its half sides and the direction of the first of them.
function overlap(a,b,gap){
 for(const [p,q] of [[a,b],[b,a]])for(const [u,v,own] of [[p.dx,p.dz,p.w],[-p.dz,p.dx,p.l]]){
   const reach=own+abs(q.dx*u+q.dz*v)*q.w+abs(q.dx*v-q.dz*u)*q.l
   if(abs((q.x-p.x)*u+(q.z-p.z)*v)>=reach+gap)return false
 }
 return true
}

// The plots along one side of a piece of street, as many as have room there.
function* plots(p,kind,rule,ox,oz){
 let long=0
 for(let i=2;i<p.length;i+=2)long+=hypot(p[i]-p[i-2],p[i+1]-p[i-1])
 const n=floor(long/rule.front)
 if(!n)return
 const home=lotSeed(4157,round(4*(p[0]+p.at(-2)+2*ox)),round(4*(p[1]+p.at(-1)+2*oz)),round(long))
 for(const side of [-1,1])for(let k=0,i=2,left=0;k<n;k++){
   const at=(long-n*rule.front)/2+(k+.5)*rule.front
   let l
   for(;;i+=2){l=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);if(left+l>=at||i+2>=p.length)break;left+=l}
   const dx=(p[i]-p[i-2])/l,dz=(p[i+1]-p[i-1])/l,t=at-left,r=rng(lotSeed(home,k,side,5))
   const wide=min(rule.wide[0]+(rule.wide[1]-rule.wide[0])*r(),rule.front-(rule.gap??2)),deep=rule.deep[0]+(rule.deep[1]-rule.deep[0])*r()
   const back=half[kind]+rule.back*(.85+.3*r()*(rule.back>2)),slip=(r()-.5)*max(0,rule.front-wide-(rule.gap??2)),built=r()<rule.built
   const nx=-dz*side,nz=dx*side,X=p[i-2]+dx*t,Z=p[i-1]+dz*t
   yield {x:X+dx*slip+nx*(back+deep/2),z:Z+dz*slip+nz*(back+deep/2),w:wide/2,l:deep/2,dx,dz,nx,nz,X,Z,back,deep,built,row:home,k,side,rank:lotSeed(home,side,0,6),id:lotSeed(home,k,side,7),kerb:half[kind]}
 }
}

// Adds the houses, and the fences around their gardens. `origin` is where a walk
// began, whose scale the map has.
export function settleVillages(g,origin=[g.lat,g.lon]){
 if(!(g.version>=2)||g.noMap||g.laser||g.village||g.far?.rows.length>=4200||!g.far)return g
 g.village={houses:0,fences:0,far:0}
 vineyards(g)
 const known=survey(g,origin)
 if(!known.thin)return g
 const {ox=0,oz=0}=g,culture=cultureAt(g.lat,g.lon),rule=row(culture.name),ground=obstacles(g),cells=new Map(),all=[]
 const roads=[...g.roads.filter(q=>lined.has(q[4]?.kind)&&!q[3]&&!q[4].link).map(q=>[q[1],q[4].kind]),...g.far.roads.filter(([w])=>w<6.1).map(q=>[q[1],'residential'])]
 for(const [p,kind] of roads)for(const q of plots(p,kind,rule,ox,oz)){
   const far=max(abs(q.x),abs(q.z))
   // Of what lies further away only the streets are known.
   if(!(known.dense(q.X,q.Z)||far<edge&&ground.home(q.X,q.Z))||!known.bare(q.X,q.Z)||ground.covered(q.X,q.Z))continue
   if(ground.meets(q.x,q.z,q.w,q.l,q.dx,q.dz))continue
   q.far=far>whole
   all.push(q);put(cells,cellAt(q.x,q.z,unit),q)
 }
 // Of two that want the same ground the row with the higher number has it. Who
 // stands there does not depend on who was asked first.
 const gap=min(2,rule.gap??2)-.02
 const beats=(a,b)=>a.rank!==b.rank?a.rank>b.rank:a.k>b.k
 const kept=all.filter(q=>{
   if(!q.built)return false
   const r=hypot(q.w,q.l)+16
   for(const key of covering(q.x-r,q.z-r,q.x+r,q.z+r,unit))for(const o of cells.get(key)??[])if(o!==q&&o.built&&beats(o,q)&&overlap(o,q,gap))return false
   return true
 })
 if(!kept.length)return g
 const near=kept.filter(q=>!q.far),corners=q=>[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b])=>[cm(q.x+a*q.w*q.dx-b*q.l*q.dz),cm(q.z+a*q.w*q.dz+b*q.l*q.dx)])
 // They get their facts among themselves, so that none is lent to a house of the map.
 const own={version:2,lat:g.lat,lon:g.lon,ox,oz,roads:[],paths:[],water:[],green:[],edges:[],things:{},shops:[],lands:[],
   buildings:near.map(q=>[0,corners(q),0,null,null,{use:'house',low:true,made:true,id:q.id,from:[],near:[]}])}
 complete(own)
 g.buildings.push(...own.buildings)
 for(const q of kept)if(q.far&&g.far.rows.length<4200){
   const a=atan2(-q.dz,q.dx)
   g.far.rows.push([q.x,q.z,q.w,q.l,a<0?a+Math.PI:a,0,0,null,true,undefined,true]);g.village.far++
 }
 g.village.houses=near.length
 fences(g,near,kept,rule,ground,cells)
 return g
}

// What people put around their gardens: along the street with a gate in it, and
// to the neighbours. A line that meets a way, a house or water is left out.
function fences(g,near,kept,rule,ground,cells){
 const {street,side,garden=12,verge=2}=rule,stands=new Set(kept),index=new Map()
 for(const q of kept)index.set(q.row+' '+q.side+' '+q.k,q)
 const free=(x,z,X,Z)=>{
   const l=hypot(X-x,Z-z)
   if(l<1)return false
   const dx=(X-x)/l,dz=(Z-z)/l,bar={x:(x+X)/2,z:(z+Z)/2,w:l/2,l:.15,dx,dz}
   if(ground.meets(bar.x,bar.z,bar.w,.1,dx,dz))return false
   const r=l/2+16
   for(const key of covering(bar.x-r,bar.z-r,bar.x+r,bar.z+r,unit))for(const o of cells.get(key)??[])if(stands.has(o)&&overlap(o,bar,.3))return false
   return true
 }
 const lay=([kind,h,made,colour],x,z,X,Z)=>{
   if(!free(x,z,X,Z))return
   g.edges.push([kind,h,[x,z,X,Z].map(cm),{assumed:true,...made&&{material:substanceId(made)},...colour!=null&&{colour}}]);g.village.fences++
 }
 for(const q of near){
   const at=(u,v)=>[q.X+q.dx*u+q.nx*v,q.Z+q.dz*u+q.nz*v],f=rule.front/2,front=q.kerb+verge,end=q.back+q.deep+garden,r=rng(lotSeed(q.id,1,1,8))
   const line=(what,a,b)=>lay(what,...at(...a),...at(...b))
   const next=index.get(q.row+' '+q.side+' '+(q.k+1)),before=index.get(q.row+' '+q.side+' '+(q.k-1))
   if(street&&q.back-front>1.2&&r()<(street[4]??1)){
     const gate=(r()<.5?-1:1)*(f-2.6),open=1.7
     line(street,[-f,front],[gate-open,front]);line(street,[gate+open,front],[f,front])
   }
   if(side){
     const from=street&&q.back-front>1.2?front:q.back+min(2,q.deep/2)
     line(side,[f,from],[f,end])
     if(!before)line(side,[-f,from],[-f,end])
     line(side,[-f,end],[f,end])
   }
 }
}

// The rows of a mapped vineyard, along its longest side as far as people walk.
// They hang on the grid of the world, and so the next map goes on with them.
const between=2.6,reach=210,stretch=24
function vineyards(g){
 const {ox=0,oz=0}=g,yards=g.green.filter(q=>q[2]==='vineyard').map(([,p])=>({p,b:boundsOf(p)})).filter(({b})=>b[0]<reach&&b[2]>-reach&&b[1]<reach&&b[3]>-reach)
 if(!yards.length)return
 const ground=obstacles({...g,green:[],lands:[]})
 for(const {p} of yards){
   const a=round(roofPlan(p).a*60)/60,dx=cos(a),dz=-sin(a)
   let from=Infinity,to=-Infinity
   for(let i=0;i<p.length;i+=2){const v=(p[i+1]+oz)*dx-(p[i]+ox)*dz;from=min(from,v);to=max(to,v)}
   const middle=oz*dx-ox*dz
   for(let k=ceil(max(from,middle-1.5*reach)/between);k*between<min(to,middle+1.5*reach);k++){
     // Where this row enters its field and leaves it.
     const row=k*between,at=[]
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
       const v=(p[j+1]+oz)*dx-(p[j]+ox)*dz-row,w=(p[i+1]+oz)*dx-(p[i]+ox)*dz-row
       if(v>0===w>0)continue
       const t=v/(v-w);at.push((p[j]+(p[i]-p[j])*t+ox)*dx+(p[j+1]+(p[i+1]-p[j+1])*t+oz)*dz)
     }
     at.sort((a,b)=>a-b)
     for(let i=1;i<at.length;i+=2)for(let n=floor(at[i-1]/stretch);n*stretch<at[i];n++){
       const s=max(at[i-1]+1.4,n*stretch),t=min(at[i]-1.4,(n+1)*stretch),m=(s+t)/2,x=m*dx-row*dz-ox,z=m*dz+row*dx-oz
       if(t-s<2||max(abs(x),abs(z))>reach||ground.meets(x,z,(t-s)/2,.3,dx,dz))continue
       g.edges.push(['hedge',1.5,[s*dx-row*dz-ox,s*dz+row*dx-oz,t*dx-row*dz-ox,t*dz+row*dx-oz].map(cm),{vines:true}])
     }
   }
 }
}
