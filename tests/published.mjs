// v27 assigned the public indices before this branch landed. A cached
// shared URL must keep both the original element and its camera.
import assert from 'node:assert/strict'
import {readSlide} from '../dist/matter.js'
import {describeDepth} from '../dist/matter-depth.js'
import {generate} from '../dist/world.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {cameraPatch} from '../dist/agent-camera.js'
const base='https://example.org/'
for(const [id,atom] of [[6,'Chromium-52'],[7,'Iron-56']]){
 const m=readSlide(base+'drop.html?slide=2&seed=8322&material='+id+'&scale=atom')
 assert.equal(describeDepth(m).atom,atom)
}
// Emitted by 693faa5 for the pool, including a sub-millimetre focus.
const pool=generate(4,1558)
const fragment='#v=WzEsWzUyLDUuNiwwLjAwMDc5LDAuMDA0LDEwMCw1NDAwLDAsLTEsMCwwLDAuODQsMCwwLDAsMCwxLjE1LC0xLjUzLDAuODQzLDEuMzksbnVsbCxudWxsLG51bGwsbnVsbCwwLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGwsMC4wOSwwLDEuMzMzLDAsbnVsbCxudWxsLG51bGwsbnVsbCxudWxsLG51bGxdLFswLjAyOSwwLjI1LDAuMThdLFtdLFtdLDEsbnVsbCxudWxsLG51bGwsWzAuMDI5LDAuMjUsMC4xODA3OSw3LCJHbGFzcyIsMSwwLDRdXQ'
const pose=restoreLink(pool,fragment)
assert.equal(pose.inspect?.name,'Glass')
assert.equal(pose.focus,.00079)
assert.equal(cameraPatch(pose,{focus:.00025}).focus,.00025)
assert.equal(cameraPatch(pool,{focus:.00025}).focus,.2)
assert.deepEqual(pose.target,[.029,.25,.18])
assert.deepEqual(restoreLink(pool,new URL(linkTo(pose,base)).hash).inspect.point,pose.inspect.point)
assert(!restoreLink(generate(1,1558),fragment).inspect)
assert(!restoreLink({...pool,privatePin:true},fragment).inspect)
console.log('Published material numbers, inspection type, lens and privacy passed.')
