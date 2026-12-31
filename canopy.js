// Tree local axes: +Y along each branch, X/Z along its cross section.
// The existing oriented-ellipsoid BVH bounds also bound tapered wood and leaf
// volumes. The ray kernel resolves individual leaves *inside* each volume.
import {timberline} from './timberline.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {settlement,coverAt} from './land-cover.js?v=a24778a34563'
import {onWalk} from './seasons.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {openSight,sown} from './famous.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {datesOf} from './phenology.js?v=a24778a34563'
import {extents,inTheWay} from './solids.js?v=a24778a34563'
import {trunkOf,footOf} from './genus.js?v=a24778a34563'
import {dress,autumnOf} from './leaves.js?v=a24778a34563'
import {habitOf,cutBack,pollard} from './habits.js?v=a24778a34563'
const {PI,sin,cos,atan2,asin,abs,min,max,hypot,round,floor,sqrt}=Math
const smooth=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
// A climatological approximation, not an observed weather record. Opposite
// hemispheres differ by half a year. Days are continuous across leap years.
// lat is a latitude, or [latitude, longitude] where the longitude is known: the air of
// the place says when its trees come into leaf and turn (dist/phenology.js).
// 0 maple, 1 birch, 2 evergreen conifer, 3 flowering cherry, 4 desert scrub.
// late: how many days the autumn of its genus is behind the calendar (autumnOf in dist/leaves.js), or
// null where nobody knows the genus. A genus that is known turns when it was seen to, and the air of
// another year moves it as many days as the rest.
export function phenology(date,at=45,species=0,variation=.5,late=null){
 const [lat,lon]=typeof at==='number'?[at]:at
 const y=Number(date?.slice(0,4))||2026,from=Date.UTC(y,0,1),to=Date.UTC(y+1,0,1)
 const t=Date.parse((date||'2026-06-14')+'T00:00Z')
 const day=1+365*((Number.isFinite(t)?(t-from)/(to-from):.45)+(lat<0?.5:0))%365
 const climate=smooth(19,37,abs(lat)),when=climate>0?datesOf(species,lat,lon,y):null
 const local=(variation-.5)*16
 // A cherry is in full blossom three days before its leaves begin.
 const onset=min(170,when?species===3?when.bloom+3:when.leaf:103)+local
 const calendar=270-min(32,max(-19,(abs(lat)-45)*1.51))+(species===3?7:species===1?-6:0)
 const moved=when&&late!=null?when.turn-datesOf(species,lat,lon).turn:0
 const senescence=min(345,late==null?when?when.turn-6:270:calendar+late+(Number.isFinite(moved)?moved:0))+local
 const bud=smooth(onset-6,onset+18,day)
 const bloom=smooth(onset-16,onset-3,day)*(1-smooth(onset-3,onset+11,day))
 const fall=smooth(senescence-12,senescence+24,day)
 const drop=smooth(senescence+9,senescence+51,day)
 const leaf=species===2?.86+.14*bud*(1-drop):species===4?.68+.28*bud*(1-drop):1-climate*(1-bud*(1-drop))
 return {day,bud,leaf,bloom:bloom*climate,fall:species===2||species===4?0:fall*climate,drop:drop*climate}
}

// A separate seed per branch order preserves the trunk, scaffold and crown
// locations through changes to season, shading, tessellation and viewport.
// A mapped genus can have a wider crown than its habit, and other autumn leaves.
// `air` is a crown that was measured: its radius, how high it begins, and how
// many metres east and north of the trunk its middle is. How the genus
// branches is a row of dist/habits.js.
const golden=2.399963
// Each third limb is there from afar, of a conifer each seventh. The others come nearer by.
const stride=kind=>kind===2?7:3
const some=(row,kind)=>Math.ceil((row.limbs-2)/stride(kind))
// Reserve the maximum over the year for a tree of this kind at this distance.
export function solidsOf(row,kind,tier){
 if(tier<0)return 0
 if(kind===4)return [1,12,35,63,63][tier]
 if(!tier)return 3
 if(tier===1)return 10+3*some(row,kind)
 const near=5+3*row.limbs,many=row.limbs*row.side
 return tier===2?near:near+(kind===2?12:19)+(tier===3?2:10)*many
}
// Its genus, and what a measured crown says about it: a slim poplar, a plane that is cut back.
const rowOf=({h,species,genus='',air,trunk=0,wide=0})=>air&&cutBack(genus,trunk,air[0])?pollard:habitOf(genus,species,air?air[0]/h:wide)
export function growTree({x,z,h,key,species,singleCrown=false,lakeside=false,street=false,wide=1,turn=1,air=null,thin=false,genus='',trunk=0,habit},date,lat,tier){
 const out=[],pine=species===2,scrub=species===4,birch=species===1,cherry=species===3
 const base=rng(key),variation=base(),phase=base()*2*PI
 // Larch, dawn redwood and swamp cypress turn, and stand bare.
 const {day,leaf,bloom,bud,fall:late,drop}=phenology(date,lat,pine&&genus&&turn>.4?0:species,variation,autumnOf(genus)),fall=late*turn
 const bark=birch?128:pine?127:126
 const thick=.91+.24*base()
 let width=h*(pine?.187:birch?.223:scrub?.83:cherry?.412:.369)*(.78+.36*base())*(street?.82:1)*wide
 let lean=base()*PI*2,drift=h*(pine?.021:.058)*base(),aside=0
 if(air){
   const far=hypot(air[2],air[3])
   width=air[0]
   if(far>.3){lean=atan2(air[2],air[3]);drift=min(far/.72,.13*h);aside=min(.85*width,far-.72*drift)}
 }
 const half=trunk||trunkOf(h,species,genus)*thick
 const row=habit??rowOf({h,species,genus,air,trunk,wide:width/h})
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
 // At less than six returns per m² even large trees have unobserved
 // outer twigs. Allow up to half a one-metre cell of leafy margin.
 // Leave the measured centre, height and woody skeleton alone.
 const fringe=air&&thin?leaf*min(.5,.25*width):0
 const fullness=v=>.69+.31*smooth(0,.63,v)
 function tuft(center,rx,ry,rz,a,tilt,k,kind=species,amount=leaf){
   // Dormant buds occupy the end of a twig. The branch stream is independent
   // of the leaf population so the trees don't regrow at a date boundary.
   const flush=kind===3&&bloom>.15&&k>bloom*.4
   const density=max(amount,flush?bloom*.69:0)
   const tint=flush?.959:pine&&!(turn>.4&&genus)?.16+.12*(1-bud*(1-drop)):.232-.19*(1-bud)+.611*fall
   const scale=fullness(density)
   if(density<=.006||density<.4*k*k)return false
   if(fringe&&kind!==5){rx+=min(.5*rx,fringe);rz+=min(.5*rz,fringe)}
   out.push([...center,9,rx*scale,ry*scale,rz*scale,cos(a),sin(a),k,120+kind,
      min(99,round(100*density))+min(.99,tint),0,0,sin(tilt),cos(tilt)])
   return true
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
 const {lead,limbs,by,side,low,high,bend,crook,fork,flat,long,lift,hang,under,over,pipe,stout}=row,rad=PI/180
 // The crown: its foot, its top, and how wide it is between them. All that grows ends in it.
 const slim=lead>.9
 const foot=air?min(.8,max(air[1],min(2.2,.3*h))/h):street?min(.5,max(row.bole,(row.bole<.1?.7:lead<.1?1.8:2.4)/h)):row.bole
 const top=.985,tall=top-foot
 const reach=s=>{
   if(s<=0||s>=1)return 0
   const u=s<row.wide?1-s/row.wide:(s-row.wide)/(1-row.wide)
   const p=s<row.wide?under:over
   return (1-u**p)**(1/p)
 }
 const middle=s=>plus(spine(foot+tall*s),lean,aside,0)
 // How far out a point is: 1 on the outline.
 const out1=(p,grow=1)=>{
   const s=(p[1]/h-foot)/tall,r=reach(.5+(s-.5)/grow)
   if(!r)return 9
   const m=middle(s)
   // No crown is as round as a ball: its outline has two or three bulges.
   const dx=p[0]-m[0],dz=p[2]-m[2],way=atan2(dx,dz)
   return hypot(dx,dz)/(width*r*grow*(1+.08*sin(2*way+phase)+.07*sin(3*way+2.1*phase+4*s)))
 }
 // The trunk ends where it divides, and never pokes out of the leaves.
 const start=max(foot-.03-.1*(1-lead),min(foot,air?.12:foot),.02)
 let peak=.945
 while(peak>start+.14&&out1(spine(peak))>.8)peak-=.03
 // Even one that forks at once reaches into the leaves.
 const end=max(foot+.17*tall,start+(peak-start)*lead)
 const go=(p,a,t,l)=>plus(p,a,l*sin(t),l*cos(t))
 // The limbs. Where they leave and at which angle is in the row. They end at the outline.
 const scaffold=[]
 let load=0,crowned=0
 for(let j=0;j<limbs;j++){
   const r=rng(lotSeed(key,j,9,314)),first=j<2
   // The first two carry the crown on where the trunk ends. A trunk that does not end has them halfway up.
   const tier1=by>1?floor((j-2)/by)*by+.5*by:j-2+.5
   const t=first?slim?.2+.3*j:1:min(1,max(0,(tier1+(by>1?.12:.7)*(r()-.5))/(limbs-2)))
   const f=start+(end-start)*(slim?t*.97:first?.985:t*.95),root=spine(f)
   const a=first?phase+j*(slim?golden:PI)+.5*(r()-.5):by>1?phase+1+floor((j-2)/by)*(by===2?PI/2:.63)+((j-2)%by)*2*PI/by+.3*(r()-.5):phase+j*golden+.6*(r()-.5)
   const leave=(low+(high-low)*(slim?t:first?1:t))*(1+.24*(r()-.5))
   // A low limb sinks by its own weight, a high one hardly.
   const on=max(6,leave-bend*(bend<0?1-.8*t:1))*rad,step=.05*(width+tall*h)
   let far=0
   for(let i=1;i<30;i++)if(out1(go(root,a,on,i*step))<.86)far=i*step;else if(far)break
   let tip=go(root,a,on,far)
   if(far<2*step){
     const s=min(.9,max(.12,(f-foot)/tall+.1+.12*r()))
     tip=plus(middle(s),a,.8*width*reach(s),0)
   }
   const L=hypot(...tip.map((v,i)=>v-root[i])),q=crook*L*(r()<.5?-1:1)*(.6+.8*r())
   // It leaves at its angle, then steps aside or sinks to where it ends.
   let elbow=go(root,a,leave*rad,(first?.56:.47)*L)
   const past=out1(elbow);if(past>.95)for(let i=0;i<3;i+=2){const m=middle(max(.02,min(.98,(elbow[1]/h-foot)/tall)));elbow[i]=m[i]+(elbow[i]-m[i])*(past>8?.8:.92/past)}
   elbow=plus(elbow,a+PI/2,q,.35*abs(q))
   const w=(L*(first&&!slim?1.3:1))**2
   scaffold.push({j,t,f,a,root,elbow,tip,L,w,k:r()});load+=w
   if(first&&!slim)crowned=max(crowned,w)
 }
 // Leonardo's rule: what the trunk is below its crown, to the power `pipe`, is the sum over its limbs.
 // The trunk narrows evenly, so that what is left at its end is what its last limbs need.
 const left=slim?.05:1.15*(crowned/load)**(1/pipe),share=start/end
 const ratio=max(.05,left*(1-share)/(1-left*share)),girth=footOf(half,h,end,ratio,slim?.5:.97),at=f=>girth*(1-(1-ratio)*min(1,f/end))
 axis(spine(0),spine(end),girth,ratio)
 // From afar the crown is two bodies of leaves, a wide one and one that gives it its foot or its head.
 {
   const w=row.wide,much=pine?.69:.475,cone=w<.25,[a,b]=cone?[.55,.28]:w>.56?[.7,.2]:[.8,.26]
   for(const [lo,hi,turnTo,k] of [[hang>.3&&!air?min(0,(.1-foot)/tall):0,a,0,.2+.5*variation],[b,1,PI,.75-.5*variation]]){
     const low=turnTo===0,s=(lo+hi)/2,r=width/fullness(much)*(cone?[.98,.52][low?0:1]:(pine&&!slim?1-.22*flat:1)*max(.6,reach(s)))
     const o=slim||flat>.65?.05:.15,c=plus(middle(s),phase+turnTo,o*r,0)
     const size=[.95*r,h*tall*(hi-lo)/2/fullness(much),.89*r],way=phase+.6*turnTo,tilt=(slim?.04:.14)*(low?1:-1)*variation
     // Without leaves the same two bodies are the haze of a thousand twigs that nobody draws
     // one by one: two thirds of the sky come through. dist/leaves.js gives them their bark.
     if(leaf<.2&&!(cherry&&bloom>.15)){
       const haze=[...c,9,...size.map(v=>v*fullness(much)),cos(way),sin(way),k,120+species,max(1,round(20*much*(1-leaf))),0,0,sin(tilt),cos(tilt)]
       haze.twigs=true;out.push(haze)
     }else tuft(c,...size,way,tilt,k,species,much*leaf)
   }
 }
 if(!tier){
   if(singleCrown&&out.length===3){
     mergeCrown(out)
     if(lakeside){
       const cap=out[1]
       cap[4]*=1.24;cap[6]*=1.24
       cap[11]=max(cap[11],round(77*leaf)+cap[11]%1)
     }
   }
   return out
 }
 const seen=scaffold.map(q=>({...q,radius:min(.86*at(q.f),at(start)*(q.w/load/(slim?1.2:1))**(1/pipe))}))
 // What of a limb is left after so much of its length: its branches have taken their share.
 const rest=u=>(.14+.86*(1-u))**(1/pipe),knee=rest(.47)
 for(const q of seen){
   if(tier<2&&q.j>1&&(q.j-2)%stride(species))continue
   const {j,a,root,elbow,tip,L,radius,k}=q
   axis(root,elbow,radius,knee)
   const cut=row===pollard
   // Cut every few winters in the same place, a limb ends in a fist.
   if(cut){const near=root.map((v,i)=>elbow[i]+(v-elbow[i])*min(.3,2.4*radius/L));axis(elbow,near,1.5*radius,.62)}
   else axis(elbow,tip,radius*knee,rest(1)/knee)
   // Leaves sit where the shoots are. In winter the shoot itself is seen there.
   const dx=tip[0]-elbow[0],dy=tip[1]-elbow[1],dz=tip[2]-elbow[2],l=hypot(dx,dy,dz)||1,heading=atan2(dx,dz)
   const spray=(p,dir,way,along,across,thick,k,out=0,up=0)=>{
     const flatten=pine?1-.6*flat:1-.3*flat
     if(!tuft(plus(p,dir,out,up),across,across*flatten,along,dir,way,k))
       axis(p,plus(p,dir+(k-.5),along*cos(way)*.9,-along*sin(way)*.9),thick,.2)
   }
   const size=width*(slim?.3:.27)*(1.1-.2*q.t)*(.85+.3*k)
   spray(cut?elbow:tip,heading,-asin(max(-1,min(1,dy/l)))*.5,1.2*size,size,.3*radius*rest(1),k,cut?0:-.3*size,cut?.5*(tip[1]-elbow[1]):-.2*size)
   if(tier<3)continue
   // Branches, by turns on both sides of the limb.
   const r=rng(lotSeed(key,j,10,621)),inner=slim||pine?.12:.26,laterals=[]
   let sum=0
   for(let i=0;i<side;i++){
     const u=cut?.47:inner+(1-inner)*(i+.35+.5*r())/side,sign=i%2?1:-1
     const [from,to,v]=u<.47?[root,elbow,u/.47]:[elbow,tip,(u-.47)/.53],p=from.map((n,c)=>n+(to[c]-n)*v)
     let ux=to[0]-from[0],uy=to[1]-from[1],uz=to[2]-from[2];const n=hypot(ux,uy,uz)||1;ux/=n;uy/=n;uz/=n
     if(cut){ux*=.3;uz*=.3;uy=1}
     // Across the limb in the level, and across it upwards.
     const e=hypot(ux,uz)||1,sx=uz/e,sz=-ux/e,vx=-ux*uy/e,vy=e,vz=-uz*uy/e
     const roll=cut?i*golden+r():(1-flat)*((i>>1)*golden+1.9*(r()-.5))+(1-flat)*.5,phi=(fork*(.8+.4*r())+(cut?-8*(i%3):0))*rad
     const c=sign*cos(roll)*sin(phi),d=sin(roll)*sin(phi),g=cos(phi)
     let bx=g*ux+c*sx+d*vx,by1=g*uy+d*vy+.3*lift,bz=g*uz+c*sz+d*vz;const m=hypot(bx,by1,bz);bx/=m;by1/=m;bz/=m
     let len=cut?.8*hypot(tip[0]-root[0],tip[1]-root[1],tip[2]-root[2])*(.6+.5*r()):long*L*(1.08-.55*u)*(.7+.6*r())
     let goal
     for(let c=0;c<7;c++){goal=[p[0]+bx*len,p[1]+by1*len,p[2]+bz*len];if(out1(goal)<.97)break;len*=.78}
     sum+=len*len
     laterals.push({p,goal,len,u,dir:[bx,by1,bz],k:r()})
   }
   for(const [i,b] of laterals.entries()){
     const from=radius*rest(b.u),thin=min(.8*from,radius*(.86*b.len**2/sum)**(1/pipe)),end=.3
     axis(b.p,b.goal,thin,end)
     const [bx,by1,bz]=b.dir,dir=atan2(bx,bz),sizeB=min(.2*width,.5*b.len+.05*width)*(.8+.4*b.k)
     const down=hang*h>1
     if(down){
       // A curtain: its shoots hang from the branch, not beyond it.
       const drop1=min(hang*h*(.55+.45*b.k),b.goal[1]-.09*h)*.5
       spray(b.goal,dir,PI/2-.08,drop1,.5*sizeB,thin*.12,b.k,0,-.9*drop1)
     }else spray(b.goal,dir,-asin(by1)*.6,(lead>.9&&!pine?1.35:1.1)*sizeB,(lead>.9&&!pine?.7:.9)*sizeB,thin*.25,b.k)
     if(tier<4)continue
     const s=rng(lotSeed(key,j,i,412))
     for(const way of [-1,1]){
       const v=way<0?.5+.2*s():.96,p=b.p.map((n,c)=>n+(b.goal[c]-n)*v)
       const twist=dir+way*(fork*.9*(.7+.6*s()))*rad*(way<0?1:.6)
       const reach1=b.len*(way<0?.52:.46)*(.75+.5*s())
       // Upwards, level, or down like a cord.
       let rise=down?-.985:max(-.95,min(.95,by1*.55+.62*lift+.35*(1-flat)*(s()-.5)))
       const span=down?min(hang*h*(.6+.5*s()),max(.3,p[1]-.07*h)):reach1
       let flatly=sqrt(1-rise*rise),e=plus(p,twist,span*flatly,span*rise)
       if(!down)for(let c=0;c<4&&out1(e)>1.04;c++)e=e.map((n,c)=>p[c]+(n-p[c])*.75)
       const fine=max(.0035*stout,thin*(1-(1-end)*v)*.55)
       axis(p,e,fine,.35)
       const l3=hypot(e[0]-p[0],e[1]-p[1],e[2]-p[2])
       for(const w of [-1,1]){
         const at2=w<0?p.map((n,c)=>n+(e[c]-n)*(.45+.2*s())):e
         const turnBy=twist+w*(fork*rad*.8+.3*s()),l4=l3*(down?.5:.62)*(.7+.5*s())
         const up=down?-.97:max(-.9,min(.95,rise*.5+.8*lift+.3*(s()-.5)))
         axis(at2,plus(at2,turnBy,l4*sqrt(1-up*up),down?-min(l4*.97,max(.1,at2[1]-.05*h)):l4*up),max(.0025*stout,fine*.42),.3)
       }
       const leafy=max(.12,min(.13*width,.62*l3))
       if(down)spray(p,twist,PI/2,.55*l3,leafy*.8,fine*.4,.5+.5*b.k,.09*l3,.55*(e[1]-p[1]))
       else spray(e,twist,-asin(rise)*.6,1.15*leafy,leafy,fine*.4,.5+.5*b.k)
     }
   }
 }
 // The leader's own leaves close the crown at its top.
 tuft(middle(.86),width*max(.2,.62*reach(.86)),h*tall*.12,width*max(.2,.62*reach(.86)),phase,0,.58)
 if(tier>=2)axis(spine(-.006),spine(.046),girth*1.4,.67)
 if(tier>=3){
   // Buttress roots join a flared collar below ground level.
   // A lime keeps a skirt of shoots around its foot instead of some of them.
   const skirt=genus==='tilia'
   for(let i=0;i<6;i++){
     const a=phase+i*1.047+.31*base()
     if(skirt&&i%2){
       for(const s of [-.3,.3]){const p=plus(spine(0),a+s,1.15*girth,0);axis(p,plus(p,a+2*s,.12+.2*base(),.5+.9*base()),.007,.3)}
       continue
     }
     const elbow=plus(spine(.001),a,girth*1.8,0)
     axis(spine(.022+.025*base()),elbow,girth*.643,.51)
     axis(elbow,plus(spine(-.007),a+.22,girth*(3.1+base()*3),0),girth*.358,.084)
   }
 }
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
// Every part of a tree carries the number of the place where it stands.
export const treeKey=(world,x,z)=>lotSeed(world,round(x*10),round(z*10),347)
// Where only a few pixels remain, fit the two lobes inside one crown.
// The tapered trunk and its endpoints are unchanged. Match the vertical
// extent and the density integrated over both original ellipsoids.
function mergeCrown(parts){
 const b=parts.pop(),a=parts[1]
 const span=q=>hypot(q[5]*q[15],q[6]*q[14])
 const bottom=min(a[1]-span(a),b[1]-span(b)),top=max(a[1]+span(a),b[1]+span(b))
 const mass=q=>q[4]*q[5]*q[6]*floor(q[11])
 const total=mass(a)+mass(b),weight=total?mass(b)/total:.5
 const r=max(a[4],b[4])+.25*hypot(a[0]-b[0],a[2]-b[2])
 for(const i of [0,2])a[i]+=(b[i]-a[i])*weight
 a[1]=(top+bottom)/2;a[5]=(top-bottom)/2
 a[4]=r;a[6]=.94*r
 a[11]=min(99,max(1,round(total/(a[4]*a[5]*a[6]))))+(a[11]%1)
 a[14]=0;a[15]=1
}
// A single distant envelope carries the whorls, leaf state and instance
// of a tree too far away to resolve its branches. Its foot overlaps the
// slope so that even an isolated tree has no gap underneath it.
export function plantSlopes(A,g,s,view,surface,limit){
 const spare=min(5100,max(0,limit-A.length))
 if(!spare)return 0
 const lat=[g.lat,g.lon],days=new Map()
 const picked=view.instance==null?null:(X,Z)=>treeKey(s.seed,X,Z)===view.instance
 const stems=timberline(g,view,surface,spare,picked)
 let trees=0
 for(const {x,z,y,h,v} of stems){
   if(A.length===limit)break
   const key=treeKey(s.seed,x+g.ox,z+g.oz),species=v<.76?2:v<.92?1:0
   const base=rng(key),k=base(),a=2*PI*base(),n=round(16*k),state=17*species+n
   if(!days.has(state))days.set(state,phenology(s.date,lat,species,n/16))
   const season=days.get(state),pine=species===2
   const r=h*(pine?.207:species===1?.153:.248)*(.72+.51*base())
   const density=round((pine?83:51)*season.leaf)
   const tint=pine?.16+.12*(1-season.bud*(1-season.drop)):.232-.19*(1-season.bud)+.611*season.fall
   const part=[x,y+.465*h,z,9,r,.535*h,r*.94,cos(a),sin(a),k,120+species,max(9,density)+tint,0,0,0,1]
   if(!density)part.twigs=true
   dress(part,{species},season,g.lat,n-8)
   part.instance=key
   A.push(part);trees++
   // Keep the very same envelope (including its leaf coordinates) if the
   // camera travels into it. Add a bole, limbs and fine shoots from the
   // same root, omitting the two coarse lobes they would otherwise carry.
   if(key===view.instance){
     const tree={x,z,h,key,species},row=rowOf({...tree,wide:0})
     let tier=4
     while(tier>0&&solidsOf(row,species,tier)>limit-A.length+2)tier--
     if(limit>A.length){
       const detail=growTree(tree,s.date,lat,tier)
       detail.splice(1,2)
       for(const q of detail){
         if(A.length===limit)break
         dress(q,tree,season,g.lat,n-8)
         q.instance=key;q[1]+=y;A.push(q)
       }
     }
   }
 }
 return trees
}

export function plantCanopy(A,g,s,view,paths,limit,stats){
 if(g.field==='orbit'||g.gates||g.biome==='sea'||g.ground?.code===4)return
 const aerial=view.altitude>=32&&!g.field
 const candidates=[],lake=g.field==='alpine',arid=g.field==='canyon'||g.biome==='arid',ox=g.ox||0,oz=g.oz||0
 const lat=[g.lat??45,g.lon],water=outlines(g.water)
 const seen=new Set(),mapped=g.version>=2,edge=mapped?460:288
 function add(x,z,h,species,street=false,wide,turn,air,genus,trunk){
   if(h<.1||hypot(x,z)>edge||covered(water,x,z))return
   if(s.key==='seattle'&&onWalk(x,z,3.4)||!mapped&&openSight(g,x,z))return
   const key=treeKey(s.seed,x+ox,z+oz)
   if(seen.has(key))return
   seen.add(key)
   const d=hypot(x-view.x,z-view.z,max(0,(view.altitude||0)-.72*h))
   candidates.push({x,z,h,key,species,d,street,wide,turn,air,genus,trunk,thin:g.laser?.thin})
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
 for(const t of g.trees||[])if(!sown(t)||!openSight(g,t[0],t[1])){
   const [x,z,h,v,species,wide,turn,,air,genus,trunk]=t
   add(x,z,h,species??(arid?4:v<.76?2:v<.92?1:0),mapped&&species!==4,wide,turn,air,genus,trunk)
 }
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
 // A mapped city has the trees that the map gives it, and no others.
 if(!lake&&!arid&&!g.synthetic&&!mapped){
   // Low door mats (968) reserve the same clear approach as a tall prop.
   const furniture=A.filter(q=>inTheWay(q[3])).map(q=>[q,...extents(q)]).filter(([q,,h])=>q[1]-h<1.7&&(q[1]+h>.12||q[3]===7&&q[11]===968))
   const parks=g.ground?[]:outlines(g.green.filter(([k])=>k!=='sand')),buildings=outlines(g.buildings)
   function eligible(x,z,margin){
     if(covered(water,x,z)||covered(buildings,x,z))return false
     if(furniture.some(([q,w,,l])=>{
       const dx=x-q[0],dz=z-q[2]
       return abs(dx*q[7]-dz*q[8])<w+.41&&abs(dx*q[8]+dz*q[7])<l+.41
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
 const cost=(tree,tier)=>tier===0&&tree.singleCrown?2:solidsOf(tree.habit??=rowOf({...tree,wide:0}),tree.species,tier)
 function refine(tree,level){
   for(let t=min(level,tree.level);t>tree.tier;t--){
     const extra=cost(tree,t)-cost(tree,tree.tier)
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
   // Beyond the shore, a single long conifer envelope keeps the
   // leader on the bole. Its internal cover still resolves each whorl.
   if(lake&&species===2&&d>=175)tree.lakeside=tree.singleCrown=true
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
 // A mapped avenue can have a thousand trees: the far ones wait their turn.
 for(const tree of candidates)if(!mapped||tree.d<190)refine(tree,0)
 for(const tree of candidates)if(tree.d<74)refine(tree,1)
 for(const tree of candidates)if(tree.d<35)refine(tree,2)
 for(const tree of candidates)if(tree.d<20)refine(tree,3)
 if(mapped){
   // Pay for trunks first when the district is full. Beyond 240 m
   // prefer a single crown to a gap in an avenue. Retain both lobes
   // wherever the allocation permits it, nearest trees first.
   for(const tree of candidates){
     if(!aerial&&tree.d>240&&tree.species!==4&&tree.tier<0)tree.singleCrown=true
     refine(tree,0)
   }
   for(const tree of candidates)if(tree.singleCrown&&tree.tier===0&&budget>0){tree.singleCrown=false;budget--}
 }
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
   const early=16*(rng(tree.key)()-.5),season=phenology(s.date,lat,tree.species,.5+early/16,autumnOf(tree.genus))
   for(const part of parts){
     dress(part,tree,season,lat[0],early)
     // Keep branch architecture invariant. Drought reduces the projected
     // density of broad leaves and advances their colour transition.
     if(g.hydro&&part[10]>=120&&part[10]<=124&&part[10]!==122){
       const stress=max(0,1-2.5*g.hydro.moisture)
       const density=floor(part[11]),tint=part[11]-density
       part[11]=max(1,round(density*(1-.26*stress)))+min(.99,tint+.12*stress)
     }
     // Where the leaves of all trees are strewn together none has its own.
     if(g.strewn&&part[10]===125)continue
     if(lift)part[1]+=lift
     part.instance=tree.key
     A.push(part);if(part[10]>=126)wood++;else clusters++
   }
   count++
 }
 Object.assign(stats,{trees:count,wood,clusters,fineTrees:fine})
}
