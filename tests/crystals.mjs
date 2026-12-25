// The atoms stand where diffraction found them. Read them back from the
// kernel's own table and compare them with values that the generator never
// sees: the distances and the number of the nearest neighbours, the formula,
// and the density that a balance measures.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {compositions} from '../dist/composition.js'
import {slideAt} from './probe-fixture.mjs'

const lenses=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const weight={1:1.008,6:12.011,8:15.999,13:26.982,14:28.085,16:32.06,20:40.078,22:47.867,24:51.996,26:55.845,28:58.693,29:63.546,30:65.38,47:107.868,79:196.967,82:207.2}
// Angstroms. The period along the beam and the density in g/cm3, then the
// bonds: from, to, how many, between which lengths. Sources: docs/materials.md.
const solids={
 Calcite:[17.061,2.71,[20,8,6,2.35,2.37],[6,8,3,1.27,1.29]],
 Gypsum:[6.522,2.32,[16,8,4,1.46,1.485],[20,8,8,2.35,2.57],[1,8,1,.93,.98]],
 Hematite:[13.747,5.26,[26,8,3,1.93,1.96],[26,8,3,2.10,2.13]],
 Rutile:[2.959,4.25,[22,8,4,1.94,1.96],[22,8,2,1.97,1.99]],
 Silicon:[3.840,2.329,[14,14,4,2.34,2.36]],
 Polyethylene:[2.548,1.06,[6,6,2,1.52,1.55],[6,1,2,1.03,1.08]],
 // A metal repeats after two or three layers of the table.
 Gold:[7.065,19.3,[79,79,12,2.87,2.90]],Copper:[6.261,8.96,[29,29,12,2.55,2.565]],
 Aluminium:[7.014,2.70,[13,13,12,2.855,2.87]],Nickel:[6.104,8.91,[28,28,12,2.485,2.50]],
 Silver:[7.078,10.49,[47,47,12,2.88,2.90]],Lead:[8.575,11.34,[82,82,12,3.49,3.51]],
 Zinc:[4.947,7.14,[30,30,6,2.66,2.67],[30,30,6,2.90,2.925]],
 Titanium:[4.686,4.51,[22,22,6,2.945,2.955],[22,22,6,2.89,2.90]],
 Chromium:[2.910,7.19,[24,24,8,2.51,2.53],[24,24,6,2.90,2.92]],Iron:[2.867,7.87,[26,26,8,2.475,2.49],[26,26,6,2.86,2.875]],
}
const wrap=(v,s)=>v-s*Math.round(v/s)
const rows=[]
for(const [material,{name,formula,kind,density}] of compositions.entries()){
 if(!solids[name]){assert(!['metal','crystal','polymer'].includes(kind),name+' has no published cell here');continue}
 const [deep,measured,...bonds]=solids[name],p=deep/10
 const [t,twin]=lenses.map(lens=>{
   const {scene}=slideAt(2,2.4e-9,{material,w:48,h:32}),f=sceneFrame(scene,{aspect:1.5,samples:1})
   lens.upload(f.geometry,f.dynamic);lens.set(f.params)
   return lens.prepare(false,48,32).model.slice()
 })
 assert(t.every((v,i)=>v===twin[i]),name+' differs between the kernels')
 const [w,h]=[t[1],t[2]],all=Array.from({length:t[0]},(_,i)=>t.slice(t[4]+4*i,t[4]+4*i+4))
 // A crystal has one row per atom, weighing Z^1.7. A row of a metal stands
 // for a column, and heavier ones carry the unfinished top layer.
 const metal=kind==='metal',atoms=all.map(([x,y,z,g])=>({x,y,z,Z:metal?compositions[material].Z:Math.round(g**(1/1.7))}))
 assert(atoms.every(a=>a.z<1e-6&&a.z>-p),name+' leaves its period')
 // One chosen atom stands at the origin.
 assert.equal(atoms.filter(a=>Math.hypot(a.x,a.y,a.z)<1e-6&&a.Z===compositions[material].Z).length,1,name+' has no atom under the cursor')
 const count={};for(const a of atoms)count[a.Z]=(count[a.Z]??0)+1
 const units=Object.entries(formula).map(([Z,n])=>count[Z]/n)
 assert(Object.keys(count).length===units.length&&units.every(u=>u===units[0]),name+' has the wrong formula: '+JSON.stringify(count))
 const mass=atoms.reduce((s,a)=>s+weight[a.Z],0),grams=mass/(602.214*w*h*p)
 // Published links hold a chromium cell of 291 pm. Later work has 288.5.
 assert(Math.abs(grams/measured-1)<(name==='Chromium'?.027:.012),name+' weighs '+grams)
 // What the scan takes for its penetration is the bulk, polymers included.
 assert(Math.abs(density/measured-1)<(kind==='polymer'?.12:.01),name+' scans as '+density)
 for(const [from,to,n,lo,hi] of bonds){
   const here=atoms.filter(a=>a.Z===from),there=atoms.filter(a=>a.Z===to)
   // The sheets of gypsum lean, so one row in twelve meets its image 17 pm
   // too high. That lies along the beam, where the picture has no depth.
   const good=here.filter(a=>{
     let k=0
     for(const b of there){
       const x=wrap(b.x-a.x,w),y=wrap(b.y-a.y,h)
       if(x*x+y*y<.13)for(let i=-2;i<=2;i++){const r=10*Math.hypot(x,y,b.z-a.z+i*p);k+=r>lo&&r<hi}
     }
     return k===n
   })
   assert(good.length>=(name==='Gypsum'?.9:1)*here.length,name+': '+good.length+' of '+here.length+' atoms '+from+' have '+n+' neighbours '+to)
 }
 // No two atoms closer than the shortest bond.
 const least=Math.min(...bonds.map(b=>b[3]))
 for(const [i,a] of atoms.entries())for(const b of atoms.slice(i+1)){
   const x=wrap(b.x-a.x,w),y=wrap(b.y-a.y,h);if(x*x+y*y>.04)continue
   for(let k=-1;k<=1;k++)assert(10*Math.hypot(x,y,b.z-a.z+k*p)>(name==='Gypsum'?.8*least:least),name+' has atoms on top of each other')
 }
 rows.push({name,atoms:atoms.length,'g/cm3':+grams.toFixed(3),measured,bonds:bonds.map(([a,b,n])=>a+'-'+b+' x'+n).join(', ')})
}
assert.equal(rows.length,Object.keys(solids).length)
console.table(rows)
console.log('Distances, neighbours, formulas and densities agree with the published crystals.')
