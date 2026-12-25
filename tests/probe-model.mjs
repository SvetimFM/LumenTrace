// What the probes must leave alone. The Model switch keeps the coloured
// drawings to the last bit, and a scene in which nothing is tracked renders as
// it did before there were probes. The fingerprints of studios and deep drawings
// were taken in the commit before the probes arrived: with probe-fixture.mjs beside
// it, this file also runs there, where every deep view is a drawing. PRINT=1 lists
// what a tree renders. Take them again only when a picture was meant to change, and
// from a tree in which nothing else did. So it was for the four of the wing, when the
// last stop of a lens became a real pinhole: a few rays found another facet.
// And for the five of the bark, when trees got the girth that trees of their height have.
// Its place is the pixel 355 130 of a forest. On a thinner trunk that is another piece of
// bark, so the same drawing begins elsewhere. The slides and the wing kept theirs.
// The garden behind the rain glass (study 13) got the same new leaves as all shrubs: 51 of
// its 6144 pixels changed, and with the kernel of the commit before none did.
// Places under the sky have no fingerprint, because every new tree in Seattle would
// change it. There the frame itself must carry no word of a probe, and what a link
// brings back must be the same film.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {readPortrait} from '../dist/subjects.js'
import {forestProbe,inspectFrame} from './inspection-fixture.mjs'
import {placeAt,slideAt} from './probe-fixture.mjs'
import {waterfrontView} from './seattle.mjs'

readPortrait(read('dist/portrait.glb').buffer)
const atlas=read('dist/type.bin'),w=96,h=64,n=2
const kernels=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
// What packProbe() in dist/probe.js writes for a probe and never for a drawing.
const words=[1372,1373,1374,1375,1376,1377,1380,1381,1382,1383,1384,1385]
function film(camera,scene,city,name){
 const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:w/h,samples:n})
 assert(words.every(i=>params[i]===0),name+': the frame speaks of a probe')
 camera.upload(geometry,dynamic,atlas);camera.set(params)
 return createHash('sha256').update(Buffer.from(camera.batch(w,h,0,h,0,n).slice().buffer)).digest('hex').slice(0,16)
}
const url='https://example.org/'
const reopened=(scene,fresh)=>restoreLink(fresh,new URL(linkTo(scene,url)).hash)

const cases=[],open=new Set(['forest','street','street, shared','wing, shared 2e-6'])
// The six studio worlds, the flower, the face, the cloth and the wet pane.
for(const type of [0,1,2,3,4,5,7,8,9,10,13])cases.push(['study '+type,()=>({scene:generate(type,8322)})])
// A generated forest, a mapped street, and the street again from its link.
const forest=await forestProbe()
cases.push(['forest',()=>{const s=forest('Bark');return {scene:s,city:inspectFrame(kernels[0],atlas,s).city}}])
cases.push(['street',()=>{const {g,city}=waterfrontView();return {scene:g,city}}])
cases.push(['street, shared',()=>{const {g,city}=waterfrontView();return {scene:reopened(g,structuredClone(g)),city}}])
// The drawings, from the last light down to the quarks.
const widths=[1e-4,2e-5,2e-6,3e-7,1e-8,5e-10,1e-14,6.5e-16]
for(const name of ['bark','wing']){
 const at=await placeAt(name,kernels[0],atlas)
 for(const W of widths)cases.push([name+' '+W,()=>at(W,{view:'model'})])
 // Down to here a drawing shows the light of the place around it.
 for(const W of widths)if(W>1e-6)open.add(name+' '+W)
 // The link of a tracked place keeps the place and the view.
 if(name==='wing')cases.push(['wing, shared 2e-6',()=>{const {scene,city}=at(2e-6,{view:'model'});return {scene:reopened(scene,structuredClone(scene)),city}}])
}
for(const [kind,material] of [[5],[0],[2,2],[2,5]])for(const W of widths)
 cases.push(['slide '+kind+(material==null?'':' of '+material)+' '+W,()=>slideAt(kind,W,{material,view:'model',w,h})])

const frozen=JSON.parse(read('tests/probe-model.json','utf8'))
const films={};let changed=0
for(const [name,make] of cases){
 const {scene,city}=make(),[a,b]=kernels.map(k=>film(k,scene,city,name))
 films[name]=a
 if(process.env.PRINT){if(!open.has(name))console.log(JSON.stringify(name)+':"'+a+'",');continue}
 assert.equal(b,a,name+': the kernels differ')
 if(!open.has(name)&&a!==frozen[name]){changed++;console.log('changed:',name,a,'instead of',frozen[name])}
}
if(!process.env.PRINT){
 assert.equal(changed,0,changed+' films differ from those before the probes')
 assert.equal(cases.length-open.size,Object.keys(frozen).length)
 assert.equal(films['street, shared'],films.street,'the link of a street brings back another film')
 assert.equal(films['wing, shared 2e-6'],films['wing 0.000002'],'the link of a tracked wing brings back another film')
 console.log(`${cases.length} films without a probe are the same in both kernels, and ${cases.length-open.size} of them as they were before the probes, bit for bit.`)
}
