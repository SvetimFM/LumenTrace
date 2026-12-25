// Trunks are as thick as they are. The register of Paris has the girth of 64 trees: those
// are drawn with it. A laser saw how tall 59 of them are: with nothing but that and the
// genus, the others are guessed as well as these. And a published survey of street
// trees in ten cities, that the table does not come from, gives trunks for heights.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {genera,trunkOf} from '../dist/genus.js'
import {growTree} from '../dist/canopy.js'
const {PI,abs,log,exp,hypot}=Math,mid=(l,k=.5)=>[...l].sort((a,b)=>a-b)[Math.floor(k*(l.length-1))]
const g=JSON.parse(readFileSync(new URL('../dist/locations/paris.json',import.meta.url))),off=[]
g.things.tree.forEach(([,,f],i)=>{
 const laser=g.laser.trees[i],row=genera.get((f?.species??'').split(' ')[0].toLowerCase())
 if(f?.girth>.3&&laser&&row)off.push(log(2*trunkOf(laser[0]/10,row.kind,row.name)/(f.girth/PI)))
})
assert(off.length>50,off.length+' trees with a girth and a height')
const lean=exp(mid(off)),error=exp(mid(off.map(abs)))-1
assert(lean>.93&&lean<1.08,`drawn over real ${lean.toFixed(2)} in the median`)
assert(error<.2,`half of the trunks are more than ${(100*error).toFixed(0)} % off`)
// The trunk that is grown has the thickness that is asked for at 1.30 m, near and far.
let grown=0
for(const kind of [0,1,2,3])for(const tier of [0,1,2,3,4])for(const h of [5,12,24])for(const r of [.05,.2,.45]){
 const q=growTree({x:0,z:0,h,key:77,species:kind,street:true,trunk:r},'2026-06-14',48.9,tier).find(q=>q[10]>=126)
 // A limb narrows evenly from its lower end, q[11] of its width is left at the upper one.
 const along=(1.3-(q[1]-q[5]*q[15]))/(2*q[5]*q[15]),at=q[4]*(1-(1-q[11])*along)
 assert(abs(at/r-1)<.06,`habit ${kind} at distance ${tier}, ${h} m: ${at.toFixed(3)} m instead of ${r}`);grown++
}
assert(genera.size>70&&genera.get('sophora')&&[...genera.values()].every(q=>[q.high,q.wide,q.turn,q.at20].every(Number.isFinite)))
console.log(`trunks: ${off.length} registered ones ${lean.toFixed(2)} of their real width in the median, half within ${(100*error).toFixed(0)} %, ${grown} grown ones measured at 1.30 m`)
