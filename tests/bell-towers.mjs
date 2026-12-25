// A bell tower is a closed shaft that opens around its bells. A tower that is
// mapped in one piece gets its openings on top, one that is mapped in parts has
// them in the part that begins higher up. Nothing else loses a window.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,buildCity,detailView,street} from '../dist/streets.js'
import {lotKey,survey} from '../dist/fabric.js'
import {readWall} from '../dist/solids.js'

const g=attach('venice',JSON.parse(readFileSync(new URL('../dist/locations/venice.json',import.meta.url)))),s=street('venice','venice'),{lots}=survey(g)
const towers=lots.filter(q=>q.shaft),walls=lot=>{
 const {static:a,instances}=buildCity(s,{...detailView(s),x:lot.X+lot.reach+9,z:lot.Z}),out=[],key=lotKey(s.seed,lot)
 for(let k=0;k<instances.length;k++)if(instances[k]===key&&a[a[1]+16*k+3]===1){const i=a[1]+16*k;out.push({low:a[i+1]-a[i+5],top:a[i+1]+a[i+5],...readWall(a[i+15])})}
 return out
}
let whole=0,inParts=0
for(const lot of towers){
 const {shaft,eave,f}=lot,list=walls(lot),name=f.name??'the tower at '+lot.X.toFixed(0)+' '+lot.Z.toFixed(0)
 // This one stands as a landmark of its own (dist/landmarks/st-marks-campanile.js).
 if(f.name==='Campanile di San Marco'){assert(!list.length,name+' stands twice');continue}
 assert(list.length,name+' has walls')
 for(const q of list)if(q.low<shaft-.1){assert.equal(q.style,0,name+' has windows in its shaft');assert(q.top<shaft+.02,name+' is closed above its shaft')}
 // Together they reach to the roof from the ground, or from that of a church
 // that leans on them.
 const sight=Math.min(...lot.edges.flatMap(e=>e.runs.map(q=>q[2])))
 assert(Math.abs(Math.max(...list.map(q=>q.top))-eave)<.7&&Math.min(...list.map(q=>q.low))<sight+.05,name+' has a gap')
 const open=list.filter(q=>q.style!==0)
 if(shaft<eave){
   assert(open.length,name+' has no openings');whole++
   for(const q of open){assert(q.low>.7*eave&&q.top-q.low<8,name+' opens too low');assert(q.rise>.9*(q.top-q.low)-.1,name+' has two rows of openings')}
 }else{
   assert(!open.length);inParts++
   assert(lots.some(q=>q.f.of===f.of&&q.base>lot.h-1.6),name+' has nothing above its shaft')
 }
}
assert(whole>6&&inParts>2,whole+' and '+inParts)
const churches=lots.filter(q=>q.f.use==='church'&&!q.base&&q.h>9);assert(churches.length>20&&churches.every(q=>q.shaft===0))
console.log(`bell towers: ${whole} open under their roof, ${inParts} with bells in a part above, ${churches.length} churches keep their windows`)
