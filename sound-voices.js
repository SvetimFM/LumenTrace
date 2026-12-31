// People who talk to each other, as one hears them in a street: that it is speech, who has the
// word, whether it was a question, and nothing of what they say. There are no words in it and no
// language, only syllables that nobody has ever meant: a voice with its partials, vowels that
// glide into one another, a breath of a consonant. Every syllable follows from the seed of
// the people and the second of the world, so the same moment always has the same talk.
import {bands,levelA,pascals,p0} from './acoustics.js?v=a24778a34563'
import {speakingLevel,normal as LEVEL,outdoors} from './voice-field.js?v=a24778a34563'
export {effort} from './voice-field.js?v=a24778a34563'
import {speech} from './sound-causes.js?v=a24778a34563'
import {roomAt,roomSound,letIn} from './sound-rooms.js?v=a24778a34563'
import {interiors} from './interiors.js?v=a24778a34563'
import {bodyOf} from './people.js?v=a24778a34563'
const {PI,abs,min,max,sqrt,pow,log,log2,log10,hypot,floor,round,sin,cos,exp}=Math
const none=()=>new Float64Array(8)
import {mix,dice,rolls,breathOf,beatOf,vowels,tableOf,seatTogether,answer,paceOf,walkingGroup,partyOf,exchange} from './conversation.js?v=a24778a34563'
export {turnOf} from './conversation.js?v=a24778a34563'

// The long-term average spectrum of speech in thirds of an octave from 100 Hz to 10 kHz: Byrne et al. 1994,
// J Acoust Soc Am 96:2108, table II, the mean of men and women in twelve languages.
const average=[54.4,57.7,56.8,60.2,60.3,59,62.1,62.1,60.5,56.8,53.7,53,52,48.7,48.1,46.8,45.6,44.5,44.3,43.7,43.4]
const averageAt=f=>{const u=max(0,min(19.999,10*log10(f/100))),i=floor(u);return average[i]+(average[i+1]-average[i])*(u-i)}
const WOMAN=1.17
// How much a vowel lifts a frequency, in decibels: wide and gentle, as from some way off.
const lift=(v,f,k)=>{let e=.05;for(let i=0;i<3;i++){const w=(70+.09*v[i])*k;e+=[1,.8,.7][i]/(1+((f-v[i]*k)/w)**2)}return 10*log10(e)}
// The mean of all vowels at a frequency, so that a long talk has the spectrum of the table.
const even=[1,WOMAN].map(k=>Array.from({length:73},(_,i)=>{const f=80*pow(2,i/12);return 10*log10(vowels.reduce((n,v)=>n+pow(10,lift(v,f,k)/10),0)/vowels.length)}))
const evenAt=(f,woman)=>{const u=max(0,min(71.999,12*log2(f/80))),i=floor(u),l=even[woman?1:0];return l[i]+(l[i+1]-l[i])*(u-i)}
// What the consonants add above 2 kHz is taken off the vowels, and all of it is set to a
// level: measured with tests/sound-voices.mjs.
const SET=4.2,trim=[0,0,0,0,0,0,0,0]
const trimAt=f=>{const u=max(0,min(6.999,log2(f/62.5))),i=floor(u);return trim[i]+(trim[i+1]-trim[i])*(u-i)}
const TOP=3700
// The partials of a voice of hz in a vowel, in Pa at 1 m: [[number, pressure], …].
function partials(hz,v,woman,level){
 const out=[],k=woman?WOMAN:1
 let top=0
 for(let n=1;n*hz<TOP;n++){
   const f=n*hz,L=averageAt(f)+10*log10(hz/(.2316*f))+lift(v,f,k)-evenAt(f,woman)+trimAt(f)+level-LEVEL+SET-9.4
   top=max(top,L);out.push([n,L])
 }
 return out.filter(q=>q[1]>top-38).map(([n,L])=>[n,pascals(L)])
}

// One syllable: a consonant, and two vowels that run into each other. at: in seconds after `start`.
// The second part begins when the first has gone through whole periods, so the voice does not
// break between them.
const FADE=.3
function sound(h,from,start,q,{hz,woman,level,more,seed}){
 const {pace}=h,f0=hz*q.pitch,L=level+q.loud
 if(q.hiss){
   const [kind,k]=q.hiss,p=pascals(L-9+3*k),burst=kind==='t'
   h.shoot(from,{when:start/1+(q.at-(burst?.012:.075))/pace,bands:(burst?[0,.1,.3,.5,.8,1,.9,.5]:k<.5?[0,0,0,.05,.12,.45,1,1]:[0,0,.03,.12,.5,1,.6,.25]).map(v=>v*p*(burst?1.3:1)),attack:(burst?.003:.03)/pace,decay:burst?.011:.5,note:(burst?.05:.095)/pace,seed:seed+1,more})
 }
 let at=q.at,f=f0
 for(let i=0;i<2;i++){
   const r=i?q.end:q.bend,g=q.long*.62,want=q.long*(i?.62:.42),k=log(r)||1e-9,cycles=round(f*g/k*(exp(k*want/g)-1)),step=i?want:g/k*log(1+k*cycles/(f*g)),note=i?want:step/(1-FADE)
   const list=partials(f,vowels[q.vowels[i]],woman,L-(i?1.5:0))
   h.shoot(from,{when:start+at/pace,note:note/pace,attack:(i?q.x:min(.05,FADE*note))/pace,hold:1,seed:seed+2+i,more,
     // A little air goes through every voice.
     bands:[0,0,0,0,0,.25,.5,.4].map(v=>v*pascals(L-20)),decay:9,tones:list.map(([n,p])=>[n*f,n*f*r,p,9,g/pace])})
   q.x=FADE*note;at+=step;f*=exp(k*step/g)
 }
}
// What sounds of somebody at the moment. Kept for each hearing.
const states=new WeakMap()
const stateOf=h=>{let s=states.get(h);if(!s)states.set(h,s={ends:[],lines:new Map(),places:new WeakMap()});return s}
const MOST=20
const free=(h,st)=>{st.ends=st.ends.filter(t=>t>h.now);return MOST-st.ends.length}
function play(h,st,world,list,from,voice,key){
 // From its first breath on: the consonant comes before the vowel.
 for(const [i,q] of list.entries()){
   const when=h.due(world+q.at-.08)
   if(when===null||free(h,st)<3)continue
   sound(h,from,when+(.08-q.at)/h.pace,{...q},{...voice,seed:mix(key,i)%9e8})
   const end=when+(.1+q.long*1.1)/h.pace
   st.ends.push(end-.5*q.long/h.pace,end);if(q.hiss)st.ends.push(when+.1/h.pace)
 }
}
const womanOf=seed=>bodyOf(seed%1).sex===0
const pitchOf=(seed,woman)=>(woman?186:104)+(woman?34:32)*dice(floor(seed%1*4294967296),11)

// --- a line that somebody says ----------------------------------------------------
// The people of a scene say what they are given to say. How many syllables a text has: groups of vowels, or
// the signs of a script that writes syllables.
export function syllables(word){
 const signs=word.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g)?.length??0
 const letters=word.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g,''),groups=letters.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/([^aeiouy])e\b/gi,'$1').replace(/([^aeiouyszcgxh])es\b/gi,'$1s').match(/[aeiouyœæøаеёиоуыэюяіїєαεηιουω]+/gi)?.length??0
 return signs+(/\p{L}|\p{N}/u.test(letters)?max(1,groups||round(letters.length/2.6)):0)
}
const spoken=new Map()
export function lineOf(text,seed=1){
 const id=seed+'\n'+text
 let line=spoken.get(id)
 if(!line){
   const list=[],r=rolls(floor(seed%1?seed*4294967296:seed),21);let at=.05
   for(const [,said,mark] of String(text).matchAll(/([^.!?…,;:。、！？\n]+)([.!?…,;:。、！？\n]*)/g)){
     const open=said.trim().split(/\s+/).flatMap(w=>{const n=syllables(w);return Array.from({length:n},(_,i)=>i===0&&w.length>3)})
     if(!open.length)continue
     const stop=!mark||/[.!?…。！？\n]/.test(mark)
     at=breathOf(list,at,open.length,r,{ask:/[?？]/.test(mark),call:/[!！]/.test(mark),last:stop,open})+(stop?.42:.2)
   }
   line={list,seconds:list.length?list.at(-1).at+list.at(-1).long+.1:0}
   if(spoken.size>200)spoken.clear()
   spoken.set(id,line)
 }
 return line
}
// Somebody at a place says a line, once: call it when it begins, or in every picture while it lasts, both
// sound the same. when: the second of the world at which it begins (else: now). woman, hz: whose voice it is, else by the seed.
// Returns how many seconds it takes.
export function talk(h,{at,text,seed=1,when,woman,hz,loud=0}){
 const {list,seconds}=lineOf(text,seed),st=stateOf(h),id=seed+'\n'+text+'\n'+(when??'')
 const old=st.lines.get(id)
 if(old&&h.time<=old.start+seconds+.3&&h.time>=old.start-.5)old.at=at
 else{
   woman??=womanOf(seed)
   st.lines.set(id,{start:when??h.time+.09,at,list,seconds,key:mix(floor(seed%1?seed*4294967296:seed),31),voice:{woman,hz:hz??pitchOf(seed,woman)},loud})
   say(h,st,id)
 }
 return seconds
}
function say(h,st,id){
 const q=st.lines.get(id)
 if(h.time>q.start+q.seconds+.3||h.time<q.start-5){st.lines.delete(id);return}
 if(q.played===h.until)return
 q.played=h.until
 const [x,y,z]=q.at,level=outdoors(h.sky)+q.loud
 play(h,st,q.start,q.list,q.at,{...q.voice,level,more:h.way(q.key,x,max(.5,y-h.ground),z)},q.key)
 if(h.time>=q.start&&h.time<q.start+q.seconds)h.say('talk',level-20*log10(max(1,hypot(x-h.at[0],y-h.at[1],z-h.at[2]))),q.at)
}

// --- everybody else -----------------------------------------------------------------
const NEAR=17,FAR=60,SINGLE=3
const powerAt=level=>speech.map(v=>v+level-LEVEL)
// Only the choice of nearby voices depends on the listener. A companion
// just outside hearing range still has a turn in the conversation.
function gather(people,h,st,city,greeting){
 const [X,,Z]=h.at,groups=[],parties=new Map(),stay=[]
 for(const a of people){
   if(a.spot)stay.push(a)
   else if(paceOf(a)){
     const id=partyOf(a)
     let party=parties.get(id)
     if(!party)parties.set(id,party=[])
     party.push(a)
   }
 }
 const near=a=>(a.x-X)**2+(a.z-Z)**2<=FAR*FAR
 for(const [id,party] of parties)if(party.length>1&&party.some(near))groups.push(walkingGroup(id,party))
 if(stay.some(a=>!tableOf(a)))seatTogether(stay,city?.rooms)
 for(const a of stay){
   const g=tableOf(a)
   if(g.people[0]!==a||!g.people.some(near))continue
   if(!g.talk){
     const reply=answer(g,greeting)
     if(!reply||h.until<reply.start-.1||h.from>reply.end)continue
   }
   let seats=st.places.get(g)
   if(!seats||city!==seats.city){
     const room=a.spot.room?roomAt(city,[a.x,a.spot.floor+1,a.z]):null
     st.places.set(g,seats={group:{...g,room,source:g},city})
   }
   groups.push(seats.group)
 }
 return groups
}
const mouth=(h,a)=>[a.x+(a.vx||0)*(h.late||0),a.spot?a.spot.act==='sit'?a.spot.y+.78:a.spot.floor+1.55:(a.y||h.ground)+1.55,a.z+(a.vz||0)*(h.late||0)]
const eats=r=>/dining|self/.test(interiors[r?.kind]?.use??'')

export function voices(h,s,{city}={}){
 const st=stateOf(h)
 for(const id of [...st.lines.keys()])say(h,st,id)
 if(h.at[1]-h.ground>60)return
 const here=roomAt(city,h.at),list=[],rooms=new Map(),{time}=h
 for(const g of gather(city?.population??[],h,st,city,s.greeting)){
   if(g.room&&!g.room.door&&g.room!==here)continue
   const level=speakingLevel(g.source??g,time,h.sky,s.greeting)
   if(g.room&&g.room!==here){
     let q=rooms.get(g.room)
     if(!q)rooms.set(g.room,q={n:0,relative:0})
     q.n+=g.people.length;q.relative+=g.people.length*10**((level-LEVEL)/10)
     continue
   }
   // Who is inside hears the talk of the room and not that of the street.
   if(here&&g.room!==here)continue
   const m=mouth(h,g.people[0]);list.push({g,level,d:hypot(m[0]-h.at[0],m[1]-h.at[1],m[2]-h.at[2])})
 }
 list.sort((a,b)=>a.d-b.d)
 let named=0
 for(const {g,d,level} of list.slice(0,SINGLE)){
   if(d>NEAR)break
   named++
   const people=g.order,n=floor(time/beatOf(g.key)),reply=answer(g.source,s.greeting)
   for(const i of reply?[reply.key]:[n-1,n,n+1]){
     const t=reply??exchange(g,i)
     const last=t.list.at(-1)
     if(!last||h.until<t.start-.1||h.from>t.start+last.at+.1)continue
     const a=people[t.who],from=mouth(h,a),far=hypot(from[0]-h.at[0],from[1]-h.at[1],from[2]-h.at[2]),woman=(a.woman??=womanOf(a.seed))
     play(h,st,t.start,t.list,from,{woman,hz:pitchOf(a.seed,woman),level,more:here?0:h.way(g.key%9e6+.5,from[0],max(.5,from[1]-h.ground),from[2])},mix(g.key,i))
     if(time>=t.start&&time<t.start+last.at+last.long)h.say(t.laughs&&time<t.start+1?'laugh':'talk',level-20*log10(max(1,far)),from)
   }
 }
 babble(h,st,list.slice(named),rooms,{here,city})
 cups(h,st,list,here)
}
// All others together: as loud as so many voices are, coming and going a little.
function babble(h,st,list,rooms,{here,city}){
 const sum=none(),to=[0,0,0]
 let all=0,n=0
 const add=(p,x,y,z)=>{let e=0;for(let b=0;b<8;b++){sum[b]+=p[b]*p[b];e+=p[b]*p[b]}to[0]+=x*e;to[1]+=y*e;to[2]+=z*e;all+=e}
 for(const [i,{g,d,level}] of list.entries()){
   const [x,y,z]=mouth(h,g.people[0]);n++
   // Of a group one speaks, four fifths of the time.
   const p=h.press(powerAt(level),d,here||i>30?0:h.way(g.key%9e6+.5,x,max(.5,y-h.ground),z));for(let b=0;b<8;b++)p[b]*=.9
   add(p,x,y,z)
 }
 for(const [r,q] of rooms){
   // What comes out of a room through its front: as loud as it is behind the panes, less 6 dB for
   // the way out (ISO 12354-4), and the area that lets it through.
   const S=roomSound(r,city,q.n),D=letIn(S,r.way==='open'?1:0),x=r.X-r.nz*r.door.u,z=r.Z+r.nx*r.door.u,y=r.y+1.5,d=hypot(x-h.at[0],z-h.at[2],y-h.at[1])
   if(d>30)continue
   add(h.press(speech.map((v,b)=>v+10*log10(q.relative*.4*4/S.area8[b])-6-D[b]+10*log10(S.area8[b])),d,h.way(r.i+7e6,x+.5*r.nx,1.5,z+.5*r.nz)),x,y,z)
 }
 if(all<1e-12)return
 const from=to.map(v=>v/all),t=h.time,k=1/sqrt(max(1,n)),d=hypot(from[0]-h.at[0],from[1]-h.at[1],from[2]-h.at[2])
 const come=1+k*(.3*sin(5.1*t)+.24*sin(7.7*t+1)+.2*sin(2.3*t+2)+.15*sin(11.3*t))
 // Half of it are syllables that stand out of the wash, so that it is people and not a wind.
 let left=.5
 if(n>0&&free(h,st)>6){
   const often=min(6,1.5*n+1),A=levelA([...sum].map(v=>10*log10(max(v,1e-16)/(p0*p0))))
   for(let i=floor(h.from*often)-1;i<=h.until*often+1;i++){
     const world=(i+.8*dice(i,51))/often,{g,d,level}=list[mix(i,52)%list.length],a=g.people[mix(i,53)%g.people.length],r=rolls(i,54),out=[]
     if(h.due(world-.08)===null)continue
     breathOf(out,0,1,r);out[0].loud=0;out[0].hiss=null
     // So loud that all of them bring what is left of the energy.
     const from=mouth(h,a),far=max(1,hypot(from[0]-h.at[0],from[1]-h.at[1],from[2]-h.at[2])),woman=(a.woman??=womanOf(a.seed))
     if(d<FAR)play(h,st,world,out,from,{woman,hz:pitchOf(a.seed,woman),level:min(level,A-3+20*log10(far)-10*log10(min(1,often*.2))),more:0},mix(i,55))
   }
 }else left=1
 const p=none();for(let b=0;b<8;b++)p[b]=sqrt(sum[b]*left)*come
 h.place('babble',p,from,{seed:61,send:h.back(d)})
 h.say('voices',h.aloud([...sum].map(sqrt)),from)
}
// Cups, glasses and spoons where people sit at tables: soft and seldom. Three modes of a cup, bent as those of a
// ring (assumed: 1, 2.3 and 3.7 times the lowest).
function cups(h,st,list,here){
 const tables=list.filter(({g,d})=>d<14&&(here?eats(here):/^(seating|table)/.test(g.people[0].spot?.kind??'')&&g.people[0].spot.act==='sit'))
 if(!tables.length)return
 const guests=tables.reduce((n,{g})=>n+g.people.length,0),often=min(.3,.022*guests)
 for(let n=floor(h.from)-1;n<=h.until;n++){
   if(dice(n,71,guests)>often)continue
   const {g,d}=tables[mix(n,72)%tables.length],a=g.people[mix(n,73)%g.people.length],c=cos(a.angle||0),e=sin(a.angle||0),from=[a.x+.45*e,(a.spot?.floor??h.ground)+.78,a.z+.45*c]
   for(let k=0;k<(dice(n,74)<.4?2:1);k++){
     const when=h.due(n+.9*dice(n,75)+.13*k)
     if(when===null||free(h,st)<2)continue
     const hz=1500+1300*dice(n,76),p=pascals(47+5*dice(n,77)-4*k)
     h.shoot(from,{when,attack:.003,bands:[0,0,.1,.3,.5,.4,.2,0].map(v=>v*p*.6),decay:.008,tones:[[hz,hz,p,.055,0],[hz*2.3,hz*2.3,p*.4,.03,0],[hz*3.7,hz*3.7,p*.12,.015,0]],seed:mix(n,78)%9e8})
     st.ends.push(when+.2)
     if(!k)h.say('cups',42-20*log10(max(1,d)),from)
   }
 }
}
export const words={talk:'Somebody talks',voices:'Voices',laugh:'Somebody laughs',cups:'Cups and glasses'}
