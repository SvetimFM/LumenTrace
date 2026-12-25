// People of other years: hems, hats and beards as they were counted, nothing on
// anybody before its time, and the people of today as they always were.
import assert from 'node:assert/strict'
import * as D from '../dist/bygone-dress.js'
import {climateOf,outfitOf,agesOf} from '../dist/wardrobe.js'
import {bodyOf,personOf,skeletonOf} from '../dist/people.js'
import {pastime,gestures} from '../dist/postures.js'
// With years behind its name only those are counted, and nothing else is tested.
const only=process.argv.slice(2).map(Number)
const N=4000,at=i=>(i*.6180339887+.0137)%1,mean=l=>l.reduce((a,b)=>a+b,0)/l.length
// All that is off is named at the end, not only the first.
const off=[],near=(a,b,by,what)=>{if(!(Math.abs(a-b)<=by))off.push(`${what}: ${a.toFixed(3)}, counted ${b.toFixed(3)}`)}

// Today: no year in the climate, and nothing of this module in an outfit.
const paris={lat:48.86,lon:2.35,date:'2026-06-14',hour:15}
assert.equal(climateOf(paris),'hot')
assert.equal(climateOf({...paris,date:undefined}).includes('@'),false)
assert.equal(climateOf({...paris,date:'1900-06-14'}),'hot@1900fr')
assert.equal(climateOf({...paris,lat:35.66,lon:139.7,date:'1925-06-14'}).slice(-7),'@1925jp')
assert.equal(D.eraOf('cool+rain',.3,bodyOf(.3),'',{}),undefined)
assert.equal(D.doneIn('mild','phone',.4),'phone')

// Every row says from when to when it was worn, and every count where it comes from.
const shelves={tops:D.tops,overs:D.overs,bottoms:D.bottoms,shoes:D.shoes,cuts:D.cuts,beards:D.beards,hats:D.hats,glasses:D.glasses,bags:D.bags}
for(const [name,list] of Object.entries(shelves))for(const q of list)assert(q.on?.length===2&&q.on[0]<q.on[1]&&q.share>0,name+': '+q.name)
for(const [name,q] of Object.entries(D.counted))assert(q.source?.length>6&&q.rows.every(([y],i)=>!i||y>q.rows[i-1][0]),name)
const spans=new Map()
for(const q of Object.values(shelves).flat()){const [a,b]=spans.get(q.name)??[9999,0];spans.set(q.name,[Math.min(a,q.on[0]),Math.max(b,q.on[1])])}

const bodies=Array.from({length:N},(_,i)=>[at(i),bodyOf(at(i))])
const years=only.length?only:[1855,1865,1875,1885,1895,1900,1905,1912,1918,1925,1927,1932,1937,1943,1948,1955,1964,1968,1975,1985,1995,2005]
let seen=0
for(const year of years){
 const hems=[],men=[0,0,0,0,0],women=[0,0]
 for(const [seed,b] of bodies){
   const look=outfitOf(seed,b,`cool@${year}uk`)
   for(const q of [look.top,look.over,look.bottom,look.feet,look.hat,look.hair,...look.extra.worn,...look.extra.held]){
     const span=spans.get(q?.name)
     if(span){assert(year>=span[0]&&year<=span[1],`${q.name} in ${year}`);seen++}
     else if(q?.name)assert(year>=(D.since[q.name]??1850),`${q.name} of today in ${year}`)
   }
   if(look.bottom.skirt){
     // Where the hem is once people.js has hung it on the hips of this body.
     const s=skeletonOf(b,look.feet.sole)
     if(b.age>=19)hems.push((s.hip-look.bottom.skirt.long*(s.thigh+s.shin))/b.stature)
   }
   if(b.sex&&b.age>19){men[0]++;men[1]+=!!look.hat;const text=look.beard;men[2]+=!!text}
   if(!b.sex&&b.age>19){women[0]++;women[1]+=!!look.hat}
 }
 if(hems.length>60)near(mean(hems),D.countedIn('hem',year),.03,'hem '+year)
 near(men[1]/men[0],D.countedIn('hatted',year),.03,'men with a hat '+year)
 near(women[1]/women[0],D.countedIn('hattedWomen',year),.03,'women with a hat '+year)
 near(men[2]/men[0],['beard','moustache','whiskers'].reduce((n,k)=>n+D.countedIn(k,year),0),.03,'hair on the face '+year)
}
if(only.length){console.log('counted',...only,off);process.exit()}
assert(seen>1e5)
// From afar: nobody in trousers among the women of 1900, half of them in 1985.
const legs=year=>mean(bodies.filter(([,b])=>!b.sex).map(([s,b])=>+!outfitOf(s,b,`mild@${year}fr`).bottom.skirt))
assert(legs(1900)<.002);near(legs(1985),D.countedIn('trousers',1985),.04,'women in trousers')

// Ginza, early summer of 1925: 67 of 100 men in western dress, one woman of 100, and
// 69 of 100 men with nothing on their face.
{
 const native=/kimono|haori|hakama/,w=[0,0],n=[0,0];let bald=0
 for(const [seed,b] of bodies)if(b.age>=19){const l=outfitOf(seed,b,'warm@1925jp');n[b.sex]++;w[b.sex]+=!native.test([l.top.name,l.bottom.name].join());if(b.sex)bald+=!l.beard}
 near(w[1]/n[1],.67,.03,'men in western dress');near(w[0]/n[0],.01,.01,'women in western dress');near(bald/n[1],.69,.04,'clean-shaven')
}

// What hands do: no telephone before there was one, no camera in 1900.
const acts='sit table ride wait queue look talk listen watch pose photograph film show map point guide play serve'.split(' ')
for(const act of acts)for(let i=0;i<200;i++){
 assert.equal(pastime(act,at(i)),pastime(act,at(i),'cool'))
 const then=pastime(act,at(i),'cool@1900fr'),later=pastime(act,at(i),'cool@1955us')
 assert(gestures[then]&&!/phone|typing|call|snap|photo|flag/.test(then),act+' 1900: '+then)
 assert(gestures[later]&&!/phone|typing|call|snap/.test(later),act+' 1955: '+later)
}

// Every row can be put on, whatever somebody does, and nobody is made of more parts
// than the most dressed of today.
const roles=['','legs','sits','waiter','police','seller sits','bare sits','worker','jogger','child','old','cyclist legs','firefighter','medic','driver sits bare','rider legs','courier legs','carrier','gondolier','boatman legs']
const most=climate=>{let n=0;for(let i=0;i<60;i++)n=Math.max(n,personOf(at(i),climate).counts[4]);return n}
const airs=['hot','cold','cool+rain'],today=Math.max(...airs.map(air=>roles.reduce((n,role,k)=>Math.max(n,...[0,1,2,3,4,5].map(i=>personOf(at(6*k+i),air,role).counts[4])),most(air))))
let k=0
for(const region of ['fr','jp','us','uk'])for(let year=1850;year<D.TODAY;year+=region==='fr'?6:17)for(const air of airs){
 const climate=air.replace(/^\w+/,w=>w+'@'+year+region),role=roles[k++%roles.length]
 for(let i=0;i<3;i++){
   const seed=at(7*k+i),kit=personOf(seed,climate,role)
   assert(kit.counts[4]<=today+12,`${kit.counts[4]} parts in ${year}, ${today} today`)
   assert(kit.q.every(Number.isFinite),`${year} ${region} ${role}`)
 }
}
// The rows themselves, each once in a year of its own. A crowd is dressed once for all rows.
const crowds=new Map(),crowd=(year,region,role,air)=>{
 const key=[year,region,role,air].join()
 if(!crowds.has(key)){
   const names=new Set
   for(let i=0;i<900;i++){const s=at(i),l=outfitOf(s,bodyOf(s,agesOf(role,s)),`${air}@${year}${region}`,role);for(const q of [l.top,l.over,l.bottom,l.feet,l.hat,l.hair,...l.extra.worn,...l.extra.held])if(q)names.add(q.name)}
   crowds.set(key,names)
 }
 return crowds.get(key)
}
for(const [name,list] of Object.entries({tops:D.tops,overs:D.overs,bottoms:D.bottoms,shoes:D.shoes,hats:D.hats,cuts:D.cuts,bags:D.bags}))for(const q of list){
 const year=Math.round((q.on[0]+q.on[1])/2)
 const found=q.share<.01||['fr','jp'].some(region=>['','child'].some(role=>['hot','cool','cold'].some(air=>crowd(year,region,role,air).has(q.name))))
 assert(found,`${q.name} is never worn in ${year}`)
}
assert.equal(agesOf('police',.2,'mild@1910uk').sex,1)
console.log(`Dress of ${years.length} years by the counts, ${D.tops.length+D.overs.length+D.bottoms.length+D.shoes.length+D.hats.length+D.cuts.length+D.bags.length} rows: ok`)

// Who takes what along: nobody ran for their health in 1955, and no case had wheels.
{
 const {outingOf}=await import('../dist/company.js'),met=year=>new Set(Array.from({length:2000},(_,i)=>outingOf(i/2000,{part:0,park:true,steps:false,year})?.name))
 assert(met(2026).has('jogger')&&met(2026).has('suitcase')&&met(2026).has('rollator'))
 for(const [name,from] of [['jogger',1968],['suitcase',1976],['rollator',1981]]){assert(!met(from-1).has(name),name);assert(met(from).has(name),name)}
 assert(met(1900).has('pram')&&met(1900).has('dog'))
}
// A waitress of 1925 has a skirt under her apron, a waiter his trousers.
{
 let maids=0
 for(const [seed,b] of bodies.slice(0,900))if(b.age>19&&b.age<60){
   const look=outfitOf(seed,b,'mild@1925fr','waiter')
   if(b.sex)assert(!look.bottom.skirt)
   else{maids++;assert(look.bottom.skirt||D.countedIn('trousers',1925)>0&&/trousers/.test(look.bottom.name),look.bottom.name)}
 }
 assert(maids>50)
}
assert.deepEqual(off,[],'as it was counted')
