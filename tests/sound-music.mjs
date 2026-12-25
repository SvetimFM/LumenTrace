// Music against the rules of its craft (chord tones where it counts, voices that move by steps, a
// cadence at the end) and against the walls: how loud it is at a table and before the door.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing,causes} from '../dist/hearing.js'
import {music,playAt,compose,placesOf,pieceOf,facade,words} from '../dist/sound-music.js'
import {meter,octaves,record,clicks} from './listen-fixture.mjs'
const rate=24000,mod=(a,n)=>(a%n+n)%n,said=[]
// The chords once more, from a book of harmony and not from the module: third and seventh (or
// sixth) of each, and the scale that belongs to it.
const book={M:[[4,11],'0 2 4 5 7 9 11'],S:[[4,9],'0 2 4 5 7 9 11'],m:[[3,10],'0 2 3 5 7 9 10'],i:[[3,10],'0 1 3 5 7 8 10'],n:[[3,9],'0 2 3 5 7 9 11'],d:[[4,10],'0 2 4 5 7 9 10'],b:[[4,10],'0 1 4 5 7 8 10'],x:[[4,10],'0 2 4 6 7 9 10'],h:[[3,10],'0 1 3 5 6 8 10'],o:[[3,9],'0 2 3 5 6 8 9 11']}
const scaleOf=c=>book[c.q][1].split(' ').map(v=>(c.root+ +v)%12)
let moves=0,steps=0,strong=0,tones=0,leads=0,resolves=0,big=0
for(let seed=1;seed<=14;seed++)for(const mood of ['jazz','solo','dance']){
 const p=pieceOf(seed*977,seed%3,mood),n=p.length,at=beat=>p.chords.findLast(c=>c.at<=beat+1e-6),all=p.bars.flatMap((l,b)=>l.map(q=>({...q,at:b*p.beats+q.beat})))
 for(const [i,c] of p.chords.entries()){
   const pcs=c.voicing.map(m=>m%12);for(const g of book[c.q][0])assert(pcs.includes((c.root+g)%12),`${mood} ${c.name} has its guide tones`)
   for(const a of c.voicing)for(const b of c.voicing)assert(b-a!==13,'no minor ninth in a chord')
   const last=p.chords[i-1]
   if(last)for(const [k,m] of c.voicing.entries()){const w=Math.abs(m-last.voicing[k]);assert(w<=4,`${mood} ${seed}: ${last.name} ${c.name} a voice leaps ${w}`);moves+=w;steps++}
   // A dominant goes a fifth down or half a step, or from bVII home. The minor chord on the third step stands for home.
   if(/[db]/.test(c.q)&&p.chords[i+1]&&mood!=='dance'){const to=p.chords[i+1],w=mod(c.root-to.root+(to.q==='i'&&c.name!=='11h'&&mod(c.root-to.root,12)!==7?4:0),12);if(w){leads++;if([7,1,11,10].includes(w))resolves++}}
 }
 const lead=all.filter(q=>q.part==='lead');let old=null
 for(const q of lead){
   const c=at(q.at),early=q.beat%1&&q.len>=1,on=p.beats===3?q.beat===0:q.beat%2===0
   const from=[...scaleOf(c),...early?scaleOf(at(q.at+.5)):[]];assert(from.includes(q.midi%12),`${mood} ${seed} bar ${c.bar}: ${q.midi} over ${c.name}`)
   if(on){strong++;if(c.tones.includes(q.midi%12))tones++;assert(!c.voicing.some(v=>q.midi-v===1||q.midi-v===13),'a clash on a strong beat')}
   if(old!==null&&Math.abs(q.midi-old)>9)big++
   old=q.midi;assert(q.midi>=60&&q.midi<=88)
 }
 if(mood!=='dance'){
   const end=p.chords.at(-1);assert.equal(end.root,p.key);assert(/[Sn]/.test(end.q),'it ends at home');assert([2,3,4,7].includes(mod(lead.at(-1).midi-p.key,12)))
   assert(p.bars.slice(-2).every(l=>!l.length),'and then there is a pause')
   // It breathes: at least a tenth of the time nobody sings.
   const sung=lead.reduce((a,q)=>a+q.len,0)/(p.beats*(n-4));assert(sung>.35&&sung<.9,mood+' sings '+sung)
 }
 // No four bars come again within two minutes, and no two bars of a melody follow each other twice.
 const bars=Math.min(n,Math.ceil(120/(p.beats*p.beat))),sign=b=>JSON.stringify(p.bars[b].filter(q=>!/sweep|tap|hat/.test(q.part)).map(q=>[q.beat,q.midi??q.chord,q.part])),seen=new Set()
 if(mood!=='dance')for(let b=0;b+4<=bars;b++){const key=[0,1,2,3].map(k=>sign(b+k)).join();assert(!seen.has(key),mood+' '+seed+' repeats '+b);seen.add(key)}
}
assert(tones/strong>.6,'chord tones on strong beats '+tones/strong);assert(resolves/leads>.9,'dominants resolve '+resolves/leads);assert(moves/steps<2);assert(big<40,'leaps '+big)
said.push((moves/steps).toFixed(2)+' semitones a voice',(100*tones/strong).toFixed(0)+' % chord tones on strong beats',(100*resolves/leads).toFixed(0)+' % of dominants resolve')
// The same place and bar: the same notes, whatever was asked for in between.
const one=JSON.stringify(compose({seed:5,bar:777,mood:'jazz'}));for(let i=0;i<14;i++)compose({seed:90+i,bar:3,mood:'solo'})
assert.equal(JSON.stringify(compose({seed:5,bar:777,mood:'jazz'})),one);assert.notEqual(JSON.stringify(compose({seed:6,bar:777,mood:'jazz'}).notes),JSON.stringify(compose({seed:5,bar:777,mood:'jazz'}).notes))
assert.notDeepEqual(compose({seed:5,bar:0,mood:'jazz'}).notes,compose({seed:5,bar:100,mood:'jazz'}).notes)
// Swing: the second eighth comes at about two thirds of the beat (1.5 to 2 to 1 at these speeds).
{const {bpm,swing}=compose({seed:5,bar:1,mood:'jazz'});assert(swing/(1-swing)>1.5&&swing/(1-swing)<2.05,'swing '+swing+' at '+bpm)}

// --- in a street ---
causes.length=0;causes.push(music)
const base={type:6,key:'t',seed:7,yaw:0,pitch:0,distance:0,rain:0,weather:0,wind:0,date:'2026-06-16',rate:1}
const wall=[-3,10,3,10,3,18,-3,18],shops=kind=>Array.from({length:40},(_,i)=>[kind,i*900+500,9.8,'x',{hours:'Mo-Su 07:00-02:00'}])
function place(kind,mood,skip=0,lat=48.87,lon=2.29){
 const map={lat,lon,buildings:[[12,wall,0]],roads:[],green:[],things:{},shops:shops(kind)},q=placesOf(map).filter(q=>q.mood===mood)[skip]
 assert(q,kind+' with '+mood);map.shops=map.shops.map((v,i)=>i===q.i?[v[0],0,9.8,...v.slice(3)]:v)
 return {map:{...map},room:{i:q.i,seed:1,X:0,Z:10,nx:0,nz:-1,w:6,a:-3,b:3,d:8,top:3,y:0,kind:q.kind,door:{u:0,half:.5,tall:2.1},open:true}}
}
// So far below the end of the scale that the limiter leaves the drums alone.
const QUIET=.02
function listen({map,room},at,seconds,{hour=20,time=0,date=base.date,...more}={}){
 const e=new Engine(rate),h=new Hearing(),s={...base,target:at,hour,date,...more},city={population:[],rooms:room?[room]:[]},lines=[];let live=0
 const sound=record(e,seconds,(i,e)=>{
   live=Math.max(live,e.shots.length)
   if(i%9)return
   s.time=time+i*128/rate;const {frame,heard}=h.hear(s,{city,map,now:e.time,over:.049});frame.voices=[];frame.drops=[];lines.push(...heard.filter(q=>words[q[0]]));e.frame({...frame,on:true,gain:QUIET})
 })
 return {sound,live,lines,loud:meter(sound[0],rate)-20*Math.log10(QUIET),octaves:octaves(sound[0],rate)}
}
const cafe=place('cafe','jazz'),table=listen(cafe,[0,1.6,14],6),door=listen(cafe,[1,1.6,6],3)
assert(Math.abs(table.loud-62)<4,'at a table '+table.loud);assert(table.live<=30,'shots at once '+table.live);assert(table.lines.some(q=>q[0]==='jazz here'))
assert(door.loud<table.loud-15&&door.loud>8,'before the door '+door.loud);assert(clicks(table.sound[0].subarray(rate),rate)<6)
assert.deepEqual(listen(cafe,[0,1.6,14],.6).sound[0],listen(cafe,[0,1.6,14],.6).sound[0])
assert.equal(listen(cafe,[0,1.6,14],.5,{hour:4}).lines.length,0,'closed at four');assert.equal(listen({...cafe,room:{...cafe.room,open:false}},[1,1.6,6],.5).lines.length,0)
// Nobody has drawn its room: it plays behind the nearest wall.
assert(listen({map:cafe.map},[1,1.6,6],1).lines.some(q=>q[0]==='jazz'))
// The glass of 6 mm lets the bass of a bar by and keeps the rest (Rw 32).
const bar=place('bar','dance',0,40.75,-73.98),inBar=listen(bar,[0,1.6,14],2),out=listen(bar,[1,1.6,6],2),tilt=o=>o[0]-o[5]
const shut=facade(8,[14,18,23,30,35,27,32,38]);assert(20*Math.log10(shut[0]/shut[4])>10)
assert(inBar.loud>table.loud+10&&out.loud<inBar.loud-15,'a bar '+inBar.loud+' '+out.loud);assert(tilt(out.octaves)>tilt(inBar.octaves)+4,'bass through the wall '+tilt(inBar.octaves)+' '+tilt(out.octaves))
said.push('at a table '+table.loud.toFixed(0)+' dB(A), before the door '+door.loud.toFixed(0),'a bar '+inBar.loud.toFixed(0)+' and '+out.loud.toFixed(0),'at most '+Math.max(table.live,inBar.live)+' shots')
// A party on a Saturday night and none on a Tuesday.
const flats={lat:48.87,lon:2.29,buildings:Array.from({length:100},(_,i)=>{const x=i%10*60-270,z=(i/10|0)*60-270;return [18,[x,z,x+20,z,x+20,z+12,x,z+12],0]}),roads:[],green:[],things:{},shops:[]}
const ears=[[0,-20],[-40,40],[80,-80],[140,20],[-140,100],[20,140],[-160,-160],[160,160]].map(([x,z])=>[x,1.6,z]),parties=date=>ears.filter(at=>listen({map:flats},at,.3,{hour:23,date}).lines.some(q=>q[0]==='party')).length
const saturday=parties('2026-06-20');assert(saturday>0,'a party on Saturday');assert.equal(parties('2026-06-16'),0);said.push(saturday+' of 8 places hear a party')
// A radio on a sill: its level at 1 m is the one that was asked for, and it has no bass.
causes.length=0;causes.push((h,s)=>playAt(h,s,{at:[0,1.6,1],seed:4,mood:'jazz',loud:62}))
const radio=listen({map:{...flats,buildings:[]}},[0,1.6,0],6);assert(Math.abs(radio.loud-62)<4,'a radio '+radio.loud);assert(radio.octaves[0]<Math.max(...radio.octaves)-20,'a radio with bass '+radio.octaves.map(v=>v.toFixed(0)));assert(radio.lines.some(q=>q[0]==='radio'));said.push('a radio of 62: '+radio.loud.toFixed(0))
console.log('music: '+said.join(', '))
