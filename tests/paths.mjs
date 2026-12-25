// People away from the streets: on the squares, paths, steps and bridges of the map,
// never in a wall, in the water or on a carriageway, and as high as the way is.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {onLap} from '../dist/footways.js'
import {onRoad} from '../dist/traffic.js'
import {survey,houseAt} from '../dist/fabric.js'
import {raisedWays,jetties} from '../dist/pavement.js'
import {vehicles} from '../dist/vehicles.js'
import {inside} from '../dist/mapdata.js'
const {abs,hypot,max,min,sin,cos,atan2}=Math
let rounds=0,steps=0,up=0,most=0,sides=0,over=0
for(const [key,least] of [['venice',60],['seattle',10],['london',8],['nyc',5],['tokyo',10]]){
 const g=attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url)))),s=street(key,key),city=buildCity(s),map=survey(g)
 // Steps, bridges and landing stages. Where one of them turns into the next there
 // is a landing.
 const own=city.plan.laps.filter(l=>l.route===undefined),spans=[...raisedWays(g,map).spans,...jetties(g,map).flatMap(({half,p})=>Array.from({length:p.length/2-1},(_,i)=>{const [x,z,X,Z]=p.slice(2*i,2*i+4),l=hypot(X-x,Z-z);return {x,z,dx:(X-x)/l,dz:(Z-z)/l,l,half}}))]
 assert(own.length>=least,key+' has only '+own.length+' rounds away from the streets')
 rounds+=own.length
 const deck=(x,z,more=.2)=>spans.some(q=>{const v=(x-q.x)*q.dx+(z-q.z)*q.dz;return v>-1.2&&v<q.l+1.2&&abs((x-q.x)*q.dz-(z-q.z)*q.dx)<q.half+more})
 const wet=(x,z)=>city.water.some(q=>x>q.x&&x<q.X&&z>q.z&&z<q.Z&&inside(x,z,q.p))
 for(const lap of own){
   const a=onLap(lap,0).slice(),b=onLap(lap,lap.length-1e-6)
   assert(hypot(a[0]-b[0],a[1]-b[1])<.05&&lap.length>20,'a round that is not closed')
   let before=onLap(lap,lap.length-.75)[4]
   for(let d=0;d<lap.length;d+=.75){
     const [x,z,,over,high]=onLap(lap,d),said=key+': '+x.toFixed(1)+' '+z.toFixed(1)
     steps++
     // A shoulder may touch a wall, nobody stands in a room.
     assert(![[.25,0],[-.25,0],[0,.25],[0,-.25]].every(([u,v])=>houseAt(map,x+u,z+v)),said+' is in a house')
     assert(!onRoad(city,x,z),said+' is on a carriageway')
     assert(over||!wet(x,z),said+' is in the water')
     // Landing stages are one step high, and the step is between two places.
     // Nobody falls off: steps are steps, and a landing stage is .34 metres high.
     assert(abs(high-before)<.75,said+' is '+(high-before).toFixed(2)+' m away from the last step')
     before=high
     if(high>.36){up++;assert(deck(x,z),said+' is '+high.toFixed(2)+' m high over nothing')}
   }
   // As far as somebody may step aside up there, there is something to step on.
   const n=lap.along.length,at=i=>[lap.xz[2*(i%n)],lap.xz[2*(i%n)+1]]
   if(lap.high)for(let i=0;i<n;i++)if(lap.decks[i]&&lap.high[i]>.36){
     const [x,z]=at(i),[X,Z]=at(i+1),[u,v]=at(i+n-1),a=atan2(X-u,Z-v)
     for(const w of [lap.room[2*i+1],-lap.room[2*i]]){sides++;over+=!deck(x+w*cos(a),z-w*sin(a),.02)}
   }
 }
 // How high they stand is what is laid there, wherever the camera has laid it.
 let on=0,climb=0
 for(const time of [0,9,31]){
   s.time=time
   for(const a of trafficAt(s,city)){
     if(a.car){if(key==='venice')assert.equal(vehicles[a.kind].plan,'boat');continue}
     const high=a.route?.high??0,y=a.ground(a.x,a.z)
     most=max(most,y)
     if(a.route?.lap&&a.route.lap.route===undefined)on++
     if(high>.3&&hypot(a.x,a.z)<60){climb++;assert(abs(y-high)<.3,key+': somebody stands at '+y.toFixed(2)+' on steps of '+high.toFixed(2))}
   }
 }
 assert(on>(key==='venice'?200:10),key+': only '+on+' people there')
 // Steps lead from the street up to the bridge at Shibuya, 5.4 m.
 if(key==='tokyo')assert(own.some(l=>l.high&&hypot(l.xz[0]-24,l.xz[1]+106)<30&&max(...l.high)>5.3&&min(...l.high)<.3),'nobody comes up to the bridge')
 if(key==='venice')assert(climb>0,'nobody on the bridges')
}
assert(up>150&&most>1.5,'nobody climbs steps')
// At a corner the room of one side is measured along the other.
assert(sides>1500&&over<.02*sides,over+' of '+sides+' times one may step over the edge of a bridge')
console.log(rounds+' rounds away from the streets, '+steps+' places, '+up+' of them on steps and bridges up to '+most.toFixed(1)+' m')
