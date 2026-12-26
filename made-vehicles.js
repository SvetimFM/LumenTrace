// The kind `vehicle` of scene.made: every row of the table in vehicles.js, put down by
// itself. It stands with nobody at the wheel, in a coat that its number chose for good.
//
//  colour   its paint            matter   what its paint is made of: a car of gold
//  size     a factor, or [width, height, length] in metres: it is made as large as fits in there
//  does     {lights}             its lamps are on
//           {run}                what turns while it works does: rotors, a drum, a jib
//           {path, speed}        it drives there, and its wheels roll as far as it goes
//           {moves:{ladder:-.6}} how its joints stand, by the names in vehicles-more.js
//
// The height 0 is the ground, and for a boat the water.
import {vehicles,vehicleId,templateOf,setVehicle,lettersOf,movesOf,roleOf,paintTone,plates} from './vehicles.js?v=1f299a82ae99'
import {fleetTable} from './fleets.js?v=1f299a82ae99'
import {finishTone} from './facts.js?v=1f299a82ae99'
import {substanceId} from './substance.js?v=1f299a82ae99'
import {register} from './made.js?v=1f299a82ae99'
const {hypot,max,min,round,sqrt}=Math

// What else people call the ones whose rows do not say so.
const also={
 cab:'taxi, taxicab, yellow cab','small-car':'car, small car, compact car',saloon:'car, auto, automobile, sedan',estate:'station wagon, family car',crossover:'suv, sport utility vehicle',
 coupe:'two door car',van:'delivery van, white van','city-car':'micro car',hatchback:'compact','kei-car':'japanese small car','large-suv':'suv, four by four, 4x4, off roader',pickup:'pickup truck, pick up, ute',
 'small-van':'delivery van',minibus:'people carrier, minivan, shuttle','london-cab':'taxi, black cab, london taxi','tokyo-cab':'taxi, japanese taxi','mail-truck':'post van, mail van, postal van',
 'step-van':'parcel van, delivery truck, bread van','box-truck':'removal van, moving truck, lorry, truck','refuse-truck':'garbage truck, bin lorry, dustcart, trash truck',
 'fire-engine':'fire truck, fire brigade',ambulance:'ambulance','police-car':'police, cop car, patrol car','city-bus':'bus, coach','articulated-bus':'bendy bus, long bus',
 'double-decker':'double decker bus, london bus, red bus',streetcar:'tram, trolley, tramway',motorcycle:'motorbike, bike',scooter:'moped, motor scooter',bicycle:'bike, push bike, cycle',
 'cargo-bicycle':'cargo bike','e-scooter':'electric scooter, kick scooter',vaporetto:'water bus',gondola:'venetian boat','water-taxi':'motor boat, speed boat, motorboat, speedboat','cargo-boat':'barge, work boat',
 'kei-truck':'small truck, mini truck','ambulance-box':'american ambulance, box ambulance','police-suv':'police car, patrol car','transit-bus':'american bus, bus',sandolo:'rowing boat, row boat',
 pram:'stroller, buggy, baby carriage, pushchair',wheelchair:'wheel chair',suitcase:'luggage, trolley case',rollator:'walker, walking frame',
}
const nameOf=r=>String(r.what).slice(String(r.what).indexOf(':')+1)
const names=()=>vehicles.filter(Boolean).map(({name,label,words=[],wide,high,long})=>
 ({name,label,words:[...words,...also[name]?.split(', ')??[]],size:[wide,high,long],group:'Vehicles'}))

// Its own coats, or those that it has in some city, or the colours of private cars.
const plain='f1f1ee 101113 5c6064 b9bdc0 24406e 9b1b20 2f4a3a c8612a'.split(' ')
const coats=new Map()
function coatsOf(row){
 if(!coats.has(row.id)){
   const own=row.colours?.split(' ').map(c=>c.split('+'))
   let met=null
   for(const f of own?[]:fleetTable)for(const list of ['kinds','bus','tram','water'])met??=f[list]?.find(([k])=>k.id===row.id&&k.coats.length)?.[0].coats
   coats.set(row.id,own??met??plain.map(c=>[c]))
 }
 return coats.get(row.id)
}
// A linear colour as the number that a paint is written with.
const inked=c=>c.reduce((n,v)=>256*n+round(255*sqrt(max(0,min(1,Number.isFinite(+v)?+v:0)))),0)
// The way that it has gone on its path.
function wayOf({path,speed,loop}={},time){
 if(!(path?.length>1))return 0
 let whole=0
 for(let i=1;i<path.length;i++)whole+=hypot(path[i][0]-path[i-1][0],path[i][2]-path[i-1][2])
 const way=max(.01,+speed||1.4)*time
 return loop?way:min(whole,way)
}
const lively=r=>!!(r.does?.run||r.does?.path?.length>1)
let painted
const buffer=new Float32Array(16*512)
function build(r,{time=0,level=2,country='us',hand=-1}={}){
 const at=vehicleId(nameOf(r)),id=at<0?vehicleId('saloon'):at,row=vehicles[id],does=r.does??{}
 const land=Object.hasOwn(plates,does.country??country)?does.country??country:'us',t=templateOf(id,land,hand>0?1:-1)
 const seed=((+r.id||0)*.6180339887)%1,list=coatsOf(row),[first,second]=list[Math.floor(seed*list.length)],tone=c=>paintTone(c,row.cloth)
 const ink=Array.isArray(r.colour)?inked(r.colour):parseInt(first,16),way=wayOf(does,time)
 const poses=Object.entries(does.moves??{}).filter(([,v])=>v===null||Number.isFinite(v))
 const state={paint:tone(ink),paint2:tone(parseInt(second??(row.name==='streetcar'?'e9e6dc':'f1f1ee'),16)),paint3:tone(0xf1f1ee),way,drawn:way,steer:0,bones:still,night:!!does.lights,brake:false,turn:0,back:false,beacon:0,
   moves:{...lively(r)?movesOf(row,time,seed):null,...Object.fromEntries(poses)}}
 // Another matter is on all that is painted, and in its own colour if nobody gave one.
 painted??=['paint','paint2','paint3'].map(roleOf)
 const matter=typeof r.matter==='string'?substanceId(r.matter):undefined,cover=matter===undefined?null:[r.colour?finishTone(ink,matter):.5,200+matter]
 const near=min(4,max(0,Math.trunc(level)||0)+1),out=[],frame={x:0,y:0,z:0,c:1,d:0}
 // A length in metres is that of the whole vehicle, so it keeps its shape.
 const k=Array.isArray(r.size)?max(.001,min(...[row.wide,row.high,row.long].map((v,i)=>(+r.size[i]>0?+r.size[i]:v)/v))):1
 const take=(t,i)=>{
   if(!setVehicle(buffer,0,t,near,frame,state,null,i))return
   const q=Array.from(buffer.subarray(0,16))
   if(cover&&painted.includes(t.job[i])){q[9]=cover[0];q[10]=cover[1]}
   if(k!==1)for(const j of [0,1,2,4,5,6])q[j]*=k
   out.push(q)
 }
 for(let i=0;i<t.n;i++)take(t,i)
 if(near>2){const said=lettersOf(t,seed);for(let i=0;i<said.n;i++)take(said,i)}
 return out
}
// One that stands is compiled once and kept.
// Joints of what is pulled or led, all at rest.
const still=new Float64Array(200)
const vehicle={kind:'vehicle',names,build,moves:lively,lively:true}
register(vehicle)
export default vehicle
