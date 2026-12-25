// Everlasting snow begins where it does: not in Lhasa, La Paz, Leh or Kabul, but still on the
// mountains over Zermatt, Geiranger and Mount Fuji. Colours as the globe's map has them (red,
// green, blue of the land within nine kilometres), lines of wet mountains as in reliefAt().
import assert from 'node:assert/strict'
import {mappedBiome,snowLine} from '../dist/pin-terrain.js'
import {seasonalRelief} from '../dist/relief.js'
const wet=lat=>Math.max(1050,Math.min(4800,4400-Math.abs(lat)*43))
const town=(lat,lon,base)=>({lat,lon,roads:[[8,[0,0,9,9]]],buildings:[[9,[0,0,9,0,9,9,0,9],0,1]],green:[],water:[],relief:{base,snow:wet(lat),kind:0}})
// Towns on high dry land, with the snow of a glacier's edge at least a kilometre over them.
for(const [name,lat,lon,base,colour] of [['Lhasa',29.654,91.117,3650,[.16,.12,.07]],['La Paz',-16.5,-68.15,3640,[.13,.09,.06]],['Uyuni',-20.46,-66.83,3660,[.24,.17,.12]],['Leh',34.16,77.58,3500,[.25,.20,.15]],['Kabul',34.53,69.17,1790,[.25,.17,.11]],['Denver',39.74,-104.99,1609,[.13,.10,.06]]]){
 const g=town(lat,lon,base);await mappedBiome(g,colour)
 for(const date of ['2026-01-15','2026-04-15','2026-07-15','2026-12-25']){const {snow}=seasonalRelief(g.relief,date,lat);assert(snow>base+800,`${name} at ${base} m has snow from ${snow.toFixed()} m on ${date}`)}
}
// Wetter mountains keep their line, in summer and in winter.
for(const [name,lat,colour] of [['Zermatt',46.02,[.16,.15,.11]],['Geiranger',62.1,[.09,.09,.06]],['Fuji',35.36,[.07,.065,.04]],['Queenstown',-45.03,[.13,.14,.11]]])
 assert.equal(snowLine(wet(lat),lat,colour),wet(lat),name)
assert.equal(snowLine(wet(80),80,[.3,.2,.1]),wet(80))
assert.equal(snowLine(wet(30),30,null),wet(30))
// Whoever comes by a link is faster than the map of the globe. The job goes to the worker at once,
// without a promise in it, and the colour of the land follows as soon as it is known.
{
 const posts=[],saved=[globalThis.Worker,globalThis.OffscreenCanvas,globalThis.createImageBitmap,globalThis.fetch]
 globalThis.OffscreenCanvas=class{};globalThis.createImageBitmap=globalThis.fetch=()=>new Promise(()=>{})
 globalThis.Worker=class{postMessage(m){structuredClone(m);posts.push(m)}}
 const {resolvePin}=await import('../dist/stream.js?pins'),{installSurvey,packSurvey}=await import('../dist/earth-survey.js'),settle=()=>new Promise(done=>setTimeout(done,20))
 resolvePin(29.654,91.117).catch(()=>{});await settle()
 assert.equal(posts.length,1);assert.equal(posts[0].job.kind,'map');assert(posts[0].job.awaits&&!('later' in posts[0].job),'the worker does not know that a colour will follow')
 const fill=(...c)=>{const a=new Uint8ClampedArray(4*2048*1024);for(let i=0;i<a.length;i++)a[i]=c[i%4];return a}
 installSurvey(packSurvey(2048,fill(102,88,68,0),k=>fill(...Array(4).fill(k===2||k===3?128:0))))
 resolvePin(46.02,7.75).catch(()=>{});await settle()
 const known=posts.find(m=>m.job?.lat===46.02).job;assert(!known.awaits&&Math.abs(known.colour[0]-.16)<.01,'a colour that is known is not sent with the job')
 ;[globalThis.Worker,globalThis.OffscreenCanvas,globalThis.createImageBitmap,globalThis.fetch]=saved;installSurvey(null)
}
// The worker makes the map with that colour, and does not wait for it for ever.
{
 // A tile with one layer and nothing in it: name "water", version 2.
 const empty=Uint8Array.of(0x1a,9,0x0a,5,...Buffer.from('water'),0x78,2)
 const answers=[],saved=globalThis.fetch;globalThis.self={};globalThis.postMessage=m=>answers.push(m)
 globalThis.fetch=async url=>{const u=String(url);return u.endsWith('/planet')?new Response(JSON.stringify({tiles:['https://tiles.openfreemap.org/{z}/{x}/{y}.pbf']})):u.endsWith('.pbf')?new Response(empty):new Response('',{status:404})}
 await import('../dist/district-worker.js')
 const until=async n=>{for(let i=0;i<200&&answers.length<n;i++)await new Promise(done=>setTimeout(done,20));return answers.at(-1)}
 self.onmessage({data:{id:1,job:{kind:'map',lat:29.654,lon:91.117,relief:true,awaits:true}}});await new Promise(done=>setTimeout(done,60));assert.equal(answers.length,0,'it does not wait for the colour: '+answers[0]?.error)
 self.onmessage({data:{id:1,colour:[.16,.12,.07]}});const dry=await until(1);assert.equal(dry.value?.biome,'arid',dry.error)
 self.onmessage({data:{id:2,job:{kind:'map',lat:29.654,lon:91.117,relief:true,awaits:true}}});const alone=await until(2);assert.equal(alone.id,2);assert.equal(alone.value?.biome,'forest','it waits for ever')
 globalThis.fetch=saved
}
console.log('snow line: high dry towns are bare, wetter mountains keep theirs, and a link knows how dry its land is')
