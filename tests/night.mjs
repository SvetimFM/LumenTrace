// The night as the kernel draws it: stars and the Moon stand where the almanac has them,
// a full Moon throws light and shadow on the street, and a town drowns the faint stars.
// The almanac itself is held against published places in heavens.mjs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {streetLights,pointRay} from '../dist/stage.js'
import {horizon} from '../dist/earth-render.js'
import {sunlight} from '../dist/mapdata.js'
import {heavens} from '../dist/night.js'

attach('paris',JSON.parse(read('dist/locations/paris.json')))
const almanac=await heavens({stars:read('dist/stars.bin'),moon:read('dist/moon.bin'),milky:read('dist/milkyway.bin')})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')));lens.upload(tree([]),tree([]))
const w=120,h=80,scene=o=>{
 const s=Object.assign(street('paris','paris',o.date,o.hour),{rain:0,forecast:0,weather:.03,time:0,stop:16,focus:1000,ev:0,clouds:{cover:.004,cirrus:0},target:[0,1.6,0]},o)
 sunlight(s);return s
}
function look(s,town=0,n=2){
 const a=streetLights(s,pack(s),town?{lamps:Array.from({length:town},(_,i)=>[500+i,-90,500,i])}:null)
 horizon(s,w/h,a);lens.set(a);return lens.batch(w,h,0,h,0,n).slice()
}
const luma=(p,i)=>.2126*p[3*i]+.7152*p[3*i+1]+.0722*p[3*i+2]
const aim=(s,dir)=>Object.assign(s,{yaw:Math.atan2(dir[0],dir[2]),pitch:-Math.asin(dir[1])})
const angle=(a,b)=>Math.acos(Math.min(1,a.reduce((n,v,i)=>n+v*b[i],0)/Math.hypot(...a)/Math.hypot(...b)))*180/Math.PI

// Bright stars of a winter night, each looked for five degrees beside the middle.
const night=scene({date:'2026-12-10',hour:23.5,lens:80})
let stars=0
for(const [ra,dec,name] of [[101.287,-16.716,'Sirius'],[78.634,-8.202,'Rigel'],[79.172,45.998,'Capella'],[114.825,5.225,'Procyon'],[68.98,16.509,'Aldebaran']]){
 const c=Math.cos(dec*Math.PI/180),e=[c*Math.cos(ra*Math.PI/180),c*Math.sin(ra*Math.PI/180),Math.sin(dec*Math.PI/180)]
 const m=almanac.turnOf(night),dir=[0,1,2].map(i=>m[i]*e[0]+m[i+3]*e[1]+m[i+6]*e[2])
 assert(dir[1]>.1,name+' is up')
 const s=aim({...night},dir);s.yaw+=.08;s.pitch+=.04
 const p=look(s);let best=0
 for(let i=0;i<w*h;i++)if(luma(p,i)>luma(p,best))best=i
 const off=angle(pointRay(s,w,h,best%w+.5,Math.floor(best/w)+.5),dir),pixel=57.3*36/80/w
 console.log(name,off.toFixed(3)+'° off, a pixel is '+pixel.toFixed(2)+'°')
 assert(off<1.2*pixel+.06,name+' stands '+off.toFixed(2)+'° away from its place');stars++
}
// The same sky over a town: its air shines, and so fewer stars stand out from it.
const wide={...night,lens:20,pitch:-.9,yaw:2.6},standing=p=>{
 // A star is brighter than what lies three pixels beside it on both sides.
 let n=0;for(let y=0;y<h;y++)for(let x=3;x<w-3;x++){const i=y*w+x;if(luma(p,i)>1.5*Math.max(luma(p,i-3),luma(p,i+3)))n++}
 return n
}
const country=standing(look(wide)),town=standing(look(wide,300))
console.log('stars that stand out:',country,'in the country,',town,'in town')
assert(country>10&&country>3*town)
// Capella is still there, with a town under it.
{
 const dir=(()=>{const m=almanac.turnOf(night),r=Math.PI/180,c=Math.cos(45.998*r),e=[c*Math.cos(79.172*r),c*Math.sin(79.172*r),Math.sin(45.998*r)];return [0,1,2].map(i=>m[i]*e[0]+m[i+3]*e[1]+m[i+6]*e[2])})()
 const p=look(aim({...night},dir),300),all=Array.from({length:w*h},(_,i)=>luma(p,i)),mid=[...all].sort((a,b)=>a-b)[w*h>>1]
 console.log('Capella over a town',(Math.max(...all)/mid).toFixed(1)+' times its sky');assert(Math.max(...all)>1.5*mid)
}

// The full Moon of 24 December 2026, and the half one a week before it.
const lit=[]
for(const date of ['2026-12-24','2026-12-17']){
 const s=scene({date,hour:date.endsWith('24')?23.5:20,lens:500}),moon=almanac.bodies(s)[1]
 aim(s,[Math.sin(moon.az)*Math.cos(moon.seen),Math.sin(moon.seen),Math.cos(moon.az)*Math.cos(moon.seen)])
 const p=look(s);let x=0,y=0,all=0,bright=0
 const top=Math.max(...Array.from({length:w*h},(_,i)=>luma(p,i)))
 for(let i=0;i<w*h;i++)if(luma(p,i)>.12*top){x+=i%w;y+=Math.floor(i/w);bright++}
 const radius=moon.size/(36/500/w),share=bright/(Math.PI*radius**2)
 console.log(date,'lit share',share.toFixed(2),'almanac',moon.phase.toFixed(2),'middle',(x/bright-w/2).toFixed(1),(y/bright-h/2).toFixed(1))
 assert(Math.abs(share-moon.phase)<.12,'the Moon of '+date+' has the wrong phase')
 if(moon.phase>.98)assert(Math.hypot(x/bright-w/2,y/bright-h/2)<.12*radius+1,'the Moon stands beside its place')
 // The street under it.
 const g=look({...s,lens:30,pitch:.6});let sum=0;for(let i=0;i<w*h;i++)sum+=luma(g,i)/w/h
 lit.push(sum)
}
const dark=(()=>{const g=look({...scene({date:'2026-12-09',hour:23}),lens:30,pitch:.6});let sum=0;for(let i=0;i<w*h;i++)sum+=luma(g,i)/w/h;return sum})()
console.log('street under a full Moon',lit[0].toFixed(3),'a half one',lit[1].toFixed(3),'none',dark.toFixed(3))
assert(lit[0]>1.6*dark&&lit[0]>lit[1]&&lit[1]>dark)
