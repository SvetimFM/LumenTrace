// Every animal of dist/species.js that is not a bird has a shape of its own, as large as its
// row says, the same on the left as on the right, whole in every posture, and no dearer than
// the drawing expects. What is measured:
//   beasts    rump (or the end of a tail that the row counts) to nose against long, the top of
//             ears or skull against the height of size, the back just behind the shoulders
//             (where the neck has not begun to rise) against tall.
//             Horns, tusks, manes and thin tails are left out, as those who measure do
//   swimmers  length of the resting body with its fins. The height of a fish is measured
//             without its fins, as anglers do, that of a shark or a whale with them
//   the rest  length of the body, and the wings from tip to tip against span
// The last part spoils drawings on purpose: a test that cannot fail says nothing.
import assert from 'node:assert/strict'
import * as beasts from '../dist/beasts.js'
import * as swimmers from '../dist/swimmers.js'
import * as flutters from '../dist/flutters.js'
import {species} from '../dist/species.js'
import {castSkin,drawSkin} from '../dist/skin.js'
import {strideOf} from '../dist/gaits.js'
const {abs,max,min}=Math,here={long:0,at(_,o){o[0]=0;o[1]=0;o[2]=0;return o}},ahead={long:1e9,at(s,o){o[0]=0;o[1]=s;o[2]=0;return o}}
const rows=species.filter(r=>r.plan!=='bird'),out=new Float32Array(16*9000),off=.15
// These are looked at closely, the others at level 1 and 2 only, to save time.
const close=new Set(['cat','horse','elephant','tyrannosaurus','kangaroo','gorilla','humpback-whale','octopus','manta-ray','bat','monarch','ladybird'])
// The most triangles of each level.
const most={beast:[130,330,820,2100,4300],swimmer:[130,330,820,2100,4300],flutter:[20,60,205,500]}
const kindOf=n=>beasts.has(n)?'beast':swimmers.has(n)?'swimmer':flutters.has(n)?'flutter':null
const box=(pos,n)=>{const lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(let i=0;i<3*n;i++){lo[i%3]=min(lo[i%3],pos[i]);hi[i%3]=max(hi[i%3],pos[i])}return {lo,hi}}
const corners=n=>{const p=[];for(let i=0;i<n;i++){const q=16*i;p.push(out[q],out[q+1],out[q+2],out[q+4],out[q+5],out[q+6],out[q+8],out[q+12],out[q+13])}return p}
const whole=n=>out.subarray(0,16*n).every(Number.isFinite)
const near=(faults,what,is,should)=>{if(!(abs(is/should-1)<=off))faults.push(`${what} is ${(+is).toFixed(3)} m and should be ${should}`)}
// Bones and flesh of the left are those of the right.
function lopsided(spec){
 const at=Object.fromEntries(spec.bones.map(([n,,p])=>[n,p]))
 for(const [n,,p] of spec.bones)if(/[^L]L$/.test(n)){const q=at[n.replace(/L$/,'R')];if(!q||abs(p[0]+q[0])+abs(p[1]-q[1])+abs(p[2]-q[2])>1e-9)return n}
 return spec.flesh.find(q=>!q.mirror&&(abs(q.a[0])>1e-9||abs((q.b??q.a)[0])>1e-9))?.of
}
const faultsOf={
 beast(kit,row){
   const f=[],{spec,q,T,M}=kit,parts=spec.tubes.filter(t=>t.sees.some(s=>s==='body'||s==='ear'||/^(leg|foot)/.test(s)))
   beasts.drawBeast(out,0,kit,{way:here,act:'stand',time:0,seed:0},1)
   const mesh=castSkin({...spec,tubes:parts},2),n=drawSkin(out,0,mesh,M),b=box(corners(n),3*n)
   const trunk=castSkin({...spec,tubes:parts.filter(t=>t.sees.includes('body'))},2),m=drawSkin(out,0,trunk,M),p=corners(m),l=box(p,3*m)
   near(f,'length',l.hi[2]-l.lo[2],row.long)
   near(f,'height',b.hi[1],row.size[1])
   if(!q.whole&&!q.two){let top=0;for(let i=0;i<p.length;i+=3)if(abs(p[i+2]/T-q.fore[0][1]+.15)<.12)top=max(top,p[i+1]);near(f,'back',top,row.tall)}
   if(abs(b.lo[1])>.04*T)f.push(`its feet are ${b.lo[1].toFixed(3)} m above the ground`)
   // A mane may fall to one side.
   const side=lopsided({...spec,flesh:spec.flesh.filter(c=>!c.of.startsWith('mane'))});if(side)f.push('one-sided: '+side)
   return f
 },
 swimmer(kit,row){
   const f=[],m=castSkin(kit.spec,2),b=box(m.pos,m.corners),side=lopsided(kit.spec)
   near(f,'length',b.hi[2]-b.lo[2],row.long);const fish=!kit.q.hide&&!kit.q.fluke,c=fish?castSkin({...kit.spec,tubes:kit.spec.tubes.filter(t=>t.sees[0]==='body')},2):m,h=box(c.pos,c.corners);near(f,'height',h.hi[1]-h.lo[1],row.size[1])
   if(side)f.push('one-sided: '+side)
   return f
 },
 flutter(kit,row){
   const f=[];flutters.drawFlutter(out,0,kit,[0,0,0,0,0,0,0,1],0)
   const m=kit.bodies[0],body=[],twin=new Set()
   for(let i=0;i<m.corners;i++){if(m.bone[3*i]===1)body.push(...m.pos.subarray(3*i,3*i+3));else twin.add([...m.pos.subarray(3*i,3*i+3)].map(v=>(v/kit.S).toFixed(4)).join())}
   const b=box(body,body.length/3),w=box(m.pos,m.corners)
   near(f,'length',b.hi[2]-(kit.q.tailed?min(...kit.q.tail.map(p=>p[2]*kit.L)):b.lo[2]),row.long);near(f,'span',w.hi[0]-w.lo[0],row.span)
   for(const p of twin){const [u,...r]=p.split(',');if(!twin.has([(-u).toFixed(4),...r].join())){f.push('one-sided wing');break}}
   return f
 },
}
const kitOf={beast:beasts.beastOf,swimmer:swimmers.swimmerKit,flutter:row=>flutters.flutterKit(row)}
const draws={
 beast:(kit,level,deep)=>{let n=beasts.drawBeast(out,0,kit,{way:here,time:3,seed:.4},level);assert(whole(n));if(deep)for(const act of beasts.ACTS)for(const v of act==='go'?[.6,1.5,4,11]:[0]){n=beasts.drawBeast(out,0,kit,{way:v?ahead:here,s:3.3,v,L:v?strideOf(v,kit.hip):undefined,act,since:1,time:7.7,seed:.4},level);assert(whole(n),kit.row.name+' falls to pieces when it is to '+act)};return n},
 swimmer:(kit,level,deep)=>{let n;for(const k of deep?[0,.3,.8]:[.3]){n=swimmers.drawSwimmer(out,0,kit,[1,2,3,0,0,1,.4,.1,.1,7,k,0,1,1],0,level,1,2);assert(whole(n),kit.row.name+' falls to pieces')}return n},
 flutter:(kit,level,deep)=>{let n;for(const k of deep?[0,.3,.8]:[.3])for(const o of [0,1]){n=flutters.drawFlutter(out,0,kit,[1,2,3,.4,.1,.1,k,o],level);assert(whole(n),kit.row.name+' falls to pieces')}return n},
}
const wrong=[],counts={}
let casts=[]
for(const row of rows){
 const kind=kindOf(row.name);if(!kind){wrong.push(row.name+' has no shape');continue}
 const kit=kitOf[kind](row),limit=most[kind],levels=close.has(row.name)?limit.map((_,i)=>i):[1]
 for(const f of faultsOf[kind](kit,row))wrong.push(`${row.name}: ${f}`)
 for(const level of levels){
   const t=process.cpuUsage(),n=draws[kind](kit,level,levels.length>1),u=process.cpuUsage(t);if(level===3&&kind==='beast')casts.push((u.user+u.system)/1000)
   if(n>limit[level])wrong.push(`${row.name}: ${n} triangles at level ${level}, no more than ${limit[level]} are allowed`)
   if(levels.length>1)(counts[row.name]??=[]).push(n)
 }
 const twice=kitOf[kind]({...row,long:2*row.long,tall:2*row.tall});assert(twice!==kit&&kitOf[kind](row)===kit,row.name+': a kit is kept by name and size')
}
assert.deepEqual(wrong,[])
// Now with faults.
{
 const cat=rows.find(r=>r.name==='cat'),shark=rows.find(r=>r.name==='shark'),bee=rows.find(r=>r.name==='honey-bee'),expect=(faults,word)=>assert(faults.some(f=>f.includes(word)),`nobody sees that the ${word} is wrong: ${faults}`)
 expect(faultsOf.beast(beasts.beastOf({...cat,long:1.5*cat.long}),{...cat,long:1.5*cat.long}),'length')
 expect(faultsOf.beast(beasts.beastOf(cat),{...cat,tall:.18}),'back')
 const bent=beasts.beastOf({...cat,tall:.241});bent.spec.flesh.find(q=>!q.mirror).a[0]=.01;expect(faultsOf.beast(bent,cat),'one-sided')
 expect(faultsOf.swimmer(swimmers.swimmerKit(shark),{...shark,size:[1.7,2,4.2]}),'height')
 expect(faultsOf.flutter(flutters.flutterKit(bee),{...bee,span:.03}),'span')
 assert.equal(kindOf('gryphon'),null)
}
console.log(`shapes: ok, ${rows.length} species, casting level 3 takes ${casts.map(v=>v.toFixed(0)).join(' ')} ms of the processor`)
for(const [n,c] of Object.entries(counts))console.log(' ',n,c.join(' '))
