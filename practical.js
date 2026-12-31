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
// Its last words are the air at the ground (dist/air.js).
export const planetOffset=1800
// Every planted instance retains the same physical entrance pupil.
// 1864..1887 are eight triples in their respective local frames.
export const plantingEyes=planetOffset+64
// The pane owns the wet interface at 320. Keep the full plant rig
// alongside its pupil even if both are mounted for one exposure.
export const plantingRig=plantingEyes+24
// A spectrum (four quads), physical bounds, and 32 timed impacts.
// Keep space for the active medium even under a linked camera.
export const waterOffset=plantingRig+24,waterWords=256
// Then words of their own for another way to see (dist/heat.js; not in 1200..1279, where the
// sampler writes the points of its next samples before every dispatch), for the weather
// (dist/weather.js, dist/plumes.js) and for the sky (dist/clouds.js).
export const eyesOffset=waterOffset+waterWords,eyesWords=32,weatherOffset=eyesOffset+eyesWords,cloudsOffset=weatherOffset+96
// 32 words of sky, followed by three independently lit screen faces.
export const displayAt=cloudsOffset+32
export const groundLightAt=cloudsOffset+63
const overflow=cloudsOffset+64
export const lampOffset=i=>i<8?256+8*i:overflow+8*(i-8)
export const packetSize=n=>overflow+8*Math.max(0,n-8)
const reach=25,cell=2*reach
// What a lamp puts into a record. The kernels light a point at the distance l
// with colour * 8r²/(l² + r²), and a lamp of P lumens gives it P/(4πl²) lux, so
// one number ties the picture to the units of a photometer. The pendants of the
// café on the pier set it: a table under them is as bright as EN 12464-1 asks
// of a restaurant. The camera sees rooms and streets with one exposure, as an
// eye does that has got used to a room, so daylight counts for less here than
// it measures outside.
export const luxPerUnit=750
// Planck's light of so many kelvin in the colours of the screen, with a
// luminance of 1. Linear between the rows.
const heat=[[1900,2.59,.63,0],[2400,2.12,.76,.11],[2700,1.91,.81,.19],[3000,1.75,.85,.27],[3500,1.55,.9,.4],[4000,1.41,.93,.53],[5000,1.21,.96,.76],[6500,1.04,.98,1.03],[9000,.91,.99,1.34]]
export function glowOf(kelvin){
 const i=Math.max(1,heat.findIndex(row=>row[0]>=kelvin)),[a,b]=[heat[i-1],heat[i]],t=Math.min(1,Math.max(0,(kelvin-a[0])/(b[0]-a[0])))
 return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t)
}
export const lampLight=(lumens,kelvin,radius)=>glowOf(kelvin).map(v=>v*lumens/(32*Math.PI*radius*radius*luxPerUnit))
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
 // Widely separated outliers can make a dense index uneconomical. A tower that is
 // floodlit across the town must not: nine by nine kilometres are still a grid.
 // Falling back to a linear scan leaves the numerical sum unchanged.
 const end=head+area+1+4*lamps.length
 const indexed=end<=maxPacket&&area<=32768+lamps.length
 if(head>maxPacket)throw RangeError('Light records exceed the district primitive budget')
 const b=new Float32Array(indexed?end:head)
 b.set(a.subarray(0,head));b[53]=n
 for(let i=0;i<lamps.length;i++){
   // A lamp of the street, or one of a room that has its own size and colour.
   const [x,y,z,id,radius=.31,r=14*power,g=7.7*power,h=3.52*power]=lamps[i]
   b.set([x,y,z,radius,r,g,h,id],lampOffset(i+direct))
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
