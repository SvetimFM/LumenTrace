// Contrast follows the physics of each probe. Fit the laws to the kernel's
// own sources, tables and films: 1/cos for secondary electrons, Reuter's
// back-scatter, Z^1.7 for columns, Slater's shells, the Fermi charge of a
// nucleus, and the running coupling that decides how often a parton splits.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {compositions} from '../dist/composition.js'
import {backscatter,electronMatter,strongCoupling,probeFacts,hbarc} from '../dist/probe.js'
import {slideAt} from './probe-fixture.mjs'
import {shared} from './scalar-fixture.mjs'

const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const near=(value,wanted,tolerance,what)=>assert(Math.abs(value/wanted-1)<=tolerance,what+': '+value+' instead of '+wanted)
function line(points){
 const n=points.length,mx=points.reduce((s,[x])=>s+x,0)/n,my=points.reduce((s,[,y])=>s+y,0)/n
 return points.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/points.reduce((s,[x])=>s+(x-mx)**2,0)
}
function frame(W,options,w=48,h=32,samples=1){
 const {scene}=slideAt(options.kind??2,W,{w,h,...options}),f=sceneFrame(scene,{aspect:w/h,samples})
 if(options.seed!=null){scene.seed=scene.specimen.seed=options.seed;Object.assign(f,sceneFrame(scene,{aspect:w/h,samples}))}
 lens.upload(f.geometry,f.dynamic);lens.set(f.params)
 return f.params
}
const table=(W,options)=>{frame(W,options);return lens.prepare(false,48,32).model.slice()}

// Tilt. The packet of each material holds its track and its two levels.
for(const material of compositions.keys()){
 const u=frame(5e-6,{material}).slice(),{scanSignal}=shared(['probe'],['scanSignal'],{u})
 const flat=tilt=>{u[1308]=Math.cos(tilt);return scanSignal(0,0,0,0,0,1)-u[1382]}
 const points=Array.from({length:14},(_,i)=>[-Math.log(Math.cos(.1*i)),Math.log(flat(.1*i))])
 const power=line(points),cap=flat(Math.PI/2)/flat(0),{range,escape,eta}=electronMatter(material)
 near(power,1,.01,'secondary yield against 1/cos in material '+material)
 // The yield is finite at grazing incidence: the whole track lies in the
 // skin. The kernel stops half a milliradian before that.
 const track=range/escape
 near(cap,-Math.expm1(-track*.0005)/.0005/-Math.expm1(-track),.001,'cap of material '+material)
 // A rim stays bright for one and a half escape depths: about 2 nm in
 // metals, 5 to 10 nm in insulators, in silicon between the two.
 const rim=1.5*escape*1e9,{name,kind}=compositions[material],[lo,hi]=kind==='metal'?[1.4,2.6]:name==='Silicon'?[2.6,5]:[5,10]
 assert(rim>=lo&&rim<=hi,'rim of material '+material+' '+rim)
 near(u[1382],.45*eta,1e-5,'back-scattered share of '+material)
 near(flat(0),.3,.0001,'secondary share of a level face')
}
// Heavy matter sends back more of the beam. Reuter's fit is monotonic here.
for(let Z=2;Z<=82;Z++)assert(backscatter(Z)>backscatter(Z-1),'back-scatter at '+Z)
{
 // The same grains, once in chromium and once with the charge of gold.
 const film=()=>lens.batch(48,32,0,32,0,16).reduce((a,b)=>a+b)/(48*32*3*16)
 const p=frame(5e-6,{material:6},48,32,16),light=film()
 p[1382]=.45*backscatter(79);lens.set(p)
 near((film()-light)/(.45*(backscatter(79)-backscatter(24))*p[1311]*.56),.95,.08,'back-scatter in the film')
}
// The one-sided detector: a face towards it is brighter than one away from it.
{
 const u=frame(5e-6,{material:0}),{scanSignal}=shared(['probe'],['scanSignal'],{u})
 const s=.5,[x,y]=[u[1293],u[1294]]
 assert(scanSignal(0,0,-s*x,-s*y,0,1)>1.3*scanSignal(0,0,s*x,s*y,0,1),'no shading by the detector')
}

// Columns: the weight of every atom in the kernel's table against its Z.
{
 const points=[]
 for(const material of compositions.keys()){
   const t=table(2.4e-9,{material}),found=new Set()
   for(let i=0;i<t[0];i++)found.add(t[t[4]+4*i+3])
   const {formula,Z}=compositions[material]
   const weights=[...found].sort((a,b)=>a-b)
   // Only water draws its hydrogen. The chains leave theirs out.
   const heavy=Object.keys(formula).map(Number).filter(z=>z>1||weights[0]===1).sort((a,b)=>a-b)
   if(compositions[material].structure){
     // Seven or six atoms deep: the unfinished top layer adds one.
     assert(weights.length<=2&&heavy.length===1&&Z===heavy[0])
     points.push([Math.log(Z),Math.log(weights.at(-1)/(weights.length===2?Math.round(1/(weights[1]/weights[0]-1))+1:1))])
   }else{
     assert.equal(weights.length,heavy.length,'elements of material '+material+': '+weights)
     heavy.forEach((z,i)=>points.push([Math.log(z),Math.log(weights[i])]))
   }
 }
 const power=line(points)
 console.log('Columns brighten as Z to the power',power.toFixed(4),'over',points.length,'elements')
 near(power,1.7,.002,'exponent of the columns')
}

// One relief. Light takes six heights for a height and two slopes, the beam
// gets all three from one formula. Both must describe the same surface.
{
 const fixed={grainSeed:8322,grainX:3,grainY:-7,grainPageX:1},{reliefHeight,reliefWave}=shared(['detail','pupil','probe'],['reliefHeight','reliefWave'],{fixed})
 let k=1,steep=0;const even=()=>(k=k*16807%2147483647)/2147483647
 for(const material of compositions.keys())for(let i=0;i<600;i++){
   const x=300*even()-150,y=300*even()-150,px=2**(13*even()-9),d=1e-5
   const z=(a,b)=>reliefHeight(a,b,px,8322.4,material),w=reliefWave(x,y,px,8322.4,material)
   const sx=(z(x+d,y)-z(x-d,y))/(2*d),sy=(z(x,y+d)-z(x,y-d))/(2*d)
   assert(Math.abs(w.x-z(x,y))<1e-12&&Math.hypot(w.y-sx,w.z-sy)<2e-5,'relief of material '+material+' at '+[x,y,px])
   steep=Math.max(steep,Math.hypot(sx,sy))
 }
 assert(steep>.8)
 console.log('The beam meets the relief that light shows, with slopes up to',steep.toFixed(2))
}

// Shells: every element's table holds exactly Z electrons.
for(const material of compositions.keys()){
 const t=table(3.1e-10,{material}),{Z}=compositions[material],{profile}=shared(['charge'],['profile'],{model:t})
 let sum=0
 // The element under the cursor has row 1. Row 0 is a nucleon.
 for(let i=0;i<952;i++){
   const r=2**((i+.5)/64-14.9)
   if(r<.5)sum+=4*Math.PI*r**3*profile(r*r,1)*Math.LN2/64
 }
 near(sum,Z,.012,'electrons of element '+Z)
}

// Nuclei: the radius of the charge in the kernel against measurement, root
// mean square, in fm (docs/materials.md names the tables).
const measured={6:2.4702,8:2.6991,13:3.0610,14:3.1224,16:3.2611,20:3.4776,22:3.5921,24:3.6452,26:3.7377,28:3.7757,29:3.8823,30:3.9283,47:4.5454,79:5.4371,82:5.5012}
for(const material of compositions.keys()){
 const {Z,A}=compositions[material],t=table(1.3e-14,{material}),[c,wide,alpha]=t.slice(16)
 // Slot 17 also carries the blur of the probe, .22 of its resolution.
 const skin=Math.sqrt(wide**2-(.22*t[27])**2)
 const rms=alpha>0?c*Math.sqrt(1.5*(2+5*alpha)/(2+3*alpha)):Math.sqrt(.6*c*c+1.4*Math.PI**2*skin**2)
 if(!alpha)near(c,1.12*Math.cbrt(A)-.86/Math.cbrt(A),1e-5,'half-density radius of A = '+A)
 near(rms,measured[Z],.025,'charge radius of Z = '+Z)
}
{
 // The profile of gold in the film: average on rings, undo the display.
 const w=192,h=128,n=24,W=2.2e-14
 let mean=new Float64Array(140),count=new Float64Array(140)
 for(const seed of [8322,17,404,90210,7,55,1234,777]){
   const p=frame(W,{material:5,seed},w,h,n),film=lens.batch(w,h,0,h,0,n),t=lens.prepare(false,w,h).model
   const unit=n*p[1311]*.56,step=W*1e15/w
   let edge=0,k=0
   for(let y=0;y<h;y++)for(const x of [0,1,w-2,w-1]){edge+=film[3*(y*w+x)];k++}
   edge=(edge/k/unit-.02)/1.6
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const s=(film[3*(y*w+x)]/unit-.02)/1.6,share=Math.min(1,Math.max(0,(s-edge)/(1-edge)))
     const r=Math.hypot(x+.5-w/2,y+.5-h/2)*step,i=Math.floor(r/.08)
     if(i<140){mean[i]+=(2**(share/t[15])-1)/t[13];count[i]++}
   }
 }
 mean=mean.map((v,i)=>v/Math.max(1,count[i]))
 let plateau=0,area=0
 for(let i=0;i<50;i++){plateau+=mean[i]*count[i];area+=count[i]}
 plateau/=area
 const cross=(q,level,from)=>{let i=from;while(q[i]>level)i++;return .08*(i-1+(q[i-1]-level)/(q[i-1]-q[i]))}
 const c=cross(mean,.5*plateau,40)+.04
 console.log('Gold nucleus in the film: half density at',c.toFixed(2),'fm')
 near(c,6.38,.05,'half-density radius of gold in the film')
 // One nucleus is grainy, the mean of many is not: the clouds of the
 // kernel's table, as nucleonCloud adds them up, against the Fermi density
 // in the same slab. It falls from a half to a tenth within a ln 9 = 1.19 fm.
 const sum=new Float64Array(140),seeds=900,A=197,radius=1.12*Math.cbrt(A)-.86/Math.cbrt(A)
 const {profile}=shared(['charge'],['profile'],{model:table(W,{material:5})})
 for(let seed=1;seed<=seeds;seed++){
   const t=table(W,{material:5,seed}),head=t[20],n=(t[21]-head)/4,rows=Array.from({length:n},(_,k)=>t.slice(head+4*k,head+4*k+4))
   for(let i=30;i<140;i++)for(let q=0;q<8;q++){
     const angle=(q+.37*seed)*Math.PI/4,x=.08*i*Math.cos(angle),y=.08*i*Math.sin(angle)
     for(const [a,b,,weight] of rows){
       const r2=((x-a)**2+(y-b)**2+t[37])*t[36]
       if(r2<.25)sum[i]+=t[24]*weight*profile(r2,0)/(8*seeds)
     }
   }
 }
 const fermi=Float64Array.from(sum,(_,i)=>{
   let v=0,all=0
   for(let z=-4.5;z<4.51;z+=.1){const w=Math.exp(-z*z/1.62);v+=w/(1+Math.exp((Math.hypot(.08*i,z)-radius)/.54));all+=w}
   return v/all
 })
 const [here,wanted]=[sum,fermi].map(q=>{
   const inner=q.slice(30,56).reduce((a,b)=>a+b)/26,half=cross(q,.5*inner,56)
   return {inner,half,skin:cross(q,.1*inner,56)-half}
 })
 console.log('Mean of',seeds,'gold nuclei:',Object.keys(here).map(k=>k+' '+here[k].toFixed(3)+' of '+wanted[k].toFixed(3)).join(', '))
 near(here.inner,wanted.inner,.05,'density inside gold');near(here.half,wanted.half,.02,'mean half-density radius of gold');near(here.skin,wanted.skin,.08,'skin of gold')
}
// A single proton keeps its measured radius of .84 fm.
near(Math.sqrt(12)/table(1.3e-14,{material:0})[23],.84,1e-5,'charge radius of the proton')

// Splitting. Find the parent of every parton by the distance that its row
// stores, over many protons. The rate per parent and half octave of distance
// is alpha_s at that distance times the colour factor of the parent.
{
 const rows=[]
 for(const W of [2.6e-15,6.5e-16,4e-17,1e-18]){
   let hits=0,trials=0,scale=0
   const field=W*1e15,d=field/50
   for(let seed=1;seed<=260;seed++){
     const t=table(W,{material:0,seed}),first=t[25],n=t[26]
     const q=Array.from({length:n},(_,i)=>{const [x,y,charge,glow,k]=t.slice(first+5*i,first+5*i+5);return {x,y,quark:charge>0,glow,b:1/Math.sqrt(k)}})
     // Children well above the resolution, close enough to stay in the table.
     const lo=2.6*d,hi=.36*field
     // A valence quark radiates from its own distance down, the others
     // from three half octaves below theirs.
     for(const a of q)if(Math.hypot(a.x,a.y)<.3*field)for(let o=0;o<72;o++){
       const b=2**(-.5*o);if(b<lo||b>hi||b>a.b*(a.b===1?.7072:.3))continue
       // A gluon at half a GeV would split more than once per step. The
       // kernel, like any cascade, stops at certainty.
       const colour=a.quark?1.134:2.625,rate=Math.min(1,colour*strongCoupling(hbarc/b))
       trials+=rate;scale+=rate/strongCoupling(hbarc/b)
       hits+=q.filter(c=>{const r=Math.hypot(c.x-a.x,c.y-a.y);return c!==a&&c.b<=b*1.0001&&c.b>b*.7070&&Math.abs(r/c.b-1)<1e-4}).length
     }
   }
   rows.push({W,'Q, GeV':+(hbarc/d).toPrecision(3),partons:hits,'alpha from the splittings':+(hits/scale).toPrecision(3),'alpha at one loop':+(trials/scale).toPrecision(3)})
   near(hits,trials,4.5/Math.sqrt(trials),'splittings at '+W)
 }
 console.table(rows)
 const alpha=rows.map(r=>r['alpha from the splittings'])
 assert(alpha.every((a,i)=>!i||a<alpha[i-1])&&alpha[0]>2.5*alpha.at(-1),'the coupling does not run')
}
// The glow between the partons follows the same coupling at the resolution.
for(const W of [2.6e-15,1e-16,5e-19])near(table(W,{material:0})[28],.35*strongCoupling(probeFacts(W,{side:1e6}).transfer*1e-9),2e-4,'glow at '+W)
console.log('Contrast laws hold in the sources, the tables and the film.')
