// The weather by a sentence: what the panel can do, for whoever says it (docs/ask.md).
// The service is asked only when the sentence itself asks for the weather outside or of a day.
import {skies,airOf,turned,said,hasWeather,afterRain} from './weather.js?v=1f299a82ae99'
import {fetchWeather,nowAt,dayOf,dayName,firstDay,unreachable} from './weather-now.js?v=1f299a82ae99'
import {tellingHour} from './weather-panel.js?v=1f299a82ae99'
import {sunAt} from './stage.js?v=1f299a82ae99'

const months=['january','february','march','april','may','june','july','august','september','october','november','december']
const two=n=>String(n).padStart(2,'0')
// "8 February 2014", "Feb 8th, 2014", "2014-02-08". Bare numbers like 8/2/2014 mean two days and are left alone.
export function dayIn(text){
 const name='('+months.map(m=>m.slice(0,3)+'(?:'+m.slice(3)+')?').join('|')+')[.]?',nth='(\\d{1,2})(?:st|nd|rd|th)?'
 let m=text.match(/\b(\d{4})-(\d\d)-(\d\d)\b/),year,month,day
 if(m)[year,month,day]=m.slice(1).map(Number)
 else if(m=text.match(new RegExp('\\b'+nth+'\\s+(?:of\\s+)?'+name+',?\\s+(\\d{4})\\b','i')))[day,month,year]=[+m[1],m[2],+m[3]]
 else if(m=text.match(new RegExp('\\b'+name+'\\s+'+nth+',?\\s+(\\d{4})\\b','i')))[month,day,year]=[m[1],+m[2],+m[3]]
 else return
 if(typeof month==='string')month=months.findIndex(n=>n.startsWith(month.slice(0,3).toLowerCase()))+1
 const date=`${year}-${two(month)}-${two(day)}`,t=Date.parse(date)
 return Number.isFinite(t)&&new Date(t).toISOString().startsWith(date)?date:undefined
}
// What a sentence wants of the weather, or nothing.
export function wishOf(sentence){
 const text=' '+String(sentence).toLowerCase().replace(/[!?]/g,' ')+' ',is=r=>r.test(text),day=dayIn(text)
 if(day)return {day}
 if(is(/\bborn\b|\bbirthday\b/))return {ask:'Which day was it? Say it with the year, like: the weather on 8 February 2014.'}
 if(is(/\b(right now|weather now|real weather|weather outside|live weather)\b/))return {now:true}
 const much=is(/\b(light|little|slight|gentle|some)\b/)?.3:is(/\b(heavy|thick|dense|strong|big|violent|wild)\b/)?1:undefined
 const deep=text.match(/(\d+(?:[.]\d+)?)\s*(cm|centimet(?:re|er)s?|inch(?:es)?|in|m|met(?:re|er)s?)\s+(?:of\s+)?(?:fresh\s+|deep\s+)?snow\b/)
 if(deep)return {snow:Math.min(1,+deep[1]*(/^c/.test(deep[2])?.01:/^i/.test(deep[2])?.0254:1))}
 if(is(/\b(after the rain|after a shower|after rain|puddles)\b/))return {after:true}
 if(is(/\b(storm|stormy|thunder|thunderstorm|lightning)\b/))return {sky:'Storm',much}
 if(is(/\bfog(gy)?\b/))return {sky:'Fog',much}
}
export async function say(world,wish,get){
 const want=wishOf(wish?.text??'')
 if(!want)return
 const s=world.scene()
 if(!hasWeather(s))return 'There is no weather here. Open a street first.'
 if(want.ask)return want.ask
 const answer=()=>said(world.scene())
 if(want.sky){world.change(s=>Object.assign(s,turned(s,{forecast:skies.indexOf(want.sky),weatherStrength:want.much??.6}),{record:undefined,warmer:undefined}));return answer()}
 if(want.after){world.change(s=>Object.assign(s,afterRain(s,.1),{record:undefined,warmer:undefined}));return answer()}
 // Snow on the ground is asked for in summer too: then it is cold, and nothing falls.
 if(want.snow!==undefined){world.change(s=>Object.assign(s,turned(s,{snow:want.snow}),{forecast:0,record:undefined,...airOf(s)+(s.warmer??0)>-2&&{warmer:Math.max(-30,Math.round(-2-airOf(s)))}}));return answer()}
 const {lat,lon,key}=s,now=nowAt(lat,lon),date=want.day??now.date
 if(date<firstDay||date>now.date)return 'I know the days from '+dayName(firstDay)+' until today.'
 try{
   const record=await fetchWeather({lat,lon,date,today:now.date,...get&&{fetch:get}})
   const at=world.scene()
   if(at.key!==key||at.lat!==lat||at.lon!==lon)return 'We have moved on since. Say it again here.'
   const hour=want.day?tellingHour(dayOf(record,date),at.hour):now.hour
   world.change(s=>{
     Object.assign(s,turned(s,{forecast:skies.indexOf('Record'),record}),{date,hour,warmer:undefined})
     sunAt(s,0)
   })
   return (want.day?dayName(date):'Right now')+': '+answer()
 }catch(error){
   if(!error.kind)console.warn('Weather',error)
   return error.kind?error.message:unreachable
 }
}
