// The skin of a car: flakes that shine where they face the light, panels that are
// not flat, dust on the sills, rain on the glass, and windows that show no sky
// where a path ends in them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {hulls,hullId,hullRow,hullTable} from '../dist/hull.js'
import {substanceId} from '../dist/substance.js'
import {hasFlakes,paintTone,setVehicle,templateOf,vehicleId} from '../dist/vehicles.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'

const atlas=read('dist/type.bin'),cams=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
function film(cam,s,items,{w=48,h=48,n=96,bounces,rain=0}={}){
 const f=yardFrame(s,items)
 if(bounces!==undefined)f.params[1032]=bounces
 f.params[48]=rain
 cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
 const out=cam.batch(w,h,0,h,0,n).slice(0,3*w*h)
 return (x0,y0,x1,y1)=>{let sum=0,k=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++,k++)sum+=out[3*(w*y+x)+1];return sum/k}
}
const grey=1+120*65793,wrong=[],check=(ok,text)=>{if(!ok)wrong.push(text);else if(process.env.SAY)console.log(text)}
for(const [i,cam] of cams.entries()){
 // One grey panel that leans back, the sun at two heights. The mirror image of the
 // sun itself is far from the eye in both, so only the flakes can tell them apart.
 const panel=(name,alt)=>{
   const s=yard({target:[0,1.2,0],lens:60,az:Math.PI,alt}),lean=.6
   return film(cam,s,[solid(0,1.2,4,7,3,3,.02,{id:substanceId(name),k:grey,tilt:-lean})])(16,16,32,32)
 }
 const near=panel('metallic-paint',1.02)/panel('car-paint',1.02),far=panel('metallic-paint',.12)/panel('car-paint',.12)
 check(near>1.1,`kernel ${i}: a metallic paint does not shine next to the image of the sun: ${near}`)
 check(far<.95,`kernel ${i}: it is not darker away from it: ${far}`)
 // The flank of a saloon as a mirror. Its upper half looks up and its lower half down.
 const s=yard({target:[0,.62,0],lens:85,distance:0,az:2.5,alt:.8}),own=hulls[hulls.findIndex(h=>h.name==='saloon')]
 const flank=film(cam,s,[solid(0,own.at[1],6,25,...own.half,{id:substanceId('mirror'),code:own.id,yaw:Math.PI/2})],{w:64,h:64,n:64})
 const rows=Array.from({length:64},(_,y)=>flank(28,y,36,y+1)),mid=y=>rows.slice(y-1,y+2).reduce((a,b)=>a+b)/3
 // .3 m above and below the eye on a flat door mirror the same horizon.
 const up=mid(26),down=mid(38)
 check(up>2.5*down,`kernel ${i}: a door mirrors the same above and below: ${up} ${down}`)
 // The same dark flank 1 cm longer than what counts as the body of a car. The road
 // leaves its dust on the lower part of some of them and never on the upper part.
 let low=0,high=0
 for(let c=0;c<8;c++){
   const side=long=>film(cam,s,[solid(0,own.at[1],6,25,own.half[0],own.half[1],long,{id:substanceId('car-paint'),code:own.id,yaw:Math.PI/2,k:1+(24+c)*65793})],{n:16})
   const clean=side(1.595),dusty=side(1.605)
   low=Math.max(low,dusty(20,31,28,36)/clean(20,31,28,36));high=Math.max(high,Math.abs(dusty(20,16,28,20)/clean(20,16,28,20)-1))
 }
 check(low>1.15,`kernel ${i}: no car has dusty sills: ${low}`)
 check(high<.05,`kernel ${i}: the dust reaches the windows: ${high}`)
 // A pane 60 cm away with a pale and a dark wall behind it. Beads of rain break its picture up.
 const pane2=rain=>{
   const y=yard({target:[0,1.3,0],lens:300,focus:.6,az:2.5,alt:.8}),out=film(cam,y,[solid(0,1.3,.6,25,.8,.6,.01,{id:96-200,k:.2}),solid(-2,1.3,6,7,2,3,.1,{id:substanceId('paint'),k:1+230*65793}),solid(2,1.3,6,7,2,3,.1,{id:substanceId('paint'),k:1+20*65793})],{n:64,rain})
   let rough=0;for(let y=8;y<40;y++)for(let x=8;x<40;x++)rough+=Math.abs(out(x,y,x+1,y+1)-out(x+1,y,x+2,y+1));return rough
 }
 const dry=pane2(0),wet=pane2(1)
 check(wet>1.5*dry,`kernel ${i}: rain leaves no beads on a pane: ${wet} ${dry}`)
 // A saloon whose path ends in its window. The sky is behind and above it.
 const t=templateOf(vehicleId('saloon'),'fr',-1),buf=new Float32Array(16*200)
 const count=setVehicle(buf,0,t,4,{x:0,z:5,c:0,d:1},{paint:paintTone(0x23262b),paint2:0,way:0,steer:0,night:false,brake:false,turn:0,back:false,beacon:0,lean:0})
 const car=Array.from({length:count},(_,j)=>[...buf.subarray(16*j,16*j+16)]),y=yard({target:[0,1.18,0],lens:110,az:2.5,alt:.8})
 const pane=bounces=>film(cam,y,car,{bounces})(20,20,28,28),sky=film(cam,yard({target:[0,1.18,0],pitch:-.3,lens:110,az:2.5,alt:.8}),car,{bounces:0})(20,20,28,28)
 const last=pane(0),deep=pane(10)
 check(last<.25*sky,`kernel ${i}: a window where a path ends is ${last}, the sky ${sky}, and the car inside ${deep}`)
}
assert(!wrong.length,wrong.join('\n '))
// Every body and every cabin of a car has bulging panels, and the card is told so.
const table=hullTable(),bodies=hulls.filter(h=>h.name.endsWith('-cabin'))
assert(bodies.length>12)
for(const {name} of bodies)for(const part of [name,name.slice(0,-6)])assert((table[hullRow*hullId(part)+1]&255)>5,part+' is flat')
assert.equal(table[1],0,'a block is flat')
// White and the paint of a taxi have no flakes, silver and dark blue have.
assert.deepEqual([0xf4f4f0,0xf2b21c,0xc0281e,0xb9c0c6,0x1d2f4d,0x3a3d40].map(c=>hasFlakes(paintTone(c))),[false,false,false,true,true,true])
console.log('paint: flakes, panels and windows of cars, two kernels')
