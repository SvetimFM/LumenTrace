// The weather is one state, whichever way one gets to a moment: openings, memory, link,
// the people who hold umbrellas, the words for the kernels, and the flashes of a storm.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {pack} from '../dist/world.js'
import {street,attach} from '../dist/streets.js'
import {conditions,deckOf,turned,skies,shelterOf,said,hoursOf} from '../dist/weather.js'
import {strikes,flashOf,attach as listen} from '../dist/lightning.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {trafficState} from '../dist/traffic-time.js'

for(const key of ['tokyo','nyc','paris','seattle','london','venice'])attach(key,JSON.parse(read(`dist/locations/${key}.json`)))
const [OFF,,RAIN,SNOW,,STORM]=skies.keys(),words=s=>[...pack(s).slice(2200,2210)]

// Every opening view: whoever holds an umbrella has rain, and whoever has a wet street had it.
for(const key of ['tokyo','nyc','paris','seattle','london','venice']){
 const s=street(key),q=conditions(s)
 assert.equal(s.rain,0,key+' is wet for no reason')
 if(q.shelter>0)assert(q.fall>0,key)
 if(q.film>.05||q.pool>.002)assert(s.forecast||s.past,key)
 console.log(key.padEnd(8),said(s),'· film',q.film.toFixed(2),'pool',q.pool.toFixed(3))
}
const home=Object.assign(street('tokyo'),{rain:0,forecast:OFF,past:undefined,time:0})
assert.deepEqual(words(home).slice(0,1),[-1]);assert.equal(shelterOf(home),0)

// After a rain it dries, the film before the pools, and any moment is the same moment.
const wet={...home,...{forecast:RAIN,weatherStrength:.8}},after={...wet,...turned(wet,{forecast:OFF})}
const film=h=>conditions({...after,time:h*3600}),line=[0,.25,.5,1,2,6].map(h=>[film(h).film,film(h).pool])
assert(line.every((v,i)=>!i||v[0]<=line[i-1][0]&&v[1]<=line[i-1][1]),'It gets wetter without rain')
assert(line[0][0]>.95&&line[0][1]>.02&&line.at(-1)[0]<.05,JSON.stringify(line))
const way=[6,.1,3,.4,2].map(h=>film(h).film),back=[2,.4,3,.1,6].map(h=>film(h).film).reverse()
assert.deepEqual(way,back)
assert.equal(film(.4).film,conditions({...after,hour:after.hour+.4,time:0}).film,'The clock of the scene and that of the world are one')

// Snow lies, and thaws when it is warmer. In June somebody who asks for snow gets it.
const snow={...home,date:'2026-01-14',forecast:SNOW,weatherStrength:.8},lies={...snow,...turned(snow,{forecast:OFF})}
assert(conditions(snow).lying>.03&&conditions(snow).fall<0)
// Flakes fill the ruts again, and the wheels clear them when it is over.
{const busy={...snow,traffic:.8},over={...busy,...turned(busy,{forecast:OFF})};assert(words(busy)[4]<.8*words(over)[4]&&words(busy)[4]>.4*words(over)[4],'fresh snow fills the ruts')}
// Nothing falls out of a blue sky: the clouds follow the weather, and without one the satellites.
assert(deckOf(conditions(snow))+.237*conditions(snow).haze>.25,'snow falls from a closed deck')
assert.equal(deckOf(conditions({...snow,forecast:0,snow:0,past:undefined})),undefined)
assert(conditions({...lies,warmer:9,time:3600*8}).lying<conditions({...lies,time:0}).lying)
assert(conditions({...snow,date:'2026-06-14'}).lying>.03)
// By hand and back again: dry is dry.
assert.deepEqual(words({...wet,...turned(wet,{forecast:OFF,dry:true})}),words(home))

// The link keeps what lies there.
for(const s of [wet,{...after,time:900},{...lies,warmer:4},{...wet,loosened:['bench:1']}]){
 // The page opens the place at the date of the address, then reads the rest.
 const link=new URL(linkTo(s,'https://example.org')),date=link.searchParams.get('date')
 const copy=restoreLink(street('tokyo','Shibuya',date,s.hour),link.hash)
 assert.deepEqual(words(copy),words(s));assert.deepEqual(copy.loosened,s.loosened)
}
// The people know: another sky is another history of the street, wetness by hand is not.
const id=s=>trafficState(s).id
assert.notEqual(id(home),id(wet));assert.equal(id(home),id({...home,rain:.5}))

// Lightning: the same storm forwards, backwards and in pieces.
const storm={...home,forecast:STORM,weatherStrength:.9},all=strikes(storm,0,600)
assert(all.length>20&&strikes(home,0,600).length===0)
assert.deepEqual([400,0,200].flatMap(t=>strikes(storm,t,t+200)).sort((a,b)=>a.time-b.time),all)
// No more than three flashes in any second (WCAG 2.3.1). Each has two pulses.
for(const c of all)assert(2*strikes(storm,c.time,c.time+1).length<=3)
const seen=all.map(c=>[c,flashOf(storm,c.time+.03)]).filter(([,f])=>f)
assert(seen.length>10&&seen.every(([,f])=>f.light>0&&f.light<5&&f.up>0))
const [c,f]=seen.sort((a,b)=>b[1].light-a[1].light)[0],p=words({...storm,time:c.time+.03})
assert.deepEqual(p.slice(6),[f.light,f.az,f.up,f.cloud?-1:f.key].map(Math.fround))
assert.deepEqual(words({...storm,time:c.time+3}).slice(6),[0,0,0,0])
// The thunder needs its time.
let step,heard=[]
listen({on:(e,work)=>step=work,emit:(e,x)=>heard.push([e,x])})
for(let t=0;t<600;t+=.5)step({...storm,time:t+.5},t+.5,.5)
assert.equal(heard.length,all.length)
for(const [i,[e,x]] of heard.entries()){
 assert.equal(e,'thunder');assert(x.delay<=0&&x.delay>-.5,'It was within the last picture. Its way to the ear belongs to the ear')
 assert.equal(x.at[0],all[i].x)
}
console.log('Weather is one state')
