// What grows in a live town is what grows in that country: no birch on Santorini, no
// spruce in Hanoi, the eucalyptus of Cusco. And the next square says the same of a tree.
import assert from 'node:assert/strict'
import {tilesOf,box} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {invented,shifted} from '../dist/relief.js'
import {cultures} from '../dist/cultures.js'
import {nativeAt} from '../dist/native-trees.js'
import {genera} from '../dist/flora.js'

// Every word is a genus that the canopy can grow, everywhere on the earth.
for(let lat=-56;lat<72;lat+=2)for(let lon=-180;lon<180;lon+=3)for(const high of [0,3000]){
 const {words,much}=nativeAt(lat,lon,high),lists=words.split('|')
 assert(lists.length===2&&much>0&&much<=1,lat+' '+lon)
 for(const list of lists)list.split(' ').forEach((q,i)=>assert(i%2?+q>0:genera.has(q),q+' at '+lat+' '+lon))
}
assert(cultures.length>40)
// Which genera a country has, and which nobody has seen there (GBIF, Euforgen range maps).
const has=(at,yes,no)=>{const {words}=nativeAt(...at);for(const q of yes)assert(words.includes(q),`${q} grows at ${at}`);for(const q of no)assert(!words.includes(q),`${q} does not grow at ${at}`)}
has([36.46,25.37],['olea','tamarix'],['betula','picea','fagus'])
has([21.03,105.85],['cinnamomum'],['betula','picea','fagus','olea'])
has([-13.52,-71.97,3400],['eucalyptus'],['betula','fagus','olea'])
has([35.01,135.77],['cryptomeria','acer'],['olea','eucalyptus'])
has([60.17,24.94],['betula','picea'],['olea','cupressus','citrus'])
has([-33.87,151.2],['eucalyptus'],['betula','picea','fagus'])
has([-45.03,168.66],['fagus'],['eucalyptus'])
has([47.56,13.65],['picea','fagus'],['olea','eucalyptus'])
has([38.71,-9.14],['olea','pinus'],['picea','fagus'])

// A village with gardens and a wood. Its trees go by their genus, and stay where they were.
const town={building:[[{render_height:6},'area',box(20,20,5)]],transportation:[[{class:'minor'},'line',[-300,0,300,0]]],landuse:[[{class:'residential'},'area',box(0,0,120)]],landcover:[[{class:'wood'},'area',box(-120,120,90)]]}
const open=async(lat,lon)=>{
 const at=[lat,lon]
 return district({kind:'map',lat,lon,relief:true,coverSeed:5},(a,b,_,from)=>extract(a,b,tilesOf(at,town),from),async()=>invented('alpine',7))
}
const north=await open(47.05,8.3),south=await open(36.4618,25.3753),of=g=>new Set(g.trees.map(t=>t[9]).filter(Boolean))
assert(north.trees.length>60,north.trees.length+' trees')
assert(of(north).has('picea')&&of(north).has('fagus')&&!of(north).has('olea'))
assert(!of(south).has('picea')&&!of(south).has('betula')&&south.trees.length<north.trees.length*.75)
for(const g of [north,south])for(const t of g.trees)if(t[9]){const q=genera.get(t[9]);assert(t[4]===q.kind&&t[2]>=1.2&&t[2]<2.6*q.high,`a ${t[9]} of ${t[2]} m`)}
assert.deepEqual((await open(47.05,8.3)).trees,north.trees)
// In a dry country nothing grows between the houses by itself. But beside them somebody
// waters a tree: near a wall, not on the street, and the next square knows the same ones.
const dry=[24.09,32.9],village={...town,landcover:[],building:[-60,-20,20,60].flatMap(x=>[-24,24].map(z=>[{render_height:4},'area',box(x,z,5)]))}
const square=async ox=>{const [lat,lon]=shifted(...dry,ox,0);return district({kind:'map',lat,lon,ox,oz:0,origin:dry,relief:true,coverSeed:5},(a,b,_,from)=>extract(a,b,tilesOf(dry,village),from),async()=>invented('alpine',7))}
const [here,beside]=[await square(0),await square(192)],stands=g=>g.trees.filter(t=>t[9]&&t[9]!=='tamarix')
assert.equal(here.biome,'arid')
assert(stands(here).length>4,'A village in a dry country without a tree')
for(const [x,z,h,,,,,,,genus] of stands(here)){
 const wall=Math.min(...village.building.map(([,,p])=>p).flatMap(p=>{const xs=p.filter((_,i)=>i%2===0),zs=p.filter((_,i)=>i%2);return Math.hypot(Math.max(Math.min(...xs)-x,0,x-Math.max(...xs)),Math.max(Math.min(...zs)-z,0,z-Math.max(...zs)))}))
 assert(wall>2&&wall<7.2,`A tree ${wall.toFixed(1)} m from the nearest house`);assert(Math.abs(z)>2,'A tree on the street');assert(h>2&&h<1.1*genera.get(genus).high,`A ${genus} of ${h} m`)
}
const known=new Set(stands(beside).map(([x,z,,,,,,,,q])=>[(x+192).toFixed(2),z.toFixed(2),q].join()))
for(const [x,z,,,,,,,,q] of stands(here))if(x>-60)assert(known.has([x.toFixed(2),z.toFixed(2),q].join()),`The next square lacks the ${q} at ${x} ${z}`)
console.log('native trees: '+stands(here).length+' in a dry village, '+[...of(north)].join(' ')+' | '+[...of(south)].join(' '))
