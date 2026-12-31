// Heat and water at street level. The inventory is independent of the
// lens, including in a replay or when the listener follows a different car.
import {poseOf,live} from './made.js?v=a24778a34563'
import {fuelBed,fuelTarget,storedHeat,coolTime,heatFuel,vapourOf} from './fuel-bed.js?v=a24778a34563'
import {conditions,rainfall} from './weather.js?v=a24778a34563'
import {slabHeat,washRate} from './slab-heat.js?v=a24778a34563'
import {gusts,transport} from './jet-wind.js?v=a24778a34563'
import {discharge} from './nozzle.js?v=a24778a34563'
import {FILM} from './weather-budget.js?v=a24778a34563'
const {PI,max,min,exp,sqrt}=Math
export const nameOf=r=>r.what.slice(r.what.indexOf(':')+1)
export const scaleOf=r=>Array.isArray(r.size)?r.size[1]:r.size??1
// How large its flames are, how high they burn, its lumens, and how large it is.
export const fires={
 campfire:{high:.18,k:.8,light:2600,label:'Campfire',words:['fire','camp fire','flames'],size:[1.3,1.1,1.3]},
 bonfire:{high:.5,k:2.3,light:16000,label:'Bonfire',words:['big fire','blaze'],size:[3.2,3.2,3.2]},
 brazier:{high:.78,k:.55,light:1500,label:'Fire basket',words:['brazier','fire pit','fire bowl'],size:[.6,1.4,.6]},
 torch:{high:1.62,k:.34,light:900,label:'Torch',words:['garden torch'],size:[.1,2,.1]}
}
export const fountains={
 basin:{high:.5,rise:2.6,wide:2.6,label:'Fountain',words:['fountains','water jet','water feature'],size:[4,3,4]},
 jet:{high:0,rise:1.8,wide:1.3,label:'Water jets in the pavement',words:['water jets','splash','jet'],size:[1.64,1.8,1.64]},
 geyser:{high:0,rise:14,wide:5,label:'Geyser',words:['old faithful'],size:[5,14,5]}
}

// Time is the scene's clock, never the rendering frame count. Old records
// without a start time describe an already established flame or flow.
export function begins(r,s){
 return Number.isFinite(r.does?.since)?r:{...r,does:{...r.does,since:s.time??0}}
}
const fusion=334000,evaporation=2450000,rho=180
const sources=new WeakMap(),empty={all:[],air:[],surface:[],starts:[],byRecord:new Map()}
const location=(r,time)=>r.turn?poseOf(r,time):{x:r.at[0],y:r.at[1],z:r.at[2]}
const dist=(p,x,z)=>(p.x-x)**2+(p.z-z)**2
// Irradiance of a small source above a plane, with a smooth cutoff
// below a few percent of the peak. The same kernel distributes the
// returning drops of a jet. See optics/contact.wgsl.
export function spread(p,d2){
 const taper=max(0,1-d2/(p.range*p.range)),c=p.height2/(p.height2+d2)
 return c*sqrt(c)*taper*taper
}
// Closing a valve leaves the outlet in place. Its last open interval
// stays in the journal, so the film can drain and hot stone can cool.
export const flowing=r=>r?.what?.startsWith('fountain:')&&!r.does?.closed
export const valve=(r,s)=>({does:flowing(r)?{...r.does,closed:true}:{...r.does,closed:false,since:s.time??0}})
export const thermal=r=>r&&(r.what?.startsWith('fire:')||flowing(r))
const fixed=r=>!r.does?.path&&!r.does?.fall
const sameSource=(a,b)=>a.what===b.what&&scaleOf(a)===scaleOf(b)&&a.at.every((v,i)=>v===b.at[i])&&
  a.does?.since===b.does?.since&&a.does?.light===b.does?.light&&
  (!a.does?.spout&&!b.does?.spout||a.does?.spout===b.does?.spout&&a.turn?.[0]===b.turn?.[0])
// Read the open and closed intervals directly from the edit journal. A
// traffic worker has the same times in its smaller roadside records.
// Do not leave a deposit for each camera frame, or for cosmetic edits.
function intervals(s,list,emit){
 const now=s.time??0,j=s.journal
 let open
 if(j){
   open=new Map()
   const change=(values,end)=>{
     for(const key in values){
       const road=key.startsWith('roadside ')
       if(!road&&!key.startsWith('made '))continue
       const r=road?values[key]?.source:values[key],id=+key.slice(road?9:5)
       const prev=open.get(id),next=thermal(r)&&fixed(r)
       if(prev){
         if(next&&sameSource(prev.r,r))continue
         if(end>prev.start)emit(prev.r,prev.start,end,false)
         open.delete(id)
       }
       if(next)open.set(id,{r,start:end})
     }
   }
   change(j.initial,-Infinity)
   for(const event of j.events){
     if(event.time>now)break
     change(event.changes,event.time)
   }
 }
 for(const r of list)emit(r,open?.get(r.id)?.start??-Infinity,now,true)
}
function emitters(s,list,q){
 const jets=[],flames=[],air=[],arrivals=[],surface=[],starts=[],byRecord=new Map(),now=s.time??0
 intervals(s,list,(r,from,end,current)=>{
   const k=scaleOf(r)
   if(!(k>0)||!r.at)return
   const {x,y,z,vx=0,vz=0}=current?location(r,now):{x:r.at[0],y:r.at[1],z:r.at[2]}
   const since=Number.isFinite(r.does?.since)?r.does.since:end-60
   // Resetting an old ignition at the edge of the surface history
   // can turn a cold log back on. Keep authored water intervals too.
   const long=r.what==='fire:campfire'||r.what.startsWith('fountain:')
   const ago=now-end,time=max(0,min(long?Infinity:7200,end-max(from,since),fixed(r)?Infinity:k/max(.05,Math.hypot(vx,vz))))
   const name=nameOf(r)
   // Starting a flow is a different event from seeing it. Keep the
   // onset even after the last wet patch has drained, for animals
   // replaying their decisions. An old, established source is silent.
   const began=max(from,Number.isFinite(r.does?.since)?r.does.since:-Infinity)
   const startsHere=fixed(r)&&Number.isFinite(began)&&began<=end
   if(r.what.startsWith('fountain:')){
     const f=fountains[name]??fountains.basin
     const h=max(.012,.62*f.wide*k),base=y+f.high*k
     // kg/s over the footprint of the returning spray. A raised
     // basin intercepts the flow at its rim instead of soaking the road.
     const rate=(name==='geyser'?11:name==='jet'?1.25:2.5)*k*k/(2*PI*h*h)
     const flow=discharge(f.rise*k,time,ago)
     const p={r,x,y:base,z,top:base+f.rise*k,height2:h*h,range:min(24,3.5*h),rate,time,ago,current,...flow,
       flux:0,dose:0,water:0,warm:0}
     const tape=gusts(s,q,now-ago-time,now)
     transport(p,now,tape,air,arrivals,surface)
     jets.push(p);if(current)byRecord.set(r,p)
     if(startsHere)starts.push({began,source:p})
   }else{
     const f=fires[name]??fires.campfire
     const h=max(.04,(f.high+.45*f.k)*k)
     flames.push({r,x,y,z,height2:h*h,range:min(24,5*h),time,ago,current,k,f})
     if(startsHere)starts.push({began,source:flames.at(-1)})
   }
 })
 // Balance the fuel supply against energy spent boiling incoming water.
 // A finite hot fuel bed cools exponentially. The integral of the same
 // response supplies the energy delivered to the ground since ignition.
 for(const p of flames){
   const {x,y,z,k,f,time,r}=p,h=sqrt(p.height2)
   p.light=max(0,r.does?.light??f.light*k*k)
   const radiant=p.light*7.5
   const mouth=PI*(.39*f.k*k)**2
   const load=rate=>mouth*rate*evaporation/max(1,radiant/.32)
   const delay=max(1,4*f.k*k)
   const cells=p.cells=fuelBed(f===fires.campfire,k,r.turn?.[0]??0)
   // A fleck carried away from the fire has the temperature of its
   // release, then crosses the intervening wind and spray. Retain the
   // last few analytic intervals, independently of the render rate.
   if(p.current){p.recent=[];p.delay=delay}
   const age=time+p.ago,origin=now-age
   const flows=[[time,0]]
   // Keep the interval of firing and at most two hours of later wash.
   const end=time+min(p.ago,7200)
   if(p.ago)flows.push([end,0])
   rainfall(s,q,origin,origin+end,(at,rate,wind)=>flows.push([at-origin,0,rate,wind]),false,origin+end-7200)
   for(const patch of arrivals){
     const jet=patch.p
     if(jet.top<y+f.high*k||jet.y>y+2*h)continue
     // Each returning interval has a position in the crosswind.
     const start=max(0,patch.a-origin),stop=min(end,patch.b-origin)
     if(stop<=start)continue
     const d2=dist(patch,x,z)
     if(d2>=(jet.range+.4*k)**2)continue
     const rate=jet.rate*spread(jet,d2)
     const samples=cells.map(a=>jet.rate*spread(jet,dist(patch,x+a.dx,z+a.dz)))
     flows.push([start,rate,,,samples],[stop,-rate,,,samples.map(q=>-q)])
   }
   // Integrate dP/dt=(max(0,1-load)-P)/delay exactly on each interval.
   // Clamp the combined load, so removing one of two overlapping jets
   // cannot reheat a bed still receiving enough water from the other.
   let power=1,integral=0,heat=0,spray=0,rain=0,wind=0,last=0
   const advance=(t,target,wet)=>{
     const dt=t-last
     if(!(dt>0))return
     const wash=washRate(max(0,spray)+rain)
     heat*=exp(-dt*wash)
     if(last<time){
       const history=p.recent&&t>time-2.5?{from:time-last,to:time-t,power,wind,wet}:null
       heatFuel(cells,dt/delay,power,target,history)
       if(history)p.recent.push(history)
       heat+=slabHeat(max(0,age-t),dt,wind,wash,power,target,delay)
       const change=(target-power)*(-Math.expm1(-dt/delay))
       integral+=target*dt-delay*change
       power+=change
     }
     last=t
   }
   const campfire=f===fires.campfire
   for(const [t,rate,downpour,breeze,samples] of flows.sort((a,b)=>a[0]-b[0])){
     if(t>last){
       const target=fuelTarget(cells,rain,load),wet=1-target
       if(campfire&&p.outAt==null&&last<time){
         // Split at the crossing, even when an edit or a long seek
         // skips over it. Remaining heat decays under a zero supply.
         const stop=last+delay*coolTime(storedHeat(cells,power),target)
         if(stop<=t){advance(stop,target,wet);p.outAt=origin+stop}
       }
       advance(t,p.outAt==null?target:0,wet)
     }
     if(samples)for(let i=0;i<cells.length;i++)cells[i].spray+=samples[i]
     spray+=rate;rain=downpour??rain;wind=breeze??wind
   }
   p.reserve=storedHeat(cells,power)
   p.power=radiant>0?power:0
   if(radiant>0)vapourOf(p)
   else p.vapour=p.dx=p.dz=p.mistX=p.mistZ=0
   const peak=radiant/(4*PI*p.height2)
   p.flux=p.current?peak*p.power:0
   p.dose=peak*max(0,integral)
   p.water=0
   p.warm=peak*heat
   if(p.current)byRecord.set(r,p)
 }
 // One local cue for every listener. For a jet the scale follows
 // momentum flux (mass flow times launch speed), for ignition the
 // initial output. This is salience, not a sound pressure level.
 for(const event of starts){
   const p=event.source
   event.loud=min(2,p.f ? .64*sqrt(p.light/2600) :
     .45*sqrt(p.rate*2*PI*p.height2*sqrt(2*9.81*(p.top-p.y))))
 }
 return {all:flames.concat(jets.filter(p=>p.current||p.old>p.young||p.water>1e-6)),air,surface:flames.concat(surface),starts,byRecord}
}
export function streetHeat(s){
 const list=s.made
 if(!list?.length&&!s.journal)return empty
 if(!list)return emitters(s,[],conditions(s))
 let saved=sources.get(list)
 if(!saved){
   const rows=list.filter(thermal)
   sources.set(list,saved={rows})
 }
 if(!saved.rows.length&&!s.journal)return empty
 const q=conditions(s)
 if(saved.q===q&&saved.time===s.time&&saved.journal===s.journal&&!live.size&&saved.fixed)return saved.field
 saved.q=q;saved.time=s.time;saved.journal=s.journal;saved.fixed=!live.size
 return saved.field=emitters(s,saved.rows,q)
}
export const burning=(r,s)=>streetHeat(s).byRecord.get(r)?.power??1
// Quantities in metres of snow, pore saturation, and kelvins above
// background. Meltwater competes with evaporation for the same energy.
export function atSurface(s,x,y,z,q=conditions(s),field=streetHeat(s)){
 let dose=0,water=0,heat=0
 for(const p of field.surface){
   if(Math.abs(p.y-y)>.22)continue
   const f=spread(p,dist(p,x,z))
   dose+=p.dose*f;water+=p.water*f;heat+=p.warm*f
 }
 const melt=min(q.lying*rho,dose/fusion),extra=max(0,dose-melt*fusion)
 const wet=max(0,min(1,q.film+(water+melt-extra/evaporation)/FILM))
 return {snow:max(0,q.lying-melt/rho),wet,warm:min(180,heat*extra/max(1,dose))}
}
