import {conditions} from './weather.js?v=1f299a82ae99'
// The clouds over a street. One answer for the eye, the shadows on the ground, the glass
// that mirrors them and the rain that falls out of them. The kernels turn it into shapes
// (cloudSegment in optics/street.h and dist/viewfinder.wgsl).
export const cloudSlots=2296
const {min,max,log,sin,PI}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
const chance=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
// The kernels cut heaps out of a noise. This threshold leaves a cloud over a share of
// the sky.
export const deckOf=cover=>{const p=clamp(cover,.004,.996);return .083*log(p/(1-p))-.008}
// base, depth: metres. dense: extinction of the droplets per metre, .03 to .1 in a
// cumulus and .01 to .05 in rain clouds (Hess, Koepke and Schult 1998). sheet: 0 heaps, 1 a closed
// layer. veil: the share of the direct sun that the layer keeps for itself.
export function cloudsOf(s,sky=conditions(s)){
 const day=Math.floor((Date.parse(s.date)||0)/864e5),luck=k=>chance(day*2654435+(s.seed|0)*31+k*7919)
 // Warm air has to rise higher before its water condenses: 125 m for each kelvin that
 // the dew point lies below. The ground is warmest in the early afternoon.
 const warm=clamp(sin(PI*((s.hour??12)-6.5)/15)),high=850+650*warm+250*luck(1)-500*sky.haze
 let out={kind:'cumulus',cover:clamp(-.06+.62*luck(2)+.16*warm+.35*sky.haze+.3*(sky.wet??s.rain??0)),base:high,depth:420+520*warm*luck(3)+250*warm,dense:.045,sheet:.08+.4*(1-warm)*luck(6),cirrus:luck(4)*luck(5)*.9,veil:0,rain:0}
 const amount=clamp(Math.abs(sky.fall)),level=s.weatherStrength??.8,mode=level>0?s.forecast:0
 if(Number.isFinite(sky.cloud))out.cover=clamp(sky.cloud,.01,.996)
 // Mist and fog hang under a low sheet. Rain and snow come out of a closed layer, showers
 // out of heaps that have grown tall, with bright gaps between them. The base of a storm
 // has thin places, which stand out pale from the dark ones. A record of the
 // weather knows how much of the sky was covered.
 let wet,k=0
 if(mode===1||mode===6){k=clamp(2*level);wet={kind:'stratus',cover:.996,base:mix(420,160,level),depth:320,dense:.02,sheet:1,cirrus:0,veil:.94*level}}
 else if(amount>.02||mode===5){
   k=mode===5?1:clamp(3*amount)
   wet=mode===5||sky.storm>.2
     ?{kind:'cumulonimbus',cover:.95,base:560,depth:mix(2600,4200,sky.storm??1),dense:.016,sheet:.55,cirrus:0,veil:1}
     :mode===4||sky.cloud<.8
     ?{kind:'cumulonimbus',cover:.78+.16*amount,base:620,depth:2600,dense:.02,sheet:.2,cirrus:.3,veil:.8*k}
     :{kind:'nimbostratus',cover:.996,base:mix(1000,520,amount),depth:mix(900,2600,amount),dense:.012,sheet:1,cirrus:0,veil:k}
 }
 if(wet){
   for(const i of ['cover','base','depth','dense','sheet','cirrus'])out[i]=mix(out[i],wet[i],k)
   out.kind=wet.kind;out.veil=wet.veil;out.rain=amount
 }
 // Some days a thin sheet of ice crystals comes first, eight kilometres up. The sun shines
 // through it with a ring around it.
 out.halo=clamp(.9-3*out.veil)*(luck(8)<.14?clamp(.45+.7*luck(9)):0)
 if(out.halo)out.cover*=.35
 // A bow stands in falling drops that the sun reaches: under showers, with gaps between them.
 out.bow=amount>0&&sky.fall>0&&out.kind==='cumulonimbus'&&!(sky.storm>.6)?1-Math.exp(-3.2*amount*(sky.wet??1)):0
 // Somebody may choose the clouds. Weather that falls keeps its own: no rain out of a clear sky.
 const own=s.clouds
 if(wet&&k>.3)return own?.bow?{...out,bow:own.bow,veil:own.veil??out.veil,cover:max(.6,own.cover??0)}:out
 return {...out,...own}
}
// How far the sun's dogs stand from it, around the horizon, when it is so high: the least
// bending in plates that float level (Bravais). 0 when it is too high for them.
export function dogsAt(alt){
 const h=max(0,alt),n=Math.sqrt(1.31**2-sin(h)**2)/Math.cos(h)
 return h<1&&n<2?2*Math.asin(n/2)-PI/3:0
}
// What a scene and a link may say about the clouds, or undefined.
const limits={cover:[0,1],cirrus:[0,1],halo:[0,1],bow:[0,1],veil:[0,1],sheet:[0,1],base:[100,6000],depth:[100,9000]}
export function knownClouds(c){
 if(!c||typeof c!=='object'||Array.isArray(c))return
 const rows=Object.entries(c)
 return rows.length&&rows.every(([k,v])=>Object.hasOwn(limits,k)&&Number.isFinite(v)&&v>=limits[k][0]&&v<=limits[k][1])?c:undefined
}
export function packClouds(a,s,sky=conditions(s)){
 a.fill(0,cloudSlots,cloudSlots+32)
 const c=cloudsOf(s,sky)
 // Word 12: whether the satellites may say how much of the sky is covered. The words
 // from 32 on belong to the weather on the ground.
 a.set([1,deckOf(c.cover),c.base,c.depth,c.dense,c.sheet,c.halo?max(.3,c.cirrus):c.cirrus,0,0,0,c.veil,c.rain,+!(c.rain||c.veil||Number.isFinite(sky.cloud)||s.clouds?.cover!==undefined)],cloudSlots)
}
