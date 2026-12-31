// One clock for the voice, jaw and gaze. No audio context is needed to
// sample the pose, even when a photograph is made at an earlier instant.
import {afterSip} from './sipping.js?v=a24778a34563'
import {neighbours,speakingLevel,normal} from './voice-field.js?v=a24778a34563'
const {abs,min,max,hypot,floor,sin,PI}=Math
export const mix=(a,b=0,c=0)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35)^Math.imul(c+13,0x165667b1);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return (h^h>>>13)>>>0}
export const dice=(...a)=>mix(...a)/4294967296

// The first three resonances of the mouth in ten vowels, men: Peterson and Barney 1952, table II. Those of a woman
// lie about 17 % higher.
export const vowels=[[270,2290,3010],[390,1990,2550],[530,1840,2480],[660,1720,2410],[730,1090,2440],[570,840,2410],[440,1020,2240],[300,870,2240],[640,1190,2390],[490,1350,1690]]

// The syllables of one breath: how long, how high, which vowels. Returns the time at its end.
const RATE=4.6
export function breathOf(out,at,n,r,{ask=false,call=false,last=true,open=null}={}){
 for(let i=0;i<n;i++){
   const u=n>1?i/(n-1):1,stress=(open?open[i]:r()<.36)?1:0,end=i===n-1
   const every=(.84+.24*r()+.16*stress+(end?.22:0))/RATE*.92,kind=r(),k=r()
   const pitch=(1.13-.25*u*(ask?.6:1))*(1+.11*stress*(1-.5*u))*(call?1.12:1)*(1+.05*(r()-.5))
   out.push({at,long:every*(.74+.1*r()),pitch:ask&&end?pitch*1.12:pitch,bend:end?(ask?1.16:.95):1+.09*(r()-.42),end:end?(ask?1.22:last?.86:1.05):.96+.06*r(),
     loud:(stress?2:-1.4)-(end&&!ask?2.5:0)-2*u+(call?3:0)+2*(r()-.5),vowels:[floor(r()*10),floor(r()*10)],hiss:kind<.3?['t',k]:kind<.62?['s',k]:null})
   at+=every
 }
 return at
}
// Laughter: a few short breaths, a fifth of a second from one to the next (Provine and Yong 1991), higher
// than the voice and ever softer.
function laughOf(out,at,r){
 const n=3+floor(r()*4),v=r()<.5?3:8
 for(let i=0;i<n;i++)out.push({at:at+.21*i,long:.105,pitch:1.5-.06*i,bend:1.05,end:.88,loud:-2-1.6*i,vowels:[v,8],hiss:['s',.9]})
 return at+.21*n
}
export const rolls=(...key)=>{let n=0;const k=mix(...key);return ()=>dice(k,n++)}

// --- who talks to whom ---------------------------------------------------------
// They take turns: one speaks for a few seconds, a fifth of a second later another one goes on
// (Stivers et al. 2009, PNAS 106:10587). Now and then nobody has anything to say (assumed).
export const beatOf=key=>3.4+2.6*dice(key,1)
export function turnOf(key,n,many){
 const T=beatOf(key),from=i=>(i+.45*dice(key,i,2))*T,start=from(n),stop=from(n+1)-.12-.35*dice(key,n,3),r=rolls(key,n,4),list=[]
 const who=(n+(dice(key,n,5)>.82?1:0)+1e6*many)%many
 if(dice(key,n,6)<.14)return {start,who,list}
 let at=0
 if(dice(key,n,7)<.07)at=laughOf(list,at,r)+.25
 while(at<stop-start-.5){
   const room=stop-start-at,count=max(2,min(3+floor(8*r()),floor(room*RATE*.92))),rest=room-count/RATE<.9
   at=breathOf(list,at,count,r,{ask:rest&&r()<.22,last:rest})+.22+.4*r()
 }
 return {start,who,list,laughs:dice(key,n,7)<.07}
}
// Group people before either camera or listener filters them by distance.
// An absent companion cannot take a turn, an off-screen one can.
const tables=new WeakMap()
const talks=/talk|listen|sit|table|rest|drink|wait|guide|show|watch|map|point|queue|serve/
export function seatTogether(stay,rooms){
 const own=[]
 for(const a of stay){
   // A tagged table takes precedence over distance between chairs.
   const g=own.find(g=>g.people[0].spot.enclosure===a.spot.enclosure&&
     !!g.people[0].spot.room===!!a.spot.room&&(a.spot.group!=null?g.spot===a.spot.group:
     g.spot==null&&g.people.length<6&&g.people.some(b=>
       abs((b.spot.floor??0)-(a.spot.floor??0))<.8&&abs(b.x-a.x)<1.5&&abs(b.z-a.z)<1.5&&hypot(b.x-a.x,b.z-a.z)<1.45)))
   if(g){g.people.push(a);g.key=min(g.key,floor(a.seed*4294967296))}
   else own.push({key:floor(a.seed*4294967296),spot:a.spot.group,people:[a]})
 }
 for(const g of own){
   g.talk=g.people.length>1&&g.people.some(a=>talks.test(a.spot.act+' '+a.act))
   g.order=g.spot==null?g.people:[...g.people].sort(bySeed)
   for(const a of g.people)tables.set(a,g)
 }
 neighbours(own,rooms,activity)
}
const bySeed=(a,b)=>a.seed-b.seed
export const tableOf=a=>tables.get(a)
const walkers=new WeakMap()
export const companyOf=a=>a.spot?tableOf(a):walkers.get(a)
export function walkTogether(list){
 const parties=new Map()
 for(const a of list){
   if(a.spot||a.car||!a.route||!(a.route.size>1))continue
   if(!paceOf(a)){walkers.delete(a);continue}
   const id=partyOf(a)
   let group=parties.get(id)
   if(!group)parties.set(id,group=[])
   group.push(a)
 }
 for(const [id,group] of parties){
   const g=walkingGroup(id,group)
   for(const a of group)walkers.set(a,g)
 }
}
export const paceOf=a=>!a.car&&!a.route?.pet&&a.route?.size>1&&(a.speed??0)<2
export const partyOf=a=>(a.id??0)-(a.route?.member??0)
export function walkingGroup(id,people){
 return {key:mix(id,41),people,order:[...people].sort(bySeed),talk:people.length>1}
}
// A small common cache for the adjacent turns of a conversation. It carries
// no state of the performance. A seek uses precisely the same syllables.
const turns=new Map()
export function exchange(g,i){
 const many=g.order.length,id=g.key+' '+i+' '+many
 let t=turns.get(id)
 if(!t){
   if(turns.size>=128)turns.clear()
   turns.set(id,t=turnOf(g.key,i,many))
 }
 const a=g.order[t.who]
 if(a.act!=='drinking')return t
 // A subset of the turn, identical for the audible and visible voice.
 const list=t.list.filter(q=>{
   const start=t.start+q.at-.08
   return afterSip(a,start,t.start+q.at+q.long)===start
 })
 return {...t,list}
}
const ease=t=>{const a=max(0,min(1,t));return a*a*(3-2*a)}

// A wave is a remembered input at a particular seat. Its target
// stays there even after a jump or a change of camera. The guest
// notices first, finishes a sip if necessary, then answers.
const replies=new WeakMap()
export function answer(g,greeting){
 if(!greeting||!g||g.people.length!==1||g.people[0].spot?.key!==greeting[1])return null
 let q=replies.get(g)
 if(q?.input===greeting)return q
 const [when,,x,y,z]=greeting,key=mix(g.key,floor(when*1000),75)
 const r=rolls(key,12),list=[],soon=when+.31+.26*r()
 const duration=breathOf(list,0,3+floor(5*r()),r,{ask:r()<.46})
 const start=afterSip(g.people[0],soon,soon+duration+.1)
 q={input:greeting,when,key,start,list,who:0,other:{x:g.people[0].x+x,y,z:g.people[0].z+z},end:start+duration+.4}
 replies.set(g,q)
 return q
}
// A moving average over the last 1.2 seconds of voiced time. A
// smooth integral at both ends of each vowel prevents level steps.
// The associated listener never feeds their own speech back in.
const memory=1.2
function sounded(t,time){
 const age=time-t.start,last=t.list.at(-1)
 if(!last||age<0||age>last.at+last.long+memory)return 0
 let seconds=0
 for(const q of t.list){
   if(q.at>=age)break
   if(q.at+q.long<=age-memory)continue
   const u=age-q.at
   seconds+=q.long*(ease(u/q.long)-ease((u-memory)/q.long))
 }
 return seconds/memory
}
function activity(g,time,greeting){
 if(!g.talk){
   const t=answer(g,greeting)
   return t?sounded(t,time):0
 }
 const i=floor(time/beatOf(g.key))
 return min(1,sounded(exchange(g,i),time)+sounded(exchange(g,i-1),time))
}

// The vowels with the more open mouth have the higher first resonance.
// Move smoothly into a turn and relax before the next person replies.
export function expression(g,time,sky,greeting){
 const reply=answer(g,greeting)
 if(!g?.talk&&!reply)return null
 let i=floor(time/beatOf(g.key)),t=reply??exchange(g,i)
 if(!reply&&time<t.start)t=exchange(g,--i)
 const last=t.list.at(-1)
 if(!last)return null
 const age=time-t.start,left=last.at+last.long-age
 const since=reply?time-reply.when-.1:age,remaining=reply?reply.end-time:left
 if(since<0||remaining<=0)return null
 const attention=ease(since/.33)*ease(remaining/.28),who=g.order[t.who]
 const other=reply?.other??g.order[(t.who+1+floor(dice(g.key,i,9)*(g.order.length-1)))%g.order.length]
 let open=0
 for(const q of t.list){
   const phase=(age-q.at)/q.long
   if(phase<0)break
   if(phase>=1)continue
   const stress=max(0,min(1,.52+.08*q.loud))
   const [a,b]=q.vowels,w=ease((phase-.24)/.4)
   const f=vowels[a][0]*(1-w)+vowels[b][0]*w
   open=(.24+.42*(f-270)/460+.32*stress)*sin(PI*phase)
   break
 }
 const effort=(speakingLevel(g,time,sky,greeting)-normal)/12
 // Extra articulation can widen a vowel. It cannot open a closed lip.
 open+=.65*effort*open*(1-open)
 return {who,other,attention,open,age,effort,...reply&&{since}}
}
