// Who lives here now. The map says where animals are at home (roosts.js), the table of
// species who they are (species.js), and the clock what they do (flock.js). Nothing is
// remembered from picture to picture: the same scene has the same birds in the same places.
import {roostsOf,clearance} from './roosts.js?v=0e2865b371bb'
import {living} from './species.js?v=0e2865b371bb'
import {squareFlock,airFlock,STRIDE,MODES} from './flock.js?v=0e2865b371bb'
import {drawAsked} from './made-animal.js?v=0e2865b371bb'
import {beastOf,beastLevel,drawBeast} from './beasts.js?v=0e2865b371bb'
import {strollFlock} from './strollers.js?v=0e2865b371bb'
import {floatFlock} from './afloat.js?v=0e2865b371bb'
import {birdOf,birdLevel,drawBird,drawSpeck,solidsOf,SPECK,DOT,drawDot} from './birds.js?v=0e2865b371bb'
import {flutterKit,flutterLevel,drawFlutter,mothAt,batAt} from './flutters.js?v=0e2865b371bb'
import {clearOf,dryAt,onRoad} from './traffic.js?v=0e2865b371bb'
import {standsAt} from './pavement.js?v=0e2865b371bb'
import {spots} from './cities.js?v=0e2865b371bb'
const {abs,atan2,cos,floor,hypot,max,min,PI,round,sqrt}=Math
export {roostsOf}

// The table knows six cities. Anywhere else has the birds of the nearest of them, which is
// a guess that gets worse with the distance.
export function townOf({lat=48.87,lon=2.3}={}){
 const away=([, ,a,b])=>{
   const k=PI/180,c=Math.sin(a*k)*Math.sin(lat*k)+cos(a*k)*cos(lat*k)*cos((b-lon)*k)
   return Math.acos(max(-1,min(1,c)))
 }
 return spots.reduce((a,b)=>away(b)<away(a)?b:a)[1]
}
const monthOf=date=>+(String(date??'').match(/^\d+-(\d+)/)?.[1]??6)-1
// Which of them at a home: by lot, as often as they are met there.
function chosen(list,lot){
 const all=list.reduce((n,q)=>n+q.w,0)
 let k=lot*all
 return all>0?list.find(q=>(k-=q.w)<=0)??list.at(-1):null
}
const least={wide:[1,1],square:[8,42],lawn:[3,18],sky:[3,9],water:[2,9],corner:[1,1]}
const kindOf={swift:'swifts','chimney-swift':'swifts','barn-swallow':'swifts','house-martin':'swifts'}
function whoAt(home,about){
 const {kind,lot}=home
 if(kind==='corner'||kind==='wall')return null
 const fit=about.filter(({row})=>row.plan==='bird').map(q=>{
   const {row}=q,at=row.places??[]
   let w=0
   if(kind==='square')w=at.includes('square')?1:0
   else if(kind==='lawn')w=at.includes('lawn')&&!row.speeds.swim?1:0
   else if(kind==='water')w=row.speeds.swim&&at.includes('water')&&!row.far?/swan|mallard/.test(row.name)?2:1:0
   else w=/gull/.test(row.name)?home.wet<140?2:.25:/crow/.test(row.name)?.6:kindOf[row.name]?1.6:row.name==='rock-pigeon'?.5:0
   // Pigeons own the squares, as everybody knows.
   if(kind==='square'&&row.name==='rock-pigeon')w*=3
   return {row,w:w*q.common}
 }).filter(q=>q.w>0)
 return chosen(fit,lot)
}

// Starlings gather before they roost, from October to February in the last light: some three
// hundred of the thousands that there may be. Geese pass by day in spring and autumn.
function wideAt(home,town,month,sun,hour,wet){
 if(wet>.3)return null
 const local=living(town,month,12,.5),find=what=>local.find(q=>what.test(q.row.name)&&q.row.plan==='bird'&&q.common>.25)
 if(hour>12&&sun>-.09&&sun<.13&&(month>8||month<2)){const q=find(/starling$/);return q&&{row:q.row,count:320,kind:'murmuration'}}
 if(sun>.05&&(month>1&&month<4||month>8&&month<11)){const q=find(/^canada-goose$/);return q&&{row:q.row,count:9+floor(home.lot*14),kind:'skein'}}
 return null
}
const flocks=new WeakMap()
// Flocks that are kept for a city: the plans of a flock are made once.
function flockAt(city,home,row,count,ground,kind){
 let kept=flocks.get(city)
 if(!kept)flocks.set(city,kept={list:new Map(),over:clearance(city.roosts.sky)})
 const key=home.seed+home.kind+row.name+count
 let flock=kept.list.get(key)
 if(!flock){
   const {ox=0,oz=0}=city.roosts,{stand,stride}=birdOf(row),body={...row,stand,stride}
   const free=(x,z)=>clearOf(city,x-ox,z-oz,.12)&&dryAt(city,x-ox,z-oz)&&!onRoad(city,x-ox,z-oz)
   flock=home.kind==='water'?floatFlock({seed:home.seed,count,row,home:{...home,y:home.y+.004}}):home.kind==='sky'||kind
     ?airFlock({seed:home.seed,count,row:body,home:{x:home.x,z:home.z,y:home.y,r:home.r},kind:kind??kindOf[row.name]??(/crow/.test(row.name)?'crows':'gulls'),clear:kept.over})
     :squareFlock({seed:home.seed,count,row:body,home,ground:(x,z)=>ground(x-ox,z-oz),free,perches:home.perches??[],clear:kept.over})
   kept.list.set(key,flock)
 }
 return flock
}
// The flocks within sight of a point: {home,row,flock,count}. amount: the control of the page.
export function flocksOf(s,city,amount=1){
 const {homes,town}=city.roosts,[cx,,cz]=s.target,ox=s.ox||0,oz=s.oz||0,sun=s.alt??.5
 const about=living(town,monthOf(s.date),s.hour??12,sun),wet=max(s.rain||0,0),out=[]
 const ground=city.floorAt??=(x,z)=>max(.003,standsAt(city.ground,city.floor,x,z))
 for(const home of homes){
   const far=hypot(home.x-ox-cx,home.z-oz-cz)
   if(far>(home.kind==='wide'?500:home.kind==='sky'?320:130))continue
   if(home.kind==='wide'){
     const q=wideAt(home,town,monthOf(s.date),sun,s.hour??12,wet),n=round((q?.count??0)*min(1,amount))
     if(n)out.push({home,row:q.row,count:n,far,flock:flockAt(city,home,q.row,n,ground,q.kind)})
     continue
   }
   const who=whoAt(home,about)
   if(!who)continue
   const {row}=who,[low,high]=row.group??[1,6],[a,b]=least[home.kind],room=home.kind==='sky'?1:min(1,(home.r/5.2)**2)
   let count=round(max(low,min(high,a+(b-a)*(home.lot*7.31%1)*room))*amount*(1-.75*wet))
   if(count<1)continue
   out.push({home,row,count,far,flock:flockAt(city,home,row,count,ground)})
 }
 return out.sort((a,b)=>a.far-b.far)
}

// Whoever flies by night: bats over lawns, water and squares, moths about the lamps nearest
// to the camera. Not in the rain, and not in the cold.
const pose=new Float64Array(8)
function drawNight(s,city,scale,parts,at,free,begin,about,amount){
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target,first=at
 if(s.rain>.25)return at
 const one=(row,kind,seed)=>{
   const kit=flutterKit(row,kind),px=scale*row.long*(kind==='bat'?3:2)/max(.12,hypot(pose[0]-cx,pose[1]-cy,pose[2]-cz))
   if(px<1.4||at-first+90>free)return
   const end=drawFlutter(parts,at,kit,pose,at-first+500>free?0:flutterLevel(px))
   begin(at,end,{name:row.name,label:row.label,seed,i:0});at=end
 }
 const bats=about.filter(q=>q.row.plan==='bat'),moth=about.find(q=>/moth/.test(q.row.name)&&q.row.name!=='mammoth')
 if(bats.length)for(const home of city.roosts.homes){
   if(home.kind==='sky'||home.kind==='wide'||home.line||hypot(home.x-ox-cx,home.z-oz-cz)>70)continue
   // Rounded by lot. To the nearest number, whatever is rare would never come.
   const who=chosen(bats.map(({row,common})=>({row,w:common})),home.lot),n=floor(home.lot*4.6*amount*min(1,who.w*1.5)+home.lot*97.3%1)
   for(let i=0;i<n;i++){
     const seed=home.seed%1e6+i*37,ground=home.kind==='water'?home.y:standsAt(city.ground,city.floor,home.x-ox,home.z-oz)
     batAt({x:home.x-ox,z:home.z-oz,y:ground+(home.kind==='water'?2.1:4.6+2.6*home.lot)},seed,s.time,pose)
     one(who.row,'bat',seed)
   }
 }
 if(moth&&(s.alt??.5)<-.03)for(const [x,y,z] of (city.lamps??[]).filter(l=>hypot(l[0]-cx,l[2]-cz)<16).slice(0,6)){
   const own=abs(round((x+ox)*13)*31+round((z+oz)*13)*17),n=round((1+own%4)*amount)
   for(let i=0;i<n;i++){mothAt([x,y,z],own%99991+i*41,s.time,pose);one(moth.row,'moth',own+i)}
 }
 return at
}

// Whoever goes on four legs here: cats at the walls, squirrels on the grass, a fox at night.
// share: how many of the homes have one when it is as common as can be.
const share={wall:.6,corner:.5,lawn:.55,square:.12}
export function beastsOf(s,city,amount=1,about=living(city.roosts.town,monthOf(s.date),s.hour??12,s.alt??.5)){
 const {ox=0,oz=0}=city.roosts,[cx,,cz]=s.target,out=[],wet=s.rain||0
 const four=about.filter(({row})=>row.plan==='beast'&&row.tall<.5)
 if(!four.length)return out
 for(const home of city.roosts.homes){
   const far=hypot(home.x-ox-cx,home.z-oz-cz)
   if(!share[home.kind]||far>75)continue
   const fit=four.filter(({row})=>home.kind==='wall'?row.name==='cat':home.kind==='corner'?/cat|rat$|fox|raccoon/.test(row.name):home.kind==='lawn'?!/^(cat|rat)$/.test(row.name):/^rat$/.test(row.name)).map(({row,common})=>({row,w:common}))
   const all=fit.reduce((n,q)=>n+q.w,0),dice=home.lot*37.7%1
   if(dice>=min(.9,share[home.kind]*sqrt(all)*2*amount*(1-.7*wet)))continue
   const {row}=chosen(fit,home.lot*11.3%1),kit=beastOf(row),count=max(1,min(row.group?.[1]??1,home.kind==='corner'||home.line?1:1+floor(home.lot*2.9)))
   let kept=flocks.get(city);if(!kept)flocks.set(city,kept={list:new Map(),over:clearance(city.roosts.sky)})
   const key='beast'+home.seed+home.kind+row.name+count
   let flock=kept.list.get(key)
   if(!flock)kept.list.set(key,flock=strollFlock({seed:home.seed,count,row,home,hip:kit.hip,free:(x,z)=>clearOf(city,x-ox,z-oz,.15)&&dryAt(city,x-ox,z-oz)&&!onRoad(city,x-ox,z-oz)}))
   out.push({home,row,kit,count,flock})
 }
 return out
}
const hasty=(way,ox,oz)=>ox||oz?{...way,at(s,o){way.at(s,o);o[0]-=ox;o[1]-=oz;return o}}:way
function drawFour(s,city,scale,parts,at,free,begin,about,amount,seen){
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target,first=at,ground=city.floorAt
 for(const {home,row,kit,flock} of beastsOf(s,city,amount,about))for(const [i,a] of flock.at(s.time,s.startles??[]).entries()){
   const way=hasty(a.way,ox,oz);way.at(a.s,spot)
   const d=max(.15,hypot(spot[0]-cx,spot[1]-cz,1)),px=scale*row.long/d
   if(px<3||seen&&d>14&&!seen(spot[0],home.line?home.y:.2,spot[1],.5))continue
   let level=beastLevel(px)
   while(level>0&&at-first+[260,700,1700,3600,7000][level]>free)level--
   if(at-first+260>free)return at
   const end=drawBeast(parts,at,kit,{...a,way,time:s.time,seed:home.seed%9973+i},level,home.line?()=>home.y:ground)
   begin(at,end,{name:row.name,label:row.label,seed:home.seed,i});at=end
 }
 return at
}
const spot=[0,0,0]
const states=[],list=[],none=[]
// Whoever walks through a flock does not walk through a bird: it steps aside as they come and
// back when they have passed. How far depends on where they are now, and on nothing before.
const BERTH=1.05
export function makeWay(state,j,passers,stride){
 const mode=state[j+9]
 if(mode!==MODES.stand&&mode!==MODES.walk&&mode!==MODES.peck&&mode!==MODES.preen)return
 let u=0,v=0,closest=BERTH
 for(const a of passers){
   const dx=state[j]-a.x,dz=state[j+2]-a.z,d=hypot(dx,dz)
   if(d>=BERTH)continue
   const k=(BERTH-d)/(d||1)*.75
   u+=dx*k;v+=dz*k;closest=min(closest,d)
 }
 if(closest>=BERTH)return
 const way=hypot(u,v),cut=min(1,.8/(way||1))
 state[j]+=u*cut;state[j+2]+=v*cut
 // It uses its legs for that, and looks where it goes.
 if(way>.03){
   const turn=atan2(u,v)-state[j+6],near=min(1,(BERTH-closest)*2.5)
   state[j+6]+=near*(turn-2*PI*round(turn/(2*PI)))
   state[j+9]=MODES.walk;state[j+10]+=way*cut/stride
 }
}
// A bird that is this small in the picture is a speck. Everybody else has a head and legs as
// far as there is room.
const tiny=px=>px<6
const leastOf=b=>tiny(b.px)?SPECK:solidsOf(b.kit,0,b.folded)
// Draws whoever is large enough to be seen into the packet of what moves, the nearest as
// fine as they look. free: how many solids there is room for. Returns how many it used.
export function drawAnimals(s,city,scale,parts,at,free,begin,seen=null,crowd=null){
 const amount=min(1.4,s.wildlife??1),first=at,floorOf=city?(city.floorAt??=(x,z)=>max(.003,standsAt(city.ground,city.floor,x,z))):()=>0
 // Whom somebody has asked for comes first, everywhere and at any hour.
 if(s.made?.length)at=drawAsked(s,scale,parts,at,free,begin,floorOf)
 if(!city?.roosts||!(amount>0)||s.weather>.92)return at
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target
 list.length=0
 let n=0
 for(const q of flocksOf(s,city,amount)){
   const state=q.flock.at(s.time,s.startles??[],states[n]?.length>=q.count*STRIDE?states[n]:states[n]=new Float32Array(max(64,q.count)*STRIDE)),kit=birdOf(q.row)
   n++
   const passers=crowd&&(q.home.kind==='square'||q.home.kind==='lawn')&&q.far<45?crowd.filter(a=>!a.car&&hypot(a.x+ox-q.home.x,a.z+oz-q.home.z)<q.home.r+2):none
   for(let i=0;i<q.count;i++){
     const j=i*STRIDE;state[j]-=ox;state[j+2]-=oz
     if(passers.length)makeWay(state,j,passers,kit.stride)
     const x=state[j],y=state[j+1],z=state[j+2],d=max(.12,sqrt((x-cx)**2+(y-cy)**2+(z-cz)**2)),px=scale*q.row.long/d
     if(px<(q.home.kind==='wide'?.7:1.6)||seen&&d>14&&!seen(x,y,z,.4+d*.02))continue
     list.push({q,kit,state,j,i,px,x,y,z,folded:state[j+11]<.25})
   }
 }
 list.sort((a,b)=>b.px-a.px)
 // Nobody is left out because the nearest have taken all the room: there is a place for the
 // simplest form of all of them first. What is left makes the nearest finer, one after the
 // other, and none of them takes more than a third of it for its feathers.
 const room=free-(at-first)-min(500,.12*free)
 let spare=room,all=list.length,dots=all
 for(const b of list)spare-=leastOf(b)
 // The smallest of a crowd become even simpler before anybody has to stay away.
 while(spare<0&&dots&&tiny(list[dots-1].px)){spare+=SPECK-DOT;dots--}
 while(spare<0&&all)spare+=--all>=dots?DOT:leastOf(list[all])
 for(let k=0;k<all;k++){
   if(k>=dots){
     const b=list[k],end=drawDot(parts,at,b.kit,b.state,b.j)
     begin(at,end,{name:b.q.row.name,label:b.q.row.label,seed:b.q.home.seed,i:b.i});at=end
     continue
   }
   const b=list[k],own=leastOf(b)
   let level=tiny(b.px)?-1:birdLevel(b.px),end
   while(level>0){
     const more=solidsOf(b.kit,level,b.folded)-own
     if(more<=(level>1?spare/3:spare)){spare-=more;break}
     level--
   }
   end=level<0?drawSpeck(parts,at,b.kit,b.state,b.j):drawBird(parts,at,b.kit,b.state,b.j,level,s.time,(b.q.home.seed+b.i*7919)>>>0,1)
   if(end>at)begin(at,end,{name:b.q.row.name,label:b.q.row.label,seed:b.q.home.seed,i:b.i})
   at=end
 }
 const about=living(city.roosts.town,monthOf(s.date),s.hour??12,s.alt??.5)
 at=drawFour(s,city,scale,parts,at,free-(at-first),begin,about,amount,seen)
 return drawNight(s,city,scale,parts,at,free-(at-first),begin,about,amount)
}
// Who can be heard, the nearest first, for whoever makes the sounds: where a flock is, how
// many they are, whether they are on the wing, and their voice as species.js describes it.
export function voicesOf(s,city,most=12){
 if(!city?.roosts||!((s.wildlife??1)>0))return []
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target,out=[]
 for(const q of flocksOf(s,city,min(1.4,s.wildlife??1))){
   if(!q.row.voice)continue
   // They come the nearest first, so nobody farther away has to be placed.
   if(out.length>=1.5*most)break
   const a=q.flock.at(s.time,s.startles??[],heard.length>=q.count*STRIDE?heard:heard=new Float32Array(q.count*STRIDE)),x=a[0]-ox,z=a[2]-oz
   out.push({name:q.row.name,voice:q.row.voice,count:q.count,at:[x,a[1],z],away:hypot(x-cx,a[1]-cy,z-cz),flying:a[9]>=MODES.flap&&a[9]<=MODES.land,startled:a[9]===MODES.rise,seed:q.home.seed})
 }
 return out.sort((a,b)=>a.away-b.away).slice(0,most)
}
let heard=new Float32Array(64*STRIDE)
