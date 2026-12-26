// How loud a thing is and why: sound power by octave (63 Hz to 8 kHz) out of what the thing
// does. Measured or published where a source stands beside it, `assumed` where none does.
// Decibels over 1 picowatt for a power, over 20 micropascals for a pressure.
import {bands,levelA,p0,sum} from './acoustics.js?v=0e2865b371bb'
import {others as oldOthers,wheels as oldWheels,whisper} from './bygone-sound.js?v=0e2865b371bb'
const {log10,max,min,pow,sin,sqrt,abs,floor}=Math

// --- on wheels -----------------------------------------------------------
// Directive (EU) 2015/996 (CNOSSOS-EU), table F-1 as it was corrected in 2021. For each
// category: rolling at 70 km/h, how it grows with the logarithm of the speed, the engine
// at 70 km/h, how that grows with the speed itself.
const road={
 car:[[79.7,85.7,84.5,90.2,97.3,93.9,84.1,74.3],[30,41.5,38.9,25.7,32.5,37.2,39,40],[94.5,89.2,88,85.9,84.2,86.9,83.3,76.1],[-1.3,7.2,7.7,8,8,8,8,8]],
 lorry:[[84,88.7,91.5,96.7,97.4,90.9,83.8,80.5],[30,35.8,32.6,23.8,30.1,36.2,38.3,40.1],[101,96.5,98.8,96.8,98.6,95.2,88.8,82.7],[-1.9,4.7,6.4,6.5,6.5,6.5,6.5,6.5]],
 heavy:[[87,91.7,94.1,100.7,100.8,94.3,87.1,82.5],[30,33.5,31.3,25.4,31.8,37.1,38.6,40.6],[104.4,100.6,101.7,101,100.1,95.9,91.3,85.3],[0,3,4.6,5,5,5,5,5]],
 moped:[null,null,[88,87.5,89.5,93.7,96.6,98.8,93.9,88.7],[4.2,7.4,9.8,11.6,15.7,18.9,20.3,20.6]],
 motorcycle:[null,null,[95,97.2,92.7,92.9,94.7,93.2,90.1,86.5],[3.2,5.9,11.9,11.6,11.5,12.6,11.1,12]]
}
// What tyres do on stones that are not asphalt: the same directive, table F-4 (2021), hard
// elements that do not lie in a herring bone, and what the speed takes from it.
const sett=[12.3,11.9,9.7,7.1,7.1,2.8,4.7,4.5]
// Water between tyre and road: two to five decibels more in all (Ishikawa 2002), nearly all
// of it a hiss. The shape over the octaves is assumed.
const film=[0,0,0,0,1.5,5.5,9,10]
// Which category, how many cylinders and at how many turns a minute the engine idles. A bus of a
// town was 4 dB louder in German streets (Steven 2005) than the directive has it: ours is in the middle.
const wheels={...oldWheels,
 'city-bus':['lorry',6,600,2],'double-decker':['lorry',6,600,2],'transit-bus':['lorry',6,600,2],'articulated-bus':['heavy',6,600],'box-truck':['lorry',4,700],'refuse-truck':['heavy',6,650],
 'fire-engine':['heavy',6,650],'ambulance-box':['lorry',6,650],'step-van':['lorry',4,700],'mail-truck':['car',4,800],motorcycle:['motorcycle',2,1200],scooter:['moped',1,1700],
 'kei-car':['car',3,850],'kei-truck':['car',3,850],'tokyo-cab':['car',4,0],'city-car':['car',3,800]
}
// What rolls without an engine, or on rails, or swims. All of these are assumed, at the
// speed that is given: the pressure level at 7.5 m and how it grows with the speed.
const others={...oldOthers,
 bicycle:{at:5,grows:30,power:[44,46,48,50,53,55,52,46]},'cargo-bicycle':{at:4.5,grows:30,power:[48,50,53,54,56,57,53,46]},'e-scooter':{at:5,grows:25,power:[50,54,58,62,64,63,58,50]},
 streetcar:{at:9,grows:30,power:[97,96,97,100,97,92,86,78]},
 vaporetto:{at:3,grows:12,power:[102,101,97,93,90,86,80,72],engine:[6,1000,1500]},'water-taxi':{at:2.8,grows:14,power:[97,97,94,91,88,85,79,71],engine:[6,800,1600]},'cargo-boat':{at:2.2,grows:12,power:[96,96,92,88,86,82,76,68],engine:[4,800,1500]},
 gondola:{at:1,grows:20,power:[50,54,60,64,64,61,55,46]},sandolo:{at:1,grows:20,power:[48,52,58,62,62,59,54,45]},
 pram:{at:1.2,grows:30,power:[50,52,55,56,54,51,47,40]},wheelchair:{at:1.2,grows:30,power:[48,50,52,53,52,50,46,40]},suitcase:{at:1.3,grows:30,power:[62,66,70,73,74,71,66,58]},rollator:{at:.9,grows:30,power:[50,53,56,58,57,54,50,44]}
}
export const categoryOf=name=>others[name]?name:(wheels[name]??['car'])[0]
const rows=[]
// The power of one vehicle in each octave. speed: m/s. pull: how hard it speeds up, m/s².
// wet: 0 to 1. stones: it rolls over setts.
export function vehiclePower(name,speed,{pull=0,wet=0,stones=false,electric=false}={}){
 const other=others[name]
 if(other){
   const g=other.grows*log10(max(.08,abs(speed)/other.at)),still=other.engine?-9:-60
   return other.power.map(v=>v+max(still,g))
 }
 const [kind,,,plus=0,older=0]=wheels[name]??['car'],[AR,BR,AP,BP]=road[kind],kmh=abs(speed)*3.6
 // The directive begins at 20 km/h. Below that a tyre goes on by its own law, and an engine
 // that only turns is 8 dB quieter than at 20 (assumed).
 const v=max(20,kmh),slow=kmh<20?8*(1-kmh/20):0,idle=pull>.3?slow*.4:slow
 const push=pull>0?min(5,3.2*pull):max(-3,1.5*pull)
 return bands.map((_,b)=>{
   const rolls=AR&&kmh>1?AR[b]+BR[b]*log10(max(3,kmh)/70)+wet*film[b]+(stones?sett[b]:0):-99
   rows[0]=rolls;rows[1]=electric?kmh>1&&kmh<=20?whisper[b]+30*log10(max(5,kmh)/20):-99:AP[b]+BP[b]*(v-70)/70-idle+push+older
   return sum(rows)+plus
 })
}
// The beat of an engine: the first of its tones in hertz and how the low octaves share their
// energy between the tones and the noise. The gears of an ordinary car (assumed).
const gears=[7.6,13.5,20.5,28.5,37]
export function engineOf(name,speed,pull=0){
 const other=others[name],kmh=abs(speed)*3.6
 if(other){
   if(!other.engine)return null
   const [n,idle,most]=other.engine
   return {hz:(idle+(most-idle)*min(1,abs(speed)/other.at))/60*n/2,cylinders:n}
 }
 const [kind,n=4,idle=780]=wheels[name]??['car']
 // A hybrid stands still without a sound.
 if(!idle&&kmh<8)return null
 const big=kind==='lorry'||kind==='heavy',up=(big?1500:kind==='car'?2300:5200)*(1+.25*max(0,min(1,pull)))
 const steps=big?gears.map(g=>g*1.25):kind==='moped'?[13]:gears
 let turns=idle||900
 for(const g of steps){turns=max(idle||900,kmh/g*1000);if(turns<up)break}
 return {hz:turns/60*n/2,cylinders:n}
}

// --- on foot --------------------------------------------------------------
// Somebody who walks, two steps a second, at their own ears: 28.5 dB(A) on grass, 40.1 on
// stone, 48.6 on wood, 66.1 on gravel (Aletta, Kang, Astolfi, Fuda 2016, Sustainable Cities and
// Society 27:367, table 2). The shapes over the octaves are assumed: a heel is a thud
// and a click, gravel grinds.
const grounds={
 stone:[40.1,[28,33,36,40,42,40,36,28],[30,26,19,13,9,7,5,4]],gravel:[66.1,[30,36,42,48,55,60,61,57],[40,40,45,50,55,55,50,40]],
 wood:[48.6,[42,48,51,50,45,40,34,26],[60,55,45,32,20,12,8,5]],grass:[28.5,[26,28,28,28,30,32,32,29],[40,40,45,50,55,60,60,50]],
 snow:[46,[26,30,36,44,48,48,46,42],[60,60,70,80,85,85,75,60]],water:[52,[30,34,40,46,50,52,50,46],[50,50,60,70,75,70,60,50]],
 carpet:[24,[30,31,28,24,20,16,12,8],[45,40,30,20,12,8,6,4]],metal:[56,[40,46,52,56,56,52,48,42],[90,120,140,120,90,60,40,25]],sand:[36,[26,28,30,32,34,35,33,28],[50,50,55,60,60,60,55,45]]
}
export const groundOf=name=>/grass|lawn|leaf|soil|sedum/.test(name)?'grass':/gravel/.test(name)?'gravel':/sand|compacted/.test(name)?'sand':/snow/.test(name)?'snow':/carpet|felt|velvet/.test(name)?'carpet':
 /oak|walnut|pine|beech|teak|wood|deck/.test(name)?'wood':/steel|iron|alumin/.test(name)?'metal':/^water$/.test(name)?'water':'stone'
// How loud soles are beside those of that study: soft ones, leather, heels (assumed).
export const soles={soft:0,leather:7,heels:12}
const EAR=1.6
// The energy of one step in each octave, in Pa² s at 1 m, and how long each rings.
export function stepEnergy(ground,{sole='soft',speed=1.35,wet=0,seed=.5}={}){
 const [all,shape,ring]=grounds[ground]??grounds.stone
 const k=all-levelA(shape)+20*log10(EAR)-10*log10(2)+(ground==='stone'||ground==='wood'?soles[sole]??0:0)+25*log10(max(.4,speed)/1.35)+5*(seed-.5)
 const splash=ground==='stone'?[0,0,0,1,3,6,8,8].map(v=>v*wet):[0,0,0,0,0,0,0,0]
 return {energy:shape.map((v,b)=>p0*p0*pow(10,(v+k+splash[b])/10)),ring:ring.map(v=>v/1000)}
}
// The pressure that a shot has to start with so that it brings this energy: it rises within
// `attack` and falls by e in `ring` (the square falls twice as fast).
export const strike=(energy,ring,attack=.002)=>energy.map((e,b)=>sqrt(e/(ring[b]/2+.375*attack)))

// --- people ----------------------------------------------------------------
// Normal speech, power by octave: ISO 3382-3, table 1. 57.4 dB(A) at one metre.
export const speech=[48,60.9,65.3,69,63,55.8,49.8,44.5]

// --- weather ----------------------------------------------------------------
// Rain that falls on the ground around, as a pressure at the ear. At night on two hills
// near Kobe: 53.4 dB(A) over gravel and 59 under trees at 40 mm/h, 9 to 10 dB more for ten
// times the rain, even from 1 to 4 kHz and weaker above (Kobe University 2023, tables 5, figures 9 and
// 11). A street lies between the two.
const patter=[34,36,39,44,49,50,49,43]
export const rainLevel=(rate,over=55)=>rate>0?patter.map(v=>v-levelA(patter)+over+10*log10(rate/40)):patter.map(()=>-60)
// How much falls, in millimetres an hour, for the strength that the page shows: from a drizzle
// to a downpour (assumed: the page has no unit there).
export const rateOf=fall=>fall>0?.6*pow(75,min(1,fall)):0
// Drops of a rain by their size: Marshall and Palmer 1948, and how fast they fall: Atlas 1973.
// Returns how many fall on a square metre in a second that are larger than `from` millimetres.
export function dropsOn(rate,from=1){
 let n=0
 const slope=4.1*pow(max(rate,.01),-.21)
 for(let d=from+.05;d<6;d+=.1)n+=8000*Math.exp(-slope*d)*max(0,9.65-10.3*Math.exp(-.6*d))*.1
 return n
}
// Leaves in the wind, as the power of a broad tree of 12 m. Rustling grows with about the
// fourth power of the wind and lies between 2 and 8 kHz, higher for small leaves (after Fégeant 1999;
// the level is assumed: 45 dB(A) at 10 m in 5 m/s). Needles sing lower and without a rustle.
const leaves=[52,52,54,58,64,69,71,67],needles=[56,58,62,66,66,62,56,48]
export const treePower=(wind,{high=12,needle=false,bare=false}={})=>(needle?needles:leaves).map(v=>v+40*log10(max(.15,wind)/5)+20*log10(high/12)-(bare?16:0))
// Wind at one's own ears: eddies, so only the low octaves (assumed after Strasberg 1988).
export const draught=wind=>[46,41,34,26,17,8,0,-10].map(v=>v+50*log10(max(.2,wind)/5))
// How the wind comes and goes: the same at the same second of the world.
export const gust=(t,seed=1)=>{const k=(seed%997)*.0063;return max(.25,1+.27*sin(.81*t+k)+.17*sin(.31*t+2.1*k)+.12*sin(1.93*t+5*k)+.08*sin(4.7*t+k))}
// Small waves on a quay or a hull, at 3 m (assumed).
export const lapping=[36,40,43,44,42,38,33,26]

// --- what lies behind all of it ------------------------------------------
// A town that one does not see: 35 to 40 dB(A) in a quiet street at night, 50 to 55 by day (WHO Night Noise
// Guidelines 2009, table 1.1 and many noise maps). Far traffic, so mostly low. `town`: 0 in the wild
// to 1 in the middle of a large city. `busy`: how many drive, 0 to 1.
const hum=[50,47,42,38,35,27,15,2]
export const cityHum=(town,busy)=>hum.map(v=>v-levelA(hum)+(town<=.02?16:26+12*sqrt(town)+13*log10(max(.1,busy)*10)*town))
