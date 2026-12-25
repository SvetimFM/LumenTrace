// A house says when it was built because a register of its city says so. The rows
// below were taken out of the registers by themselves, by `optics/years.py witness`:
// a place inside an outline of the register and the year that belongs to it, drawn by
// lot from all with an exact year where the map has none.
//   Paris     Apur, Emprise bâtie Paris, after the tax register · ODbL
//   New York  City of New York, Building Footprints · NYC Open Data
//   Seattle   City of Seattle, Building Energy Benchmarking · public domain
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {complete,known,unpack} from '../dist/facts.js'
import {inside} from '../dist/mapdata.js'
import {describeHouse,basisOf} from '../dist/gazetteer.js'
import {bornOf} from '../dist/years.js'
const registers={
 paris:[[-298.9,401.5,1911],[6.8,390.1,1997],[233.6,-307.2,1969],[224.7,302.4,1936],[142.1,394.8,1982],[-332.2,368.0,1913],[19.1,-369.5,1863],[-318.6,346.9,1902],
  [471.0,-107.4,1932],[-93.0,384.6,2012],[-83.9,338.3,1913],[-387.3,-147.4,1859],[-357.5,300.2,1908],[34.8,360.0,1997],[17.6,-343.7,1863],[85.3,230.6,1864],
  [-193.7,242.1,1913],[-102.5,282.8,1894],[379.8,-44.8,1908],[-344.8,19.1,1934],[-335.4,458.3,1913],[-422.7,-171.2,2002],[-132.3,466.8,1928],[-128.8,452.4,1928],
  [366.2,-369.2,1881],[-169.1,-62.7,1887],[-260.8,-420.7,2001],[-226.1,-429.6,1974],[91.3,229.0,1864],[288.0,340.7,1883],[-279.6,380.7,1922],[17.5,390.2,1894],
  [-366.0,256.6,1866],[145.6,145.6,1964],[-42.4,188.4,1934],[424.9,213.4,1992],[-101.8,275.5,1894],[260.6,75.2,2012],[232.7,-341.7,1953],[206.8,-241.8,1884]],
 nyc:[[-82.7,320.4,1926],[112.3,-71.2,1998],[-389.2,-314.1,1926],[400.1,-105.5,1967],[-347.4,-249.3,1924],[-349.1,21.6,1972],[-418.9,-421.8,1922],[196.6,-256.3,1971],
  [408.6,-202.2,1902],[-133.3,-315.5,1964],[-181.9,-244.6,1926],[28.2,-293.5,1972],[400.0,-322.2,1891],[436.9,-312.2,1919],[-205.5,335.1,1963],[172.9,395.7,1921],
  [303.5,-238.6,1896],[-396.9,-434.0,1923],[-218.4,293.2,2016],[-12.2,215.0,1923],[146.9,231.0,2017],[-417.6,-388.0,1924],[-212.5,377.4,2001],[-421.9,219.0,1926],
  [-266.0,-239.1,1923],[-419.5,-297.2,1926],[457.7,-167.6,1911],[292.0,-164.9,1902],[-422.0,436.8,1939],[189.0,58.7,1902],[273.7,-119.0,1911],[404.5,39.2,1963],
  [16.2,154.5,2008],[-157.9,392.3,2007],[-175.9,-93.5,1919],[-445.8,182.7,2024],[398.2,-221.2,1916],[374.0,-307.7,1962],[-203.4,287.4,2016],[-52.4,-411.3,1954]],
 seattle:[[17.3,-183.1,1984],[323.7,288.7,1925],[453.6,-332.8,1972],[-347.2,160.8,1990],[41.2,-229.9,1915],[-142.4,104.8,1901],[-153.2,195.4,1994],[5.8,-83.0,1912],
  [-23.1,149.8,2014],[-143.1,48.9,1918],[51.7,138.1,2018],[-450.2,372.6,2010],[-169.4,-26.9,2016],[-14.4,-57.9,1942],[-289.9,170.0,1989],[-114.9,-80.3,1989],
  [-73.0,-149.2,1915],[34.9,-211.5,1989],[257.3,247.6,1989],[2.1,-168.1,1901]]
}
const file=city=>read(new URL(`../dist/locations/${city}.json`,import.meta.url),'utf8'),load=city=>JSON.parse(file(city))
const at=(g,x,z)=>g.buildings.filter(b=>inside(x,z,b[1]))
const said=(f,h=9)=>describeHouse(f,h).find(q=>q.what==='Built'),sure=f=>basisOf(known(f,'year'))[1]==='sure'
const register="from the city's records"

// 1. A hundred rows of the registers, and what the map says at their place. Without
//    the years of the record next to none is right.
//    Four rows stay wrong, and are here so that nobody takes 96 for 100: in two of
//    them one outline of the map covers several houses of the register, and for the
//    other two the join found no match.
const apart=['paris 233.6 -307.2','paris -93 384.6','paris -226.1 -429.6','nyc -349.1 21.6'],missed=[],late=[]
let rows=0,blind=0
for(const [city,list] of Object.entries(registers)){
 const g=complete(load(city)),plain=load(city)
 delete plain.years;complete(plain)
 for(const [x,z,year] of list){
   const here=at(g,x,z).filter(b=>b[5].year===year&&!b[5].years),key=`${city} ${x} ${z}`
   rows++
   if(!here.length){missed.push(key);if(!apart.includes(key))console.log(`${key}: the register says ${year}, the map ${at(g,x,z).map(b=>b[5].years??b[5].year)}`);continue}
   const [,,,,,f]=here[0]
   assert.equal(known(f,'year'),register,key)
   assert.deepEqual(said(f),{what:'Built',value:String(year),known:register},key)
   // A part that a register dates by itself comes and goes with its building.
   if(bornOf(g,f).year!==year)late.push(`${key}: ${year}, its building ${bornOf(g,f).year}`)
   blind+=at(plain,x,z).some(b=>b[5].year===year)
 }
}
assert.equal(rows,100);assert.deepEqual(missed.filter(k=>!apart.includes(k)),[],'more houses contradict the registers')
console.log(`${rows-missed.length} of ${rows} houses as in the registers`)
console.log(late.join('\n'));assert(late.length<4,late.length+' appear in another year')
assert(blind<8,blind+' are right by chance')

// 2. The record says who says so, the map has the last word, a period stays one, and
//    whoever stands beside a dated house gets its year.
const credits=read(new URL('../dist/credits.txt',import.meta.url),'utf8'),least={paris:85,nyc:93,seattle:86,london:49,tokyo:2.5,venice:3.5}
for(const city in least){
 const raw=unpack(load(city)),{years}=raw,g=complete(load(city)),n=raw.buildings.length,count={mapped:0,exact:0,span:0,rest:0}
 for(const [name,word,licence,address] of years.sources){assert(licence&&['records','told'].includes(word));assert(credits.includes(name)&&credits.includes(address),name+' is not in the credits')}
 for(const [i,year,source=0,...span] of years.rows){
   const f=g.buildings[i][5]
   assert(Number.isInteger(year)&&year>900&&year<2027&&years.sources[source],city+' '+i)
   assert.equal(f.year,year);assert(sure(f))
   if(span.length){assert(span[0]<=year&&year<=span[1]&&span[0]<span[1]);assert.deepEqual(f.years,span);assert(said(f).value.startsWith('around '),said(f).value)}
   else assert.equal(said(f).value,String(year))
 }
 raw.buildings.forEach((b,i)=>{
   const of=raw.wholes[b[5].of-1],own=b[5].year??of?.year,f=g.buildings[i][5]
   if(own){assert.equal(f.year,own);assert.equal(known(f,'year'),'mapped');assert(!f.years)}
   count[own?'mapped':!sure(f)?'rest':f.years?'span':'exact']++
 })
 const share=k=>(100*count[k]/n).toFixed(1).padStart(5)+' %'
 console.log(`${city.padEnd(8)}${String(n).padStart(5)} houses: ${share('mapped')} dated by the map, ${share('exact')} by a register or a description, ${share('span')} within a period, ${share('rest')} lent or assumed. Of ${years.both} that both know ${years.apart} are apart`)
 assert(100*(1-count.rest/n)>least[city],city+' has lost years')
 assert(JSON.stringify(years).length<20000)
}

// 3. A made up street of four: a register knows the first, a period of the second, the
//    map knows the third. The fourth is what stands around it.
{
 const block=(x,f={})=>[12,[x-5,-5,x+5,-5,x+5,5,x-5,5],0,,,f],house=(x,f)=>block(x,{use:'flats',...f})
 const town=years=>complete({version:2,lat:48.87,lon:2.29,roads:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],wholes:[{use:'flats'}],...years&&{years},
   buildings:[house(0),block(11,{of:1}),block(22,{of:1}),house(33,{year:1931}),house(44)]})
 const sources=[['a register','records'],['a book','told']],facts=years=>town(years).buildings.map(b=>b[5])
 const all=facts({sources,rows:[[0,1871],[1,1890,1,1851,1914],[3,1700]]})
 assert.deepEqual(all.slice(0,4).map(f=>[f.year,f.years,known(f,'year')]),[[1871,undefined,register],[1890,[1851,1914],'from published descriptions'],[1890,[1851,1914],'from published descriptions'],[1931,undefined,'mapped']])
 assert([1871,1890,1931].includes(all[4].year)&&known(all[4],'year')==='from the map around it')
 assert.equal(said(all[1]).value,'around 1890, between 1851 and 1914')
 // The two parts have no use on this map, so no neighbour is like them.
 const before=facts();assert.deepEqual(before.map(f=>known(f,'year')),['from the map around it','assumed','assumed','mapped','from the map around it'])
 // Nothing else of a house changes its source because its year is known.
 for(const [k,f] of all.entries())assert.deepEqual([f.from,f.told?.filter(q=>q!=='year')??[]],[before[k].from,before[k].told??[]])
}
