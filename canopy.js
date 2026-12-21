// Tree local axes: +Y along each branch, X/Z along its cross section.
// The existing oriented-ellipsoid BVH bounds also bound tapered wood and leaf
// volumes. The ray kernel resolves individual leaves *inside* each volume.
import {heightAt} from './ground.js?v=5e3975753feb'
import {settlement,coverAt} from './land-cover.js?v=5e3975753feb'
import {onWalk} from './seasons.js?v=5e3975753feb'
import {lotSeed} from './architecture.js?v=5e3975753feb'
import {inside} from './mapdata.js?v=5e3975753feb'
import {rng} from './world.js?v=5e3975753feb'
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

const boughs=kind=>kind===2?23:kind===1?13:11
const stride=kind=>kind===2?4:3
// A separate seed per branch order preserves the trunk, scaffold and crown
// locations through changes to season, shading, tessellation and viewport.
export function growTree({x,z,h,key,species,street=false},date,lat,tier){
 const out=[],pine=species===2,scrub=species===4,birch=species===1,cherry=species===3
 const base=rng(key),variation=base(),phase=base()*2*PI
 const {day,leaf,bloom,bud,fall,drop}=phenology(date,lat,species,variation)
 const bark=birch?128:pine?127:126
 const girth=h*(pine?.014:birch?.014:.022)*(.91+.24*base())
 const width=h*(pine?.187:birch?.223:scrub?.83:cherry?.412:.369)*(.78+.36*base())*(street?.82:1)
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
 // Use the same tapered shaft and attachment points even at the coarsest
 // resolution. A hit on bark must survive rebuilding at macro distance.
 const spine=f=>plus([x,h*f,z],lean,drift*f,0)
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
 // Sage and creosote form separate shoots at the root collar. A mature
 // plant never acquires the vertical bole or hemispherical crown of a tree.
 if(scrub){
   tuft(spine(.415),width*.8,h*.36,width*.67,phase,-.15,variation,species,.64*leaf)
   if(!tier)return out
   const n=tier===1?4:7
   for(let j=0;j<n;j++){
     const r=rng(lotSeed(key,j,8,716)),a=phase+j*2.399963
     const length=width*(.31+.62*r()),height=h*(.45+.44*r())*(1-.23*length/width)
     const heel=plus([x,0,z],a,.1*length,0)
     const fork=plus(heel,a,.49*length,.43*height)
     axis(heel,fork,.017*h,.47)
     for(const sign of tier>1?[1,-1]:[1]){
       const dir=a+sign*(.34+.52*r()),twig=plus(fork,dir,.44*length,height*(.36+.32*r()))
       axis(fork,twig,.008*h,.18)
       const w=width*.29*(.75+.36*r()),k=r()
       // The first shoot carries the permanent inner spray above.
       if(j||sign===-1)tuft(twig,w*.81,w*.86,w*1.34,dir,-.34,k)
       if(tier>=3){
         const elbow=plus(twig,dir-.94,w*.52,w*.81)
         axis(twig,elbow,.0036*h,.24)
         tuft(elbow,.46*w,.53*w,.55*w,dir,.18,rng(lotSeed(key,j,sign,91))())
       }
     }
   }
   return out
 }
 axis(spine(0),spine(.933),girth,.12)
 // Keep the same porous interior when refining a distant crown. Removing
 // its volumes would also remove the leaves originally under the cursor.
 if(pine){
   tuft(spine(.41),width*.99,.295*h,width*.87,phase,-.07,.24+.65*variation,species,.67*leaf)
   tuft(spine(.706),width*.59,.303*h,width*.55,phase,.034,.81-.54*variation,species,.72*leaf)
 }else{
   if(leaf>=.2){
     const y=street?.71:.65,depth=h*(street?.28:.33),slope=.1+.37*variation
     tuft(plus(spine(y),phase,width*.23,depth*.15),width*.81,depth*.94,width*.67,phase,slope,variation,species,.46*leaf)
     tuft(plus(spine(y),phase+PI,width*.49,-depth*.13),width*.63,depth*.69,width*.57,phase,-.56+.26*variation,1-variation,species,.49*leaf)
   }
   if(tier||leaf<.2)for(let j=0;j<2;j++){
     axis(spine(street?.4:.35),plus(spine(.72),phase+j*PI,width*.63,0),girth*.51,.035)
   }
 }
 if(!tier)return out
 if(tier>=2)axis(spine(-.006),spine(.046),girth*1.4,.67)
 if(tier>=3){
   // Buttress roots join a flared collar below ground level.
   for(let i=0;i<6;i++){
     const a=phase+i*1.047+.31*base()
     const elbow=plus(spine(.001),a,girth*1.8,0)
     axis(spine(.022+.025*base()),elbow,girth*.643,.51)
     axis(elbow,plus(spine(-.007),a+.22,girth*(3.1+base()*3),0),girth*.358,.084)
   }
 }
 // Subsample the final spiral instead of generating a smaller, different one.
 const count=boughs(species)
 for(let j=0;j<count;j+=tier===1?stride(species):1){
   const r=rng(lotSeed(key,j,9,314)),t=(j+.28*r())/count
   // Lift the first street bough over the pavement. Wild cherries fork
   // lower, birches keep a narrow central leader with drooping side shoots.
   const start=street?max(.365,2.58/h):pine?.183:birch?.327:cherry?.241:.286
   const f=start+(.875-start)*t,root=spine(f)
   // An independent bud stream varies internodes without changing leaf
   // density or moving the scaffold as the seasons turn.
   const budRng=rng(lotSeed(key,j,10,621))
   const a=phase+j*2.399963+(r()-.5)*.78
   const light=1+.19*cos(a-lean)*sin(2.9*t)+.12*sin(3*a+phase)
   const stretch=width*(.77+.2*r())*(pine?1-.79*t:.91+.16*sin(5*t)-.39*t)*light
   const rise=pine?(.039-.094*r()+.081*t)*h:h*(.162+.186*r())*(1-.72*t)*(birch?1.18:cherry?1.09:1)
   const sag=pine?-.22:birch?.36:cherry?.19:.049
   const elbow=plus(root,a-.15,stretch*.47,rise*(.31+.163*sin(phase+j*14.5))+stretch*sag)
   const tip=plus(elbow,a+.124+.33*cos(phase+2*j),stretch*.53,root[1]+rise-elbow[1])
   const radius=girth*(pine?.21:.46)*(.7+.43*r())*(1-.57*t)
   axis(root,elbow,radius,.69)
   if(tier>=2||!pine)axis(elbow,tip,.71*radius,.13)
   // Shorter outer sprays leave space for sky and avoid repeatedly
   // traversing overlapping blades now that the inner canopy persists.
   const w=width*(pine?.386:.351)*(pine?1-.65*t:1-.28*t)
   const u=r()
   const center=pine?plus(elbow,a,.115*stretch,0):tip
   tuft(center,w,w*(pine?.65:birch?1.43:1.05),w*(pine?1.54:1.16),a,pine?-.13:.24,u)
   if(tier<3)continue
   // Each extension bifurcates. Fan-like conifer sprays hang below their
   // parent while broadleaf shoots grow toward the top of the crown.
   for(let i=0;i<4;i++){
     const lateral=i%2?-1:1
     const from=i>=2?elbow:root,to=i>=2?tip:elbow
     const attachment=i%2?1:.54+.33*budRng()
     const at=from.map((v,k)=>v+(to[k]-v)*attachment)
     const dir=a+lateral*(i>=2?.77:1.32)+.45*(r()-.5)
     const ray=w*(.51+.36*r()),lift=w*(pine?-.26+.34*r():birch&&i>=2?-.56-.31*r():.32+.57*r())
     const target=plus(at,dir,ray,lift)
     axis(at,target,radius*(i>=2?.24:.4),.12)
     const spread=(.59+.37*r())*w
     const k=r()
     const hanging=birch&&i>=2
     tuft(target,spread*.81,spread*(pine?.55:hanging?1.43:1.03),spread*1.27,dir,pine?.43:hanging?.28:-.29,k)
     if(tier>=4){
       const forkRng=rng(lotSeed(key,j,i,412))
       for(const side of [-1,1]){
         const fork=dir+side*(.39+.66*forkRng())
         const span=spread*(.72+.52*forkRng())
         const tip=plus(target,fork,span*(hanging?.42:.76),span*(pine?-.23:hanging?-1.09:.57))
         axis(target,tip,radius*.119,.26)
         if(!pine){
           // Split the last leaf-bearing shoot into a short terminal pair.
           const a1=fork+.86*cos(i+j*1.45)
           axis(tip,plus(tip,a1,spread*.32,spread*(hanging?-.38:.31)),radius*.045,.089)
           axis(tip,plus(tip,a1-.93,spread*.25,spread*(hanging?-.52:.42)),radius*.04,.093)
         }
         tuft(tip,span*.42,span*.4,span*.55,fork,pine?.19:-.4,.5+.5*k)
       }
     }
   }
 }
 if(pine)tuft(spine(.852),width*.232,h*.135,width*.219,phase,0,.58)
 else tuft(spine(.912),width*.35,h*.121,width*.35,phase,0,.58)
 const litter=drop*(1-smooth(315,366,day))
 if(tier>=3&&!pine&&litter>0){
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
 if(g.field==='orbit'||g.gates||g.biome==='sea'||g.ground?.code===4)return
 const aerial=view.altitude>=32&&!g.field
 const candidates=[],lake=g.field==='alpine',arid=g.field==='canyon'||g.biome==='arid',ox=g.ox||0,oz=g.oz||0
 const lat=g.lat??45,water=outlines(g.water),buildings=outlines(g.buildings)
 const seen=new Set()
 function add(x,z,h,species,street=false){
   if(h<.1||hypot(x,z)>288||covered(water,x,z))return
   if(s.key==='seattle'&&onWalk(x,z,3.4))return
   const key=lotSeed(s.seed,round((x+ox)*10),round((z+oz)*10),347)
   if(seen.has(key))return
   seen.add(key)
   const d=hypot(x-view.x,z-view.z,max(0,(view.altitude||0)-.72*h))
   candidates.push({x,z,h,key,species,d,street})
 }
 if(lake){
   // A band of spruce follows the opposite shore. Use the same shoreline
   // harmonics and global coordinates as the lake boundary, with clearings
   // and variable setbacks rather than a uniform forest wall.
   for(let j=-51;j<=51;j++){
     const r=rng(lotSeed(s.seed,j,5,471)),center=PI+.031*(j+.66*r())
     if(r()<.069+.152*sin(j*.273))continue
     const stand=14+10*r()+4.5*cos(j*.46),birch=r()<.136,count=2+floor(3*r())
     for(let i=0;i<count;i++){
       // Young saplings colonise the open front. The tallest mature
       // cohorts stand behind them, including clumps of pioneer birches.
       const a=center+.031*(r()-.5),setback=2.4+3.4*i+2.65*r()
       const x=(199+setback)*sin(a)+7*sin(7*a),z=137-(133+setback)*cos(a)+5*sin(4*a)
       const h=stand*(i?.71+.48*r():.24+.34*r())
       add(x-ox,z-oz,h,birch||r()<.041?1:2)
     }
   }
   // A mixed stand framing the original inlet, with an open path to shore.
   for(const [x,z,h,k] of [[-5.8,1.15,8.6,0],[8.9,2.6,10,1],[-12.1,-1.4,12.8,2],[-12.7,-8.3,6.7,3],[13,-3,15,2]])add(x-ox,z-oz,h,k)
 }
 for(const [x,z,h,v,species] of g.trees||[])add(x,z,h,species??(arid?4:v<.76?2:v<.92?1:0))
 if(arid&&!g.ground){
   // Dry washes support scatterings of low shrubs and widely separated
   // nurse plants. A fixed grid keeps their root systems on the same land.
   const cx=round((view.x+ox)/13),cz=round((view.z+oz)/13)
   for(let i=cx-9;i<=cx+9;i++)for(let j=cz-9;j<=cz+9;j++){
     const r=rng(lotSeed(s.seed,i,j,630)),x=13*(i+r()),z=13*(j+r())
     const riparian=water.length&&[5,-5].some(dx=>covered(water,x+dx-ox,z-oz))
     const exposed=r()<.58+.23*sin(.064*x+.83*sin(.17*z))
     if(!riparian&&exposed)continue
     const n=2+floor(r()*3)+(riparian?3:0)
     for(let m=0;m<n;m++){
       const angle=r()*2*PI,reach=m?1.2+3.4*r():0
       const u=x+reach*cos(angle),v=z+reach*sin(angle)
       const h=(.34+r()**2*(m?.71:1.57))*(riparian?1.35:1)
       if(hypot(u,v)>4.5)add(u-ox,v-oz,h,4)
     }
   }
 }
 if(!lake&&!arid&&!g.synthetic){
   // Low door mats (968) reserve the same clear approach as a tall prop.
   const furniture=A.filter(q=>q[3]===7&&q[1]-q[5]<1.7&&(q[1]+q[5]>.12||q[11]===968))
   const parks=g.ground?[]:outlines(g.green.filter(([k])=>k!=='sand'))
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
   for(const {tx,w} of paths)for(const {x,z,l,a,bridge} of tx){
     if(bridge||l<18||w<5||w>17)continue
     const along=min(l,max(0,(view.x-x)*sin(a)+(view.z-z)*cos(a)))
     if(hypot(view.x-x-along*sin(a),view.z-z-along*cos(a))>(aerial?276:129))continue
     // Long grid roads are clipped by district boundaries. Anchor tree
     // positions to the global street axis, independent of the clip point.
     const phase=g.field?round((x+ox)*sin(a)+(z+oz)*cos(a)):0
     const pitch=w>=8?14:18
     for(let j=8+((-phase%pitch)+pitch)%pitch;j<l-6;j+=pitch){
       const dir=round((j+phase-8)/pitch)%2?1:-1,side=dir*(w*.56+.76)
       const X=x+sin(a)*j+cos(a)*side,Z=z+cos(a)*j-sin(a)*side
       if(g.ground&&(settlement(g,X,Z)<=.2||coverAt(g,X,Z)))continue
       const r=rng(lotSeed(s.seed,round(X+ox),round(Z+oz),917))
       if(r()>(s.region===2?.74:g.field?.59:.43)||hypot(X-view.x,Z-view.z)>(aerial?410:164)||!eligible(X,Z,1.38))continue
       // Related species down a block, individually seeded branching.
       const family=lotSeed(s.seed,floor((X+ox)/92),floor((Z+oz)/92),291)%7
       add(X,Z,5.65+r()*2.95,family<3?1:family<6?0:3,true)
     }
   }
 }
 // Reserve the maximum cost over the year. Bare trees never free up extra
 // branches for their neighbours and trees never displace actors or buildings.
 let budget=min(limit-A.length,lake?10200:7300)
 function cost(kind,tier){
   if(tier<0)return 0
   if(kind===4)return [1,12,35,63,63][tier]
   if(tier===0)return 3
   const pine=kind===2,n=boughs(kind),core=pine?4:6
   if(tier===1)return core+(pine?2:3)*Math.ceil(n/stride(kind))
   if(tier===2)return core+1+3*n
   return core+13+(pine?0:7)+n*(tier===3?11:pine?27:43)
 }
 function refine(tree,level){
   for(let t=min(level,tree.level);t>tree.tier;t--){
     const extra=cost(tree.species,t)-cost(tree.species,tree.tier)
     if(extra<=budget){
       tree.tier=t
       budget-=extra
       break
     }
   }
 }
 // A picked tree may be on the other side of a clearing. Rank possible
 // matching stems against the surface hit, including terrain elevation.
 let subject=null,best=Infinity
 for(const tree of candidates){
   const {x,z,d,h,species}=tree,px=view.pixels*h/max(1,d)
   tree.tier=-1
   tree.level=d<15&&px>295?4:d<37&&px>120?3:d<74&&px>63?2:(d<112&&px>32||aerial&&px>18)?1:0
   if(species===4)tree.level=px>=66?3:px>=26?2:px>=10?1:0
   if(view.instance===tree.key){subject=tree;best=-1}
   if(view.nearest!==false&&view.inspect&&best>=0){
     const [X,Y,Z]=view.inspect,radial=hypot(x-X,z-Z)
     if(radial>.42+h*(species===4?1.4:species===2?.38:.77))continue
     const y=Y-heightAt(g.ground,x,z)
     if(y<-.4||y>h*1.35+.4)continue
     const score=hypot(radial,max(0,y-h))
     if(score<best){subject=tree;best=score}
   }
 }
 candidates.sort((a,b)=>a.d-b.d||a.key-b.key)
 if(subject){
   subject.level=4
   refine(subject,4)
 }
 // A camera can be 34 m from its quantised cell centre. Fill the whole
 // walkable neighbourhood before spending the budget on terminal twigs.
 for(const tree of candidates)refine(tree,0)
 for(const tree of candidates)if(tree.d<74)refine(tree,1)
 for(const tree of candidates)if(tree.d<35)refine(tree,2)
 for(const tree of candidates)if(tree.d<20)refine(tree,3)
 for(const tree of candidates)refine(tree,4)
 let count=0,wood=0,clusters=0,fine=0
 for(const tree of candidates){
   const {tier}=tree
   if(tier<0)continue
   const parts=growTree(tree,s.date,lat,tier)
   // Translate every part by the height of its root. Sampling each twig
   // independently would shear a crown across even a modest gradient.
   const lift=g.ground?heightAt(g.ground,tree.x,tree.z):0
   if(tier>=3)fine++
   for(const part of parts){
     // Keep branch architecture invariant. Drought reduces the projected
     // density of broad leaves and advances their colour transition.
     if(g.hydro&&part[10]>=120&&part[10]<=124&&part[10]!==122){
       const stress=max(0,1-2.5*g.hydro.moisture)
       const density=floor(part[11]),tint=part[11]-density
       part[11]=max(1,round(density*(1-.26*stress)))+min(.99,tint+.12*stress)
     }
     if(lift)part[1]+=lift
     part.instance=tree.key
     A.push(part);if(part[10]>=126)wood++;else clusters++
   }
   count++
 }
 Object.assign(stats,{trees:count,wood,clusters,fineTrees:fine})
}
