// What comes and goes in the night: the Milky Way stands along its own plane, shooting stars
// fall as often as they should and away from their radiant, and the northern lights keep to
// their ring around the magnetic pole, which a storm on the sun widens.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {streetLights} from '../dist/stage.js'
import {horizon} from '../dist/earth-render.js'
import {sunlight} from '../dist/mapdata.js'
import {heavens,meteorAt,auroraOf} from '../dist/night.js'

attach('paris',JSON.parse(read('dist/locations/paris.json')))
const almanac=await heavens({stars:read('dist/stars.bin'),moon:read('dist/moon.bin'),milky:read('dist/milkyway.bin')})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')));lens.upload(tree([]),tree([]))
const w=96,h=64,scene=o=>{
 const s=Object.assign(street('paris','paris',o.date,o.hour),{rain:0,forecast:0,weather:.03,time:3,stop:16,focus:1000,ev:0,clouds:{cover:.004,cirrus:0},target:[0,1.6,0],lens:35},o)
 sunlight(s);return s
}
function look(s,n=4){
 const a=streetLights(s,pack(s),null)
 horizon(s,w/h,a);lens.set(a);return lens.batch(w,h,0,h,0,n).slice()
}
const aim=(s,d)=>({...s,yaw:Math.atan2(d[0],d[2]),pitch:-Math.asin(d[1])})
const middle=(p,k)=>Array.from({length:w*h},(_,i)=>p[3*i+k]).sort((a,b)=>a-b)[w*h>>1]
const rgb=p=>[0,1,2].map(k=>middle(p,k)),r=Math.PI/180

// A night without a Moon. Cygnus lies in the plane, the pole of the Milky Way far from it.
{
 const s=scene({date:'2026-08-12',hour:23.8}),m=almanac.turnOf(s)
 const to=(ra,dec)=>{const c=Math.cos(dec*r),e=[c*Math.cos(ra*r),c*Math.sin(ra*r),Math.sin(dec*r)];return [0,1,2].map(i=>m[i]*e[0]+m[i+3]*e[1]+m[i+6]*e[2])}
 // Two places of the same height, so that the air is the same: one in the plane, one 40 degrees beside it.
 const plane=to(305,38),up=Math.asin(plane[1]);let beside,most=0
 for(let az=0;az<360;az+=5){
   const d=[Math.sin(az*r)*Math.cos(up),Math.sin(up),Math.cos(az*r)*Math.cos(up)],pole=to(192.86,27.13),b=Math.abs(Math.asin(d.reduce((n,v,i)=>n+v*pole[i],0)))
   if(b>most)most=b,beside=d
 }
 const a=rgb(look(aim(s,plane)))[1],b=rgb(look(aim(s,beside)))[1]
 console.log('Milky Way in Cygnus',(a/b).toFixed(2),'times the sky',(most/r).toFixed(0)+'° beside it')
 assert(a>1.25*b)
}
// Shooting stars of an hour, on a common night and in that of the Geminids.
{
 const count=s=>{let n=0,last=-1;const showers=almanac.showers(s);for(let t=0;t<3600;t+=.2){const m=meteorAt({...s,time:t},showers);if(m&&Math.floor(t/8)!==last){n++;last=Math.floor(t/8)}}return n}
 const quiet=scene({date:'2026-03-15',hour:2}),rich=scene({date:'2026-12-14',hour:2}),a=count(quiet),b=count(rich),rate=almanac.showers(rich)[0]
 console.log('shooting stars an hour',a,'and with the',rate.name,b,'of',60+Math.round(rate.rate))
 assert(Math.abs(a-60)<25&&Math.abs(b-60-rate.rate)<40&&b>1.4*a)
 // Their paths, drawn backwards, meet where the shower comes from.
 let of=0,all=0
 for(let slot=0;slot<450;slot++)for(let t=slot*8;t<slot*8+8;t+=.2){
   const m=meteorAt({...rich,time:t},[rate]);if(!m)continue
   const A=m.slice(0,3),B=m.slice(3,6),n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],l=Math.hypot(...n)
   if(l<1e-3)continue
   all++;if(Math.abs(n.reduce((q,v,i)=>q+v*rate.dir[i],0)/l)<.02)of++
   break
 }
 console.log(of,'of',all,'come from the radiant');assert(of>.4*all)
 // One of them in the kernel: the picture has a streak where the table says.
 let t=0;while(!(meteorAt({...quiet,time:t},[])?.[6]>1e-5))t+=.1
 const m=meteorAt({...quiet,time:t},[]),s=aim({...quiet,time:t},m.slice(3,6)),p=look(s,2),q=look({...s,time:Math.floor(t/8)*8},2)
 const peak=p=>Math.max(...Array.from({length:w*h},(_,i)=>{const x=i%w,y=i/w|0;return Math.abs(x-w/2)<4&&Math.abs(y-h/2)<4?p[3*i+1]:0}))
 console.log('head of a shooting star',(peak(p)/middle(q,1)).toFixed(1),'times the sky');assert(peak(p)>2*peak(q))
}
// The lights over Tromsø on a quiet night, over Paris only in the storm of May 2024
// (seen from there; and in November 2003 as far as Greece).
{
 const at=(lat,lon,date)=>auroraOf({lat,lon,date})
 const north=at(69.65,18.96,'2026-12-10'),paris=at(48.86,2.35,'2026-12-10'),storm=at(48.86,2.35,'2024-05-10'),athens=at(37.98,23.73,'2003-11-20'),equator=at(1.35,103.8,'2024-05-10')
 console.log('aurora, strength: Tromsø',north.strength.toFixed(4),'Paris',paris.strength.toFixed(4),'Paris in the storm',storm.strength.toFixed(4),'Athens 2003',athens.strength.toFixed(4))
 assert(north.strength>.002&&Math.abs(north.gap)<700);assert(paris.strength===0&&equator.strength===0);assert(storm.strength>.01&&athens.strength>0)
 // Seen from Paris it stands in the north, and there is nothing of it in the south.
 const s=scene({date:'2024-05-10',hour:23.9}),n=rgb(look(aim(s,[storm.to[0]*.8,.6,storm.to[1]*.8]))),o=rgb(look(aim(s,[-storm.to[0]*.8,.6,-storm.to[1]*.8])))
 console.log('Paris 10 May 2024, north',n.map(x=>x.toFixed(4)).join(' '),'south',o.map(x=>x.toFixed(4)).join(' '))
 assert(n[0]+n[1]>1.5*(o[0]+o[1]))
}
