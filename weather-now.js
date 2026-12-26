// The weather that was, is and will be at a place, hour by hour, from Open-Meteo
// (https://open-meteo.com, CC BY 4.0). Asked only when somebody wants it: nothing here
// runs by itself. What goes out is a day and a place on a grid of a tenth of a degree.
//
// A record is what dist/weather.js reads: hours of the clock on the wall from 00:00 of
// `from`. rain[i] and snow[i] are what falls between i and i+1 o'clock, in mm of water.
import {zone} from './mapdata.js?v=0e2865b371bb'
export const credit={name:'Open-Meteo',link:'https://open-meteo.com',licence:'CC BY 4.0'}
export const unreachable='I can’t reach the weather service right now. The sky stays as it is.'
// The archive begins on 1 January 1940, and a day needs the two before it.
export const firstDay='1940-01-04'
const HOUR=36e5,DAY=864e5
const kind=text=>Object.assign(Error(text),{kind:true})
const day=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&new Date(date+'T00:00:00Z').toJSON()?.startsWith(date)?Date.parse(date+'T00:00:00Z'):NaN
const dateOf=ms=>new Date(ms).toISOString().slice(0,10)
export const addDays=(date,n)=>dateOf(day(date)+n*DAY)

// The service gives a whole year the offset that holds today, so that a July of 1985
// would come an hour late in December. We ask in UTC and use the clock of the Sun here.
const formats=new Map()
function offset(name,instant){
 let f=formats.get(name)
 if(!f)formats.set(name,f=new Intl.DateTimeFormat('en-GB',{timeZone:name,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))
 const p=Object.fromEntries(f.formatToParts(instant).map(p=>[p.type,+p.value]))
 return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(instant/6e4)*6e4
}
function instantOf(name,wall){
 let t=wall
 for(let i=0;i<2;i++)t=wall-offset(name,t)
 return t
}
export function nowAt(lat,lon,now=Date.now()){
 const wall=now+offset(zone(lat,lon),now)
 return {date:dateOf(wall),hour:(wall%DAY)/HOUR}
}

// What we ask for: the unit that must come back, and what can be true on Earth.
const asked={
 temperature_2m:['°C',-95,65],relative_humidity_2m:['%',0,100],precipitation:['mm',0,450],snowfall:['cm',0,120],
 snow_depth:['m',0,30],weather_code:['wmo code',0,99],cloud_cover:['%',0,100],wind_speed_10m:['m/s',0,115],wind_gusts_10m:['m/s',0,150]
}
const codes=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99])
const tenth=x=>Math.round(x*10)/10+0

// The day and the two before it. For today also the two that come.
export function addressOf({lat,lon,date,today}){
 if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180))throw kind('There is no weather without a place.')
 const at=day(date),now=day(today)
 if(!Number.isFinite(at)||!Number.isFinite(now))throw kind('I need a day for that.')
 if(date<firstDay)throw kind('The records begin in January 1940.')
 if(at>now+14*DAY)throw kind('Nobody knows the weather of that day yet.')
 const from=addDays(date,-2),hours=date===today?120:72,name=zone(lat,lon)
 const first=instantOf(name,day(from)),last=instantOf(name,day(from)+hours*HOUR)
 // The archive may lack its last days. The forecast remembers them.
 const host=now-at>7*DAY?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast'
 const q=new URLSearchParams({latitude:tenth(lat),longitude:tenth(lon),start_date:dateOf(first),end_date:dateOf(last),
   hourly:Object.keys(asked).join(','),wind_speed_unit:'ms',timezone:'GMT'})
 return {url:host+'?'+q,from,hours,name,first}
}

// It is foreign data: every number is looked at, and one that cannot be spoils all.
export function readAnswer(data,{from,hours,name,first}){
 const h=data?.hourly,start=day(dateOf(first)),n=h?.time?.length
 if(!h||data.utc_offset_seconds!==0||!Number.isInteger(n)||n<hours||n>24*8)throw kind(unreachable)
 for(let i=0;i<n;i++)if(h.time[i]!==new Date(start+i*HOUR).toISOString().slice(0,16))throw kind(unreachable)
 for(const [key,[unit,min,max]] of Object.entries(asked)){
   const list=h[key]
   if(data.hourly_units?.[key]!==unit||!Array.isArray(list)||list.length!==n||
     !list.every(v=>typeof v==='number'&&v>=min&&v<=max))throw kind(unreachable)
 }
 if(!h.weather_code.every(c=>codes.has(c)))throw kind(unreachable)
 const record={from,real:true,temp:[],rain:[],snow:[],cloud:[],wind:[],gust:[],humid:[],code:[],lying:0}
 for(let i=0;i<hours;i++){
   const k=Math.round((instantOf(name,day(from)+i*HOUR)-start)/HOUR)
   if(!(k>=0&&k+1<n))throw kind(unreachable)
   // What fell is written down at the end of its hour, the air at the beginning.
   const water=h.precipitation[k+1],snow=Math.min(water,h.snowfall[k+1]*10/7),next=h.weather_code[k+1],here=h.weather_code[k]
   record.temp.push(h.temperature_2m[k]);record.humid.push(h.relative_humidity_2m[k]/100);record.cloud.push(h.cloud_cover[k]/100)
   record.wind.push(h.wind_speed_10m[k]);record.gust.push(Math.max(h.wind_gusts_10m[k],h.wind_speed_10m[k]))
   record.snow.push(snow);record.rain.push(water-snow)
   record.code.push(next>=51?next:here<51?here:next)
   if(!i)record.lying=h.snow_depth[k]
 }
 return record
}
// One answer for each address while the page is open. It is kept nowhere else.
const known=new Map()
export async function fetchWeather({lat,lon,date,today=nowAt(lat,lon).date,fetch:get=globalThis.fetch,signal}={}){
 const plan=addressOf({lat,lon,date,today}),id=plan.url+'|'+plan.name,had=known.get(id)
 if(had&&Date.now()-had.at<6e5)return unpackRecord(had.text)
 const limit=AbortSignal.timeout(20000)
 let data
 try{
   const answer=await get(plan.url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,limit]):limit})
   if(!answer.ok)throw Error('status '+answer.status)
   const text=await answer.text()
   if(text.length>2e5)throw Error('too long')
   data=JSON.parse(text)
 }catch(error){
   if(signal?.aborted)throw error
   throw Object.assign(kind(unreachable),{cause:error})
 }
 // The link that somebody shares and the picture here come from the same numbers.
 const text=packRecord(readAnswer(data,plan))
 if(known.size>20)known.clear()
 known.set(id,{at:Date.now(),text})
 return unpackRecord(text)
}

// A record as text for a link: a byte for a number, eight numbers for an hour.
const rate={to:v=>Math.sqrt(v/.0072),from:b=>b*b*.0072}
const columns=[
 ['temp',v=>(v+64)*2,b=>b/2-64],['rain',rate.to,rate.from],['snow',rate.to,rate.from],
 ['cloud',v=>v*100,b=>b/100],['wind',v=>v*2.2,b=>b/2.2],['gust',v=>v*1.7,b=>b/1.7],['humid',v=>v*100,b=>b/100],['code',v=>v,b=>b]
]
const EPOCH=Date.UTC(1940,0,1),HEAD=6
const checksum=bytes=>{let a=1,b=0;for(const v of bytes){a=(a+v)%251;b=(b+a)%251}return [a,b]}
export function packRecord(r){
 const n=r?.temp?.length,at=Math.round((day(r?.from)-EPOCH)/DAY)
 if(!Number.isInteger(n)||n<24||n>120||n%24||!(at>=0&&at<65536)||!columns.every(([key])=>r[key]?.length===n))return null
 const bytes=new Uint8Array(HEAD+n*columns.length),depth=Math.round(Math.min(r.lying||0,30)*1000)
 // The form of this text, the days in it, the first day and the snow that lay there in mm.
 bytes.set([1,n/24,at>>8,at&255,depth>>8,depth&255])
 for(const [c,[key,to]] of columns.entries())for(let i=0;i<n;i++){
   const b=Math.round(to(r[key][i]))
   if(!Number.isFinite(b))return null
   // Something that falls stays something, however little it is.
   bytes[HEAD+c*n+i]=Math.max((key==='rain'||key==='snow')&&r[key][i]>=.01?1:0,Math.min(255,Math.max(0,b)))
 }
 return btoa(String.fromCharCode(...bytes,...checksum(bytes))).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_')
}
export function unpackRecord(text){
 if(typeof text!=='string'||text.length>1400||!/^[\w-]+$/.test(text))return null
 let all
 try{all=Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))}catch{return null}
 const bytes=all.subarray(0,-2),n=bytes[1]*24
 if(bytes[0]!==1||!(n>=24&&n<=120)||bytes.length!==HEAD+n*columns.length)return null
 const [a,b]=checksum(bytes)
 if(all.at(-2)!==a||all.at(-1)!==b)return null
 const lying=(bytes[4]<<8|bytes[5])/1000
 if(lying>30)return null
 const r={from:dateOf(EPOCH+(bytes[2]<<8|bytes[3])*DAY),real:true}
 for(const [c,[key,,from]] of columns.entries()){
   const list=bytes.subarray(HEAD+c*n,HEAD+(c+1)*n)
   if((key==='cloud'||key==='humid')&&list.some(b=>b>100)||key==='code'&&list.some(b=>!codes.has(b)))return null
   r[key]=Array.from(list,from)
 }
 return Object.assign(r,{lying})
}

// A day in a sentence, for somebody whose day it was.
const months='January February March April May June July August September October November December'.split(' ')
export const dayName=date=>{const [y,m,d]=date.split('-');return `${+d} ${months[m-1]} ${+y}`}
const times=['in the night','in the morning','in the afternoon','in the evening']
export function dayOf(record,date){
 const at=Math.round((day(date)-day(record.from))/HOUR)
 if(!(at>=0&&at+24<=record.temp.length))return null
 return Object.fromEntries(columns.map(([key])=>[key,record[key].slice(at,at+24)]))
}
function when(list,least){
 if(list.filter(v=>v>=least).length>=18)return 'all day long'
 const parts=[0,1,2,3].filter(p=>list.slice(p*6,p*6+6).some(v=>v>=least))
 if(parts.length===4)return 'on and off all day'
 if(parts.length===3)return 'for most of the day'
 return parts.map(p=>times[p]).join(' and ').replace(/ and in the/,' and')
}
export function dayWords(record,date,place,{lying=0}={}){
 const d=dayOf(record,date)
 if(!d)return ''
 const sum=a=>a.reduce((x,y)=>x+y,0),rain=sum(d.rain),snow=sum(d.snow),has=(from,to)=>d.code.filter(c=>c>=from&&c<=to).length
 const light=sum(d.cloud.slice(7,19))/12,low=Math.round(Math.min(...d.temp)),high=Math.round(Math.max(...d.temp))
 const words=[]
 if(has(95,99))words.push('a thunderstorm')
 if(snow>=.5)words.push((snow>=10?'heavy snow ':has(85,86)>2?'snow showers ':'snow ')+when(d.snow,.1))
 // The drops at the edge of a day of snow are not what anybody remembers of it.
 if(rain>=.5&&rain>.15*snow)words.push((rain>=25?'heavy rain ':has(80,82)>2?'showers ':rain<2?'a little rain ':'rain ')+when(d.rain,.1))
 if(!words.length){
   if(has(45,48)>=3)words.push('fog')
   words.push(light<.2?'a clear sky':light<.55?'sun and some clouds':light<.85?'clouds and a little sun':'a grey sky')
 }
 if(Math.max(...d.wind)>=11)words.push('a strong wind')
 const cold=x=>String(x).replace('-','−')
 words.push(high-low<2?cold(high)+'°':cold(low)+' to '+cold(high)+'°')
 if(lying>=.01)words.push((lying>=.02?Math.round(lying*100)+' cm of ':'a little ')+'snow on the ground from the days before')
 return `${dayName(date)}${place?' in '+place:''}: ${words.join(', ')}.`
}
