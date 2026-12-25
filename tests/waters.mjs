// The water of a map has the colour and the clarity that were measured. The
// table is computed here a second time from the spectra, the choice is checked
// at places that one can visit, and the kernel is asked what it shows.
// How deep one sees is solved on paper in water-transport.mjs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {integrate,table,constants,spectra} from './colour-fixture.mjs'
import {measured,typical} from '../dist/water-table.js'
import {waterAt,waterWords,watersOf} from '../dist/waters.js'
import {attach,buildCity,places,street} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {airSlots} from '../dist/air.js'
import {engine} from '../dist/world.js'
import {tint} from '../dist/solids.js'

const close=(a,b,e,what='')=>assert(Math.abs(a-b)<=e,what+' '+a+' is not '+b)
const middle=v=>{v=[...v].sort((a,b)=>a-b);const n=v.length;return n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2}
const waters=table('waters.csv').map(([kind,name,lat,lon,visits,secchi,load,humus,...v])=>({kind,name,lat:+lat,lon:+lon,visits:+visits,
 secchi:secchi===''?null:+secchi,load:load===''?null:+load,humus:humus===''?null:+humus,v:v.map(x=>+x/1e5)}))
assert(waters.length>300&&waters.every(w=>w.v.length===41&&w.visits>2&&w.v.every(x=>x>-.01&&x<.4)))
const colour=v=>integrate(v).map(c=>Math.max(.0004,c))
const same=(a,b,what)=>a.slice(0,3).forEach((c,i)=>close(c,b[i],.006*b[i]+5e-5,what))
const has=(v,a,b)=>v!==null&&v>=a&&v<b
for(const [kind,list] of Object.entries({
 ...Object.fromEntries(['lake','river','estuary','coast'].map(k=>[k,waters.filter(w=>w.kind===k)])),
 silty:waters.filter(w=>/river|estuary/.test(w.kind)&&has(w.load,60,140)),
 lagoon:waters.filter(w=>/estuary|coast/.test(w.kind)&&has(w.load,8,30)&&has(w.humus,0,.4))})){
 assert(list.length>7,kind)
 same(typical[kind],colour(list[0].v.map((_,i)=>middle(list.map(w=>w.v[i])))),kind)
 const clear=middle(list.filter(w=>w.secchi!==null).map(w=>w.secchi))
 close(typical[kind][3],clear,.06*clear,kind)
}
// A basin of clear water. Add up the light bounce by bounce: down through the
// water, off the floor, up, and partly back down from below the surface.
const k=constants.get('water:k')
for(const [name,depth,floor] of [['pool',1.5,'usgs:Lead_White_GDS796'],['fountain',.4,'slum:C008']]){
 same(typical[name],colour(k.map((k,i)=>{
   const pass=Math.exp(-4*Math.PI*k/((380+10*i)*1e-9)*2.4*depth)*spectra.get(floor).v[i]
   let out=0,beam=.52*pass
   for(let n=0;n<60;n++){out+=beam;beam*=.48*pass}
   return out
 })),name)
}
// Every measured water is in the table, in its own place.
assert.equal(Object.values(measured).flat().length,waters.length)
for(const w of waters){
 const own=colour(w.v)
 assert(measured[w.kind].some(p=>Math.hypot(p[0]-w.lat,p[1]-w.lon)<.0051&&own.every((c,i)=>Math.abs(p[2+i]-c)<.006*c+5e-5)),w.name)
}

// What one sees at places that everybody knows. Blue is under a third of the
// green in a river that carries silt, and never the strongest colour in a city.
const at={thames:[51.5,-.12],hudson:[40.76,-74.01],seine:[48.86,2.29],lagoon:[45.434,12.34],sound:[47.605,-122.345],shibuya:[35.66,139.7],
 baikal:[53.5,108],sahara:[24,10]}
const look=(name,[lat,lon],size)=>waterAt(name,{lat,lon},size)
assert.equal(look('river',at.thames).kind,'silty')
assert.equal(look('river',at.hudson).kind,'estuary')
assert.equal(look('river',at.lagoon).kind,'lagoon');assert.equal(look('lake',at.lagoon,3000).kind,'lagoon')
assert.equal(look('river',at.seine).kind,'river');assert.equal(look('ocean',at.sound).kind,'coast')
const [r,g,b]=look('river',at.thames).rgb;assert(r>g&&g>2*b,'the Thames is brown')
const [R,G,B]=look('river',at.lagoon).rgb;assert(G>R&&G>B,'a canal of Venice is green')
for(const p of Object.values(at))for(const name of ['river','canal','stream','lake','pond','ocean']){
 const {rgb,clear}=look(name,p),[r,g,b]=rgb
 assert(rgb.every(c=>c>0&&c<.25)&&clear>.1&&clear<40,name)
 assert(b<=1.25*Math.max(r,g),name+' is no swimming pool: '+rgb)
}
assert(look('swimming_pool',at.shibuya).rgb.every((c,i,a)=>c>=a[0]))
// A pond beside a measured lake is a pond. One walks from a measured water to
// the next without an edge.
{
 const lake=measured.lake.find(p=>p[5]>0&&!measured.lake.some(q=>q!==p&&Math.hypot(q[0]-p[0],q[1]-p[1])<.3)),spot=[lake[0],lake[1]]
 const there=look('lake',spot,5000)
 there.rgb.forEach((c,i)=>close(c,lake[2+i],.001*lake[2+i],'at the lake'));close(there.clear,lake[5],.01*lake[5])
 assert.deepEqual(look('lake',spot,300).rgb,typical.lake.slice(0,3))
 for(const [name,kind] of [['lake','lake'],['ocean','coast'],['river','river']])for(const p of measured[kind].slice(0,40)){
   let last=null
   for(let d=-2;d<2;d+=.0005){
     const {rgb}=look(name,[p[0]+d,p[1]+.01],5000)
     if(last)rgb.forEach((c,i)=>close(c,last[i],.004,name+' beside '+p.slice(0,2)))
     last=rgb
   }
 }
}

// The map hands it to the kernel, triangle by triangle.
const solids=(A,type)=>{const out=[];for(let i=A[1];i+16<=A.length;i+=16)if(A[i+3]===type)out.push(A.subarray(i,i+16));return out}
for(const key of ['london','venice','seattle','tokyo','nyc','paris']){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,key,'2026-06-14',14),city=buildCity(s),words=watersOf(places.get(key)),pairs=new Set()
 for(const q of solids(city.static,4)){assert(q[9]>=1&&q[11]>0,key+' has unnamed water');pairs.add(q[9]+' '+q[11])}
 for(const [ink,loss] of Object.values(words))pairs.delete(Math.fround(ink)+' '+Math.fround(loss))
 const [ink,loss]=waterWords('fountain');pairs.delete(Math.fround(ink)+' '+Math.fround(loss))
 assert.equal(pairs.size,0,key)
 // The globe goes on with the sea of the place.
 const {params}=sceneFrame(s,{city,aspect:1.5,quick:true})
 waterAt('ocean',s).rgb.forEach((c,i)=>assert.equal(params[airSlots+4+i],Math.fround(c)))
}

// A camera straight above a basin sees sky that the surface mirrors, and the
// light that comes out of the water. Against the same basin in black and in
// white only the second is left, and it is the colour of the water.
const patch=[-12,-12,12,-12,12,12,-12,12]
attach('basin',{lat:51.5,lon:-.12,roads:[],buildings:[],green:[['grass',patch]],water:[['river',patch]]})
const eye={...street('basin','Basin','2026-06-14',13,0,false),target:[0,1.004,0],distance:0,pitch:Math.PI/2,yaw:0,optic:0,lens:2000,stop:512,
 focus:2,shutter:0,time:.73,people:0,traffic:0,wildlife:0,seed:8322,weather:0,wind:0,waves:0,rain:0,bounces:1}
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))),city=buildCity(eye),own=Float32Array.from(city.static)
 const shot=ink=>{
   const A=Float32Array.from(own)
   if(ink)for(const q of solids(A,4))q[9]=ink
   const f=sceneFrame(eye,{city:{...city,static:A},side:8,aspect:1,bounces:1}),out=[0,0,0]
   lens.upload(f.geometry,f.dynamic);lens.set(f.params)
   lens.batch(8,8,0,8,0,256).forEach((v,i)=>out[i%3]+=v)
   return out
 }
 const real=shot(),black=shot(tint([0,0,0])),white=shot(tint([1,1,1]))
 look('river',at.thames).rgb.forEach((c,i)=>{
   const got=(real[i]-black[i])/(white[i]-black[i])
   close(got,c,.02*c+.0008,name+' shows channel '+i)
 })
}
console.log('The water passed: '+waters.length+' measured waters, '+Object.keys(typical).length+' kinds, six cities and both kernels.')
