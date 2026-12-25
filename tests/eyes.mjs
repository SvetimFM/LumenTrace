// The other ways to see, asked of the kernel itself, against laws that we did not write:
// Beer and Lambert's for X-rays, the speed of light for the flash, and the balance of
// dist/heat.js (which tests/heat.mjs holds against measurements) for warmth.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,pack} from '../dist/world.js'
import {tree} from '../dist/streets.js'
import {sunlight} from '../dist/mapdata.js'
import {degrees,airAt,lightWay,packEyes} from '../dist/heat.js'
import {bat,soundLoss} from '../dist/waves.js'
import {beyondRed} from '../dist/eyes-film.js'
import {substanceId} from '../dist/substance.js'
import {front,solid,yard,yardFrame} from './finish-fixture.mjs'

const lens=engine(new WebAssembly.Module(read(new URL('../dist/lens.wasm',import.meta.url)))),type=read(new URL('../dist/type.bin',import.meta.url))
const {hypot,abs,exp,log10,PI}=Math
let shown=null
// What the middle of the picture brings back: three numbers of film.
function middle(set,items,n=4){
 const s=yard({eyesPalette:0,...set}),{params,geometry,dynamic}=yardFrame(s,items)
 packEyes(params,s)
 if(shown!==items){lens.upload(geometry,dynamic,type);shown=items}
 lens.set(params)
 const film=lens.batch(65,65,32,1,0,n)
 return [0,1,2].map(c=>film[3*32+c]/n)
}
const near=(a,b,share,what)=>assert(abs(a-b)<=share*abs(b),`${what}: ${a} instead of ${b}`)
const all=v=>v[0]+v[1]+v[2]

// 1. X-rays. NIST: mu/rho at 6 MeV is .00277 m2/kg in water, .00268 in concrete, .00306 in iron.
{
 const wall=(z,thick,o)=>solid(0,1.6,z,7,3,1.5,thick/2,{id:substanceId('concrete-cast'),...o})
 const one=[wall(5,.2)],two=[wall(5,.2),wall(7,.3)],lean=[wall(5,.2,{yaw:PI/3})],none=[solid(9,1,5,7,.1,.1,.1,{id:1})]
 near(exp(-all(middle({eyes:5},one))),exp(-.00268*2300*.2),.01,'what 20 cm of concrete let through')
 near(exp(-all(middle({eyes:5},two))),exp(-.00268*2300*.5),.01,'two walls take the product of what each lets through')
 near(all(middle({eyes:5},lean)),2*all(middle({eyes:5},one)),.02,'at 60 degrees the way through is twice as long')
 assert.equal(all(middle({eyes:5},none)),0,'air takes nothing')
 // A person of 25 cm of water, in front of a post and behind a wall.
 const flesh=middle({eyes:5},[solid(0,1.6,5,24,.125,.5,.125,{id:substanceId('skin')})])
 assert(flesh[0]>.5*.00277*1000*.25&&flesh[1]>0&&flesh[2]===0,'flesh, and a bone in its middle')
 const post=middle({eyes:5},[solid(0,1.6,5,22,.06,1.5,.06,{id:substanceId('steel-painted')})])
 assert(post[2]>.00306*7800*.004&&post[2]>5*post[1],'a post is iron')
}
// 2. The flash. On the ground its ring is where light has come in that time, lamp to ground.
{
 const items=[solid(9,1,5,7,.1,.1,.1,{id:1})],from=[0,3,6]
 for(const ns of [15,25,40]){
   let light=0,at=0
   for(let z=6.05;z<21;z+=.05){
     const way=hypot(z-from[2],from[1]),look=ns=>middle({eyes:4,eyesFrom:from,eyesTime:ns,target:[0,5,0],pitch:Math.atan2(5,z)},items,16)[1]
     // Less the faint light that stays, so that one sees the street.
     const v=(look(ns)-look(300))*way**3
     light+=v;at+=v*way
   }
   near(at/light,ns*lightWay,.01,`the ring after ${ns} ns, in metres`)
 }
 // In the shade of a wall it is dark at the time when light would come straight.
 const shade=[solid(0,1.5,8,7,2,1.5,.1,{id:1})],at=ns=>middle({eyes:4,eyesFrom:[0,1.5,6],eyesTime:ns,target:[0,5,0],pitch:Math.atan2(5,10)},shade,16)[1]
 assert(at(hypot(4,1.5)/lightWay)<.02,'the wall keeps the light')
}
// 3. Warmth: a slab in the sun and one in the shade, as dist/heat.js works them out.
{
 for(const name of ['concrete-cast','asphalt-new']){
   const s=yard({eyes:1,date:'2026-07-14',hour:14,temperature:25,sunMode:0});sunlight(s)
   const value=middle({eyes:1,date:s.date,hour:14,temperature:25,az:s.az,alt:s.alt,sunMode:0,pitch:.5},[solid(0,.05,3,7,2,.05,2,{id:substanceId(name)})],16)[0],t=degrees(value,airAt(s))
   assert(t>35&&t<72,`${name} in the sun of July is ${t.toFixed(1)} degrees`)
   const shade=degrees(middle({eyes:1,date:s.date,hour:14,temperature:25,az:s.az,alt:s.alt,sunMode:0,pitch:.5},[solid(0,.05,3,7,2,.05,2,{id:substanceId(name)}),solid(0,4,3,7,6,.05,6,{id:1})],16)[0],airAt(s))
   assert(shade<t-6&&shade>18,`${name} in the shade is ${shade.toFixed(1)}`)
 }
 // Skin in the shade is warm from inside.
 const skin=degrees(middle({eyes:1,hour:14,temperature:20},[solid(0,1.6,5,9,.4,.4,.4,{id:substanceId('skin')}),solid(0,4,3,7,6,.05,6,{id:1})],16)[0],20)
 assert(skin>28&&skin<36,`skin is ${skin.toFixed(1)}`)
}
// 4. Beyond red a lawn is white and the sky is black.
{
 const look=(eyes,items,o)=>{const [r,,b]=middle({eyes,...o},items,16);return eyes===2?beyondRed(r,b):.3*r+.6*middle({eyes,...o},items,16)[1]+.1*b}
 const lawn=[solid(0,.05,4,7,3,.05,3,{id:substanceId('lawn')})],wall=[solid(0,1.6,5,7,2,1.5,.1,{id:substanceId('concrete-cast')})]
 const leaf=look(2,lawn,{pitch:.4})/look(0,lawn,{pitch:.4}),stone=look(2,wall)/look(0,wall)
 // Clouds stay white there. The bluest of twelve places in the sky lies between them.
 const blue=Array.from({length:12},(_,i)=>({yaw:i*PI/6,pitch:-.7})).map(o=>{const [r,,b]=middle({eyes:0,...o},wall,16);return [r/b,o]}).sort((a,b)=>a[0]-b[0])[0][1]
 const sky=look(2,wall,blue)/look(0,wall,blue)
 if(process.argv.includes('--print'))console.log({leaf,stone,sky})
 assert(leaf>3*stone,'leaves are far lighter there than stone is')
 assert(sky<.35*stone,'the blue sky is dark there')
}
// 5. A bat's call falls with the square of the way and by what the air takes. The table of
// ISO 9613-2, decibels a kilometre: degrees, per cent, hertz.
{
 for(const [t,wet,tone,says] of [[10,70,8000,117],[20,70,8000,76.6],[30,70,8000,59.3],[15,20,8000,202],[15,50,8000,129],[15,80,8000,82.8],[10,70,1000,3.7],[20,70,4000,22.9]])
   near(1000*soundLoss(tone,t,wet),says,.03,`air of ${t} degrees and ${wet} per cent at ${tone} Hz`)
 const wall=(z,yaw=0)=>[solid(0,1.6,z+.1,7,3,1.5,.1,{id:substanceId('concrete-cast'),yaw})],call=items=>100*middle({eyes:8,temperature:20},items)[0]
 const five=call(wall(5)),ten=call(wall(10))
 near(five-ten,20*log10(2)+2*5*soundLoss(bat,20,60),.02,'ten metres are fainter than five by so many decibels')
 assert(call(wall(5,.6))<five-10,'a wall that looks aside throws the call away')
}
// 6. Radio. Friis' law in the numbers of engineers: 20 lg metres + 20 lg megahertz - 27.55.
// ITU-R P.2109: an old house takes 12.64 + 3.72 lg f + .96 lg2 f decibels, f in gigahertz.
{
 // The ground lies so deep that what it throws back is no fifth of a decibel.
 const wall=solid(0,1.6,5,7,3,1.5,.1,{id:substanceId('concrete-cast')}),dbm=(items,from,phone)=>75*middle({eyes:9,eyesSenders:{ground:-39,routers:phone?[]:[from],phones:phone?[from]:[]}},items,8)[+!!phone]-95
 const law=(from,mhz)=>20*log10(hypot(from[0],from[1]-1.6,from[2]-4.87))+20*log10(mhz)-27.55
 const from=[3,1.5,2],open=dbm([wall],from),lg=log10(2.44)
 assert(abs(open-(20-law(from,2437)))<.6,`wifi of 100 milliwatts: ${open}`)
 assert(abs(dbm([wall],from,true)-(17-law(from,1753)))<.6,'a phone of 50 milliwatts')
 const behind=dbm([wall,front(1.5,3.43,.8,4)],from)
 assert(abs(open-behind-(12.64+3.72*lg+.96*lg*lg))<.3,`the wall of a house takes ${open-behind} decibels`)
}
// 7. The way light swings. The sky by Rayleigh: strongest at a right angle to the sun, across
// the plane of sun and eye. A smooth floor by Fresnel: at Brewster's angle all of it lies flat.
{
 const far=[solid(9,1,5,7,.1,.1,.1,{id:1})],az=2.5,alt=.72
 const swing=(items,set)=>{const [a,b,c]=middle({eyes:10,...set},items,64),q=(2*a-b-c)/3,k=(b-c)/3**.5,all=(a+b+c)/3;return {share:hypot(q,k)/all,turn:Math.atan2(k,q)/2}}
 const up=.5,yaw=az+Math.acos(-Math.tan(up)*Math.tan(alt)),across=swing(far,{yaw,pitch:-up}),along=swing(far,{yaw:az,pitch:-alt+.1})
 if(process.argv.includes('--print'))console.log({across,along})
 assert(across.share>.45&&across.share<.85,`at a right angle to the sun ${across.share} of the blue light swings one way (skies have .5 to .8)`)
 assert(along.share<.1,'beside the sun there is no order')
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const d=[Math.sin(yaw)*Math.cos(up),Math.sin(up),Math.cos(yaw)*Math.cos(up)],sun=[Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt)]
 const e=cross(d,sun),side=cross(d,[0,1,0]),l=hypot(...side),x=dot(e,side)/l,y=dot(e,cross(side.map(v=>v/l),d)),off=across.turn-Math.atan2(y,x)
 assert(abs(Math.sin(off))<.05,`it swings across the plane of the sun, off by ${off}`)
 const floor=[solid(0,.05,4,7,3,.05,3,{id:substanceId('marble-dark')})],flat=swing(floor,{pitch:PI/2-Math.atan(1.5)})
 if(process.argv.includes('--print'))console.log({flat})
 assert(flat.share>.1&&abs(flat.turn)<.1,`the shine of a floor lies flat: ${flat.share}, ${flat.turn}`)
}
// 8. A flower: soft rays through one petal, through two and through a drop of water by Beer
// and Lambert's law (NIST: .5329 m2/kg in water at 10 kV), and the ring that a bee sees.
{
 const look=(way,rows,along=.9)=>{
   const s=Object.assign(generate(7,7707),{optic:0,yaw:0,pitch:0,target:[0,0,0],distance:.6,focus:.6,stop:128,lens:1200,bounces:1,eyes:way,eyesPalette:+(way===3)}),params=pack(s)
   params.fill(0,64,88);params.set([.02,.01,-.6,0,.4,.4,.4,0],64);packEyes(params,s)
   const items=[],verts=[]
   for(const [z,kind,r] of rows){
     if(kind===37){items.push([-r,-r,z-r,37,r,r,z+r,1,0,0,0,0,1,1,1,0]);continue}
     const i=verts.length/8
     items.push([-1,-1,z,kind,1,1,z,0,i,i+1,i+2,0,.7,.5,.05,0])
     for(const [x,y] of [[-1,-1],[0,1],[1,-1]])verts.push(x,y,z,.31,0,0,-1,along)
   }
   if(!verts.length)verts.push(...Array(8).fill(0))
   lens.upload(tree(items,0,true),new Float32Array(verts));lens.set(params);shown=null
   const film=lens.batch(17,17,8,1,0,4)
   return film[3*8]/4
 }
 const film=1.8,petal=film*.5329*.18
 near(look(5,[[0,31]]),petal,.01,'one petal')
 near(look(5,[[0,31],[.01,31]]),2*petal,.01,'two petals')
 near(look(5,[[0,37,.005]]),film*.5329*1000*.01,.02,'a centimetre of water')
 const tip=look(3,[[0,31]],.9),heart=look(3,[[0,31]],.2)
 assert(tip>5*heart,`the ring of a petal: ${tip} outside, ${heart} inside`)
}
console.log('eyes: X-rays, the flash, warmth, light beyond red, a call, radio and the way light swings follow their laws in the kernel')
