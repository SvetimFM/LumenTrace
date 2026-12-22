// Resolve the same edited surface from both sides of an instance boundary.
// The two ray generators use different origins. A point in a planting
// is attached to the original district object's rest frame.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView} from './seattle.mjs'
import {engine,object} from '../dist/world.js'
import {frameBasis,toDistrict,districtVector} from '../dist/spatial.js'
import {addressHit,resolveSite,siteBasis} from '../dist/surface-site.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,selection,setField,refreshAnchor} from '../dist/inspection.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {identify} from '../dist/entity.js'

const {g,study,frame,city}=waterfrontView({focus:.65,lens:50})
const [forward,right]=frameBasis(g)
const pos=g.target.map((v,i)=>v+.31*forward[i]+.057*right[i])
g.objects=[object(...pos,.043,0,'Gold',.31)]
identify(g);Object.assign(study.surround.ground,{objects:structuredClone(g.objects),nextEntity:g.nextEntity})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const gate={x:492,y:171,w:640,h:360}
function expose(s){
 const {geometry,dynamic,params}=sceneFrame(s,{city,side:640,aspect:16/9})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const {x,y,w,h}=gate,hit=lens.pick(x,y,w,h)
 assert.equal(lens.pixels[12],-1)
 hit.district=true
 const site=addressHit(s,hit)
 return {hit,site,params}
}
const views=[g,study].map(expose)
console.log(views.map(({hit,site})=>[hit[0],hit[5],site.id,site.finish]))
assert.equal(views[0].hit[0],0)
assert.equal(views[1].hit[0],0)
const [a,b]=views.map(v=>v.site)
assert.equal(a.id,b.id)
assert.equal(b.finish,'Gold')
assert.equal(a.material,b.material)
const close=(p,q,tol=1e-7)=>assert(Math.hypot(...p.map((v,i)=>v-q[i]))<tol,[p,q].join(' / '))
const frames=[g,study]
for(const [i,s] of frames.entries())assert(startDetail(s,selection(views[i].hit),undefined,gate))
const poses=[structuredClone(g),structuredClone(study)]
for(const x of [pos[0],pos[0]+.073,pos[0]]){
 g.objects[0].x=study.surround.ground.objects[0].x=x
 for(const s of frames)refreshAnchor(s)
 close(resolveSite(g,a),toDistrict(resolveSite(study,b),frame))
 const basis=siteBasis(study,b)
 for(const key of ['n','a','b'])close(siteBasis(g,a)[key],districtVector(basis[key],frame.heading))
 for(const width of [.001,32e-6,1.2e-8,6.5e-16]){
   const films=frames.map((s,i)=>{
     setField(s,width)
     const {geometry,dynamic,params}=sceneFrame(s,{city,side:640,aspect:16/9})
     assert.equal(params[1393],0)
     const href=linkTo(s,'https://example.test/')
     assert(href)
     const fresh=structuredClone(poses[i]);delete fresh.inspect
     const copy=restoreLink(fresh,new URL(href).hash)
     assert.equal(copy.inspect?.site?.id,a.id)
     close(copy.inspect.point,s.inspect.point,1.e-6)
     lens.upload(geometry,dynamic,atlas);lens.set(params)
     return lens.batch(64,36,0,36,0,4)
   })
   const error=films[0].reduce((v,x,j)=>v+Math.abs(x-films[1][j]),0)/films[0].length/4
   assert(error<.002,width+' m '+error)
 }
}
console.log('Gold prop in linked district and garden, transforms, links and film agree.')
