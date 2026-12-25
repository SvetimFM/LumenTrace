// Resolution is real. First the formulas of the kernels themselves: the
// point image of an objective against the exact Airy pattern, and two
// points at every probe. Then the picture: a film through a probe has to be
// the ideal film folded with the point image that the readout promises.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {airyRadius,bands,facts,objectiveAt,probeFacts} from '../dist/probe.js'
import {slideAt} from './probe-fixture.mjs'
import {shared} from './scalar-fixture.mjs'

// Bessel functions from their integral, exact enough to be the reference.
const bessel=(n,x)=>{let s=0;const k=240;for(let i=0;i<k;i++){const t=Math.PI*(i+.5)/k;s+=Math.cos(n*t-x*Math.sin(t))}return s/k}
const zero=3.8317060,exact=x=>x<1e-6?1:(2*bessel(1,x)/x)**2
const enclosed=x=>1-bessel(0,x)**2-bessel(1,x)**2
const u=new Float32Array(1408);u[1378]=.01
const {airySpot,airyPattern,columnSignal,partonSignal}=shared(['pupil','charge'],['airySpot','airyPattern','columnSignal','partonSignal'],{u})

// The energy inside the first three dark rings, for each band's own scale.
// The draw ends where 99 % of the light is inside.
const n=60000,draw=Array.from({length:n},(_,i)=>airySpot((i+.5)/n,(i*.38196601)%1))
for(const [c,key] of ['x','y','z'].entries()){
 const scale=zero*bands[1]/bands[c]
 let total=0
 const inside=[1,1.8309,2.655].map(()=>0)
 for(const q of draw){
   const w=q.band[key],x=Math.hypot(q.x,q.y)*scale
   total+=w;[1,1.8309,2.655].forEach((r,k)=>{if(x<r*zero)inside[k]+=w})
 }
 assert(Math.abs(total/n-1)<.012,'a band gains or loses light: '+total/n)
 inside.forEach((e,k)=>{
   const want=enclosed([1,1.8309,2.655][k]*zero)/.99
   assert(Math.abs(e/total-want)<.02,'encircled energy, band '+c+': '+e/total+' instead of '+want)
 })
}
for(let x=0;x<3;x+=.05)assert(Math.abs(airyPattern(x)-exact(x))<.0021,'core of the pattern at '+x)

// Two points in one profile: the valley between them over their peak.
const valley=(profile,gap)=>profile(gap/2)*2/(profile(0)+profile(gap))
const pairs=[]
function resolves(name,profile,limit,near,far){
 const merged=valley(profile,near*limit),apart=valley(profile,far*limit)
 pairs.push([name,limit,merged,apart])
 assert(merged>=1,name+' separates two points at '+near+' of its limit')
 assert(apart<.7,name+' cannot separate two points at '+far+' of its limit: '+apart)
}
for(const W of [2.2e-3,1e-4]){
 const radius=airyRadius(objectiveAt(W).na)
 resolves('light at '+W,r=>airyPattern(zero*r/radius),radius,.75,1.1)
}
// Rayleigh's criterion itself: a dip to 73.5 % at one Airy radius.
assert(Math.abs(valley(airyPattern,zero)-.735)<.02,'Rayleigh '+valley(airyPattern,zero))
{
 // A spot 1.3 nm between half maxima, as beamSignal draws it.
 const s=facts.scan.size/2.3548
 resolves('scan',r=>Math.exp(-r*r/(2*s*s)),facts.scan.size,.8,1.45)
}
for(const material of [0,5]){
 // Two columns alone in a cell of 4 nm, through the kernel's own sum.
 const size=probeFacts(1e-9,{material}).finest*1e9,s=size/2.3548
 const profile=gap=>{
   const m=new Float64Array(40+4097+8192)
   m.set([2,4,4,40,32,1,1/(2*s*s)])
   m.set([1,1,0,1, 1+gap,1,0,1],32)
   let k=40+4097
   for(let i=0;i<4096;i++){m[40+i]=k;for(let a=0;a<2;a++){m[k++]=a}}
   m[40+4096]=k
   return x=>columnSignalOf(m)(x,1,.001)
 }
 const near=profile(.8*size),far=profile(1.45*size)
 const dip=(f,gap)=>f(1+gap/2)*2/(f(1)+f(1+gap))
 pairs.push(['columns '+material,size*1e-9,dip(near,.8*size),dip(far,1.45*size)])
 assert(dip(near,.8*size)>=1&&dip(far,1.45*size)<.7,'columns of '+material+' '+dip(near,.8*size)+' '+dip(far,1.45*size))
}
function columnSignalOf(model){return shared(['charge'],['columnSignal'],{u,model}).columnSignal}
for(const W of [2.6e-15,6.5e-16,5e-19]){
 // Two quarks at the resolution d = W/50. Undo the logarithm of the display.
 const d=probeFacts(W,{side:1e6}).finest*1e15,span=60
 const signal=gap=>{
   const m=new Float64Array(64);m[25]=40;m[26]=2;m[27]=d;m[28]=0;m[29]=span;m[30]=0;m[39]=1/Math.log2(1+span)
   m.set([0,0,1,0,1, gap,0,1,0,1],40)
   const {partonSignal}=shared(['charge'],['partonSignal'],{u,model:m})
   return x=>(2**(partonSignal(x,0)*Math.log2(1+span))-1)/span
 }
 const dip=(f,gap)=>f(gap/2)*2/(f(0)+f(gap))
 const a=dip(signal(.8*d),.8*d),b=dip(signal(1.45*d),1.45*d)
 pairs.push(['partons at '+W,d*1e-15,a,b])
 assert(a>=1&&b<.7,'partons at '+W+' '+a+' '+b)
}
console.table(pairs.map(([probe,limit,merged,apart])=>({probe,limit:limit.toPrecision(3),'valley, too close':merged.toFixed(3),'valley, apart':apart.toFixed(3)})))

// The picture itself. Fold an ideal film with the point image and compare
// it with the film that the kernel exposes through the probe.
const w=144,h=96
function films(lens,W,kind,material,samples,change){
 const {scene}=slideAt(kind,W,{w,h,material})
 const {params,geometry,dynamic}=sceneFrame(scene,{aspect:w/h,samples,bounces:0})
 lens.upload(geometry,dynamic)
 const expose=set=>{
   const p=params.slice();change?.(p);set(p);lens.set(p)
   const sum=new Float64Array(w*h*3)
   for(let first=0;first<samples;first+=32)lens.batch(w,h,0,h,first,Math.min(32,samples-first)).forEach((v,i)=>sum[i]+=v/samples)
   return sum
 }
 return expose
}
function fold(film,kernel,c,reach){
 const out=new Float64Array(w*h)
 for(let y=reach;y<h-reach;y++)for(let x=reach;x<w-reach;x++){
   let s=0
   for(let j=-reach,k=0;j<=reach;j++)for(let i=-reach;i<=reach;i++,k++)s+=kernel[k]*film[3*((y+j)*w+x+i)+c]
   out[y*w+x]=s
 }
 return out
}
function pattern(profile,reach){
 const q=5,k=[]
 for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
   let s=0
   for(let b=0;b<q;b++)for(let a=0;a<q;a++)s+=profile(Math.hypot(i+(a-2)/q,j+(b-2)/q))
   k.push(s)
 }
 const total=k.reduce((a,b)=>a+b)
 return k.map(x=>x/total)
}
const distance=(a,b,c,reach)=>{
 let s=0,m=0,k=0
 for(let y=reach;y<h-reach;y++)for(let x=reach;x<w-reach;x++){const i=y*w+x;s+=Math.abs(a[3*i+c]-b(i));m+=a[3*i+c];k++}
 return s/m
}
const [lens,scalar]=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
// The width that the kernels receive is the one that the readout promises.
// Light and the two beams arrive in the packet, scattering in the table.
{
 let checked=0
 for(const material of [0,3,5])for(let W=2e-4;W>=5e-19;W/=2){
   const {scene}=slideAt([1,,,5,,2][material]??0,W,{w:96,h:64,material}),{params,geometry,dynamic}=sceneFrame(scene,{aspect:1.5})
   const {key,finest,share}=probeFacts(params[1280],{material})
   lens.upload(geometry,dynamic);lens.set(params)
   const {model}=lens.prepare(false,96,64),nm=v=>v*2.3548e-9
   const has=key==='light'?params[1378]*params[1280]:key==='scan'?nm(params[1377]):key==='columns'?nm(params[1385]):model[key==='charge'?14:27]*(key==='charge'?1e-9:1e-15)
   assert(Math.abs(has/finest-1)<1e-4,key+' at '+W+' has '+has+' and promises '+finest)
   // Beside the leading probe the others keep a width of their own.
   if(share.light>0)assert(params[1378]>0)
   if(share.light<1)assert(params[1377]>0&&params[1385]>0)
   checked++
 }
 console.log(checked,'fields give the kernels the detail of the readout')
}
// The other kernel must expose the same film, so what follows holds for both.
const same=(W,kind,material,change)=>assert.deepEqual(films(scalar,W,kind,material,4)(change),films(lens,W,kind,material,4)(change),'the kernels differ at '+W)
{
 // The turret's green disk is 1.8 pixels wide here. Without a slope
 // through the relief the pupil only spreads the film.
 const W=120e-6,radius=.0125,reach=20
 const expose=films(lens,W,1,undefined,192,p=>{p[1379]=0;p[1313]=0})
 const ideal=expose(p=>p[1378]=0),seen=expose(p=>p[1378]=radius)
 for(const c of [0,1,2]){
   const k=pattern(r=>exact(zero*r/(radius*w*bands[c]/bands[1])),reach)
   const folded=fold(ideal,k,c,reach),off=distance(seen,i=>folded[i],c,reach),bare=distance(seen,i=>ideal[3*i+c],c,reach)
   console.log('light, band',c,'against the fold',off.toFixed(4),'against no lens',bare.toFixed(4))
   assert(off<.045&&off<.2*bare,'the lens is not an Airy pattern in band '+c)
 }
 same(W,1,undefined,()=>{})
}
{
 // Widen the electron spot to be able to see it on a small film.
 const W=8e-6,sigma=90,reach=6
 const expose=films(lens,W,0,undefined,96)
 const ideal=expose(p=>p[1377]=0),seen=expose(p=>p[1377]=sigma)
 const s=sigma/(W*1e9/w),k=pattern(r=>Math.exp(-r*r/(2*s*s)),reach),folded=fold(ideal,k,1,reach)
 const off=distance(seen,i=>folded[i],1,reach),bare=distance(seen,i=>ideal[3*i+1],1,reach)
 console.log('electron spot against the fold',off.toFixed(4),'against a sharp one',bare.toFixed(4))
 assert(off<.05&&off<.25*bare,'the scan does not have the promised spot')
 same(W,0,undefined,p=>p[1377]=sigma)
}
{
 // The finest rows of gold seen end on are 0.144 nm apart. A normal spot
 // of width s lowers the contrast of a wave of period d by exp(-2(pi s/d)^2).
 const W=2.4e-9
 const expose=films(lens,W,2,5,32)
 const spread=film=>{const m=film.reduce((a,b)=>a+b)/film.length;return Math.sqrt(film.reduce((a,b)=>a+(b-m)**2,0)/film.length)/m}
 const own=probeFacts(W,{material:5}).finest*1e9/2.3548,narrow=spread(expose(()=>{}))
 const wide=spread(expose(p=>p[1385]=.12))
 console.log('columns: contrast',narrow.toFixed(3),'with a beam of '+(own*1e3).toFixed(0)+' pm,',wide.toFixed(4),'with 120 pm')
 assert(narrow>.5,'the columns of gold are not resolved')
 assert(wide<.06,'columns stay visible through a beam that covers them')
 same(W,2,5,()=>{})
}
