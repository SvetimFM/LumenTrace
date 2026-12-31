// Who lives here now. The map says where animals are at home (roosts.js), the table of
// species who they are (species.js), and the clock what they do (flock.js). Nothing is
// remembered from picture to picture: the same scene has the same birds in the same places.
import {roostsOf,clearance} from './roosts.js?v=a24778a34563'
import {flightExposure} from './weather.js?v=a24778a34563'
import {living} from './species.js?v=a24778a34563'
import {squareFlock,airFlock,STRIDE,MODES,huntingGround,peregrinePair} from './flock.js?v=a24778a34563'
import {drawAsked} from './made-animal.js?v=a24778a34563'
import {roadAlarms} from './flock-traffic.js?v=a24778a34563'
import {onsets} from './onsets.js?v=a24778a34563'
import {beastOf,beastLevel,drawBeast} from './beasts.js?v=a24778a34563'
import {strollFlock} from './strollers.js?v=a24778a34563'
import {floatFlock,rideWave} from './afloat.js?v=a24778a34563'
import {waterplane} from './wakes.js?v=a24778a34563'
import {nearWater,paddleField} from './paddle-wakes.js?v=a24778a34563'
import {driftAt} from './drift-waves.js?v=a24778a34563'
import {columnAt} from './water-column.js?v=a24778a34563'
import {birdOf,birdLevel,drawBird,drawSpeck,solidsOf,SPECK,DOT,drawDot} from './birds.js?v=a24778a34563'
import {flutterKit,flutterLevel,drawFlutter,mothAt,batAt} from './flutters.js?v=a24778a34563'
import {clearOf,dryAt,poolAt,onRoad} from './traffic.js?v=a24778a34563'
import {standsAt} from './pavement.js?v=a24778a34563'
import {spots} from './cities.js?v=a24778a34563'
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
// Each outdoor chart may serve a sequence of rooms at the same location.
// Keep only the collision data and height field. Retaining a district from
// a flock's ground callback would also keep its entire old mesh alive.
const courts=new WeakMap()
function outdoor(city){
 if(!city.boundaries||!city.roosts)return city
 const {roosts}=city
 let ground=courts.get(roosts)
 if(!ground){
   const {routes,plan,boundaries,water,houses,floor,ground:land}=city
   ground={roosts,routes,plan:{parked:plan?.parked},boundaries,water,houses,
     floorAt:(x,z)=>max(.003,standsAt(land,floor,x,z))}
   courts.set(roosts,ground)
 }
 city.floorAt??=ground.floorAt
 return ground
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
// A hunting territory is fixed to the map. Within each, prefer rich
// feeding sites with room to turn. Camera distance and the view frustum
// may cull the pair but can never move it to a different flock.
const territories=new WeakMap()
function huntingSites(city,month,ground){
 let cache=territories.get(city)
 if(!cache)territories.set(city,cache={months:new Map(),over:clearance(city.roosts.sky),pairs:new WeakMap()})
 if(cache.months.has(month))return cache.months.get(month)
 const {town,homes,ox=0,oz=0}=city.roosts,about=living(town,month,12,.5),best=new Map()
 for(const home of homes){
   if(home.kind!=='square'||whoAt(home,about)?.row.name!=='rock-pigeon')continue
   const {x,z}=home,i=round(x/260),j=round(z/260),key=i+','+j
   const merit=2*home.r+3*(home.lot*7.31%1)-.12*hypot(x-260*i,z-260*j)
   if(merit<=(best.get(key)?.merit??-Infinity))continue
   const route=huntingGround(home,ground(x-ox,z-oz),cache.over)
   if(route)best.set(key,{home,route,merit})
 }
 const sites=new Map([...best.values()].map(q=>[q.home,q.route]))
 cache.months.set(month,sites)
 return sites
}
function watch(city,flock,row,home,route,ground){
 const {pairs,over}=territories.get(city)
 if(!pairs.has(flock)){
   const {ox=0,oz=0}=city.roosts
   pairs.set(flock,peregrinePair(flock,row,home,route,over,(x,z)=>ground(x-ox,z-oz)))
 }
 return pairs.get(flock)
}
// The flocks within sight of a point: {home,row,flock,count}. amount: the control of the page.
export function flocksOf(s,city,amount=1,waterBox=null){
 city=outdoor(city)
 const {homes,town}=city.roosts,[cx,,cz]=s.target,ox=s.ox||0,oz=s.oz||0,sun=s.alt??.5
 const about=living(town,monthOf(s.date),s.hour??12,sun),wet=flightExposure(s),out=[]
 const ground=city.floorAt??=(x,z)=>max(.003,standsAt(city.ground,city.floor,x,z))
 const falcon=!waterBox&&sun>.08&&wet<.25&&amount>0&&about.find(q=>q.row.name==='peregrine')?.row
 const sites=falcon?huntingSites(city,monthOf(s.date),ground):null
 const starts=onsets(s)
 for(const home of homes){
   if(waterBox&&!nearWater(home,waterBox,ox,oz))continue
   const far=waterBox?0:hypot(home.x-ox-cx,home.z-oz-cz)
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
   const group=flockAt(city,home,row,count,ground),cues=roadAlarms(s,city,home,row,starts)
   if(row.name==='rock-pigeon'&&count>=5&&sites?.has(home)){
     const {hunter,prey}=watch(city,group,falcon,home,sites.get(home),ground)
     out.push({home,row,count,far,flock:prey,cues},
       {home:{...home,kind:'sky',seed:(home.seed^0x471c581b)>>>0},row:falcon,count:1,far,flock:hunter,cues})
   }else out.push({home,row,count,far,flock:group,cues})
 }
 return out.sort((a,b)=>a.far-b.far)
}

// Physics uses a swept volume. It never depends on the framing of a
// photograph. Skip the species and alarm queries when the water is empty.
export function swimmingAt(s,city,box){
 const amount=min(1.4,s.wildlife??1)
 const near=amount&&!(s.weather>.92)&&city?.roosts?.homes?.some(home=>nearWater(home,box,s.ox||0,s.oz||0))
 if(!near&&!s.made?.some(r=>r.does?.shoal))return null
 return paddleField(s,near?flocksOf(s,city,amount,box):[],box)
}

// Whoever flies by night: bats over lawns, water and squares, moths about the lamps nearest
// to the camera. Not in the rain, and not in the cold.
const pose=new Float64Array(8)
function drawNight(s,city,scale,parts,at,free,begin,about,amount){
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target,first=at
 if(flightExposure(s)>.25)return at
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
 city=outdoor(city)
 const {ox=0,oz=0}=city.roosts,[cx,,cz]=s.target,out=[],wet=flightExposure(s)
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
// Fit the whole flock at one angular resolution. A distant flock should
// not take the legs and folded wings off the birds at the photographer's
// feet. Start with two facets for every bird, then promote the ones
// with the largest projected error. The six sorted queues share one
// list. Each cursor visits a bird at most once per level.
const widths=[0,1.6,6,9,26,80,320]
const next=new Uint32Array(widths.length)
function fitBirds(room){
 const all=max(0,min(list.length,floor(room/DOT)))
 let spare=room-all*DOT
 for(let i=0;i<all;i++){
   const b=list[i]
   b.step=0;b.cost=DOT;b.goal=b.px<6?1:birdLevel(b.px)+2
 }
 next.fill(0)
 while(spare>=SPECK-DOT){
   let best=0,step=0
   for(let k=1;k<widths.length;k++){
     // At higher levels the previous queue must be served first.
     const end=k===1?all:next[k-1]
     let i=next[k]
     while(i<end&&list[i].step<k-1)i++
     next[k]=i
     if(i>=end||list[i].goal<k)continue
     const error=list[i].px/widths[k]
     if(error>best){best=error;step=k}
   }
   if(!step)break
   const b=list[next[step]++]
   const cost=step===1?SPECK:solidsOf(b.kit,step-2,b.folded)
   if(cost-b.cost>spare)continue
   spare-=cost-b.cost;b.step=step;b.cost=cost
 }
 return all
}
// Draws whoever is large enough to be seen into the packet of what moves, the nearest as
// fine as they look. free: how many solids there is room for. Returns how many it used.
export function drawAnimals(s,city,scale,parts,at,free,begin,seen=null,crowd=null){
 const amount=min(1.4,s.wildlife??1),first=at,floorOf=city?(city.floorAt??=(x,z)=>max(.003,standsAt(city.ground,city.floor,x,z))):()=>0
 // Whom somebody has asked for comes first, everywhere and at any hour.
 let field
 function waves(x,y,z,yaw,length,width){
   if(!crowd?.length)return null
   if(!field){
     const fleet=crowd.filter(a=>a.car&&a.row?.plan==='boat')
     field=waterplane(fleet,fleet[0]?.step?.time??s.time)
   }
   return field(x,y,z,yaw,length,width)
 }
 if(s.made?.length)at=drawAsked(s,scale,parts,at,free,begin,floorOf,city?.water&&{level:(x,z)=>poolAt(city,x,z),waves})
 if(!city?.roosts||!(amount>0)||s.weather>.92)return at
 const ox=s.ox||0,oz=s.oz||0,[cx,cy,cz]=s.target
 list.length=0
 let n=0
 const groups=flocksOf(s,city,amount)
 const wash=paddleField(s,groups,[cx-28,0,cz-28,cx+28,0,cz+28])
 for(const q of groups){
   const state=q.flock.at(s.time,q.cues??s.startles??[],states[n]?.length>=q.count*STRIDE?states[n]:states[n]=new Float32Array(max(64,q.count)*STRIDE)),kit=birdOf(q.row)
   n++
   const passers=crowd&&(q.home.kind==='square'||q.home.kind==='lawn')&&q.far<45?crowd.filter(a=>!a.car&&hypot(a.x+ox-q.home.x,a.z+oz-q.home.z)<q.home.r+2):none
   for(let i=0;i<q.count;i++){
     const j=i*STRIDE;state[j]-=ox;state[j+2]-=oz
     if(q.home.kind==='water'){
       rideWave(state,j,q.row,waves)
       const x=state[j],z=state[j+2]
       if(abs(x-cx)<28&&abs(z-cz)<28){
         const radius=.14*q.row.long,w=columnAt(s,x,z,radius)
         if(abs(w.level-state[j+1])<.48){
           if(wash)wash(w,x,z,s.time,radius,0,q.flock,i)
           if(s.made?.length)driftAt(s,w,x,z,radius)
           const angle=state[j+6],d=Math.sin(angle),c=cos(angle)
           state[j+1]+=w.height-w.level
           state[j+7]+=Math.atan(w.dx*d+w.dz*c)
           state[j+8]+=Math.atan(w.dz*d-w.dx*c)
         }
       }
     }
     if(passers.length)makeWay(state,j,passers,kit.stride)
     const x=state[j],y=state[j+1],z=state[j+2],d=max(.12,sqrt((x-cx)**2+(y-cy)**2+(z-cz)**2)),px=scale*q.row.long/d
     if(px<(q.home.kind==='wide'?.7:1.6)||seen&&d>14&&!seen(x,y,z,.4+d*.02))continue
     list.push({q,kit,state,j,i,px,x,y,z,folded:state[j+11]<.25})
   }
 }
 list.sort((a,b)=>b.px-a.px)
 // Keep some space for the other animals as well.
 const room=free-(at-first)-min(500,.12*free)
 const all=fitBirds(room)
 for(let k=0;k<all;k++){
   if(!list[k].step){
     const b=list[k],end=drawDot(parts,at,b.kit,b.state,b.j)
     begin(at,end,{name:b.q.row.name,label:b.q.row.label,seed:b.q.home.seed,i:b.i});at=end
     continue
   }
   const b=list[k],level=b.step-2
   const end=level<0?drawSpeck(parts,at,b.kit,b.state,b.j):drawBird(parts,at,b.kit,b.state,b.j,level,s.time,(b.q.home.seed+b.i*7919)>>>0,1)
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
   const a=q.flock.at(s.time,q.cues??s.startles??[],heard.length>=q.count*STRIDE?heard:heard=new Float32Array(q.count*STRIDE)),x=a[0]-ox,z=a[2]-oz
   out.push({name:q.row.name,voice:q.row.voice,count:q.count,at:[x,a[1],z],away:hypot(x-cx,a[1]-cy,z-cz),flying:a[9]>=MODES.flap&&a[9]<=MODES.land,startled:a[9]===MODES.rise,seed:q.home.seed})
 }
 return out.sort((a,b)=>a.away-b.away).slice(0,most)
}
let heard=new Float32Array(64*STRIDE)
