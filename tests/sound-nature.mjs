// Who sings, when and how: played by the page's engine and measured against what is published.
// Songs lie in their ranges, crickets keep to Dolbear, dawn is loud, noon quiet and the night
// belongs to the owls. The surf comes every 6 to 12 seconds.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing} from '../dist/hearing.js'
import {sunlight} from '../dist/mapdata.js'
import {nature,singers,flyers,voiceOf,dolbear,warmth,waterPower,surge,swellOf,bubbleHz,bubbleDecay,chorus,callerOf,words} from '../dist/sound-nature.js'
import {dice} from '../dist/sound-impacts.js'
import {levelA} from '../dist/acoustics.js'
import {spectrum,record} from './listen-fixture.mjs'
const rate=48000,near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${got.toFixed(2)} instead of ${want} ± ${by}`)
const said=[],note=(what,v)=>said.push(what+' '+v)
const still={rt:[.3,.3,.3],size:1,level:0}
const scene=(lat,lon,date,hour,more)=>({type:6,key:'test',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:.2,rate:1,lat,lon,date,hour,...more})
const park=(lat,lon,more)=>({lat,lon,buildings:[],roads:[],green:[],things:{tree:Array.from({length:225},(_,i)=>[(i%15-7)*19.7,(Math.floor(i/15)-7)*19.3,{h:9+i%5}])},...more})
// Runs only this module over some seconds of the world: every shot with its place, every voice.
function attend(s,map,seconds,{city={population:[]},step=.05,from=0,wind=1,flocks}={}){
 const h=new Hearing(),shots=[],voices=[],names=new Set();let now=0,ms=0,most=0,n=0
 const shoot=h.shoot.bind(h);let on=false
 h.shoot=(at,q)=>{if(on)shots.push({at,...q,t:q.when-.02-h.now+h.time});shoot(at,q)}
 h.say=w=>{if(on)names.add(w)}
 for(let t=from;t<from+seconds;t+=step){
   s.time=t;h.hear(s,{city,map,now,over:step})
   const before=h.voices.length,a=performance.now();on=true;nature(h,s,{city,map,wind,flocks:flocks?.(t)});on=false
   if(n++)ms+=performance.now()-a
   voices.push(h.voices.slice(before).map(v=>({id:v.id,l:Float64Array.from(v.l),t})));most=Math.max(most,h.voices.length-before);now+=step
 }
 return {shots,voices,names,ms:ms/Math.max(1,n-1),most}
}
// 1. Each song alone at one metre, out of the loudspeaker.
function solo(who,seed=5,m={lat:48.8,lon:2.3,celsius:20,month:5,sun:0,hour:6,wet:0}){
 const e=new Engine(rate),h=new Hearing(),s=scene(48.8,2.3,'2026-06-10',3),list=who.phrase(dice(seed),.5,m),long=list.reduce((n,q)=>Math.max(n,q.t+q.d),0)
 const [l,r]=record(e,long+.3,(i,e)=>{
   if(i)return
   h.hear(s,{city:{population:[]},map:{buildings:[]},now:0,over:.05});h.shots.length=0
   for(const q of list)h.shoot([0,1.6,1],{when:.02+q.t,...voiceOf(q,.02*q.a)})
   e.shots.length=0;const all=h.shots.splice(0)
   // The page never sends more than fits, a test sends one phrase at once.
   e.frame({on:true,gain:1,voices:[],room:still,shots:all})
 })
 return {l,r,list,long}
}
const part=(x,lo,hi)=>{const {p,hz}=spectrum(x,rate);let a=0,b=0;for(let k=3;k<p.length;k++){b+=p[k];if(k*hz>=lo&&k*hz<=hi)a+=p[k]}return a/b}
const top=(x,lo=60,hi=12000)=>{const {p,hz}=spectrum(x,rate);let k=Math.ceil(lo/hz);for(let i=k;i<Math.min(p.length,hi/hz);i++)if(p[i]>p[k])k=i;return k*hz}
for(const [name,lo,hi] of [['blackbird',1450,3150],['great tit',2450,8000],['sparrow',2000,7000],['robin',1900,7500],['american robin',1700,3400],['tree sparrow',2400,7000],['bulbul',2300,8500],['tawny owl',650,950],['horned owl',280,750],['woodpigeon',400,1100]])
 for(const seed of [3,8]){const k=part(solo(singers[name],seed).l,lo,hi);assert(k>.9,`${name}: only ${(k*100).toFixed()} % of the song lies between ${lo} and ${hi} Hz`)}
// The chirrup of a sparrow: .12 ± .03 s, in two halves.
{const l=singers.sparrow.phrase(dice(4),.5),d=[];for(let i=0;i<l.length;i+=2)d.push(l[i+1].t+l[i+1].d-l[i].t);const mean=d.reduce((a,b)=>a+b)/d.length;near(mean,.12,.02,'a chirrup');note('chirrup',mean.toFixed(3)+' s')}
// fee over bee.
{const {l,list}=solo(singers.chickadee),cut=x=>Math.round(x*rate),fee=top(l.subarray(cut(.1),cut(.1)+16384)),bee=top(l.subarray(cut(.56),cut(.56)+16384));near(fee/bee,1.13,.035,'fee over bee');note('fee-bee',fee.toFixed()+'/'+bee.toFixed()+' Hz')}
const m30={lat:35.6,lon:139.7,celsius:29,month:7,sun:50,hour:11,wet:0}
near(top(solo(singers.minminzemi,5,m30).l),4700,300,'the mi of a minminzemi');near(top(solo(singers.aburazemi,5,m30).l,4000,7000),5700,450,'the large brown cicada')
near(top(solo(singers['tree frog'],5,{...m30,celsius:16}).l),1700,130,'a tree frog in Japan');near(top(solo(singers['tree frog']).l),2130,160,'a tree frog in Europe')
near(top(solo(singers.marmot).l),2850,350,'a marmot')
// As loud as it was asked for, and nothing hard: the attack of a note is 10 ms or longer.
{
 const {l,r,list}=solo(singers['great tit']),q=list[1],from=Math.round((q.t+.02+.3*q.d)*rate),x=[l,r].map(v=>{let e=0;for(let i=0;i<1500;i++)e+=v[from+i]**2;return e/1500})
 near(10*Math.log10((x[0]+x[1])/2/4e-10),20*Math.log10(.02*q.a/2e-5),2.2,'the level of a note')
 for(const who of [...Object.values(singers),...Object.values(flyers)])for(let i=0;i<6;i++){
   const list=who.phrase(dice(i),i/6,m30)
   assert(list.length&&list.every(q=>q.d>.03&&q.t>=0&&q.f0>200&&q.f0<7500&&voiceOf(q,1).attack>=.0099),'a hard or empty note: '+who.word)
   const w=voiceOf(list[0],1),sum=w.tones.reduce((n,t)=>n+t[2]**2,0)+(w.bands?.reduce((n,v)=>n+v*v,0)??0);assert(sum<1.001&&sum>.6,who.word+' has the power '+sum)
 }
}
// 2. The day of a park in Paris in May. Sunrise there is at 6:07 on the 12th.
const sunAt=(lat,lon,date,hour)=>{const s={lat,lon,date,hour};sunlight(s);return s.alt*180/Math.PI}
let rise=4;while(sunAt(48.87,2.3,'2026-05-12',rise)<-.8)rise+=.01
near(rise,6.12,.12,'sunrise')
const paris=park(48.87,2.3),count=(hour,more={},date='2026-05-12')=>attend(scene(48.87,2.3,date,hour,more),paris,60,{step:.1}).shots.filter(q=>q.tones[0][0]>1200).length
const early=count(rise-1),dawn=count(rise+.1),noon=count(13.8),dark=count(1.5),rain=count(rise+.1,{rain:.8,forecast:2,weatherStrength:.9})
note('notes a minute in May: an hour before sunrise, dawn, noon, night, rain',[early,dawn,noon,dark,rain].join('/'))
assert(early===0&&dark===0,'birds sing in the dark')
assert(dawn>150&&noon<dawn*.4&&noon>0,'dawn '+dawn+', noon '+noon);assert(rain<dawn*.55,'they sing in the rain')
const first=[...Array(30)].findIndex((_,i)=>count(rise-1+i/30)>0)/30*60-60;note('first song',first.toFixed()+' min');near(first,-40,9,'the first song, minutes from sunrise')
const winter=count(8.8,{},'2026-12-20');note('a dawn in December',winter);assert(winter<dawn*.5,'a dawn in December is as loud as in May: '+winter)
assert(chorus({sun:-7,rising:true})===0&&chorus({sun:2,rising:true})>.9&&chorus({sun:60,rising:true})<.15)
// Owls: a low voice, at night only.
{
 const night=attend(scene(48.87,2.3,'2026-02-12',1.5),paris,240,{step:.1}),day=attend(scene(48.87,2.3,'2026-02-12',13),paris,120,{step:.1})
 assert(night.names.has('owl')&&!day.names.has('owl'),'the owl');assert(night.shots.every(q=>q.tones[0][0]<1000),'more than owls')
}
// The southern half of the world has its spring in October.
const south=park(-37.8,145),aus=d=>attend(scene(-37.8,145,d,13),south,30,{step:.1}).shots.length
assert(aus('2026-01-15')>0,'an empty summer in the south')
// 3. Crickets against Dolbear: the chirps of one, counted in the sound itself.
{
 const lat=40.7,lon=-74,date='2026-08-01',hour=22.5,celsius=warmth({lat,month:7+0/30.5,hour})
 let one,x=5
 for(;x<4000&&!one;x+=40){const map=park(lat,lon,{buildings:Array(401).fill([9,[]]),things:{tree:[[x,5,{h:9}]]}}),s=scene(lat,lon,date,hour,{target:[x,1.6,8]}),a=attend(s,map,3);if(a.shots.length>3&&a.names.has('crickets')&&a.names.size===1)one={map,s}}
 const e=new Engine(rate),h=new Hearing(),secs=20,[l]=record(e,secs,(i,e)=>{
   if(i%19)return
   one.s.time=i*128/rate;h.hear(one.s,{city:{population:[]},map:one.map,now:e.time,over:.0507});h.shots.length=0;h.voices.length=0;nature(h,one.s,{map:one.map,city:{population:[]},wind:.5})
   e.frame({over:.0507,pace:1,on:true,gain:1,voices:[],room:still,shots:h.shots})
 })
 let level=0,on=-1e9,first=-1,last=0,chirps=0,max=0;const env=l.map(v=>level+=(Math.abs(v)-level)*.004);for(const v of env)max=Math.max(max,v)
 let quiet=true;for(let i=0;i<env.length;i++){if(quiet&&env[i]>max*.35&&i-on>rate*.16){quiet=false;on=i;if(first<0)first=i;last=i;chirps++}else if(!quiet&&env[i]<max*.12)quiet=true}
 const got=(chirps-1)/((last-first)/rate)*60,want=4*(celsius*1.8+32-50)+40
 note('crickets at '+celsius.toFixed(1)+' °C',got.toFixed(0)+' a minute, Dolbear '+want.toFixed(0));near(got/want,1,.05,'Dolbear');near(top(l),3000,250,'a cricket')
 assert.equal(dolbear(10),40);assert(attend({...one.s,date:'2026-01-10'},one.map,5).shots.length===0,'crickets in January')
 near(warmth({lat:48.9,month:6,hour:15}),24,3,'Paris in July')
}
// 4. Cicadas by the hour in Tokyo in August.
{
 const map=park(35.66,139.7),heard=hour=>attend(scene(35.66,139.7,'2026-08-08',hour),map,40,{step:.1}).names
 const [morning,dusk,late]=[10,18.6,23].map(heard)
 assert(morning.has('cicadas')&&!morning.has('evening cicada'),'the morning: '+[...morning]);assert(dusk.has('evening cicada')&&!dusk.has('cicadas')||dusk.has('evening cicada'),'dusk: '+[...dusk]);assert(!late.has('cicadas')&&!late.has('evening cicada'),'cicadas at night')
}
// 5. Those that are drawn call from where they fly: gulls near their flock.
{
 const flock={x:30,z:20,rx:25,rz:20,y:26,marine:true,seed:9123},city={population:[],habitat:{flocks:[flock]}},map={lat:45.4,lon:12.3,buildings:[],roads:[],green:[],things:{}}
 const {shots,names}=attend(scene(45.4,12.3,'2026-05-12',7),{...map,buildings:Array(401).fill([9,[]])},60,{city,step:.1})
 assert(names.has('gulls')&&shots.length>5);assert(shots.every(q=>Math.hypot(q.at[0]-30,q.at[2]-20)<28&&q.at[1]===26),'a gull that nobody sees')
}
// The list of those that are drawn comes before the flocks of the habitat. They call from where they are
// in this picture, each in the range of its voice; whoever sings in the trees already is left out.
{
 const kinds={mew:[600,2000,10],coo:[200,600,6],caw:[800,2200,15],chirp:[2000,6000,1.5],scream:[2000,6000,7],chatter:[1500,4000,12],quack:[400,2500,9],honk:[300,1500,8],hiss:[500,3000,40],grunt:[200,900,60],croak:[300,1800,90],whistle:[1800,4000,60],trumpet:[300,2500,20],boom:[60,250,40],clatter:[500,4000,40],meow:[300,1200,45],bark:[400,2500,60],squeak:[2000,9000,40],thump:[60,200,200],snuffle:[300,3000,10]}
 const day={lat:48.8,lon:2.3,celsius:20,month:5,sun:20,hour:9,wet:0}
 for(const [kind,[lo,hi,every]] of Object.entries(kinds)){
   const who=callerOf({kind,hz:[lo,hi],every},9);assert(words[who.word],kind+' has no word');assert(who.act(day)>0,kind+' never calls')
   for(let i=0;i<8;i++){
     const list=who.phrase(dice(i*31+7),i/8,day);assert(list.length&&list.every(q=>q.d>.03&&q.t>=0&&voiceOf(q,1).attack>=.0099),'a hard '+kind)
     for(const q of list){assert(q.f0>=lo*.45&&Math.max(q.f0,q.f1)<=hi*1.02,kind+' at '+q.f0.toFixed()+' Hz');const w=voiceOf(q,1),sum=w.tones.reduce((n,t)=>n+t[2]**2,0)+(w.bands?.reduce((n,v)=>n+v*v,0)??0);assert(sum<1.001&&sum>.5,kind+' has the power '+sum)}
   }
 }
 for(const [kind,lo,hi,word] of [['quack',300,2600,'duck'],['caw',350,2600,'crow'],['meow',300,2400,'cat']]){const who=callerOf({kind,hz:kinds[kind].slice(0,2),every:9},1),k=part(solo({phrase:(r,q)=>who.phrase(r,q,day)}).l,lo,hi);assert.equal(who.word,word);assert(k>.85,kind+': '+k.toFixed(2)+' of it in its range')}
 assert.equal(callerOf({kind:'song',hz:[1500,4000],every:7}),null);assert.equal(callerOf({kind:'hoot',hz:[600,1000],every:25}),null)
 const bare={lat:45.4,lon:12.3,buildings:Array(401).fill([9,[]]),roads:[],green:[],things:{}},ghost={population:[],habitat:{flocks:[{x:-60,z:-60,rx:9,rz:9,y:26,marine:true,seed:3}]}},noon=()=>scene(45.4,12.3,'2026-05-12',9)
 let gull;const drift=t=>[{name:'Gull',voice:gull??={kind:'mew',hz:[600,2000],every:10},count:6,at:[10+t,20,5],away:20,flying:true,startled:false,seed:77}]
 const a=attend(noon(),bare,60,{city:ghost,step:.1,flocks:drift}),keys=a=>a.shots.map(q=>q.t.toFixed(3)+q.tones?.[0][0].toFixed(1)).join()
 assert(a.shots.length>8&&a.names.has('gulls'));for(const q of a.shots)assert(q.at[1]===20&&q.at[2]===5&&q.at[0]>=9.9&&q.at[0]<=q.t+10.2&&q.at[0]>q.t+9.5,'a call from where nobody is: '+q.at)
 assert.equal(keys(attend(noon(),bare,60,{city:ghost,step:.1,flocks:drift})),keys(a),'other calls the second time');assert.equal(attend(noon(),bare,60,{city:ghost,step:.1,flocks:()=>[]}).shots.length,0,'an empty list is an answer')
 // Startled, they clap once, and nobody coos on the wing.
 const coo={kind:'coo',hz:[200,600],every:6},rise=t=>[{name:'Pigeon',voice:coo,count:12,at:[4,0,3],away:5,flying:t>3,startled:t>3&&t<3.8,seed:5}],up=attend(noon(),bare,20,{step:.05,flocks:rise}),clap=up.shots.filter(q=>q.bands&&!q.tones)
 assert(clap.length>=8&&clap.length<=16&&clap.every(q=>q.t>2.9&&q.t<4&&q.attack>=.002),'claps: '+clap.length);assert(up.names.has('wings'));assert(up.shots.every(q=>!q.tones||q.t<3.6),'a coo on the wing')
 note('claps',clap.length)
}
// 6. Water. The nearest bank, louder with its fall; a swell of 6 to 12 s; bubbles after Minnaert.
{
 const shore=(kind,more)=>({lat:36,lon:-121.9,buildings:Array(401).fill([9,[]]),roads:[],things:{},green:[],water:[[kind,[-500,10,500,10,500,900,-500,900]]],...more})
 const s=scene(36,-121.9,'2026-01-12',13),beach=shore('ocean',{green:[['sand',[-500,-20,500,-20,500,10,-500,10]]]})
 const {voices,names,shots,most}=attend(s,beach,120,{step:.1}),wave=voices.map(v=>v.find(q=>/^water/.test(q.id)).l[4]),mean=wave.reduce((a,b)=>a+b)/wave.length
 assert(names.has('surf')&&most<=3&&shots.length>30)
 let best=0,period=0;for(let d=30;d<150;d++){let c=0;for(let i=d;i<wave.length;i++)c+=(wave[i]-mean)*(wave[i-d]-mean);c/=wave.length-d;if(c>best){best=c;period=d*.1}}
 near(period,swellOf(70),1.2,'the swell');assert(period>=5&&period<=13);note('swell',period.toFixed(1)+' s')
 assert(attend(s,shore('ocean'),3).names.has('lapping'),'a harbour has no surf')
 near(levelA(waterPower({kind:'river',slope:.1}))-levelA(waterPower({kind:'river',slope:.01})),10,.1,'ten times the slope')
 for(let t=0;t<200;t+=.37){const v=surge(t,4);assert(v>=0&&v<=1)}
 for(const q of shots)near(q.tones[0][0]*q.tones[0][3]>0?1:0,1,0,'a bubble');near(bubbleHz(.003),1087,1,'a bubble of 3 mm');assert(bubbleDecay(.003)>.005&&bubbleDecay(.003)<.03)
 const f=attend(s,{...beach,water:[],green:[],things:{fountain:[[6,4,{w:3}]]}},3);assert(f.names.has('fountain'))
}
// 7. The same second is the same sound, in whatever steps one gets there. Not too many, not too dear.
{
 const s=scene(48.87,2.3,'2026-05-12',6.3),key=a=>a.shots.filter(q=>q.t>10.2&&q.t<18).map(q=>q.t.toFixed(3)+q.tones[0][0].toFixed(1)).sort().join()
 const a=attend({...s},paris,20,{step:.05}),b=attend({...s},paris,12,{step:.0833,from:7}),k=key(a)
 assert(k.length>200);assert.equal(key(b),k,'another way through time, another song')
 let at=0;for(const q of a.shots)at=Math.max(at,a.shots.filter(p=>p.t<=q.t&&p.t+(p.note??.05)>q.t).length);assert(at<=20,at+' at once')
 const phrases=new Set(a.shots.map(q=>q.tones[0].slice(0,2).join()));assert(phrases.size>a.shots.length*.97,`notes that repeat exactly: ${phrases.size} of ${a.shots.length}`)
 assert(a.ms<.3*(process.env.CI?4:2),'costs '+a.ms.toFixed(2)+' ms');note('cost',a.ms.toFixed(3)+' ms')
}
for(const who of [...Object.values(singers),...Object.values(flyers)])assert(words[who.word],who.word)
console.log('nature: '+said.join(', '))
