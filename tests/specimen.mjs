import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine,materials,object,pack} from '../dist/world.js'
import {buildSubject} from '../dist/subjects.js'
import {surface,slideLink,readSlide,specimenLabel,travelScale} from '../dist/matter.js'
import {depthPlate,describeDepth,minimumField} from '../dist/matter-depth.js'
import {sameLocation} from '../dist/continuum.js'

const base='https://example.org/LumenTrace/'
const hit=(t,k=0,id=-4)=>[id,1,.125,.25,.375,t,0,.5,1,k,0,0]
const sample=(type,t,k=0,more={})=>surface({type,seed:2468,...more},hit(t,k))
function check(m,material){
 const url=slideLink(m,base)
 assert.deepEqual(readSlide(url),m)
 assert.equal(m.seed,m.continuum.seed)
 assert.equal(m.material,material)
 assert.match(specimenLabel(m),/model|proxy/)
 const deep=structuredClone(m)
 travelScale(deep,100)
 assert.equal(depthPlate(deep).nm,minimumField)
 assert.deepEqual(depthPlate(readSlide(slideLink(deep,base))),depthPlate(deep))
 assert.equal(describeDepth(deep).Z,[6,6,14,8,6,79,24,26][material])
}
for(const [type,t,k,material] of [
 [7,31,0,0],[7,32,0,0],[7,32,85,4],[7,38,0,4],[7,39,0,0],
 [8,30,0,1],[9,34,0,0],[9,35,0,4],[9,36,0,4],[9,37,0,3],
 [6,7,96,2],[6,7,97,0],[6,9,82,2],[6,9,84,0],[6,9,86,1],[6,10,0,7],
 [6,11,0,2],[6,14,1,1],[6,20,0,2],[6,4,0,3],[6,9,126,0],
 [13,61,0,2],[10,38,0,1],[6,99,0,2]
])check(sample(type,t,k),material)
assert.equal(sample(6,9,87).mode,7)
check(sample(6,9,140,{field:'drop'}),2)
check(sample(6,9,144,{field:'drop'}),3)
check(surface({type:10,seed:2468},hit(-1,0,-1)),3)
const liquids=new Set()
for(const fluid of [0,1,2,3]){
 const drop=sample(13,62,0,{fluid})
 check(drop,3)
 liquids.add(drop.seed)
 if(fluid)assert.match(specimenLabel(drop),/proxy/)
}
assert.equal(liquids.size,4)
const silk=hit(38)
silk[10]=.43; silk[11]=.55
const cloth={type:10,seed:2468},first=surface(cloth,silk)
silk[2]+=1;silk[3]-=.4
const second=surface({...cloth,time:4},silk)
assert(sameLocation(first.continuum,second.continuum))
silk[10]+=.01
assert(!sameLocation(first.continuum,surface(cloth,silk).continuum))

// Coincident props still have distinct identities, including at a tile
// change. Neither authors' text nor local upload IDs can be recovered.
const district={type:6,key:'demo',seed:8322,objects:[0,1].map(()=>({form:4,text:'KEEP PRIVATE',material:'Gold'}))}
const a=surface(district,hit(19,0,0))
const b=surface(district,hit(19,0,1))
const moved=hit(19,0,0)
moved[2]-=192
assert.deepEqual(surface({...district,ox:192},moved),a)
assert(!sameLocation(a.continuum,b.continuum))
assert(!JSON.stringify(a.continuum).includes('KEEP PRIVATE'))
const url=new URL(slideLink(a,base))
for(const bad of ['__proto__','constructor','bark','chrome','<script>']){
 url.searchParams.set('specimen',bad)
 assert.equal(readSlide(url),null)
}
url.searchParams.set('specimen','gold')
url.searchParams.append('specimen','gold')
assert.equal(readSlide(url),null)
assert.equal(specimenLabel(readSlide(base+'?slide=2&material=5')),'Representative model')

// Pick the same point on a studio ball with every built-in finish.
// The typed array from the camera is also the contract for video.
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const table={...generate(0),target:[0,.5,0],yaw:0,pitch:0}
const ids=new Set()
for(const finish of Object.keys(materials)){
 table.objects=[object(0,.5,0,.14,0,finish)]
 lens.set(pack(table))
 const pick=lens.pick(120,65,240,130)
 assert.equal(pick[0],0)
 const m=surface(table,pick)
 check(m,finish==='Gold'?5:finish==='Chrome'?6:2)
 ids.add(m.seed)
}
assert.equal(ids.size,Object.keys(materials).length)
const dress=generate(10,14032)
const mesh=buildSubject(dress)
lens.upload(mesh.static,mesh.dynamic)
lens.set(pack(dress))
let found=false
for(let y=15;y<130&&!found;y+=5)for(let x=10;x<240&&!found;x+=5){
 const h=lens.pick(x,y,240,130)
 if(h[5]!==38)continue
 found=true
 assert(h[10]>0&&h[10]<1&&h[11]>0&&h[11]<1)
 check(surface(dress,h),1)
}
assert(found)
console.log('Studio finishes, silk UVs, linked materials, authored objects, liquid proxies, seeds and deep share round trips passed.')
