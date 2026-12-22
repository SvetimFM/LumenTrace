import {legacySlide} from './slide-fixture.mjs'
import {strict as assert} from 'node:assert'
import {universe,seattle,garden,beeWing,cell,position,surfaceAddress,sampleWorld,bindWorld,here,descend,encodeWorld,decodeWorld,revisit,sameLocation,waterfrontOffset,pier} from '../dist/continuum.js'
import {generate} from '../dist/world.js'
import {readSlide,slideLink,move} from '../dist/matter.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {generateField} from '../dist/field.js'
import {beePoint,seedBlooms} from '../dist/seasons.js'
import {buildSubject,subjectBase} from '../dist/subjects.js'
import {pollinatorPose} from '../dist/garden.js'
const base='https://example.test/lumen/'
const w=universe(71539,{date:'2028-02-29',hour:13.5,rain:.21,weather:.72,wind:.9,time:2.5})
const dock=seattle(w),plot=garden(dock),wing=beeWing(plot)
for(const place of [w,dock,plot,wing]){
 assert.deepEqual(decodeWorld(encodeWorld(place)),place)
 assert.equal(place.root,71539)
}
assert.deepEqual(beeWing(wing),wing)
assert.deepEqual(position(plot),cell(pier.anchor))
assert.notEqual(wing.seed,beeWing(plot,-1).seed)
assert.deepEqual(position(descend(plot,'slide',0,cell([1n,0n,-5n],4096))),
 [4096,((-160n<<4096n)+1n).toString(),(1n<<4096n).toString(),((-214n<<4096n)-5n).toString()])
assert.deepEqual(cell([2n,4n,-8n],27),cell([1n,2n,-4n],26))
assert.throws(()=>cell([1.1,0,0],60))
const parent=bindWorld({type:6,key:'estuary',field:'estuary',seed:31},descend(w,'world','estuary'))
const hit=(x,z)=>[-1,1,x,0,z,4,0,1,0,4]
const a=surfaceAddress(parent,hit(197,-2),4)
const b=surfaceAddress({...parent,ox:192,oz:-192},hit(5,190),4)
const c=surfaceAddress(parent,hit(197.01,-2),4)
assert.deepEqual(a,b)
assert(!sameLocation(a,c))
assert(sameLocation(a,{...a,time:90,rain:.1}))
const drop=q=>sampleWorld(parent,{mode:4,seed:q.seed,continuum:q})
assert.notEqual(drop(a).seed,drop(c).seed)
assert.deepEqual(drop(a),drop(b))
assert.equal(drop(a).root,w.root)
assert.deepEqual(generateField('drop',drop(a).seed),generateField('drop',drop(b).seed))
const m={...readSlide(base+'?slide=4&seed=47'),continuum:a}
move(m,1024)
assert.deepEqual(sampleWorld(parent,m),sampleWorld(parent,{...m,bits:48}))
move(m,0,0,0,.25,.3)
const deep=sampleWorld(parent,m)
assert.notEqual(deep.seed,sampleWorld(parent,{...m,x:0n,y:0n}).seed)
assert.deepEqual(deep,sampleWorld(parent,readSlide(slideLink(m,base))))
const scene=bindWorld(generate(7,plot.seed),plot)
const mesh=subjectBase(scene)
assert(mesh.butterfly.bee)
assert(!subjectBase(generate(7,plot.seed)).butterfly.bee)
for(let frame=0;frame<=972;frame+=17){
 scene.time=frame/90
 seedBlooms(scene,mesh)
 const bee=pollinatorPose(mesh,scene.blooms.points,scene.time)
 const offset=waterfrontOffset(bee),world=beePoint(scene)
 assert(Math.hypot(...offset.map((x,i)=>x+pier.anchor[i]-world[i]))<.0005)
}
assert(buildSubject(scene).dynamic.every(Number.isFinite))
const wingHit=[-1,1,-.03,.013,0,38,0,1,0,0]
const sample=legacySlide(scene,wingHit)
assert.equal(sample.mode,8)
assert.equal(legacySlide(generate(7),wingHit).mode,5)
sample.continuum=surfaceAddress(scene,wingHit,sample.mode)
sample.seed=sample.continuum.seed;sample.time=scene.time
assert.equal(sample.seed,wing.seed)
assert.deepEqual(readSlide(slideLink(sample,base)).continuum,sample.continuum)
const url=new URL(linkTo(scene,base))
const address=decodeWorld(url.searchParams.get('at'))
const copy=restoreLink(bindWorld(generate(7,+url.searchParams.get('seed')),address),url.hash)
assert(sameLocation(plot,here(copy)))
assert.equal(copy.blooms.steps,scene.blooms.steps)
assert.equal(copy.date,w.date)
assert.equal(copy.weather,w.weather)
const saved=bindWorld({objects:[{id:3}]},dock)
const back=revisit(saved,scene)
assert.equal(back.time,scene.time)
assert.deepEqual(back.objects,[{id:3}])
assert.equal(back.continuum.seed,dock.seed)
const invalid=[null,'f'.repeat(4000),'!',btoa('[1,0]'),btoa('[1,1,[],"2026-02-30",12,0,0,0,0]'),btoa('[1,1,[[1,3,1000000000,"0","1","3"]],"2026-01-01",12,0,0,0,0]')]
for(const bad of invalid)assert.equal(decodeWorld(bad),null)
console.log('World identity, 4096-bit offsets, two water samples, 1024-octave pan, seasonal handoff, wing ancestry, links and return trip passed.')
