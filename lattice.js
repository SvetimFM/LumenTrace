import {compositions} from './composition.js?v=0e2865b371bb'
import {cell} from './continuum.js?v=0e2865b371bb'
// The structural motifs in optics/molecule.h are periodic. Orient each
// material once. Integer plane counts per 4096 nm parent tile give the
// neighbouring tile *exactly* the same phase, including on negative faces.
// Transverse coordinates and cell centres stay in signed 2^-80 metre ticks
// until their difference is small enough to upload to the device.
const spacing=compositions.map(model=>model.period)
const tile=4096
// 4096 nm = 8/1953125 m.
const unit=1n<<83n,den=1953125n
const nearest=(x,d)=>x<0n?-((-x+d/2n)/d):(x+d/2n)/d
const ticks=2**80
export const metric=v=>BigInt(Math.round(v*ticks))
// Convert a slide relative dyadic position times its nominal span
// directly to ticks. Downcasting the absolute centre first erases nearby
// sites in old bookmarks with a large integer part.
export const slideTicks=(n,bits,nm)=>nearest((n*BigInt(nm))<<80n,1000000000n<<BigInt(bits))
export function nanoTicks(n){
 const q=n*den,i=q>>83n
 return [Number(BigInt.asUintN(83,q))*tile/2**83,Number(i&65535n),Number(i>>16n&65535n)]
}
// The residual inside a 4096 nm tile has ~0.24 pm float32 spacing.
// Rebase it at the sensor origin in signed ticks first. Moving the lock
// on an unchanged film must not move the cast shadow of a single chain.
export function nanoOrigin(point,J,field,u,v){
 return point.flatMap((value,i)=>nanoTicks(value-metric((J[i]*u+J[i+2]*v)*field)))
}
export function lattice(material,seed,[x,y]){
 const [w,h]=spacing[material]
 // Rotate the integer basis, not the point. The fractional phase then
 // uses exact integer arithmetic even a million metres from the origin.
 const [u,v]=[[4,3],[12,5],[15,8],[21,20],[24,7],[35,12],[40,9],[45,28]][(seed>>>2)&7]
 const p=seed&1?-v:v,r=tile/Math.hypot(u,p)
 const axes=[u*r/w,p*r/h,-p*r/w,u*r/h].map(Math.round)
 const [a,b,c,d]=axes.map(BigInt),det=(a*d-b*c)*den
 const i=nearest((a*x+c*y)*den,unit),j=nearest((b*x+d*y)*den,unit)
 const dx=nearest((d*i-c*j)*unit,det)-x,dy=nearest((a*j-b*i)*unit,det)-y
 return {offset:[dx,dy],cell:[String(i),String(j)],axes:axes.map(x=>x/tile)}
}

// The signed address is independent of the 32-bit shading key. Keep the
// high bits until the final kernel hand-off. A site within a section is
// measured relative to its optically unresolved, representative core.
export function putLattice(u,{axes,offset,cell}){
 const parts=cell.flatMap(x=>[Number(BigInt(x)&65535n),Number(BigInt(x)>>16n&65535n)])
 u.set([1,...offset.map(x=>-Number(x)*1e9/ticks),...axes,...parts],1565)
}

const zero=['0','0']
export function moveSample(previous=zero,J,field,dx,dy,px,py){
 // Quantize the endpoints, never the length of a gesture. This makes
 // A → B → C → A close exactly even for fractional CSS coordinates.
 const at=(i,x,y)=>metric((J[i]*x+J[i+2]*y)*field)
 const sample=previous.map((word,i)=>String(BigInt(word)+at(i,dx,dy)-at(i,px,py)))
 if(sample.some(x=>x!=='0'))return sample
}
export function sampleName(id,sample){
 if(!sample)return {id}
 const suffix=cell([BigInt(sample[0]),BigInt(sample[1]),0n],80).slice(0,3).join('/')
 return {parent:id,id:id+'@'+suffix}
}
export const validSample=a=>Array.isArray(a)&&a.length===2&&a.every(x=>typeof x==='string'&&/^(0|-?[1-9]\d{0,22})$/.test(x)&&Math.abs(Number(x))<=.05*ticks)

export const displacement=(model,sample=zero,relay=1)=>
 model.offset.map((x,i)=>(Number(x)*relay+Number(sample[i]))/ticks)
export function materialPoint(material,seed,position,sample){
 const root=position.map(v=>typeof v==='bigint'?v:metric(v))
 const model=lattice(material,seed,root)
 const point=root.map((x,i)=>x+model.offset[i]+BigInt(sample?.[i]??0))
 const selected=sample?lattice(material,seed,point):
   {...model,offset:[0n,0n]}
 return {model,selected,point}
}

// A point and the nearest illustrated core have different addresses.
// Retain the signed offset, including when the nearest core belongs to
// the next cell. Nothing below changes a pick unless explicitly asked.
function coreSample(sample=zero,selected){
 const next=sample.map((n,i)=>String(BigInt(n)+selected.offset[i]))
 if(next.some(x=>x!=='0'))return next
}
export function coreInfo({id,parent},sample,selected){
 if(!sample)return {core:id,coreDistance:0}
 const core=sampleName(parent??id,coreSample(sample,selected)).id
 return {core,coreDistance:Math.hypot(...selected.offset.map(Number))/ticks}
}
export function screen(J,offset){
 const [a,b,c,d]=J,[x,y]=offset
 const det=a*d-b*c
 return Math.abs(det)>1e-12?[(d*x-c*y)/det,(a*y-b*x)/det]:offset
}
export function followCore(sample,selected,J,field,u,v,w,h){
 const [dx,dy]=screen(J,selected.offset.map(x=>Number(x)/ticks))
 u+=dx/field;v+=dy/field
 const side=Math.max(w,h)
 if(Math.abs(u)>w/(2*side)||Math.abs(v)>h/(2*side))
   throw RangeError('Widen the field to include the nearest highlighted atom.')
 return {u,v,sample:coreSample(sample,selected)}
}
