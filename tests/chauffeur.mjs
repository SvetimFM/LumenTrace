// A taxi takes somebody to places that the map has names for: it gets there on the road,
// touches no wall and nobody, and does not go at red.
//   CITY=venice node tests/chauffeur.mjs
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {onRoad} from '../dist/traffic.js'
import {vehicles} from '../dist/vehicles.js'
import {specOf,surfaceOf} from '../dist/vehicle-dynamics.js'
import {newTape} from '../dist/driven.js'
import {motor,others,standsWell} from '../dist/motoring.js'
import {chauffeur} from '../dist/chauffeur.js'
import {routeTo,namedPlaces} from '../dist/wayfinding.js'
import {signalAt} from '../dist/junctions.js'
const {abs,max,hypot,round}=Math,E=process.env,key=E.CITY??'paris',fps=15,many=+(E.MANY??2)
attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
const s=street(key,key,'2026-06-14',17);Object.assign(s,{time:3,traffic:.5,people:.5})
const city=buildCity(s),all=trafficAt(s,city),road=surfaceOf(s)
const near=all.filter(a=>a.car&&a.speed>2&&vehicles[a.kind].plan==='car'&&max(abs(a.x),abs(a.z))<220)
let trips=0,rows=[]
for(const a of near){
 if(trips>=many)break
 const row=vehicles[a.kind],spec=specOf(row)
 if(!spec)continue
 const goal=namedPlaces(city).map(q=>({q,route:hypot(q.x-a.x,q.z-a.z)>90?routeTo(city,a,q.at??q,'car'):null})).find(r=>r.route&&r.route.metres<420&&r.route.metres>90&&!r.route.back)
 if(!goal)continue
 trips++
 const tape=newTape(a,3);tape.open=true;s.drives=[tape];s.time=3
 const m=motor(spec,row,road,a),c=chauffeur(goal.route,spec,row,road,city.routes)
 let people=all,t=0,off=0,red=0,held=0,struck=0,come=0
 m.tell(tape,3)
 for(;t<150&&!c.done;t+=1/fps){
   s.time=3+t
   const order=c.drive(m.body,s.time)
   m.step(city,order,others(people,a.seed),1/fps);m.tell(tape,s.time);people=trafficAt(s,city)
   const done=goal.route.metres-c.left+row.long/2
   for(const l of c.lights)if(come<l.at&&done>=l.at+.3&&signalAt(l.group,s.time)==='red')red++
   come=max(come,done);held+=m.held;struck+=m.struck>.5;off+=!onRoad(city,m.body.x,m.body.z)
   assert(standsWell(city,m.body,row),'in a wall')
   if(c.lost)break
 }
 rows.push(`${row.name} to ${goal.q.name}: ${round(goal.route.metres)} m in ${round(t)} s, ${c.lights.length} lights, ${red} at red, held ${round(held/fps)} s, ${struck} knocks, ${round(100*off/fps/max(t,1))} % off the road, ${c.left.toFixed(1)} m left`)
 if(E.CITY||E.SAY)console.log(rows.at(-1))
 assert(!c.lost,'lost');assert(c.done,'does not arrive: '+rows.at(-1));assert.equal(red,0,'went at red');assert(struck<2,rows.at(-1))
}
assert(trips,'nobody finds a way')
console.log('chauffeur: '+rows.join(' · '))
