// The air of the planet against a simulation of it. tests/reference/air.c follows light
// through the clear air of a round Earth, turn by turn. The kernels draw the same
// views of a grey Earth without clouds: skies, the edge of the globe and the
// ground, from the height of a hill to that of a satellite, by day and at dusk.
//   node tests/planet-air.mjs --rows   the views, for tests/reference/air.c
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {installSurvey,packSurvey} from '../dist/earth-survey.js'
import {sunlight} from '../dist/mapdata.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {globe} from './survey-fixture.mjs'

const {abs,acos,asin,cos,log,max,round,sin,sqrt,PI}=Math,rad=PI/180,R=6371
const eyes=[2.6,4,6.5,10,15,25,60,150,400],suns=[64,36,12,4,0,-3]
const dip=eye=>acos(R/(R+eye))/rad
// Steps from the horizon in degrees, and the lowest heights of rays in km.
// No view comes near the sun, where the camera's lens adds a glare of its own.
const azimuths=[30,75,120,180]
const near=[-60,-14,-4,-1.2,-.2,.12,.5,1.5,4,14,50],far=[-30,-6,-1.5,-.3],edge=[1,3,7,14,25,40]
function views(){
 const list=[];let k=0
 for(const eye of eyes)for(const sun of suns){
   const all=eye<30?near.map(v=>v-dip(eye)):[...far.map(v=>v-dip(eye)),...edge.map(h=>-acos((R+h)/(R+eye))/rad)]
   for(let i=0;i<4;i++,k++)list.push([eye,sun,+all[(3*k+(k/all.length|0))%all.length].toFixed(3),azimuths[(k+(k>>2))%4],1])
 }
 return list
}
if(process.argv.includes('--rows')){console.log(views().map(r=>r.join(' ')).join('\n'));process.exit()}
const rows=readFileSync(new URL('reference/air.txt',import.meta.url),'utf8').trim().split('\n').map(l=>l.split(' ').map(Number))
assert.deepEqual(rows.map(r=>r.slice(0,5)),views(),'the reference was made for these views')

// One air in both kernels.
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const numbers=(text,from,to)=>{const i=text.indexOf(from);assert(i>=0,from);return text.slice(i,text.indexOf(to,i)).replace(/\/\/.*/g,'').match(/(?<![\w.])(\d+\.?\d*|\.\d+)(e-?\d+)?/g).map(Number).filter(v=>v!==0&&v!==1&&v!==2).sort((a,b)=>a-b)}
assert.deepEqual([...new Set(numbers(read('dist/viewfinder.wgsl'),'fn alongAir(','\n}'))].filter(v=>v!==1e-9),
 [...new Set(numbers(read('optics/street.h'),'static void alongAir(','\n}'))].filter(v=>v!==R),'alongAir() in C and in WGSL')

const grey=.15,code=round(255*sqrt(grey)),fill=value=>new Uint8ClampedArray(4*2048*1024).fill(value)
installSurvey(packSurvey(2048,fill(code),k=>fill(k===2||k===3?128:0)))
// The hour of an afternoon with the sun at that height, for places in the desert.
// Seen from near the ground is grained: forty of them make an even one.
const spots=Array.from({length:40},(_,i)=>({lat:19+(i*3.7)%9,lon:-2+(i*5.3)%27,date:'2026-06-14'}))
const times=new Map
function hourOf(k,sun){
 const key=k+':'+sun
 if(times.has(key))return times.get(key)
 let a=12,b=24
 for(let i=0;i<40;i++){const s={...spots[k],hour:.5*(a+b)};sunlight(s);s.alt>sun*rad?a=s.hour:b=s.hour}
 const s={...spots[k],hour:a};sunlight(s)
 assert(abs(s.alt/rad-sun)<.001);times.set(key,s);return s
}
function look(lens,[eye,sun,view,azimuth],n,places=1){
 const sum=[0,0,0]
 for(let j=0;j<places;j++){
   const {lat,lon,hour,az}=hourOf(j,sun)
   const {scene,projection}=globe(lat,lon,1000*eye,hour,8,8,{weather:0,rain:0,haze:0,eye:{lat,lon},manualHeading:true,yaw:az+azimuth*rad,pitch:-view*rad,lens:20000})
   const {geometry,dynamic,params}=sceneFrame(scene,{projection,aspect:1,instant:true})
   assert(abs(params[1819]-eye)<1e-3*eye,'the eye is '+params[1819]+' km high')
   lens.upload(geometry,dynamic,type);lens.set(params)
   const film=lens.batch(8,8,0,8,0,n),k=3*(4+8*4)
   for(let i=0;i<3;i++)sum[i]+=film[k+i]/n/places
 }
 return sum
}
const type=readFileSync(new URL('../dist/type.bin',import.meta.url))
const kernels=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(readFileSync(new URL('../dist/'+name+'.wasm',import.meta.url)))))
const tests=[]
for(const row of rows){
 const [eye,sun,view]=row,[air,left,glow,below]=[5,8,11,14].map(i=>row.slice(i,i+3)),ground=view< -dip(eye)
 const truth=air.map((a,i)=>a+grey*below[i]*(glow[i]+(ground?left[i]:0)))
 const seen=look(kernels[0],row,ground?4:1,ground?spots.length:1),again=look(kernels[1],row,ground?4:1,ground?spots.length:1)
 seen.forEach((v,i)=>assert(abs(v-again[i])<=1e-5+1e-4*v,'both WASM kernels show '+row.slice(0,4)))
 tests.push({row,eye,sun,view,azimuth:row[3],ground,truth,seen,error:truth.map((t,i)=>log((seen[i]+.01)/(t+.01)))})
}
const rms=list=>sqrt(list.flatMap(t=>t.error).reduce((s,e)=>s+e*e,0)/(3*list.length)),worst=list=>max(...list.flatMap(t=>t.error.map(abs)))
// It is day or dusk where the ray meets the ground or comes nearest to it.
function sunThere([eye,sun,view,azimuth]){
 const [sinView,cosView,sinSun,cosSun]=[sin(view*rad),cos(view*rad),sin(sun*rad),cos(sun*rad)],r=R+eye,b=r*sinView,left=R*R-r*r+b*b
 const far=b>=0?0:left>0?-b-sqrt(left):-b
 return asin((r*sinSun+far*(sinView*sinSun+cosView*cosSun*cos(azimuth*rad)))/sqrt(r*r+2*far*b+far*far))/rad
}
const day=t=>sunThere(t.row)>=3,groups={
 'ground by day':[t=>day(t)&&t.ground,.11,.35],'sky by day':[t=>day(t)&&!t.ground&&t.eye<30,.08,.25],'edge of the globe by day':[t=>day(t)&&!t.ground&&t.eye>=30,.14,.4],
 'dusk':[t=>!day(t),.17,.55]}
const failures=[]
for(const [name,[pick,mean,most]] of Object.entries(groups)){
 const list=tests.filter(pick),a=rms(list),b=worst(list)
 console.log(`${name}: ${list.length} views, ${(100*a).toFixed(0)} % off on average, ${(100*b).toFixed(0)} % at most`)
 if(process.env.SHOW)for(const t of list.sort((p,q)=>worst([q])-worst([p])).slice(0,8))console.log('  ',t.eye,'km sun',t.sun,'view',t.view,'azimuth',t.azimuth,'simulated',t.truth.map(v=>v.toFixed(3)).join(' '),'drawn',t.seen.map(v=>v.toFixed(3)).join(' '))
 if(!(list.length>9&&a<mean&&b<most))failures.push([name,a,b])
}
// Where the ground ends the air goes on. A grey Earth has no line there.
let line=0
for(const eye of [2.6,6.5,15,60])for(const sun of [64,12,4])for(const azimuth of [30,90,180]){
 const [a,b]=[-.02,.02].map(v=>look(kernels[0],[eye,sun,v-dip(eye),azimuth],4,v<0?spots.length:1))
 const step=max(...a.map((v,i)=>abs(log(v/b[i]))));line=max(line,step)
 if(!(step<.06))failures.push(['horizon',eye,sun,azimuth,step])
}
console.log(`the horizon: a step of ${(100*line).toFixed(1)} % at most within .04 degrees`)
assert.deepEqual(failures,[])
console.log('The air of the planet passed.')
