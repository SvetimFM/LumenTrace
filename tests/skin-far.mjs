// An animal has the same shape in the middle of a town as at the origin of its map. Every
// corner of a skin follows up to three bones, and each bone carries the whole way from the
// origin: shares that miss a hundredth pull a corner a hundredth of that way out of the body.
import assert from 'node:assert/strict'
import {species} from '../dist/species.js'
import {birdOf} from '../dist/birds.js'
import {beastOf,has as beast} from '../dist/beasts.js'
import {swimmerKit,has as swimmer} from '../dist/swimmers.js'
import {castSkin,drawSkin,newPose,still} from '../dist/skin.js'
const {abs,max}=Math,out=new Float32Array(16*9000),corners=[0,1,2,4,5,6,8,12,13],far=[1024,0,-1024]
const wrong=[];let seen=0
for(const row of species){
 const kit=row.plan==='bird'?birdOf(row):beast(row.name)?beastOf(row):swimmer(row.name)?swimmerKit(row):null
 if(!kit?.spec)continue
 const mesh=castSkin(kit.spec,1),M=newPose(kit.spec.bones.length)
 for(let i=0;i<kit.spec.bones.length;i++)still(M,i)
 const n=drawSkin(out,0,mesh,M),here=out.slice(0,16*n)
 for(let i=0;i<kit.spec.bones.length;i++)for(let k=0;k<3;k++)M[12*i+4*k+3]=far[k]
 drawSkin(out,0,mesh,M)
 let off=0
 for(let i=0;i<n;i++)corners.forEach((c,k)=>{off=max(off,abs(out[16*i+c]-far[k%3]-here[16*i+c]))})
 // Single precision keeps a tenth of a millimetre at a kilometre.
 if(!(off<.0005))wrong.push(`${row.name}: a corner is ${off.toFixed(3)} m out of its place`)
 seen++
}
assert(seen>90,'only '+seen+' species have a skin')
assert.deepEqual(wrong,[])
console.log('skin-far: ok,',seen,'species keep their shape a kilometre from the origin')
