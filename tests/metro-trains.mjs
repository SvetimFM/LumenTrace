// The trains below the street: on time, as large and as fast as the real ones, and the
// same for everybody who looks at the same second.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/streets.js'
import {stationsOf,buildOf} from '../dist/platforms.js'
import {stocks,stockOf,lengthOf,runOf,trainAt,headingOf,STAY,SPEED} from '../dist/metro-trains.js'
const {abs,min,max,sin,cos}=Math
const read=key=>attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url))))
// Published by the operators and makers. length, width, height in metres:
const known={
 fr:[77.44,2.46,3.45],   // RATP, MF 77 (five cars)
 uk:[117.45,2.92,3.68],  // TfL, Rolling Stock Information Sheets, S7
 jp:[96,2.55,3.465],     // Tokyo Metro, series 1000 (six cars of 16 m)
 us:[183.5,2.98,3.7],    // MTA NYCT, R160 (ten cars of 60 ft 2.5 in)
 seattle:[115.8,2.65,3.8]// Sound Transit, four cars of 95 ft
}
for(const [k,[l,w,h]] of Object.entries(known)){const q=stocks[k];assert(abs(lengthOf(q)-l)<.01*l&&abs(q.wide-w)<.03&&abs(q.high-h)<.06,k+' '+lengthOf(q))}
const said=[]
for(const key of ['paris','london','tokyo','nyc']){
 const g=read(key),q=stockOf(g),st=stationsOf(g)[0],{edge}=buildOf(g),s={target:[st.x,-10,st.z],hour:10,time:0}
 for(const track of [-1,1]){
  // Two hours, ten times a second.
  const dt=.1
  let old=null,arrivals=[],fast=0,hard=0
  for(let t=0;t<7200;t+=dt){
   const r=runOf(st,g,{hour:10,time:t},track)
   assert(!(r.open>0&&r.speed>0),'doors open while it runs')
   if(old&&r.at>=old.at){
    const v=(r.at-old.at)/dt
    fast=max(fast,v)
    assert(abs(v-(r.speed+old.speed)/2)<.05,key+' speed '+v+' '+r.speed)
    hard=max(hard,abs(r.speed-old.speed)/dt)
   }
   if(old&&old.wait>0&&r.wait===0){arrivals.push(t);assert(abs(r.at)<.02,'stops where it should')}
   old=r
  }
  // Standing passengers: at most 1.3 m/s2 (Transit Capacity and Quality of Service Manual).
  assert(fast<=SPEED+.01&&hard<1.45,key+' '+fast+' m/s '+hard)
  const gaps=arrivals.slice(1).map((t,i)=>t-arrivals[i])
  assert(gaps.length>30&&gaps.every(d=>abs(d-q.every)<.21),key+' on time')
  assert(q.every>STAY+30&&q.every<=300)
 }
 // Hours lead into each other: the time counts, not how it is written.
 for(let i=0;i<50;i++)assert(abs(runOf(st,g,{hour:10,time:3600+i*7},1).at-runOf(st,g,{hour:11,time:i*7},1).at)<1e-6)
 let most=0,near=Infinity
 for(let t=0;t<q.every;t+=1.7){
  s.time=t
  const a=trainAt(st,s,g),b=trainAt(st,s,g)
  assert.deepEqual(a,b)
  // The tubes of a car belong to the lamps around it: light that meets one by chance is not counted again.
  const lamp=[st.x+st.start*sin(st.yaw),-8,st.z+st.start*cos(st.yaw),-6.25],near8=p=>Math.hypot(p[0]-lamp[0],p[1]-lamp[1],p[2]-lamp[2])<14
  for(const p of trainAt(st,s,g,[lamp]).flatMap(o=>o.solids))if(p[3]===8)assert(near8(p)&&p[11]===-6.25);else assert(!(p[3]===13&&p[10]===0&&p[6]>1&&near8(p)),'a tube without its lamp')
  let n=0
  for(const o of a){
   n+=o.solids.length
   assert(o.solids.every(p=>p.length===16&&p.every(Number.isFinite)))
   for(const p of o.solids){
    const u=cos(st.yaw)*(p[0]-st.x)-sin(st.yaw)*(p[2]-st.z)
    // It keeps clear of the platform and of the other track, and does not float.
    assert(abs(u)+p[4]<edge-.01&&abs(u)-p[4]>0,key+' '+(abs(u)+p[4])+' of '+edge)
    near=min(near,edge-abs(u)-p[4])
   }
   most=max(most,o.solids.length)
  }
 }
 // ADA 38.53 (rapid rail): 3 inches between the train and the platform.
 assert(near<.0762,'gap '+near)
 assert(most<=350,key+' '+most+' solids')
 said.push(`${key} ${q.name} every ${q.every} s, gap ${(1000*near).toFixed(0)} mm, ${most} solids`)
}
console.log(said.join('; '))
