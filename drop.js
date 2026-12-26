// Apparent lengths live in camera space. This is an imagined aquatic assemblage,
// not a calibrated specimen. All structures are ray-intersected geometry.
import {lotSeed} from './architecture.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
import {here,digest,seedOf} from './continuum.js?v=0e2865b371bb'
import {localMaterial} from './surface-material.js?v=0e2865b371bb'
const {PI,sin,cos,hypot,atan2,floor,min,max}=Math
const tau=2*PI
const plus=([x,y,z],[a,b,c],m=1)=>[x+a*m,y+b*m,z+c*m]
function basis(yaw,pitch){
 const a=cos(yaw),b=sin(yaw),s=sin(pitch),c=cos(pitch)
 return [[a,0,-b],[b*s,c,a*s],[b*c,-s,a*c]]
}
// Ellipsoid Y is the long axis for rods and pennates, or the short axis
// for a centric diatom. The same transform orients pores on the GPU and CPU.
function pen(out){
 let vx=0,vz=0
 function oval(p,w,h,l,theme,k,yaw=0,pitch=0){
   out.push([...p,9,w,h,l,cos(yaw),sin(yaw),k,theme,0,vx,vz,sin(pitch),cos(pitch)])
 }
 function link(a,b,r,theme,k){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=hypot(x,z)
   oval([(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],r,hypot(d,y)*.54+r*.32,r,theme,k,atan2(x,z),atan2(d,y))
 }
 return {oval,link,velocity:(x,z)=>{vx=x;vz=z}}
}

// Filaments rising off the substratum. Branches share the local drift direction.
// The pore, spicule and flagellum materials occupy themes 140–152.
function colony(pen,x,z,h,key,lod){
 const r=rng(key),k=r(),a=tau*r(),kind=floor(3*r()),count=1+floor(4*r())
 const {oval,link}=pen
 for(let j=0;j<count;j++){
   const phase=a+j*2.4,lean=.05+.27*r(),length=h*(.59+.41*r())
   const cx=x+cos(phase)*.055*h,cz=z+sin(phase)*.055*h
   let end=[cx,0,cz]
   const axis=t=>[cx+length*(cos(phase)*lean*t+.061*sin(a+t*4.1)*t),length*t,cz+length*(sin(phase)*lean*t+.048*sin(phase+6*t)*t)]
   const segments=8
   for(let i=1;i<=segments;i++){
     const t=i/segments,tip=axis(t)
     link(end,tip,h*(kind===0?.025:.012),kind===0?151:152,k)
     if(lod&&i>2){
       if(kind===0)oval(tip,.033*h,.041*h,.033*h,144,k)
       else if(kind===1){
         const phi=a+i*2.4,dx=.105*h
         oval(plus(tip,[sin(phi)*dx,.045*h,cos(phi)*dx]),.044*h,.142*h,.03*h,151,k,phi,1.08)
       }
     }
     end=tip
   }
   if(kind===2){
     const phi=phase+.5,b=.25+.53*r(),ax=basis(phi,b)[1]
     oval(plus(end,ax,.083*h),.045*h,.107*h,.045*h,143,k,phi,b)
     oval(plus(end,ax,.17*h),.075*h,.033*h,.075*h,151,k,phi,b)
     if(lod)oval(plus(end,ax,.19*h),.042*h,.019*h,.042*h,146,k,phi,b)
   }else if(kind===0)oval(end,.039*h,.058*h,.039*h,144,k)
 }
}
function positionKey(seed,x,z,salt){return lotSeed(seed,floor(x),floor(z),salt)}
export function sediment(g,view,stats){
 const a=[],brush=pen(a),{seed,ox=0,oz=0}=g
 const group=(x,z,h,id,fine)=>{
   const start=a.length
   colony(brush,x-ox,z-oz,h,id,fine||view.instance===id)
   // A stem, its buds and the secondary branches occupy one physical
   // chart. Removing a small bud cannot renumber the rest of the plant.
   for(let k=start;k<a.length;k++)a[k].instance=id
 }
 const X=ox+view.x,Z=oz+view.z,paths=[]
 // Nested rings of square world cells, never a finite fishbowl. Recentring the
 // camera only subtracts an offset. It cannot change which colony lives here.
 for(let i=floor(X/6)-15;i<=floor(X/6)+15;i++)for(let j=floor(Z/6)-15;j<=floor(Z/6)+15;j++){
   const d=hypot((i+.5)*6-X,(j+.5)*6-Z)
   if(d<89)paths.push({i,j,d})
 }
 paths.sort((a,b)=>a.d-b.d)
 let plants=0
 for(const [x,z,h] of [[-5.3,8,4.32],[-4.56,7.35,2.8],[5.38,8.22,4.1],[3.62,6.7,2.01],[-2.58,11.8,2.1],[1,13.6,1.7]]){
   if(hypot(x-X,z-Z)<75)group(x,z,h,positionKey(seed,x,z,681),true)
 }

 for(const {i,j,d} of paths){
   // Reserve one complete cell before entering it.
   if(a.length+2*60+19>30000)break
   const key=lotSeed(seed,i,j,501),r=rng(key)
   // Consume the complete near-field stream even if only the largest
   // stones are resident. Camera distance controls visibility alone.
   for(let l=0;l<15;l++){
     const x=(i+r())*6,z=(j+r())*6,size=.08+1.08*r()**3
     const h=size*(.5+r()*.66),depth=size*(.54+r()*.76),k=r(),yaw=r()*tau,tilt=.19*r()
     const id=lotSeed(key,l,0,37)
     if(l>=5&&d>39+16*size&&id!==view.instance)continue
     brush.oval([x-ox,-size*.17,z-oz],size,h,depth,150,k,yaw,tilt)
     a[a.length-1].instance=id
   }
   for(let l=0;l<2;l++){
     const x=(i+r())*6,z=(j+r())*6
     if(hypot(x,z-5)<9||r()<.48)continue
     const h=.53+r()**2*3.2,id=lotSeed(key,l,0,7)
     if(a.length+60>30000)continue
     group(x,z,h,id,d<39+3*h);plants++
   }
   for(let l=0;l<4;l++){
     const size=.009+r()**4*.049
     brush.oval([(i+r())*6-ox,.89+r()*25,(j+r())*6-oz],size,size,size,148,r())
     a[a.length-1].instance=lotSeed(key,l,0,148)
   }
 }
 stats.plants=plants
 stats.substrate=a.length
 return a
}

// Model a moving cell in its own frame, including its corona, cilia and
// cytoplasmic bodies. Part placement is a pure function of exposure time.
function organism(brush,kind,p,r,k,a,b,t,fine){
 const {oval,link}=brush
 const [u,n,v]=basis(a,b)
 const local=(x,y,z)=>plus(plus(plus(p,u,x*r),n,y*r),v,z*r)
 const polar=(theta,rad,y)=>local(rad*cos(theta),y,rad*sin(theta))
 const dot=(q,size,theme)=>oval(q,size*r,size*r,size*r,theme,k)
 if(kind===0){
   // Silica valve, double girdle bands, peripheral marginal processes.
   oval(p,r,.145*r,r,140,k,a,b)
   if(!fine)return
   for(let j=0;j<48;j+=fine===2?1:2){
     const th=tau*j/48
     const q=polar(th,.993,0)
     dot(q,j%4?.018:.025,145)
     if(j%4===0){
       const tip=polar(th,1.083,-.04)
       link(q,tip,.009*r,145,k);dot(tip,.012,146)
     }
   }
   if(fine===2)for(const sign of [-1,1])for(let j=0;j<24;j++){
     const th=tau*j/24
     dot(polar(th,.807,.083*sign),.021,146)
   }
 }else if(kind===1){
   // Golden boat-shaped pennate with terminal nodules.
   oval(p,r*.28,r,r*.17,141,k,a,b)
   if(fine)for(const m of [-1,1]){
     dot(local(0,.95*m,0),.055,146)
     if(fine===2)for(let j=0;j<15;j++){
       const y=(j-7)*.119,x=.275*Math.sqrt(1-y*y)*m
       dot(local(x,y,0),.019,145)
     }
   }
 }else if(kind===2){
   // Fibonacci rays distribute spicules evenly over the test.
   oval(p,r,r,r,142,k,a,b)
   const number=fine===2?61:fine?26:10
   for(let index=0;index<number;index++){
     const j=floor(index*61/number)
     const y=1-2*(j+.5)/61,q=Math.sqrt(1-y*y),th=j*2.39996323
     const axis=[q*sin(th+a),y,q*cos(th+a)]
     const tip=plus(p,axis,r*(1.18+.45*(.5+.5*sin(j*3.91+k))))
     link(plus(p,axis,r*.945),tip,r*.016,145,k)
     if(fine)dot(tip,.032,j%3?145:146)
     if(fine===2&&j%3===0){
       const stem=plus(p,axis,1.21*r)
       for(const m of [-1,1])link(stem,plus(tip,[axis[2],0,-axis[0]],.10*r*m),.008*r,145,k)
     }
   }
 }else if(kind===3){
   // A ciliate with travelling metachronal waves from one pole to the other.
   oval(p,.53*r,r,.53*r,143,k,a,b)
   for(let i=0;i<8;i+=fine===2?1:fine?2:4){
     const y=(i+.5)*1.84/8-.92,rho=.53*Math.sqrt(1-y*y)
     for(let j=0;j<21;j+=fine===2?1:2){
       const th=tau*(j+i*.38)/21,beat=sin(9*t+i*1.49-th*2)
       const root=polar(th,rho*.955,y),end=polar(th+.125*beat,rho+.084,y-.104+.075*beat)
       link(root,end,.009*r,145,k)
     }
   }
   for(let i=0;i<8;i++)dot(polar(i*2.4,.50,.3*sin(i*4)),.070,i%3?147:146)
   if(fine)for(let j=0;j<20;j++){
     const th=tau*j/20
     link(polar(th,.156,.94),polar(th+.17*sin(j+6*t),.28,1.18+.073*sin(j+7*t)),.014*r,149,k)
   }
 }else if(kind===4){
   // A sinuous chain of pigmented cells. Connecting walls share endpoints.
   let q
   for(let i=0;i<11;i++){
     const at=i*.50+t*.35
     const next=local(.15*sin(at),i*.175-.875,.13*cos(at))
     if(q)link(q,next,.048*r,149,k)
     dot(next,i===5?.119:.093,i===5?146:144)
     q=next
   }
 }else{
   // Flagellated algal cell with a pair of independently bending flagella.
   oval(p,.68*r,r,.67*r,144,k,a,b)
   dot(local(.42,.7,.14),.154,147)
   dot(local(-.32,.78,.18),.092,146)
   if(fine)for(const m of [-1,1]){
     let q=local(.07*m,.94,0)
     for(let i=1;i<=12;i++){
       const f=i/12,phase=4*t-10*f+m*1.5
       const next=local(m*(.07+.67*f)+.22*f*sin(phase),.94+1.77*f,.24*f*cos(phase))
       link(q,next,.019*r,149,k);q=next
     }
   }
 }
}
function current(brush,key,t,x,y,z,drift,speed){
 const phi=key*5.632+speed*t,theta=key*9.52+speed*.72*t
 brush?.velocity(drift*speed*cos(phi),-drift*.69*speed*.72*sin(theta))
 return [x+drift*sin(phi),y+drift*.53*sin(theta+.29),z+drift*.69*cos(theta)]
}
// A lower resolution emits a subset of the full anatomy. Match once
// using a fixed specimen at the origin, never by proximity to a world
// hit. The map is independent of trajectory, pose, aspect and seed.
const orders=new Map()
function partOrder(kind,level){
 const id=kind*3+level
 if(!orders.has(id)){
   const build=l=>{
     const a=[]
     organism(pen(a),kind,[0,0,0],1,.5,.2,.3,0,l)
     return a
   }
   const full=build(2)
   const order=build(level).map(item=>full.findIndex(q=>q.every((n,i)=>n===item[i])))
   if(order.some(i=>i<0)||new Set(order).size!==order.length)throw Error('Ambiguous cell anatomy')
   orders.set(id,order)
 }
 return orders.get(id)
}
export const cellTag=({kind,key,x,y,z,part})=>['plankton',kind,key,x,y,z,part]
const charts=new WeakMap()
function chartCells(s,city,list){
 const {root,path}=here(s),id=JSON.stringify([root,path])
 if(charts.get(city)?.id!==id)charts.set(city,{id,cache:new Map()})
 const {cache}=charts.get(city)
 return (first,body,level)=>{
   const {kind,key,x,y,z}=body
   let record=cache.get(key)
   if(!record||record.x!==x||record.y!==y||record.z!==z||record.kind!==kind){
     if(cache.size>=2048)cache.delete(cache.keys().next().value)
     cache.set(key,record={kind,x,y,z,parts:[]})
   }
   const order=level<2?partOrder(kind,level):null
   for(let i=first;i<list.length;i++){
     const part=order?order[i-first]:i-first,q=list[i]
     if(!record.parts[part]){
       const cell={...body,part}
       const {mode,material}=localMaterial(s,[-4,0,0,0,0,9,0,0,0,q[10]])
       const seed=seedOf(digest(root,path,cellTag(cell)),mode)
       // Only links deform in length. Resolve the base lengths once
       // for each flexible specimen. Radial dimensions stay fixed.
       let height=0
       if(kind===3||kind===4||kind===5){
         record.heights??=anatomy({time:0},body).map(q=>q[5])
         height=record.heights[part]
       }
       record.parts[part]={cell,seed,material,height}
     }
     q.instance=record.parts[part]
   }
 }
}
export function plankton(s,props,city=null){
 const a=[]
 if(props[0])for(let j=props[1];j<props.length;j+=16){
   const q=props.subarray(j,j+16)
   if(q[3]===19&&q[11]===1){
     const offset=4+8*props[0]+(j-props[1])/4
     q.stroke=props.subarray(offset,offset+4)
   }
   a.push(q)
 }
 const amount=s.wildlife??1
 if(!amount)return a
 const {seed,time:t,ox=0,oz=0,target:[cx,cy,cz]}=s
 const brush=pen(a),address=city&&chartCells(s,city,a)
 const X=cx+ox,Z=cz+oz
 // Preserve the central light corridor. Anchor the hero specimens in absolute
 // space, keeping the first frame legible even with an unfamiliar world seed.
 const show=(kind,x,y,z,r,baseYaw,b,key,drift,quality)=>{
   const speed=.15+key*.17
   const p=current(brush,key,t,x-ox,y,z-oz,drift,speed)
   const first=a.length
   const yaw=baseYaw+.19*sin(t*.21+key),pitch=b+.115*sin(t*.27+key*2)
   const pin=s.inspect?.site?.cell
   if(pin&&pin.key===key&&pin.x===x&&pin.z===z)quality=2
   organism(brush,kind,p,r,key,yaw,pitch,t,quality)
   if(address)address(first,{kind,x,y,z,r,key,drift,a:baseYaw,b},quality)
 }
 if(hypot(X,Z-10)<74){
   const hero=rng(lotSeed(seed,0,0,151))
   // Different seeds vary the composition itself, in addition to pigment,
   // valve ribs and the surrounding ecology. A separate stream is essential:
   // a density adjustment must not reroll the survivors.
   const plan=rng(lotSeed(seed,0,0,815))
   const mirrored=seed!==6739&&plan()<.5?-1:1
   const shift=seed===6739?0:1
   const leading=[0,2,3,0,2,1][floor(6*plan())]
   let j=0
   for(const [kind,x,y,z,r,baseYaw,b] of [
     [0,-1.57,5.52,9.72,2.08,.17,1.16],
     [2,2.69,4.48,8.69,.97,-.56,.67],
     [1,4.04,7.03,12.12,1.58,-1.32,.98],
     [3,-5.56,4.07,11.79,1.34,-1.30,2.12],
     [4,.78,7.29,8.53,.95,-1.38,1.37],
     [5,-.13,3.77,6.49,.245,1.37,1.63],
     [1,-1.06,2.77,8.12,.86,1.23,1.11],
     [5,1.26,5.84,10.2,.39,2.58,.8],
     [4,5.17,4.41,11.03,1.23,1.6,.73],
     [1,-3.51,7.41,8.45,.92,1.3,-1.41]
   ]){
     const k=hero(),size=r*(.925+.15*hero())
     const id=j++
     const family=shift===0?kind:id===0?leading:id===1?(leading===2?0:2):plan()<.56?kind:floor(plan()*6)
     const px=mirrored*(x+(plan()-.5)*shift*.74)
     const py=y+(plan()-.5)*shift*.76
     const angle=mirrored*(baseYaw+shift*(plan()-.5)*1.32)
     const pitch=b+shift*(plan()-.5)*.72
     if(id>1&&k>amount||a.length>4920)continue
     const q=hypot(px-X,z-Z,py-cy)
     const factor=id===0&&family===2?.77:1
     show(family,px,py,z,size*factor,angle,pitch,k,.24+.19*k,q<18?2:q<30?1:0)
   }
 }
 const cells=[]
 for(let i=floor(X/9)-7;i<=floor(X/9)+7;i++)for(let j=floor(Z/9)-7;j<=floor(Z/9)+7;j++){
   const key=lotSeed(seed,i,j,580),r=rng(key)
   const x=(i+.1+.8*r())*9,z=(j+.1+.8*r())*9
   if(hypot(x,z-5)<13)continue
   for(let n=0;n<2;n++){
     const y=2.84+r()*14+n*12
     const d=hypot(x-X,z-Z,y-cy)
     const k=r(),kind=floor(6*r()),radius=.46+r()**2*1.93
     const a=r()*tau,b=r()*PI
     if(d>60||k>amount)continue
     cells.push({kind,x,y,z,radius,k,d,a,b})
   }
 }
 cells.sort((p,q)=>p.d-q.d)
 for(const c of cells){
   if(a.length>4430)break
   const {kind,x,y,z,radius,k,d}=c
   show(kind,x,y,z,radius,c.a,c.b,k,min(2.3,.41+y*.092),d<12?2:d<24?1:0)
 }
 // A separate, slowly circulating population of luminous detritus. The
 // radii, velocities and positions are independent of the rendering rate.
 for(let i=floor(X/6)-3;i<=floor(X/6)+3;i++)for(let j=floor(Z/6)-3;j<=floor(Z/6)+3;j++){
   const r=rng(lotSeed(seed,i,j,609))
   for(let n=0;n<18;n++){
     const x=(i+r())*6,y=.38+r()*17,z=(j+r())*6,k=r()
     const radius=.005+k**6*.027
     if(k>amount||a.length>=5560)continue
     const p=current(brush,k,t,x-ox,y,z-oz,1.07,.23+.14*k)
     brush.oval(p,radius,radius,radius,148,k)
     if(address)address(a.length-1,{kind:6,x,y,z,r:radius,key:k,drift:1.07,a:0,b:0},2)
   }
 }
 return a.slice(0,5600)
}

// The pick carries the winning leaf's absolute orbit and full part
// number. A stationary colony with a matching pigment cannot acquire
// the velocity of a nearby swimmer.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const families=['Centric diatom','Pennate diatom','Radiolarian','Ciliate','Algal chain','Green alga','Drifting detritus']
export function identify(s,hit){
 if(s.field!=='drop'||!hit.cell||!hit.actorRest)return null
 const cell={...hit.cell},rest=hit.actorRest.slice()
 const {axes}=cellFrame(s,{cell,rest})
 const v=axes.map(axis=>dot(hit.slice(6,9),axis)/dot(axis,axis))
 const length=hypot(...v)||1
 return {cell,rest,restNormal:v.map(x=>x/length),kind:cell.kind}
}
function bodyFrame(q){
 const a=q[7],b=q[8],c=q[15],d=q[14]
 return {axes:[[a,0,-b],[b*d,c,a*d],[b*c,-d,a*c]],origin:q.slice(0,3)}
}
function anatomy(s,cell){
 const {kind,x,y,z,r,key,drift,a,b}=cell,t=s.time
 const p=current(null,key,t,x-(s.ox||0),y,z-(s.oz||0),drift,kind===6?.23+.14*key:.15+key*.17)
 if(kind===6)return [[...p,9,r,r,r,1,0,key,148,0,0,0,0,1]]
 const list=[]
 organism(pen(list),kind,p,r,key,a+.19*sin(t*.21+key),b+.115*sin(t*.27+key*2),t,2)
 return list
}
export function cellFrame(s,{cell,rest}){
 if(s.wildlife===0)return null
 const body=anatomy(s,cell)[cell.part],base=anatomy({time:0},cell)[cell.part]
 if(!body||!base)return null
 const {axes,origin}=bodyFrame(body)
 const point=axes.reduce((p,a,i)=>plus(p,a,rest[i]*body[4+i]/base[4+i]),origin)
 // Covectors bring the point and the surface normal back to the
 // undeformed chart. A flexible link can shorten as well as turn.
 return {point,axes:axes.map((axis,i)=>axis.map(x=>x*base[4+i]/body[4+i]))}
}
