// What the vehicles of other years sound like, for sound-causes.js and hearing.js. Nobody
// measured a cab of 1900 in octaves: the levels of iron tyres, hooves and old trams are
// assumed, so that a cab on setts is about as loud as a lorry is today and an omnibus louder.
//
// Engines: a new car might make 82 dB(A) at full throttle in 1970, 80 in 1977, 77 in 1984
// and 74 in 1996, a heavy lorry 91 in 1970 and 80 in 1996 (directives 70/157, 77/212, 84/424
// and 92/97/EEC). An engine of that time is as much louder here than one of today.
// Before 1970 nothing was limited: assumed.
const iron=[86,90,93,95,94,91,86,79],by=(list,k)=>list.map(v=>v+k)
const rail=[97,96,97,100,97,92,86,78]
// at: the speed of `power` in m/s. grows: decibels for ten times the speed.
export const others={
 hansom:{at:3.4,grows:28,power:by(iron,-3)},growler:{at:3,grows:28,power:iron},brougham:{at:3.6,grows:28,power:by(iron,-3)},'horse-bus':{at:3,grows:28,power:by(iron,3)},
 dray:{at:1.7,grows:28,power:by(iron,1)},cart:{at:1.7,grows:28,power:by(iron,-1)},'horse-van':{at:2.9,grows:28,power:iron},
 handcart:{at:1.15,grows:28,power:by(iron,-14)},rickshaw:{at:2.4,grows:28,power:by(iron,-22)},roadster:{at:4.4,grows:30,power:[44,46,48,50,53,55,52,46]},
 'tram-1900':{at:6,grows:30,power:by(rail,3)},'tram-1925':{at:9,grows:30,power:by(rail,4)}
}
// The category of a vehicle, cylinders, turns a minute when it idles, how many decibels
// all of it is louder than its category has it, and how many its engine is louder than one of today.
export const wheels={
 'motor-1905':['car',2,500,0,11],'touring-car':['car',4,500,0,10],'taxi-1925':['car',4,500,0,9],'sedan-1925':['car',4,500,0,9],'sedan-1935':['car',6,500,0,8],
 'sedan-1955':['car',8,500,0,7],'cab-1955':['car',6,500,0,8],'panel-van-1950':['car',4,600,0,9],'rear-engine-car':['car',4,800,0,8],'saloon-1955':['car',4,700,0,8],'cab-1958':['lorry',4,650,0,2],
 'saloon-1983':['car',4,800,0,4],'full-size-1983':['car',8,600,0,4],'cab-1983':['car',8,600,0,4],'tokyo-cab-1983':['car',4,700,0,4],'hatchback-1983':['car',4,850,0,5],'city-car-1983':['car',4,850,0,5],
 'van-1983':['car',4,800,0,6],'three-wheeler':['lorry',2,700,0,6],'lorry-1935':['lorry',6,500,0,9],
 'bus-1930':['lorry',4,500,0,8],'bus-platform':['lorry',4,500,0,7],'open-top-bus':['lorry',4,450,0,9],'double-decker-1950':['lorry',6,450,0,8],'bus-1950':['lorry',6,500,0,8],'bus-1980':['lorry',6,550,0,6],
 'scooter-1955':['moped',1,1500,0,3],moped:['moped',1,1500,0,0]
}
// One hoof with an iron shoe that comes down on stone or asphalt, at 1 m: a hollow knock of
// a hundredth of a second. 71 dB(A) for the whole of it at a trot (assumed).
const knock=[50,57,62,67,70,67,60,50],ring=[14,13,12,10,8,5,3,2].map(v=>v/1000),REF=(2e-5)**2
export const hoofRing=ring
export const hoofEnergy=(trot,seed=.5)=>knock.map((v,b)=>REF*10**((v-2.6+(trot?0:-5)+4*(seed-.5))/10))
// What a car without an engine has to say below 20 km/h, so that nobody walks into it: 56 dB(A)
// at 2 m when it goes 20 (UN Regulation 138).
export const whisper=[40,48,56,63,66,64,58,50]
// The word for the line under the picture.
export function wordFor(name,v){
 if(others[name])return /^tram/.test(name)?'tram':name==='handcart'||name==='rickshaw'?v>.2?name:null:name==='roadster'?'bicycle':v>.2?'hooves':null
 if(/^(moped|scooter)/.test(name))return 'scooter'
 return undefined
}
