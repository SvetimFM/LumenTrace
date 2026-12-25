// Run against "node tests/inspection.mjs DIR". Compare contrast at the
// scale of cell walls, fibres and veins in v26's best forest close-ups.
// Block averaging dampens pixel noise. Ratios use log intensities so
// changing exposure alone cannot improve this score. No rescaling.
// The score is about the materials, so the camera has an ideal lens. A
// real one at 4 mm takes 4 % off the finest band, which probe-optics tests.
// The brightness is that of v30, where the sun has the light it has at the place.
import {readFileSync as read,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {join} from 'node:path'
// A missing directory argument used to skip every comparison. Standalone
// runs generate fresh photographs. Pass a directory to check saved crops.
const local=!process.argv[2]
const base=process.argv[2]||mkdtempSync(join(tmpdir(),'lumen-forest-'))
if(local){
 process.once('exit',()=>rmSync(base,{recursive:true,force:true}))
 execFileSync(process.execPath,['tests/inspection.mjs',base],{stdio:'inherit',env:{...process.env,IDEAL:'1'}})
}
const reference={
 Bark2:[57.60,13.39,12.66,14.54],
 Bark3:[47.08,14.37,15.07,13.97],
 Foliage2:[73.10,21.41,30.02,40.03],
 Foliage3:[108.41,9.95,11.93,15.09]
}
function bands(file){
 const src=read(file),k=672
 assert.equal(src.length,700*360*4)
 const l=new Float64Array(k*352)
 let sum=0
 for(let y=0,p=0;y<352;y++)for(let x=0;x<k;x++){
   const i=4*(y*700+x)
   const v=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2]
   sum+=v
   l[p++]=Math.log(v+5)
 }
 const score=[sum/l.length]
 for(const d of [2,4,8]){
   const w=k/d,h=352/d
   let dx=0,dy=0
   const last=new Float64Array(w)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     let c=0
     for(let y=0;y<d;y++)for(let x=0;x<d;x++)c+=l[k*(d*j+y)+d*i+x]
     c/=d*d
     if(i)dx+=(last[i-1]-c)**2
     if(j)dy+=(last[i]-c)**2
     last[i]=c
   }
   score.push(100*Math.sqrt(dx/((w-1)*h)+dy/((h-1)*w)))
 }
 return score
}
const errors=[]
for(const [name,target] of Object.entries(reference)){
 const values=bands(join(base,name+'.rgba'))
 console.log(name,'mean and contrast in % at 2, 4 and 8 px',...values.map(x=>x.toFixed(2)))
 for(const [i,t] of target.entries()){
   const r=values[i]/t
   if(i?r<.97||r>1.35:Math.abs(r-1)>.15)errors.push([name,i,r])
 }
}
assert.deepEqual(errors,[])
