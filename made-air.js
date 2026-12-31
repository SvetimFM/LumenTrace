// The kinds of made things that live in the air: fire, smoke, steam and fountains. Here are
// the wood, the stones and the basins, and the light that a fire throws. What burns, rises
// and splashes is drawn by dist/plumes.js.
import {solidsOf as written,setPart} from './parts.js?v=a24778a34563'
import {splitWood} from './firewood.js?v=a24778a34563'
import {billets} from './fuel-bed.js?v=a24778a34563'
import {stoneRing,rim,charcoal} from './fieldstone.js?v=a24778a34563'
import {slotRadius,spoutReach} from './nozzle.js?v=a24778a34563'
import {lampLight} from './practical.js?v=a24778a34563'
const {cos,sin,PI}=Math,n=v=>+v.toFixed(4)
import {fires,fountains,nameOf,scaleOf,begins,streetHeat,valve,flowing} from './street-heat.js?v=a24778a34563'
export {fires,fountains,nameOf,scaleOf}
// A numeric size is applied by the common solid and light transforms.
// Only an explicit size triple is the responsibility of this maker.
const localScale=r=>Array.isArray(r.size)?scaleOf(r):1
export const vapours={
 'smoke:plume':{rise:6,wide:.6,thick:1,label:'Smoke',words:['smoke','column of smoke']},
 'smoke:wisp':{rise:1.6,wide:.14,thick:.6,label:'A wisp of smoke',words:['wisp','incense']},
 'steam:vent':{rise:3.4,wide:.45,thick:1.2,label:'Steam',words:['steam','vapour','steam vent']}
}
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
function drawn(lines,k){
 const A=[]
 for(const p of written(lines.join('\n')))setPart(A,put,p,{x:0,y:0,z:0,yaw:0,seed:1},{},[])
 if(k!==1)for(const q of A)for(const i of [0,1,2,4,5,6])q[i]*=k
 return A
}
const ring=(many,f)=>Array.from({length:many},(_,i)=>f(2*PI*i/many,i))
function hearth(level){
 // A broken ring of fieldstones, sunk far enough into the soil to keep
 // the low faces down. Small chips and char need only be built up close.
 const lines=['rod 0 .008 0 .407 .012 .407 paint #241d19']
 const rocks=['clod-round','clod-long','lump-tooth','clod-flat','lump-roof','clod-long','lump-keel']
 const stone=['sandstone #b0a195','concrete-cast #806f5b','brownstone #937466','limestone #a49e97']
 if(!level)for(let i=0;i<12;i++){
   const a=i*PI/6+.054*sin(3.8*i),d=.479+.031*sin(2.1*i),h= .069+.034*cos(3.6*i)
   const w=.098+.023*sin(1.55*i),l=.134+.018*sin(4*i)
   lines.push(`hull ${n(d*cos(a))} ${n(.95*h)} ${n(d*sin(a))} ${n(w)} ${n(h)} ${n(l)} ${stone[i%4]} r${n(-a*180/PI+14*sin(4*i))} t${n(15*cos(2*i))} =${rocks[i%7]}`)
 }
 // Each split billet has a flat split and two uneven shoulders.
 // Broken strips of char follow its grain, with the ends left bare.
 const billet=(A,B,width,seed)=>{
   const angle=Math.atan2(B[0]-A[0],B[2]-A[2]),u=cos(angle),v=-sin(angle)
   function point(t,x,y){
     return [n(A[0]+(B[0]-A[0])*t+u*x*width),n(A[1]+(B[1]-A[1])*t+y*width),
       n(A[2]+(B[2]-A[2])*t+v*x*width)].join(' ')
   }
   lines.push(`beam ${point(0,0,-.12)} ${point(1,0,-.12)} ${n(.76*width)} oak #6f452a d${n(.64*width)}`)
   if(!level)return
   for(const side of [-1,1]){
     const k=seed*19+side
     lines.push(`strut ${point(.046+.053*sin(k),side*.44,.11)} ${point(.99+.048*cos(k),side*.48,.12)} ${n(.54*width)} oak #251c18 >.14`)
   }
 }
 if(level<2)for(const [i,[a,b,w]] of billets.entries())billet(a,b,w,i+1)
 if(level===1){
   for(let i=0;i<8;i++){
     const a=2.4*i,d=.334+.03*sin(3*i)
     lines.push(`strut ${n(d*cos(a))} .059 ${n(d*sin(a))} ${n(.119*cos(a+2.45))} ${n(.32+.079*cos(3*a))} ${n(.119*sin(a+2.45))} ${n(.019+.008*cos(a))} oak #38241a >.47`)
   }
 }
 return lines
}
function rose(level){
 // A ring of eight jets on a common manifold, outside the hearth.
 const R=n(fountains.jet.wide*slotRadius)
 const lines=[
   `rod 0 .004 0 ${n(R+.082)} .005 ${n(R+.082)} cast-iron #282729 o.76`,
   'rod 0 .004 0 .135 .005 .135 cast-iron #282729'
 ]
 if(level)lines.push(
   'rod 0 .011 0 .125 .004 .125 stainless-steel o.41',
   'rod 0 .015 0 .046 .008 .046 brass >.18 o.58',
   `rod 0 .011 0 ${n(R+.077)} .004 ${n(R+.077)} stainless-steel o.93`,
   `rod 0 .011 0 ${n(R-.03)} .004 ${n(R-.03)} bronze o.927`)
 if(level===2){
   // Leave the middle of the slot open, with a radial grate on its lip.
   lines.push(...ring(56,a=>`box ${n((R+.011)*cos(a))} .012 ${n((R+.011)*sin(a))} .039 .003 .0065 stainless-steel r${n(-a*180/PI)}`))
 }
 return lines
}
const stand={
 campfire:hearth,
 bonfire:()=>[...ring(9,a=>`beam ${n(1.15*cos(a))} .05 ${n(1.15*sin(a))} ${n(-.1*cos(a))} 1.7 ${n(-.1*sin(a))} .07 oak #2a1c12`),
   ...ring(6,a=>`beam ${n(.8*cos(a))} .1 ${n(.8*sin(a))} ${n(.8*cos(a+2.1))} .14 ${n(.8*sin(a+2.1))} .1 oak #3a281a`),'rod 0 .02 0 1.3 .02 1.3 paint #17130f'],
 brazier:()=>['rod 0 .66 0 .27 .14 .27 steel-painted #1d1d1f o.8',...ring(3,a=>`beam ${n(.27*cos(a))} 0 ${n(.27*sin(a))} ${n(.2*cos(a))} .56 ${n(.2*sin(a))} .016 steel-painted #1d1d1f`),'rod 0 .7 0 .24 .06 .24 paint #1c0d06'],
 torch:()=>['rod 0 .77 0 .017 .77 .017 oak','rod 0 1.57 0 .05 .07 .05 steel-painted #241f1c'],
 basin:()=>['rod 0 .25 0 2 .25 2 limestone o.88','rod 0 .19 0 1.78 .19 1.78 glass-tinted #1d4a5c','rod 0 .3 0 .22 .3 .22 limestone','rod 0 .52 0 .1 .05 .1 bronze'],
 jet:rose,
 geyser:()=>['ball 0 0 0 1.4 .3 1.4 limestone #cdbfa2','rod 0 .3 0 .22 .02 .22 paint #1b2a2c']
}
// The local origin of an aimed jet is where it lands. The brass
// outlet is upstream. Rotate the whole assembly about the target.
function spout(level){
 const d=spoutReach
 const lines=[`rod 0 .014 ${d} .205 .019 .205 cast-iron #282729`]
 if(level)lines.push(`rod 0 .041 ${d} .147 .019 .147 stainless-steel`,
   `rod 0 .074 ${d} .083 .027 .083 brass >.31`,`rod 0 .103 ${d} .049 .006 .049 cast-iron #141c21`)
 return lines
}
function build(r,{level=2}={}){
 const make=r.does?.spout&&nameOf(r)==='jet'?spout:stand[nameOf(r)]
 if(!make)return []
 const k=localScale(r),solids=drawn(make(level),k)
 if(make===hearth&&level){
   stoneRing(solids,k,level-1)
   if(level===2){charcoal(solids,k);splitWood(solids,k)}
 }
 return solids
}
const offer=(rows,group)=>()=>Object.entries(rows).map(([name,{label,words,size}])=>({name,label,words,size,group}))
const vapour=kind=>({kind,build:()=>[],moves:()=>false,names:()=>Object.entries(vapours).filter(([k])=>k.startsWith(kind)).map(([k,{label,words,rise,wide}])=>({name:k.slice(kind.length+1),label,words,size:[2*wide,rise,2*wide],group:'Air'})),
 box:r=>{const {rise,wide}=vapours[r.what]??vapours['smoke:plume'];return {lo:[-wide,0,-wide],hi:[wide,rise,wide]}}})
export default [
 {kind:'fire',begins,names:offer(fires,'Air'),build,moves:()=>false,
   source:(r,s)=>streetHeat(s).byRecord.get(r),
   shade(r,s,part){
     if(nameOf(r)!=='campfire')return part
     const p=streetHeat(s).byRecord.get(r)
     if(!p)return part
     // The material index is the integer part. Two seven-bit powers
     // fit below it exactly even after the packet is rounded to f32.
     const scale=127*Math.min(1,p.light/(p.f.light*p.k*p.k))
     const heat=p.cells.map(a=>Math.round(scale*a.power))
     return (word,chart)=>{
       if(chart?.fuel!=null){
         const j=2*chart.fuel
         word[10]+=(heat[j]+128*heat[j+1])/32768
       }
       part(word,chart)
     }
   },
   ground(r,emit){
     if(nameOf(r)!=='campfire')return
     const k=scaleOf(r)
     emit(0,0,0,.304*k,.312*k,.087*k,.91)
     rim(k,(i,x,z,w,h,l,yaw)=>emit(x,z,yaw,.79*w,.83*l,.7*h,.96))
   },
   lights(r){
     const f=fires[nameOf(r)]??fires.campfire,k=localScale(r),wide=.28*f.k*k
     return [[0,(f.high+.45*f.k)*k,0,wide,...lampLight((r.does?.light??f.light*scaleOf(r)**2)*(k/scaleOf(r))**2,r.does?.kelvin??1900,wide)]]
   }},
 {kind:'fountain',begins,names:offer(fountains,'Air'),build,moves:()=>false,
   control:{icon:'water',label:'Water flow',on:flowing,patch:valve}},
 vapour('smoke'),vapour('steam')
]
