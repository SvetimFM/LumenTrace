// Short, repeatable starting conditions. The only instructions after arrival
// are ordinary edits. No choreography, separate clocks or extra frame loop.
import {street,places,attach,trafficAt} from './streets.js?v=a24778a34563'
import {tableOf,answer} from './conversation.js?v=a24778a34563'
import {eyesOnFoot} from './actors.js?v=a24778a34563'
import {walk,clear,cycle,pauseStep,waitingHere,canWait} from './scramble.js?v=a24778a34563'
import {spots} from './cities.js?v=a24778a34563'
import {standsAt} from './pavement.js?v=a24778a34563'
import {carryHulls,hullsOf} from './immersion.js?v=a24778a34563'
import {snout,cheekPoint} from './swim-pose.js?v=a24778a34563'
import {stageShoal,shoalAt} from './shoal.js?v=a24778a34563'
import {stroke,pushWater} from './stir.js?v=a24778a34563'
import {stageRace,raceCourse,frameCourse,underway,raceReading,frameDuck,frameRacers,frameLeaf,strokesLeft,splashBehind,splashRace,standings} from './floating-race.js?v=a24778a34563'
import {swapJournal} from './world-edits.js?v=a24778a34563'
import {filmScale} from './world.js?v=a24778a34563'
import {frameFrom} from './solids.js?v=a24778a34563'
import {add,remove,change,ready,live} from './made.js?v=a24778a34563'
import {impactHistory,waterBase,basinSubject} from './water.js?v=a24778a34563'
import {liquidHit} from './impacts.js?v=a24778a34563'
import {thrown,TICK} from './throw.js?v=a24778a34563'
import {streetHeat,flowing,valve} from './street-heat.js?v=a24778a34563'
import {flocksOf} from './animals.js?v=a24778a34563'
import {conditions,turned} from './weather.js?v=a24778a34563'
import {runoff,wetCloth} from './awning.js?v=a24778a34563'
import {MODES,STRIDE} from './flock.js?v=a24778a34563'

const rain={rain:1,snow:0,forecast:2,weatherStrength:.8,past:undefined}
const snow={rain:0,snow:.08,forecast:3,weatherStrength:.45,past:undefined}
// The crossing's asphalt rises 36 mm above the survey datum at the
// fire ring. The pavement around the Paris drain is at 122 mm.
const hearth=[-3.5,.036,-2.7],square=[-50.5,.122,-9.89]
export const scenes=[
 {id:'wake',key:'venice',city:'Venice',title:'Across the wake',hour:17,
  hint:'Ride the rowing boat or follow the duck. Tap the water beside it to change the current.',
  camera:{time:17.75,rate:.4,target:[-94.4,2.12,-117.6],yaw:1.13,pitch:.22,lens:25,focus:13}},
 {id:'awning',key:'venice',city:'Venice',title:'Under the awning',hour:20.85,
  hint:'Take a seat and wave to the guest opposite. Listen to the voices as rain hits the canvas.',
  camera:{time:17.75,rate:1,wind:.09,rain:0,snow:0,forecast:0,weatherStrength:1,past:undefined,
     target:[-87.22,1.36,-63.51],yaw:0.98793,pitch:-0.00809,lens:24.5,ev:1.27,focus:8.648}},
 {id:'rain',key:'tokyo',city:'Tokyo',title:'Shibuya in rain',hour:20.5,
  hint:'Join the crossing. Raise the wind under an umbrella or lay snow and watch the traffic.',
  camera:{...rain,time:9,rate:.75,wind:.34,target:[33.19,1.665,-20.52],yaw:-.59,pitch:-.195,lens:20.9,ev:1.16,focus:17.4}},
 {id:'flock',key:'paris',city:'Paris',title:'Peregrine',hour:11,
  hint:'Start the fountain before the falcon dives. Replay with the water off.',
  camera:{time:6.7,rate:.45,target:[-50.9,1.27,-16.09],yaw:-.04,pitch:-.025,focus:5.6,lens:29}},
 {id:'fire',key:'tokyo',city:'Tokyo',title:'Fire and water',hour:20.5,
  hint:'Can you put the fire out? Aim at a log or open the full jet. Hot embers can flare up again.',
  camera:{time:8,wind:0,rain:0,forecast:0,past:undefined,people:0,traffic:0,snow:.004,
     lens:42,target:[-6.54,1.1,-3.6],pitch:.226,yaw:1.28,focus:3.25,ev:.33}},
 {id:'skip',key:'alpine/8322/0/0',field:'alpine',seed:8322,city:'Mirror Lake',title:'Skipping stones',hour:15,
  hint:'Adjust the tilt and spin. Choose Aim, then tap the lake to throw in that direction.',
  camera:{time:8,rate:.37,wind:.22,rain:0,weather:.025,wildlife:1,target:[20.2,.54,8.17],yaw:.46,pitch:.066,lens:28,focus:6.8,ev:.6}},
 {id:'shoal',key:'alpine/8322/0/0',field:'alpine',seed:8322,city:'Mirror Lake',title:'In the shallows',hour:11,
  hint:'Tap the lake to scatter the minnows. Can you steer them into the grass before the trout turns?',
  camera:{time:8,rate:.48,wind:.18,rain:0,weather:.025,wildlife:1,target:[19.85,1.29,11.5],yaw:.182,pitch:.883,lens:30,focus:1.755,ev:.24}},
 {id:'race',key:'alpine/8322/0/0',field:'alpine',seed:8322,city:'Mirror Lake',title:'Duck race',hour:16,
  hint:'Pick a lane and a course. Tap the water to splash toward the nearest duck, or use Splash to push yellow from behind.',
  camera:{time:8,rate:1,wind:.26,rain:0,weather:.03,wildlife:1,target:[18.72,1.38,13.08],yaw:3.079,pitch:.127,lens:31,focus:9,ev:.49}}
]
export const findScene=id=>scenes.find(q=>q.id===id)
export async function startingScene({id,key,hour,camera,field,seed,city}){
 let base
 if(field){
   const {generateField,frameField}=await import('./field.js?v=a24778a34563')
   if(!places.has(key))attach(key,generateField(field,seed))
   base=frameField(street(key,city,'2026-06-12',hour),field)
   Object.assign(base,{seed,ox:0,oz:0})
 }else if(!places.has(key)){
   const response=await fetch('./locations/'+key+'.json?v=a24778a34563')
   if(!response.ok)throw Error('Could not load the map')
   attach(key,await response.json())
 }
 if(!base)base=street(key,spots.find(q=>q[1]===key)[0],'2026-06-14',hour)
 const s={...base,...camera,target:camera.target.slice()}
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 if(id==='wake'||id==='skip'||id==='race'||id==='shoal')await Promise.all([ready(id==='race'?['toy','shape']:['toy']),import('./falling.js?v=a24778a34563')])
 if(id==='race')stageRace(s)
 if(id==='shoal'){await ready(['animal','shape']);stageShoal(s)}
 if(id==='flock')await ready(['fountain'])
 if(id==='fire'){
   await ready(['fire','fountain'])
   add(s,{what:'fire:campfire',at:hearth,does:{since:0}})
 }
 if(id==='flock'||id==='fire')add(s,{what:'fountain:jet',at:nozzle(id),does:{closed:true}})
 return s
}
// Keep the shoreline and the hearth within the opening gate.
// Only set the opening lens. Panning and zooming afterwards are manual.
export function frameShore(s,entry,aspect){
 if(entry.field!=='alpine'&&entry.id!=='fire'&&entry.id!=='awning'&&entry.id!=='rain'||!Number.isFinite(aspect)||aspect<=0)return
 const base={...s,lens:entry.camera.lens}
 const fit=filmScale(base,1,2/3)/filmScale(base,1,1/aspect)
 const room=entry.id==='rain'?fit*1.34:entry.id==='awning'?fit*1.54:entry.id==='fire'?Math.min(fit*1.64,1.56/aspect):fit*(entry.id==='race'?1.035:1.12)
 s.lens=Math.max(12,base.lens*Math.min(1,room))
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
}
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export async function prepareScene(entry,aspect=globalThis.innerWidth/globalThis.innerHeight,room){
 const [s,{warm}]=await Promise.all([startingScene(entry),import('./stream.js?v=a24778a34563')])
 frameShore(s,entry,aspect)
 if(entry.id==='race'&&!reduced())Object.assign(s,frameRacers(s,aspect))
 // The actual swimmers and bed are now known. Compile their passes
 // while the district worker builds the map. Nothing waits for them
 // unless the packed view actually needs to show a submerged surface.
 room?.prepareStreet?.(s.made?.some(({what,at:[x,y,z]})=>basinSubject(what)&&y<waterBase(s,x,z)-.01))
 return warm(s)
}
const nozzle=id=>id==='flock'?square:hearth
const jet=(s,id)=>s.made?.find(r=>r.what==='fountain:jet'&&(id==='fire'&&r.does?.hearth||r.at[0]===nozzle(id)[0]&&r.at[2]===nozzle(id)[2]))
const rower=city=>city?.population?.find(a=>a.car&&a.row?.name==='sandolo'&&a.seed===.3309103746432811)
// Release a real floating object over the port side, clear of the oar.
// Its initial velocity is that of the boat. From here the ordinary
// throw, buoyancy and wake solvers take over, including after a seek.
export function dropDuck(s,city){
 const a=rower(city)
 if(!a||s.made?.some(r=>r.what==='toy:duck'))return
 const c=Math.cos(a.angle),d=Math.sin(a.angle)
 const [id]=add(s,{what:'toy:duck',at:[a.x-1.55*c,(a.lift??0)+.65,a.z+1.55*d],turn:[a.angle-.8,0,0],does:{releaseYaw:a.angle}})
 thrown(s,id,[a.vx??0,0,a.vz??0])
 return id
}
// The lake experiments own just the last cast. Any stones the player placed
// in the world by hand stay where they were, including across a rewind.
const cast=r=>r?.what==='toy:pebble'&&r.does?.cast
const lastCast=s=>s.made?.findLast(cast)
const hand=[22.5,.32,8]
const shore=s=>[hand[0]-(s.ox||0),hand[1],hand[2]-(s.oz||0)]
function alongside(x,z,dx,dz,y,up,lead=0,bearing=0){
 const r=Math.hypot(dx,dz-lead)
 const c=Math.cos(bearing),d=Math.sin(bearing)
 return {target:[x+dx*c+dz*d,y,z-dx*d+dz*c],yaw:bearing+Math.atan2(-dx,lead-dz),pitch:Math.atan2(y-up,r),focus:Math.hypot(r,y-up)}
}
// A release remembers the heading of the gunwale. Looking back
// along it makes the change of course visible and keeps the horizon
// steady as the duck tumbles. Allow space above a high first bounce.
const overboard=s=>s.made?.find(r=>r.what==='toy:duck'&&Number.isFinite(r.does?.releaseYaw))
export function frameWake(s){
 const r=overboard(s)
 if(!r)return null
 const p=live.get(r.id),fall=r.does.fall
 const moving=p&&fall?.p&&p.release===fall.k
 const [x,y,z]=moving?[p.x,p.y,p.z]:r.at
 const level=waterBase(s,x,z)
 const rise=Math.max(0,y-level-.07)
 const reach=1+.55*rise
 return alongside(x,z,-.32*reach,.675*reach,level+.191,level+.068+.92*rise,0,r.does.releaseYaw)
}
// An oblique handful of water leaves the camera and lands where the
// player taps. The button is a short toss straight ahead. Only the
// water history changes. The current acts on anything in its path.
export function splashWake(s,hit){
 if(!overboard(s)||hit&&!liquidHit(s,hit))return false
 const [x,,z]=s.target
 const dx=hit?hit[2]-x:.56*Math.sin(s.yaw)
 const dz=hit?hit[4]-z:.56*Math.cos(s.yaw)
 const d=Math.hypot(dx,dz)
 return d>.001&&pushWater(s,x+dx,z+dz,3.2*dx/d,3.2*dz/d,1.05)
}
// Hold the waterline. Following the spin, the bounce or the sinking
// stone vertically would hide the very motion this view is for.
export function frameStone(s){
 const r=lastCast(s),p=r&&live.get(r.id)
 const moving=p&&r.does.fall?.p&&p.release===r.does.fall.k
 const [x,,z]=r?.at??shore(s)
 return alongside(moving?p.x:x,moving?p.z:z,-1.66,.46,.272,.14,-.044,r?.does?.bearing??0)
}
// Pick the bird nearest the first patch of open water at the opening
// instant. Keep its identity through a crossing, a splash or a seek.
const swimmer=new WeakMap()
export function frameMallard(s,city){
 if(!city?.roosts||s.wildlife===0||s.weather>.92)return null
 const [x,,z]=shore(s),edge=z+4.5
 const q=flocksOf(s,city,Math.min(1.4,s.wildlife??1),[x,0,edge,x,0,edge])
   .find(q=>q.row.name==='mallard')
 if(!q)return null
 let spot=swimmer.get(q.flock)
 if(!spot){
   const out=new Float32Array(q.count*STRIDE)
   const initial=q.flock.at(findScene('skip').camera.time,[],out)
   let near=Infinity,j=0
   for(let i=0;i<q.count*STRIDE;i+=STRIDE){
     const distance=Math.hypot(initial[i]-hand[0],initial[i+2]-(hand[2]+4.5))
     if(distance<near){j=i;near=distance}
   }
   swimmer.set(q.flock,spot={j,out})
 }
 const {j,out}=spot,state=q.flock.at(s.time,q.cues??s.startles??[],out)
 return alongside(state[j]-(s.ox||0),state[j+2]-(s.oz||0),-.8,-.33,.211,.097)
}
// An automatic impact remains on the physics tape. The playhead's
// change marker belongs to the action that caused it. Otherwise dropping
// a duck replaces Get aboard with a series of jumps to its bounces.
export function sceneChanges(entry,s){
 const events=s.journal?.events
 if(entry.id!=='skip'&&entry.id!=='race')return events?.filter(({time,changes})=>{
   const pulse=changes.ripples?.at(-1)
   return pulse?.length!==7||pulse[2]!==time||Object.keys(changes).some(k=>k!=='ripples'&&k!=='ripple')
 })
 return events?.filter(q=>{
   const hit=q.changes.ripples?.at(-1)
   return entry.id==='race'&&stroke(hit)&&hit[2]===q.time||
     Object.values(q.changes).some(r=>(entry.id==='skip'?cast(r):r?.does?.racer)&&r.does.fall?.p)
 })
}
// Only the bearing comes from the pick. No target position, time or
// contact count is passed to the rigid body. The throw can fall short.
export function aimThrow(s,hit){
 if(!liquidHit(s,hit))return null
 const [x,,z]=shore(s),dx=hit[2]-x,dz=hit[4]-z
 return Math.hypot(dx,dz)<.05?null:Math.atan2(dx,dz)
}
export function throwStone(s,{speed=18,tilt=12,spin=130,bearing=0}={}){
 const pitch=-tilt*Math.PI/180,axis=frameFrom(bearing,pitch).slice(3,6)
 const old=lastCast(s)
 if(old)remove(s,old.id)
 const [id]=add(s,{what:'toy:pebble',at:shore(s),turn:[bearing,pitch,0],does:{cast:true,...bearing&&{bearing}}})
 thrown(s,id,[speed*Math.sin(bearing),0,speed*Math.cos(bearing)],axis.map(x=>spin*x))
 return id
}
// Both launches are made by the same rigid bodies as Skipping stones
// and the ride in Venice. Only the release point and speed are chosen.
// No fish receives the command. The disturbance travels through water.
export function lakeToy(s,toy){
 const boundary=hullsOf(s)
 if(toy==='pebble'){
   const id=throwStone(s,{speed:20.7,tilt:12,spin:130,bearing:Math.atan2(-2.52,4.55)})
   carryHulls(boundary,s)
   return id
 }
 if(toy!=='duck')return
 const old=s.made?.find(r=>r.what==='toy:duck'&&r.does?.shallows)
 if(old)remove(s,old.id)
 const [id]=add(s,{what:'toy:duck',at:[20.06-(s.ox||0),.36,12.11-(s.oz||0)],turn:-.59,does:{shallows:true}})
 thrown(s,id,[-.27,0,.42])
 carryHulls(boundary,s)
 return id
}
function hunter(school){
 if(school)for(const q of school.values())if(q.body.prey)return q
}
export function frameTrout(s,aspect=1.5){
 const school=shoalAt(s),trout=hunter(school)
 if(!trout)return
 // A continuous centre of mass avoids a cut when the quarry changes.
 const p=trout.state
 let x=0,y=0,z=0,n=0
 for(const {body,state:q} of school.values())if(body.name===trout.body.prey){
   x+=q[0]-p[0];y+=q[1]-p[1];z+=q[2]-p[2];n++
 }
 if(n){x/=n;y/=n;z/=n}
 // The chase fits the wide lens. As the operator zooms, track
 // first the body, then the near eye. Use the same skull motion
 // that moves the intake and the skin, without any frame history.
 const yaw=.217,u=Math.sin(yaw),v=Math.cos(yaw)
 const side=x*v-z*u,along=x*u+z*v
 const lens=s.lens||30,zoom=lens/Math.min(30,s.start?.[5]||30)
 const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
 const wide=1-ease((zoom-1)/1.25),close=ease((zoom-2)/2.3)
 const face=close?cheekPoint(trout.body,p,yaw):p
 // Centre a wide chase halfway to the school when it is nearer.
 // Foreshortening puts the nearer body at risk of clipping. Move
 // only 40% when the trout is nearer. Smooth the crossover over
 // about one minnow length to avoid a step in tracking speed.
 const across=.43*side
 const forward=along*(.45-.05*along/Math.hypot(.1,along))
 const X=p[0]+wide*(across*v+forward*u)+close*(face[0]-p[0])
 const Y=p[1]+.5*wide*y+close*(face[1]-p[1])
 const Z=p[2]+wide*(forward*v-across*u)+close*(face[2]-p[2])
 // The near half of the film spans less water than the far half.
 // Give a trout swimming toward us that extra room. Track the
 // group smoothly even as the trout switches its attention.
 const room=.64*side**2+1.43*along**2+1.24*Math.max(0,along)**2
 // Even at the longest setting, allow for a turn head-on. The
 // horizontal field on a phone in portrait can be half as wide.
 const field=.16*trout.body.L*filmScale(s,1,aspect>0?1/aspect:2/3)
 const reach=Math.max(field,.00195*lens,Math.sqrt(1.04**2+wide*room))
 const water=waterBase(s,X,Z),depth=Math.max(0,water-Y)
 const height=.64*reach,r=.789*reach
 // Solve Snell's law at the central point. Focus at the mean
 // vergence of the two refracted pencils, as in the moving iris.
 const eta=1/1.333,m=1-eta*eta
 let t=r/(height+eta*depth)
 for(let i=0;i<3;i++){
   const c=1/Math.sqrt(1+m*t*t)
   t-=(t*(height+eta*depth*c)-r)/(height+eta*depth*c**3)
 }
 const pitch=Math.atan2(1,t),air=Math.hypot(height,height*t)
 const cr=Math.sqrt(1-(eta*Math.cos(pitch))**2)
 const a=depth*eta/cr,b=a*(Math.sin(pitch)/cr)**2
 const target=[X-r*u,water+height,Z-r*v]
 // In a wide shot leave a little more room for a turn toward the lens.
 const tilt=.034*wide
 return {target,yaw,pitch:pitch+tilt,focus:Math.cos(tilt)*2*(air+a)*(air+b)/(2*air+a+b)}
}
function scatter(s,hit,point){
 const p=hunter(shoalAt(s))?.state
 if(!p)return
 const u=Math.sin(p[6]),v=Math.cos(p[6])
 // A study moves the landing point of the same throw. Tapping in
 // the camera still uses the camera's bearing for a new throw.
 const x=point?.[0]??(hit?hit[2]:p[0]+.12*u)
 const z=point?.[1]??(hit?hit[4]:p[2]+.12*v)
 const yaw=hit?s.yaw:p[6]+Math.PI
 return pushWater(s,x,z,2.2*Math.sin(yaw),2.2*Math.cos(yaw),1.2)
}
// The hit selects a spot on the hearth, not a desired power level.
// A narrow nozzle has the same outlet speed law as the full ring.
// Selecting a different spot leaves the last hose interval on tape.
export function aimJet(s,hit){
 const fire=s.made?.find(q=>q.what==='fire:campfire')
 if(!fire||!hit||hit[0]===-2||!Number.isFinite(hit[2]+hit[3]+hit[4]))return null
 const [x,y,z]=fire.at
 if(hit[3]<y-.19||hit[3]>y+.62||Math.hypot(hit[2]-x,hit[4]-z)>.74)return null
 return [hit[2],y,hit[4]]
}
function hearthState(s){
 const fire=s.made?.find(r=>r.what==='fire:campfire')
 return fire&&streetHeat(s).byRecord.get(fire)
}
function jetControl(s,outlet,at){
 // The cursor is the landing point. Place the nozzle on the far
 // side of that point from the fire, clear of the wood and stones.
 const [x,,z]=s.made?.find(q=>q.what==='fire:campfire')?.at??hearth
 const yaw=Math.atan2(at[0]-x,at[2]-z)
 const water={at,turn:yaw,size:.27,does:{...outlet?.does,hearth:true,spout:true,since:s.time,closed:false}}
 if(outlet)change(s,outlet.id,water)
 else add(s,{what:'fountain:jet',...water})
}
export function intervene(id,s,city,launch){
 switch(id){
 case 'shoal':return scatter(s,launch?.hit,launch?.splash)
 case 'race':stageRace(s,launch,true);break
 case 'skip':throwStone(s,launch);break
 case 'wake':{
   const a=rower(city)
   if(a)s.riding={actor:[a.seed,1],seat:1}
   break
 }
 case 'awning':{
   if(launch?.wave)return greet(s,city)
   const input=launch?.gust?{wind:s.wind>=1?.09:1.82}:{forecast:s.forecast===2?0:2,weatherStrength:1}
   Object.assign(s,turned(s,input,{gradual:true}))
   break
 }
 case 'rain':{
   if(launch?.stop!=null&&city)pauseStep(s,trafficAt(s,city,undefined,true).find(companion))
   else if(launch?.gust)s.wind=s.wind>=1?.34:1.82
   else Object.assign(s,s.snow>0?rain:snow)
   break
 }
 case 'flock':
 case 'fire':{
   const outlet=jet(s,id),[x,y,z]=id==='fire'?(s.made?.find(q=>q.what==='fire:campfire')?.at??hearth):square
   if(id==='fire'&&launch?.jet)return jetControl(s,outlet,launch.jet)
   if(id==='fire'){
     if(flowing(outlet)){change(s,outlet.id,valve(outlet,s));break}
     const bed=hearthState(s)
     if(bed?.outAt!=null){
       // Start a new thermal interval on the same wood. The old
       // film, warm ground and the last drops in flight stay put.
       change(s,bed.r.id,{does:{...bed.r.does,since:s.time}})
       break
     }
   }
   const at=[x,id==='flock'&&city?standsAt(city.ground,city.floor,x,z):y,z]
   if(outlet){
     const next=valve(outlet,s)
     if(id==='fire')delete next.does.spout
     change(s,outlet.id,{at,...id==='fire'&&{size:1,turn:0},...next})
   }
   else add(s,{what:'fountain:jet',at})
   break
 }
 }
}
const actionName=(id,s)=>id==='awning'?(s.forecast===2?'Stop rain':'Start rain'):
 id==='shoal'?'Splash':id==='race'?(underway(s)?'Race again':'Start race'):id==='skip'?'Throw stone':id==='flock'?(flowing(jet(s,id))?'Stop fountain':'Start fountain'):id==='wake'?'Get aboard':
 id==='fire'?(flowing(jet(s,id))?'Close jet':hearthState(s)?.outAt!=null?'Relight':'Open jet'):(s.snow>0?'Bring rain':'Lay snow')
function squareBirds(s,city){
 if(!city?.roosts||s.wildlife===0)return
 const group=flocksOf(s,city,Math.min(1.4,s.wildlife??1))
   .find(q=>q.row.name==='rock-pigeon'&&Math.hypot(q.home.x-square[0],q.home.z-square[2])<1)
 if(group)return {count:group.count,state:group.flock.at(s.time,group.cues??s.startles??[])}
}
// Several birds can be sitting on distant roofs while the others feed.
// Fit the centre of the group with a smooth loss on squared separation.
// No camera history is needed, even when the timeline runs backwards.
export function frameFlock(s,city){
 const flock=squareBirds(s,city)
 if(!flock)return null
 const {state,count}=flock
 let x=0,y=0,z=0
 for(let pass=0;pass<=4;pass++){
   let X=0,Y=0,Z=0,total=0
   for(let i=0;i<count;i++){
     const j=i*STRIDE,a=state[j],b=state[j+1],c=state[j+2]
     const w=pass?25/(25+(x-a)**2+(y-b)**2+(z-c)**2):1
     X+=w*a;Y+=w*b;Z+=w*c;total+=w
   }
   x=X/total;y=Y/total;z=Z/total
 }
 const dx=x-(s.ox||0)-s.target[0],dy=y-s.target[1],dz=z-(s.oz||0)-s.target[2]
 const r=Math.hypot(dx,dz),focus=Math.hypot(r,dy)
 if(!(focus>.25))return null
 return {yaw:Math.atan2(dx,dz),pitch:-Math.atan2(dy,Math.max(.02,r)),focus}
}
// A reading from each system. Sample sparingly, including when seeking.
// An actual chair on the Riva del Vin. A different day can give
// its place to a guest. Never move the camera inside that person.
const cafe=city=>city?.shades?.find(q=>q.seed===1942470490)
const cafeSeat=city=>city?.spots?.find(q=>q.key===112474342)
function companyAt(city){
 const seat=cafeSeat(city)
 if(!seat)return
 return city.population?.find(a=>a.spot?.group===seat.group&&a.spot.key!==seat.key&&tableOf(a)?.people.length===1)
}
export function greet(s,city){
 const a=companyAt(city),view=frameCafe(s,city)
 if(!a||!view||answer(tableOf(a),s.greeting)?.end>s.time)return false
 const [x,y,z]=view.target
 // Save the greeting in metres from the guest, so a change of
 // district origin or a pan won't turn the head a second time.
 s.greeting=[s.time,a.spot.key,x-a.x,y-a.spot.floor,z-a.z]
 return true
}
export function frameCafe(s,city){
 const roof=cafe(city),seat=cafeSeat(city)
 if(!seat||!roof||seat.canopy?.seed!==roof.seed||
    city.population?.some(a=>a.spot?.key===seat.key))return
 return {target:[seat.x,seat.y+.78,seat.z],yaw:seat.yaw+.35,pitch:.052,focus:1.35}
}
// The first file from the station, including its return trip. The
// head and umbrella ride the crowd solver's planted feet. Keep the
// horizon on the far kerb while the shoulders dodge oncoming people.
const companion=a=>a.route?.diagonal&&a.route.companion
export function frameWalker(s,city){
 if(!city)return
 const a=trafficAt(s,city,undefined,true).find(companion)
 if(!a)return
 const {way:[[x,z],[X,Z]],turn}=a.route
 const u=Math.min(1,Math.max(0,(s.time-turn)/2.9)),v=u*u*(3-2*u)
 const yaw=Math.atan2(X-x,Z-z)+Math.PI*v
 return {target:eyesOnFoot(s,a,yaw),yaw,pitch:-.067,focus:6.6}
}
export function reading(id,s,city,following=false){
 if(id==='awning'){
   // The restaurant on the Riva del Vin. Discharge is kg per
   // metre per second, multiplied by the actual length of its edge.
   const a=cafe(city)
   if(!a)return ''
   const {rate}=runoff(a,wetCloth(s,conditions(s)))
   return (120*a.w*rate).toFixed(1)+' L/min'
 }
 if(id==='race')return raceReading(s)
 if(id==='shoal'){
   const school=shoalAt(s),trout=hunter(school)
   if(!trout)return ''
   const [x,y,z]=snout(trout.body,trout.state)
   let d=Infinity
   for(const {body,state:q} of school.values())if(body.name===trout.body.prey)
     d=Math.min(d,Math.hypot(q[0]-x,q[1]-y,q[2]-z))
   return Number.isFinite(d)?Math.round(100*d)+' cm clear':''
 }
 if(id==='skip'){
   const stone=lastCast(s)
   const since=stone?.does?.fall?.k
   const n=stone?impactHistory(s,since==null?40:s.time-since*TICK+.01)
     .filter(q=>q[6]===stone.id&&q[2]<=s.time).length:0
   return n===1?'1 splash':n+' splashes'
 }
 if(id==='wake'){
   if(following){
     const r=overboard(s),p=r&&live.get(r.id)
     if(p&&r.does.fall?.p&&p.release===r.does.fall.k)return Math.hypot(p.vx,p.vz).toFixed(2)+' m/s'
   }
   const a=rower(city)
   return a?'Roll '+(Math.round((a.swell?.heel??0)*1800/Math.PI)/10).toFixed(1)+'°':''
 }
 if(id==='rain'){
   const t=s.time-Math.floor(s.time/cycle)*cycle
   if(t<walk)return 'Walk · '+Math.ceil(walk-t)+' s'
   if(t<clear)return 'Clear · '+Math.ceil(clear-t)+' s'
   return 'Wait · '+Math.ceil(cycle-t)+' s'
 }
 if(id==='fire'){
   const bed=hearthState(s)
   if(!bed)return ''
   if(bed.outAt!=null)return 'Fire out'
   const amount=Math.round(100*bed.power)
   return amount||!bed.light?'Fire '+amount+'%':'Hot embers'
 }
 if(id==='flock'){
   const q=squareBirds(s,city)
   if(q){
     const {state}=q
     let n=0
     for(let i=0;i<q.count;i++){const m=state[i*STRIDE+9];if(m>=MODES.flap&&m<=MODES.land)n++}
     return n+' / '+q.count+' aloft'
   }
 }
 return ''
}
const pathMark=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
// Two input histories at one clock. Keep only the inactive journal.
// The active one is still the ordinary editable, shareable scene.
// Saves, Undo and Replay scene keep only the selected run.
export function splitRun(s){
 const original=s.journal,at=s.time
 if(!original?.events.some(e=>e.time>at))return
 const trial=structuredClone({initial:original.initial,events:original.events.filter(e=>e.time<=at)})
 return {at,active:'B',other:swapJournal(s,trial)}
}
export function switchRun(s,pair,run){
 if(!pair||pair.active===run||!['A','B'].includes(run))return
 pair.other=swapJournal(s,pair.other)
 pair.active=run
}
// The range follows the same clock as a photograph. It retains the furthest
// point visited so that a drag back does not change the scale under the finger.
const playMark=pathMark('M7 4v16l12-8z'),pauseMark=pathMark('M8 5v14M16 5v14')
function strip(world,layer,entry,refresh,changed){
 const toggle=layer.querySelector('.reading'),row=layer.querySelector('.liveTime'),bar=row.querySelector('input')
 const [motion,earlier,later,back]=row.querySelectorAll('button'),clock=row.querySelector('output'),tick=row.querySelector('i')
 let extent,playing,source,base,landed,count
 const runs=layer.querySelector('.liveRuns')
 const [tryHere,first,second,origin]=runs.querySelectorAll('button')
 let pair
 function choose(run){
   const s=world.scene()
   if(layer.ariaBusy==='true'||s!==source||s.inspect||s.riding||pair?.active===run)return
   if(!pair&&!sceneChanges(entry,s)?.some(e=>e.time>s.time))return
   const created=!pair
   // A run change ends with a paused picture. A one-frame motion
   // preview here would never accumulate the missing edge samples.
   if(!world.seek(s.time,false,scene=>{
     if(created)pair=splitRun(scene)
     else switchRun(scene,pair,run)
   }))return
   changed()
   refresh()
   if(created)second.focus()
 }
 first.onclick=()=>choose('A')
 second.onclick=tryHere.onclick=()=>choose('B')
 origin.onclick=()=>{if(pair)seek(pair.at,false,false)}
 function showRuns(s,end){
   const split=!pair&&!world.playing()&&end>s.time
   runs.hidden=row.hidden||!!s.inspect||!!s.riding||!(pair||split)
   toggle.ariaDescription=pair?'Run '+pair.active:''
   if(runs.hidden)return
   tryHere.hidden=!split
   first.hidden=second.hidden=origin.hidden=split
   if(!pair)return
   first.setAttribute('aria-pressed',String(pair.active==='A'))
   second.setAttribute('aria-pressed',String(pair.active==='B'))
   const time=pair.at.toFixed(2)+' s'
   if(origin.textContent!==time){
     origin.querySelector('span').textContent=time
     origin.setAttribute('aria-label','Return to the split at '+time)
   }
 }
 function seek(time,quick,resume){
   if(layer.ariaBusy==='true'||!world.seek(time,quick))return
   if(resume)world.play(true)
   refresh()
   return true
 }
 // Move in simulation seconds, regardless of playback speed. Keep
 // an origin while stepping so a trip out and back lands on the exact
 // edit time. Adding and then subtracting a fraction can miss a cut.
 function step(by){
   const s=world.scene()
   if(s!==source||s.inspect||s.riding)return
   if(world.playing()||s.time!==landed){base=s.time;count=0}
   const n=count+by,time=Math.max(0,base+n/24)
   if(time!==s.time&&seek(time,false,false)){
     landed=time
     count=n
   }
 }
 earlier.onclick=()=>step(-1)
 later.onclick=()=>step(1)
 function key(e){
   if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.defaultPrevented)return
   if(e.key!==','&&e.key!=='.'||world.scene().inspect||world.scene().riding)return
   e.preventDefault()
   if(!e.repeat)step(e.key===','?-1:1)
   return true
 }
 function expand(open){
   row.hidden=!open
   if(!open)runs.hidden=true
   toggle.ariaExpanded=String(open)
   toggle.title=(open?'Hide':'Show')+' scene timeline'
   toggle.setAttribute('aria-label',toggle.title)
   if(open)refresh()
 }
 toggle.onclick=()=>expand(row.hidden)
 row.onkeydown=runs.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();expand(false);toggle.focus()}}
 motion.onclick=()=>{world.play(!world.playing());refresh()}
 bar.oninput=()=>seek(bar.valueAsNumber,true,false)
 bar.onchange=()=>seek(bar.valueAsNumber,false,false)
 back.onclick=()=>{
   const event=sceneChanges(entry,world.scene())?.at(-1)
   if(event)seek(Math.max(0,event.time-(world.scene().rate??1)*1.25),true,true)
 }
 return {seek,key,compare(s,runs){source=s;pair=runs;expand(true)},update(s){
   if(s!==source){extent=0;source=s;landed=undefined;pair=null;toggle.ariaDescription=''}
   if(row.hidden)return
   earlier.disabled=!!s.inspect||s.time<=0
   later.disabled=!!s.inspect
   const end=sceneChanges(entry,s)?.at(-1)?.time
   showRuns(s,end)
   const from=Math.max(0,Math.min(Math.floor(entry.camera.time-2),Math.floor(pair?.at??s.time),Math.floor(s.time)))
   extent=Math.max(extent,from+16,Math.ceil(Math.max(s.time,end??0)/8)*8)
   if(playing!==world.playing()){
     playing=world.playing()
     motion.innerHTML=playing?pauseMark:playMark
     motion.title=playing?'Pause scene':'Play scene'
     motion.setAttribute('aria-label',motion.title)
   }
   // The centre of the 14 px thumb runs 7 px short of either end.
   const percent=t=>{
     const u=Math.min(1,Math.max(0,(t-from)/(extent-from)))
     return 'calc('+100*u+'% + '+(7-14*u)+'px)'
   }
   bar.min=from;bar.max=extent;bar.value=s.time
   bar.style.setProperty('--p',percent(s.time))
   clock.textContent=s.time.toFixed(2)+' s'
   bar.setAttribute('aria-valuetext',clock.textContent)
   back.hidden=tick.hidden=end==null||end<from
   if(!tick.hidden)tick.style.left=percent(end)
 }}
}
const releases=[
 ['speed','Speed',5,26,18,1,' m/s'],
 ['tilt','Tilt',0,40,12,1,'°'],
 ['spin','Spin',0,240,130,5,' rad/s']
]
function showCourse(panel,launch,course){
 launch.course=course
 for(const b of panel.querySelectorAll('[data-course]'))b.setAttribute('aria-pressed',String(b.dataset.course===course))
}
function releaseControls(layer,toggle,race,onLane){
 const launch={},panel=layer.querySelector('#release')
 if(race){
   const label='Lane & course'
   toggle.setAttribute('aria-label',label)
   toggle.title=toggle.querySelector('span').textContent=label
   panel.setAttribute('aria-label','Duck race settings')
 }
 toggle.hidden=false
 toggle.onclick=()=>{
   panel.hidden=!panel.hidden
   toggle.ariaExpanded=String(!panel.hidden)
 }
 panel.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();toggle.click();toggle.focus()}}
 for(const [key,title,low,high,value,step,unit] of race?[['lane','Lane',1,7,6,1,'']]:releases){
   const label=document.createElement('label')
   label.innerHTML='<span>'+title+'</span><input aria-label="'+title+'" type="range" min="'+low+'" max="'+high+'" value="'+value+'" step="'+step+'"><output></output>'
   const input=label.querySelector('input'),read=label.querySelector('output')
   input.oninput=()=>{
     const n=launch[key]=input.valueAsNumber,p=(n-low)/(high-low)
     input.style.setProperty('--p','calc('+100*p+'% + '+(7-14*p)+'px)')
     read.textContent=n+unit
     input.setAttribute('aria-valuetext',read.textContent)
   }
   input.oninput()
   if(race)input.onchange=()=>onLane(launch)
   panel.append(label)
 }
 if(race){
   const row=document.createElement('div')
   row.className='course'
   row.setAttribute('role','group')
   row.setAttribute('aria-label','Course')
   row.innerHTML='<span>Course</span>'
   for(const title of ['Open','Gate','Slalom']){
     const b=document.createElement('button')
     b.textContent=title
     b.dataset.course=title.toLowerCase()
     b.onclick=()=>{
       showCourse(panel,launch,b.dataset.course)
       onLane(launch)
     }
     row.append(b)
   }
   panel.append(row)
   showCourse(panel,launch,'open')
 }
 return launch
}
export function start(world,given,end){
 let entry=given,layer,box,launch,busy=false,gone=false,off=[],last,refresh,resetView
 const autoplay=()=>{if(!reduced())world.play(true)}
 function show(){
   layer=world.layer('liveScenes')
   layer.innerHTML='<div role="group" aria-label="'+entry.title+'">'+
     '<div class="liveRow"><button class="reading" aria-controls="liveTime liveRuns" aria-expanded="false" aria-label="Show scene timeline" title="Show scene timeline">'+
     pathMark('M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2')+'<span id="liveReading"></span></button>'+
     '<button aria-label="Replay scene" title="Replay scene from the start">'+pathMark('M3 10a9 9 0 1 1 2 8M3 4v6h6')+'</button>'+
     '<button class="intervene"></button>'+
     '<button class="floatToy" hidden title="Drop a duck" aria-label="Drop a duck">'+
     pathMark('M3 12c2 1 5 1 8-.2A4.5 4.5 0 1 1 19 8l3 1-3 2-1.2.2C21 17 16 20 10 20c-5 0-8-3-7-8ZM16 7h.2')+'<span>Drop a duck</span></button>'+
     '<button class="followFlock" hidden title="Follow flock" aria-label="Follow flock" aria-pressed="false">'+
     pathMark('M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m3-5q4 0 6 5 2-5 6-5')+'<span>Follow flock</span></button>'+
     '<button class="tune" hidden aria-label="Adjust throw" title="Adjust throw" aria-expanded="false" aria-controls="release">'+
     pathMark('M3 5h9m0-2v4m4-2h5M3 12h4m0-2v4m4-2h10M3 19h13m0-2v4m4-2h1')+'<span>Adjust throw</span></button>'+
     '<button aria-label="Close live controls" title="Close live controls">'+pathMark('M6 6l12 12M18 6 6 18')+'</button></div>'+
     '<div hidden id="release" role="group" aria-label="Next throw"></div>'+
     '<div hidden id="liveTime" class="liveTime"><button></button>'+
     '<button aria-label="Step back 1/24 s" title="Step back 1/24 s (comma)" aria-keyshortcuts=",">'+pathMark('M15 6l-6 6 6 6M5 6v12')+'</button>'+
     '<button aria-label="Step forward 1/24 s" title="Step forward 1/24 s (period)" aria-keyshortcuts=".">'+pathMark('M9 6l6 6-6 6M19 6v12')+'</button>'+
     '<label><input aria-label="Scene time" type="range" step="0.01"><i hidden></i></label><output></output>'+
     '<button hidden aria-label="Replay last change" title="Replay last change">'+pathMark('M4 6v12M20 5v14L8 12z')+'</button></div>'+
     '<div hidden class="liveRuns" id="liveRuns" role="group" aria-label="Compare runs">'+
     '<button title="Keep this run and try another from the playhead">'+
     pathMark('M5 19v-6c0-4 3-6 7-6h7m-4-4 4 4-4 4M5 13c0 3 3 4 7 4h7m-4-4 4 4-4 4')+'Try from here</button>'+
     '<button hidden title="Pause and show the first run at this time">Run A</button>'+
     '<button hidden title="Pause and show the second run at this time">Run B</button>'+
     '<button hidden title="Return to the split">'+pathMark('M5 4v16m14-14L9 12l10 6z')+'<span></span></button></div></div>'
   const [,again,act,duck,follow,tune,close]=layer.querySelectorAll('button'),meter=layer.querySelector('span')
   meter.parentElement.setAttribute('aria-describedby',meter.id)
   const tuning=layer.querySelector('#release')
   let times,toys,lensControl,launchChanged=false
   launch=entry.id==='skip'||entry.id==='race'?releaseControls(layer,tune,entry.id==='race',value=>{
     const s=world.scene()
     if(busy||pending(s))return
     if(underway(s)){
       launchChanged=standings(s)?.[0].lane!==value.lane||raceCourse(s)!==value.course
       last=null;update();return
     }
     world.act(v=>stageRace(v,value))
     track(s);last=null;update();world.redraw(world.playing())
   }):null
   const timeline=strip(world,layer,entry,()=>{last=null;update()},()=>{
     choosing=null;launchChanged=false
     if(entry.id==='race'){
       const lane=standings(world.scene())?.[0]?.lane
       const input=tuning.querySelector('input')
       if(lane&&input){input.value=lane;input.oninput()}
       showCourse(tuning,launch,raceCourse(world.scene()))
     }
   })
   off.push(world.on('key',timeline.key))
   const crossing=entry.id==='rain',awning=entry.id==='awning'
   const race=entry.id==='race',skip=entry.id==='skip',wake=entry.id==='wake'
   const drifting=()=>watching?.frame===frameWake
   let aimed,rest,watching,aim,choosing
   function watch(s,subject=watching){
     if(s.key!==entry.key||s.inspect||s.riding||(s.field||'')!==(entry.field||''))return release()
     const pose=subject.frame(s,world.city())
     if(!pose){
       // When the leaf sinks or the clock passes its birth, the
       // previous race camera still knows where its subjects are.
       if(subject===watching&&subject.resume&&s===aimed?.scene&&!reduced())return watch(s,subject.resume)
       // Rewind before the drop restores the quay, even though the
       // button to leave the water disappears with the duck. A leaf
       // also has a finite life on the surface.
       if((wake||crossing||race)&&s===aimed?.scene)Object.assign(s,rest)
       return release()
     }
     if(!aimed)rest={yaw:s.yaw,pitch:s.pitch,focus:s.focus,...pose.target&&{target:s.target.slice()}}
     if(watching!==subject){
       if(watching)pressed(watching,false)
       watching=subject
       pressed(watching,true)
     }
     aimed={...pose,scene:s}
     Object.assign(s,pose)
   }
   function pressed({button,label,back},on){
     last=null
     button.title=on?'Return to the previous view':label
     button.querySelector('span').textContent=button.dataset.view|| (on&&back?back:label)
     button.setAttribute('aria-pressed',String(on))
   }
   function release(){
     if(!aimed)return
     pressed(watching,false)
     aimed=rest=watching=null
   }
   // Panning or focusing by hand releases the camera. A lens change
   // keeps the subject in the frame. Tracking only moves the eye.
   function manual(s){
     return s!==aimed.scene||s.yaw!==aimed.yaw||s.pitch!==aimed.pitch||s.focus!==aimed.focus||
       aimed.target&&s.target.some((v,i)=>v!==aimed.target[i])
   }
   function track(s){
     if(!aimed)return
     if(manual(s))release()
     else watch(s)
   }
   function tracking(button,label,frame,missing,back){
     const subject={button,label,frame,back}
     button.hidden=false
     button.setAttribute('aria-label',label)
     pressed(subject,false)
     button.onclick=()=>{
       if(busy)return
       if(watching===subject){
         Object.assign(world.scene(),rest)
         release();update();world.redraw(world.playing(),true)
         return
       }
       watch(world.scene(),subject)
       if(aimed){update();world.redraw(world.playing(),true)}
       else world.tell(missing)
     }
     return subject
   }
   const aimMark=pathMark('M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v6m0 8v6M2 12h6m8 0h6')
   if(entry.id==='fire'){
     aim=follow
     aim.hidden=false
     aim.title='Aim jet · tap the logs or use an arrow key'
     aim.setAttribute('aria-label','Aim jet')
     aim.innerHTML=aimMark+'<span>Aim jet</span>'
     aim.onclick=()=>{
       if(busy||aim.disabled)return
       if(choosing){cancelAim();return}
       choosing=world.scene()
       update()
       world.tell('Tap a log or use an arrow key to aim a smaller jet')
     }
     const send=at=>{
       if(!at){world.tell('Aim inside the ring of stones');return}
       choosing=null;perform({jet:at})
     }
     off.push(world.on('tap',({hit,scene:s})=>{
       if(!choosing||s!==choosing||busy||s.inspect||pending(s))return
       send(aimJet(s,hit))
       return true
     }),world.on('seek',cancelAim),world.on('key',e=>{
       const s=world.scene()
       if(s!==choosing||busy||s.inspect||pending(s)||e.altKey||e.metaKey||e.ctrlKey)return
       if(e.key==='Escape'){e.preventDefault();cancelAim();return true}
       const turn={ArrowLeft:-.5,ArrowRight:.5,ArrowUp:0,ArrowDown:1}[e.key]
       if(turn==null)return
       e.preventDefault()
       if(e.repeat)return true
       const a=s.yaw+turn*Math.PI,[x,y,z]=s.made.find(r=>r.what==='fire:campfire')?.at??hearth
       send([x+.25*Math.sin(a),y,z+.25*Math.cos(a)])
       return true
     }))
   }
   if(awning||crossing){
     duck.className='followFlock'
     if(crossing){
       duck.innerHTML=pathMark('M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M6 12l2-4 4-1 3 5 4 1M12 7l-2 7 5 3 1 4M10 14l-2 4-4 3')+'<span></span>'
       tracking(duck,'Join crossing',frameWalker,'No one on the diagonal','Curb view')
     }else{
       duck.innerHTML=pathMark('M6 20v-5m12 5v-5M5 12h14v3H5zM6 12V4h12v8M9 4v5m3-5v5m3-5v5')+'<span></span>'
       tracking(duck,'Take a seat',frameCafe,'No free place at the table','Quay view')
       tune.removeAttribute('aria-expanded')
       tune.removeAttribute('aria-controls')
       tune.setAttribute('aria-label','Wave')
       tune.title='Wave to the guest opposite'
       tune.innerHTML=pathMark('M6.5 11 4 6a1.3 1.3 0 1 1 2.4-1l2.7 5-3-6.5a1.3 1.3 0 1 1 2.4-1l3 6.4L9.4 4a1.3 1.3 0 0 1 2.4-1l3.7 7.4 1-2a1.7 1.7 0 0 1 3 1.1l-1 6a7 7 0 0 1-13 2l-3.2-6.2A1.3 1.3 0 1 1 4.6 10l2.8 5M16 2l3 2m2 0 1 3M2 17q1 4 5 5')+'<span>Wave</span>'
       tune.onclick=()=>{
         if(!aimed||busy||tune.disabled)return
         perform({wave:true});world.play(true)
       }
     }
     duck.closest('.liveRow').classList.add('terrace')
     off.push(world.on('step',track),world.on('seek',track),world.on('focusHeld',s=>s===aimed?.scene))
     follow.hidden=false
     follow.removeAttribute('aria-pressed')
     follow.innerHTML=pathMark('M3 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a3 3 0 1 1-3 3')+'<span></span>'
     // A brief stop is possible on the walk signal. Outside the
     // crossing the same space in the bar controls the wind.
     follow.onclick=()=>perform(stride()??{gust:true})
     meter.title=crossing?'Time to the next change of the pedestrian signal':'Runoff from the café awning in litres per minute'
   }
   if(entry.id==='flock'||entry.id==='shoal'||race||skip||wake){
     if(wake){
       tracking(follow,'Follow duck',frameWake,'Drop a duck first','Quay view')
       follow.querySelector('svg').replaceWith(duck.querySelector('svg').cloneNode(true))
       off.push(world.on('tap',({hit,scene:s})=>{
         if(!drifting()||s!==world.scene()||s.inspect||busy||!liquidHit(s,hit))return
         if(pending(s))world.tell('Jump to the next change or try another run from here')
         else perform({hit})
         return true
       }))
     }else if(race){
       const views=document.createElement('div'),both=follow.cloneNode(true),over=follow.cloneNode(true)
       const leaf=follow.cloneNode(true)
       views.className='raceViews'
       views.setAttribute('role','group')
       views.setAttribute('aria-label','Camera')
       both.dataset.view='Both';follow.dataset.view='Yellow';leaf.dataset.view='Leaf';over.dataset.view='Overview'
       leaf.querySelector('svg').outerHTML=pathMark('M5 19C1 8 11 7 20 3c0 11-3 20-15 16ZM3 22l12-12m-5 5v-4m0 4h5')
       over.querySelector('svg').outerHTML=pathMark('M4 19h16M6 19V5m12 14V5M6 5l5 2-5 2m12-4-5 2 5 2M9 14c2-1 4 1 6 0')
       both.querySelector('svg').outerHTML=pathMark('M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0')
       const pairView=tracking(both,'Follow both',s=>frameRacers(s,world.room?.gate?.aspect),
         'No race in view','Finish view')
       tracking(follow,'Follow yellow',s=>frameDuck(s,world.room?.gate?.aspect),'No yellow duck in range','Finish view')
       tracking(over,'Watch course',s=>frameCourse(s,world.room?.gate?.aspect,globalThis.innerHeight),'No race in view')
       let pin
       const blade=tracking(leaf,'Follow leaf',s=>{
         if(watching!==blade){pin={};blade.resume=watching}
         return frameLeaf(s,world.room?.gate?.aspect,pin,document.body.classList.contains('clean')?Infinity:innerHeight)
       },'No leaf in range')
       views.append(both,follow,leaf,over)
       // Keep the stationary view as Home and let any tracking
       // button return to it. Panning by hand releases the camera.
       resetView=()=>{
         release()
         if(reduced())return
         const s=world.scene()
         watch(s,pairView)
         if(aimed)rest={target:s.start.slice(0,3),yaw:s.start[3],pitch:s.start[4],focus:s.start[6]}
       }
       off.push(world.on('tap',({hit,scene:s})=>{
         if(s!==world.scene()||s.inspect||busy||!liquidHit(s,hit))return
         if(!splash(s))return
         perform({hit})
         return true
       }))
       times=document.createElement('output')
       times.className='raceTimes'
       times.hidden=true
       tuning.append(views,times)
       tune.addEventListener('click',()=>{last=null;update()})
     }else if(skip){
       const pair=document.createElement('div'),birds=follow.cloneNode(true)
       pair.className='followPair'
       birds.querySelector('svg').replaceWith(duck.querySelector('svg').cloneNode(true))
       tracking(follow,'Follow stone',frameStone,'No stone in range','Shore view')
       tracking(birds,'Watch ducks',frameMallard,'No ducks in range','Shore view')
       aim=document.createElement('button')
       aim.className='aimThrow'
       aim.title='Aim throw · tap the lake to choose a direction'
       aim.setAttribute('aria-label','Aim throw')
       aim.innerHTML=aimMark+'<span>Aim</span>'
       aim.onclick=()=>{
         if(busy||aim.disabled)return
         tune.click()
         choosing=world.scene()
         update();act.focus()
         world.tell('Tap the lake to throw in that direction')
       }
       tune.addEventListener('click',()=>{if(choosing)cancelAim()})
       off.push(world.on('tap',({hit,scene:s})=>{
         if(!choosing||choosing!==s||busy||s.inspect||pending(s))return
         const bearing=aimThrow(s,hit)
         if(bearing==null)world.tell('Tap open water or choose Cancel aim')
         else{choosing=null;perform({...launch,bearing})}
         return true
       }),world.on('seek',cancelAim),world.on('key',e=>{
         if(e.key==='Escape'&&choosing){e.preventDefault();cancelAim();return true}
       }))
       pair.append(aim,follow,birds)
       tuning.append(pair)
     }else if(entry.id==='shoal'){
       const pond=layer.querySelector('.liveRow')
       pond.classList.add('pond')
       const trout=tracking(follow,'Follow trout',s=>frameTrout(s,world.room?.gate?.aspect),'No trout in range','Lake view')
       if(entry.comparison){
         watch(world.scene(),trout)
         rest=entry.comparison.rest
       }
       // The short lens follows the whole pursuit. The long lens and
       // the easy return to it are view choices, outside the edit tape.
       const eye=document.createElement('button')
       eye.className='floatToy'
       eye.innerHTML=pathMark('M19 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M17 16l5 5M7 10q4-6 8 0-4 6-8 0M11 9v2')+
         '<span>Close-up</span>'
       const baseLens=s=>Math.min(30,s.start?.[5]||30)
       const closeTo=s=>watching===trout&&s.lens>=4.3*baseLens(s)
       lensControl=s=>{
         const near=closeTo(s)
         eye.hidden=!!s.optic
         eye.disabled=busy||!!s.inspect
         if(eye.ariaPressed!==String(near)){
           eye.ariaPressed=String(near)
           eye.title=near?'Follow the whole chase':'Follow the trout up close'
         }
       }
       eye.onclick=()=>{
         const s=world.scene()
         if(busy||s.inspect||s.optic)return
         const near=closeTo(s)
         if(watching!==trout)watch(s,trout)
         if(!aimed)return world.tell('No trout in range')
         rest.lens??=s.lens
         s.lens=Math.round(baseLens(s)*(near?1:5.4)*10)/10
         track(s);last=null;update();world.redraw(world.playing(),true)
       }
       tune.hidden=false
       tune.title='Lake toys'
       tune.setAttribute('aria-label',tune.title)
       tune.innerHTML=pathMark('M6 9l6 6 6-6')+'<span>Lake toys</span>'
       tuning.classList.add('lakeToys')
       tuning.setAttribute('aria-label',tune.title)
       const cast=document.createElement('button')
       cast.className='floatToy'
       cast.innerHTML=pathMark('M3 18q2-2 4 0t4 0 4 0 4 0 3 0M3 13q5-10 10 0 4-6 8 0M12 13h2')+
         '<span>Skip a stone</span>'
       tuning.append(eye,cast,duck)
       function expand(open){
         tune.setAttribute('aria-expanded',String(open))
         tuning.hidden=!open
       }
       tune.onclick=()=>expand(tuning.hidden)
       tuning.onkeydown=e=>{
         if(e.key==='Escape'){e.stopPropagation();expand(false);tune.focus()}
       }
       function toss(toy){
         if(busy||pending(world.scene()))return
         world.act(s=>lakeToy(s,toy))
         last=null;track(world.scene());update()
         world.redraw(true);world.play(true)
       }
       cast.onclick=()=>toss('pebble')
       duck.onclick=()=>toss('duck')
       toys=cast
       off.push(world.on('tap',({hit,scene:s})=>{
         if(s!==world.scene()||s.inspect||busy||!liquidHit(s,hit))return
         if(pending(s))world.tell('Replay the scene to try another splash')
         else perform({hit})
         return true
       }))
     }else tracking(follow,'Follow flock',frameFlock,'No flock in range')
     off.push(world.on('step',track),world.on('seek',track),world.on('focusHeld',s=>s===aimed?.scene))
   }
   const pending=s=>sceneChanges(entry,s)?.find(q=>q.time>s.time)
   function cancelAim(){
     if(!choosing)return
     choosing=null;update()
   }
   function stride(){
     if(!crossing||!aimed)return
     const s=world.scene(),t=s.time
     if(t%cycle>=walk)return
     const a=world.city()?.population?.find(companion)
     if(canWait(s,a))return {stop:a.seed}
   }
   const splash=s=>race&&!launchChanged&&!pending(s)&&strokesLeft(s)
   const update=()=>{
     const s=world.scene()
     if(s.key!==entry.key||s.type!==6||s.riding||(s.field||'')!==(entry.field||'')){end();return}
     if(aimed&&manual(s))release()
     const turn=splash(s)
     if(aim){
       aim.disabled=busy||!!s.inspect||!!pending(s)
       if(s!==choosing||aim.disabled)choosing=null
       if(entry.id==='fire'&&aim.ariaPressed!==String(!!choosing))aim.ariaPressed=String(!!choosing)
     }
     const label=choosing?'Cancel aim':turn?'Splash ×'+turn.left:pending(s)?'Jump to change':drifting()?'Splash':actionName(entry.id,s)
     if(act.textContent!==label)act.textContent=label
     act.disabled=busy||!!turn&&!turn.ready||wake&&!drifting()&&!rower(world.city())&&!pending(s)
     if(awning||crossing){
       follow.disabled=busy||!!s.inspect||!!pending(s)
       if(awning){
         const guest=aimed&&companyAt(world.city())
         tune.hidden=!guest
         tune.disabled=follow.disabled||!guest||answer(tableOf(guest),s.greeting)?.end>s.time
       }
       const step=stride()
       const wind=step?(waitingHere(s,step.stop)?'Walk on':'Wait 5 s'):s.wind>=1?'Ease wind':'Raise wind'
       if(follow.title!==wind){
         if(crossing)follow.querySelector('path').setAttribute('d',step?(wind==='Walk on'?'M7 4v16l12-8z':'M8 5v14M16 5v14'):'M3 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a3 3 0 1 1-3 3')
         follow.setAttribute('aria-label',wind)
         follow.title=follow.querySelector('span').textContent=wind
       }
     }
     if(wake)act.title=label==='Splash'?'Splash ahead or tap the water to aim':label
     if(race){
       const title=turn?'Splash behind yellow or tap water near either duck · '+turn.left+' left':label
       if(act.title!==title)act.title=title
       act.classList.toggle('recover',!!turn&&!!turn.left&&!turn.ready)
       if(turn?.left&&!turn.ready)act.style.setProperty('--recovery',turn.progress)
     }
     if(awning||crossing){
       duck.disabled=busy||!!s.inspect
     }else if(toys){
       lensControl(s)
       const name=label==='Splash'?'Splash by trout':label
       if(act.title!==name){act.title=name;act.setAttribute('aria-label',name)}
       duck.hidden=false
       toys.disabled=duck.disabled=busy||!!pending(s)||!!s.inspect
     }else{
       if(wake){
         follow.hidden=!overboard(s)
         follow.disabled=busy||!!s.inspect
       }
       duck.hidden=!wake||!!pending(s)||!!s.made?.some(r=>r.what==='toy:duck')
       duck.disabled=act.disabled
     }
     if(last!=null&&Math.abs(s.time-last)<.1)return
     last=s.time
     timeline.update(s)
     if(race&&!tuning.hidden){
       const locked=busy||!!pending(s)
       for(const control of tuning.querySelectorAll('input,[data-course]'))if(control.disabled!==locked)control.disabled=locked
       const result=standings(s)
       const scores=result?.some(q=>q.time!=null)?result.map(q=>q.racer+' '+(q.time==null?'…':q.time.toFixed(2)+' s')).join('   ·   '):''
       if(times.textContent!==scores){times.textContent=scores;times.hidden=!scores}
     }
     const now=reading(entry.id,s,world.city(),drifting())
     if(meter.textContent!==now)meter.textContent=now
   }
   again.onclick=()=>{launchChanged=false;open(entry)}
   close.onclick=end
   if(!toys&&!awning&&!crossing)duck.onclick=()=>{
     if(busy||duck.hidden||duck.disabled)return
     world.act(s=>{dropDuck(s,world.city())})
     last=null;update();world.redraw(world.playing())
   }
   act.onclick=()=>choosing?cancelAim():perform(launch)
   function perform(values){
     if(busy)return
     // While reviewing a recorded action, keep its identity and start
     // time intact. Replay scene starts a fresh experiment.
     const next=pending(world.scene())
     if(next){timeline.seek(next.time,true,true);return}
     const turn=splash(world.scene())
     if(drifting()){
       let placed=false
       world.act(s=>{placed=splashWake(s,values?.hit)})
       if(!placed){world.tell('Tap open water to splash');return}
       track(world.scene())
     }else if(turn){
       if(!turn.ready)return
       let placed=false
       world.act(s=>{placed=values?.hit?splashRace(s,values.hit):splashBehind(s)})
       if(!placed){world.tell(values?.hit?'Tap open water beside a duck':'Wait for yellow to reach open water');return}
     }else{
       launchChanged=false
       world.act(s=>intervene(entry.id,s,world.city(),values))
     }
     if(entry.id==='shoal')track(world.scene())
     if(launch){
       // Leave the subject in view after release on short screens.
       // Reopening the panel retains the previous values.
       if(!tuning.hidden&&matchMedia('(max-height:486px)').matches)tune.click()
       track(world.scene());world.play(true)
     }
     last=null;update();world.redraw(world.playing())
   }
   refresh=update
   resetView?.()
   off.push(world.on('shown',update))
   if(entry.comparison){
     // Only the opening visit imports the pair. Replay scene still
     // starts a clean run using the normal motion preferences.
     timeline.compare(world.scene(),entry.comparison.pair)
     entry=findScene(entry.id)
   }else{
     update()
     autoplay()
   }
 }
 async function open(q){
   if(busy)return
   busy=true
   const panel=box??layer
   panel.setAttribute('aria-busy','true')
   try{
     const s=await prepareScene(q,world.room?.gate?.aspect,world.room)
     if(gone||box&&!box.open)return
     if(launch&&q.id==='race'){
       stageRace(s,launch)
       if(!reduced())Object.assign(s,frameRacers(s,world.room?.gate?.aspect))
     }
     // Open autoplay with one moving pose, as on a direct link.
     // A reduced-motion visit still opens fully settled.
     if(!world.visit(s,!reduced())){world.tell('Finish the current exposure first');return}
     entry=q;last=null
     if(box){box.close();box=null;show()}
     else{resetView?.();autoplay()}
   }catch(error){if(!gone)world.tell('Could not open '+q.title+' · '+error.message)}
   finally{
     busy=false;panel.removeAttribute('aria-busy')
     // With reduced motion there might be no next frame after a replay.
     if(!gone)refresh?.()
   }
 }
 if(given)show()
 else{
   box=world.sheet('Live scenes','<div class="liveChoices">'+scenes.map(q=>
     '<button data-scene="'+q.id+'"><img alt="" src="cards/scene-'+q.id+'.jpg"><span><small>'+q.city+
     '</small><strong>'+q.title+'</strong>'+q.hint+'</span></button>').join('')+'</div>',true)
   for(const b of box.querySelectorAll('[data-scene]'))b.onclick=()=>open(findScene(b.dataset.scene))
   box.addEventListener('close',()=>{if(!entry)end()},{once:true})
 }
 return ()=>{gone=true;for(const stop of off)stop();layer?.remove();if(box?.open)box.close()}
}
