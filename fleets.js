// What drives in a city. A row says how often each kind of vehicle is met, in
// which colours, and what the ones have on that are nobody's own. Every share
// of a kind is an assumption from general knowledge of the place. The colours
// of private cars are counted ones, `from` says by whom. A new place is a new
// row, the first one that fits the culture (cultures.js) wins.
//
// kinds: 'kind share [colours]'. A kind without colours is painted like the
// private cars of the country. `+` before a colour: of the second paint.
// kerb: how much of the room along the kerbs is taken by parked ones, bays: how
// much of that by motorcycles side by side. Assumed as well.
//
// Lorries, tippers and mixers take their share from the box trucks before them, and open
// and fast cars from the coupes, so that every other driver stays who they were.
import {vehicles,vehicleId,paintTone} from './vehicles.js?v=1f299a82ae99'
import {asToday,fleetIn} from './bygone-fleets.js?v=1f299a82ae99'

// Shares of the colours of cars. The hues stand for a whole family each.
const colours={
 // iSeeCars, cars on the road in 2023: white 26.2, black 21.8, grey 19.2,
 // silver 11.7, blue 9.7, red 8.2.
 us:{from:'iSeeCars, cars on the road in 2023',list:'f1f1ee 26.2, 101113 21.8, 5c6064 19.2, b9bdc0 11.7, 24406e 9.7, 9b1b20 8.2, 2f4a3a 1.4, 8a6f52 1, c8612a .8'},
 // SMMT, new cars of 2024: grey 27.8, black 21.7, blue 14.9, white 14.9, red 7.
 uk:{from:'SMMT, new cars of 2024',list:'5b5f63 27.8, 101113 21.7, 27457a 14.9, f1f1ee 14.9, 9d1c22 7, b9bdc0 6, 2f4a3a 3.4, c26a2b 1.6, 8a6f52 1.3, d8b53a 1.4'},
 // L'argus, new cars of 2023: dark grey 26, black 23, white 21, blue 12, light
 // grey 9, red 4, brown 2, green 2, yellow 1.
 eu:{from:"L'argus, new cars of 2023",list:'55595d 26, 101113 23, f1f1ee 21, 27457a 12, b4b8bb 9, 9d1c22 4, 7c6450 2, 3b5445 2, d8b53a 1'},
 // Axalta, 2022: white 38 with the pearl ones, black 18, silver 10, blue 9, grey
 // 7, red 5, brown 4, green 4, yellow 2.
 jp:{from:'Axalta, 2022',list:'f3f2ec 38, 101113 18, b9bdc0 10, 2a4a80 9, 5c6064 7, 9d1c22 5, 8a7058 4, 4c6350 4, d9b63c 2, 7a5a86 1'},
}
// The turn of the century, before grey was everywhere. Assumed.
const shades={list:'b9bdc0 22, f1f1ee 15, 101113 14, 27457a 13, 9d1c22 11, 2f4a3a 10, 5c6064 7, 8a7a5c 5, 6b1522 3'}
// Coats of cars, vans and lorries that are not private.
const works='f4f4f1 f4f4f1 f4f4f1 dfe3e6 27508c b3261e 2f6f4a e0a72c'
const fleets=[
 {name:'Tokyo',at:/Tokyo|Japan/,paint:'jp',kerb:.12,bays:.15,bus:'city-bus f2efe4 2f7a4f dfe9ef',tram:'streetcar f2ead0+2f6f4a 27457a',
  kinds:`tokyo-cab 15 1b2342 1b2342 1b2342 1b2342 1b2342 f0c419 2f6f4a, cab 3 101113 f0c419 e06a1b, kei-car 13, minibus 9 f3f2ec f3f2ec b9bdc0 101113, small-car 9, saloon 6, crossover 8, estate 3, hatchback 4,
  coupe .9, convertible .38, sports-car .22, box-truck 3.55 ${works}, articulated-lorry .3 f2f2ee c81f1c 2d4a78 23262b, tipper .6 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .3 e2631b f2f2ee 2d4a78, tow-truck .25 f2f2ee+c81f1c d8b23a+d8b23a, kei-truck 4 f3f2ec f3f2ec dfe3e6, small-van 2 f3f2ec, van 1.5 f3f2ec, refuse-truck .6 4a90c2+f4f4f1 5da36b+f4f4f1, police-car .7 f4f4f1, ambulance .5 f4f4f1, fire-engine .25 c4161c, scooter 5, motorcycle 2.5, bicycle 6`},
 {name:'Paris',at:/Paris|France/,paint:'eu',kerb:.8,bays:.12,bus:'city-bus 3 e6eef0 7fc3b4, articulated-bus 1 e6eef0 7fc3b4',tram:'streetcar e6eef0+7fc3b4',
  kinds:`cab 8 101113 101113 101113 55595d f1f1ee, small-car 18, hatchback 11, city-car 7, crossover 10, saloon 5, estate 5, coupe .9, convertible .38, sports-car .22, small-van 7 f4f4f1 f4f4f1 dfe3e6 e0a72c, van 6 ${works}, minibus 1.5 101113 55595d,
  box-truck 1.68 ${works}, articulated-lorry .25 f2f2ee c81f1c 2d4a78 23262b, tipper .3 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .15 e2631b f2f2ee 2d4a78, tow-truck .12 f2f2ee+c81f1c d8b23a+d8b23a, refuse-truck .7 2f7a4f+2f7a4f, police-car .6 f1f1ee, ambulance .4 f4f4f1, fire-engine .2 b3151b, scooter 9, motorcycle 4, bicycle 6, cargo-bicycle 1.2, e-scooter 1.5`},
 {name:'London',at:/London|British/,paint:'uk',kerb:.3,bays:.06,bus:'double-decker 6 c8201c, city-bus 1 c8201c',tram:'streetcar 2f7a4f+e9eef2',water:'harbour-ferry 5 2f6f4a 27508c, tugboat 2 b3151b 2d4a78, water-taxi 4 101113 27457a, cargo-boat 2 2f5f8d b3261e',
  kinds:`london-cab 16 101113 101113 101113 101113 101113 101113 6b1522 27457a dfe3e6, small-car 9, hatchback 9, saloon 8, estate 6, crossover 9, large-suv 2.5, coupe .9, convertible .38, sports-car .22, city-car 3, van 9 ${works}, small-van 4 ${works},
  box-truck 2.01 ${works}, articulated-lorry .3 f2f2ee c81f1c 2d4a78 23262b, tipper .36 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .18 e2631b f2f2ee 2d4a78, tow-truck .15 f2f2ee+c81f1c d8b23a+d8b23a, refuse-truck .7 2f6f4a+2f6f4a dfe3e6+dfe3e6, police-car .7 f4f4f1, ambulance .5 e6e02e, fire-engine .25 b3151b, scooter 4, motorcycle 4, bicycle 7, cargo-bicycle 1, e-scooter .7`},
 {name:'New York',at:/New York/,paint:'us',kerb:.4,bays:.02,bus:'transit-bus e9eef2 e9eef2 2a5fa8',tram:'streetcar 27457a',
  kinds:`cab 17 f2b51a, police-suv 1.2 f1f1ee 1d3f7a, crossover 14, large-suv 12 101113 101113 5c6064 f1f1ee, saloon 13, small-car 4, coupe 1.2, convertible .5, sports-car .3, pickup 3, minibus 1, van 7 ${works}, step-van 3 5a3a22 f4f4f1 f4f4f1 e9e4d6, box-truck 2.68 ${works}, articulated-lorry .4 f2f2ee c81f1c 2d4a78 23262b, tipper .48 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .24 e2631b f2f2ee 2d4a78, tow-truck .2 f2f2ee+c81f1c d8b23a+d8b23a,
  mail-truck 1 f4f4f1, refuse-truck .8 f4f4f1+f4f4f1, ambulance-box .7 f4f4f1, fire-engine .4 b3151b, motorcycle 1, scooter 2.5, bicycle 5, cargo-bicycle .6, e-scooter 1.2`},
 {name:'Seattle',at:/Seattle|San Francisco|North America|United States|Canada/,paint:'us',kerb:.75,bays:.02,bus:'transit-bus 2 2c7f86 e0b12f 6a4a8c, articulated-bus 1 2c7f86 e0b12f',tram:'streetcar c9302c 2f6fb0 e58a1f',
  kinds:`cab 3 e8a51f 3f8a4a, police-suv .9 1d2a44, crossover 18, large-suv 11, pickup 9, saloon 14, small-car 7, hatchback 5, estate 5, coupe 1.2, convertible .5, sports-car .3, city-car 1.5, van 5 ${works}, step-van 1.6 5a3a22 f4f4f1, box-truck 2.01 ${works}, articulated-lorry .3 f2f2ee c81f1c 2d4a78 23262b, tipper .36 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .18 e2631b f2f2ee 2d4a78, tow-truck .15 f2f2ee+c81f1c d8b23a+d8b23a,
  mail-truck 1 f4f4f1, refuse-truck .7 2f6f4a+2f6f4a 27508c+27508c, ambulance-box .5 f4f4f1, fire-engine .3 b3151b, motorcycle 1.6, scooter .7, bicycle 3.5, e-scooter 1.2`},
 {name:'Venice',at:/Venice/,paint:'eu',moor:.6,kinds:'',bus:'vaporetto f2f0e8+f2f0e8',water:'gondola 28, water-taxi 26 7a3a1a, cargo-boat 28 2f5f8d 3f6b4a b3261e dfe3e6+3f6b4a, sandolo 18 3f6b4a+f4efe2 27508c+f4efe2 7a1f1f+f4efe2',moored:'cargo-boat 4 2f5f8d 3f6b4a dfe3e6, sandolo 5 3f6b4a+f4efe2 27508c+f4efe2 7a1f1f+f4efe2 e9e2d0+3f6b4a, water-taxi 1 7a3a1a'},
 {name:'Italy',at:/Italy|Rome|Mediterranean|Iberia|Greek/,paint:'eu',kerb:.85,bays:.25,bus:'city-bus e2601f dfe3e6',tram:'streetcar e2601f 2f6f4a+e9e2d0',
  kinds:`cab 4 f1f1ee, small-car 19, city-car 14, hatchback 9, crossover 9, saloon 4, estate 4, small-van 6 f4f4f1 dfe3e6, van 4 ${works}, box-truck 1.34 ${works}, articulated-lorry .2 f2f2ee c81f1c 2d4a78 23262b, tipper .24 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .12 e2631b f2f2ee 2d4a78, tow-truck .1 f2f2ee+c81f1c d8b23a+d8b23a, refuse-truck .6 2f6f4a+2f6f4a, police-car .6 5fa3cf, ambulance .5 f4f4f1, fire-engine .2 b3151b, scooter 15, motorcycle 4, bicycle 3`},
 {name:'Elsewhere',at:/./,paint:'eu',kerb:.6,bays:.05,bus:'city-bus e9eef2 b3261e 27508c',tram:'streetcar b3261e+f4efe2 e9eef2 e0b12f 2f6f4a+f4efe2',
  kinds:`cab 5 f1f1ee e8c21a 101113, small-car 14, hatchback 11, saloon 13, crossover 13, estate 6, city-car 4, coupe .9, convertible .38, sports-car .22, large-suv 2, pickup 2, minibus 3, small-van 4 ${works}, van 5 ${works}, box-truck 2.01 ${works}, articulated-lorry .3 f2f2ee c81f1c 2d4a78 23262b, tipper .36 d8a21a+d8a21a 2d5a8d+8f9498, concrete-mixer .18 e2631b f2f2ee 2d4a78, tow-truck .15 f2f2ee+c81f1c d8b23a+d8b23a, refuse-truck .6 e08a2a+e08a2a, police-car .6 f1f1ee, ambulance .4 f4f4f1, fire-engine .2 b3151b, scooter 4, motorcycle 3, bicycle 5`},
]
// 'a share, b share' as [[a, share], …] with shares that count up to 1.
const counted=list=>{
 const total=list.reduce((n,[,w])=>n+w,0)
 let sum=0
 return list.map(([v,w])=>[v,sum+=w/total])
}
const hues={},tone=hex=>hues[hex]??=paintTone(parseInt(hex,16))
const paints=Object.fromEntries(Object.entries({...colours,shades}).map(([k,{list}])=>[k,counted(list.split(',').map(t=>{const [hex,w]=t.trim().split(' ');return [hex,+w]}))]))
const pick=(list,k)=>(list.find(([,upTo])=>k<upTo)??list.at(-1))[0]
const read=text=>{
 if(!text?.trim())return null
 return counted(text.split(',').map(t=>{
   const [kind,...rest]=t.trim().split(/\s+/),share=Number.isFinite(+rest[0])&&rest[0].length<5?+rest.shift():1,id=vehicleId(kind)
   if(id<0)throw Error('No such vehicle: '+kind)
   return [{id,row:vehicles[id],coats:rest.map(c=>c.split('+'))},share]
 }))
}
// The lists are read when they are first asked for: whoever loads vehicles.js before this
// file gets here while that table is not written yet.
export const fleetTable=fleets.map(({name,at,paint,kerb=0,bays=0,moor=0,...text})=>{
 const row={name,at,paint,kerb,bays,moor,from:colours[paint].from}
 for(const list of ['kinds','bus','tram','water','moored'])Object.defineProperty(row,list,{enumerable:true,configurable:true,
   get(){const value=read(text[list]);Object.defineProperty(row,list,{value,enumerable:true});return value}})
 return row
})
// Which fleet a city has. That of another year has a name like 'Paris 1955', and whoever
// gets that name makes the same fleet of it (bygone-fleets.js), the worker as well.
export const fleetOf=(culture,year)=>{
 const n=fleetTable.findIndex(f=>f.at.test(culture.name))
 return year===undefined||asToday(year)?n:fleetTable[n].name+' '+year
}
const others=new Map()
export function fleetAt(fleet){
 if(typeof fleet!=='string')return fleetTable[fleet]
 if(!others.has(fleet)){
   const [,name,year]=/^(.*) (\d+)$/.exec(fleet),n=fleets.findIndex(f=>f.name===name),row=fleetIn(fleets[n],+year)
   for(const list of ['kinds','bus','tram','water','moored'])row[list]&&=counted(row[list])
   others.set(fleet,row)
 }
 return others.get(fleet)
}
// A driver keeps the same vehicle for good: it follows from the number that is
// drawn for them. `fits` says which kinds a road can take.
export function vehicleFor(fleet,seed,list='kinds',fits=null){
 const f=fleetAt(fleet)??fleetTable.at(-1)
 let kinds=f[list]
 if(!kinds)return null
 const a=seed*977.13%1,b=seed*3571.7%1
 let kind=pick(kinds,a)
 // One that does not fit is drawn again, always in the same order.
 for(let n=1;fits&&!fits(kind.row);n++){
   if(n>12)return null
   kind=pick(kinds,(a+n*.6180339887)%1)
 }
 const {coats}=kind,[hex,second]=coats.length?coats[Math.floor(b*coats.length)]:[pick(paints[f.shades?'shades':f.paint],b)]
 return {kind:kind.id,paint:tone(hex),paint2:tone(second??(kind.row.name==='streetcar'?'e9e6dc':'f1f1ee'))}
}
// Whose plates and words a vehicle carries, and on which side its driver sits:
// 1 where people drive on the left.
export const landOf=city=>{
 const left=city?.left,country=city?.country||(left?'uk':fleetAt(city?.fleet)?.paint==='us'?'us':'fr')
 return {country,hand:left?1:-1}
}
