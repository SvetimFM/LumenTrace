// The gloss of a substance. Its Fresnel term is the exact one, no surface sends
// back more light than it gets, straight on it sends back what was measured,
// and the paths of a still, the formula of a moving frame and the image of a
// lamp all carry the same energy.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {substances,substanceId} from '../dist/substance.js'
import {declared,fresnel,measured,spectrum,word} from './colour-fixture.mjs'

const load=name=>new WebAssembly.Instance(new WebAssembly.Module(read('dist/'+name+'.wasm')),
 {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const lens=load('lens'),scalar=load('lens-scalar')
const white=[1,1,1],own=[-1,0,0]
// The kernel's own functions, see glossProbe() in optics/street.h.
function gloss(api,id,{ink=own,hidden=0,mu=1,l=[0,0,1],wide=0,paths=1,nm=0}={}){
 const p=api.glossProbe(id,...ink,hidden,mu,...l,wide,paths,nm)
 const v=[...new Float32Array(api.memory.buffer,p,15)],three=i=>v.slice(3*i,3*i+3)
 return {paths:three(0),look:three(1),below:three(2),fresnel:three(3),image:three(4)}
}
const cos=d=>Math.cos(d*Math.PI/180)
const glossy=substances.filter(s=>s.roughness<.7),matte=substances.filter(s=>s.roughness>=.7)

// M3. Metals from their measured n and k, in colour and in every spectral band,
// and the refractive index of everything else.
let metal=0,lane=0,glass=0
for(const s of substances){
 const c=declared.rows[s.id][1]
 const off=[]
 if(c.metal||c.under)for(let d=0;d<=85;d++){
   const exact=measured(c,cos(d)),got=gloss(lens,s.id,{mu:cos(d)}).fresnel
   for(let i=0;i<3;i++)metal=Math.max(metal,Math.abs(got[i]-exact[i]))
   if(d%5)continue
   const curve=spectrum(c,cos(d))
   for(let b=0;b<12;b++){
     const at=3+Math.round(2.5*b),mean=(curve[at-1]+curve[at]+curve[at+1])/3
     const [x,y,z]=gloss(lens,s.id,{mu:cos(d),nm:410+25*b}).fresnel
     assert(x===y&&y===z,'a lane is one number')
     // Straight on, a band is corrected for the colour that all twelve make.
     // Only what the angle adds is judged here.
     if(!d)off[b]=Math.abs(x-mean)
     lane=Math.max(lane,Math.abs(x-mean)-off[b])
   }
 }else if(s.roughness<.7){
   const r=Math.sqrt(word(s.id,'f0')),ior=(1+r)/(1-r)
   for(let d=0;d<=85;d++)glass=Math.max(glass,Math.abs(gloss(lens,s.id,{mu:cos(d)}).fresnel[1]-fresnel(ior,0,cos(d))))
 }
}
assert(metal<.015,'metals leave the Fresnel equations by '+metal)
assert(lane<.015,'metals in a spectral lane leave them by '+lane)
assert(glass<.01,'glass leaves them by '+glass)

// The integral of the image of a small light over all places of that light. The
// facets are drawn from the distribution of the lobe, not by the kernel.
function images(id,o,n=6000){
 const a2=o.a2,d=[-Math.sqrt(1-o.mu*o.mu),0,-o.mu],sum=[0,0,0]
 for(let i=0;i<n;i++){
   const u=(.5+i*.7548776662466927)%1,turn=2*Math.PI*((.5+i*.5698402909980532)%1)
   const t=Math.sqrt(a2*u/(1-u)),z=1/Math.sqrt(1+t*t),m=[t*z*Math.cos(turn),t*z*Math.sin(turn),z]
   const vh=-(d[0]*m[0]+d[2]*m[2]);if(vh<=0)continue
   const l=[d[0]+2*vh*m[0],2*vh*m[1],d[2]+2*vh*m[2]];if(l[2]<=0)continue
   const g=gloss(lens,id,{...o,l}).image,s=a2+(1-a2)*(1-z*z),density=a2/(Math.PI*s*s)*z/(4*vh)
   // The image is relative to the light that the lamp leaves on the surface.
   for(let c=0;c<3;c++)sum[c]+=g[c]*l[2]/Math.PI/density/n
 }
 return sum
}
// M4. A white sky all around, for the colour of the row and for the whitest
// paint, sharp and as rough as hidden relief makes it. M2: straight on, the
// gloss and what is below it are the measurement, in colour and in bands.
let most=0,ahead=0,apart=0,grazing=0,lamp=0,band=0
for(const s of glossy){
 const a2=Math.min(.5,s.roughness**4)
 for(const hidden of [0,.03,.25])for(const ink of [own,white])for(const d of [0,8,20,35,50,60,70,75,80,85,87,89]){
   const g=gloss(lens,s.id,{ink,hidden,mu:cos(d),paths:4000})
   for(let i=0;i<3;i++){
     most=Math.max(most,g.paths[i]+g.below[i],g.look[i]+g.below[i])
     const e=Math.abs(g.paths[i]-g.look[i])
     if(d<=70)apart=Math.max(apart,e);else grazing=Math.max(grazing,e)
     // A white metal has nothing below its gloss. However rough it is, all of
     // the light leaves again as a mirror image.
     if(d<=35&&ink===white&&word(s.id,'f0')>1)assert(g.paths[i]>.98&&g.look[i]>.98,s.name+' loses light: '+g.paths+', '+g.look)
     if(d===8&&ink===own){
       const want=word(s.id,['red','green','blue'][i])
       const e=Math.abs(g.paths[i]+g.below[i]-want)
       assert(e<.004+.02*want,s.name+' sends back '+(g.paths[i]+g.below[i])+' and not '+want)
       ahead=Math.max(ahead,e)
     }
   }
 }
 for(let b=0;b<12;b++){
   const want=word(s.id,'band'+b),g=gloss(lens,s.id,{mu:cos(8),paths:4000,nm:410+25*b})
   const e=Math.abs(g.paths[0]+g.below[0]-want);band=Math.max(band,e)
   assert(e<.004+.02*want,s.name+' band '+b+' sends back '+(g.paths[0]+g.below[0])+' and not '+want)
 }
 for(const d of [8,45,70,82]){
   const o={mu:cos(d),a2,ink:own},sum=images(s.id,o),g=gloss(lens,s.id,{...o,paths:4000})
   for(let i=0;i<3;i++){
     most=Math.max(most,sum[i]+g.below[i])
     lamp=Math.max(lamp,Math.abs(sum[i]-g.look[i]))
   }
 }
}
assert(most<=1.0005,'a surface sends back '+most+' of the light')
assert(apart<.02&&grazing<.055,'the still and the moving frame differ by '+apart+', '+grazing+' at grazing angles')
assert(lamp<.07,'the image of a lamp holds '+lamp+' more or less than the sky')

// Where nothing is traced, the look says how much of the sky a gloss shows. The
// paths of a still are the truth: on a wall, below an eave, on a roof and on the
// ground, with a relief that tilts the surface by up to a third. A ray that a
// relief sends into its own solid leaves again, so what looks down is not blue.
const unit=v=>v.map(x=>x/Math.hypot(...v)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],lean=(a,b,k)=>a.map((x,i)=>x+k*b[i])
const seq=(i,k)=>(.5+i*[.7548776662466927,.5698402909980532,.8191725133961645,.6710436067037893][k])%1
const sides={wall:[0,0,1],soffit:[0,-1,0],eave:[-.588,-.809,0],gable:[0,-.5,.866],roof:[0,.82,.57],ground:[0,1,0]}
const horizon=Object.fromEntries(Object.entries(sides).map(([name,v])=>{
 let square=0,count=0
 for(const s of glossy.filter(s=>s.roughness>.2)){
   const side=unit(v)
   for(let i=0;i<90;i++){
     const y=2*seq(i,0)-1,a=2*Math.PI*seq(i,1),r=Math.sqrt(1-y*y);let d=[r*Math.cos(a),y,r*Math.sin(a)]
     // Half of the views graze the surface.
     d=unit(lean(d,side,-dot(d,side)-Math.abs(dot(d,side))*(i%2?.15:1)))
     if(dot(d,side)>-.03)continue
     const g=[seq(i,2),seq(i,3),seq(i+77,2)].map(x=>.5*(x-.5)),n=unit(lean(lean(side,g,1),side,-dot(g,side)))
     const p=lens.skyProbe(s.id,...side,...n,...d,300)>>2,[still,look,share]=new Float32Array(lens.memory.buffer,p*4,3)
     square+=((look-still)*share)**2;count++
   }
 }
 return [name,Math.sqrt(square/count)]
}))
const limits={wall:.03,soffit:.01,eave:.045,gable:.04,roof:.06,ground:.09}
for(const [name,e] of Object.entries(horizon))assert(e<limits[name],'the gloss of a '+name+' misses the sky by '+e)

// Rougher rows have no gloss, and nothing is taken from their colour.
for(const s of matte){
 const g=gloss(lens,s.id,{mu:.3,paths:9})
 assert.deepEqual([g.paths,g.look,g.image],[[0,0,0],[0,0,0],[0,0,0]],s.name)
 g.below.forEach((v,i)=>assert.equal(v,word(s.id,['red','green','blue'][i])))
}
// The sun in a mirror is a small thing, and in a rough metal a wide glow. Both
// kernels say the same, bit by bit.
const sun={mu:cos(40),l:[Math.sin(-40*Math.PI/180),0,cos(40)],wide:.0000054},at=(name,turn)=>{
 const a=(turn-40)*Math.PI/180
 return gloss(lens,substanceId(name),{...sun,l:[Math.sin(a),0,Math.cos(a)]}).image[1]
}
const width=name=>{let d=0;while(at(name,d)>.5*at(name,0))d+=.05;return d}
const spread=['mirror','porcelain','stainless-steel','cast-iron'].map(width)
assert(spread[0]<.5&&spread[1]>spread[0]&&spread[2]>3*spread[1]&&spread[3]>1.5*spread[2],'the sun is '+spread+' degrees wide')
for(const s of glossy)for(const o of [{mu:.4,paths:50},{...sun,mu:.7,nm:535}])assert.deepEqual(gloss(lens,s.id,o),gloss(scalar,s.id,o),s.name)

console.log('Reflection passed.',glossy.length,'rows with a gloss. Metals within',metal.toFixed(4)+', in bands',lane.toFixed(4)+', glass',glass.toFixed(4)+
 '. At most',most.toFixed(5),'of the light comes back. Straight on within',ahead.toFixed(4)+', bands',band.toFixed(4)+
 '. Still and moving within',apart.toFixed(4)+', grazing',grazing.toFixed(4)+', lamps',lamp.toFixed(4)+'. The sky in it within',Object.entries(horizon).map(([k,v])=>v.toFixed(3)+' on a '+k).join(', ')+'. The sun is',spread.map(v=>v.toFixed(2)).join(', '),'degrees wide')
