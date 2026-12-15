// A comparative illustration in a single wing-local coordinate system.
// Venation follows the general Apis forewing plan (Porporato et al., 2014,
// fig. I). The developmental view illustrates the pupal epithelial stage
// (PMCID PMC8532292). Distances and colours are illustrative.
// The comparison represents two developmental stages of the same wing.
import {wingHit,wingId} from './continuum.js?v=0528f819f64b'
const {min,max,floor,sqrt,sin,cos,PI,abs,round}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)}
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
export function wingFrame(w,h){
 // The underlying coordinates are shared between portrait and landscape.
 const vertical=h>w*1.08,theta=vertical?-1.23:-.175
 const size=vertical?min(.62,w/h*1.29):min(.86,h/w*1.86)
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
function path(points){
 const p=new Path2D()
 p.moveTo(...points[0])
 for(let i=1;i<points.length;i++)p.lineTo(...points[i])
 p.closePath()
 return p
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
// Same seeded effective layer as optics/wing-film.h. During a drag
// approximate the objective as normally incident. The settled integrator
// evaluates the local slope of each ray and both polarization states.
export function wingThickness(u,y,key){
 const phase=TAU*floor(hash(0,0,key)*16777216)/16777216
 const radial=y+.12*u+.014*sin(9*u+phase)
 return 715+109*cos(phase+7.3*u+16*radial)+52*sin(23*u+30*radial)
            +15*cos(81*radial-9*u)+32*(1-u)
}
function membrane(ctx,m,bounds,dim,angle){
 const [upper,lower]=boundsFor(hindwing(m))
 const {l,r,t,b}=bounds,seed=m.seed
 const w=min(dim,max(4,Math.ceil((r-l)*dim/1000*2**m.z))),h=min(dim,max(4,Math.ceil((b-t)*dim/1000*2**m.z)))
 const patch=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
 patch.width=w;patch.height=h
 const c=patch.getContext('2d'),image=c.createImageData(w,h),px=image.data
 const dx=(r-l)/w,dy=(b-t)/h
 const noise=new Float32Array(65536)
 for(let i=0;i<65536;i++)noise[i]=hash(i,6,seed)
 function n(x,y){
   const i=floor(x),j=floor(y),u=x-i,v=y-j,a=(j&255)<<8,d=((j+1)&255)<<8,p=i&255,q=(i+1)&255
   return (noise[a+p]*(1-u)+noise[a+q]*u)*(1-v)+(noise[d+p]*(1-u)+noise[d+q]*u)*v
 }
 const slant=sin(angle)*.18
 const f=(.55/2.55)**2,minimum=(1-f)**2
 function film(phase){
   const value=2*f*(1-cos(phase))
   return value/(minimum+value)
 }
 const mix=1-smooth(1,7,m.z)*.54
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
   const x=l+(i+.5)*dx,y=t+(j+.5)*dy,I=round(x)
   const edge=min(y-upper[I],lower[I]-y)
   if(edge < -2)continue
   const wrink=n(x*.046,y*.049)+.35*n(x*.15,y*.12)+.11*n(x*.77,y*.64)+.05*n(x*3.8,y*3.6)
   const curl=y+.12*x+14*sin(.009*x+slant)+8*wrink
   const phase=2*TAU*1.55*wingThickness(x*.001,y*.001,seed)
   const ripple=.25*cos(curl*.57)+.19*sin(3*curl)+.1*cos(x*2.8+y*13+wrink*.45)
   const fringe=1-smooth(0,37,edge)
   const sheen=1+(.58*fringe+.18*sin(.023*x+.03*curl+cos(angle))+.17*wrink+.13*ripple)*mix
   const luminance=18+13*wrink+25*fringe+8*ripple+(.5-hash(round(x*8),round(y*8),seed))*14
   const shine=56*sheen
   px[k]=luminance+shine*(.22+6.3*film(phase/630)) + 27*fringe
   px[k+1]=luminance+shine*(.55+6.6*film(phase/550))
   px[k+2]=luminance+shine*(.62+6.7*film(phase/460)) - 26*fringe
   px[k+3]=222
 }
 c.putImageData(image,0,0)
 ctx.drawImage(patch,l,t,r-l,b-t)
}
function tubes(c,angle,pixel,hind){
 const lx=cos(angle),ly=sin(angle)
 const p=new Path2D('M410 50 Q442 33 512 36 C500 46 486 52 462 57 Q425 59 410 50Z')
 const paths=(hind?hindVeins:veins).map(([w,d])=>[w,new Path2D(d)])
 if(!hind){c.fillStyle='#653521';c.fill(p);paths.push([2,p])}
 const stops=[
   [3.6,-.38,'#12090a00'],[1.75,-.28,'#160a0d23'],[1.36,-.15,'#2f10127c'],
   [1.1,0,'#693524ff'],[.88,.04,'#b96d38ff'],[.62,.01,'#f1a556ff'],
   [.47,-.05,'#8a3c1dff'],[.2,-.21,'#e5994fff'],[.17,.27,'#ffeaa6ff'],[.04,.25,'#fff7deff']
 ]
 // Resolve the curved highlight and soft shadow only when the rib spans
 // enough pixels. Shade the same control paths at every magnification.
 const detail=pixel<.26?6:1
 const blend=(a,b,t)=>'#'+a.slice(1).match(/../g).map((hex,i)=>{
   const x=parseInt(hex,16),y=parseInt(b.slice(1+2*i,3+2*i),16)
   return round(x+(y-x)*t).toString(16).padStart(2,'0')
 }).join('')
 for(let j=1;j<stops.length;j++){
   const [start,offset,from]=stops[j-1],[end,target,to]=stops[j]
   const steps=j>7?1:detail
   for(let i=1;i<=steps;i++){
     const t=i/steps,shift=offset+(target-offset)*t,size=start+(end-start)*t
     c.strokeStyle=i===steps?to:blend(from,to,t)
     for(const [weight,path] of paths){
       c.lineWidth=max(pixel*.26,size*weight)
       c.save();c.translate(shift*lx*weight,shift*ly*weight);c.stroke(path);c.restore()
     }
   }
 }
}
// Keep grain in specimen space. A coarse scale gives the veins mottled
// pigment, a finer one breaks up highlights at high magnification.
let texture
function relief(c,m,pixel){
 if(!texture||texture.seed!==m.seed){
   const tile=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(256,256):document.createElement('canvas')
   tile.width=tile.height=256
   const ink=tile.getContext('2d'),stamp=ink.createImageData(256,256)
   for(let i=0;i<65536;i++){
     const q=hash(i,227,m.seed)
     const v=q>.5?255:0
     stamp.data.set([v,v,v,abs(q-.5)*71],i*4)
   }
   ink.putImageData(stamp,0,0)
   texture={seed:m.seed,tile}
 }
 const textureFill=c.createPattern(texture.tile,'repeat')
 if(!textureFill)return
 for(const s of [.47,.086]){
   if(s<pixel*.45)continue
   c.save()
   c.scale(s,s)
   c.globalAlpha=.64;c.fillStyle=textureFill
   c.fillRect(0,0,1000/s,351/s)
   c.restore()
 }
}
function hairs(c,m,{l,r,t,b},pixel,angle){
 // Jittered roots and distally directed tapered bristles, drawn in batches.
 if(pixel>2)return
 const [upper,lower]=boundsFor(hindwing(m))
 let a=new Path2D(),shine=new Path2D(),roots=new Path2D()
 const coarse=pixel>.49
 function paint(){
   c.save()
   if(coarse){
     c.strokeStyle='#321324a1';c.lineWidth=.49;c.stroke(a)
   }else{
     c.fillStyle='#35182e8b';c.translate(-.39*litX,-.39*litY);c.fill(a)
     c.translate(.36*litX,.36*litY);c.fillStyle='#421c28e9';c.fill(a)
     c.fillStyle='#49232caa';c.fill(roots)
     c.strokeStyle='#ffdba2c9';c.lineWidth=max(.066,pixel*.69);c.stroke(shine)
     c.strokeStyle='#ffc47691';c.stroke(roots)
   }
   c.restore()
   a=new Path2D();shine=new Path2D();roots=new Path2D()
 }
 const seed=m.seed,S=3.86
 const lo=floor(max(0,l-9)/S),hi=min(260,Math.ceil((r+8)/S))
 const litX=cos(angle),litY=sin(angle)
 for(let i=lo;i<=hi;i++){
   if(!(i%8))paint()
   for(let j=floor(max(t-8,0)/S);j<=(b+7)/S;j++){
     const x=(i+.87*hash(i,j,seed)+.12*cos(j))*S,y=(j+.83*hash(j,i,seed+7))*S
     const k=round(x)
     if(k<0||k>999||y<upper[k]||y>lower[k])continue
     const f=hash(i,j,seed+13)
     if(f>.44&&x<300)continue
     const len=(2.15+1.7*f)*(.65+.45*smooth(150,850,x))
     const dir=.003*(y-100)+.18*sin(x*.011+y*.017)+.59*(hash(i,j,seed+15)-.5)
     const vx=len*cos(dir),vy=len*sin(dir),w=.19+f*.11
     if(coarse){a.moveTo(x,y);a.lineTo(x+vx,y+vy);continue}
     a.moveTo(x,y+w);a.quadraticCurveTo(x+vx*.5,y+vy*.7+w,x+vx,y+vy)
     a.quadraticCurveTo(x+vx*.36,y+vy*.64-w*1.32,x,y-w);a.closePath()
     shine.moveTo(x+w*litX,y+w*litY);shine.quadraticCurveTo(x+vx*.48,y+vy*.6-w*.39,x+vx*.91,y+vy*.94)
     roots.moveTo(x+w*1.19,y);roots.arc(x,y,w*1.19,0,TAU)
   }
 }
 paint()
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
function epithelialSheet(c,m,{l,r,t,b},angle,pixel){
 const scale=.82,seed=m.seed
 c.save();c.scale(scale,scale)
 const lx=cos(angle),ly=sin(angle)
 const lo=floor(l/scale)-2,hi=Math.ceil(r/scale)+2
 for(let i=lo;i<=hi;i++)for(let j=floor(t/(scale*.87))-2;j<=b/(scale*.87)+2;j++){
   const {x,y,p}=epithelium(i,j,seed)
   c.save();c.translate(x,y)
   const tint=hash(i,j,seed+3),size=.122+.059*hash(i,j,seed+7)
   const shape=path(p)
   const body=c.createRadialGradient(-.09*lx,-.09*ly,.08,0,0,.64)
   body.addColorStop(0,'#090e28');body.addColorStop(.53,tint>.41?'#0e2d4b':'#0b3e49');body.addColorStop(1,tint>.41?'#148595':'#287b78')
   c.fillStyle=body;c.fill(shape)
   c.strokeStyle='#64ffdd4a';c.lineWidth=.089;c.stroke(shape)
   c.strokeStyle='#a4ffe5df';c.lineWidth=.019;c.stroke(shape)
   c.clip(shape)
   for(let k=0;k<34;k++){
     const u=hash(i,j,seed+47+k)-.5,v=hash(i,j,seed+97+k)-.5
     c.fillStyle=k%7?'#44ffd860':'#ffbc66c4'
     const radius=.003+hash(i,j,seed+156+k)**4*.018
     c.beginPath();c.arc(u,v,radius,0,TAU);c.fill()
   }
   c.rotate(4.55*tint)
   const core=c.createRadialGradient(.36*lx*size,.36*ly*size,.001,0,0,size*1.4)
   core.addColorStop(0,'#f0ceff');core.addColorStop(.34,'#af86ec')
   core.addColorStop(.59,'#7557b9');core.addColorStop(.74,'#bfa6ef');core.addColorStop(1,'#9375f200')
   c.fillStyle=core;c.beginPath();c.ellipse(0,0,size*1.4,size*1.2,0,0,TAU);c.fill()
   c.fillStyle='#432256ab';c.beginPath();c.arc(size*.29,-size*.14,size*.29,0,TAU);c.fill()
   if(pixel<.02){
     c.fillStyle='#fff2ff91'
     for(let k=0;k<15;k++){
       const a=TAU*hash(i,j,seed+k+241),r=size*sqrt(hash(i,j,seed+k+208))
       c.beginPath();c.arc(r*cos(a),r*sin(a),.007,0,TAU);c.fill()
     }
   }
   c.restore()
 }
 c.restore()
}
export function paintWing(c,m,w,h,quality=2){
 const {theta,size}=wingFrame(w,h)
 const k=max(w,h)*size*2**m.z/1000,pixel=1/k
 const x=anchorX+Number(m.x)*1000/(2**m.bits),y=anchorY+Number(m.y)*1000/(2**m.bits)
 const extentX=(abs(cos(theta))*w+abs(sin(theta))*h)*.5*pixel
 const extentY=(abs(sin(theta))*w+abs(cos(theta))*h)*.5*pixel
 const bounds={l:max(0,x-extentX-3*pixel),r:min(999,x+extentX+3*pixel),t:max(0,y-extentY-3*pixel),b:min(351,y+extentY+3*pixel)}
 const bg=c.createRadialGradient(w*.53,h*.42,0,w*.45,h*.53,max(w,h)*.64)
 bg.addColorStop(0,'#203341');bg.addColorStop(.58,'#0c1725');bg.addColorStop(1,'#040610')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.save();c.translate(w/2,h/2);c.rotate(theta);c.scale(k,k);c.translate(-x,-y)
 const angle=m.angle*PI/180
 c.lineJoin='round';c.lineCap='round'
 const hind=hindwing(m),[upper,lower]=boundsFor(hind)
 const rim=path([...upper.map((y,x)=>[x,y]),...lower.map((y,x)=>[x,y]).reverse()])
 c.save();c.clip(rim)
 if(m.pupal){
   // Bound the interactive preview cost when an entire developing wing
   // is visible. The settled image always samples the epithelial field.
   if(m.z>=5)epithelialSheet(c,m,bounds,angle,pixel)
   else{c.fillStyle='#379499';c.fill(rim)}
 }
 else{
   membrane(c,m,bounds,quality===1?185:quality===2?665:1360,angle)
   hairs(c,m,bounds,pixel,angle)
   tubes(c,angle,pixel,hind)
   if(quality>1&&pixel<1.04)relief(c,m,pixel)
 }
 c.restore()
 c.lineWidth=1.6;c.strokeStyle='#fcc179dc';c.stroke(rim)
 c.lineWidth=.6;c.strokeStyle='#fff1bb';c.stroke(rim)
 c.restore()
}

// Build a surface description for the optical renderer directly from the
// specimen contours. No Canvas pixels, highlights or baked shadows enter it.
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
export function wingProjection(m,w,h){
 const {theta,size}=wingFrame(w,h)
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
