import {after,dryStreet,depthOf,poolShare,snowAlbedo,rainExtinction,snowExtinction,sightOf,FILM} from './weather-budget.js?v=a24778a34563'
// The weather of a scene: one answer for the eye, the ear, the people and the ground.
// It follows from the scene alone, at its absolute time, so that scrubbing, Play and
// exposures agree. dist/weather-budget.js knows where the water goes.
export const skies=['Off','Mist','Rain','Snow','Showers','Storm','Fog','Record']
const [OFF,MIST,RAIN,SNOW,SHOWERS,STORM,FOG,RECORD]=skies.keys()
const {min,max,abs,sin,cos,exp,log,floor,round,PI}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// The control of the wind counts in these, metres per second.
export const BREEZE=5
// mm/h of water at full strength. 2 mm/h is light rain, 10 heavy, 40 a thunderstorm.
const rainOf=k=>20*k**4,snowOf=k=>5*k**3,stormOf=k=>80*k**3
const strengthOf=(rate,most,power)=>clamp((max(0,rate)/most)**(1/power))

// The air of a day in the year at this latitude, and warmer in the afternoon: a rule
// of thumb, in degrees Celsius. The weather of the scene adds to it (conditions).
export function airOf({lat=45,date='2026-06-14',hour=12}){
 const day=(Date.parse(date)-Date.parse(date.slice(0,4)+'-01-01'))/864e5,far=abs(lat)
 const mean=28-.0065*far*far,swing=.27*far*(lat<0?-1:1)
 return mean+swing*cos(2*PI*(day-201)/365.25)+(1+.06*far)*cos(2*PI*(hour-15.5)/24)
}
// Hours since 1970 on the clock of the place.
export const hoursOf=s=>(Date.parse(s.date)||0)/36e5+(s.hour??12)+(s.time||0)/3600
// Weather belongs to a place with a sky. Studios and other planets have none.
export const hasWeather=s=>s.type===6&&!s.overlook&&(!s.field||['quay','estuary'].includes(s.field))
const front=(t,phase)=>.5+.32*sin(t*.21+phase)+.18*sin(t*.59+2*phase)

// What the air does at an hour of the clock: mm/h of water, °C, m/s, shares.
function airAt(s,mode,level,wind,at){
 const day=floor(at/24),hour=at-24*day,plain=airOf({lat:s.lat,date:new Date(day*864e5).toISOString().slice(0,10),hour})+(s.warmer??0)
 // Four fifths of the sun at noon reach dark ground on a clear day.
 const sun=max(0,sin(PI*(hour-6)/12))*(.55+.35*cos(abs(s.lat??45)*PI/180))*900
 if(mode===RECORD)return recorded(s.record,at)??{rain:0,snowing:0,temp:plain,humid:.65,wind,sun,cloud:.3,gust:wind,storm:0}
 const air={rain:0,snowing:0,temp:plain,humid:clamp(.62+.2*cos(2*PI*(hour-4)/24)),wind,sun,gust:1.5*wind,storm:0,cloud:undefined}
 const wet=k=>{air.humid=.95;air.sun*=.12;air.temp-=3*k}
 if(mode===MIST||mode===FOG)Object.assign(air,{humid:1,sun:sun*mix(.6,.2,level),temp:min(plain-1,14)})
 else if(mode===RAIN){wet(1);air.rain=rainOf(level);air.temp=max(1.5,air.temp)}
 // Half of the time a shower is somewhere else.
 else if(mode===SHOWERS){wet(.7);air.rain=.4*rainOf(level);air.sun*=4;air.temp=max(2,air.temp)}
 else if(mode===STORM){wet(2);air.rain=stormOf(level);air.wind=max(wind,4+9*level);air.gust=2*air.wind;air.storm=level;air.temp=max(9,air.temp)}
 else if(mode===SNOW){air.snowing=snowOf(level);air.humid=.96;air.sun*=.2;air.temp=min(-1.5,plain-2)}
 return air
}
// A record says what was measured at every full hour. Rain and snow are what fell in it.
function recorded(r,at){
 if(!r)return
 const t=at-(Date.parse(r.from)||0)/36e5,n=r.temp?.length??0
 if(!n)return
 const k=clamp(t,0,n-1),i=min(n-1,floor(k)),j=min(n-1,i+1),f=k-i,of=a=>mix(a?.[i]??0,a?.[j]??a?.[i]??0,f)
 const hour=((at%24)+24)%24,cloud=of(r.cloud)
 return {rain:r.rain?.[i]??0,snowing:r.snow?.[i]??0,temp:of(r.temp),humid:of(r.humid),wind:of(r.wind),gust:max(of(r.gust),of(r.wind)),cloud,
   sun:max(0,sin(PI*(hour-6)/12))*700*(1-.75*cloud**3),storm:(r.code?.[i]??0)>=95?.8:0,fog:[45,48].includes(r.code?.[i])}
}

// Intervals seen by a local heat source. A new storm has no influence
// before its edit. Showers use a fixed one-second lattice and a recording
// keeps its original hourly bins, independent of the order of exposures.
const forcingKeys=['forecast','weatherStrength','record','wind']
// Where an outlet can carry only liquid, the fourth argument keeps
// separate the part of this water that was already liquid in the air.
export function rainfall(s,q,from,to,emit,windOnly=false,detailFrom=-Infinity){
 const tape=s.journal
 const changes=tape&&forcingKeys.some(k=>Object.hasOwn(tape.initial,k))
 if(!changes&&s.forecast!==RECORD&&(windOnly||s.forecast!==SHOWERS)){
   emit(from,(q.rain+q.snowing)/3600,q.breeze,q.rain/3600)
   return
 }
 const sky={...s,time:0}
 const set=values=>{
   for(const key of forcingKeys)if(Object.hasOwn(values,key))sky[key]=values[key]
 }
 const interval=end=>{
   if(from>=end)return
   const mode=hasWeather(sky)?sky.forecast??0:0,level=sky.weatherStrength??.8,wind=(sky.wind||0)*BREEZE
   if(mode===SHOWERS&&!windOnly){
     // A cold hearth can remember a valve event long after the fine
     // weather history. Bound the replay of remote shower ticks by
     // using the same mean flux as airAt for that earlier interval.
     if(from<detailFrom){
       const liquid=.4*rainOf(level)/3600
       emit(from,liquid,wind,liquid)
       from=min(end,detailFrom)
     }
     const phase=((sky.seed??0)%997)*.0063
     while(from<end){
       const tick=floor(from)
       const liquid=rainOf(level*front(tick+.5,phase))/3600
       emit(from,liquid,wind,liquid)
       from=min(end,tick+1)
     }
   }else if(mode===RECORD&&sky.record){
     const start=(Date.parse(sky.record.from)||0)/36e5
     const origin=round((start-hoursOf(sky))*3600)
     while(from<end){
       const hour=floor((from-origin)/3600)
       const air=recorded(sky.record,start+hour+.5)
       emit(from,air?(air.rain+air.snowing)/3600:0,air?.wind??wind,(air?.rain??0)/3600)
       // recorded() holds the first and last hour outside the tape.
       // Traverse either constant tail just once on an extended seek.
       const n=sky.record.temp?.length??0
       from=hour>=n-1||!n?end:min(end,origin+3600*max(0,hour+1))
     }
   }else{
     const air=airAt(sky,mode,level,wind,hoursOf(sky)+from/3600)
     emit(from,(air.rain+air.snowing)/3600,air.wind,air.rain/3600)
     from=end
   }
 }
 if(changes){
   set(tape.initial)
   for(const e of tape.events){
     if(e.time>=to)break
     if(!forcingKeys.some(k=>Object.hasOwn(e.changes,k)))continue
     interval(e.time)
     set(e.changes)
   }
 }
 interval(to)
}

const SOAK=6,FAR=24*40
// The way of each street through time, the last few. Only a memory of what follows from
// its key anyway: with or without it the answer is the same.
const ways=new Map()
function walk(key,start,air,hours){
 let path=ways.get(key)
 if(!path){if(ways.size>7)ways.delete(ways.keys().next().value);ways.set(key,path=[])}
 return after(start,air,hours,path)
}
// How the street is at this hour. A weather that somebody has chosen has been there for six
// hours. Whoever changes it leaves behind what lies on the street then (turned).
function street(s,mode,level,wind,now){
 // A link keeps the hour a little less exactly than the past.
 const past=s.past,has=Array.isArray(past)&&past.length===7&&now>=past[0]-.01&&now-past[0]<FAR
 const who=[mode,level,wind,s.lat,s.warmer]
 if(mode===RECORD){
   const r=s.record,from=(Date.parse(r?.from)||0)/36e5
   if(!r)return dryStreet()
   const swe=(r.lying??0)*250
   return walk(JSON.stringify([RECORD,r]),{...dryStreet(),swe,rho:250,age:swe?3:0},h=>airAt(s,mode,level,wind,from+h),clamp(now-from,0,24*7))
 }
 const start=has?{...dryStreet(),film:past[1],pool:past[2],swe:past[3],rho:past[4],age:past[5]}:dryStreet()
 // Without a past the air of the hour has been so for a while: a rain at noon has wet the
 // street as one at midnight, and nothing hangs on where the day began.
 if(!has)return walk(JSON.stringify([...who,round(now*4)]),start,()=>airAt(s,mode,level,wind,round(now*4)/4),mode?SOAK:0)
 // What has just been chosen shows at once. What was there before goes the way of all water.
 const fresh=mode===RAIN||mode===STORM||mode===SNOW||mode===SHOWERS?walk(JSON.stringify([...who,'soak',past]),start,()=>airAt(s,mode,level,wind,past[0]),past[6]?0:SOAK):start
 return walk(JSON.stringify([...who,past]),fresh,h=>airAt(s,mode,level,wind,past[0]+h),max(0,now-past[0]))
}

let last=null
const asked=['type','overlook','field','rain','weather','forecast','weatherStrength','wind','time','seed','date','hour','lat','snow','record','past','warmer','people','traffic','journal']
// wet, haze, fall, drift and offset are what the kernels have always read. The rest has units:
// rain, snowing mm/h of water · temp °C · humid, cloud, storm 0 to 1 (cloud undefined:
// nobody has said) · breeze, gust m/s · film 0 to 1 of what the pores hold · pool the share
// of the street under water · lying metres of snow · white its albedo · sight metres ·
// shelter the share of people who hold an umbrella now.
export function conditions(s){
 if(last&&asked.every((k,i)=>s[k]===last.of[i]))return last.is
 const is=worked(s)
 last={of:asked.map(k=>s[k]),is}
 return is
}
// The weather control changes velocity, leaving all drops where they
// were at the edit. Integrate each wind interval. The origin is common
// to all exposures, independent of the order in which they are taken.
function windTravel(s,t,phase,speed){
 const distance=x=>x+.23*(cos(phase)-cos(.81*x+phase))/.81
 if(!(t>0&&s.journal&&forcingKeys.some(k=>Object.hasOwn(s.journal.initial,k))))return speed*distance(t)
 let offset=0,v=0
 rainfall(s,null,0,t,(at,water,w)=>{
   offset+=(v-w)*distance(at)
   v=w
 },true)
 return (offset+v*distance(t))/BREEZE
}
function worked(s){
 const mode=s.forecast??0,level=mode===RECORD?1:s.weatherStrength??.8,active=!!(mode&&level&&hasWeather(s)),by=s.rain??0
 const wind=(s.wind||0)*BREEZE
 // Tyres and feet carry off most of what falls while they are many.
 const tracks={wheels:1.05*smooth(0,.7,s.traffic??0),feet:.7*smooth(0,1.1,s.people??0)}
 const base={...tracks,wet:by,haze:s.weather,fall:0,drift:0,offset:0,rain:0,snowing:0,temp:airOf(s)+(s.warmer??0),humid:.62,cloud:undefined,storm:0,breeze:wind,gust:1.5*wind,
   film:by,pool:.24*smooth(.35,1,by),lying:max(0,s.snow??0),white:.85,sight:Infinity,shelter:0}
 if(!active&&!s.past||!hasWeather(s))return base
 const t=s.time||0,phase=((s.seed??0)%997)*.0063,now=hoursOf(s),m=active?mode:OFF
 const air=airAt(s,m,level,wind,now),q=street(s,m,level,wind,now)
 let amount=m===RAIN||m===SNOW||m===STORM?level:m===MIST||m===FOG?level:0
 if(m===SHOWERS){
   const k=front(t,phase)
   amount=level*k;air.rain=rainOf(amount)
   q.film=max(q.film,FILM*min(1,level*(.31+.39*k+.3*front(t-6,phase))))
 }
 if(m===RECORD)amount=air.snowing>air.rain?strengthOf(air.snowing,5,3):strengthOf(air.rain,20,4)
 const snow=air.snowing>air.rain,falls=air.rain+air.snowing>.02
 const speed=air.wind/BREEZE*(snow?.42:1.25)
 // Integrate the gust instead of multiplying instantaneous speed by time.
 const drift=speed*(1+.23*sin(.81*t+phase))
 const offset=falls?windTravel(s,t,phase,air.wind/BREEZE)*(snow?.42:1.25):0
 const film=max(by,min(1,q.film/FILM)),dim=m===MIST||m===FOG?1:snow?.72:.57
 // How far one sees, by the drops and flakes themselves. A mist by its strength.
 const k=rainExtinction(air.rain)+snowExtinction(air.snowing)
 // A fog comes in banks: the street opens and closes again within a minute or two.
 const sight=m===FOG?800*(60/800)**level*(1+.45*sin(t*.071+phase)+.25*sin(t*.173+2*phase)):m===RECORD&&air.fog?400:k>0?sightOf(k):Infinity
 return {...base,wet:film,haze:m===FOG?1:m===RECORD?max(s.weather,air.fog?1:.3*air.cloud**2+.3*smooth(.8,1,air.humid)):s.weather+(1-s.weather)*amount*dim*(m===MIST?1:.6),
   fall:falls?snow?-amount:amount:0,drift:falls?drift:0,offset:falls?offset:0,
   rain:air.rain,snowing:air.snowing,temp:air.temp,humid:air.humid,cloud:air.cloud,storm:air.storm,breeze:air.wind,gust:air.gust,
   film,pool:max(base.pool,poolShare(q.pool)),lying:max(base.lying,depthOf(q)),wheels:base.wheels*(1-.4*smooth(.2,3,air.snowing)),feet:base.feet*(1-.3*smooth(.2,3,air.snowing)),white:snowAlbedo(q.age,smooth(-.5,1.5,air.temp)),sight,
   over:m===RAIN||m===SNOW?.985:m===STORM?.995:m===SHOWERS?.5+.45*amount/max(.01,level):m===RECORD?max(air.cloud??.3,falls?.9:0):undefined,
   shelter:falls?(snow?.3:.92)*smooth(.02,.9,amount):0}
}
// What the kernels read (optics/street.h, WEATHER). The heights of a street have a mean of
// .5 and a spread of .14 there, so a share under water is a level. Below 0: none.
const deviate=p=>{const t=Math.sqrt(-2*log(min(p,1-p))),x=t-(2.30753+.27061*t)/(1+t*(.99229+.04481*t));return p<.5?-x:x}
// How the clouds of the kernels have to stand to cover this share of the sky, in place of what
// satellites saw on one day (measuredDeck in dist/earth-survey.js). undefined: as they saw it.
export function deckOf(q){
 if(q.over===undefined)return
 const p=clamp(q.over,.004,.996)
 return .083*log(p/(1-p))-.008-.237*q.haze
}
export function packWeather(a,q){
 a.set([q.pool>.002?.5+.14*deviate(min(.6,q.pool)):-1,clamp(.12+.3*Math.sqrt(q.rain))*+(q.rain>.05),q.lying,q.white,q.lying?q.wheels:0,q.lying?q.feet:0],2200)
}
// Flight depends on what is falling now, including the gaps in a shower.
// Rain and snow are mm/h of water, gusts are m/s. The response curves
// are estimates. A manual wetness setting also soaks the feeding sites.
// Water stored in the road after a shower does not keep falling on wings.
export function flightExposure(s){
 const {rain,snowing,gust}=conditions(s)
 return max(smooth(.6,1,s.rain??0),smooth(.1,12,rain),.85*smooth(.08,4,snowing),smooth(9,19,gust))
}
// For plans that last longer than a shower: how many hold an umbrella under such a sky.
export function shelterOf(s){
 const m=s.forecast??0,k=s.weatherStrength??.8
 if(!hasWeather(s))return 0
 return m===RAIN||m===STORM?.92*smooth(.02,.9,k):m===SNOW?.3*smooth(.02,.9,k):m===SHOWERS?.5*k:m===RECORD?.3:0
}
// The street after a rain that has stopped so many hours ago.
export const afterRain=(s,hours,strength=.8)=>({forecast:OFF,weatherStrength:.8,rain:0,past:[+(hoursOf({...s,time:0})-hours).toFixed(4),FILM,strength,0,100,0,0]})
// What a place looks like when one comes to it for the first time. Tokyo in June has its
// plum rain, London a shower on its way, New York and Seattle have just had one.
export function opening(s){
 if(s.key==='tokyo')return {forecast:RAIN,weatherStrength:.6}
 if(s.key==='london')return {forecast:SHOWERS,weatherStrength:.55}
 if(s.key==='nyc')return afterRain(s,.35)
 if(s.key==='seattle')return afterRain(s,.8)
 return {}
}
// Some weather for a walk somewhere, by one number from 0 to 1. Half of the days are dry.
export function anyWeather(s,x){
 const own={forecast:OFF,weatherStrength:.8,rain:0,past:undefined},cold=airOf(s)<1
 if(x<.5)return own
 if(x<.62)return {...own,...afterRain(s,.2+6*(x-.5))}
 const k=x<.7?SHOWERS:x<.84?RAIN:x<.89?MIST:x<.93?FOG:STORM
 return {...own,forecast:cold&&k!==MIST&&k!==FOG?SNOW:k,weatherStrength:+(.45+4*(x*10%1)/10).toFixed(2)}
}
// Another weather from this moment on. What lies on the street stays there and goes its way:
// after rain it dries, after snow it thaws. dry: forget it.
// A live intervention starts at this instant. Retain the water and
// the exact timestamp, even for a few drops. The camera preset keeps
// its usual six-hour preview when no interval has been requested.
export function turned(s,want,{gradual=false}={}){
 const out={...want}
 if(!hasWeather(s))return out
 const q=conditions(s),now=hoursOf(s),n=x=>gradual?x:+x.toFixed(4),m=want.forecast??s.forecast??0
 if(want.dry||want.rain!==undefined||want.snow!==undefined){delete out.dry;out.past=undefined;return out}
 if(m===RECORD){out.past=undefined;return out}
 if(want.forecast===undefined&&want.weatherStrength===undefined&&!gradual)return out
 // Wetness and snow by hand become water like all other, and can dry.
 const swe=q.lying*1000*.12,rest=[n(now),n(q.film*FILM),n(1.3*(q.pool/.2)**(1/.6)),n(swe),120,n(q.lying?log(.85/q.white)/log(1/.94):0),gradual?1:0]
 out.past=gradual||rest[1]>.004||rest[2]>.02||rest[3]>.2?rest:undefined
 out.rain=0
 if(s.snow)out.snow=0
 return out
}
export const knownPast=a=>Array.isArray(a)&&a.length===7&&a.every(Number.isFinite)&&abs(a[0])<3e6&&a[1]>=0&&a[1]<2&&a[2]>=0&&a[2]<2&&a[3]>=0&&a[3]<3000&&a[4]>=50&&a[4]<=550&&a[5]>=0&&a[5]<400&&(a[6]===0||a[6]===1)
// What one would say when asked what it is like outside.
export function said(s){
 const q=conditions(s),w=(rate,a,b)=>rate<a?'Light ':rate<b?'':'Heavy ',up=x=>x[0].toUpperCase()+x.slice(1)
 let what=q.storm?'thunderstorm':q.fall<0?w(q.snowing,.8,3)+'snow':q.fall>0?w(q.rain,2.5,10)+'rain':q.sight<900?'fog':q.haze>.4?'mist':
   q.cloud>.85?'overcast':q.cloud>.4?'some clouds':q.cloud!==undefined?'clear':s.forecast===SHOWERS?'between two showers':'dry'
 if(!q.fall&&q.lying>.01)what+=', '+(q.lying<.095?round(q.lying*100)+' cm':round(q.lying*20)*5+' cm')+' of snow'
 else if(!q.fall&&q.film>.25)what+=', the street still wet'
 else if(!q.fall&&q.pool>.03)what+=', puddles left'
 return up(what.toLowerCase())+' · '+round(q.temp)+'°'
}
