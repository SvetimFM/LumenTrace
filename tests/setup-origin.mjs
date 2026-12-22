// Different starting views of the same chart must find one material
// and one edit log, even after decoding an older setup address.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {bindWorld,here,universe,descend,encodeWorld,decodeWorld,digest,sameLocation} from '../dist/continuum.js'
import {geometryID} from '../dist/streets.js'
import {addressHit} from '../dist/surface-site.js'
import {visitStore,edited,installEdits} from '../dist/world-edits.js'
import {mapleProbe} from './maple-fixture.mjs'
import {engine,object} from '../dist/world.js'
const room=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const {scene:s,hit}=mapleProbe(room,read('dist/type.bin'))(0)
delete s.inspect
const w=universe(s.seed,s),store=visitStore(1)
const direct=addressHit(s,hit),same=here(s)
const before=structuredClone(s)
s.objects.push({...object(2,1.1,3,.21,2,'Gold'),entity:931})
edited(before,s)
store.remember({scene:s},same)
store.remember({scene:{}},universe(14))
const errors=[]
for(const tag of ['alpine','grove','blossom']){
 const leg=descend(w,'world','alpine')
 leg.path[0][1]=digest(tag)
 for(const entry of [descend(w,'world',tag),decodeWorld(encodeWorld(leg))]){
   const setup=bindWorld(structuredClone(before),entry)
   const site=addressHit(setup,hit)
   const saved=store.get(here(setup))
   if(saved)installEdits(setup,saved.scene)
   console.log(tag,site.id,site.seed,'edited',setup.objects.length)
   if(!sameLocation(same,here(setup))||direct.id!==site.id||direct.seed!==site.seed||
      geometryID(s)!==geometryID(setup)||setup.objects[0]?.entity!==931)errors.push(tag)
 }
}
for(const [view,location] of [['lab','light-table'],['after-rain','tokyo']]){
 if(!sameLocation(descend(w,'world',view),descend(w,'world',location)))errors.push(view)
}
assert.deepEqual(errors,[])
