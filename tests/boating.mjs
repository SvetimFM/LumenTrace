// In Venice the taxi is a boat. It takes somebody to places that the map has names for: on
// the water all the way, off the walls, and past whoever else is on it.
//   CITY=venice MANY=6 SAY=1 node tests/boating.mjs
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {vehicles} from '../dist/vehicles.js'
import {newTape} from '../dist/driven.js'
import {others} from '../dist/motoring.js'
import {boat,pilot} from '../dist/boating.js'
import {overlap} from '../dist/contact.js'
import {routeTo,namedPlaces,bankAt} from '../dist/wayfinding.js'
const {abs,max,min,hypot,round,sin,cos}=Math,E=process.env,key=E.CITY??'venice',fps=10,many=+(E.MANY??2)
const map=attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
const s=street(key,key,'2026-06-14',11);Object.assign(s,{time:3,traffic:.5,people:.4})
const city=buildCity(s),fleet=trafficAt(s,city).filter(a=>a.car&&/water-taxi|gondola/.test(vehicles[a.kind].name)&&max(abs(a.x),abs(a.z))<240)
assert(fleet.length>=2,'no boat to get into')
// One of each kind first.
const [taxis,gondolas]=[/taxi/,/gondola/].map(q=>fleet.filter(a=>q.test(vehicles[a.kind].name))),list=[]
for(let i=0;i<max(taxis.length,gondolas.length);i++)list.push(...[taxis[i],gondolas[i]].filter(Boolean))
const said=[]
for(const a of list){
 if(said.length>=many)break
 if(E.ONLY&&!E.ONLY.split(",").includes(String(list.indexOf(a))))continue
 const row=vehicles[a.kind],goal=namedPlaces(city).map(q=>({q,route:hypot(q.x-a.x,q.z-a.z)>60?routeTo(city,a,q.at??q,'boat'):null})).find(r=>r.route&&r.route.metres<260&&r.route.metres>70)
 if(!goal)continue
 const tape=newTape(a,3);tape.open=true;s.drives=[tape];s.time=3
 const m=boat(row,a),c=pilot(goal.route,row)
 let people=[],t=0,dry=0,close=0,held=0,quick=0,spin=0,near=9
 m.tell(tape,3)
 for(;t<400&&!c.done&&!c.lost;t+=1/fps){
   s.time=3+t
   const {x,z}=m.body
   if(!(round(t*fps)%2))people=trafficAt(s,city)
   m.step(city,c.drive(m.body),others(people,a.seed),1/fps);m.tell(tape,s.time)
   held+=m.held;quick=max(quick,hypot(m.body.x-x,m.body.z-z)*fps);spin=max(spin,abs(m.body.spin))
   for(const u of [-.42,0,.42]){const b=bankAt(city,m.body.x+u*row.long*sin(m.body.angle),m.body.z+u*row.long*cos(m.body.angle));near=min(near,b);dry+=b<.5;if(b<.5&&E.SAY==='2')console.log(t.toFixed(1),u,b,'left',c.left.toFixed(1),'v',m.body.ahead.toFixed(1),m.body.x.toFixed(1),m.body.z.toFixed(1),m.body.angle.toFixed(2))}
   const hull={x:m.body.x,z:m.body.z,c:cos(m.body.angle),d:sin(m.body.angle),w:row.wide/2-.15,l:row.long/2-.4}
   close+=people.some(o=>o.car&&o.seed!==a.seed&&o.bodies?.some(b=>overlap(hull,b)))
 }
 said.push(`${row.name} to ${goal.q.name}: ${round(goal.route.metres)} m in ${round(t)} s, held ${round(held/fps)} s, ${(close/fps).toFixed(1)} s against another boat, ${dry} times ashore, at most ${quick.toFixed(1)} m/s, ${near.toFixed(1)} m to the bank, ${c.left.toFixed(1)} m left`)
 if(E.SAY)console.log(said.at(-1))
 if(E.SAY!=="all"){
 assert(c.done&&!c.lost,'does not arrive: '+said.at(-1))
 assert(dry<fps,'goes ashore: '+said.at(-1));assert(close<fps*1.5,'goes through others: '+said.at(-1))
 assert(quick<row.top*1.3+.4,'too fast: '+said.at(-1))
 }
}
assert(said.length>=min(many,2),'no way on the water')
console.log('boating: '+said.join(' · '))
