// Where the sun paints in water and ice: the two bows, the dark band between them, the ring
// and the dogs of the sun, through the real kernel against angles that others published.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {streetLights,pointRay} from '../dist/stage.js'
import {horizon} from '../dist/earth-render.js'
import {sunlight} from '../dist/mapdata.js'
import {knownClouds,cloudsOf,cloudSlots} from '../dist/clouds.js'
import {bowTable,bowTo,bowSize} from '../dist/bow.js'
import {conditions} from '../dist/weather.js'
import {linkTo,restoreLink} from '../dist/share.js'

attach('paris',JSON.parse(read('dist/locations/paris.json')))
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')));lens.upload(tree([]),tree([]))
const w=120,h=80,deg=180/Math.PI
const scene=o=>{const s=Object.assign(street('paris','paris','2026-06-14',o.hour),{rain:0,forecast:0,weather:.05,time:0,stop:16,focus:1000,ev:0,target:[0,1.6,0],lens:20},o);sunlight(s);return s}
// What the words from..to of the sky add to the picture, by the angle from a direction.
function added(s,words,from){
 const a=streetLights(s,pack(s),null);horizon(s,w/h,a);lens.set(a)
 const lit=lens.batch(w,h,0,h,0,4).slice()
 for(const i of words)a[cloudSlots+i]=0
 lens.set(a);const none=lens.batch(w,h,0,h,0,4).slice(),rows=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const r=pointRay(s,w,h,x+.5,y+.5),d=r.map(v=>v/Math.hypot(...r));if(d[1]<.05)continue
   const i=3*(y*w+x),angle=Math.acos(Math.min(1,d[0]*from[0]+d[1]*from[1]+d[2]*from[2]))*deg
   rows.push({angle,up:Math.asin(d[1])*deg,rgb:[0,1,2].map(c=>lit[i+c]-none[i+c])})
 }
 return rows
}
const mean=(rows,a,b,c=1)=>{const r=rows.filter(q=>q.angle>=a&&q.angle<b);assert(r.length>4,'too few pixels between '+a+' and '+b);return r.reduce((n,q)=>n+q.rgb[c],0)/r.length}
const crest=(rows,a,b,c)=>{let best=a,most=-1;for(let x=a;x<b;x+=.25){const r=rows.filter(q=>Math.abs(q.angle-x)<.45);if(!r.length)continue;const v=r.reduce((n,q)=>n+q.rgb[c],0)/r.length;if(v>most){most=v;best=x}}return best}

// The table itself. Bohren and Huffman (1983), table 7.1 and Lee (1998): the primary bow
// 42.4 degrees from the point opposite the sun in red and 40.5 in violet, the second one 50.4 and 53.6.
{
 const t=bowTable(),at=(a,c)=>((t[Math.round(a/bowTo*(bowSize-1))]>>8*c)&255)**2
 const top=(a,b,c)=>{let best=a;for(let x=a;x<b;x+=.1)if(at(x,c)>at(best,c))best=x;return best}
 const red=top(36,46,0),blue=top(36,46,2),red2=top(48,58,0),blue2=top(48,58,2)
 console.log('bows: red',red.toFixed(1),red2.toFixed(1),'blue',blue.toFixed(1),blue2.toFixed(1))
 assert(Math.abs(red-42.1)<.7&&Math.abs(blue-40.9)<.8&&red>blue+.7)
 assert(Math.abs(red2-50.8)<.8&&Math.abs(blue2-53)<1.1&&blue2>red2+1)
 assert(at(46.5,1)<.35*at(38,1)&&at(46.5,1)<.6*at(57,1),'the band of Alexander is dark')
}
// In the sky: opposite the sun, red outside. Paris in June, an hour before sunset.
{
 const s=scene({hour:20.6,forecast:4,weatherStrength:.8,clouds:{bow:1,veil:0,cover:.6}}),up=s.alt
 assert(up>.03&&up<.35,'the sun is low: '+(up*deg).toFixed(1))
 const anti=[-Math.sin(s.az)*Math.cos(up),-Math.sin(up),-Math.cos(s.az)*Math.cos(up)]
 Object.assign(s,{yaw:Math.atan2(anti[0],anti[2]),pitch:-.4,lens:16})
 const rows=added(s,[24,25],anti),red=crest(rows,37,47,0)
 console.log('in the sky',red.toFixed(1),'inside',mean(rows,30,38).toFixed(4),'bow',mean(rows,40,42.6).toFixed(4),'band',mean(rows,44.5,49).toFixed(4),'second',mean(rows,50,53).toFixed(4))
 assert(Math.abs(red-42)<1.3)
 assert(mean(rows,40,42.6)>2*mean(rows,30,38)&&mean(rows,30,38)>2*mean(rows,44.5,49)&&mean(rows,50,53)>1.5*mean(rows,44.5,49))
}
// No bow without falling water, with a high sun, or under a closed sky.
for(const o of [{hour:20},{hour:20,forecast:2},{hour:20,forecast:3},{hour:20,forecast:1}])assert.equal(cloudsOf(scene(o)).bow,0,JSON.stringify(o))
{const s=scene({hour:20,forecast:4});s.time=600;assert(cloudsOf(s,{...conditions(s),fall:.5,storm:0,wet:1}).bow>.3,'showers with gaps have one')}

// Ice: a ring of 21.8 degrees, sharp and red inside (Greenler 1980), and dogs at the height of the sun, further out.
{
 const s=scene({hour:18.3,clouds:{cover:.004,cirrus:0,halo:.9}}),sun=[Math.sin(s.az)*Math.cos(s.alt),Math.sin(s.alt),Math.cos(s.az)*Math.cos(s.alt)]
 Object.assign(s,{yaw:s.az,pitch:-s.alt,lens:20})
 const rows=added(s,[26,27],sun),off=rows.filter(q=>Math.abs(q.up-s.alt*deg)>6)
 console.log('ring',crest(off,18,28,1).toFixed(1),'before it',mean(off,14,20).toFixed(4),'on it',mean(off,21.8,24).toFixed(4),'sun at',(s.alt*deg).toFixed(1))
 assert(Math.abs(crest(off,18,28,1)-22.4)<1.2)
 assert(mean(off,21.8,24)>8*Math.abs(mean(off,14,20)))
 const level=rows.filter(q=>Math.abs(q.up-s.alt*deg)<1.2),dogs=level.filter(q=>q.angle>21.8&&q.angle<27)
 assert(Math.max(...dogs.map(q=>q.rgb[0]))>2.5*mean(off,21.8,24,0),'the dogs of the sun are brighter than the ring')
}
// A link carries the clouds that somebody chose, and nothing that is not one.
{
 const s=scene({hour:18,clouds:{cover:.25,cirrus:0,halo:.5}}),url=linkTo(s,'https://example.org/')
 assert.deepEqual(restoreLink(scene({hour:18}),new URL(url).hash).clouds,s.clouds)
 for(const bad of [{cover:7},{cover:'1'},{evil:1},[],{},null,3])assert.equal(knownClouds(bad),undefined)
}
console.log('Bows and rings stand where the angles of water and ice put them.')
