// Where the water goes. What falls lies as a film on the ground, stands in hollows, lies as
// snow, runs into the drains or dries, and nothing gets lost on the way (tests/weather-budget.mjs).
// Millimetres of water over a square metre of street, hours, °C, m/s, kilopascal.
// No clock, no scene and no import: the same input gives the same street.
const {min,max,exp,sqrt,floor,log}=Math
// What the pores of an asphalt keep when the rest has run off, and what the hollows of a
// street hold. Handbooks of drainage give .5 to 3 mm for both together.
export const FILM=.2,POOL=1.3
// A street lets its water go within minutes: 5 to 10 for 12 m with a slope of 2 %
// (kinematic wave, FHWA RD-87-105, table 6).
const RUNS=.1,LEAKS=.012
// Saturated vapour over water, kilopascal (Tetens).
export const vapour=t=>.6108*exp(17.27*t/(t+237.3))
// How fast an open film dries, mm/h: air that is not full yet, the wind, and the sun on dark
// ground. Three numbers are fitted to three rows of 132 drying tests on asphalt in a
// climate chamber (Harwood and others 1988, FHWA RD-87-105, table 8). The other
// rows are the test of it.
export const dries=({temp,humid,wind,sun})=>{
 // A street is a little warmer than its air. In air that is as good as full nothing dries.
 const dry=max(0,vapour(temp+1.5)-humid*vapour(temp))*min(1,max(0,.99-humid)/.05)
 return dry*(.21+.085*sqrt(max(0,wind)))+6.2e-4*max(0,sun)
}
// Fresh snow is light when it is cold (Hedstrom and Pomeroy 1998), kg/m³.
export const freshDensity=t=>67.92+51.25*exp(min(1.5,t)/2.59)
// It settles by itself, in the first hours most (Anderson 1976), and under its own weight.
function settle(rho,swe,t,dt){
 const cold=exp(.04*min(0,t)),own=.01*cold*(rho>150?exp(-.046*(rho-150)):1),load=.00026*swe*cold*exp(-.021*rho)*3.6
 return min(550,rho*exp((own+load)*dt))
}
// Grains grow and dust settles: the light that snow sends back after so many days (US Army
// Corps of Engineers 1956). melting: 0 in frost, 1 in thaw.
export const snowAlbedo=(days,melting=0)=>.85*((1-melting)*.94**(max(0,days)**.58)+melting*.82**(max(0,days)**.46))
// Drops that are spread like those of Marshall and Palmer (1948) take this much light
// per metre. rate in mm/h.
export const rainExtinction=rate=>rate>0?2*Math.PI/4*8000*2/(4.1*rate**-.21)**3*1e-6:0
// Flakes are wider for the same water. Dry snow after ITU-R P.1814 in dB per km, and no
// less than wet snow of the same recommendation.
export const snowExtinction=rate=>rate>0?max(5.495*rate**1.38,3.785*rate**.72)*log(10)/10/1000:0
// The distance at which a dark thing keeps a fiftieth of its contrast.
export const sightOf=k=>-log(.02)/k

// film, pool and swe lie on the ground. rho is the density of the snow, age how many days
// ago the last of it fell. ran, dried and fell are the books.
export const dryStreet=()=>({film:0,pool:0,swe:0,rho:100,age:0,ran:0,dried:0,fell:0})
export const depthOf=q=>q.swe/max(50,q.rho)
// One step of dt hours under constant air. Every loss is an exponential or is cut at what
// is there, so that a long step stays right.
export function step(q,air,dt){
 const o={...q},{rain=0,snowing=0,temp}=air
 o.fell+=(rain+snowing)*dt
 if(snowing>0){
   const fresh=snowing*dt,rho=freshDensity(temp)
   o.rho=(o.swe+fresh)/(o.swe/o.rho+fresh/rho)
   o.swe+=fresh
   // Two millimetres of water are enough to hide what was there.
   o.age*=exp(-fresh/2)
 }
 let water=rain*dt
 if(o.swe>0){
   // 4 mm a day for each degree above frost (Hock 2003: 2.5 to 5.5), and warm rain.
   const melt=min(o.swe,max(0,temp)*(4/24+.0125*rain)*dt)
   o.swe-=melt;water+=melt;o.age+=dt/24
   o.rho=settle(o.rho,o.swe,temp,dt)
   if(o.swe<1e-6){water+=o.swe;o.swe=0;o.age=0;o.rho=100}
 }
 o.film+=water
 const over=max(0,o.film-FILM),flow=over*(1-exp(-dt/RUNS))
 const caught=min(flow*.45,POOL-o.pool)
 o.film-=flow;o.pool+=caught;o.ran+=flow-caught
 const leak=o.pool*(1-exp(-LEAKS*dt))
 o.pool-=leak;o.ran+=leak
 // Snow hides the ground from the sun and from dry air.
 if(!o.swe){
   const e=dries(air)*dt,film=min(o.film,e),pool=min(o.pool,e*poolShare(o.pool)+(e-film)*.02)
   o.film-=film;o.pool-=pool;o.dried+=film+pool
 }
 return o
}
// The share of a street that stands under water when its hollows hold so much.
export const poolShare=pool=>.2*(max(0,pool)/POOL)**.6
const GRID=.05
// The street `hours` after it was `start`, under the air `airAt(hour)`. Always walks the same
// grid and takes the rest as one shorter step: a seek lands where playing would have
// come to. path remembers the way, for the next question.
export function after(start,airAt,hours,path=[]){
 const n=floor(hours/GRID+1e-9)
 let i=min(n,path.length-1),q=i>=0?path[i]:(path[0]=start,i=0,start)
 for(;i<n;i++)path[i+1]=q=step(q,airAt((i+.5)*GRID),GRID)
 const rest=hours-n*GRID
 return rest>1e-7?step(q,airAt(n*GRID+rest/2),rest):q
}
export const kept=(a,b)=>(b.fell-a.fell)-(b.ran-a.ran)-(b.dried-a.dried)-(b.film+b.pool+b.swe-a.film-a.pool-a.swe)
