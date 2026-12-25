// One zoom from orbit to the smallest scale ever measured. At every width
// there is a readout, the matter under the cursor stays in its place, and
// its brightness changes without a jump. Each film is compared with the
// same patch of the film before it, so that what drifts out of the frame
// plays no part. From 22 um down no light forms the picture, and there no
// setting can bring back a colour.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {sceneReadout,globeReadout} from '../dist/readout.js'
import {orbitView} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {universe,pier} from '../dist/continuum.js'
import {compositions} from '../dist/composition.js'
import {slideAt,placeAt} from './probe-fixture.mjs'

const kernels=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const atlas=read('dist/type.bin'),view=process.env.VIEW
const subjects=compositions.map((_,material)=>['material '+material,(W,o)=>slideAt([0,1,2,3,5][material]??2,W,{...o,material})])
for(const name of ['bark','gold','wing'])subjects.push([name,await placeAt(name,kernels[0],atlas)])
function expose(lens,{scene,city},w,h,n,options={}){
 const {geometry,dynamic,params}=sceneFrame(scene,{city,aspect:w/h,side:w,samples:n,bounces:3,...options})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 return lens.batch(w,h,0,h,0,n).slice()
}

// Q4. Every electron or scattering picture is grey, on film and developed.
const chroma=rgb=>{
 let c=0,m=0
 for(let i=0;i<rgb.length;i+=3){const a=rgb[i],b=rgb[i+1],d=rgb[i+2];c+=Math.max(a,b,d)-Math.min(a,b,d);m+=a+b+d}
 return 3*c/m
}
{
 const w=30,h=20,n=2,dark=[22e-6,12e-6,2e-6,3e-7,1e-7,9e-9,1e-9,1e-10,1e-14,6e-16,5e-19]
 let films=0
 for(const lens of kernels)for(const [name,make] of subjects)for(const W of dark)for(const spectral of [false,true]){
   const place=make(W,{view,w,h}),rgb=expose(lens,place,w,h,n,{spectral})
   for(let i=0;i<rgb.length;i+=3)assert(rgb[i]===rgb[i+1]&&rgb[i]===rgb[i+2],name+' has a colour at '+W)
   films++
   if(spectral)continue
   for(const look of [{wb:3200,film:1},{wb:9000,film:3},{wb:5400,film:0,sensor:2}]){
     const image=new Uint8ClampedArray(w*h*4)
     develop(image,rgb,w,h,n,Object.assign(structuredClone(place.scene),look))
     for(let i=0;i<image.length;i+=4)assert(image[i]===image[i+1]&&image[i]===image[i+2],name+' is tinted at '+W+' by '+JSON.stringify(look))
   }
 }
 // The colour leaves with the light, step by step.
 for(const name of ['material 4','bark','wing']){
   const make=subjects.find(s=>s[0]===name)[1]
   const fade=[100e-6,70e-6,56e-6,46e-6,38e-6,31e-6,26e-6,22e-6].map(W=>[W,chroma(expose(kernels[0],make(W,{view,w:60,h:40}),60,40,8))])
   console.log(name,'colour from 100 to 22 um',fade.map(([,c])=>+c.toFixed(3)).join(' '))
   assert(fade[0][1]>.1&&fade.at(-1)[1]===0)
   for(let i=2;i<fade.length;i++)assert(fade[i][1]<fade[i-1][1]*1.02,name+' gains colour at '+fade[i][0])
 }
 console.log(films,'films without a colour from 22 um to 0.5 am, in both kernels.')
}

// Q6. Quarter octaves inwards, for a tracked place from 10 cm, before the
// camera hands over to the first probe. The film point under the cursor is
// fixed.
const w=72,h=48,n=8,step=2**.25,reach=3
const mean=a=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i];return s/a.length}
// The old film, magnified about that point and moved by whole pixels.
function patch(old,[cx,cy],dx,dy,out){
 for(let y=0,k=0;y<h;y++){
   const v=Math.max(0,Math.min(h-1.001,cy+(y-cy-dy)/step)),j=Math.floor(v),b=v-j
   for(let x=0;x<w;x++,k++){
     const u=Math.max(0,Math.min(w-1.001,cx+(x-cx-dx)/step)),i=Math.floor(u),a=u-i,p=j*w+i
     out[k]=(old[p]*(1-a)+old[p+1]*a)*(1-b)+(old[p+w]*(1-a)+old[p+w+1]*a)*b
   }
 }
 return out
}
function alike(a,b){
 const p=mean(a),q=mean(b);let ab=0,aa=0,bb=0
 for(let i=0;i<a.length;i++){const x=a[i]-p,y=b[i]-q;ab+=x*y;aa+=x*x;bb+=y*y}
 return ab/Math.sqrt(aa*bb)
}
// Grey levels of the developed picture, 0 to 255, as the eye gets them.
function grey(rgb,scene){
 const image=new Uint8ClampedArray(w*h*4),out=new Float64Array(w*h)
 develop(image,rgb,w,h,n,scene)
 for(let i=0;i<out.length;i++)out[i]=.24*image[4*i]+.68*image[4*i+1]+.08*image[4*i+2]
 return out
}
const scratch=new Float64Array(w*h),report=[]
for(const name of ['material 0','material 2','material 5','bark','gold','wing']){
 const make=subjects.find(s=>s[0]===name)[1],start=/^mat/.test(name)?240e-6:.1
 const widths=[];for(let W=5e-19;W<=start;W*=step)widths.unshift(W)
 let old=null
 for(const W of widths){
   const place=make(W,{view,w,h}),{geometry,dynamic,params}=sceneFrame(place.scene,{city:place.city,aspect:w/h,side:w,samples:n,bounces:3})
   kernels[0].upload(geometry,dynamic,atlas);kernels[0].set(params)
   const rgb=kernels[0].batch(w,h,0,h,0,n).slice(),film=grey(rgb,place.scene)
   const centre=[(w-1)/2+w*params[1281],(h-1)/2-w*params[1282]]
   if(old){
     const here=alike(film,patch(old,centre,0,0,scratch)),level=mean(film)-mean(old),same=mean(film)-mean(scratch)
     let best=here,shift=0
     for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){
       const c=alike(film,patch(old,centre,dx,dy,scratch));if(c>best+1e-6){best=c;shift=Math.hypot(dx,dy)}
     }
     report.push({name,W,level,same,here,best,shift,mean:mean(film)})
   }
   old=film
 }
}
const worst=(k,rows=report)=>rows.reduce((a,r)=>Math.abs(r[k])>Math.abs(a[k])?r:a)
const errors=[]
for(const name of new Set(report.map(r=>r.name))){
 const rows=report.filter(r=>r.name===name),frame=worst('level',rows),same=worst('same',rows)
 const drift=rows.filter(r=>r.shift>=2&&r.best>r.here+.05),likeness=rows.map(r=>r.here).sort((a,b)=>a-b)[rows.length>>1]
 console.log(name.padEnd(10),rows.length,'steps, largest change of the frame',frame.level.toFixed(0),'at',frame.W.toExponential(1),'and of one place',same.same.toFixed(0),'at',same.W.toExponential(1),', median likeness',likeness.toFixed(3))
 if(Math.abs(frame.level)>32)errors.push([name,'the frame jumps',frame])
 if(Math.abs(same.same)>32)errors.push([name,'a place jumps',same])
 if(drift.length)errors.push([name,'the place moved',...drift])
 if(likeness<.8)errors.push([name,'one step is nothing like the last',likeness])
}
assert.deepEqual(errors,[])

// A crystal goes on wherever the view moves. One step along a row of its
// atoms gives the same picture again, clouds and nuclei included.
{
 const w=96,h=64,n=8,steps=[]
 for(const [material,{kind}] of compositions.entries())if(kind==='metal')for(const W of [3.2e-10,2.6e-10,2e-10]){
   const shot=(x=0,y=0)=>{
     const {scene}=slideAt(2,W,{material,view,w,h});Object.assign(scene.specimen.deep,{x,y:-y})
     return {rgb:expose(kernels[0],{scene},w,h,n).map(v=>v/n),params:sceneFrame(scene,{aspect:w/h,side:w}).params}
   }
   const still=shot(),u=still.params,model=kernels[0].prepare(false,w,h).model
   // The row of nearest neighbours from the table, then the film vector
   // that the packet turns into this step.
   const rows=[];for(let i=0,k=model[8];i<model[9];i++,k+=4)rows.push([...model.slice(k,k+4)])
   const centre=rows.reduce((a,r)=>Math.hypot(...r.slice(0,3))<Math.hypot(...a.slice(0,3))?r:a)
   const flat=rows.filter(r=>r[3]>15).map(r=>[r[0]-centre[0],r[1]-centre[1]]).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
   // A whole cell further on, the table would repeat by itself. Take the
   // nearest atom that the cell does not repeat.
   const nm=W*1e9,size=[model[1],model[2]],whole=(v,p)=>Math.abs(v/p-Math.round(v/p))<.01
   const go=flat.find(([a,b])=>!whole(a,size[0])||!whole(b,size[1]))
   assert(go,'every atom in the plane is a corner of the cell')
   const to=(a,b)=>[(a*u[1568]+b*u[1570])*size[0],(a*u[1569]+b*u[1571])*size[1]]
   const across=to(nm*u[1286],nm*u[1287]),up=to(nm*u[1288],nm*u[1289]),det=across[0]*up[1]-across[1]*up[0]
   const x=(go[0]*up[1]-go[1]*up[0])/det,y=(across[0]*go[1]-across[1]*go[0])/det
   const next=shot(x,y),far=shot(x/2,y/2),mae=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length
   const same=mae(still.rgb,next.rgb),half=mae(still.rgb,far.rgb)
   steps.push([material,W,same,half])
   assert(Math.hypot(x,y)>.4&&half>.02,'the view did not move')
   if(same>1e-5)errors.push([material,W,'the crystal ends beside the chosen atom',same,half])
 }
 assert.deepEqual(errors,[])
 console.log('One step along a row of atoms shows the same crystal at 0.32, 0.26 and 0.2 nm: at most',Math.max(...steps.map(s=>s[2])).toExponential(1),'apart, half a step',Math.min(...steps.map(s=>s[3])).toFixed(3))
}

// The readout, from the whole Earth to the last field. It always has its
// five answers, and going closer never shows less.
{
 const [wide,high]=[1920,1280],source={...universe(8322),...pier},stages=[]
 // The settings that the globe hands to its readout.
 const settings={type:12,film:0,wb:5400,iso:100,sensor:0,ev:0,auto:true,stop:8,shutter:1/250}
 for(let H=13.5e6;H>200;H/=2)stages.push(['orbit',H,globeReadout(orbitView({...source,progress:orbitProgress(H)},wide,high),settings)])
 const place=subjects.find(s=>s[0]==='bark')[1]
 const near=place(4e-3,{view}).scene
 for(let d=200;d>.1;d/=2)stages.push(['camera',d,sceneReadout({...near,inspect:null,focus:d},{w:wide,h:high})])
 for(let W=60e-3;W>5e-19;W/=step)stages.push(['tracked',W,sceneReadout(place(W,{view}).scene,{w:wide,h:high})])
 stages.push(['tracked',5e-19,sceneReadout(place(5e-19,{view}).scene,{w:wide,h:high})])
 let last=Infinity,count=0
 for(const [stage,at,{line,rows,detail,field,probe}] of stages){
   const said=rows.map(r=>r[0]),here=stage+' '+at.toExponential(1)
   for(const want of ['Probe','Radiation','Smallest detail'])assert(said.includes(want),here+' does not name '+want)
   assert(said.includes('Wavelength')||said.includes('Momentum transfer'),here+' names no wavelength')
   assert(said.some(t=>/^Per (white )?pixel$/.test(t)),here+' counts no particles')
   assert(line.includes(probe)&&field>0&&detail>0,here+' '+line)
   assert(rows.every(r=>!/undefined|NaN|Infinity|null/.test(r.join(' '))),here+' '+JSON.stringify(rows))
   assert(detail<=last*(1+1e-9),here+' shows less than one step before: '+detail+' after '+last)
   last=detail;count++
 }
 assert(stages[0][2].field>1e7&&stages.at(-1)[2].rows.some(r=>r[0]==='The end'))
 console.log(count,'readouts from',stages[0][2].line,'to',stages.at(-1)[2].line)
}
