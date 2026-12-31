// Bells: those of the churches at the quarters and the hours, the bell of a temple at six, and
// the small voices of a crossing that say when one may walk (the evening of Japan: sound-chime.js). A stroke is a function of
// the world's clock and of the tower, so the same moment always has the same sound.
import {pascals,weighA} from './acoustics.js?v=a24778a34563'
import {cycle as scramblePeriod,walk as scrambleWalk} from './scramble.js?v=a24778a34563'
import {signalAt} from './junctions.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {countryOf} from './things.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {evening,words as more} from './sound-chime.js?v=a24778a34563'
import {dayOf,mute,ringing} from './sound-calendar.js?v=a24778a34563'
const {min,max,abs,sqrt,cbrt,pow,log10,log2,exp,floor,round,hypot,cos,sin}=Math
export const words={bell:'A church bell',bells:'Church bells',westminster:'Big Ben','temple bell':'A temple bell',crossing:'The crossing says walk',cuckoo:'A cuckoo at the crossing',chirp:'A chirp at the crossing',...more}

const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return ((h^h>>>13)>>>0)/4294967296}
const octave=hz=>max(0,min(7,round(log2(hz/62.5))))

// --- one bell ---------------------------------------------------------------
// What it sounds, as multiples of the prime: hum, prime, tierce and quint as Perrin, Charnley and
// de Pont give them for a well tempered bell (1983, J Sound Vib 90:29, table 1: 1, 2, 2.378,
// 2.997, 4 of the hum) with the superquint that they measured (6.016), the octave nominal and
// those above it from the table of the thesis at repositum.tuwien.at/retrieve/19117 (4.08, 5.27, 6.5
// and 8 where the nominal is 2). The third row is how long each rings, as a part of the hum: the
// same table (prime 30 to 60 %, tierce 15 to 30, quint 1 to 3, nominal 3 to 5, superquint 5, octave
// 3, the rest 2 to 3). It has the strengths only in words, from weak to very strong. The numbers for them are assumed.
//               hum prime tierce quint nominal tenth superquint octave fourth sixth triple
const ratios=   [.5, 1,   1.189, 1.4985,2,     2.52, 3.008,     4.08,  5.27,  6.5,  8]
const strengths=[.6, .62, .8,    .16,   1,     .26,  .8,        .5,    .3,    .16,  .08]
const rings=    [1,  .42, .24,   .03,   .045,  .02,  .05,       .03,   .03,   .02,  .02]
// How far an old bell may lie from that (assumed, well inside of the range of the table).
const strays=   [.03,.015,.012,  .02,   0,     .02,  .004,      .012,  .02,   .02,  .02]
// Weight in kg from the width in m: the four bells of San Marco of 1910, 1.56 m and 2556 kg, 1.385 and
// 1807, 1.29 and 1366, 1.16 and 1011, all have 636 to 680 times the third power.
export const weightOf=wide=>660*wide**3
// Bells of one shape: the pitch falls with the third root of the weight. A bell of 2750 kg
// has its prime at c' (book of the bells of Bonn, archdiocese of Cologne, with 1500 kg at es', 1100 at f', 700 at g').
export const primeOf=kg=>261.6*cbrt(2750/kg)
// Seconds until the hum has died away: the same book has 100, 75, 65, 60 for these four. Taken as 60 dB.
export const ringOf=prime=>min(150,100*261.6/prime)
// How loud a stroke is at 1 m, dB(A). About 80 at the gate of a church (All Saints, Wokingham), 110 to 125
// beside the bells (Svantek, church bell noise). With 7 dB more for ten times the weight (assumed).
export const loudOf=kg=>112+7*log10(kg/1000)
export function bellOf(kg,seed,prime=primeOf(kg)){
 const T=ringOf(prime),parts=ratios.map((r,i)=>{
   const hz=prime*r*(1+strays[i]*(2*hash(seed,i)-1))
   // Nothing is quite round, so each partial is a pair that beats slowly. The width is assumed.
   return {hz,a:strengths[i],tau:max(.12,T*rings[i])/6.91,split:i>7?0:(.12+.5*hash(seed,20+i))*(1+hz/1500),long:i<3}
 }).filter(p=>p.hz<7500)
 return level({kg,prime,parts,clang:.12,attack:.002},loudOf(kg))
}
// Strengths become pascals at 1 m, so that all together have the level that is asked for.
function level(bell,dBA){
 const e=bell.parts.reduce((n,p)=>n+p.a*p.a*pow(10,weighA(p.hz)/10),0),k=pascals(dBA)/sqrt(e)
 for(const p of bell.parts){p.a*=k;p.b=octave(p.hz)}
 bell.dBA=dBA
 bell.long=bell.parts.filter(p=>p.long)
 // The long ones come out of the voice that goes on. Only their first moment is in the stroke.
 bell.tones=bell.parts.flatMap(p=>p.long?[[p.hz,p.hz,p.a*.35,.25]]:p.split?[[p.hz-p.split/2,p.hz-p.split/2,p.a*.8,p.tau],[p.hz+p.split/2,p.hz+p.split/2,p.a*.6,p.tau]]:[[p.hz,p.hz,p.a,p.tau]])
 // The hammer itself: a knock of a few milliseconds.
 const knock=pascals(dBA)*bell.clang
 bell.bands=[.1,.2,.4,.7,1,1,.6,.25].map(v=>v*knock);bell.decay=[.05,.05,.04,.03,.022,.016,.01,.007]
 return bell
}
// The bell of a temple is struck with a beam: no clang, a deep tone that breathes. The lowest partial of old ones lies
// between 41 and 129 Hz and the next at 2.32 to 2.8 times it (Japanese survey of temple bells). The rest is assumed.
export function bonsho(seed){
 const hz=88+36*hash(seed,1),second=2.32+.48*hash(seed,2),T=45
 const parts=[[1,.8,1,.35],[second,1,.4,.55],[second*1.62,.5,.14,.9],[second*2.35,.3,.07,0],[second*3.2,.15,.04,0]].map(([r,a,ring,split],i)=>({hz:hz*r,a,tau:T*ring/6.91,split,long:i<2}))
 return level({kg:1500,prime:hz,parts,clang:.03,attack:.012},104)
}

// --- where they hang ----------------------------------------------------------
const holy=/^(church|cathedral|basilica|chapel|monastery)$/,shafts=/^(tower|bell_tower|campanile)$/
// Whoever has no bells, or none that ring for the hour.
const still=/scientology|salvation|kingdom hall|army|synagog/i
// Who prays the Angelus: the countries where most churches are Catholic, by the rows of cultures.js.
const angelus=/Venice|Italy|Paris|France|Spain|Alps|Bohemia|Mediterranean|Central Europe|Brazil|Latin/,others=/protestant|anglican|danois|luther|reform|scots|american|anglophone/i
// How many of the towers have a clock that strikes (assumed).
const striking={it:.75,fr:.7,uk:.6,us:.4,jp:0}
const areaOf=p=>{let a=0;for(let i=0,n=p.length;i<n;i+=2)a+=p[i]*p[(i+3)%n]-p[(i+2)%n]*p[i+1];return abs(a)/2}
const dull=new Set('chiesa basilica campanile santa santo church saint église eglise della delle degli dell tower cathedral'.split(' '))
const sayings=name=>(name??'').toLowerCase().split(/[^\p{L}]+/u).filter(w=>w.length>3&&!dull.has(w))
const known=new WeakMap()
// Every tower of a map with its bells. Looked for once, in the outlines alone.
export function towers(map){
 const rows=map?.buildings
 if(!rows)return []
 if(known.has(rows))return known.get(rows)
 const culture=cultureAt(map.lat,map.lon),country=countryOf(culture),groups=[]
 for(const [i,[h,p,base=0,,,f]] of rows.entries()){
   if(!f||!(p?.length>5))continue
   const temple=country==='jp'&&f.use==='temple'
   if(!temple&&!holy.test(f.use)&&!shafts.test(f.use))continue
   const slim=shafts.test(f.use),area=areaOf(p)
   // Not every tower has bells: the word alone also means one with flats or with a flag.
   if(f.use==='tower'&&country!=='it'&&!/bell|clock|elizabeth|church|campanile|clocher/i.test(f.name??''))continue
   if(country==='jp'&&!temple||still.test(f.name??''))continue
   let x=0,z=0;for(let k=0;k<p.length;k+=2){x+=p[k];z+=p[k+1]}
   x/=p.length/2;z/=p.length/2
   const row={h,base,area,slim,x,z,f,p,temple}
   const own=groups.find(g=>g.some(q=>{const d=hypot(q.x-x,q.z-z);return d<14||d<75&&(f.name&&q.f.name===f.name||f.of!==undefined&&q.f.of===f.of||f.main!==undefined&&(q.f.main===f.main||q.i===f.main))}))
   row.i=i
   if(own)own.push(row);else groups.push([row])
 }
 const list=[]
 for(const g of groups){
   const slim=g.filter(q=>q.slim),name=(g.find(q=>q.f.name)??g[0]).f.name??'',top=(slim.length?slim:g).reduce((a,q)=>q.h>a.h?q:a),seed=round(top.x*7)*31+round(top.z*7)|0
   if(g[0].temple){list.push({kind:'temple',name,x:top.x,z:top.z,y:3,r:hypot(...size(top)),seed,bells:[bonsho(seed)],off:20*(2*hash(seed,9)-1),strikes:true});continue}
   if(top.h<8)continue
   const spire=top.base>.6*top.h,y=spire?.64*top.h:top.h-(top.f.roofHeight||0)*(slim.length?1:.4)-max(1.5,.08*top.h)
   // A bell that swings needs room: a fifth of the inside of its tower (assumed). Without a tower it hangs in a turret.
   const shaft=(slim.length?slim:g.filter(q=>q.area<200&&q.h>.8*top.h)).reduce((n,q)=>max(n,q.area),0),wide=shaft>9&&top.h>14?max(.55,min(1.9,.19*sqrt(shaft))):.42+.2*hash(seed,3)
   const kg=weightOf(wide)*(.85+.3*hash(seed,4)),tower={kind:'church',name,x:top.x,z:top.z,y,r:hypot(...size(top)),seed,slim:slim.length>0,
     off:20*(2*hash(seed,9)-1),strikes:hash(seed,5)<(striking[country]??.6),night:hash(seed,6)<.25,catholic:angelus.test(culture.name)&&!others.test(name),prays:angelus.test(culture.name)&&!others.test(name)&&hash(seed,7)<.7,evening:hash(seed,8)<.6?18:19}
   if(/elizabeth tower|big ben/i.test(name)){
     // The Great Bell, 13.76 t and an E, and its four quarter bells: 1.1, 1.3, 1.7 and 4 t (Wikipedia, Westminster Quarters).
     Object.assign(tower,{kind:'westminster',strikes:true,night:true,prays:false,off:.4,bells:[[13760,164.8],[1100,415.3],[1300,370],[1700,329.6],[4000,246.9]].map(([kg,hz],i)=>bellOf(kg,seed+i,hz))})
   }else if(/campanile di san marco/i.test(name)){
     // Marangona (its weight is assumed), Nona and Trottiera (visit-venice-italy.com).
     Object.assign(tower,{strikes:true,night:true,prays:true,evening:18,off:3,bells:[3625,2556,1807].map((kg,i)=>bellOf(kg,seed+i))})
   }else{
     // The smaller ones a minor third and a fourth above (assumed, a common chime).
     const n=wide>.7?3:wide>.55?2:1
     tower.bells=[1,1.189,1.335].slice(0,n).map((r,i)=>bellOf(kg/r**3,seed+i,primeOf(kg)*r))
     // England rings six of a scale by their order. The highest has the number 1.
     if(country==='uk'){tower.ring=n;for(const [i,r] of [5/3,1.5,4/3,1.25,1.125,1].entries())tower.bells.push(bellOf(kg/r**2,seed+20+i,primeOf(kg)*r))}
   }
   list.push(tower)
 }
 // A church whose bells hang in a tower of their own has none in its roof.
 const out=list.filter(q=>q.slim||q.kind!=='church'||!list.some(o=>o.slim&&o!==q&&hypot(o.x-q.x,o.z-q.z)<110&&(hypot(o.x-q.x,o.z-q.z)<30||sayings(o.name).some(w=>sayings(q.name).includes(w)))))
 known.set(rows,out)
 return out
}
function size({p,x,z}){let a=0,b=0;for(let i=0;i<p.length;i+=2){a=max(a,abs(p[i]-x));b=max(b,abs(p[i+1]-z))}return [a,b]}

// --- what they ring --------------------------------------------------------------
// The five changes of the Westminster Quarters (1793) on the bells 1 to 4, and which are rung when.
const changes=[[1,2,3,4],[3,1,2,4],[3,2,1,3],[1,3,2,4],[4,2,1,3]],rounds=[[1,2,3,4],[0],[1,2],[3,4,0]]
// All strokes around one quarter of an hour, by the number of that quarter since midnight:
// [seconds after midnight, which bell, how hard]. The hour comes on the clock's own time.
export function strokes(tower,quarter,date){
 const feast=dayOf(date,floor(quarter/96)),out=ringing(tower,quarter,feast),k=(quarter%96+96)%96,hour=floor(k/4),q=k%4,at=quarter*900+tower.off,day=hour>=7&&hour<22||tower.night,n=(hour+11)%12+1
 if(tower.kind==='temple'){
   // At six, morning and evening: three to call, then six (assumed after the old count of the hours).
   if(k===24||k===72)for(let i=0;i<9;i++)out.push([at+(i<3?i*7:21+(i-3)*13),0,i<3?.6:1])
   return out.sort((a,b)=>a[0]-b[0])
 }
 if(tower.kind==='westminster'){
   // Three crotchets and a minim. The first stroke of the hour is the hour, so its chimes begin before.
   const beat=1.08,list=rounds[q],from=q?at:at-list.length*5*beat-4
   for(const [i,c] of list.entries())changes[c].forEach((b,j)=>out.push([from+(5*i+j)*beat,b,.8]))
   if(!q)for(let i=0;i<n;i++)out.push([at+4.6*i,0,1])
   return out
 }
 let t=at
 if(tower.strikes&&day){
   const small=(tower.ring??tower.bells.length)-1
   if(small)for(let i=0;i<(q||4);i++){out.push([t,1+i%small,.75]);t+=1.9}
   if(!q){
     t+=small?2:0
     const gap=2.1+.6*cbrt(tower.bells[0].kg/1000)
     for(let i=0;i<n;i++){out.push([t,0,1]);t+=gap}
   }
 }
 // The Angelus: three times three strokes, then the bell swings for a minute.
 if(tower.prays&&!mute(feast,k*900)&&(k===48||k===28||k===4*tower.evening)){
   const b=tower.bells.length>1?1:0,bell=tower.bells[b],swing=.95*pow(bell.kg/500,1/6)
   t=max(t+5,at+12)
   for(let i=0;i<9;i++)out.push([t+i*1.8+floor(i/3)*3.5,b,.7])
   t+=9*1.8+3*3.5
   const m=round(60/swing)
   for(let i=0;i<m;i++)out.push([t+swing*(i+.05*hash(tower.seed,i+quarter*7)),b,(i%2?1.15:.95)*min(1,.35+i*.13,.3+(m-i)*.16)])
 }
 return out.sort((a,b)=>a[0]-b[0])
}

// One stroke of one bell, wherever somebody has put it. when: the engine's time. loud: dB(A) at 1 m, else by its weight.
const cast=new Map()
export function strike(h,{at,kg=20,seed=1,when=h.now,loud}){
 const key=kg+'/'+seed
 let bell=cast.get(key)
 if(!bell){if(cast.size>60)cast.clear();cast.set(key,bell=bellOf(kg,seed));bell.all=bell.parts.flatMap(p=>p.split?[[p.hz-p.split/2,p.hz-p.split/2,p.a*.8,p.tau],[p.hz+p.split/2,p.hz+p.split/2,p.a*.6,p.tau]]:[[p.hz,p.hz,p.a,p.tau]])}
 const dBA=loud??bell.dBA,k=pow(10,(dBA-bell.dBA)/20),d=hypot(at[0]-h.at[0],at[1]-h.at[1],at[2]-h.at[2]),more=h.way(13e6+hash(round(at[0]*8),round(at[2]*8))*1e6,at[0],max(.3,at[1]-h.ground),at[2]),gain=weaken(h,d,more)
 h.shoot(at,{when,travels:true,more,attack:bell.attack,bands:bell.bands.map(v=>v*k),decay:bell.decay,seed:seed*31+round(when*50),tones:bell.all.filter(v=>v[2]*k*gain[octave(v[0])]>6e-6).map(([a,b,p,tau])=>[a,b,p*k,tau,0])})
 h.say('bell',dBA+20*log10(max(1e-9,gain[4])),at)
}

const nothing=new Float64Array(8),one=Array(8).fill(102)
// What a pascal at 1 m from there has become at the ear, for each octave.
const weaken=(h,d,more)=>h.press(one,d,more)
const plans=new WeakMap()
function churches(h,s,map){
 const list=towers(map)
 if(!list.length)return
 const start=(s.hour??12)*3600,now=start+h.time,k=round(now/900),heard=[]
 for(const [i,q] of list.entries()){
   let plan=plans.get(q)
   if(plan?.k!==k||plan.date!==s.date)plans.set(q,plan={k,date:s.date,list:strokes(q,k,s.date)})
   if(!plan.list.length||now<plan.list[0][0]-3||now>plan.list.at(-1)[0]+80)continue
   const {at}=h,ground=q.ground??=s.ground?heightAt(s.ground,q.x,q.z):0,y=ground+q.y,d=hypot(q.x-at[0],y-at[1],q.z-at[2])
   // The louvres of the belfry look to all sides, so the sound begins outside of the wall towards the ear.
   const flat=max(1,hypot(q.x-at[0],q.z-at[2])),out=min(flat*.9,q.r+1),X=q.x+(at[0]-q.x)*out/flat,Z=q.z+(at[2]-q.z)*out/flat
   const more=h.way(7e6+i,X,q.y+ground-h.ground,Z),gain=weaken(h,d,more),late=d/343*h.pace,from=[X,y,Z]
   const loud=q.bells[0].dBA+20*log10(max(1e-9,gain[4]/1.0024))
   heard.push({q,plan,d,more,gain,late,from,loud})
 }
 heard.sort((a,b)=>b.loud-a.loud)
 const quiet=max(4,min(45,(h.used??30)-24));let speaks=0,first=null
 for(const [i,e] of heard.entries()){
   const {q,plan,d,more,gain,late,from,loud}=e
   if(loud<quiet)continue
   let last=null
   const sums=i<2?q.bells.map(b=>b.long.map(()=>0)):null
   for(const [t,b,force] of plan.list){
     const age=now-late-t
     if(age<-3-late)break
     const when=h.due(t-start)
     if(when!==null&&i<5){
       const bell=q.bells[b],far=i>2
       h.shoot(from,{when,travels:true,more,attack:bell.attack,bands:far?undefined:bell.bands.map(v=>v*force),decay:bell.decay,seed:q.seed+round(t),
         // A hard stroke is brighter, not only louder. Of the far towers only the strike note counts.
         tones:(far?bell.tones.filter((_,j)=>j>3&&j<10):bell.tones).filter(v=>v[2]*gain[octave(v[0])]>6e-6).map(([f,g,p,tau])=>[f,g,p*force*pow(force,f>2.5*bell.prime?.7:0),tau,0])})
     }
     if(age<0||age>75)continue
     if(age<6)last=[t,b,age]
     if(sums)for(const [j,p] of q.bells[b].long.entries())sums[b][j]+=(p.a*force*exp(-age/p.tau))**2
   }
   if(sums?.some(r=>r.some(v=>v>0))){
     const tones=[]
     for(const [b,bell] of q.bells.entries())for(const [j,p] of bell.long.entries()){
       const a=sqrt(sums[b][j])*gain[p.b],v=a>4e-6?a:0
       if(p.split)tones.push([p.hz-p.split/2,v*.8],[p.hz+p.split/2,v*.6]);else tones.push([p.hz,v])
     }
     h.place('bell'+i+':'+q.seed,nothing,from,{seed:q.seed,tones,send:min(1.2,h.back(d)*.6)})
   }
   if(last){speaks++;first??=[q,loud-3-4*last[2],from]}
 }
 if(first)h.say(first[0].kind==='temple'?'temple bell':first[0].kind==='westminster'?'westminster':speaks>1?'bells':'bell',first[1],first[2])
}

// --- the crossing ----------------------------------------------------------------
// since: when they came. Japan settled on its two birds in 1975, the other years are assumed.
const calls={
 // All of them listen to the street and call 5 dB louder than it is (MUTCD 4E.11, up to 89 dB at 1 m; assumed elsewhere).
 // Japan: a cuckoo for one direction, a chick for the other, and the two ends call by turns, the far one with a
 // double call (National Police Agency: 99 % of 21459 sites are of this kind). A cuckoo of 1100 Hz and a chirp of 2800 Hz are
 // on the lists of makers (Access Board, APS products); a call every 1.5 s, 1000 Hz down in .17 s for the chirp:
 // specification of Winnipeg. The third between the two notes of the cuckoo is assumed.
 jp:{every:1.5,loud:71,high:3.3,by:[7,21],since:1975},
 // A rapid tick to walk, 8 to 10 a second at 880 Hz, and a tone of at most .15 s each second to find the button (MUTCD 4E).
 us:{tick:9,hz:880,loud:60,wait:1,find:52,share:.5,high:1.1,by:[0,24],since:1995},
 // A bleep, five a second (assumed: the figures of TR 2509 are not public), most of them off at night.
 uk:{tick:5,hz:1500,loud:58,bleep:.09,share:.7,high:2.2,by:[7,22],since:1970},
 // Much of central and northern Europe: fast ticks to walk, slow ones to find the pole (assumed after the same scheme).
 eu:{tick:8,hz:800,loud:56,wait:1.1,find:50,share:.6,high:1.1,by:[6,22],since:1980}
}
const voiceOf=culture=>calls[countryOf(culture)]??(/Holland|Nordic|Central Europe|Alps|Bohemia/.test(culture.name)?calls.eu:null)
const voices=new WeakMap()
function crossings(h,s,city,map){
 if(!city?.crosses?.length)return
 let call=voices.get(map)
 if(call===undefined)voices.set(map,call=voiceOf(cultureAt(map.lat,map.lon)))
 // In France and Italy they speak only to whoever asks with a remote control or a button.
 if(!call||map.year<call.since)return
 const hour=(((s.hour??12)+h.time/3600)%24+24)%24,[from,to]=call.by,{at}=h
 if(hour<from||hour>=to)return
 const near=[]
 for(const c of city.crosses){
   const d=hypot(c.x-at[0],c.z-at[2])
   if(d<40&&!(call.share&&hash(round(c.x*4),round(c.z*4))>call.share))near.push([d,c])
 }
 near.sort((a,b)=>a[0]-b[0])
 const T=h.time
 for(const [i,[d,c]] of near.slice(0,2).entries()){
   const period=c.group===6?scramblePeriod:40,cycle=floor(T/period)*period
   const green=c.group===6?scrambleWalk:14
   const long=c.w*.56+(c.group===6?.58:.3),ends=[-1,1].map(m=>[c.x+cos(c.a)*long*m,(s.ground?heightAt(s.ground,c.x,c.z):h.ground)+call.high,c.z-sin(c.a)*long*m])
   const more=ends.map(([x,y,z],m)=>h.way(8e6+m+2*(round(c.x*3)*4099+round(c.z*3)),x,y-h.ground,z))
   const walks=signalAt(c.group,T)==='walk',fades=-20*log10(max(1,d)),loud=max(call.loud,min(89,(h.used??0)+5))
   for(const start of [cycle,cycle+period]){
     if(call.every){
       const cuckoo=abs(cos(c.a))>.7071
       for(let n=0,t=start+.25;t<start+green-1;n++,t+=call.every){
         const when=h.due(t)
         if(when===null||signalAt(c.group,t)!=='walk')continue
         const m=n%2,p=pascals(loud)
         // The far end answers with a double call.
         for(const [e,first] of (m?[0,.2]:[0]).entries())if(cuckoo){
           if(!m||e)h.shoot(ends[m],{when:when+first,more:more[m],attack:.014,note:.15,tones:[[1100,1100,p,1],[2200,2200,p*.1,1]]})
           else h.shoot(ends[m],{when,more:more[m],attack:.012,note:.1,tones:[[1100,1100,p*.8,1]]})
           if(e||!m)h.shoot(ends[m],{when:when+first+.2,more:more[m],attack:.02,note:.3,tones:[[880,866,p,1,.3],[1760,1732,p*.1,1,.3]]})
         }else h.shoot(ends[m],{when:when+first,more:more[m],attack:.014,note:.17,tones:[[2800,1800,p*.55,1,.15]]})
       }
     }else for(const [m,end] of ends.entries()){
       const tick=1/call.tick,shift=m*tick*.4
       for(let t=max(start,start+floor((h.from-start-shift)/tick)*tick);t<min(start+green,h.until);t+=tick){
         const when=h.due(t+shift)
         if(when!==null&&signalAt(c.group,t)==='walk')h.shoot(end,{when,more:more[m],...call.bleep?{attack:.012,note:call.bleep,tones:[[call.hz,call.hz,pascals(loud),1]]}:{attack:.0025,tones:[[call.hz,call.hz,pascals(loud),.012],[call.hz*2.4,call.hz*2.4,pascals(loud-9),.006]]}})
       }
       if(call.wait)for(let t=start+15+m*.37+max(0,floor((h.from-start-15)/call.wait))*call.wait;t<min(start+39.8,h.until);t+=call.wait){
         const when=h.due(t)
         if(when!==null)h.shoot(end,{when,more:more[m],attack:.004,tones:[[call.hz,call.hz,pascals(call.find),.02]]})
       }
     }
   }
   if(walks&&!i)h.say(call.every?abs(cos(c.a))>.7071?'cuckoo':'chirp':'crossing',loud+fades,ends[0])
 }
}
export function bells(h,s,{city,map}={}){
 if(!map||!(h.pace>0))return
 churches(h,s,map)
 h.call&&='signal'
 evening(h,s,{map})
 crossings(h,s,city,map)
}
