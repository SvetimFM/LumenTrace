// How many are out at which hour. Counted, not guessed: means of every hour from
// midnight on, in hundredths of the busiest hour of a working day.
//   work, shops, evening   people on foot, on working days and then at weekends:
//     City of Melbourne, pedestrian counting system, February to November 2025.
//     work: a central station and streets of offices, shops: a pedestrian mall and
//     the streets beside it, evening: streets of restaurants, bars and cinemas
//   drive   vehicles in Manhattan on all days: New York City, Automated Traffic
//     Volume Counts, 343,555 quarters of an hour
// Which of them a place follows is what the map says of the doors around it.
import {filled} from './years.js?v=1f299a82ae99'
const {min,floor,hypot}=Math
const counts=Object.fromEntries(Object.entries({
 work:'4 2 1 2 2 5 15 40 95 69 53 55 86 82 61 64 81 100 59 36 27 24 20 13/17 13 10 10 4 4 6 11 18 28 39 45 45 43 44 47 48 46 45 36 27 23 26 21',
 shops:'3 2 1 1 1 1 5 12 30 35 44 61 95 100 82 78 78 86 63 44 34 25 16 9/11 7 5 4 2 2 2 4 10 25 47 71 85 96 102 100 91 73 57 45 33 25 19 13',
 evening:'12 8 5 4 3 2 4 9 20 24 34 51 89 89 72 69 70 89 100 98 88 76 54 34/58 37 23 17 10 6 5 6 11 22 39 63 90 105 105 102 101 109 122 127 118 103 82 59',
 drive:'49 35 27 23 26 39 64 84 89 87 85 86 88 90 95 100 100 100 99 94 86 79 74 64'
}).map(([k,v])=>[k,v.split('/').map(l=>l.split(' ').map(n=>n/100))]))
// What draws people out in the evening, and what on the way to work.
const late=/restaurant|bar$|^pub|night|karaoke|theatre|cinema|casino|gambling|arcade|bowling|music|events|food_court|ice_cream|hotel/,early=/^office|bank|school|clinic|doctors|dentist|police|post_office|townhall/
// The hour h lies between the middles of two counted ones.
export function pulse(name,{hour=12,date='2026-06-15'}){
 const [work,free=work]=counts[name],list=[0,6].includes(new Date(date+'T12:00Z').getUTCDay())?free:work
 const h=((hour-.5)%24+24)%24,i=floor(h),f=h-i
 return list[i]*(1-f)+list[(i+1)%24]*f
}
const mixes=new WeakMap()
function mixOf(map){
 let mix=mixes.get(map)
 if(!mix){
   const n={work:1,shops:1,evening:1}
   for(const [kind,x,z] of map?.shops??[])if(hypot(x,z)<260)n[late.test(kind)?'evening':early.test(kind)?'work':'shops']++
   n.work+=4*(map?.things?.subway?.filter(([x,z])=>hypot(x,z)<260).length??0)
   const all=n.work+n.shops+n.evening
   mix=Object.entries(n).map(([k,v])=>[k,v/all])
   if(map)mixes.set(map,mix)
 }
 return mix
}
// How busy the pavements of a place are, 1 on an ordinary afternoon. In another year as
// many less as there are fewer houses.
export const footfall=(s,map)=>filled(map)*mixOf(map).reduce((n,[k,v])=>n+v*pulse(k,s),0)/.7
// How many walk and how many drive, for the solver of the traffic. It starts from
// the beginning wherever that changes, so there are a few steps and no more.
const steps=[1,.7,.45,.25,.1,.04],step=x=>x<=0?0:near(x),near=x=>steps.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a)
export const bustle=(s,map)=>[step(min(1,footfall(s,map))),step(min(1,pulse('drive',s)*1.2*filled(map)))]
