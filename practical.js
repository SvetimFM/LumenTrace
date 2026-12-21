// Light records are [xyz, radius, linear RGB, terminal id]. Keep the
// first eight inline for older scene packets. Additional records follow
// the camera and material parameters. The 30,000-primitive district
// budget allows at most 15,000 two-part luminaires, plus 40 props and
// four pendants. Each maps to four receiver cells, even on a boundary.
export const maxPacket=196608
// Inline slots 0..23 use 64..255 for materials and 1408..1551 for
// rest transforms. 1552..1575 belong to continuous surfaces and the
// instrument. Overflow is packed before the variable length light list.
export const propOffset=i=>i<24?64+8*i:1576+8*(i-24)
export const coatOffset=i=>i<24?1408+6*i:1704+6*(i-24)
// 1800..1863 hold the enclosing Earth frame independently of the
// camera mount, section detector, optical pupil and embedded lamps.
export const planetOffset=1800
// Every planted instance retains the same physical entrance pupil.
// 1864..1887 are eight triples in their respective local frames.
export const plantingEyes=planetOffset+64
// The pane owns the wet interface at 320. Keep the full plant rig
// alongside its pupil even if both are mounted for one exposure.
export const plantingRig=plantingEyes+24
// A spectrum (eight quads), physical bounds, and eight timed impacts.
// Keep space for the active medium even under a linked camera.
export const waterOffset=plantingRig+24,waterWords=256
const overflow=waterOffset+waterWords
export const lampOffset=i=>i<8?256+8*i:overflow+8*(i-8)
export const packetSize=n=>overflow+8*Math.max(0,n-8)
const reach=25,cell=2*reach
export function indexLights(a,lamps,power){
 const direct=a[53],n=direct+lamps.length
 const head=packetSize(n)
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 // Partition the same rounded positions that the two kernels will see.
 const corners=new Int32Array(2*lamps.length)
 for(let i=0;i<lamps.length;i++){
   const [x,,z]=lamps[i]
   const u=Math.floor((Math.fround(x)-reach)/cell),v=Math.floor((Math.fround(z)-reach)/cell)
   x0=Math.min(x0,u);z0=Math.min(z0,v)
   x1=Math.max(x1,u+1);z1=Math.max(z1,v+1)
   corners.set([u,v],2*i)
 }
 const nx=x1+1-x0,nz=z1+1-z0,area=nx*nz
 // Widely separated outliers can make a dense index uneconomical.
 // Falling back to a linear scan leaves the numerical sum unchanged.
 const end=head+area+1+4*lamps.length
 const indexed=end<=maxPacket&&area<=4096+lamps.length
 if(head>maxPacket)throw RangeError('Light records exceed the district primitive budget')
 const b=new Float32Array(indexed?end:head)
 b.set(a.subarray(0,head));b[53]=n
 for(let i=0;i<lamps.length;i++){
   const [x,y,z,id]=lamps[i]
   b.set([x,y,z,.31,14*power,7.7*power,3.52*power,id],lampOffset(i+direct))
 }
 if(!indexed)return b
 b.set([head,x0,z0,nx,nz,direct,n],1395)
 // Absolute indices avoid pointer arithmetic in the inner lighting loop.
 const next=new Uint32Array(area)
 const offsets=[0,1,nx,nx+1]
 for(let i=0;i<lamps.length;i++){
   const k=corners[2*i]-x0+nx*(corners[2*i+1]-z0)
   for(const j of offsets)next[k+j]++
 }
 let at=head+area+1
 for(let j=0;j<area;j++){
   b[head+j]=at;at+=next[j];next[j]=b[head+j]
 }
 b[head+area]=at
 for(let i=0;i<lamps.length;i++){
   const k=corners[2*i]-x0+nx*(corners[2*i+1]-z0)
   for(const j of offsets)b[next[k+j]++]=lampOffset(i+direct)
 }
 return b
}
