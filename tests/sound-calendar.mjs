// Bells by the calendar: Easter against its published dates, the plain hunt against the rows that every
// English ringer learns, the 108 strokes of the last night of the year.
import assert from 'node:assert/strict'
import {easter,dayOf,hunt,mute} from '../dist/sound-calendar.js'
import {towers,strokes,bells} from '../dist/sound-bells.js'
import {Hearing,causes} from '../dist/hearing.js'
for(const d of ['1900-04-15','1961-04-02','2000-04-23','2008-03-23','2011-04-24','2024-03-31','2025-04-20','2026-04-05','2027-03-28','2038-04-25'])assert.equal(new Date(easter(+d.slice(0,4))).toISOString().slice(0,10),d,'Easter')
assert.equal(dayOf('2026-12-24').week,4,'a Thursday');assert.equal(dayOf('2026-12-31',1).month,1)
assert.equal(hunt(6).map(r=>r.join('')).join(' '),'123456 214365 241635 426153 462513 645231 654321 563412 536142 351624 315264 132546 123456')
const box=(x,z,r)=>[x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r],land=(lat,lon,use='bell_tower')=>({lat,lon,buildings:[[30,box(0,60,2.5),0,,,{use,name:'Test',roofHeight:4}]],roads:[],green:[],things:{}})
// All strokes of a day, each once: a quarter also has those that still ring from the one before.
const day=(tower,date,from=0,to=96)=>{const all=new Map();for(let k=from;k<=to;k++)for(const [t,b,f] of strokes(tower,k,date))all.set(t.toFixed(2)+'/'+b,[t,b,f]);return [...all.values()].sort((a,b)=>a[0]-b[0])}
// 1. A temple: 107 in the old year, one in the new one, and on no other day.
{
 const [tower]=towers(land(35.6,139.7,'temple')),all=day(tower,'2026-12-31',90,96).filter(q=>q[0]>19*3600)
 assert.equal(all.length,108);assert.equal(all.filter(q=>q[0]<86400).length,107);assert(all.at(-1)[0]>=86400&&all.at(-1)[0]<86410)
 // Whoever begins his visit at midnight still hears the last one.
 assert.equal(strokes(tower,0,'2027-01-01').filter(q=>q[0]>=0&&q[0]<100).length,1);assert.equal(day(tower,'2026-12-30',90,96).filter(q=>q[0]>19*3600).length,0)
}
// 2. London on a Sunday: rounds and changes on six bells of a scale, no bell moves by more than one place.
{
 const [tower]=towers(land(51.5,-.13)),plain=day(tower,'2026-06-16',36,48).length,all=day(tower,'2026-06-14',36,48).filter(q=>q[1]>=tower.ring)
 assert(plain<200&&all.length>1500&&all.length%6===0,'strokes on a Sunday: '+all.length)
 const rows=[];for(let i=0;i<all.length;i+=6)rows.push(all.slice(i,i+6).map(q=>q[1]-tower.ring+1))
 assert(rows.every(r=>new Set(r).size===6),'a bell twice in a row');assert.equal(rows[0].join(''),'123456')
 for(const [i,r] of rows.entries())if(i)assert(r.every((b,k)=>Math.abs(rows[i-1].indexOf(b)-k)<2),'a bell jumps: '+rows[i-1]+' '+r)
 assert(new Set(rows.map(String)).size===12,'orders: '+new Set(rows.map(String)).size)
 const hz=tower.bells.slice(tower.ring).map(b=>b.prime);for(const [i,r] of [5/3,3/2,4/3,5/4,9/8,1].entries())assert(Math.abs(hz[i]/hz[5]/r-1)<.01,'not a scale')
 // And somebody hears them in that order.
 causes.length=0;causes.push(bells)
 const map=land(51.5,-.13),h=new Hearing(),[t0]=all[72],hour=Math.floor(t0/3600),s={type:6,key:'t',seed:1,target:[0,1.6,0],yaw:0,pitch:0,distance:0,rain:0,weather:0,wind:0,hour,date:'2026-06-14',rate:1},heard=[]
 let voices=0
 for(let i=0;i<70;i++){s.time=t0-hour*3600-.3+i*.1;const {frame}=h.hear(s,{city:{population:[]},map,now:i*.1,over:.1});voices=Math.max(voices,frame.shots.length);heard.push(...frame.shots.filter(q=>q.call==='signal'||q.tones.length>3))}
 heard.sort((a,b)=>a.at-b.at)
 const order=heard.map(q=>{let best=0,d=9;for(const [i,f] of hz.entries())for(const [a] of q.tones){const e=Math.abs(Math.log2(a/f/2));if(e<d){d=e;best=i+1}}return best}),got=order.slice(0,12).join(''),want=all.slice(72,84).map(q=>q[1]-tower.ring+1).join('')
 assert.equal(got,want,'the order at the ear')
}
// 3. Paris: silent before Easter, though the clock goes on, and calling to midnight before Christmas.
{
 const seat=towers(land(48.87,2.29))[0],tower={...seat,prays:true,strikes:true,catholic:true}
 const noon=date=>strokes(tower,48,date).length
 assert.equal(noon('2026-04-03'),16,'Good Friday has only the clock');assert(noon('2026-04-07')>60);assert(mute(dayOf('2026-04-04'),43200)&&!mute(dayOf('2026-04-05'),43200)&&!mute(dayOf('2026-04-02'),43200))
 const eve=day(tower,'2026-12-24',94,95).filter(q=>q[0]>23.7*3600).length,other=day(tower,'2026-12-23',94,95).filter(q=>q[0]>23.7*3600).length
 assert(eve>200&&other<20,`the evening before Christmas ${eve}, the one before that ${other}`)
 assert(day(tower,'2026-06-14',38,46).length>day(tower,'2026-06-16',38,46).length+200,'a Sunday like a Tuesday')
}
console.log('calendar: Easter of ten years, plain hunt on six, 107 and 1 at the end of the year, silence before Easter')
