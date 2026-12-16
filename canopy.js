// Tree local axes: +Y along each branch, X/Z along its cross section.
// The existing oriented-ellipsoid BVH bounds also bound tapered wood and leaf
// volumes. The ray kernel resolves individual leaves *inside* each volume.
import {onWalk} from './seasons.js?v=e18846b59080'
import {lotSeed} from './architecture.js?v=e18846b59080'
import {inside} from './mapdata.js?v=e18846b59080'
import {rng} from './world.js?v=e18846b59080'
const {PI,sin,cos,atan2,abs,min,max,hypot,round,floor}=Math
const smooth=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
// A climatological approximation, not an observed weather record. Opposite
// hemispheres differ by half a year. Days are continuous across leap years.
// 0 maple, 1 birch, 2 evergreen conifer, 3 flowering cherry, 4 desert scrub.
export function phenology(date,lat=45,species=0,variation=.5){
 const y=Number(date?.slice(0,4))||2026,from=Date.UTC(y,0,1),to=Date.UTC(y+1,0,1)
 const t=Date.parse((date||'2026-06-14')+'T00:00Z')
 const day=1+365*((Number.isFinite(t)?(t-from)/(to-from):.45)+(lat<0?.5:0))%365
 const climate=smooth(19,37,abs(lat)),offset=min(32,max(-19,(abs(lat)-45)*1.51))
 const local=(variation-.5)*16
 const onset=103+offset+local+(species===3?-7:species===1?3:0)
 const senescence=270-offset+local+(species===3?7:species===1?-6:0)
 const bud=smooth(onset-6,onset+18,day)
 const bloom=smooth(onset-16,onset-3,day)*(1-smooth(onset-3,onset+11,day))
 const fall=smooth(senescence-12,senescence+24,day)
 const drop=smooth(senescence+9,senescence+51,day)
 const leaf=species===2?.86+.14*bud*(1-drop):species===4?.68+.28*bud*(1-drop):1-climate*(1-bud*(1-drop))
 return {day,bud,leaf,bloom:bloom*climate,fall:species===2||species===4?0:fall*climate,drop:drop*climate}
}

// A separate seed per branch order preserves the trunk, scaffold and crown
// locations through changes to season, shading, tessellation and viewport.
export function growTree({x,z,h,key,species},date,lat,tier){
 const out=[],pine=species===2,scrub=species===4,birch=species===1
 const base=rng(key),variation=base(),phase=base()*2*PI
 const {day,leaf,bloom,bud,fall,drop}=phenology(date,lat,species,variation)
 const bark=birch?128:pine?127:126
 const girth=h*(pine?.014:birch?.014:.022)*(.91+.24*base())
 const width=h*(pine?.174:birch?.248:scrub?.64:.369)*(.88+.16*base())
 const lean=base()*PI*2,drift=h*(pine?.021:.058)*base()
 function axis(start,end,radius,ratio){
   const dx=end[0]-start[0],dy=end[1]-start[1],dz=end[2]-start[2]
   const length=hypot(dx,dy,dz),horizontal=hypot(dx,dz)
   if(length<.001)return
   const angle=atan2(dx,dz)
   out.push([(start[0]+end[0])/2,(start[1]+end[1])/2,(start[2]+end[2])/2,9,
     radius,length*.515+radius*.16,radius,cos(angle),sin(angle),variation,bark,ratio,0,0,horizontal/length,dy/length])
 }
 const plus=(p,a,l,y)=>[p[0]+l*sin(a),p[1]+y,p[2]+l*cos(a)]
 const spine=f=>{
   const sway=h*(pine?.003:.017)*sin(6.82*f+phase)*sin(f*PI)
   return plus(plus([x,h*f,z],lean,drift*f*f,0),lean+1.2,sway,0)
 }
 function tuft(center,rx,ry,rz,a,tilt,k,kind=species,amount=leaf){
   // Dormant buds occupy the end of a twig. The branch stream is independent
   // of the leaf population so the trees don't regrow at a date boundary.
   const flush=kind===3&&bloom>.15&&k>bloom*.4
   const density=max(amount,flush?bloom*.69:0)
   const tint=flush?.959:pine?.16+.12*(1-bud*(1-drop)):.232-.19*(1-bud)+.611*fall
   const scale=.69+.31*smooth(0,.63,density)
   if(density<=.006||density<.4*k*k)return
   out.push([...center,9,rx*scale,ry*scale,rz*scale,cos(a),sin(a),k,120+kind,
      round(100*density)+tint,0,0,sin(tilt),cos(tilt)])
 }
 if(tier===0){
   if(!scrub)axis(spine(0),spine(.81),girth,.26)
   if(!scrub&&leaf<.2){
     for(let j=0;j<2;j++)axis(spine(.35),plus(spine(.72),phase+j*PI,width*.7,0),girth*.52,.035)
   }else if(pine){
     tuft(spine(.43),width,.25*h,width,phase,0,.83)
     tuft(spine(.747),width*.64,.26*h,width*.64,phase,0,.54)
   }else tuft(spine(scrub?.405:.65),width,h*(scrub?.415:.34),width,phase,0,variation)
   return out
 }
 if(tier>=3&&!scrub){
   // Buttress roots join a flared collar below ground level.
   for(let i=0;i<6;i++){
     const a=phase+i*1.047+.31*base()
     const elbow=plus(spine(.001),a,girth*1.8,0)
     axis(spine(.022+.025*base()),elbow,girth*.643,.51)
     axis(elbow,plus(spine(-.007),a+.22,girth*(3.1+base()*3),0),girth*.358,.084)
   }
 }
 if(tier===1){
   axis(spine(0),spine(.9),girth,.14)
 }else{
   const count=pine?4:6
   for(let j=0;j<count;j++){
     const P=j/count,Q=(j+1)/count
     axis(spine(.933*P),spine(.933*Q),girth*(1-.88*P),max(.1,(1-.88*Q)/(1-.88*P)))
   }
 }
 const count=tier===1?(pine?6:5):(pine?23:birch?13:11)
 for(let j=0;j<count;j++){
   const r=rng(lotSeed(key,j,9,314)),t=(j+.28*r())/count
   const start=pine?.196:birch?.327:scrub?.09:.286
   const f=start+(.875-start)*t,root=spine(f)
   const a=phase+j*2.399963+(r()-.5)*.42
   const stretch=width*(.77+.2*r())*(pine?1-.79*t:scrub?1-.52*t:.91+.16*sin(5*t)-.39*t)
   const rise=pine?(.039-.094*r()+.081*t)*h:h*(.162+.186*r())*(1-.72*t)
   const elbow=plus(root,a-.15,stretch*.47,rise*(.31+.163*sin(phase+j*14.5))+stretch*.049)
   const tip=plus(elbow,a+.124+.33*cos(phase+2*j),stretch*.53,root[1]+rise-elbow[1])
   const radius=girth*(pine?.21:.46)*(.7+.43*r())*(1-.57*t)
   if(tier>=2){
     axis(root,elbow,radius,.69)
     axis(elbow,tip,.71*radius,.13)
   }else axis(root,tip,radius,.12)
   const w=width*(tier===1?.78:pine?.40:.388)*(pine?1-.65*t:1-.28*t)
   const u=r()
   if(tier<3){
     const center=tier===1?elbow:pine?plus(elbow,a,.115*stretch,0):tip
     tuft(center,w,w*(pine?.51:1.05),w*(pine?1.64:1.16),a,pine?-.13:.24,u)
     continue
   }
   // Each extension bifurcates. Fan-like conifer sprays hang below their
   // parent while broadleaf shoots grow toward the top of the crown.
   for(let i=0;i<4;i++){
     const lateral=i%2?-1:1,at=i>=2?tip:elbow
     const dir=a+lateral*(i>=2?.77:1.32)+.45*(r()-.5)
     const ray=w*(.51+.36*r()),lift=w*(pine?-.26+.34*r():.32+.57*r())
     const target=plus(at,dir,ray,lift)
     axis(at,target,radius*(i>=2?.24:.4),.12)
     const spread=(.59+.37*r())*w
     const k=r()
     tuft(target,spread*.81,spread*(pine?.48:1.03),spread*1.27,dir,pine?.43:-.29,k)
     if(tier>=4){
       for(const side of [-1,1]){
         const tip=plus(target,dir+side*.72,spread*.76,spread*(pine?-.23:.57))
         axis(target,tip,radius*.119,.26)
         if(!pine){
           // Split the last leaf-bearing shoot into a short terminal pair.
           const a1=dir+side*.72+.86*cos(i+j*1.45)
           axis(tip,plus(tip,a1,spread*.32,spread*.31),radius*.045,.089)
           axis(tip,plus(tip,a1-.93,spread*.25,spread*.42),radius*.04,.093)
         }
         tuft(tip,spread*.42,spread*.4,spread*.55,dir+side*.72,pine?.19:-.4,.5+.5*k)
       }
     }
   }
 }
 tuft(spine(.912),width*.35,h*.121,width*.35,phase,0,.58)
 const litter=drop*(1-smooth(315,366,day))
 if(tier>=3&&!pine&&!scrub&&litter>0){
   // A shallow, porous litter layer. Avoid creating more geometry than a
   // fully leafed tree would use.
   for(let i=0;i<7;i++){
     const a=phase+i*.898
     const p=plus([x,.025,z],a,width*.54,0)
     tuft(p,width*.43,.021,width*.34,a,0,.05+.03*i,5,litter)
   }
 }
 return out
}

// Reject candidates before the BVH build. Spatial bounds avoid doing polygon
// tests on every building for every sapling.
function outlines(data){
 return data.map(([,p])=>{
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let i=0;i<p.length;i+=2){x=min(x,p[i]);z=min(z,p[i+1]);X=max(X,p[i]);Z=max(Z,p[i+1])}
   return {x,z,X,Z,p}
 })
}
function covered(polygons,x,z){
 return polygons.some(o=>x>=o.x&&x<=o.X&&z>=o.z&&z<=o.Z&&inside(x,z,o.p))
}
export function plantCanopy(A,g,s,view,paths,limit,stats){
 if(g.field==='orbit'||g.gates)return
 const aerial=view.altitude>=32&&!g.field
 const candidates=[],lake=g.field==='alpine',arid=g.field==='canyon',ox=g.ox||0,oz=g.oz||0
 const lat=g.lat??45,water=outlines(g.water),buildings=outlines(g.buildings)
 const seen=new Set()
 function add(x,z,h,species){
   if(h<.1||hypot(x,z)>288||covered(water,x,z))return
   if(s.key==='seattle'&&s.continuum&&onWalk(x,z,3.4))return
   const key=lotSeed(s.seed,round((x+ox)*10),round((z+oz)*10),347)
   if(seen.has(key))return
   seen.add(key)
   const d=hypot(x-view.x,z-view.z,max(0,(view.altitude||0)-.72*h))
   candidates.push({x,z,h,key,species,d})
 }
 if(lake){
   // A band of spruce follows the opposite shore. Use the same shoreline
   // harmonics and global coordinates as the lake boundary, with clearings
   // and variable setbacks rather than a uniform forest wall.
   for(let j=-73;j<=73;j++){
     const r=rng(lotSeed(s.seed,j,5,471)),a=PI+.022*(j+.62*r())
     if(r()<.071+.175*sin(j*.233))continue
     const setback=2.6+r()*7.1
     const x=(199+setback)*sin(a)+7*sin(7*a),z=137-(133+setback)*cos(a)+5*sin(4*a)
     add(x-ox,z-oz,9+12*r()+3.1*cos(j*.53),r()>.18?2:1)
   }
   // A mixed stand framing the original inlet, with an open path to shore.
   for(const [x,z,h,k] of [[-5.8,1.15,8.6,0],[8.9,2.6,10,1],[-12.1,-1.4,12.8,2],[-12.7,-8.3,6.7,3],[13,-3,15,2]])add(x-ox,z-oz,h,k)
 }
 for(const [x,z,h,v] of g.trees||[])add(x,z,h,arid?4:v<.76?2:v<.92?1:0)
 if(!lake&&!arid){
   const furniture=A.filter(q=>q[3]===7&&q[1]-q[5]<1.7&&q[1]+q[5]>.12)
   const parks=outlines(g.green.filter(([k])=>k!=='sand'))
   function eligible(x,z,margin){
     if(covered(water,x,z)||covered(buildings,x,z))return false
     if(furniture.some(q=>{
       const dx=x-q[0],dz=z-q[2]
       return abs(dx*q[7]-dz*q[8])<q[4]+.41&&abs(dx*q[8]+dz*q[7])<q[6]+.41
     }))return false
     if(margin&&[1,-1].some(sign=>covered(buildings,x+sign*margin,z)||covered(buildings,x,z+sign*margin)))return false
     for(const path of paths)for(const t of path.tx){
       if(abs(x-t.x)>t.l+13||abs(z-t.z)>t.l+13)continue
       const dx=x-t.x,dz=z-t.z,along=min(t.l,max(0,dx*sin(t.a)+dz*cos(t.a)))
       if((dx-along*sin(t.a))**2+(dz-along*cos(t.a))**2<(path.w*.56+.47)**2)return false
     }
     return true
   }
   // Fixed local grid, stable on district changes. No synthetic forests at
   // unmapped overlooks (bare rock, glaciers and ocean can all be wild).
   if(parks.length)for(let i=round((view.x+ox)/9)-21;i<=round((view.x+ox)/9)+21;i++){
     for(let j=round((view.z+oz)/9)-21;j<=round((view.z+oz)/9)+21;j++){
       const r=rng(lotSeed(s.seed,i,j,611)),x=9*(i+.64*r())-ox,z=9*(j+.64*r())-oz
       if(!covered(parks,x,z)||!eligible(x,z,1.32))continue
       add(x,z,5.1+6.4*r(),r()<.28?2:r()<.4?1:r()<.26?3:0)
     }
   }
   for(const {tx,w} of paths)for(const {x,z,l,a,near,bridge} of tx){
     if(bridge||near>(aerial?276:129)||l<18||w<5||w>11.5)continue
     // Long grid roads are clipped by district boundaries. Anchor tree
     // positions to the global street axis, independent of the clip point.
     const phase=g.field&&l>470?round((x+ox)*sin(a)+(z+oz)*cos(a)):0
     for(let j=9+((-phase%22)+22)%22;j<l-6;j+=22){
       const dir=round((j+phase-9)/22)%2?1:-1,side=dir*(w*.56+.56)
       const X=x+sin(a)*j+cos(a)*side,Z=z+cos(a)*j-sin(a)*side
       const r=rng(lotSeed(s.seed,round(X+ox),round(Z+oz),917))
       if(r()>(s.region===2?.62:g.field?.46:.21)||hypot(X-view.x,Z-view.z)>(aerial?410:164)||!eligible(X,Z,1.26))continue
       add(X,Z,5.65+r()*2.95,r()<.5?1:r()<.55?0:3)
     }
   }
 }
 // Reserve at least a coarse silhouette for the rest of the stand, then
 // refine close crowns first. Never let trees displace structures or actors.
 const start=A.length,cap=min(limit,start+(lake?10200:7300))
 // Stable tier reservations use the maximum cost across the annual cycle,
 // so a neighbouring crown never gains branches as the next one turns bare.
 let budget=cap-start
 function cost(kind,tier){
   const pine=kind===2,n=pine?23:kind===1?13:11
   if(tier===0)return kind===4?1:3
   if(tier===1)return pine?14:12
   if(tier===2)return (pine?5:7)+3*n
   return (pine?17:26)+n*(tier===3?10:pine?26:42)
 }
 let count=0,wood=0,clusters=0,fine=0
 candidates.sort((a,b)=>a.d-b.d||a.key-b.key)
 for(const [index,tree] of candidates.entries()){
   if(budget<3)break
   const reserve=min(budget-3,3*(candidates.length-index-1))
   const px=view.pixels*tree.h/max(1,tree.d)
   // Quantized 48 m cells imply the nearest tree can be up to 34 m from
   // the cell centre. Refine every sufficiently tall candidate in this zone.
   let tier=tree.d<15&&px>295?4:tree.d<37&&px>120?3:tree.d<74&&px>63?2:(tree.d<112&&px>32||aerial&&px>18)?1:0
   while(tier>0&&cost(tree.species,tier)>budget-reserve)tier--
   const parts=growTree(tree,s.date,lat,tier)
   budget-=cost(tree.species,tier)
   if(tier>=3)fine++
   for(const part of parts){
     // Keep branch architecture invariant. Drought reduces the projected
     // density of broad leaves and advances their colour transition.
     if(g.hydro&&part[10]>=120&&part[10]<=124&&part[10]!==122){
       const stress=max(0,1-2.5*g.hydro.moisture)
       const density=floor(part[11]),tint=part[11]-density
       part[11]=max(1,round(density*(1-.26*stress)))+min(.99,tint+.12*stress)
     }
     A.push(part);if(part[10]>=126)wood++;else clusters++
   }
   count++
 }
 Object.assign(stats,{trees:count,wood,clusters,fineTrees:fine})
}
