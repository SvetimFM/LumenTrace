// Shops of other years: no trade, lamp or word before its time, the language of the
// country, the same shop for the same seed, and the fronts of today as they were.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shopIn,signStyle,trades,dated,likeOf} from '../dist/bygone-trades.js'
import {lotSeed} from '../dist/architecture.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {mapOf} from '../dist/years.js'
import {settleShops,fitShops} from '../dist/shops.js'
import {tradesIn} from '../dist/bygone-trades.js'

const cities={paris:'fr',london:'uk',nyc:'us',venice:'it',tokyo:'jp'},own=['fr','uk','us','it','jp','']
const maps=Object.fromEntries(Object.keys(cities).map(c=>[c,JSON.parse(readFileSync(new URL(`../dist/locations/${c}.json`,import.meta.url)))]))

// Today nothing changes.
for(const c of own)for(const y of [undefined,2010,2026])assert.equal(signStyle(y,c),undefined)
for(const [c,country] of Object.entries(cities))for(const s of maps[c].shops)assert.equal(shopIn(s,country,2026,1),s)

// Rows: a word for every country or an open null, years in order.
for(const t of trades){
 assert(t.on[0]>=1850&&t.on[1]>t.on[0]&&t.share>0,t.kind)
 for(const c of own)assert(t.said[c]===null||typeof t.said[c]==='string'&&t.said[c],t.kind+' '+c)
}
const first=[[/VIDEO|VIDÉO|ビデオ/,1980],[/TÉLÉ|TELEVISION|ELETTRODOM|電気$/,1955],[/RADIO|WIRELESS|ラヂオ/,1922],[/CYCLE|BICICL|自転車/,1892],[/CIN[EÉ]MA|MOVIES|活動写真/,1907],[/PHOTO|FOTO| 写真/,1855],[/PHONO|GRAMO|GRAMMO|蓄音機/,1905],[/RECORDS|DISQUES|DISCHI|レコード/,1950]]
const words=/PHONE|MOBILE|INTERNET|VAPE|COMPUTER|ESPRESSO BAR|STARBUCKS|MCDONALD|SEVEN|SWATCH|APPLE|DISNEY|NIKE|ZARA|H&M|UNIQLO/
let seen=0
for(const [c,country] of Object.entries(cities)){
 const {shops}=maps[c],known=new Set(shops.map(s=>s[3]).filter(n=>n?.length>3).map(n=>n.toUpperCase()))
 for(const year of [1850,1880,1900,1925,1955,1985,2005]){
   const rows=shops.map((s,i)=>shopIn(s,country,year,lotSeed(7,i,1,2)))
   const kinds={}
   let same=0,n=0
   for(const [i,row] of rows.entries()){
     if(!row)continue
     n++;seen++
     const [kind,x,z,name,f]=row
     assert.equal(x,shops[i][1]);assert.equal(z,shops[i][2]);assert.equal(f.bygone,true)
     for(const [word,from] of first)assert(!(word.test(name)&&year<from),`${name} in ${year}`)
     assert(!/arcade|mobile|computer/.test(kind),kind)
     assert(!words.test(name),name)
     // The names of today went with the shops: only words that everybody uses remain.
     if(name&&name===shops[i][3]?.toUpperCase())same++
     if(country==='jp')assert(!/[A-Z]/.test(name),name)
     else assert(!/[^\x00-ɏ’]/.test(name),name)
     assert(name===name.toUpperCase(),name)
     kinds[kind]=(kinds[kind]??0)+1
   }
   assert(same<=n*.02,`${c} ${year}: ${same} names of today`)
   assert(n>shops.length*(year<1960?.6:.7),`${c} ${year}: ${n} of ${shops.length}`)
   assert(Object.keys(kinds).length>14,`${c} ${year}: ${Object.keys(kinds)}`)
   // The same seed, the same shop.
   assert.deepEqual(shops.map((s,i)=>shopIn(s,country,year,lotSeed(7,i,1,2))),rows)
   if(country==='us'&&year===1925)assert(!rows.some(r=>r&&/^(bar|alcohol)$/.test(r[0])||r&&/SALOON|LIQUOR/.test(r[3])))
 }
}
assert(seen>5000)
// What the map knows to be old stays, under its own name.
const old=['cafe',1,2,'Zum Beispiel',{start_date:'1898-05-01'}]
assert.equal(shopIn(old,'fr',1900,5),old);assert.notEqual(shopIn(old,'fr',1890,5)?.[3],'Zum Beispiel')
assert.equal(likeOf('supermarket'),'food');assert.equal(likeOf('mobile_phone'),'wired')

// Signs: neon and bulbs from the years that are written down, no lit plastic before 1950.
for(const [c,[y]] of [['fr',dated.neonParis],['us',dated.neonAmerica],['jp',dated.neonTokyo]]){assert.equal(signStyle(y-1,c).neon,0);assert(signStyle(y+14,c).neon>=1)}
for(const c of own)for(let y=1850;y<2010;y++){
 const s=signStyle(y,c)
 for(const [k,v] of Object.entries(s))assert(typeof v!=='number'||Number.isFinite(v)&&v>=0,k)
 if(y<1950)assert.equal(s.boxes,0)
 if(y<dated.lamps[0])assert.equal(s.screens,false)
 if(y<dated.bulbs[0])assert(!s.bulbs&&!s.walls)
 if(y<1935)assert.equal(s.wood,1)
}
// The fronts themselves. New York is built for today and for 1925, and its shops are
// drawn from where most of them are to be seen: what kinds of solids are there? 6 is
// neon, 8 a lit box.
{
 const g=attach('nyc',maps.nyc),kept={}
 for(const date of ['2026-06-14','1925-06-14']){const s=street('nyc','nyc',date);buildCity(s);kept[date.slice(0,4)]=[s,mapOf(s),settleShops.kept(mapOf(s),s.seed)]}
 const drawn=(from,year)=>{
   const [s,own,settled]=kept[from],A=[],stats={},[q]=settled.list.filter(q=>q.wall)
   const box=(A,x,y,z,type,w,h,l,yaw=0,...rest)=>{A.push(Object.assign([x,y,z,type,w,h,l,yaw,...rest,...Array(Math.max(0,8-rest.length)).fill(0)],{}))}
   fitShops(A,box,s,year===own.year?own:{...own,year},{x:q.X,z:q.Z,pixels:1024,altitude:0},settled,6000,stats)
   return {neon:A.filter(q=>q[3]===6).length,lit:A.filter(q=>q[3]===8).length,all:A.length,named:stats.fronts.named}
 }
 const now=drawn('2026',undefined),y00=drawn('1925',1900),y25=drawn('1925',1925),y55=drawn('1925',1955)
 console.log(now,y00,y25,y55)
 assert(now.lit>40);assert.equal(y00.neon+y00.lit,0,'light in the signs of 1900');assert(y00.named>10)
 assert(y55.neon>y25.neon,'neon grew');assert(y55.lit<now.lit)
 // For the map of a year.
 const own={...g};tradesIn(own,g,1925,{world:5});assert(own.shops.length>500&&own.shops!==g.shops&&own.shops.every(q=>q[4].bygone))
}
console.log('bygone trades:',seen,'shops of other years in five cities')
