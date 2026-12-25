// How warm things are: the numbers behind the heat view (key I, dist/eyes.js).
//
// A surface has the temperature at which it loses as much as it gets. It gets sunlight
// and the warmth of the air, and it loses to the air and to the cold sky. What is thin
// follows within minutes. What is thick remembers the day: a wall that had the sun at
// four is still warm at eight. All of that is one response, that of a thick body whose
// face exchanges heat with the air (Carslaw and Jaeger, Conduction of Heat in Solids,
// 2.7). Its only property is the effusivity e of the material, in W s^.5 / (m2 K).
//
// The kernels do the part that depends on the place: who stands in the sun now, which way
// a surface looks, and what it is made of. All the rest is worked out here, once for a
// picture. Temperatures reach them as numbers of film: 0 is 45 degrees below the air, 1 is
// 50 degrees more. So light and warmth can share every road through the kernels.
import {sunlight} from './mapdata.js?v=21db25e10399'
import {conditions} from './weather.js?v=21db25e10399'
import {filmWay} from './eyes-film.js?v=21db25e10399'
import {eyeOf,waveWords} from './waves.js?v=21db25e10399'
import {frameBasis} from './spatial.js?v=21db25e10399'
import {eyesOffset} from './practical.js?v=21db25e10399'
const {sin,cos,exp,sqrt,max,min,abs,PI,round}=Math
export const eyesAt=eyesOffset,below=45,scale=50,stefan=5.670374e-8
export const film=(t,air)=>(t-air+below)/scale
export const degrees=(value,air)=>value*scale-below+air

// exp(x^2) erfc(x) for x>=0 without overflow (Abramowitz and Stegun 7.1.26 and 7.1.23).
export function scaledErfc(x){
 if(x>3)return (1-.5/x**2+.75/x**4-1.875/x**6)/(x*sqrt(PI))
 const t=1/(1+.3275911*x)
 return t*(.254829592+t*(-.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))
}
// How far a face has warmed after this many seconds of one watt per square metre.
export const response=(seconds,h,e)=>e<=0?1/h:(1-scaledErfc(h*sqrt(seconds)/e))/h

// Monthly normals of 1991 to 2020, rounded: January, July, and the span of a day.
const normals=[
 [35.7,139.7,5.4,25.7,7.5],[47.6,-122.3,5.7,19.2,9],[40.8,-74,.9,25.3,8],[48.9,2.3,4.9,20.7,8.5],
 [51.5,-.1,5.5,18.9,8.5],[45.4,12.3,3.6,24.2,8.5],[37.8,-122.4,10.7,14.9,6.5],[41.9,12.5,7.8,25.6,11],
 [52.5,13.4,.9,19.8,9],[41.4,2.2,10,24.6,7.5],[55.8,37.6,-6.2,19.7,8],[25.2,55.3,19.3,36.5,11],
 [1.35,103.8,26.5,28.2,6.5],[-33.9,151.2,23.5,13.4,8],[-22.9,-43.2,27,21.9,7],[30,31.2,14,28.9,11],
 [22.3,114.2,16.5,28.9,5],[31.2,121.5,4.9,28.6,7.5],[34.05,-118.2,14.5,23.4,10],[19.4,-99.1,14.6,17.6,13]]
const dayOf=date=>{const d=new Date((date||'2026-06-21')+'T12:00:00Z');return isNaN(d)?172:(d-Date.UTC(d.getUTCFullYear(),0,0))/864e5}
// The usual temperature of the air at a place, a day and an hour of its clock.
export function usualAir(s,hour=s.hour??12){
 const lat=s.lat??45,lon=s.lon??0,south=lat<0
 // Away from the stations: a fit by latitude. It knows no seas and no mountains.
 let jan=27.5-.0068*lat*lat-(south?-1:1)*.27*abs(lat),jul=27.5-.0068*lat*lat+(south?-1:1)*.27*abs(lat),span=9
 let best=4
 for(const [a,b,c,d,e] of normals){
   const far=Math.hypot(lat-a,((lon-b+540)%360-180)*cos(lat*PI/180))
   if(far<best){best=far;jan=c;jul=d;span=e}
 }
 // The warmest day comes a month after the longest, the warmest hour after three.
 const year=.5-.5*cos(2*PI*(dayOf(s.date)-20)/365.25)
 return jan+(jul-jan)*year+.5*span*cos(2*PI*(hour-15.2)/24)
}
export const airAt=(s,hour)=>(s.temperature??usualAir(s))+(hour===undefined?0:usualAir(s,hour)-usualAir(s))

// Sunlight on a face that looks at the sun, and from the rest of the sky on level
// ground, in W/m2. The clear sky of Meinel (1976), and the usual tenth of it scattered.
export function sunpower(alt,haze=0){
 const up=sin(alt)
 if(up<=.01)return [0,max(0,.01+up)*400]
 const mass=1/(up+.50572*(alt*180/PI+6.07995)**-1.6364),clear=1361*.7**(mass**.678)
 return [clear*(1-.6*haze)**2,(.11*clear+20)*sqrt(up)+.5*haze*clear*up]
}
// What the clear sky sends back is less than what a surface loses to it: the emissivity of
// the sky by the dew point (Berdahl and Martin, 1984). Clouds close most of that window.
export const skyLoss=(air,cloud,dew=air-9)=>stefan*(air+273.15)**4*(.289-.0056*dew-7.3e-5*dew*dew)*(1-.8*cloud)
// Nights cool down to about the dew point (FAO, Irrigation and drainage paper 56).
const dewAt=s=>s.dew??min(24,airAt(s,3))

const thickness=[600,1800]
// The day before is worked out again when something of it has changed, not for every picture.
let known='',numbers=null
export function heatOf(s){
 const {haze:h=0,wet:w=0}=conditions(s),key=[s.lat,s.lon,s.date,round(30*(s.hour??12)),round(2e2*(s.alt??.6)),s.temperature,s.dew,s.cover,h,w,s.wind].join()
 if(key!==known){numbers=balance(s);known=key}
 return numbers.slice()
}
function balance(s){
 const haze=conditions(s).haze||0,wet=min(1,max(0,conditions(s).wet||0)),wind=s.wind||0
 const air=airAt(s),hour=s.hour??12
 const h=5.7*((air+273)/293)**3+6+4*min(8,1.2+.5*wind)*.8
 const cloud=min(1,(s.cover??.35)+.65*haze)
 const [beam,diffuse]=sunpower(s.alt??.6,haze),loss=skyLoss(air,cloud,min(air,dewAt(s)))
 const seen=conditions(s).haze||0
 // The last hour of sun has the shadows of now. What was before is the same for all
 // that look the same way: a level that rises and falls with the direction.
 const recent=3600
 const history=[]
 for(let i=0;i<48;i++){
   const t=((hour-i/2)%24+24)%24,p={lat:s.lat??45,lon:s.lon??0,date:s.date,hour:t}
   sunlight(p)
   const [b,d]=sunpower(p.alt,haze)
   history.push({b:b*(1-.55*cloud),d:d+b*.12*cloud,way:[sin(p.az)*cos(p.alt),sin(p.alt),cos(p.az)*cos(p.alt)],air:airAt(s,t)-air})
 }
 const ways=[]
 for(let i=0;i<12;i++)for(const y of [0,.3,.75]){const a=i*PI/6,c=sqrt(1-y*y);ways.push([sin(a)*c,y,cos(a)*c])}
 for(let i=0;i<10;i++)ways.push([0,1,0])
 const memory=thickness.map(e=>{
   const S=t=>response(t,h,e),weight=new Array(48).fill(0)
   for(let k=0;k<144;k++){
     const from=max(recent,(k-.5)*1800),to=(k+.5)*1800
     if(to>from)weight[k%48]+=S(to)-S(from)
   }
   // What is older than three days counts with the mean of a day.
   const rest=(1/h-S(143.5*1800))/48
   for(let i=0;i<48;i++)weight[i]+=rest
   // The deep part keeps the mean of the day, the skin follows the air of now.
   let warm=0,lost=0
   history.forEach((q,i)=>{warm+=weight[i]*h*q.air;lost+=weight[i]*loss})
   const sums=ways.map(n=>history.reduce((sum,q,i)=>sum+weight[i]*(q.b*max(0,n[0]*q.way[0]+n[1]*q.way[1]+n[2]*q.way[2])+q.d*(.5+.5*n[1])),0))
   return {sun:planeFit(ways,sums),warm,lost:lost+loss*S(recent)}
 })
 const S=response(recent,h,1200),soft=(1/S-h)/1200
 const vapour=min(.6,max(.14,.2+.008*air))*(1+5*haze)
 const pond=usualAir({...s,hour:15.2})-4
 const words=[1,0,1,0,h,soft,film(max(1,pond),air),wet,below/scale,85/scale,vapour,beam/1000,diffuse/1000/.73,film(air-9,air),
   ...memory[0].sun.map(v=>v/scale),...memory[1].sun.map(v=>v/scale),
   memory[0].warm/scale,memory[1].warm/scale,loss/h/scale,memory[0].lost/scale,memory[1].lost/scale,air,.00016*(1+vapour)*(1+8*seen*seen),film(21,air)]
 const roof=air+surfaceRise(words,{share:.9,store:1200,way:[0,1,0],lit:sin(max(0,s.alt??.6))})
 words[1]=film(min(air-7,14),air);words[2]=film(max(air+9,34,roof+1),air)
 return words
}
// Least squares of c0 + c.n over some directions.
function planeFit(ways,values){
 const m=Array.from({length:4},()=>new Array(5).fill(0))
 ways.forEach((n,i)=>{const r=[1,...n];for(let a=0;a<4;a++){for(let b=0;b<4;b++)m[a][b]+=r[a]*r[b];m[a][4]+=r[a]*values[i]}})
 for(let a=0;a<4;a++){
   for(let b=0;b<4;b++)if(b!==a){const f=m[b][a]/m[a][a];for(let c=a;c<5;c++)m[b][c]-=f*m[a][c]}
 }
 return m.map((r,i)=>r[4]/r[i])
}
// How much warmer than the air a face is, as the kernels work it out (warmth() in
// dist/viewfinder.wgsl and optics/street.h). lit: cosine of the sun on it, 0 in shade.
export function surfaceRise(w,{share,store,eps=.94,way=[0,1,0],lit=0,open=1}){
 const [h,soft]=[w[4],w[5]],x=min(3,store/1200)
 const at=(a,b)=>store<600?a*store/600:a+(b-a)*min(1,(store-600)/1200)
 const sun=k=>max(0,w[k]+w[k+1]*way[0]+w[k+2]*way[1]+w[k+3]*way[2])
 const gain=1000/(h+soft*store)/scale
 const lost=store<600?w[24]+(w[25]-w[24])*store/600:at(w[25],w[26])
 const fill=(.46+.27*way[1]+.14*way[0])*open*w[12]
 return scale*(share*(gain*(w[11]*lit+fill)+open*at(sun(14),sun(18)))+at(w[22],w[23])-eps*lost*(.5+.5*way[1])*open)
}
// The coldest and the warmest that the film shows, in its own numbers.
export const heatSpan=s=>s.eyesSpan?s.eyesSpan.map(t=>film(t,airAt(s))):heatOf(s).slice(1,3)
// Light travels .2998 m in a nanosecond. The flash of this view lasts about one.
export const lightWay=.299792458
// Where it goes off if nobody has pointed: some steps ahead of the eye and over its head.
export function flashAt(s){
 if(s.eyesFrom)return s.eyesFrom
 const [ahead]=frameBasis(s),level=Math.hypot(ahead[0],ahead[2])||1,far=min(7,max(.4,(s.focus||7)*.7))
 const eye=eyeOf(s)
 return [eye[0]+ahead[0]/level*far,eye[1]+.12*far,eye[2]+ahead[2]/level*far]
}
// The packet of another way to see. What only the light of day knows is switched off in it:
// lamps, the shine of a wet street, falling drops, the darker fill of the camera's own sky.
export function packEyes(params,s,city){
 const way=filmWay(s)
 // The eyes of an eagle take the light of day.
 if(!way||way===11)return params
 params[eyesAt]=way;params[eyesAt+3]=s.eyesPalette||0
 if(way===1){params.set(heatOf(s),eyesAt);params.set(heatSpan(s),eyesAt+1);params[eyesAt+3]=s.eyesPalette||0}
 if(way===4){
   // As the shell of light grows it gets thinner. The film is made more sensitive with it.
   const far=lightWay*(s.eyesTime??18),wide=.13+.012*far
   params.set([...flashAt(s),far,wide,4*min(70,max(.4,far))**2],eyesAt+4)
 }
 if(way===8||way===9){params.set(waveWords(s,city,airAt(s)),eyesAt+1);params[eyesAt+3]=s.eyesPalette||0}
 // No haze and no clouds in between. A small scene keeps other things in these words.
 if(s.type===6&&(way===1||way===4||way===5||way===8||way===9)){params[48]=params[53]=params[60]=0;params[51]=params[52]=1}
 return params
}
