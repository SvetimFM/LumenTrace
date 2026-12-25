// Dipped beams light the road as the rule says: the points of the table on a screen,
// 10 lux at 50 m on the near side, the same from the kernel with its shadows, and
// nothing by day.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {beamsAt,beamsOf,chosen,lampsOf,withBeams,HEADS,STOPS,BEAM_WORDS} from '../dist/beams.js'
import {setVehicle,templateOf,vehicleId} from '../dist/vehicles.js'
import {substanceId} from '../dist/substance.js'
import {luxPerUnit} from '../dist/practical.js'
import {tree} from '../dist/streets.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'
const file=path=>new URL('../'+path,import.meta.url)
// The one text of both kernels, as JavaScript.
const text=read(file('optics/beams.wgsl'),'utf8')
const script=text.replace(/fn (\w+)\(([^)]*)\)->\w+\{/g,(_,name,list)=>`function ${name}(${list.replace(/:\w+/g,'')}){`)
 .replace(/\b(?:let|var) (\w+):\w+/g,'let $1').replace(/\b(0x[\da-f]+|\d+)u\b/g,'$1')
const make=new Function('u',`const {max,min,exp,abs,sqrt}=Math,u32=Math.floor,f32=x=>x,select=(a,b,t)=>t?b:a,vec3f=(x,y,z)=>({x,y,z}),
 smoothstep=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 ${script}
 return {headlight,beamFlux,beamColour,lampLook}`)
const {headlight,lampLook}=make([])
assert(read(file('dist/viewfinder.wgsl'),'utf8').includes(text),'the shader has another text')

// 1. UN Regulation 112, 6.2.4 (class B) and Regulation 149, 5.3.1, table 8, in candela for one
//    lamp. Degrees to the near side and up; the table is for the right.
const table=[
 ['B50L',-3.43,.57,0,350],['BR',2.5,1,0,1750],['75R',1.15,-.57,10100],['50R',1.72,-.86,10100],['50V',0,-.86,5100],
 ['50L',-3.43,-.86,6800,13200],['75L',-3.43,-.57,0,10600],['25L2',-9,-1.72,1700],['25R1',9,-1.72,1700],
 ['B7',-8,0,65],['B8',-4,0,125]]
const tan=a=>57.3*Math.tan(a*Math.PI/180),at=(h,v)=>headlight(tan(h),tan(v))
for(const [name,h,v,least,most=44100] of table)assert(at(h,v)>=least&&at(h,v)<=most,`${name}: ${at(h,v).toFixed()} cd, not ${least} to ${most}`)
const span=(a,b,n=24)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
// Above the edge, where others look into it (zone III), nobody is dazzled.
const roof=[[-8,1],[-4,0],[0,0],[1.5,1.5],[6,1.5],[8,2]]
for(const h of span(-8,8,64)){
 const k=Math.max(1,roof.findIndex(p=>p[0]>=h)),[a,b]=[roof[k-1],roof[k]],low=a[1]+(b[1]-a[1])*(h-a[0])/(b[0]-a[0])
 for(const v of span(low,4))assert(at(h,v)<=625,`zone III at ${h}, ${v}: ${at(h,v).toFixed()} cd`)
}
for(const h of span(-5.15,5.15))for(const v of span(-1.72,-.86))assert(at(h,v)>=2500,'zone IV')
for(const h of span(-9,9))for(const v of span(-4,-1.72))assert(at(h,v)<=2*at(1.72,-.86),'zone I')
assert(at(-8,4)+at(0,4)+at(8,4)>=190&&at(-4,2)+at(0,2)+at(4,2)>=375,'too dark for signs over the road')
// The edge is sharp (R112, annex 9), and rises to the near side only.
const edge=h=>{let best=[0];for(const v of span(-1.6,1.4,300)){const g=Math.log10(at(h,v)/at(h,v+.1));if(g>best[0])best=[g,v+.05]}return best}
const far=edge(-2.5),near=[1,2.5].map(h=>edge(h)[1])
assert(far[0]>.13&&far[0]<.4&&Math.abs(far[1]+.57)<.12,'the edge: '+far)
assert(Math.abs(Math.atan((near[1]-near[0])/1.5)*180/Math.PI-15)<5&&near[0]>far[1]+.1,'the edge on the near side: '+near)

// 2. One car on a road at night, in the packet and through the kernel.
let api
const Native=WebAssembly.Instance
WebAssembly.Instance=class extends Native{constructor(...a){super(...a);api=this.exports}}
const lens=engine(new WebAssembly.Module(read(file('dist/lens.wasm')))),letters=read(file('dist/type.bin'))
const buf=new Float32Array(16*3000),kind=vehicleId('city-car')
const night=set=>yard({hour:22,alt:-.3,az:0,neon:1,time:0,...set})
const car=(x,z,angle=0,set)=>({car:true,kind,x,z,angle,seed:.4,speed:0,travel:0,...set})
const body=(a,hand)=>{const n=setVehicle(buf,0,templateOf(a.kind,'fr',hand),4,{x:a.x,z:a.z,c:Math.cos(a.angle),d:Math.sin(a.angle)},{paint:1,paint2:1,way:0,steer:0,night:true,brake:!!a.brake,turn:0,back:false,beacon:0})
 return Array.from({length:n},(_,i)=>[...buf.subarray(16*i,16*i+16)])}
function street(s,city,walls=[]){
 const frame=yardFrame(s,[solid(0,-.05,20,7,60,.05,90,{id:substanceId('asphalt-worn')}),...city.bodies.flatMap(a=>body(a,city.left?1:-1)),...walls])
 frame.params=withBeams(s,city,frame.params)
 lens.upload(frame.geometry,tree([]),letters);lens.set(frame.params);lens.batch(8,8,0,8,0,1)
 return frame.params
}
const grey=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
const seen=(p,n,draws=1)=>[...new Float32Array(api.memory.buffer,api.beamProbe(...p,...n,draws),3)]
const lux=(params,p,n,scale)=>{
 const {beamFlux,beamColour}=make(params),first=params[beamsAt]+1;let sum=0
 for(let i=0;i<params[first-1];i++){const j=first+BEAM_WORDS*i,c=beamColour(params[j+11]);for(const side of [-1,1])sum+=grey([c.x,c.y,c.z])*beamFlux(j,side,vec(p),vec(n),false,0,0)}
 return sum*scale
}
const vec=([x,y,z])=>({x,y,z}),lamp=lampsOf(templateOf(kind,'fr',-1)).head
assert(lamp.half>.4&&lamp.half<.9&&lamp.y>.5&&lamp.y<.95&&lamp.v>1.2,'the head lamps are at '+JSON.stringify(lamp))
for(const left of [false,true]){
 const s=night(),city={bodies:[car(0,0)],left},params=street(s,city),scale=luxPerUnit/16,side=left?-1:1
 const check=(p,n,name)=>{
   const a=lux(params,p,n,scale),b=grey(seen(p,n))*scale
   assert(Math.abs(b-a)<=.05*a+.002,`${name}: ${b.toFixed(3)} lux in the kernel, ${a.toFixed(3)} by the formula`)
   return b
 }
 const z=lamp.v+50,back=[0,0,-1]
 const rule=check([1.5*side,.02,z],back,'50 m ahead')
 assert(Math.abs(rule/10-1)<.15,rule+' lux at 50 m')
 // Whoever comes the other way has less than a lux in the eyes at 50 m.
 assert(check([-3.5*side,1.2,z],back,'the eyes of a driver')<.6,'it dazzles')
 for(const [x,y,d] of [[0,.02,6],[2*side,.02,12],[-3*side,.02,20],[3*side,2.5,25],[1.8*side,.02,75]])check([x,y,lamp.v+d],back,[x,y,d]+'')
 for(const d of [4,10,25])check([.6*side,.001,lamp.v+d],[0,1,0],'the road at '+d+' m')
 if(left)console.log('50 m:',rule.toFixed(2),'lux; on the road at 10 m:',(grey(seen([.6,.001,lamp.v+10],[0,1,0]))*scale).toFixed(2),'lux')
 // Nothing goes back or past 90 m, and a wall throws a shadow.
 assert.equal(grey(seen([0,.02,-9],[0,0,1])),0);assert.equal(grey(seen([1,.02,95],back)),0)
 street(s,city,[solid(0,1,25,7,6,1,.1)])
 assert.equal(grey(seen([1.5*side,.02,z],back)),0,'the beam goes through a wall')
 assert(grey(seen([1.5*side,.3,24.8],back))>0,'the wall is dark')
}
// Two cars and a stop lamp: one ray for all is right on average.
{
 const s=night(),city={bodies:[car(-2,0,.1),car(2,3,-.05),car(1,40,0,{brake:true})]},params=street(s,city),p=[.5,.02,36.5]
 const all=make(params).beamFlux,first=params[beamsAt]+1
 assert.equal(params[first-1],4)
 assert(all(first+3*BEAM_WORDS,1,vec(p),vec([0,1,0]),false,0,0)>0,'a stop lamp lights the road behind it')
 const a=lux(params,p,[0,1,0],1),b=grey(seen(p,[0,1,0],6000));assert(Math.abs(b/a-1)<.04,'the mean of single rays: '+b/a)
 assert(seen(p,[0,1,0],6000)[0]>1.2*seen(p,[0,1,0],6000)[1],'the light of a stop lamp is not red')
}
// 3. By day there is nothing to ask for, and the packet stays as it was.
{
 const city={bodies:[car(0,0)]}
 for(const s of [night({alt:.4}),night({alt:.1,rain:.9}),night({neon:0})]){const a=new Float32Array(2168);assert(withBeams(s,city,a)===a&&!a[beamsAt])}
}
// 4. Of a long queue the nearest shine, and none of them appears at once.
{
 const city={bodies:Array.from({length:60},(_,i)=>car(i%2?3:-3,4*i-60,i%2?0:Math.PI,{seed:i/60,brake:i%3===0}))}
 let last
 for(let z=0;z<30;z+=.05){
   const s=night({target:[0,1.6,z],yaw:.2}),all=beamsOf(s,city),list=chosen(s,all.filter(b=>!b.stop),HEADS)
   assert(list.length===HEADS&&chosen(s,all.filter(b=>b.stop),STOPS).length===STOPS)
   const now=new Map(list.map(r=>[r[0]+','+r[2],r[10]])),full=Math.max(...now.values())
   if(last)for(const k of new Set([...now.keys(),...last.keys()]))assert(Math.abs((now.get(k)??0)-(last.get(k)??0))<.03*full,'a lamp jumps')
   last=now
 }
}
// 5. A lamp looks brighter from inside of its beam than from above it, and from the side it glows.
// Inside it is held at 400 units: a film shows nothing above that, and a few paths that hit it would leave sparks.
const look=(x,y,z,theme=4)=>lampLook(theme,x,y,z,.012)
const inside=look(1.2,-.7,50),above=look(-3,.6,50),beside=look(5,.5,.3)
assert(inside===400&&inside>4*above&&above>5*beside&&beside>1,'a lamp looks like '+[inside,above,beside])
assert(Math.abs(look(3,-.7,50)-look(-3,-.7,50,5))<1e-6,'the other side of the road')
console.log('Beams passed.')
