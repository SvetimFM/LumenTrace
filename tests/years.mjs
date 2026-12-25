// The town of another year (dist/years.js) is made of the town of today: nothing of today
// changes, nothing stands there too early, and what stood before stands on the
// ground of what is there now, upright, on its own and with its doors.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/places.js'
import {inYear,mapOf,history,bornOf,FIRST,NOW} from '../dist/years.js'
import {famous} from '../dist/landmark-index.js'
import {stood} from '../dist/stood.js'
import {famousIn} from '../dist/famous.js'
import {street,buildCity,geometryID} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {inside} from '../dist/mapdata.js'
import {known} from '../dist/facts.js'
import {linkTo,route} from '../dist/share.js'
import {tally,dated,marks} from '../dist/any-year.js'
const load=id=>attach(id,JSON.parse(readFileSync(new URL('../dist/locations/'+id+'.json',import.meta.url))))
const only=process.argv.slice(2),wanted=only.length?only:['nyc','tokyo','venice','seattle']
const middle=p=>{let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}return [2*x/p.length,2*z/p.length]}
for(const id of wanted){
 const g=load(id),before=JSON.stringify(g.buildings).length
 // 1. Today is today, and a year is one map.
 assert.equal(inYear(g,NOW),g);assert.equal(mapOf({key:id,date:NOW+'-02-01'}),g)
 const years=id==='tokyo'?[1985,1946,1930]:[1955,1900,FIRST]
 let last=Infinity
 for(const year of years){
   const m=inYear(g,year)
   assert.equal(inYear(g,year),m,'the same year is the same map')
   assert.equal(mapOf({key:id,date:year+'-07-01'}),m);assert.equal(m.today,g);assert.equal(m.year,year)
   // 2. Nothing is there too early, and what is there keeps its record.
   const own=m.buildings.filter(b=>!b[5].bygone),old=m.buildings.filter(b=>b[5].bygone)
   for(const b of own)assert(bornOf(m,b[5]).year<=year,`${id} ${year}: a house of ${bornOf(m,b[5]).year}`)
   assert(own.length<=last);last=own.length
   assert.equal(m.tally.of,history(g).list.length);assert.match(tally(m),m.buildings.length?new RegExp(`^(All|${m.tally.stood}) of ${m.tally.of} `):/^Nobody has built/)
   for(const [i,b] of m.buildings.entries()){
     const f=b[5]
     for(let k=f.block?.many??0;k--;)assert(m.buildings[f.block.first+k][5].wing||f.why==='under'||f.block.many,`${id} ${year} ${i}`)
     assert(!(f.block?.first+f.block?.many>m.buildings.length))
   }
   // 3. What stood before is of its time, is said to be assumed, and stands on the
   // ground where today a younger house is, and in no other house.
   const gone=g.buildings.filter(b=>!m.buildings.some(q=>q===b||q[1]===b[1])).map(b=>b[5].block?.p??b[1]),near=(p,x,z)=>Math.abs(p[0]-x)<300&&Math.abs(p[1]-z)<300
   // Its walls lie on that ground. The middle of a house with a yard can lie in the yard.
   const walls=p=>p.flatMap((x,i)=>{if(i%2)return [];const j=(i+2)%p.length,dx=p[j]-x,dz=p[j+1]-p[i+1],l=Math.hypot(dx,dz);return l<.8?[]:[[-.25,.25].map(d=>[x+dx/2+dz/l*d,p[i+1]+dz/2-dx/l*d])]})
   for(const b of old){
     const [h,p,foot,,,f]=b,[x,z]=middle(p)
     assert(f.year<=year&&!foot&&h>2.4&&h<45&&p.length>=6&&p.length%2===0,`${id} ${year}: a house of ${f.year}, ${h} m`)
     for(const k of ['year','height','floors','material','roof'])assert.equal(known(f,k),'assumed')
     const ground=gone.filter(q=>near(q,x,z)),sides=walls(p),out=sides.filter(two=>!two.some(([x,z])=>ground.some(q=>inside(x,z,q))))
     assert(out.length<=sides.length/4,`${id} ${year}: an old house where nothing stands today, at ${x}, ${z}, ${JSON.stringify(p)}`)
     assert(!m.buildings.some(q=>q!==b&&near(q[1],x,z)&&!q[2]&&inside(x,z,q[1])),`${id} ${year}: two houses in one place at ${x}, ${z}`)
   }
   // The first settlers of Seattle came in 1851.
   if(id==='seattle'&&year===FIRST)assert.equal(m.buildings.length,0)
   else if(year!==1946)assert(old.length>50,`${id} ${year}: ${old.length} old houses`)
   // 4. No thing on a roof that is not there.
   const lots=survey(m).lots
   assert.equal(lots.length,m.buildings.length)
   if(year===years[0]){
     // 5. The town is built of this map, and who trades there has a door in a wall of it.
     const s=street(id,id,year+'-06-14'),city=buildCity(s),shops=settleShops.kept?.(m,s.seed)
     assert.notEqual(geometryID(s),geometryID({...s,date:NOW+'-06-14'}))
     assert(city.stats&&city.static.byteLength>1e6)
     assert(shops,'the town of the year was not built of its own map')
     for(const d of shops.doors??[])assert(lots.includes(d.lot??d.edge?.lot??lots[0]),'a door without a house')
   }
 }
 assert.equal(JSON.stringify(g.buildings).length,before,'the map of today was changed')
}
// 6. Famous buildings come when they came.
const there=(id,lat,lon,year)=>famousIn({lat,lon,year}).some(q=>q.id===id)
assert(!there('eiffel-tower',48.8738,2.295,1888)&&there('eiffel-tower',48.8738,2.295,1889)&&there('eiffel-tower',48.8738,2.295))
assert.deepEqual([1902,1905,1912].map(y=>there('st-marks-campanile',45.434,12.339,y)),[true,false,true])
assert(!there('london-eye',51.503,-.1195,1999)&&there('london-eye',51.503,-.1195,2000))
// The list says of each one that is younger than the dial goes back when it came.
for(const {id,at:[lat,lon]} of famous){
 const {year}=(await import('../dist/landmarks/'+id+'.js')).default
 if(year>1850&&!stood[id])assert(!there(id,lat,lon,year-1)&&there(id,lat,lon,year),id+' does not come in '+year)
}
// The sea of the years ahead: rows of the table, and never less from year to year.
{
 const {seaIn,paths}=await import('../dist/years-ahead.js')
 assert.deepEqual(['low','middle','high'].map(p=>seaIn(2100,p).map(v=>+v.toFixed(2))),[[.44,.32,.62],[.56,.44,.76],[.77,.63,1.01]])
 for(const p in paths)for(let y=2026;y<2110;y++)assert(seaIn(y+1,p)[0]>=seaIn(y,p)[0])
 const g=load(wanted[0]),m=inYear(g,2080,'low')
 assert.equal(m.buildings,g.buildings);// Venice has no street that has room for one.
 if(wanted[0]!=='venice')assert(m.things.tree.length>(g.things.tree?.length??0)+20,'no tree was planted')
 assert.notEqual(m,inYear(g,2080,'high'));assert.notEqual(geometryID({...street(wanted[0],'',"2080-06-14"),ahead:'high'}),geometryID(street(wanted[0],'',"2080-06-14")))
 const u=new URL(linkTo({...street(wanted[0],'','2080-06-14'),ahead:'high'},'https://a.test/'))
 assert.equal(u.searchParams.get('ahead'),'high');assert.equal(route(u.search).ahead,'high')
 assert.equal(new URL(linkTo({...street(wanted[0],'','1980-06-14'),ahead:'high'},'https://a.test/')).searchParams.get('ahead'),null)
}
// 7. A link carries the year, and a leap day finds its place.
assert.equal(dated('2024-02-29',1900),'1900-02-28');assert.equal(dated('1904-02-29',1908),'1908-02-29');assert.equal(dated('2026-03-31',1955,6),'1955-06-30')
{
 const s=street(wanted[0],wanted[0],'1855-03-02'),url=linkTo(s,'https://a.test/')
 assert.equal(route(new URL(url).search).date,'1855-03-02')
}
// 8. Streetcars where the town had them, in the years when it had them, and an elevated railway.
{
 const g=load('nyc'),cars=(y,k)=>inYear(g,y).rails.filter(q=>q[0]===k).length
 assert.equal((g.rails??[]).length,0);assert.equal(cars(1855,'tram'),0);assert(cars(1900,'tram')>=2);assert(cars(1900,'rail')>=2);assert.equal(cars(1955,'tram')+cars(1955,'rail'),0)
 for(const [,p] of inYear(g,1900).rails)assert(p.length>=4&&p.every(Number.isFinite))
}
// A page makes the map between its pictures: the same one, and no step of it holds a picture up.
{
 const {mapSoon}=await import('../dist/years.js'),s=street(wanted[0],'','1911-06-14'),fresh={...load(wanted[0])};let rests=0
 const m=await mapSoon(fresh,s,2,async()=>{rests++})
 assert(rests>3,'made in one piece');assert.equal(m,inYear(fresh,1911));assert.equal(m,await mapSoon(fresh,s))
 assert.deepEqual(m.buildings.map(b=>b[1]),inYear(load(wanted[0]),1911).buildings.map(b=>b[1]))
}
// What the dial says about a year.
{
 if(wanted.includes('venice')){const g=load('venice'),b=g.buildings.find(b=>b[5].name==='Procuratie Vecchie');assert.equal(bornOf(g,b[5]).year,1538,'a restoration is not a birth')}
 const g=load('nyc'),then=marks(inYear(g,1900))
 assert.match(then,/horses in the streets/);assert.match(then,/streetcars, the elevated railway\. $/);assert.match(then,/^[A-Z]/);assert.equal(marks(g),'')
 assert(!/horse|streetcar/.test(marks(inYear(g,1975))))
}
// A tapped house says since when it stands there and leads to the year before it.
{
 const {lifeOf}=await import('../dist/any-year.js'),card=(born,known,until)=>({kind:'building',title:'Hotel',born,until,lines:[{what:'Built',value:String(born),known}]})
 assert.deepEqual(lifeOf(card(1904,'mapped'),2026),{text:'Hotel, built 1904',to:1903,say:'What was here before'})
 assert.deepEqual(lifeOf(card(1870,'assumed',1904),1890),{text:'Hotel, built 1870, assumed',to:1904,say:'What came after'})
 assert.equal(lifeOf(card(1700,'mapped'),2026).to,null);assert.equal(lifeOf({kind:'tree',lines:[]},2026),null);assert.equal(lifeOf(null,2026),null)
 const g=load('nyc'),old=inYear(g,1870).buildings.filter(b=>b[5].bygone)
 assert(old.length>50&&old.every(b=>b[5].until>1870&&b[5].until<=NOW))
}
// 9. Coal smoke comes and is washed off again. The map of today keeps its colours.
{
 const {sootOf,townOf}=await import('../dist/years.js'),{cultureAt}=await import('../dist/cultures.js'),town=townOf(cultureAt(51.5007,-.1246))
 assert.equal(town.name,'London');assert(sootOf(town,1940,1850)>.7);assert.equal(sootOf(town,1990,1850),0);assert(sootOf(town,1940,1935)<sootOf(town,1940,1850)/4)
 const g=load('nyc'),dark=inYear(g,1940).buildings.filter(b=>b[5].soot)
 assert(dark.length>50);for(const b of dark)assert.equal(known(b[5],'colour'),'assumed')
 assert(!g.buildings.some(b=>b[5].soot))
}
// Where nobody has built nobody walks, drives or sells, and in a town half built fewer do.
{
 const {bustle}=await import('../dist/rhythm.js'),{filled}=await import('../dist/years.js'),{trafficAt}=await import('../dist/streets.js'),g=load('seattle')
 const out=y=>{const s=street('seattle','seattle',y+'-06-14',15);Object.assign(s,{time:4,traffic:1,people:1.2});return trafficAt(s,buildCity(s)).length}
 assert.equal(filled(g),1);assert.equal(filled(inYear(g,FIRST)),0);assert(filled(inYear(g,1880))<.3&&filled(inYear(g,1890))>.5,'Seattle grew in the eighties')
 assert.deepEqual(bustle({hour:15,date:'1850-06-14'},inYear(g,FIRST)),[0,0])
 const [none,few,many]=[1850,1880,1955].map(out);assert(none<6&&few<many/2,`${none}, ${few} and ${many} people and carts`)
}
// 10. Strings of light in December, and in no other month or time.
{
 const {litUp}=await import('../dist/festive.js'),{cultureAt}=await import('../dist/cultures.js'),nyc=cultureAt(40.7576,-73.9857),tokyo=cultureAt(35.6595,139.7005)
 assert(litUp('2026-12-24',nyc)&&litUp('1960-01-03',nyc)&&litUp('2026-12-24',tokyo))
 assert(!litUp('1940-12-24',nyc)&&!litUp('2026-02-01',nyc)&&!litUp('2026-12-28',tokyo))
}
console.log('years ok',wanted.join(' '))
