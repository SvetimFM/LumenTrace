// The numbers behind two ways to see (key I, dist/eyes.js): the call of a bat, and radio.
// optics/waves.h and dist/viewfinder.wgsl hold the part that depends on the place.
import {filmWay} from './eyes-film.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {frameBasis} from './spatial.js?v=a24778a34563'
const {exp,sqrt,floor,round,hypot,max,min}=Math

// What air swallows of a tone, in decibels a metre (ISO 9613-1). tone in hertz, t in degrees
// C, wet in per cent. Tones for people go far. Of 50 kHz the air takes more than a decibel a
// metre, and a bat knows nothing of the other side of a wide street.
export function soundLoss(tone,t=15,wet=60){
 const T=t+273.15,k=T/293.15,h=wet*10**(4.6151-6.8346*(273.16/T)**1.261)
 const oxygen=24+4.04e4*h*(.02+h)/(.391+h),nitrogen=k**-.5*(9+280*h*exp(-4.17*(k**(-1/3)-1)))
 return 8.686*tone*tone*(1.84e-11*sqrt(k)+k**-2.5*(.01275*exp(-2239.1/T)/(oxygen+tone*tone/oxygen)+.1068*exp(-3352/T)/(nitrogen+tone*tone/nitrogen)))
}
export const soundSpeed=t=>331.3*sqrt(1+t/273.15)
export const bat=5e4
// How far away the things are whose echo comes back just now. s.eyesTime: milliseconds since
// the call, 0 for all echoes at once.
export const callWay=(s,air=15)=>s.eyesCall??(s.eyesTime>0?s.eyesTime/2000*soundSpeed(air):0)

export const eyeOf=s=>{const [ahead]=frameBasis(s);return s.target.map((v,i)=>v-(s.distance||0)*ahead[i])}
export const senderCount=24
// A place on a grid of half a metre round the origin, as one number. Below 0 it is a phone.
export function senderWord([x,y,z],phone,origin){
 const a=round(2*(x-origin[0]+128)),b=round(2*(y-origin[1]+8)),c=round(2*(z-origin[2]+128))
 return a<0||a>511||c<0||c>511||b<0||b>62?0:(phone?-1:1)*(1+a+512*c+262144*b)
}
const chance=(a,b)=>{let h=Math.imul(round(a)^0x9e3779b9,0x85ebca6b)^Math.imul(round(b),0xc2b2ae35);h=Math.imul(h^(h>>>15),0x2c1b3c6d);return ((h^(h>>>13))>>>0)/4294967296}
function within(x,z,p){
 let odd=false
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
   if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])odd=!odd
 return odd
}
// Nobody maps routers. One stands in every home that has a wall on the street, two metres
// behind it, every eight metres, on a floor by chance: always the same in the same house.
const homes=new WeakMap()
function routersOf(houses){
 let all=homes.get(houses)
 if(all)return all
 all=[]
 for(const {p} of houses)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const dx=p[i]-p[j],dz=p[i+1]-p[j+1],l=hypot(dx,dz),n=floor(l/8+.35)
   for(let k=0;k<n;k++){
     const u=(k+.5)/n,x=p[j]+dx*u,z=p[j+1]+dz*u
     for(const side of [2,-2]){
       const X=x+side*dz/l,Z=z-side*dx/l
       if(within(X,Z,p)){all.push([X,1.4+3.1*floor(4*chance(4*x,4*z)),Z]);break}
     }
   }
 }
 homes.set(houses,all)
 return all
}
// The senders near the eye: routers in the houses, and a phone with two of three people.
export function sendersOf(s,city){
 const [ex,,ez]=eyeOf(s)
 // Rank in the horizontal plane before sampling the terrain. Walkers
 // carry a function for the height of their route, including bridges.
 const near=points=>points.map(p=>[hypot(p[0]-ex,p[2]-ez),p]).filter(q=>q[0]<70)
   .sort((a,b)=>a[0]-b[0]).slice(0,12).map(q=>q[1])
 const walkers=[]
 for(const a of city?.population??[]){
   if(a.car||!Number.isFinite(a.x)||!Number.isFinite(a.z))continue
   // Crowd seeds are fractions. Hash their significant bits, so that
   // neighbours with seeds in the same half do not all carry phones.
   if(chance(Math.fround(a.seed??0)*16777216,7)<.67)walkers.push([a.x,a,a.z])
 }
 const land=city?.ground??s.ground
 const phones=near(walkers).map(([x,a,z])=>{
   const h=typeof a.ground==='function'?a.ground(x,z):a.ground
   return [x,(Number.isFinite(h)?h:heightAt(land,x,z))+1,z]
 })
 const ground=heightAt(land,ex,ez)
 const routers=near(routersOf(city?.houses??[])).map(([x,y,z])=>[x,y+heightAt(land,x,z),z])
 return {ground,phones,routers}
}
// The words behind the first of eyesOffset. The third of them is the palette.
export function waveWords(s,city,air){
 const words=new Float32Array(29)
 if(filmWay(s)===8){words[3]=soundLoss(bat,air,60);words[6]=callWay(s,air);return words}
 const {ground,phones,routers}=s.eyesSenders??sendersOf(s,city),eye=eyeOf(s)
 const low=floor(min(...[...routers,...phones].map(q=>q[1]),ground+40))
 const origin=eye.map((v,i)=>i===1?low:8*round(v/8))
 words[0]=origin[0];words[1]=origin[1];words[3]=origin[2];words[4]=ground
 const all=[...routers.map(q=>senderWord(q,false,origin)),...phones.map(q=>senderWord(q,true,origin))].filter(Boolean).slice(0,senderCount)
 words.set(all,5)
 return words
}
