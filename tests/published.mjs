// v27 assigned the public indices before this branch landed. A cached
// shared URL must keep both the original element and its camera.
import assert from 'node:assert/strict'
import {readSlide} from '../dist/matter.js'
import {compositions} from '../dist/composition.js'
import {describeDepth} from '../dist/matter-depth.js'
import {generate} from '../dist/world.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {cameraPatch} from '../dist/agent-camera.js'
const base='https://example.org/'
for(const [id,atom] of [[6,'Chromium-52'],[7,'Iron-56']]){
 const m=readSlide(base+'drop.html?slide=2&seed=8322&material='+id+'&scale=atom')
 assert.equal(describeDepth(m).atom,atom)
}
// A saved site stores the number of its material, and the cell turns that
// address back into a place. This list may only grow at its end.
const materials=[
 ['Cellulose',6,12,6.216,5.2],['Protein',6,12,5.92,5.88],['Silica',14,28,5.696,5.696],
 ['Water',8,16,6.03,6.03],['Chitin',6,12,6.216,6.32],['Gold',79,197,5.768,5.49472],
 ['Chromium',24,52,5.819999999999999,6.401999999999999],['Iron',26,56,5.7330000000000005,6.3063],
 ['Copper',29,63,5.1122406066225,4.8700632591528],
 ['Calcite',20,40,3.9904,4.319734714],['Gypsum',16,32,4.5606,5.99293114],['Aluminium',13,27,5.726970957914838,5.455672569918946],
 ['Zinc',30,64,5.3296,5.077125891210498],['Titanium',22,48,5.8999999999999995,5.620504870561006],['Hematite',26,56,4.02768,4.360091498],
 ['Rutile',22,48,4.13433,4.13433],['Silicon',14,28,4.3447528,4.22428073],['Polyethylene',6,12,4.2726,4.3659],['Bitumen',6,12,6,6],
 ['Nickel',28,58,4.983504746039678,4.747425880945746],['Silver',47,107,5.77875945856894,5.505007742828342],
 ['Lead',82,208,7.001064240528007,6.669409434406466],
]
assert.deepEqual(compositions.map(c=>[c.name,c.Z,c.A,...c.period]),materials,'a public link would open another material')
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
