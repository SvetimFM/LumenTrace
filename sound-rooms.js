// What a room does to sound, and a roof, a pane, an umbrella, thin air. A room is measured
// out of what it is really made and furnished of: its floor, walls and ceiling from the rows of
// dist/interiors.js, its columns and vaults from dist/halls.js, every chair from dist/furnish.js.
// Pure functions, and three causes for dist/hearing.js: umbrella, drip and suit.
import {swallows,sabine,areaOf,airLosses,levelA,pascals,sortOf} from './acoustics.js?v=a24778a34563'
import {rainOn} from './rain-sound.js?v=a24778a34563'
export {rainOn} from './rain-sound.js?v=a24778a34563'
import {dropsOn,rateOf} from './sound-causes.js?v=a24778a34563'
import {interiors} from './interiors.js?v=a24778a34563'
import {hallOf} from './halls.js?v=a24778a34563'
import {furnish} from './furnish.js?v=a24778a34563'
import {rainHistory,flight,parcels,runoff} from './awning.js?v=a24778a34563'
import {gusts,deflection} from './jet-wind.js?v=a24778a34563'
import {within} from './premises.js?v=a24778a34563'
const {PI,abs,min,max,sqrt,pow,log10,hypot,floor,ceil,round,sin,cos,exp}=Math
const none=()=>new Float64Array(8),FRONT=.17
const hash=(a,b=0)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return ((h^h>>>13)>>>0)/4294967296}

// The room of city.rooms in which the ear is, or null.
export function roomAt(city,at){
 for(const r of city?.rooms??[]){
   const x=at[0]-r.X,z=at[2]-r.Z
   if(x*x+z*z>max(2500,(r.d+r.b-r.a)**2)||at[1]<r.y-.3||at[1]>r.y+r.top)continue
   const [u,v]=within(r,at[0],at[2])
   if(u>=r.a&&u<=r.b&&v>=0&&v<=r.d)return r
 }
 return null
}
// How far the door of a room stands open for whoever is there, 0 to 1: as doorOf() of
// dist/chambers.js turns its leaves. The wings of a revolving door always close it.
const OPEN=2.7,SHUT=4.4
export function ajar(r,[x,,z]){
 if(r.way==='open')return 1
 if(!r.open||!r.door||r.way==='revolve')return 0
 const [u,v]=within(r,x,z),t=min(1,max(0,(SHUT-hypot(u-r.door.u,v))/(SHUT-OPEN)))
 return t*t*(3-2*t)
}

// --- what is in it ----------------------------------------------------------
// Square metres that swallow everything, for one thing, 63 Hz to 8 kHz. Chairs after annex C of
// ISO 12354-6, the ends of the scale assumed.
const wooden=[.02,.02,.02,.03,.04,.04,.04,.04],soft=[.08,.10,.20,.25,.30,.35,.35,.35]
// Somebody who sits or stands, .4 to .5 m² where speech is (after the same annex).
export const person=[.05,.10,.20,.35,.45,.50,.50,.50]
// Backs of books and of folded clothes on a shelf, a square metre (assumed).
const paper=[.15,.20,.25,.30,.35,.35,.40,.40]
// Plasterboard under laths, as ceilings of shops are (Harris 1991, table 30.1).
const board=[.20,.29,.10,.05,.04,.07,.09,.09]
const seats={sofa:3,banquette:1.6,booth:2,bench:2,seats:3}
function thing({name,o,su=1}){
 const [a,b,c,d]=o.box,w=(b-a)*su,l=d-c,h=o.high-max(0,o.low),long=max(w,l),face=long*h
 if(/^rug|^carpet/.test(name))return [w*l,'carpet']
 if(/velvet|sofa|armchair|banquette|booth|pouf|zabuton|barber|couch|^bed|cushion/.test(name))return [seats[name.split('.')[0]]??1,soft]
 if(/clothes|fabric|coat|curtain|noren|teddy|mannequin|towel/.test(name))return [1.5*face,'curtain']
 if(/books/.test(name)&&h>.6)return [face,paper]
 if(/^chair|^stool/.test(name))return [1,wooden]
 // Hard things that scatter sound: the volume of the box around them to the power of 2/3,
 // formula 4 of ISO 12354-6. What is smaller than a metre may be left out.
 return long>=.6&&h>.05?[pow(w*l*h,2/3),flat]:null
}
const flat=Array(8).fill(1),ballast=[.15,.25,.4,.55,.6,.6,.6,.6]
const nameOf=text=>text?.replace(/#[0-9a-f]+(?:\|[0-9a-f]{6})*/g,'').match(/[a-z][a-z-]{2,}/)?.[0]??'plaster-smooth'
// Wood on a wall is a thin panel before air, on a floor it is not.
const panel=name=>sortOf(name)==='parquet'?'wood':name

// --- the front ----------------------------------------------------------------
// How much weaker a pane lets sound through: EN 12758, table 1, for one of 4 mm and two of 4
// mm, 125 Hz to 4 kHz. The ends are assumed. A door leaf of 40 mm wood: assumed.
export const panes={single:[14,17,20,26,32,33,26,31],double:[18,21,17,25,35,37,31,36],leaf:[17,19,22,25,28,30,32,33]}
// Where fronts still have one pane (assumed).
const plain=new Set(['jp','it','gr','ma','vn','th','in'])
// The gap around a door that is shut, in metres (assumed: no seals, a brush below).
const GAP=.003
// A station has no front: what of the street comes down its stairs (assumed).
const buried=[38,40,42,45,48,50,52,54]
// The level inside is that outside, less so many decibels: ISO 12354-3, Lin = Lout - R + 10 log(S/A).
// open: 0 to 1, how far the door is.
export function letIn({glass,door,pane,area8},open=0){
 if(glass+door.m2<.05)return buried
 return area8.map((A,b)=>{
   const leaf=(1-open)*door.m2*pow(10,-(door.wood?panes.leaf:panes[pane])[b]/10)+(1-open)*GAP*door.round
   return max(0,-10*log10((glass*pow(10,-panes[pane][b]/10)+leaf+open*door.m2)/A))
 })
}

// What a room is for the ear. people: how many are in it, each of them swallows some.
//   volume m³, surfaces [[m², substance or eight shares], …], rt s by octave, area m² that swallow
//   at 1 kHz, area8 the same by octave, wide m, facade dB by octave with the door as it is when nobody is near,
//   glass m², door {m2, round, wood}, pane: for letIn()
const kept=new WeakMap()
export function roomSound(room,city,people=0){
 let all=kept.get(room)
 if(!all)kept.set(room,all={base:measured(room,city),by:new Map()})
 const n=min(400,round(people))
 let out=all.by.get(n)
 if(!out){
   if(all.by.size>60)all.by.clear()
   const {base}=all,surfaces=n?[...base.surfaces,[n,person]]:base.surfaces,rt=sabine(base.volume,surfaces,indoors)
   const lost=airLosses(indoors),area8=rt.map((_,b)=>areaOf(surfaces,b)+4*base.volume*lost[b]/4.343)
   out={...base,surfaces,rt,area8,area:area8[4]}
   out.facade=letIn(out,room.way==='open'?1:0)
   all.by.set(n,out)
 }
 return out
}
const indoors={celsius:20,humidity:50}
function measured(room,city){
 const row=interiors[room.kind]??interiors.shop,{a,b,d,top,door}=room,W=b-a,Z=d-FRONT,floorArea=W*Z
 const hall=hallOf({a,b,d,top,kind:row,door}),surfaces=[],add=(m2,what)=>{if(m2>.05)surfaces.push([m2,what])}
 let volume=W*Z*top,over=floorArea,walls=2*(W+Z)*top
 if(row.hall?.roof==='vault'&&hall){
   // As hallOf() builds it: the nave between the columns under its vault, lower aisles beside it.
   const aisle=hall.middle?hall.ceiling:0,line=hall.middle?(hall.middle[1]-hall.middle[0])/2+.3:W/2,inner=hall.middle?line-.26:W/2
   const pointed=row.hall.arch==='pointed',rise=min(pointed?1.25*inner:inner,.38*top),spring=top-rise-.1
   volume=Z*(2*inner*spring+(pointed?1.42:PI/2)*inner*rise)+(aisle?Z*(W-2*line)*aisle:0)
   over=Z*PI*sqrt((inner*inner+rise*rise)/2)+(aisle?Z*(W-2*line):0)
   walls=2*Z*(aisle||spring)+2*W*spring*.95+(aisle?4*Z*max(0,spring-aisle):0)
 }
 // The panes and the door of the front, and what windows a church has (a seventh of its walls, assumed).
 const [half,high]=room.opening??[room.w,min(top,2.6)],tall=door?min(door.tall,top):0
 const leaf=door?{m2:2*door.half*tall,round:2*(2*door.half+tall),wood:!!room.leaf}:{m2:0,round:0,wood:false},glass=row.hall?.glass?walls/7:max(0,2*half*max(0,min(high,top)-.42)-leaf.m2)
 const dado=row.dado?min(walls*.5,parseFloat(row.dado)*(2*Z+W)):0
 add(floorArea,nameOf(row.floor));add(over,row.tall||/^(pine|oak|walnut|concrete)/.test(nameOf(row.ceil))?panel(nameOf(row.ceil)):board)
 add(glass,'glass');add(leaf.m2,leaf.wood?'wood':'glass');add(dado,panel(nameOf(row.dado)))
 // Below ground, stairs, passages and tunnels are holes that give nothing back, a tenth of the walls
 // of the platforms and a quarter of those of a hall; beside the platforms lies ballast (all assumed).
 const holes=door?0:walls*(room.tunnel?.1:.25)
 add(holes,flat);if(room.tunnel)add(.45*floorArea,ballast)
 add(max(0,walls-glass-leaf.m2-dado-holes),panel(nameOf(row.walls)))
 if(hall)add(hall.solids.filter(q=>q[3]===22&&q[9]==='column'||row.hall.pillars&&q[9]==='column').reduce((n,q)=>n+(q[3]===22?2*PI*q[4]*2*q[5]:8*q[4]*2*q[5]),0),nameOf(row.hall.column??row.walls))
 // Things of one sort together, so that the list stays short.
 const {items=[]}=!door?{}:furnish({a,b,d,top,door:room.way==='revolve'?{...door,deep:2.76}:door,seed:room.seed,country:city?.shops?.country??'',posts:hall?.posts??[],middle:hall?.middle??null},row.plan)
 const sorts=new Map()
 for(const q of items){const t=thing(q);if(t)sorts.set(t[1],(sorts.get(t[1])??0)+t[0])}
 for(const [what,m2] of sorts)add(m2,what)
 return {volume,surfaces,wide:sqrt(floorArea),glass,door:leaf,pane:plain.has(city?.shops?.country)?'single':'double'}
}

// The drops on one's own umbrella: dull taps, many small ones and few big ones.
const CLOTH=.8
export function umbrella(h,s,{cloth}={}){
 const fall=h.sky?.fall??0
 if(!(s.umbrella||cloth)||fall<.01||h.at[1]-h.ground>8)return
 const area=cloth?.area??CLOTH,energy=cloth?.energy??CLOTH
 if(!(energy>.00001&&area>.00001))return
 const rate=h.sky.rain>0?h.sky.rain:rateOf(fall)
 const level=rainOn('umbrella',rate).map(v=>v+10*log10(energy/CLOTH))
 const p=pascals(levelA(level)),share=dropsOn(rate,1.1)*area*.65,big=dropsOn(rate,2.3)*area
 // The bed of all the small drops together, and those that one can count.
 const bed=none();for(let b=0;b<8;b++){bed[b]=pascals(level[b]-3);h.total[b]+=2*bed[b]*bed[b]}
 h.voices.push({id:'umbrella',seed:23,l:bed,r:bed,wide:true,send:0})
 // A drop of the engine has 1.0 p² times its ringing in seconds times .23 in each ear.
 const each=(n,part,tau)=>p*sqrt(part/max(.5,n)/(tau*.23))
 h.drops.push({rate:min(110,share),hz:[520,1500],p:each(min(110,share),.25,.004),tau:.004},{rate:min(24,big),hz:[300,800],p:each(min(24,big),.25,.009),tau:.009})
 h.say('umbrella',levelA(level))
}

// Only a few impacts stand out from the background of rain. Select
// them by outlet and release time. The same impacts remain audible
// when the sound buffer is divided differently or the scene rewinds.
// Assume 1e-7 of mgh radiates into the air above the pavement. Sample
// one in five with five times the energy to preserve the mean power.
const splash=[.1,.2,.4,.7,1,.9,.5,.2],coefficient=413/(2*PI)*1e-7*9.81
const ring=splash.reduce((sum,v)=>sum+v*v,0)*(.007/2+.375*.002)
function canvasRain(h,s,shades){
 if(!shades?.length||!(h.until>h.from))return false
 let edge,distance=6,point
 for(const a of shades){
   const x=h.at[0]-a.x,z=h.at[2]-a.z
   const u=max(-a.w,min(a.w,z*a.nx-x*a.nz))
   const d=hypot(x+u*a.nz,z-u*a.nx,h.at[1]-a.level)
   if(d>=distance)continue
   edge=a;distance=d;point=[a.x-u*a.nz,a.level,a.z+u*a.nx]
 }
 if(!edge)return false
 const span=flight(edge),from=h.from-span,until=h.until-span
 const history=rainHistory({...s,time:h.until},h.sky)
 const rate=runoff(edge,history(until)).rate
 if(rate<1e-6&&runoff(edge,history(from)).rate<1e-6)return true
 const wind=gusts(s,h.sky,from,h.until),height=edge.low-edge.level
 parcels(edge,history,from,until,(at,m,x,z,key)=>{
   const seed=key^Math.imul(round(at*1e4),719)
   if(hash(seed)>.2||m<1e-8)return
   const t=at+span,when=h.due(t)
   if(when===null)return
   const dx=deflection(wind,t,span),k=hash(seed,7)
   const p=sqrt(5*coefficient*m*height/ring)
   const hz=1100+1350*k
   h.shoot([x+dx,edge.level+.02,z-.36*dx],{when,bands:splash.map(v=>v*p),decay:.007,travels:true,
     tones:k<.45?[[hz,hz*1.2,p*.65,.014,.05]]:[],seed})
 })
 const power=coefficient*height*2*edge.w*rate/max(1,distance*distance)
 if(power>4e-8)h.say('canvas',10*log10(power/4e-10),point)
 return true
}

// Drops from the eave of the nearest house, in the rain and as long as all is wet after it.
export function drip(h,s,{city}={}){
 if(canvasRain(h,s,city?.shades))return
 const wet=h.sky?.wet??0,fall=h.sky?.fall??0,rays=h.here?.rays
 if(wet<.25||fall<0||!rays||h.at[1]-h.ground>4)return
 let near=null
 for(const q of rays)if(q[1]&&(!near||q[0]<near[0]))near=q
 if(!near||near[0]>7)return
 const e=near[1],{at,ground}=h,along=(at[0]-e.x)*e.dx+(at[2]-e.z)*e.dz,side=((at[0]-e.x)*e.dz-(at[2]-e.z)*e.dx)<0?-1:1
 const often=fall>.01?min(1,.35+fall):.12*wet
 // One place in every 1.7 m, and only some of them. Each has two chances a second.
 for(let i=ceil((along-6)/1.7);i<=(along+6)/1.7;i++){
   const key=floor(abs(e.x*31+e.z*17))*97+i,u=i*1.7
   if(u<0||e.l&&u>e.l||hash(key,1)>.45)continue
   for(let n=floor(h.from*2)-1;n<=h.until*2;n++){
     if(hash(key,n)>often)continue
     const t=(n+hash(n,key))/2,when=h.due(t)
     if(when===null)continue
     const k=hash(key+n,5),hz=1000+900*k,from=[e.x+e.dx*u+side*e.dz*.4,ground+.02,e.z+e.dz*u-side*e.dx*.4],p=pascals(38+9*hash(n,key+3))
     // It hits, and where it falls into a puddle it leaves a bubble that sings: 3.3/radius, Minnaert 1933.
     h.shoot(from,{when,bands:[.1,.2,.4,.7,1,.9,.5,.2].map(v=>v*p),decay:.007,tones:k<.6?[[hz,hz*1.25,p*1.1,.022,.05]]:[],seed:key*7+n})
   }
 }
 h.say('drip',34+20*log10(often+.3)-20*log10(max(1,near[0])),[e.x+e.dx*along,ground,e.z+e.dz*along])
}

// --- the air itself -----------------------------------------------------------------
export const airless=s=>s?.air===0||s?.vacuum===true||s?.field==='orbit'
// What carries sound at so many metres above the sea: ISO 2533, the standard atmosphere. A source of the same power
// makes a pressure that goes with the root of rho c. gain: times that for every pressure.
// celsius, humidity, pressure: for hear({air}).
export function airOf(s,above=s?.sea??0){
 if(airless(s))return {vacuum:true,gain:0,level:-Infinity,pressure:0,celsius:0}
 const m=min(11000,max(-400,above)),T=288.15-.0065*m,pressure=101325*pow(T/288.15,5.2559),level=10*log10(pressure/101325*sqrt(288.15/T))
 return {vacuum:false,gain:pow(10,level/20),level,pressure,celsius:T-273.15}
}
// One's own breath in a suit and the fan that moves its air, the only things to be heard where
// there is no air: 46 and 38 dB(A), fourteen breaths a minute (assumed).
const breath=[20,26,32,38,42,41,36,28],fan=[36,39,38,35,32,27,20,12]
export function suit(h,s){
 if(!airless(s))return
 const t=h.time/4.3,u=t-floor(t),deep=.8+.4*hash(floor(t),9)
 // In for a third, a short rest, out a little longer and duller, a rest.
 const bow=(a,z)=>u>a&&u<z?sin(PI*(u-a)/(z-a))**1.3:0,into=bow(.02,.36),out=bow(.42,.86)
 const put=(id,row,over,g,seed,turn)=>{
   const k=levelA(row),p=none()
   for(let b=0;b<8;b++){p[b]=pascals(row[b]-k+over+turn*(b-3.5))*g;h.total[b]+=p[b]*p[b]}
   h.voices.push({id,seed,l:p,r:p,wide:true,send:0})
 }
 put('fan',fan,38,1,31,0)
 put('breath',breath,46,deep*max(into*.8,out),37,into>out?1.2:-1.2)
 h.say('breath',44)
}
export const words={umbrella:'Rain on your umbrella',drip:'Drops from the eaves',canvas:'Rain dripping from the awning',breath:'Your own breath'}
