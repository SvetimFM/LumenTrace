// A tree that somebody plants, and that grows. Its look follows from the date of the scene
// and the day it began: turn the year, and it is taller. dist/canopy.js draws the trees that
// a map or a laser found, at one height each. Here a limb has a life of its own:
//  - it begins at the tip of the trunk in the year the tree was that high, and stays there,
//  - it grows at its end only, along a way that never changes,
//  - the lowest are shed as the crown rises, and so are the weaker ones between,
//  - the trunk has at each height as many rings as years since the tree was that high.
// A species is a row:
//  genus  its row in dist/genus.js, dist/habits.js and dist/leaves.js
//  top, k, c  the height after t years: top * (1 - exp(-k t))^c (Chapman and Richards), metres
//  ring, core  how wide a year ring is (mm) until the crown is full, and after how many years that is.
//         From then on each year adds the same area of wood.
//  across how wide the crown is when the trunk is 20 cm thick, in metres
//  life   to which age it still grows here
// Whence: heights of oak, beech, maple (as sycamore), birch, poplar, pine and spruce lie between the slowest
// and the fastest stands of the Forest Management Tables of Britain (Hamilton and Christie 1971),
// a little below their middle, since a tree in the open is lower. Lime, ash and horse chestnut: street trees of
// known age in Warsaw (Lukaszkiewicz and Kosmala 2008) and Copenhagen (Larsen and Kristoffersen 2002).
// Rings and cores of oak, beech, maple, lime, ash, horse chestnut, plane, robinia, pine, cedar, yew and
// walnut: trees in the open (White 1998, Forestry Commission Information Note 12). Crowns of plane, lime, horse
// chestnut and robinia, and the height of plane and robinia at that thickness: Moser-Reischl and others 2021.
// Rings of lime and horse chestnut are those of the streets of Warsaw.
// Everything else, and how a crown widens beyond that, is assumed.
import {genera} from './genus.js?v=0e2865b371bb'
import {habitOf} from './habits.js?v=0e2865b371bb'
import {phenology} from './canopy.js?v=0e2865b371bb'
import {dress,autumnOf} from './leaves.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
import {inside} from './mapdata.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
const {PI,sin,cos,atan2,asin,abs,min,max,hypot,round,floor,sqrt,exp,log,log2}=Math
const smooth=(a,b,v)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const golden=2.399963,rad=PI/180
const table=`
oak            quercus    26.5 .021 1.2   4   80  6.2 400  Oak; english oak, oak tree; acorn
beech          fagus      27   .023 1.5   5   70  6.2 250  Beech; beech tree; beechnut
maple          acer       21.5 .040 1.15  5   60  5.8 150  Maple; maple tree, sycamore, norway maple; maple key
plane          platanus   32   .022 1.1   6   60  7.1 300  Plane; plane tree, london plane; plane fruit
lime           tilia      23   .018 1     4.2 70  5.7 300  Lime; lime tree, linden, linden tree, basswood; lime nut
chestnut       aesculus   21   .021 1.25  5.4 45  5.6 200  Horse chestnut; chestnut tree, horse chestnut tree, conker tree; conker
ash            fraxinus   28   .016 1     5   50  6   180  Ash; ash tree; ash key
elm            ulmus      28   .025 1.1   5   60  5.8 200  Elm; elm tree; elm seed
birch          betula     20   .045 1.2   4   40  4.6 90   Birch; birch tree, silver birch; birch seed
poplar         populus    31   .055 1.2   7   40  2   90   Lombardy poplar; poplar, poplar tree; poplar seed
willow         salix      19   .060 1.1   8   40  7   80   Weeping willow; willow, willow tree; willow seed
robinia        robinia    22   .028 1     5   70  6.1 150  Robinia; black locust, false acacia, locust tree; locust bean
cherry         prunus     9.5  .055 1     5   30  6.6 70   Cherry; cherry tree, cherry blossom, cherry blossom tree, sakura; cherry stone
magnolia       magnolia   10   .035 1     3.5 40  6   100  Magnolia; magnolia tree; magnolia seed
apple          malus      8    .060 1     3.5 30  6.4 80   Apple; apple tree; apple pip
walnut         juglans    20   .030 1.1   4   50  6.8 200  Walnut; walnut tree; walnut nut
ginkgo         ginkgo     26   .020 1.1   4   70  4.2 400  Ginkgo; ginkgo tree, maidenhair tree; ginkgo nut
zelkova        zelkova    22   .030 1     5   60  7   200  Zelkova; zelkova tree, keyaki; zelkova seed
pine           pinus      27   .026 1.5   5   70  5   250  Pine; pine tree, scots pine; pine seed
spruce         picea      36   .027 1.7   5   60  3.9 200  Spruce; spruce tree, fir, fir tree, christmas tree; spruce seed
cedar          cedrus     28   .022 1.2   6   60  6.6 300  Cedar; cedar tree, cedar of lebanon; cedar seed
cypress        cupressus  24   .035 1.1   4   60  1.5 250  Cypress; cypress tree, italian cypress; cypress seed
yew            taxus      14   .015 1     4   60  5   600  Yew; yew tree; yew berry
sequoia        sequoiadendron 82 .009 1.1 9   120 3.4 900  Giant sequoia; sequoia, sequoia tree, giant redwood, redwood, wellingtonia; sequoia seed`
const plain=t=>t.trim().split(/\s*,\s*/)
export const species=new Map(table.trim().split('\n').map(row=>{
 const [left,said,seed]=row.split(/\s*;\s*/),[name,genus,top,k,c,ring,core,across,life,...label]=left.trim().split(/\s+/)
 const g=genera.get(genus)
 return [name,Object.freeze({name,genus,label:label.join(' '),words:plain(said),seed:plain(seed),
   top:+top,k:+k,c:+c,ring:+ring/1000,core:+core,across:+across,life:+life,kind:g.kind,turn:g.turn,row:habitOf(genus,g.kind)})]
}))
// A seed is called what it is, and becomes its tree.
const seeds=new Map([...species.values()].map(q=>[q.seed[0].replaceAll(' ','-'),q]))
export const speciesOf=name=>species.get(name)??seeds.get(name)
export const isSeed=name=>!species.has(name)&&seeds.has(name)
// What a nursery sells has stood there for so many years.
export const NURSERY=5

// --- how old ------------------------------------------------------------
// The years that a tree has grown on a date. It grows from late April to July, and not in winter.
// Near the equator it grows all year.
export function grown(date,lat=48){
 const y=+date.slice(0,4),t=(Date.parse(date.slice(0,10)+'T00:00Z')-Date.UTC(y,0,1))/(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))
 const at=y+t+(lat<0?.5:0),f=at-floor(at),still=smooth(12,30,abs(lat))
 return floor(at)+f+(smooth(.29,.6,f)-f)*still
}
export const ageOf=(born,date,lat)=>max(0,grown(date,lat)-grown(born,lat))
// The day it began, so that it is so many years old on that date.
export const bornFor=(date,years)=>String(+date.slice(0,4)-round(years)).padStart(4,'0')+(date.slice(4,10)==='-02-29'?'-02-28':date.slice(4,10))

// --- how large ----------------------------------------------------------
// The same for the same tree: some grow faster than others.
function makeOf(q,key){
 const r=rng(lotSeed(key,3,7,88)),tall=.93+.14*r(),thick=.92+.16*r(),broad=.93+.14*r(),{row,k,c}=q
 const top=q.top*tall,ring=q.ring*thick,upTo=y=>-log(1-min(.9999,y/top)**(1/c))/k
 const height=t=>top*(1-exp(-k*max(0,t)))**c
 const full=max(5,q.core-upTo(1.3)),area=2*full*ring*ring-ring*ring
 // The radius after so many rings.
 const wood=n=>n<=0?0:n<=full?n*ring:sqrt((full*ring)**2+(n-full)*area)
 // Crown widths are told by the trunk. A sapling has some width before it has a trunk at 1.30 m.
 const wide=t=>min(.55*height(t)+.02,.5*q.across*broad*(wood(t-.6*min(t,upTo(1.3)))/.1)**.72)
 const vase=row.lead<.25&&q.kind!==2,fork=vase?(1.3+.055*q.top)*(.9+.25*r()):0,bole=q.kind===2&&row.bole>.5?.45:row.bole
 // A young tree has branches nearly down to the ground.
 const foot=h=>vase?min(fork,.55*h):bole*h*(.3+.7*smooth(1.5,10,h))
 return {top,height,upTo,wood,wide,foot,vase,fork,ring}
}
export function sizeAt(name,age,key=1){
 const q=speciesOf(name),m=makeOf(q,key),t=min(age,q.life),h=m.height(t)
 return {height:h,trunk:2*m.wood(t-m.upTo(1.3)),crown:2*m.wide(t),foot:m.foot(h)}
}

// --- its solids ----------------------------------------------------------
const plus=(p,a,l,y)=>[p[0]+l*sin(a),p[1]+y,p[2]+l*cos(a)]
const mix=(p,q,v)=>p.map((n,i)=>n+(q[i]-n)*v)
const far=(p,q)=>hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
// Buds sit on a fine lattice that never moves. As the tree gets longer, every second one of the
// weakest goes, one after the other: what stays has always been there.
const rank=i=>31-Math.clz32(i&-i)
const need=(space,step)=>max(0,log2(max(1e-6,space)/step))
// tier 0 to 4, each adds to the one before. About its own foot, y up.
export function grow(name,{age,date='2026-06-14',lat=48,key=1,tier=3}){
 const q=speciesOf(name),out=[]
 if(!q)return out
 const t=min(age,q.life),m=makeOf(q,key),h=m.height(t),{genus,kind,turn,row}=q
 const pine=kind===2,cherry=kind===3,bark=kind===1?128:pine?127:126
 const base=rng(key),variation=base(),phase=base()*2*PI
 const wears=pine&&turn>.4?0:kind,season=phenology(date,lat,wears,variation,autumnOf(genus)),{leaf,bloom,bud,drop,day}=season,fall=season.fall*turn
 const push=(p,size,way,tilt,k,theme,word)=>{const s=[...p,9,...size,cos(way),sin(way),k,theme,word,0,0,sin(tilt),cos(tilt)];out.push(s);return s}
 // Which limb a piece of wood belongs to, 0 for the trunk. It keeps its number for life.
 let limb=0
 function axis(a,b,r,ratio){
   const d=b.map((v,i)=>v-a[i]),l=hypot(...d),level=hypot(d[0],d[2]),w=atan2(d[0],d[2])
   if(l>.001)out[out.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,9,r,l*.515+r*.16,r,cos(w),sin(w),variation,bark,ratio,0,0,level/l,d[1]/l])-1].limb=limb
 }
 const finish=()=>{const early=16*(variation-.5);for(const s of out)dress(s,{genus,species:kind},season,lat,early);return out}
 // Before its first spring there is a seed on a little earth.
 if(h<.045){
   push([0,.004,0],[.07,.014,.07],phase,0,.5,126,1)
   push([0,.022,0],[.011,.016,.011],phase,.9,.5,126,.4)
   return finish()
 }
 const width=m.wide(t),foot=m.foot(h),{lead,limbs,by,side,low,high,bend,crook,flat,long,lift,hang,pipe}=row,slim=lead>.9
 const fullness=v=>.69+.31*smooth(0,.63,v)
 function tuft(p,size,way,tilt,k,amount=leaf){
   const flush=cherry&&bloom>.15&&k>bloom*.4,density=max(amount,flush?bloom*.69:0),scale=fullness(density)
   if(density<=.006||density<.4*k*k)return false
   const tint=flush?.959:pine&&turn<=.4?.16+.12*(1-bud*(1-drop)):.232-.19*(1-bud)+.611*fall
   push(p,size.map(v=>v*scale),way,tilt,k,120+kind,min(99,round(100*density))+min(.99,tint))
   return true
 }
 // The way of the trunk, the same at any age. One that divides early never stood quite straight.
 const loose=.35*(1-lead)+.03
 const curve=y=>{const e=loose*min(1,y/6);const u=.62*(1-lead)*min(1,3.3*crook)*(pine?.4:1)*smooth(1.6,7,y)
   return [e*(sin(.42*y+phase)-sin(phase))+u*sin(.93*y+3*phase),y,e*(sin(.35*y+2*phase)-sin(2*phase))+u*sin(.81*y+5*phase)]}
 const joints=[0,.12,.6,1.3,2.4,4,6,8.5,11.5,15,19,24,30,37,45,54,64,75,90],bends=joints.map(curve)
 const spine=y=>{let i=1;while(i<joints.length-1&&y>joints[i])i++;const a=joints[i-1];return mix(bends[i-1],bends[i],(y-a)/(joints[i]-a))}
 // As many rings as years since it was so high. Where the limbs begin they take their share.
 const thick=y=>m.wood(t-m.upTo(y))*(1-(1-lead)*(m.vase?.72:.66)*smooth(0,.55,(y-foot)/(h-foot)))+.0012
 const divides=m.vase&&h>1.9*m.fork
 const reach=s=>{
   if(s<=0||s>=1)return 0
   const u=s<row.wide?1-s/row.wide:(s-row.wide)/(1-row.wide),p=s<row.wide?row.under:row.over
   return (1-u**p)**(1/p)
 }
 {
   const knots=joints.filter((y,i)=>y<(divides?1.33*m.fork:.93*h)&&(tier||i%4===0))
   // Where a trunk divides for good its leader is one limb among the others.
   knots.push(divides?1.4*m.fork:.985*h)
   for(let i=1;i<knots.length;i++){
     const a=knots[i-1],b=knots[i],flare=a<.12?1.3:a<.6?1.12:1,r=thick(a)*flare
     axis(spine(a||-.02*min(1,h)),spine(b),r,min(1,thick(b)*(b<.6&&b>=.12?1.12:1)/r))
   }
 }
 // Two bodies of leaves, or in winter the haze of the twigs, seen from any distance.
 // While it is drawn among the things that move, the colour of its genus has no room: .99 is brown.
 {
   const w=row.wide,tall=.985*h-foot,much=pine?.69:.475,cone=w<.25,[a,b]=cone?[.5,.36]:w>.56?[.7,.2]:[.8,.26]
   for(const [from,to,turnTo,k] of [[hang>.3?min(0,(.1*min(1,h/4)-foot)/tall):0,a,0,.2+.5*variation],[b,1,PI,.75-.5*variation]]){
     const s=(from+to)/2,r=width*(cone?[.8,.4][turnTo?1:0]:max(.6,reach(s))),o=slim||flat>.65?.05:.15,p=plus(spine(foot+tall*s),phase+turnTo,o*r,0)
     const size=[.95*r,tall*(to-from)/2,.89*r],way=phase+.6*turnTo,tilt=(slim?.04:.14)*(turnTo?-1:1)*variation
     if(leaf<.2&&!(cherry&&bloom>.15))push(p,size,way,tilt,k,120+kind,max(1,round(20*much*(1-leaf)))+.99).twigs=true
     else tuft(p,size.map(v=>v/fullness(much)),way,tilt,k,much*leaf)
   }
 }
 if(!tier)return finish()
 // --- limbs ---
 // The years at which a limb is asked how far its light reaches. The same for every date,
 // so that no limb is ever shorter than it was.
 const years=[]
 for(let y=1.5;y<t;y=y*1.07+.35)years.push(y)
 years.push(t)
 const crowns=years.map(y=>{const h=m.height(y),foot=m.foot(h);return {y,h,foot,tall:.985*h-foot,width:m.wide(y)}})
 const mature=1.25*m.wide(min(q.life,160)),end=min(m.top,m.height(q.life)),lasting=m.foot(end)
 const parts=[0,.05,.13,.25,.42,.65,1.3].map(v=>v*mature)
 // More than the row says, since those near the top are still small.
 const list=[],many=limbs*(pine?2.4*max(1,h/20)**.5:1.7)/by
 const step=pine?.16:.12
 if(m.vase){for(let j=0;j<limbs;j++)list.push([m.fork*(.88+.5*j/limbs),j+1,9-j*.5,0]);if(divides)list.push([1.4*m.fork,limbs+1,10,0])}
 else for(let i=2;i*step<.97*h;i++){
   const at=i*step,u=rng(lotSeed(key,i,3,314))(),level=rank(i)+u
   if(level<need((h-foot)/many,step)||at<foot*(.8+.35*u)-.02)continue
   for(let j=0;j<by;j++)list.push([at,i,level,j])
 }
 // From afar only the strongest are there.
 list.sort((a,b)=>b[2]-a[2]||a[1]-b[1]||a[3]-b[3])
 const seen=tier<2?list.slice(0,max(by,round(list.length/(pine?5:3)))):list
 const share=(limbs*.7)**(-1/pipe),rest=u=>(.05+.95*(1-min(1,u)))**(1/pipe)
 const spray=(p,dir,way,along,across,r,k,shoot=true)=>{
   if(!tuft(p,[max(.05,across),max(.045,across*(pine?1-.6*flat:1-.3*flat)),max(.06,along)],dir,way,k)&&shoot)
     axis(p,plus(p,dir+k-.5,along*cos(way)*.9,-along*sin(way)*.9),max(.0012,r),.2)
 }
 for(const [at,i,,j] of seen){
   const born=m.upTo(m.vase&&i>limbs?1.9*m.fork:at)+(m.vase&&i>limbs?0:.4)
   if(born>=t||out.length>[0,71,311,810,3000][tier])continue
   limb=8*i+j
   const r=rng(lotSeed(key,i,j,271)),odd=i>>rank(i),root=spine(at)
   const place=m.vase?(i-1)/limbs:at<lasting?.45:(at-lasting)/(end-lasting)
   const a0=phase+(m.vase?i*golden:by>1?odd*(by===2?PI/2:.63)*.5+rank(i)*.4+j*2*PI/by:odd*golden+rank(i)*1.9)+.5*(r()-.5)
   const leave=place>=1?5:(low+(high-low)*place)*(1+.24*(r()-.5)),turnUp=bend*(bend<0?1-.8*place:1),kink=crook*1.9*(.6+.8*r()),hand=r()<.5?-1:1
   // The way it goes, once and for all.
   const way=[root],dirs=[]
   for(let n=1;n<parts.length;n++){
     const w=max(6,leave-turnUp*[.2,.6,1,1.2,1.4,1.5][n-1])*rad,a=a0+(n%2?1:-1)*hand*kink*[.2,.5,.8,1,.9,.8][n-1],l=parts[n]-parts[n-1]
     dirs.push([a,w]);way.push(plus(way[n-1],a,l*sin(w),l*cos(w)))
   }
   const on=s=>{let n=1;while(n<parts.length-1&&s>parts[n])n++;return [mix(way[n-1],way[n],(s-parts[n-1])/(parts[n]-parts[n-1])),n-1]}
   const within=(p,c)=>{
     const u=(p[1]-c.foot)/c.tall,g=reach(u)
     if(!g)return false
     const o=spine(p[1]),dx=p[0]-o[0],dz=p[2]-o[2],w=atan2(dx,dz)
     return hypot(dx,dz)<.9*c.width*g*(1+.08*sin(2*w+phase)+.07*sin(3*w+2.1*phase))
   }
   let L=0
   for(const c of crowns)if(c.y>=born)while(L<mature*1.25){const next=L+.03+.03*L;if(!within(on(next)[0],c))break;L=next}
   // What began in a dark place stays a twig.
   L=max(L,min(.12*h,.25*(h-at)))
   const [tip,last]=on(L),r0=min(.72*thick(at),max(.0025,1.05*thick(0)*share*(L/(.95*width))**.95))
   for(let n=1;n<=last+1;n++){
     const s=parts[n-1],e=min(L,parts[n]),ra=r0*rest(s/L)
     axis(way[n-1],n>last?tip:way[n],ra,rest(e/L)/rest(s/L))
   }
   const [aT,wT]=dirs[last],k=r(),size=width*(slim?.3:.27)*(1.05-.2*min(1,at/h))*(.85+.3*k)
   spray(plus(tip,aT,-.3*size,-.2*size),aT,-asin(max(-1,min(1,cos(wT))))*.5,1.2*size,size,.3*r0*rest(1),k)
   if(tier<3)continue
   // --- its branches ---
   const fine=.1,want=need((pine?.9:.62)*L/side,fine)
   for(let n=1;n*fine<.97*L;n++){
     const s=n*fine,z=rng(lotSeed(key,i*8+j,n,621)),u=z()
     if(rank(n)+u<want||s<L*(slim||pine?.08:.22)*(.8+.4*u))continue
     const [p,seg]=on(s),[a,w]=dirs[seg],sign=(n>>rank(n))>>1&1?1:-1,roll=(1-flat)*(n*golden+1.9*(z()-.5)),phi=row.fork*(.8+.4*z())*rad
     // Along the limb, across it in the level, and across it upwards.
     const c=sign*cos(roll)*sin(phi),d=sin(roll)*sin(phi),g=cos(phi)
     let b=[g*sin(w)*sin(a)+c*cos(a)-d*cos(w)*sin(a),g*cos(w)+d*sin(w)+.3*lift,g*sin(w)*cos(a)-c*sin(a)-d*cos(w)*cos(a)]
     const o=hypot(...b);b=b.map(v=>v/o)
     const len=min(.62*width,long*(L-s)*(.75+.5*z())+.04*L)
     if(len<.03||p[1]+b[1]*len<.05)continue
     const goal=p.map((v,e)=>v+b[e]*len),dir=atan2(b[0],b[2]),kk=z(),ra=min(.75*r0*rest(s/L),max(.0018,.8*r0*(len/L)**1.05)),B=min(.2*width,.5*len+.05*width)*(.8+.4*kk)
     axis(p,goal,ra,.3)
     const hangs=hang*h>1?min(.85*hang*h*(.55+.45*kk),goal[1]-.09*h)*.5:0
     if(hangs>.2)spray(plus(goal,dir,0,-.9*hangs),dir,PI/2-.08,hangs,.5*B,ra*.12,kk)
     else spray(goal,dir,-asin(b[1])*.6,(slim&&!pine?1.35:1.1)*B,(slim&&!pine?.7:.9)*B,ra*.25,kk)
     if(tier<4)continue
     // --- and their twigs ---
     const tiny=.07,few=need(len/3.4,tiny)
     for(let e=1;e*tiny<len;e++){
       const f=rng(lotSeed(key,(i*8+j)*512+n,e,412)),v=f()
       if(rank(e)+v<few)continue
       const x=e*tiny,from=mix(p,goal,x/len),to=dir+((e>>rank(e))>>1&1?1:-1)*row.fork*.95*(.7+.6*f())*rad
       const rise=hangs>.2?-.985:max(-.95,min(.95,b[1]*.55+.62*lift+.35*(1-flat)*(f()-.5)))
       const l=hangs>.2?min(.7*hang*h*(.6+.5*f()),max(.3,from[1]-.07*h)):.62*(len-x)*(.7+.6*f())+.05*len
       const tipOf=plus(from,to,l*sqrt(1-rise*rise),l*rise),rt=max(.0014*row.stout,ra*(1-.7*x/len)*.5)
       axis(from,tipOf,rt,.35)
       for(const w of [-1,1]){
         const v=w<0?.5:1,up=hangs>.2?-.97:max(-.9,min(.95,rise*.5+.8*lift+.3*(f()-.5))),l2=l*.5*(.7+.5*f())
         axis(mix(from,tipOf,v),plus(mix(from,tipOf,v),to+w*(row.fork*rad*.8+.3*f()),l2*sqrt(1-up*up),l2*up),max(.001*row.stout,rt*.42),.3)
       }
       const B=max(.05,min(.13*width,.62*l))
       if(hangs>.2)spray(plus(from,to,.09*l,-.5*l),to,PI/2,.55*l,.5*B,rt*.4,.5+.5*kk,false)
       else spray(tipOf,to,-asin(rise)*.6,1.15*B,B,rt*.4,.5+.5*kk,false)
     }
   }
 }
 // The last shoot of the trunk, with its own leaves.
 const cap=max(.05,width*max(.2,.62*reach(.86)))
 tuft(spine(foot+.86*(.985*h-foot)),[cap,max(.05,(h-foot)*.12),cap],phase,0,.58)
 if(tier>=3&&thick(0)>.09)for(let i=0;i<5;i++){
   const a=phase+i*1.257+.4*base(),g=thick(0)
   axis(plus(spine(.18*min(1,g/.2)),a,.45*g,0),plus([0,-.03,0],a,g*(2+base()),0),g*.46,.2)
 }
 const litter=drop*(1-smooth(315,366,day))
 if(tier>=3&&!pine&&litter>0)for(let i=0;i<5;i++)push(plus([0,.02,0],phase+i*1.257,width*.5,0),[width*.42,.018,width*.36],phase+i,0,.05+.04*i,125,min(99,round(70*litter))+.5)
 return finish()
}

// --- as something made ----------------------------------------------------
// {what:'tree:oak', at, does:{born:'2026-12-24',kin:7}}. born is the day its seed fell, kin tells it from
// others of its kind. Without a day a tree is a grown one of forty years, a seed one year old.
const today=()=>new Date().toISOString().slice(0,10)
export const bornOf=(r,date=today())=>r.born??r.does?.born??bornFor(date,isSeed(nameOf(r))?1:40)
const nameOf=r=>String(r.what).split(':')[1]
const kinOf=(r,seed)=>lotSeed(r.does?.kin??seed??1,17,5,640)
// The record of a tree to plant. age: how old it is that day, otherwise as a nursery sells it.
export function plant(name,{at=[0,0,0],date=today(),age=isSeed(name)?0:NURSERY,does}={}){
 return {what:'tree:'+name,at,does:{...does,born:bornFor(date,age),kin:lotSeed(round(at[0]*10),round(at[2]*10),+date.slice(0,4),347)%1e6}}
}
const count=(n,one)=>n+' '+one+(n===1?'':'s')
// What there is to say about it on a date.
export function tells(r,date=today(),lat){
 const q=speciesOf(nameOf(r)),born=bornOf(r,date)
 if(!q)return ''
 if(born>date.slice(0,10))return `Not planted yet: it begins in ${+born.slice(0,4)}.`
 const age=ageOf(born,date,lat),s=sizeAt(q.name,age,kinOf(r)),years=round(age)
 if(s.height<.045)return `A ${q.seed[0]} in the earth. It sprouts in spring.`
 const tall=s.height<1?round(100*s.height)+' cm':s.height.toFixed(s.height<10?1:0)+' m'
 return `${q.label}, ${years?count(years,'year')+' old':'in its first year'}, ${tall} high`+(s.trunk>.02?`, trunk ${round(100*s.trunk)} cm thick.`:'.')
}
// Ways on the ground that are not for trees.
const beside=(p,x,z)=>{
 let d=Infinity
 for(let i=2;i<p.length;i+=2){
   const a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
   d=min(d,hypot(a+t*u-x,b+t*v-z))
 }
 return d
}
// Why no tree can stand at a place, in words, or '' if one can. g: what the district has there.
export function refuses(g,x,z,{indoors=false}={}){
 if(indoors)return 'A tree needs open sky. It cannot grow in a room.'
 if(!g)return ''
 if((g.water??[]).some(([,p])=>inside(x,z,p)))return 'There is water here. A tree needs earth.'
 if((g.buildings??[]).some(([,p])=>inside(x,z,p)))return 'A house stands here. A tree needs open sky.'
 if((g.roads??[]).some(([w,p,,bridge])=>!bridge&&beside(p,x,z)<.56*w+.3))return 'This is a road. A tree would stand in the way.'
 if((g.rails??[]).some(([,p])=>Array.isArray(p)&&beside(p,x,z)<2))return 'Trains run here. A tree would stand in the way.'
 return ''
}
// The nearest place where one can, or null when there is none within reach.
export function groundNear(g,x,z,within=40){
 for(let i=0;i<900;i++){
   const d=1.35*sqrt(i),a=i*golden,X=x+d*sin(a),Z=z+d*cos(a)
   if(d>within)break
   if(!refuses(g,X,Z))return [X,Z]
 }
 return null
}
const tiers=[0,2,3]
const ladder=[0,1,2,3,5,8,12,20,30,40,60,80,120,180,250,400,600]
export default {
 kind:'tree',
 // Its look changes with the date of the scene: ctx carries {date,lat}.
 dated:true,
 names:()=>[...species.values()].flatMap(q=>{const {crown,height}=sizeAt(q.name,NURSERY);return [
   {name:q.name,label:q.label,words:q.words,size:[crown,height,crown],group:'Trees'},
   {name:q.seed[0].replaceAll(' ','-'),label:q.seed[0][0].toUpperCase()+q.seed[0].slice(1),words:q.seed,size:[.03,.03,.03],group:'Seeds'}]}),
 solids(r,level=2,{date=today(),lat=48,seed}={}){
   const born=bornOf(r,date)
   return born>date.slice(0,10)?[]:grow(nameOf(r),{age:ageOf(born,date,lat),date,lat,key:kinOf(r,seed),tier:tiers[level]??3})
 },
 // Whoever puts one down gives it its first day, by the date of the scene.
 begins:(r,s)=>r.does?.born?r:{...r,...plant(nameOf(r),{at:r.at,date:s.date||today(),does:r.does})},
 // A tree is not made larger, it gets older. The steps get longer with its age, up to the end of its life.
 resize:{smaller:'Younger',larger:'Older',patch(r,way,{date=today(),lat=48}={}){
   const q=speciesOf(nameOf(r)),age=round(ageOf(bornOf(r,date),date,lat)),list=ladder.filter(v=>v<q.life).concat(q.life)
   const next=way>0?list.find(v=>v>age)??age:list.findLast(v=>v<age)??0
   return {does:{...r.does,born:bornFor(date,next)}}
 }},
 // One walks under a crown and around a trunk.
 wall(r,{date=today(),lat=48,seed}={}){
   const t=sizeAt(nameOf(r),ageOf(bornOf(r,date),date,lat),kinOf(r,seed)).trunk/2
   return {w:t,l:t,h:2.5}
 },
 plant,refuses,groundNear,tells,
}
