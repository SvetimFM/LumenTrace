// The table of what is usual where the map is silent. It is data that anyone
// may extend, and a wrong word in it would only show in one corner of the
// world. So every word is looked up here.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {cultures,cultureAt,facades,styles,curved,storeys,keepsLeft,towers,frames} from '../dist/cultures.js'
import {substanceId,styleId} from '../dist/substance.js'
import {usual,floors} from '../dist/pavement.js'
import {countries,countryOf} from '../dist/things.js'
import {zone} from '../dist/mapdata.js'
import {kindOf,facadeOf} from '../dist/facts.js'
import {programs,programId,programOf,tradeProgram} from '../dist/rooms.js'

const names=new Set(cultures.map(c=>c.name)),kinds=new Set('house flats shop office hotel civic church station industry parking palace any hut'.split(' '))
const shapes=new Set('flat gabled hipped mansard skillion gambrel half-hipped pyramidal dome round saltbox'.split(' '))
let looks=0
function read(text,where,roof,whole=true){
 let sum=0
 for(const row of text.split(',')){
   let words=row.trim().split(/\s+/)
   if(roof){assert(shapes.has(words[0]),`${where}: no roof is called ${words[0]}`);sum+=+words[1];assert(+words[1]>0,where);words=words.slice(2);assert(words.length,`${where}: ${row} lacks a cover`)}
   else{assert(+words[1]>0,`${where}: ${row} has no weight`);sum+=+words[1];assert.notEqual(substanceId(words[0]),undefined,`${where}: nothing is made of ${words[0]}`);words=words.slice(2)}
   for(const w of words)if(!/^[0-9a-f]{6}$/.test(w))assert(roof&&substanceId(w)!==undefined,`${where}: ${w} is neither a colour nor a substance`)
   looks++
 }
 assert(!whole||sum>=60&&sum<=140,`${where}: the weights add up to ${sum}`)
}
assert.equal(names.size,cultures.length,'every culture has a name of its own')
for(const [name,text] of Object.entries(towers)){assert(name==='*'||names.has(name),name+' is no culture');read(text,'towers of '+name,false)}
assert(towers['*']);read(frames,'frames',false)
cultures.forEach((c,i)=>{
 const [s,w,n,e]=c.box;assert(s<n&&w<e,c.name)
 for(const [k,text] of Object.entries(c.walls)){assert(kinds.has(k),`${c.name}: no kind ${k}`);read(text,c.name+' '+k)}
 for(const [k,text] of Object.entries(c.roofs)){assert(kinds.has(k),`${c.name}: no kind ${k}`);read(text,c.name+' roof '+k,true)}
 assert(c.walls.any&&c.roofs.any,c.name+' covers any building')
 assert(c.year>=1500&&c.year<=2030,c.name)
 for(const k of kinds){const [rise,few,many]=storeys(c,k);assert(rise>=2.4&&rise<=7&&few>=1&&many>=few,`${c.name}: storeys of ${k}`)}
 // A row that lies behind a larger one would never be read.
 let found=false
 for(let a=0;a<=40&&!found;a++)for(let b=0;b<=40&&!found;b++)found=cultureAt(s+(n-s)*(a+.5)/41,w+(e-w)*(b+.5)/41)===c
 assert(found,`no place on Earth is in the row ${c.name}, number ${i}`)
})
read(curved,'curved',true,false)

// Whoever names a row must know its name.
const listed=new Set(styles)
for(const [style,places,kindsOf,,,,,made,pitch] of facades){
 assert(listed.has(style)&&styleId(style)===styles.indexOf(style),`no facade is called ${style}`)
 if(places!=='*')for(const p of places.split('|'))assert(names.has(p),`${style}: no place is called ${p}`)
 if(kindsOf!=='*')for(const k of kindsOf.split(' '))assert(kinds.has(k),`${style}: no kind ${k}`)
 if(made!=='*')for(const m of made.split(' '))assert.notEqual(substanceId(m),undefined,`${style}: nothing is made of ${m}`)
 assert(pitch>=1.2&&pitch<4)
}
for(const table of [usual,floors])for(const name of Object.keys(table))assert(name==='*'||names.has(name),`no place is called ${name}`)
for(const [country,is] of Object.entries(countries))assert(cultures.some(c=>is.test(c.name)),country)

// A room is a row in two tables with one number: which words of the map lead to
// it, dist/rooms.js, and what the kernels draw in it, optics/facade.py. Its
// number is written into walls, so the names are frozen there (walls test).
const drawn=JSON.parse(execFileSync(process.env.PYTHON||'python3',['-B','-c',"import json,sys\nsys.path.insert(0,'optics')\nimport facade\nprint(json.dumps([r[0] for r in facade.rooms]))"],{encoding:'utf8'}))
assert.deepEqual(programs.map(p=>p.name),drawn,'both tables have the same rooms');assert(programs.length<=64)
for(const p of programs)assert(p.lit>=0&&p.lit<=1&&programId(p.name)===p.id,p.name)
const heard=new Map()
for(const [,name,text] of readFileSync('dist/rooms.js','utf8').matchAll(/^ \['([\w-]+)',[\d.]+,'([^']*)'\]/gm))for(const w of text.split(' '))if(w){
 assert(!heard.has(w),`${w} leads to ${heard.get(w)} and to ${name}`);heard.set(w,name)
}
assert(heard.size>150)
for(const [trade,room] of [['sports','clothes'],['bakery','bakery'],['cafe','cafe'],['never_heard_of','shop'],[undefined,'living']])assert.equal(tradeProgram(trade).name,room,'the room of '+trade)
for(const [use,kind,room] of [['sports','civic','gym'],['office','office','office'],['never_heard_of','flats','living'],[undefined,undefined,'living']])assert.equal(programOf(use,kind).name,room,'the room of '+use)

// Where some well known places end up, and on which side they drive.
const places=[['Tokyo',35.66,139.7,1,'jp'],['Venice',45.438,12.335,0,'it'],['Paris',48.874,2.295,0,'fr'],['London',51.5,-.12,1,'uk'],['New York',40.757,-73.986,0,'us'],
 ['Seattle',47.61,-122.34,0,'us'],['San Francisco',37.795,-122.394,0,'us'],['Hong Kong and Macau',22.282,114.158,1,''],['Singapore',1.283,103.851,1,''],['Japan',35.003,135.775,1,'jp'],
 ['British Isles',55.95,-3.19,1,'uk'],['British Isles',53.345,-6.264,1,'uk'],['Nordic countries',59.325,18.071,0,''],['Holland',52.373,4.893,0,''],['France and the Low Countries',45.764,4.836,0,'fr'],
 ['Greek islands',36.462,25.375,0,''],['Greece',37.976,23.726,0,''],['Italy',41.899,12.477,0,'it'],['Italy',45.464,9.19,0,'it'],['Spain and Portugal',38.711,-9.139,0,''],['Morocco',31.626,-7.989,0,''],
 ['Turkey',41.009,28.974,0,''],['Alps',47.562,13.649,0,''],['Bohemia and Moravia',50.087,14.421,0,''],['Central Europe',52.52,13.405,0,''],['Gulf cities',25.197,55.274,0,''],
 ['Middle East and North Africa',30.046,31.262,0,''],['South Asia',18.922,72.834,1,''],['South East Asia',13.745,100.534,1,''],['China and Korea',31.24,121.49,0,''],['Africa',-1.284,36.823,1,''],
 ['Caribbean',23.137,-82.352,0,''],['Northern and eastern United States and Canada',41.882,-87.63,0,'us'],['Western and southern North America',34.05,-118.24,0,'us'],['Brazil',-22.971,-43.182,0,''],
 ['Latin America',-34.604,-58.382,0,''],['Australia and New Zealand',-33.857,151.215,1,''],['Australia and New Zealand',-36.848,174.763,1,''],
 // Regions of their own, which had been lent the look of a larger one.
 ['Iceland and the Faroes',64.14,-21.9,0,''],['Greenland',64.18,-51.7,0,''],['Baltic countries',59.44,24.75,0,''],['Balkans and Carpathians',43.86,18.41,0,''],['Caucasus',43.04,42.73,0,''],
 ['Caspian coast of Iran',37.15,48.99,0,''],['Central Asia',39.65,66.96,0,''],['Afghanistan and its mountains',34.5,69.2,0,''],['Mongolia',47.2,102.8,0,''],['Tibet and Ladakh',34.15,77.58,1,''],
 ['Himalaya',27.7,85.3,1,''],['Yemen',15.35,44.2,0,''],['Ethiopian highlands',12.03,39.05,0,''],['South west India and Sri Lanka',6.93,79.85,1,''],['Bengal and Assam',23.8,90.4,1,''],
 ['Vietnam',21.03,105.85,0,''],['Indonesia and Malaysia',-8.51,115.26,1,''],['Madagascar',-18.9,47.5,0,''],['Southern Africa',-33.92,18.42,1,''],['Islands of the Indian Ocean',-20.16,57.5,1,''],
 ['Mexico and Guatemala',17.06,-96.72,0,''],['Andes',-13.53,-71.97,0,''],['Chile and Patagonia',-33.45,-70.67,0,''],['North of Argentina, Uruguay and Paraguay',-26.07,-65.98,0,''],
 ['The Guianas',5.85,-55.2,1,''],['Pacific islands',-17.8,177.9,1,''],['Spain and Portugal',28.1,-15.4,0,'']]
for(const [name,lat,lon,left,country] of places){
 const c=cultureAt(lat,lon);assert.equal(c.name,name,`${lat}, ${lon}`)
 assert.equal(keepsLeft(zone(lat,lon),c),!!left,`the side of the road in ${name} (${zone(lat,lon)})`)
 assert.equal(countryOf(c),country,`the street furniture of ${name}`)
 // Something is always drawn, whatever a house is and whatever it is made of.
 for(const use of ['house','apartments','retail','office','church','industrial',undefined])for(const floors of [1,4,30]){
   const f={use,floors,material:substanceId('plaster-smooth')},made=facadeOf(f,c)
   assert(made.style>=0&&made.kind===kindOf(f))
 }
}
assert.equal(keepsLeft(undefined),false)
// Every house has a front: of 163 floors, of 260 that somebody made out of 828 metres, and one of
// which nobody knows the floors or the year.
for(const [lat,lon] of [[25.197,55.274],[48.86,2.35],[35.6,139.7],[40.7,-74],[0,30]])for(const use of ['house','office','shop','religious',undefined])
 for(const floors of [undefined,NaN,0,1,9,163,260,900])for(const year of [undefined,NaN,1500,1950,2030])assert(facadeOf({use,floors,year},cultureAt(lat,lon)).pitch>0,`no front for ${floors} floors of ${year}`)
console.log(`cultures: ${cultures.length} rows with ${looks} looks, ${facades.length} facades, ${places.length} places where they belong`)
