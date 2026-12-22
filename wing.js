// A comparative illustration in a single wing-local coordinate system.
// Venation follows the general Apis forewing plan (Porporato et al., 2014,
// fig. I). The developmental view illustrates the pupal epithelial stage
// (PMCID PMC8532292). Distances and colours are illustrative.
// The comparison represents two developmental stages of the same wing.
import {wingHit,wingId} from './continuum.js?v=2dd5bd0e76d4'
const {min,max,floor,sqrt,sin,cos,PI,round}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const TAU=2*PI
function hash(x,y,seed){
 let z=seed^Math.imul(x,0x23aa5213)^Math.imul(y,0x72aaef23)
 z=Math.imul(z^z>>>16,0x7feb352d)
 z=Math.imul(z^z>>>15,0x846ca68b)
 return ((z^z>>>16)>>>0)/4294967296
}
export const wingLimit=9
export const wingLayer=(z,pupal=false)=>pupal?2:z<2?0:1
export const hindwing=m=>Math.abs(wingId(m.continuum))===2
export function wingLabel(m){
 const id=wingId(m.continuum)
 return (id>0?'Left ':'Right ')+(Math.abs(id)===2?'hindwing':'forewing')
}
// Millimetres along the unrolled span, numerically equal to micrometres
// per chart unit. Both macro vertices and the scale bar use this transform.
export const wingAxes=hind=>hind?[8.9,6]:[12.5,4.3]
export const wingPitch=hind=>Math.hypot(...wingAxes(hind))
export const wingNotes=[
 'Amber veins divide the adult wing into compartments called cells. Zoom in to see the surface.',
 'Tiny hairlike projections called microtrichia catch the light. Change the aperture to see how diffraction limits detail.',
 'Pupal model. These epithelial cells secrete the wing cuticle during development. Select Adult to return to the same point.'
]
export function wingFrame(w,h,m){
 // Fit the original planform once. After a lock, changing the film
 // shape crops its short edge without rotating or refitting the optics.
 const aspect=m?.gateAspect??w/h
 const vertical=aspect<1/1.08,theta=vertical?-1.23:-.175
 const size=m?.deep?1e6*wingPitch(hindwing(m))/(m.deep.entry*2**wingLimit):
   vertical?min(.62,aspect*1.29):min(.86,1.86/aspect)
 const k=cos(theta)/size,l=sin(theta)/size
 return {theta,size,local:(x,y)=>[x*k+y*l,y*k-x*l]}
}
// Rim sampled as increasing x along both the costal and trailing margins.
// Use the same contours for viewport limits and the actual silhouette.
const leading=[[0,163],[13,148],[67,132],[118,113],[267,77],[371,50],[422,43],[474,40],[521,31],[606,21],[743,13],[846,15],[910,28],[955,55],[985,95],[996,131],[999,162]]
const trailing=[[0,163],[12,185],[33,192],[102,188],[160,191],[227,211],[311,250],[402,284],[480,312],[566,337],[621,345],[698,349],[762,344],[829,330],[888,303],[947,256],[987,206],[999,162]]
function profile(xs){
 const out=[]
 for(let j=0;j<xs.length-1;j++){
   const [x,y]=xs[j],[u,v]=xs[j+1],[x0,y0]=xs[max(0,j-1)],[u1,v1]=xs[min(xs.length-1,j+2)]
   for(let i=x;i<u;i++){
     const t=(i-x)/(u-x),a=(v-y0)/(u-x0),b=(v1-y)/(u1-x)
     out.push(y+(v-y)*t*t*(3-2*t)+(a*(1-t)-b*t)*t*(1-t)*(u-x))
   }
 }
 out.push(xs.at(-1)[1]);return out
}
const upper=profile(leading),lower=profile(trailing)
const anchorX=508,anchorY=173
// A shorter membrane with the same 1,000-unit chart and its own veins.
const halfWidth=x=>{
 const u=x/999
 return 1650/wingPitch(true)*(.032+(.39+.61*u)*sin(PI*u)**.48)
}
const backUpper=upper.map((_,x)=>anchorY-halfWidth(x))
const backLower=lower.map((_,x)=>anchorY+halfWidth(x))
const boundsFor=hind=>hind?[backUpper,backLower]:[upper,lower]
export function constrainWing(m,hind=hindwing(m)){
 m.z=clamp(m.z,0,wingLimit)
 const n=2**m.bits
 function bound(k,a,b){
   const l=BigInt(round(a*.001*n)),r=BigInt(round(b*.001*n))
   if(m[k]<l)m[k]=l
   if(m[k]>r)m[k]=r
 }
 bound('x',-anchorX,999-anchorX)
 const i=clamp(anchorX+Number(m.x)*1000/n,0,999)
 bound('y',wingSection(i,0,hind)-anchorY,wingSection(i,1,hind)-anchorY)
 return m
}
// A hit on the adult macro mesh contains its barycentrically interpolated
// position in the same wing chart. Older samples and the Wing button have
// no hit UVs and retain the complete planform as their initial view.
export function focusWing(m,u,v){
 const hit=wingHit(u,v)
 if(!hit)return m
 const bits=52,k=2**bits
 return constrainWing({...m,bits,z:4,x:BigInt(round((hit.x-anchorX*.001)*k)),y:BigInt(round((hit.y-anchorY*.001)*k))},Math.abs(hit.id)===2)
}
const veins=[
 [7.2,'M7 159 Q117 116 268 79 C337 60 369 50 419 45 Q457 42 484 43'],
 [5.3,'M8 168 Q143 123 291 90 C373 71 393 72 420 52 L484 43'],
 [3.7,'M484 43 Q627 21 763 20 C810 22 834 26 855 35'],
 [5.9,'M10 172 Q135 147 267 134 L302 137'],
 [4.9,'M17 180 Q118 166 230 170 C299 177 310 190 340 204 L354 211'],
 [5.1,'M296 138 Q303 130 312 116 C326 92 358 71 390 64'],
 [4.7,'M296 138 L334 141 Q382 164 448 165 L484 159 L517 163 C544 159 561 144 585 151 Q639 155 659 182'],
 [4.8,'M390 64 Q435 97 478 94 C544 98 559 86 614 86 Q706 93 780 69 C816 59 835 48 855 35'],
 [3.0,'M477 94 Q465 76 475 62 L493 39'],
 [3.4,'M507 95 L520 119 Q525 141 484 159'],
 [3.3,'M561 90 Q557 122 538 155'],
 [3.5,'M614 86 Q641 114 585 151'],
 [4.2,'M316 140 Q326 178 354 211 C374 214 392 217 421 212 Q484 206 532 236'],
 [3.4,'M448 165 Q460 182 427 211'],
 [3.5,'M554 151 L525 206 Q526 220 532 236'],
 [3.4,'M354 211 Q336 219 324 238'],
 [3.3,'M230 170 Q267 190 318 225 Q361 255 445 288'],
 [2.5,'M532 236 Q573 241 610 262'],
 [1.4,'M659 182 C698 211 700 217 718 225'],
 [1.5,'M478 94 C460 112 440 124 411 124 L334 141']
]
const hindVeins=[[0,0,.37,0],[.37,0,.58,.42],[.58,.42,.81,.58],[.81,.58,.97,0],[.42,-.5,.37,0],[.42,-.5,.72,-.51],[.72,-.51,.84,-1],[.72,-.51,.81,.58],[.58,.42,.53,-.52],[.37,0,.32,1]].map(([a,b,c,d])=>{
 const x=999*a,y=wingSection(x,(1-b)*.5,true),u=999*c,v=wingSection(u,(1-d)*.5,true)
 return [98/wingPitch(true),'M'+x+' '+y+' L'+u+' '+v]
})
// Reference thickness in nanometres for optics/wing-film.h.
export function wingThickness(u,y,key){
 const phase=TAU*floor(hash(0,0,key)*16777216)/16777216
 const radial=y+.12*u+.014*sin(9*u+phase)
 return 715+109*cos(phase+7.3*u+16*radial)+52*sin(23*u+30*radial)
            +15*cos(81*radial-9*u)+32*(1-u)
}
function site(i,j,seed){
 return [i+.5*(j&1)+.54*(hash(i,j,seed)-.5),j*.87+.57*(hash(i,j,seed+1)-.5)]
}
// Convex clipping against nearby bisectors rather than a regular hexagon tile.
// The points, nuclei and label speckles are indexed in tissue space.
export function epithelium(i,j,seed){
 const [x,y]=site(i,j,seed)
 let p=[[-2,-2],[2,-2],[2,2],[-2,2]]
 for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
   if(i===a&&j===b)continue
   const [u,v]=site(a,b,seed),dx=u-x,dy=v-y,d=(dx*dx+dy*dy)*.5
   if(d>2.5)continue
   const q=[]
   let [px,py]=p.at(-1),prev=px*dx+py*dy-d
   for(const [X,Y] of p){
     const side=X*dx+Y*dy-d
     if((side>0)!==(prev>0)){
       const t=prev/(prev-side)
       q.push([px+(X-px)*t,py+(Y-py)*t])
     }
     if(side<=0)q.push([X,Y])
     prev=side;px=X;py=Y
   }
   p=q
 }
 return {x,y,p}
}
// A 16-unit bin lists just the nearby vein capsules for a ray footprint.
// The chord error of a twice-differentiable curve with N equal steps is
// bounded by max |P″| / (8 N²). Bound the second derivative via the
// control polygon, then constrain the sag from mapping flat UVs onto
// the cupped membrane (0.51 u² + 5.9 v² mm). The second constraint is
// important even on perfectly straight hindwing veins.
function ribSteps(points){
 const n=points.length-1
 let curvature=0,sag=0
 for(let i=1;i<=n;i++){
   const [x,y]=points[i],[a,b]=points[i-1]
   sag=max(sag,Math.hypot(sqrt(.51)*(x-a),sqrt(5.9)*(y-b)))
   if(i===1)continue
   const [c,d]=points[i-2]
   curvature=max(curvature,Math.hypot(x-2*a+c,y-2*b+d))
 }
 // At most 0.35 chart units of planar deviation and 2.03 µm of sag.
 return Math.ceil(max(1,sqrt(n*(n-1)*curvature/(8*.35)),sag*n/90))
}
function eachVein(hind,step,append){
 for(const [width,d] of hind?hindVeins:veins){
   const tokens=d.match(/[MLCQ]|-?\d+(?:\.\d+)?/g)
   let point
   while(tokens.length){
     const op=tokens.shift()
     if(op==='M'){point=tokens.splice(0,2).map(Number);continue}
     const degree={L:1,Q:2,C:3}[op]
     const points=[point]
     for(let j=0;j<degree;j++)points.push(tokens.splice(0,2).map(Number))
     const length=points.slice(1).reduce((s,[x,y],j)=>s+Math.hypot(x-points[j][0],y-points[j][1]),0)
     const steps=step?max(1,Math.ceil(length/step)):ribSteps(points)
     for(let n=1;n<=steps;n++){
       const t=n/steps
       let curve=points
       while(curve.length>1)curve=curve.slice(1).map(([x,y],j)=>[x*t+(1-t)*curve[j][0],y*t+(1-t)*curve[j][1]])
       const [x,y]=point,[u,v]=point=curve[0],r=width*.5
       append(x,y,u,v,r)
     }
   }
 }
}
const ribs=[],venation=[]
export function macroVeins(hind=false){
 if(!ribs[+hind]){
   const segments=ribs[+hind]=[]
   eachVein(hind,0,(...segment)=>segments.push(segment))
 }
 return ribs[+hind]
}
export function wingSection(x,t,hind=false){
 const [upper,lower]=boundsFor(hind)
 const i=min(998,floor(x)),d=x-i
 const a=upper[i]*(1-d)+upper[i+1]*d,b=lower[i]*(1-d)+lower[i+1]*d
 return a+(b-a)*t
}
export function wingGeometry(hind=false){
 if(venation[+hind])return venation[+hind]
 const [upper,lower]=boundsFor(hind)
 const bins=Array.from({length:64*22},()=>[])
 const segments=[]
 eachVein(hind,2.5,(x,y,u,v,r)=>{
   const k=segments.length
   segments.push(x,y,u-x,v-y,r)
   for(let i=floor((min(x,u)-r)/16);i<=floor((max(x,u)+r)/16);i++){
     for(let j=floor((min(y,v)-r)/16);j<=floor((max(y,v)+r)/16);j++){
       if(i>=0&&i<64&&j>=0&&j<22)bins[j*64+i].push(k)
     }
   }
 })
 const head=2000+bins.length+1,base=head+bins.reduce((a,b)=>a+b.length,0)
 const a=new Float32Array(base+segments.length)
 a.set(upper,0);a.set(lower,1000);a.set(segments,base)
 let j=head
 for(let i=0;i<bins.length;i++){
   a[2000+i]=j
   for(const k of bins[i])a[j++]=base+k
 }
 a[2000+bins.length]=j
 return venation[+hind]=a
}
// Both chart types remain visible in the same ray tree. The signed
// rest-UV strip on a triangle selects the corresponding immutable table.
const secondChart=16384
export const wingWords=secondChart+10240
let tables
export function wingCharts(){
 if(!tables){
   const fore=wingGeometry(),hind=wingGeometry(true)
   if(fore.length>secondChart||hind.length>wingWords-secondChart)
     throw RangeError('Venation exceeds the lens heap')
   tables=new Float32Array(wingWords)
   tables.set(fore)
   tables.set(hind,secondChart)
 }
 return tables
}
export function wingProjection(m,w,h){
 const {theta,size}=wingFrame(w,h,m)
 const pixel=1000/(max(w,h)*size*2**m.z)
 return [cos(theta),sin(theta),pixel,anchorX+Number(m.x)*1000/2**m.bits,anchorY+Number(m.y)*1000/2**m.bits,wingLayer(m.z,m.pupal)]
}

// The zoom is relative to the whole wing. Physical sampling depends on
// the active canvas, the axis lengths of the mesh and the chosen pupil.
export const apertures=[.1,.25,.45]
export function objective(m,w,h){
 const na=m.na??.25
 const pitch=wingProjection(m,w,h)[2]*wingPitch(hindwing(m))
 // Incoherent, circular air objective. Match the Airy core's FWHM with
 // a Gaussian, then add the variance of a geometric defocus disk.
 const radius=Math.abs(m.offset||0)*na/sqrt(1-na*na)
 const sigma=[.63,.55,.46].map(lambda=>Math.hypot(.2183*lambda/na,radius/2)/pitch)
 return {pitch,na,sigma,rayleigh:.61*.55/na}
}
