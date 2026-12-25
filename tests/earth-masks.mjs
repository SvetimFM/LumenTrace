// Guard the exact byte layout shared by the walking sampler and the atmospheric query.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {unpackMasks,maskBytes,landAt,earthMasks,coasts,coastalLand} from '../dist/earth-coast.js'
import {globeLand} from '../optics/earth-masks.js'
import {landCover} from './survey-fixture.mjs'
import {installPlanet} from '../dist/earth-film.js'

const bytes=earthMasks()
assert.equal(createHash('sha256').update(bytes).digest('hex'),'7f26742fc080b6e6ce72d6dbdb1262d169ae2b24f17beeaec545b221bc8d2bd2')
assert(bytes.length<200000)
assert.throws(()=>unpackMasks(bytes.subarray(0,-1)),/Earth masks/)
assert.throws(()=>unpackMasks(Uint8Array.of(128)),/Earth masks/)
assert.throws(()=>unpackMasks(Uint8Array.of(127,1,2)),/Earth masks/)
assert.throws(()=>unpackMasks(Buffer.concat([bytes,Buffer.from([129,0])])),/Earth masks/)
const atlas=unpackMasks(bytes)
assert.equal(atlas.length,maskBytes)
// The coast of the globe is that of the land that ships, all around the Earth.
{
 const land=await globeLand(landCover);let off=0
 for(let i=0;i<land.length;i++)off+=(atlas[i>>3]>>(i&7)&1)!==land[i]>>7
 assert.equal(off,0,off+' cells of the globe have another coast than the land')
}
// Polygons that cross the date line once filled whole rows: the land and the sea between 65°
// and 69° N were swapped, a line of land ran around the Earth at 16.9° S, and Antarctica
// had no middle.
for(const [name,lat,lon,land] of [['Lapland',67.5,27,1],['Vorkuta',67.5,64,1],['Chukotka',67.5,-178,1],['Norwegian Sea',67,3,0],['Denmark Strait',67.2,-26,0],['Pacific',-16.88,-150,0],
 ['Atlantic',-16.88,-20,0],['Vanua Levu',-16.6,179.2,1],['South Pole',-89.9,45,1],['Ross Ice Shelf',-81,-175,1],['North Pole',89.9,0,0],['Wrangel Island',71.2,-179.5,1],['Lake Superior',47.7,-87.5,0],['Lake Victoria',-1,33,0]])
 assert.equal(landAt(atlas,lat,lon),!!land,name)
for(const [lat,lon,land] of [[48.8,2.3,true],[0,0,false],[44,-121,true],[44,-127,false],
 [47.6077,-122.3427,true],[47.625,-122.26,false],[71.1,4,false]]){
 assert.equal(landAt(atlas,lat,lon),land)
}
// Install at a nonzero offset and ensure adjacent heap regions survive.
const offset=64,size=maskBytes+512*512*4,heap=new Uint8Array(size+2*offset).fill(17)
installPlanet({memory:heap,portrait:()=>offset},bytes)
assert.deepEqual(heap.subarray(offset,offset+maskBytes),atlas)
assert(heap.subarray(0,offset).every(v=>v===17)&&heap.subarray(offset+size).every(v=>v===17))
// The original 512², six-octave cloud texture must remain byte-identical. Its fourth
// channel is how land varies (tests/land-grain.mjs): neutral on average.
const noise=heap.subarray(offset+maskBytes,offset+size),channel=keep=>noise.filter((_,i)=>keep(i%4)),digest=a=>createHash('sha256').update(a).digest('hex')
assert.equal(digest(channel(c=>c<3)),'b11c0e7b6989fa3bce02cec00d56ae24915db10146e5f88e26dde2f5205e275d')
const land=channel(c=>c===3)
assert.equal(digest(land),'b4690df07a0f7d5defaedfcb50aa5c4b41467db058b2d1ad26aa92319036d0c4')
assert(Math.abs(land.reduce((a,b)=>a+b)/land.length/255-.5)<.005)
globalThis.fetch=()=>{throw Error('A ray may not request a map or an Earth download.')}
const [first,second]=await Promise.all([coasts(),coasts()])
assert.equal(first,second)
assert.equal(await coastalLand(47.625,-122.26),false)
assert.equal(first,bytes,'World and flight must use a single atlas')
console.log('Packed Earth masks, Arctic seam, coastal sampling, cloud texture, bounds and warm reuse passed.')
