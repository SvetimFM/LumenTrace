// When trees blossom, come into leaf, turn and drop their leaves. Spring adds up how warm the
// days since midwinter were, more the warmer they are (Arrhenius, the "days transformed to a
// standard temperature" that Japan forecasts its cherries with), and asks for more of it after
// a winter that hardly was one. Autumn adds up how much cooler than TURN the days are. The days
// are those of an ordinary year of the place: monthly normals of 1991 to 2020, plus how much
// warmer or colder the land was in the decade that is asked for. No single year is meant.
const {PI,abs,cos,exp,max,min}=Math

// Mean temperature of each month from January, °C, 1991 to 2020: JMA, NOAA, Météo-France, Met
// Office, DWD, MeteoSwiss, Aeronautica Militare. A place within 60 km of one has its air.
const normals=[
 ['tokyo',35.69,139.75,[5.4,6.1,9.4,14.3,18.8,21.9,25.7,26.9,23.3,18,12.5,7.7]],
 ['seattle',47.61,-122.33,[6,6.7,8.4,10.7,14.2,16.7,19.5,19.7,17,12.1,8.1,5.6]],
 ['nyc',40.78,-73.97,[.9,2.2,6.1,12.1,17.3,22.2,25.3,24.5,20.7,14.4,8.9,3.9]],
 ['paris',48.86,2.34,[5.4,6,9.2,12.2,15.6,18.8,20.9,20.8,17.2,13.2,8.7,5.9]],
 ['london',51.48,-.45,[5.6,5.8,7.9,10.5,13.7,16.8,19,18.7,15.9,12.3,8.4,5.9]],
 ['venice',45.5,12.33,[3.8,5,8.9,13,17.7,21.7,23.8,23.7,19.3,14.5,9.3,4.7]],
 ['kyoto',35.01,135.73,[4.8,5.4,8.8,14.4,19.5,23.3,27.3,28.5,24.4,18.4,12.5,7.2]],
 ['osaka',34.68,135.52,[6.2,6.6,9.9,15.2,20.1,23.6,27.7,29,25.2,19.5,13.8,8.7]],
 ['sapporo',43.06,141.33,[-3.2,-2.7,1.1,7.3,13,17,21.1,22.3,18.6,12.1,5.2,-.9]],
 ['sendai',38.26,140.9,[2,2.4,5.5,10.7,15.6,19.2,22.9,24.4,21.2,15.7,9.8,4.5]],
 ['fukuoka',33.58,130.38,[6.9,7.8,10.8,15.4,19.9,23.3,27.4,28.4,24.7,19.6,14.2,9.1]],
 ['kagoshima',31.55,130.55,[8.7,9.9,12.8,17.1,21,24,28.1,28.8,26.3,21.6,16.2,10.9]],
 ['niigata',37.89,139.02,[2.5,3.1,6.2,11.3,16.7,20.9,24.9,26.5,22.5,16.7,10.5,5.3]],
 ['nagoya',35.17,136.97,[4.8,5.5,9.2,14.6,19.4,23,26.9,28.2,24.5,18.6,12.6,7.2]],
 ['washington',38.85,-77.03,[3.1,4.4,8.7,14.6,19.6,24.6,27.2,26.3,22.4,16,9.9,5.4]],
 ['boston',42.36,-71.01,[-1.2,-.1,3.5,9.2,14.7,20,23.4,22.6,18.7,12.7,7.1,2.1]],
 ['berlin',52.47,13.4,[.7,1.6,4.6,9.7,14.2,17.6,19.6,19.2,14.7,9.6,4.9,1.8]],
 ['frankfurt',50.03,8.52,[2.7,3.5,7.2,11.5,15.5,18.9,20.8,20.5,15.7,10.8,6.5,3.4]],
 ['hamburg',53.63,9.99,[2.1,2.4,4.9,9.1,13,16,18.3,18,14.4,10,5.7,2.9]],
 ['geneva',46.25,6.13,[2.1,2.9,6.7,10.5,14.5,18.4,20.6,20,15.7,11.3,6,2.8]]
]
// Elsewhere the mean of the year follows the latitude, and how far summer and winter are apart
// the side of the continent: mild where the wind comes from the sea. [longitude, what the mean
// has more, half the way from January to July at 45 degrees], fitted to the towns above and to
// be no more than 3 degrees wrong there. Assumed for the rest of the world.
const sides=[[-180,-1,9],[-128,-1,6.6],[-120,-.5,7.5],[-105,-1.5,13],[-90,-3,15.5],[-70,-2.8,13.5],[-52,-3,9],[-25,1,5.5],[-5,1,6],[3,.7,7.9],[10,0,9.2],[14,0,10.1],[40,-1,14],[90,-4,20],[115,-4,17],[128,-2.6,13],[138,-2.4,13],[150,-4.5,13],[180,-1,9]]
export function airOf(lat=45,lon=-5){
 const far=abs(lat),south=lat<0;let i=0
 while(i<sides.length-2&&lon>sides[i+1][0])i++
 const [a,b]=[sides[i],sides[i+1]],t=(lon-a[0])/(b[0]-a[0])
 const more=south?0:a[1]+(b[1]-a[1])*t,half=(south?6:a[2]+(b[2]-a[2])*t)*min(1.3,far/45)
 const mean=27*cos(far*PI/180)**2+more*min(1,far/30)
 return Array.from({length:12},(_,m)=>mean-half*cos(2*PI*(m-(south?1:.7))/12))
}
export const townAt=(lat,lon)=>normals.find(q=>((q[1]-lat)*111)**2+((q[2]-lon)*111*cos(lat*PI/180))**2<3600)

// How much warmer land was than in 1991 to 2020: Berkeley Earth, means of the decades. What is
// to come: IPCC, Sixth Assessment Report, Working Group I, Summary for Policymakers, table
// SPM.1, for the three ways of dist/years-ahead.js. Land warms 1.4 times as much as the globe.
const past=[-1.43,-1.37,-1.24,-1.42,-1.33,-1.23,-1.22,-1.06,-.95,-.86,-.95,-.93,-.87,-.59,-.33,0,.25,.59]
const ahead={low:[[2030,.84],[2050,1.12],[2090,1.26]],middle:[[2030,.84],[2050,1.54],[2090,2.52]],high:[[2030,.98],[2050,2.1],[2090,4.9]]}
export function warmingOf(year,path='middle'){
 const rows=[...past.map((v,i)=>[1855+10*i,v]),...ahead[path]??ahead.middle];let i=0
 while(i<rows.length-2&&year>rows[i+1][0])i++
 const [[a,v],[b,w]]=[rows[i],rows[i+1]]
 return v+(w-v)*max(0,min(1,(year-a)/(b-a)))
}

// The air of every day of an ordinary year, from midwinter on where it is turned round.
const mid=[15.5,45,74.5,105,135.5,166,196.5,227.5,258,288.5,319,349.5]
export function daysOf(months,more=0){
 return Float64Array.from({length:366},(_,d)=>{
   let i=11;while(i>=0&&d<mid[i])i--
   const a=i<0?mid[11]-365:mid[i],b=i===11?mid[0]+365:mid[i+1],t=(d-a)/(b-a)
   return months[(i+12)%12]*(1-t)+months[(i+1)%12]*t+more
 })
}
// The rules that all trees share. Spring is fitted to the cherries of five towns of Japan, Seattle and Washington, to
// Kyoto's own blossom around 1895 and 2005, and to the week that Christidis, Aono and Stott
// (2022) expect it to gain by 2100; autumn to ginkgos and maples of seven towns and the beeches
// of two in Germany. Winters much warmer than any of today are the least certain of it all.
export const rule={start:16,warmth:75e3,cold:10,part:2,rest:90,late:1,from:258,turn:28,power:2,dark:.1}
// How warm it was up to each day, in days of 15 degrees. A winter without cold makes trees late.
export function springOf(days,q=rule){
 let cold=0,sum=0
 for(let i=0;i<120;i++)cold+=max(0,min(1,(q.cold-days[(305+i)%365])/q.part))
 const slow=1+q.late*max(0,1-cold/q.rest)
 return days.map((t,d)=>sum+=d<q.start?0:exp(q.warmth/8.314*(1/288.15-1/(t+273.15)))/slow)
}
// How cool it was since late summer, more as the days get short.
export function autumnOf(days,q=rule){
 let sum=0
 return Float64Array.from({length:420},(_,d)=>sum+=d<q.from?0:max(0,q.turn-days[d%365])**q.power*(1+q.dark*(d-q.from)))
}
// The day on which so much has come together, and how much it was by a day.
export const dayOf=(sum,need)=>{const d=sum.findIndex(v=>v>=need);return d<1?d<0?Infinity:0:d-1+(need-sum[d-1])/(sum[d]-sum[d-1])}
export const byDay=(sum,day)=>{const d=Math.floor(day);return sum[d]+(sum[d+1]-sum[d])*(day-d)}

// Days of the year that were observed, and where: first leaves, full blossom, half the leaves
// turned. From that town every kind takes how much warmth or cold it asks for, wherever it stands.
//   JMA, normals 1991 to 2020 · DWD, phenological yearbook, means · MeteoSwiss, Versoix by Geneva
// `~` before a day: no mean found, assumed from the others.
// The cherries of Osaka blossom on day 94; 91 is what fits the seven towns of the rule together.
const seen=`
betula      frankfurt leaf 94.7 bloom ~98 turn ~282
fagus       frankfurt leaf 107.7 turn 289.4
aesculus    geneva    leaf 96 bloom 121 turn 278
tilia       frankfurt leaf ~103 bloom 163.1 turn ~287
quercus     frankfurt leaf ~114 turn 296.1
robinia     frankfurt leaf ~118 bloom 139.1 turn ~292
platanus    frankfurt leaf ~112 turn ~300
acer        frankfurt leaf ~103 bloom ~101 turn ~288
prunus      osaka     bloom 91 leaf ~98 turn ~318
ginkgo      osaka     leaf ~100 turn 326
momiji      osaka     leaf ~95 turn 335
zelkova     osaka     leaf ~97 turn ~325`
export const kinds=new Map(seen.trim().split('\n').map(line=>{
 const [name,town,...rest]=line.trim().split(/\s+/),row={name,town,assumed:[]}
 for(let i=0;i<rest.length;i+=2){if(rest[i+1][0]==='~')row.assumed.push(rest[i]);row[rest[i]]=+rest[i+1].replace('~','')}
 return [name,row]
}))
// The habits of dist/canopy.js, for a tree of which nobody knows the genus.
const habits=['acer','betula',null,'prunus',null]
const sums=new Map()
function sumsAt(lat,lon,year,path){
 const key=[lat,lon,year,path].join(),known=sums.get(key)
 if(known)return known
 const town=townAt(lat,lon),months=town?.[3]??airOf(lat,lon)
 // South of the equator January is in summer. All here counts from midwinter.
 const north=lat<0?months.map((_,i)=>months[(i+6)%12]):months,days=daysOf(north,warmingOf(year,path)),out={spring:springOf(days),autumn:autumnOf(days),days}
 if(sums.size>40)sums.clear()
 sums.set(key,out)
 return out
}
const needs=new Map()
function needOf(row){
 if(!needs.has(row.name)){
   const {spring,autumn}=(([,,,m])=>{const days=daysOf(m);return {spring:springOf(days),autumn:autumnOf(days)}})(normals.find(q=>q[0]===row.town))
   needs.set(row.name,{leaf:byDay(spring,row.leaf),bloom:row.bloom&&byDay(spring,row.bloom),turn:byDay(autumn,row.turn)})
 }
 return needs.get(row.name)
}
// {leaf,bloom,turn} as days since midwinter's New Year (January 1st in the north, July 1st in
// the south), or null for what is green all year. Where no winter is cold nothing has a date.
export function datesOf(kind,lat=45,lon=-5,year=2010,path='middle'){
 const row=kinds.get(typeof kind==='number'?habits[kind]:kind)
 if(!row)return null
 const {spring,autumn}=sumsAt(lat,lon,year,path),need=needOf(row),bloom=need.bloom?dayOf(spring,need.bloom):null
 return {leaf:dayOf(spring,need.leaf),bloom,turn:dayOf(autumn,need.turn)}
}
