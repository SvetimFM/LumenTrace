// The weather of a day is asked for politely, read with suspicion and carried by a link.
// The answers below are real ones of Open-Meteo (CC BY 4.0) for the grid point of Tokyo.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {street,attach} from '../dist/streets.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {turned,conditions,hasWeather,said} from '../dist/weather.js'
import {shelf} from '../dist/features.js'
import {ribbon,tellingHour,skyColour} from '../dist/weather-panel.js'
import {fetchWeather,readAnswer,addressOf,packRecord,unpackRecord,dayWords,dayOf,nowAt,unreachable,firstDay} from '../dist/weather-now.js'
const snowDay={start:'2014-02-05',
 temperature_2m:'-0.7 0.7 1.6 2.5 3 3.3 3.4 3.3 1.9 0.1 -1.1 -2 -2.4 -2.7 -2.8 -2.8 -3 -2.9 -2.9 -2.7 -2.8 -3 -2.9 -1.6 0.1 1.3 2.2 3 3.5 3.9 4.1 4.4 3.8 2.8 2 1.3 0.7 -0.1 -0.6 -0.9 -1.1 -1.3 -1.7 -1.9 -2.4 -2.6 -2.8 -1.1 0.9 2.1 3 3.8 4.3 4.8 5 5.7 5.1 3.7 2.3 1.5 1.2 1.4 0.7 0.1 -0.1 -0.2 -0.4 -0.1 -0.5 -0.8 -1.2 -1.2 -0.9 -0.6 -0.3 -0.2 -0 -0.1 -0.2 -1.2 -1.3 -1.1 -0.8 -0.5 0.1 0.5 0.7 1 1.6 1.8 1.9 1.4 1.2 0.4 0 -0.1',
 relative_humidity_2m:'47 43 40 38 36 35 35 33 42 48 51 52 54 55 56 57 58 58 59 60 60 61 61 56 48 45 44 42 41 40 39 39 48 54 56 58 61 65 67 68 69 69 70 69 70 71 71 64 49 46 45 44 43 42 41 37 43 60 68 71 71 68 69 67 66 66 67 67 71 76 81 82 84 85 86 87 89 90 91 90 90 91 92 91 89 88 88 86 82 81 81 80 79 81 83 84',
 precipitation:'0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.2 0.3 0.6 0.7 0.7 0.8 0.8 1.9 1.5 1.7 2.1 2.4 2.8 3.6 4.7 5.4 4.9 4.1 3.8 3.4 2.9 2 1.1 0.7 0.1 0 0 0 0',
 snowfall:'0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.07 0.14 0.21 0.42 0.42 0.49 0.49 0.49 1.26 0.84 0.98 1.26 1.4 1.82 2.45 3.22 3.64 3.29 2.73 2.52 2.17 1.75 1.19 0.63 0.28 0.07 0 0 0 0',
 snow_depth:'0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.02 0.02 0.02 0.03 0.03 0.04 0.04 0.05 0.06 0.07 0.08 0.1 0.12 0.14 0.16 0.19 0.21 0.22 0.24 0.25 0.26 0.26 0.26 0.26 0.26 0.26 0.26 0.26',
 weather_code:'0 0 0 0 2 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1 3 3 3 3 3 3 3 3 3 3 3 3 3 3 0 1 3 2 1 0 0 0 0 0 0 1 1 0 0 0 1 1 2 3 3 3 3 3 3 3 3 3 3 71 71 73 73 73 73 73 73 75 75 75 75 75 75 75 75 75 75 75 75 75 75 75 73 73 71 3 3 1 0',
 cloud_cover:'0 0 0 15 56 16 6 4 3 1 2 1 3 5 19 12 13 6 8 11 18 21 46 90 98 99 98 95 100 100 100 100 100 100 100 97 85 19 46 89 74 32 4 6 7 9 9 11 42 34 2 4 3 33 33 66 89 99 100 100 100 100 100 97 98 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 98 97 99 100 96 98 82 91 48 15',
 wind_speed_10m:'7.83 7.07 6.64 6.22 6.86 5.84 5 5.02 5.12 5.31 4.28 4.85 5.26 5.79 5.22 4.95 4.63 4.32 4.18 3.88 3.37 2.84 2.4 1.57 2.53 3.57 3.61 3.31 2.9 2.5 2.1 1.92 2.04 2.83 4.61 4.7 4.88 4.62 4.3 3.4 3.14 2.67 2.57 2.55 2.42 2.4 2.33 2.31 4.3 4.84 4.51 3.75 3.2 2.91 2.66 2.34 2.06 2 2.5 3.09 3.26 3.86 4.5 4.67 4.22 3.76 3.23 3.54 4 4.3 5.51 6.54 6.86 7.34 7.65 8.01 8.1 8.52 8.91 10.26 11.1 11.96 12.6 12.34 12.81 12.94 12.96 13.15 12.29 10.94 10.12 8.95 7.83 6.1 5.41 3.83',
 wind_gusts_10m:'10.7 11.5 11.5 11.2 10.4 9.4 8.7 9 9.1 8.2 8.1 8 8.1 8.5 8.6 8.2 7.6 7 6.2 6.3 6.1 5.8 5.2 4.8 6.2 7.4 7.5 7.5 7 6.2 5.7 4 3.8 4.9 6 6.1 5.9 5.5 4.8 4.5 3.8 3.6 3.6 3.9 3.7 3.6 3.5 3.9 5 6.2 6.5 6.6 6.5 6.3 5.8 5.1 4.2 2.9 2.8 2.9 2.9 5.2 7 7 6.2 5.9 6.2 5.9 6.8 7.3 7.8 8.7 9.7 10.6 12.3 14.7 14.5 15.1 14.7 18.4 18.9 20.2 20.6 19.5 19.8 22.3 21 22.9 20.5 19.9 18.8 14.2 12.9 10.8 8.3 7.2',
}
const rainDay={start:'1985-03-11',
 temperature_2m:'2.1 2.2 2 2 1.9 1.6 1.6 2 1.8 1.5 1.5 1.6 1.9 2 2.1 2.4 2.5 2.8 2.8 1.8 1.8 1.8 2.2 3 3.9 5.2 6.2 6.9 7.4 7.7 8 7.5 6.9 6.2 5.8 5.5 5.2 5.1 5.2 5 4.9 4.8 4.5 4.1 3.8 3.6 3.4 4.2 4.9 5.5 6.2 6.7 7.2 7.7 7.9 8.6 8.4 7.9 7.2 6.7 6.4 5.8 5.8 5.6 5.4 5.2 5.2 4.9 5 5 5.2 5.3 5.4 5.5 5.2 4.8 4 3.3 2.7 2.2 2.3 2.4 2.7 2.8 2.8 2.6 2.5 2.5 2.5 2.5 2.5 2.6 2.4 2.1 2.2 2.9',
 relative_humidity_2m:'89 91 93 94 94 96 95 93 94 96 96 95 94 94 93 92 92 90 91 88 88 88 85 82 80 77 73 67 62 59 57 59 65 70 74 78 82 84 85 87 88 89 90 89 89 89 88 84 80 77 74 72 71 71 72 69 73 77 86 88 87 89 89 89 89 89 88 85 85 85 85 86 88 89 90 90 92 94 96 96 94 93 91 89 87 86 86 87 86 86 86 85 84 84 81 71',
 precipitation:'0.6 0.8 1.1 1.6 2 2.2 2 0.9 1.5 2.4 2.4 2.1 2.2 2.2 1.9 0.9 0.1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0 0 0.2 0.3 0.2 0.3 0.5 0.2 0.6 1 1.3 1.8 2.4 2.8 2.7 2.4 2 1.9 2.2 1 0.7 0.3 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
 snowfall:'0.21 0.21 0.28 0.56 0.84 0.91 0.84 0 0 0.21 0.14 0.07 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
 snow_depth:'0 0.01 0.01 0.01 0.02 0.03 0.03 0.04 0.03 0.03 0.04 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.03 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.02 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0.01 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
 weather_code:'73 73 73 73 75 75 75 53 61 73 71 71 61 61 61 53 51 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 2 2 2 2 2 3 3 51 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 51 3 3 51 51 51 51 53 51 53 55 61 61 61 63 63 61 61 61 61 55 53 51 3 3 2 3 3 3 3 3 3 3 2 2 1 1',
 cloud_cover:'100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 99 100 100 99 93 96 98 96 89 100 100 99 100 100 100 100 99 95 97 73 66 67 74 73 92 94 93 99 100 98 100 100 100 95 93 91 90 92 97 100 100 100 100 100 100 98 83 97 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 100 98 88 71 99 99 100 91 98 96 95 60 57 44 48',
 wind_speed_10m:'4.81 5 5.82 5.7 5.31 4.64 4.61 5.11 6.1 7.16 7.08 7.25 5.76 5.35 5.35 3.7 2.77 2.46 1.7 1.46 1.33 1.08 1.44 1.55 1.5 1.43 1.34 1.13 1.03 1.55 2.45 2.8 2.3 2.1 1.36 1.75 2.26 2.44 2.28 2.12 2.04 2.14 2.25 2.8 2.9 3.22 3.81 3.59 3.24 2.93 2.5 1.97 1.58 1.6 2.24 2.67 2.14 1.51 1.65 1.94 1.9 2 2.52 2.89 3.13 3.16 2.89 2.53 2.67 2.91 4.37 3.85 3.92 4 5.3 5.98 6.14 6.12 5.95 6.23 6.21 5.91 5.3 4.54 4.02 3.72 3.04 2.82 2.14 2.12 2.27 2.91 3.26 3.64 3.64 5.23',
 wind_gusts_10m:'7.6 8.4 9.9 10.4 10.5 9.9 8.8 7.8 9.3 10.7 11.3 11.4 11.3 10.3 9.3 8.6 6.6 4.6 2.9 2.5 2.1 1.9 1.7 2.2 2.5 2.4 2.4 1.8 1.5 3.1 3.4 5.1 5.3 4.1 3.7 4.1 4.3 4.1 3.9 3.6 3.2 3.8 4.9 4.2 4.5 5 5.3 5.6 5.6 5.3 5.1 4.7 4.2 3.9 4.1 4.9 5 3.4 2.1 1.6 2.4 3.4 3.9 5.5 5.8 5.9 5.7 4.6 4.2 4.6 5.7 6.5 6.9 7.9 8.3 9.3 10.5 10.9 11.2 9.7 9.8 9.8 9.3 7.9 6.9 6.5 5.8 5.3 5.1 3.6 3.2 3.8 4.4 4.8 5.5 7.4',
}
const units={temperature_2m:'°C',relative_humidity_2m:'%',precipitation:'mm',snowfall:'cm',snow_depth:'m',weather_code:'wmo code',cloud_cover:'%',wind_speed_10m:'m/s',wind_gusts_10m:'m/s'}
function answer({start,...lists}){
 const hourly=Object.fromEntries(Object.entries(lists).map(([k,v])=>[k,v.split(' ').map(Number)]))
 hourly.time=hourly.weather_code.map((_,i)=>new Date(Date.parse(start+'T00:00Z')+i*36e5).toISOString().slice(0,16))
 return {latitude:35.7,longitude:139.7,utc_offset_seconds:0,timezone:'GMT',hourly_units:{time:'iso8601',...units},hourly}
}
const tokyo={lat:35.6595,lon:139.7005},today='2026-12-24',sum=a=>a.reduce((x,y)=>x+y,0),near=(a,b,by,what)=>assert(Math.abs(a-b)<=by,`${what}: ${a}, not ${b}`)
let asked=[]
const serve=data=>async(url,options)=>{asked.push({url,options});return {ok:true,status:200,text:async()=>JSON.stringify(data)}}

// 1. What goes out: a day and a rounded place. No key, no cookie, no address of this page, no zone.
globalThis.fetch=()=>{throw Error('asked the network by itself')}
const snowy=await fetchWeather({...tokyo,date:'2014-02-08',today,fetch:serve(answer(snowDay))})
assert.equal(asked.length,1)
const url=new URL(asked[0].url),q=Object.fromEntries(url.searchParams)
assert.equal(url.origin+url.pathname,'https://archive-api.open-meteo.com/v1/archive')
assert.deepEqual(q,{latitude:'35.7',longitude:'139.7',start_date:'2014-02-05',end_date:'2014-02-08',hourly:Object.keys(units).join(','),wind_speed_unit:'ms',timezone:'GMT'})
const {signal,...how}=asked[0].options
assert.deepEqual(how,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'});assert(signal)
assert(!asked[0].url.includes('35.6')&&!asked[0].url.includes('139.70'))
// Asked again, it is still there.
await fetchWeather({...tokyo,date:'2014-02-08',today,fetch:serve({})});assert.equal(asked.length,1)
// Near today the forecast answers, for today with what comes. The other side of the date line too.
const plan=(date,more)=>addressOf({...tokyo,date,today,...more})
assert.match(plan('2026-12-20').url,/api\.open-meteo\.com\/v1\/forecast/);assert.match(plan('2026-12-10').url,/archive-api/)
assert.equal(plan(today).hours,120);assert.equal(plan('2026-12-20').hours,72)
assert.match(plan('2020-01-10',{lat:-17.7,lon:178.1}).url,/latitude=-17\.7&longitude=178\.1&start_date=2020-01-07/)
assert.throws(()=>plan('1939-12-31'),/begin in January 1940/);plan(firstDay)
assert.throws(()=>plan('2027-03-01'),/Nobody knows/);assert.throws(()=>plan('2026-02-30'),/need a day/)

// 2. The clock on the wall, also in a summer of long ago: Paris was two hours ahead in July 1985.
assert.equal(new Date(plan('1985-07-14',{lat:48.86,lon:2.35}).first).toISOString(),'1985-07-11T22:00:00.000Z')
assert.equal(new Date(plan('1985-01-14',{lat:48.86,lon:2.35}).first).toISOString(),'1985-01-11T23:00:00.000Z')
assert.deepEqual(nowAt(35.7,139.7,Date.UTC(2026,11,24,16,30)),{date:'2026-12-25',hour:1.5})

// 3. True: the weather station of Tokyo (Japan Meteorological Agency, daily tables of station 47662).
// 8 February 2014: 27 cm of snow, between −0.9 and 4.0°. 14 March 1985: 21.5 mm of rain, 2.0 to 8.0°.
assert.equal(snowy.from,'2014-02-06');assert.equal(snowy.temp.length,72);assert(snowy.real)
const feb=dayOf(snowy,'2014-02-08')
near(sum(feb.snow)*.7,27,10,'centimetres of new snow at 7 mm of water for 10 cm')
near(Math.min(...feb.temp),-.9,1.5,'the coldest hour')
const wet=await fetchWeather({...tokyo,date:'1985-03-14',today,fetch:serve(answer(rainDay))}),mar=dayOf(wet,'1985-03-14')
near(sum(mar.rain),21.5,8,'mm of rain');assert.equal(sum(mar.snow),0)
near(Math.max(...mar.temp),8,3,'the warmest hour')
// What the service wrote down as fallen is in the record, water for water, at the hour in which it fell.
const raw=answer(snowDay),plain=readAnswer(raw,plan('2014-02-08')),k=15
near(sum(plain.rain)+sum(plain.snow),sum(raw.hourly.precipitation.slice(k+1,k+73)),1e-9,'water of three days')
assert(plain.rain.every((v,i)=>Math.abs(v+plain.snow[i]-raw.hourly.precipitation[k+i+1])<1e-9))
assert(plain.temp.every((v,i)=>v===raw.hourly.temperature_2m[k+i]))

// 4. Foreign data: whatever is not a number that can be true spoils the answer, kindly.
const spoil={
 'a hole':d=>{d.hourly.temperature_2m[20]=null},'text':d=>{d.hourly.cloud_cover[3]='<b>'},'too warm':d=>{d.hourly.temperature_2m[4]=80},
 'too short':d=>{d.hourly.precipitation.pop()},'other hours':d=>{d.hourly.time[5]='2014-02-05T06:00'},'other units':d=>{d.hourly_units.wind_speed_10m='km/h'},
 'an unknown code':d=>{d.hourly.weather_code[40]=42},'nothing':d=>{delete d.hourly},'a local clock':d=>{d.utc_offset_seconds=3600}
}
for(const [what,change] of Object.entries(spoil)){
 const d=answer(snowDay);change(d)
 assert.throws(()=>readAnswer(d,plan('2014-02-08')),e=>e.kind&&e.message===unreachable,what)
}
const away={'offline':async()=>{throw TypeError('Failed to fetch')},'busy':async()=>({ok:false,status:429}),'odd':async()=>({ok:true,text:async()=>'<html>'}),
 'endless':async()=>({ok:true,text:async()=>'['+'1,'.repeat(2e5)+'1]'}),'broken':serve({error:true,reason:'x'})}
for(const [what,fetch] of Object.entries(away))await assert.rejects(fetchWeather({...tokyo,date:'2001-05-05',today,fetch}),e=>e.kind&&e.message===unreachable,what)
// Whoever has gone elsewhere hears nothing of it.
const gone=new AbortController;gone.abort()
await assert.rejects(fetchWeather({...tokyo,date:'2001-05-05',today,signal:gone.signal,fetch:async(u,o)=>o.signal.throwIfAborted()}),e=>!e.kind)

// 5. A link carries it: short, the same numbers, and null for anything that was damaged.
const text=packRecord(snowy)
assert(text.length<900,`${text.length} characters`);assert.match(text,/^[\w-]+$/)
assert.deepEqual(unpackRecord(text),snowy);assert.equal(packRecord(unpackRecord(text)),text)
const back=unpackRecord(packRecord(plain))
for(const [key,by] of Object.entries({temp:.26,cloud:.006,humid:.006,wind:.24,gust:.31,code:0}))plain[key].forEach((v,i)=>near(back[key][i],v,by,key))
for(const key of ['rain','snow'])plain[key].forEach((v,i)=>{near(back[key][i],v,.02+.05*v+.1*Math.sqrt(v),key);assert.equal(back[key][i]>0,v>=.01)})
near(sum(back.snow),sum(plain.snow),.03*sum(plain.snow),'snow of the three days in a link')
for(let i=0;i<text.length;i+=7)assert.equal(unpackRecord(text.slice(0,i)+(text[i]==='A'?'B':'A')+text.slice(i+1)),null,'damaged at '+i)
for(const bad of [null,'',text.slice(4),text+'AAAA','%%%%','A'.repeat(3000),42])assert.equal(unpackRecord(bad),null)
for(const bad of [null,{},{...snowy,temp:[1]},{...snowy,from:'soon'},{...snowy,rain:snowy.rain.map(()=>NaN)}])assert.equal(packRecord(bad),null)

// 6. In words.
assert.match(dayWords(snowy,'2014-02-08','Tokyo',{lying:0}),/^8 February 2014 in Tokyo: heavy snow all day long, a strong wind, −1 to 1°\.$/)
assert.match(dayWords(wet,'1985-03-14','Tokyo'),/^14 March 1985 in Tokyo: .*rain .*, 2 to 6°\.$/)
assert.match(dayWords(wet,'1985-03-14','',{lying:.12}),/^14 March 1985: .*12 cm of snow on the ground from the days before\.$/)
assert.equal(dayWords(wet,'1985-03-20','Tokyo'),'')

// 7. In a scene: the link gives the same air, water and snow without asking anybody.
attach('tokyo',JSON.parse(readFileSync(new URL('../dist/locations/tokyo.json',import.meta.url),'utf8')))
const bare=street('tokyo','Shibuya','2014-02-08',14.5),there={...bare,...turned(bare,{forecast:7,record:snowy})}
const link=new URL(linkTo(there,'https://example.org/')),got=restoreLink(street('tokyo','Shibuya','2014-02-08',14.5),link.hash)
assert.deepEqual(got.record,snowy);assert.equal(got.forecast,7)
assert.deepEqual(conditions(got),conditions(there))
assert(link.href.length<3500,`a link of ${link.href.length} characters`)
assert.equal(restoreLink(bare,new URL(linkTo(bare,'https://example.org/')).hash).record,undefined)
// The station had 27 cm from 29.5 mm of water that night. The service has more water for that
// day (a cell of a model, not a gauge), so the street is held to the snow that one mm makes.
near(100*conditions({...there,hour:23.9}).lying/(sum(feb.rain)+sum(feb.snow)),27/29.5,.2,'centimetres of snow on the street for a mm of water')
assert(conditions({...there,hour:14.5}).snowing>1);assert.match(said({...there,hour:14.5}),/snow · /i)

// 8. The strip: the hour that tells the day, a day as a picture, and a place on the shelf only under a sky.
assert.equal(tellingHour(mar,22),8+mar.rain.slice(8,17).indexOf(Math.max(...mar.rain.slice(8,17)))+.5)
assert.equal(tellingHour({rain:Array(24).fill(0),snow:Array(24).fill(0)},19.25),19.25)
const r=ribbon(feb,{lat:35.7,lon:139.7,date:'2014-02-08'})
assert(!/NaN|undefined|Infinity/.test(r.svg));assert.equal(r.svg.match(/<stop /g).length,25);assert.equal(r.low.text,'−1°')
assert.equal(skyColour(-60),'rgb(15,19,38)');assert.equal(skyColour(89.9).startsWith('rgb(92,142'),true)
const entry=shelf.find(f=>f.id==='weather')
for(const s of [bare,{type:6,field:'quay'},{type:6,field:'orbit'},{type:6,overlook:'fuji'},{type:7}])assert.equal(entry.offered({scene:()=>s}),hasWeather(s),JSON.stringify(s.field))
console.log(`weather-now: ${text.length} characters for 72 hours. ${dayWords(snowy,'2014-02-08','Tokyo')} ${dayWords(wet,'1985-03-14','Tokyo')}`)
