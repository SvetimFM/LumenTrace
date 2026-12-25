// What passers-by say (dist/talk.js), held against the world. A hundred people are
// asked every question. The checker takes the truth from the state: the plan, the
// places, the sky and the clock. It never asks the grammar what is true. It holds
// every fact of an answer against that truth, and then reads the finished text for
// clocks, numbers, names, weather, sides and length, so that a sentence can not say
// more than its facts. Lies are planted in true answers to show that it bites.
// node tests/talk.mjs          the test
// node tests/talk.mjs show     twenty exchanges as well
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {openAt,weekFrom} from '../dist/hours.js'
// The machine is shared: time is counted as the work of this process, not as the clock on the wall.
const spent=()=>{const {user,system}=process.cpuUsage();return (user+system)/1000}
const began=performance.now()
// Every part is run to its end, so that one run shows all that is wrong. TALK_TRACE=1 says where the time goes.
const failed=[]
function part(name,run){
 try{run()}catch(e){failed.push(name+': '+String(e?.stack??e).slice(0,6000))}
 if(process.env.TALK_TRACE)console.error(name,Math.round(spent()),'ms')
}
const {topics,tempers,grammar,say,topicOf}=await import('../dist/talk.js')
const {hypot,atan2,abs,round,floor,PI,min,max}=Math

// --- A hundred people in five small towns. Only this part knows how a state is made:
// statesOf() is the one function to change for the people of dist/lives.js and dist/days.js.
const rng=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const towns={
 fr:[['Café des Arts','cafe','Mo-Su 07:00-22:00'],['Boulangerie Martin','bakery','Tu-Su 06:30-19:30'],['Pharmacie du Canal','pharmacy','Mo-Sa 09:00-19:00'],['Gare Centrale','station','24/7'],['Parc des Tilleuls','park'],['Librairie Colette','books','Mo-Sa 10:00-19:00'],['Bureau Lemaire','office','Mo-Fr 09:00-18:00'],['École Jules Verne','school','Mo-Fr 08:30-16:30'],['Chez Lucie','restaurant','Mo-Su 12:00-14:30,19:00-23:00'],['Sainte-Anne','place_of_worship']],
 jp:[['喫茶 みどり','cafe','Mo-Su 08:00-21:00','Kissa Midori'],['麺屋 はる','ramen','Mo-Su 11:00-23:00','Menya Haru'],['さくら薬局','pharmacy','Mo-Sa 09:00-20:00','Sakura Pharmacy'],['北口駅','station','24/7','Kitaguchi Station'],['みなみ公園','park',,'Minami Park'],['文月堂','books','Mo-Su 10:00-21:00','Fumizukido'],['東ビル','office','Mo-Fr 09:00-18:00','Higashi Building'],['第一小学校','school','Mo-Fr 08:15-15:30','Daiichi Primary School'],['コンビニ ひかり','convenience','24/7','Hikari Mart'],['八幡神社','place_of_worship',,'Hachiman Shrine']],
 it:[['Caffè Rialtino','cafe','Mo-Su 06:30-20:00'],['Panificio Zanin','bakery','Mo-Sa 06:00-13:00,16:00-19:30'],['Farmacia al Ponte','pharmacy','Mo-Sa 08:30-19:30'],['Stazione Vecchia','station','24/7'],['Giardini Savorgnan','park'],['Libreria Acqua Bassa','books','Mo-Sa 09:30-19:00'],['Studio Moretto','office','Mo-Fr 09:00-18:00'],['Scuola Manin','school','Mo-Fr 08:00-16:00'],['Trattoria da Bepi','restaurant','Tu-Su 12:00-15:00,19:00-22:30'],['San Zan','place_of_worship']],
 us:[['Bluebird Coffee','cafe','Mo-Su 06:00-19:00'],['Hearth Bakery','bakery','Mo-Su 07:00-17:00'],['Pine Street Drugs','pharmacy','Mo-Su 08:00-22:00'],['Union Yard Station','station','24/7'],['Cedar Park','park'],['Third Place Pages','books','Mo-Su 10:00-20:00'],['Harbor Tower','office','Mo-Fr 08:00-18:00'],['Lincoln Elementary','school','Mo-Fr 08:00-15:00'],["Rosie's Diner",'fast_food','Mo-Su 06:00-23:00'],['First Hill Chapel','place_of_worship']],
 uk:[['The Copper Kettle','cafe','Mo-Su 07:30-18:00'],['Crumb & Co','bakery','Mo-Sa 07:00-16:00'],['Wells Chemist','pharmacy','Mo-Sa 09:00-18:30'],['Mill Lane Station','station','24/7'],['Albion Gardens','park'],['Quire Books','books','Mo-Sa 09:30-18:00'],['Tanner House','office','Mo-Fr 09:00-17:30'],['Mill Lane Primary','school','Mo-Fr 08:45-15:15'],['The Old Anchor','pub','Mo-Su 12:00-23:00'],['St Olave','place_of_worship']],
}
const names={fr:[['Camille','Martin','Madame Martin'],['Hugo','Bernard','Monsieur Bernard']],jp:[['Yuki','Satō','Satō-san'],['Haruto','Mori','Mori-san']],it:[['Giulia','Zanin','Signora Zanin'],['Marco','Moretto','Signor Moretto']],us:[['Avery','Carter','Ms Carter'],['Jordan','Reyes','Mr Reyes']],uk:[['Poppy','Wells','Ms Wells'],['Alfie','Tanner','Mr Tanner']]}
const jobs={office:['clerk','Harbor'],shop:['bookseller','books'],food:['cook','restaurant'],school:['teacher','school'],care:['nurse','pharmacy'],craft:['baker','bakery'],transport:['train driver','station']}
const townOf=country=>{
 const r=rng(country.charCodeAt(0)*31+country.charCodeAt(1)),spread=()=>round((r()-.5)*640)
 const places=towns[country].map(([name,kind,hours,en],i)=>{
  const x=spread(),z=spread(),week=hours?weekFrom(hours):null
  // The hours come in every shape that a place may hold them in.
  return {name,en,kind,x,z,known:'mapped',hoursKnown:i%4===1?'assumed':'mapped',door:i%2?[x+3,z-2]:null,hours:!hours?null:i%3===0?week:i%3===1?hours:[week[3][0][0],week[3].at(-1)[1]]}
 })
 // Places without a name, one that nobody has mapped, one beyond the map, and homes.
 places.push({name:'',kind:'cafe',x:spread(),z:spread(),known:'mapped',door:null,hours:'Mo-Su 08:00-18:00'},
  {name:'',kind:'kiosk',x:spread(),z:spread(),known:'assumed',door:null,hours:null},
  // Beyond the map, as dist/days.js has it: a plain word for a name, and nothing known for sure.
  {name:country==='us'?'work':'the office',kind:country==='us'?'work':'office',x:900,z:0,known:'assumed',door:null,hours:null,far:{toward:[318,spread()/2],minutes:25,by:country==='it'?'foot':country==='uk'?'underground':'train',stop:''}})
 const homes=Array.from({length:6},(_,i)=>({name:(i+3)+' Rue Privée',kind:'dwelling',x:spread(),z:spread(),known:'mapped',door:null,hours:null}))
 return {places,homes}
}
function person(i){
 const r=rng(1000+i*7919),country=Object.keys(towns)[i%5],{places,homes}=townOf(country),pick=list=>list[floor(r()*list.length)]
 const sex=r()<.5?0:1,age=i%14===3?6+floor(r()*7):i%33===7?4:18+floor(r()*62),[given,family,calls]=names[country][sex]
 const kind=age<13?'child':age>66?'retired':pick([...Object.keys(jobs),'study','visitor','home'])
 const who={seed:r(),sex,age,born:2026-age,given,family,name:given+' '+family,calls,temper:tempers[i%5===i%7?floor(r()*5):i%5],
  likes:[pick(['ramen','coffee','bread']),pick(['the river','books','old films']),pick(['dogs','jazz','trees'])].slice(0,2+i%2),work:{kind,title:jobs[kind]?.[0],hours:null,days:null}}
 const home=pick(homes),find=k=>places.find(p=>p.kind===k||p.name.includes(k)),byKind=k=>k==='child'?find('school'):jobs[k]?find(jobs[k][1])??find('office'):null
 const pace=1.05+r()*.5,hour=7+(i*.163+r()*.2)%16,weekday=i%7
 // The plan is built around the hour of the meeting, so that hours from 7 to 23 all occur.
 const routes=[],walk=(a,b)=>{
  const from=a.door??[a.x,a.z],to=b.far?b.far.toward:b.door??[b.x,b.z],way=r()<.5?[from,to]:[from,[to[0],from[1]],to]
  const length=way.slice(1).reduce((sum,p,j)=>sum+hypot(p[0]-way[j][0],p[1]-way[j][1]),0)
  return {way,hours:max(length,20)/pace/3600}
 }
 const work=byKind(kind),far=places.at(-1),scene=i%10
 // The school of a child is nobody's to know.
 if(age<16&&work)work.private=true
 const errand=pick(places.filter(p=>!p.far&&p!==work)),second=pick(places.filter(p=>!p.far&&p!==errand&&p!==work&&p.kind!=='place_of_worship'))
 // from A at `what` to B: [stay, place, what there]
 const [a,b,then]=scene===0&&work?[home,work,'work']:scene===1&&work?[work,second,'meal']:scene===2?[errand,home,'home']:scene===3&&kind!=='child'?[home,far,'work']:scene===4?[home,second,'rest']:scene===5&&work?[home,work,'work']:[second,errand,r()<.5?'errand':'meal']
 const w=walk(a,b),part=r(),starts=hour-part*w.hours,ends=starts+w.hours
 if(then==='work'){
  // Half of those on their way to work come just in time.
  const early=scene===5?0:(8+r()*20)/60
  who.work.hours=[ends+early,min(23.9,ends+early+8)]
 }else if(work)who.work.hours=[max(.5,starts-8),starts]
 const first=a===home?'home':a===work?'work':'errand',stays=min(24,ends+1.5)
 const plan=scene===9?[{from:0,to:hour-1,what:'home',place:home},{from:hour-1,to:hour-.5,what:'walk',place:second,way:walk(home,second).way},{from:hour-.5,to:min(24,hour+.5),what:'rest',place:second},{from:min(24,hour+.5),to:24,what:'home',place:home}]:
  [...a===home?[{from:0,to:starts,what:'home',place:home}]:[{from:0,to:max(0,starts-3),what:'home',place:home},{from:max(0,starts-3),to:starts,what:first,place:a}],
   {from:starts,to:ends,what:'walk',place:scene===8?undefined:b,way:w.way},...scene===8?[]:[{from:ends,to:stays,what:then,place:b}],{from:scene===8?ends:stays,to:24,what:scene===8?'walk':'home',place:scene===8?undefined:home}]
 // Where she is on her way now, and which way she faces.
 let at={x:second.x,z:second.z+4,angle:r()*2*PI-PI}
 if(scene!==9){
  const {way}=w,lengths=way.slice(1).map((p,j)=>hypot(p[0]-way[j][0],p[1]-way[j][1])),total=lengths.reduce((s,l)=>s+l,0)
  let left=part*total,j=0
  while(j<lengths.length-1&&left>lengths[j])left-=lengths[j++]
  const t=lengths[j]?left/lengths[j]:0,[p,q]=[way[j],way[j+1]]
  at={x:p[0]+(q[0]-p[0])*t,z:p[1]+(q[1]-p[1])*t,angle:atan2(q[0]-p[0],q[1]-p[1])}
 }
 const snow=i%17===5,rain=!snow&&i%3===0?.3+r()*.6:0,company=[undefined,undefined,{name:'dog',pet:true},undefined,{name:'pram'},{name:'suitcase'},undefined,{name:'jogger'},{name:'old'},undefined][floor(r()*10)]
 return {who,plan,now:{hour,date:'2026-06-'+(14+weekday),weekday},at,country,
  sky:{rain,snow:snow?.7:0,wet:rain?.8:i%8===1?.5:0,air:snow?-2:i%19===4?undefined:round((r()*36-3)*10)/10,dark:hour<6||hour>20.5},
  near:[...places,...homes].filter(p=>hypot(p.x-at.x,p.z-at.z)<(i%9===8?30:420)||p.far&&i%4===3),
  seen:i%5===1?[]:[{what:pick(['bowl','umbrella','flower pot','bicycle']),did:pick(['broke','fell','placed',undefined]),x:at.x+(r()-.5)*90,z:at.z+(r()-.5)*90,ago:r()*r()*5000},{what:'crate',did:'fell',x:at.x+40,z:at.z,ago:6000+r()*900}],
  carries:[...rain&&r()<.7?['umbrella']:[],...r()<.5?[pick(['backpack','handbag','shopping bag','cup of coffee','briefcase'])]:[]],with:company}
}
const statesOf=n=>Array.from({length:n},(_,i)=>person(i))
// The same from the real modules: who she is (dist/lives.js), her day and where she is
// on it (dist/days.js), on the pavements of Tokyo. `node tests/talk.mjs town`: it builds
// a city, which does not fit into the three seconds of the test, so it is asked for.
async function statesOfTown(n){
 const [{whoIs},{townOf,planOf,whereAt},{attach,street,buildCity},{onLap}]=await Promise.all(['lives','days','streets','footways'].map(m=>import('../dist/'+m+'.js')))
 const g=attach('tokyo',JSON.parse(readFileSync(new URL('../dist/locations/tokyo.json',import.meta.url))))
 const city=buildCity(street('tokyo','tokyo'),{x:0,z:0,altitude:0,pixels:16,key:'small'}),town=townOf(g,city)
 const laps=city.plan.laps.filter(l=>l.near<260&&l.length>60),r=rng(77)
 return Array.from({length:n},(_,i)=>{
  const seed=(i*.6180339887+.013)%1,hour=7+(i*.163+r()*.2)%16,date='2026-06-'+(14+i%7),lap=laps[(7*i)%laps.length]
  // One in eleven sits or stands where she is.
  const [x,z,angle]=onLap(lap,lap.length*((.37*i)%1)),pace=i%11===5?0:1.05+.05*(i%8)
  const who=whoIs(seed,{country:'jp',date}),plan=planOf(who,{seed,x,z,angle,hour,date,pace,role:'',with:null},town),at=whereAt(plan,hour)
  const far=p=>hypot(p.x-at.x,p.z-at.z),rain=i%3===0?.6:0
  return {who,plan,now:{hour,date,weekday:new Date(date).getUTCDay()},at:{x:at.x,z:at.z,angle:at.angle},country:'jp',
   sky:{rain,snow:0,wet:rain?.8:0,air:round(r()*300)/10,dark:hour<6||hour>20.5},
   near:town.spots.map(s=>s.place).filter(p=>far(p)<160).sort((a,b)=>far(a)-far(b)).slice(0,40),
   seen:i%4?[{what:'bicycle',did:'fell',x:at.x+30,z:at.z-20,ago:r()*900}]:[],carries:rain?['umbrella']:[],with:undefined}
 })
}

// --- The truth, from the state alone.
const spot=p=>p.door??[p.x,p.z]
const weekOf=hours=>typeof hours==='string'?weekFrom(hours):!Array.isArray(hours)?null:hours.length===7?hours:Array(7).fill([hours])
const homely=/^(home|dwelling|house|apartments?|residential|flat)$/,delicate=/worship|church|temple|shrine|clinic|hospital|doctor|dentist|pharmacy|chemist|bank|casino|betting|political|embassy|funeral|cemetery|police|court/
const feels={freezing:[-99,0],cold:[0,8],cool:[8,15],mild:[15,22],warm:[22,28],hot:[28,99]}
const feelWords=Object.entries(feels).map(([word,range])=>[new RegExp('\\b'+word+'\\b'),word,range])
const sides=[[/to my left/gi,'left'],[/to my right/gi,'right'],[/straight on/gi,'ahead'],[/back behind me/gi,'behind']]
const greetings={fr:h=>h<5||h>=18?'Bonsoir':'Bonjour',it:h=>h<5||h>=17?'Buonasera':'Buongiorno',jp:h=>h<5||h>=18?'こんばんは':h<10.5?'おはようございます':'こんにちは',us:h=>h<5||h>=18?'Evening':h<12?'Morning':'Hey there',uk:h=>h<5||h>=18?'Evening':h<12?'Morning':'Afternoon'}
// What she likes and the kinds of place that fit: the test's own list.
// What she likes and the kinds of places that go with it, written here and not read
// from dist/talk.js. Besides these a place fits whose kind is the thing itself.
const fitting={ramen:/restaurant|ramen|fast_food/,'spicy food':/restaurant|fast_food/,'fresh pasta':/restaurant/,'food trucks':/restaurant|fast_food/,
 coffee:/cafe/,espresso:/cafe/,tea:/cafe/,'green tea':/cafe/,cakes:/cafe|bakery/,pancakes:/cafe|restaurant/,croissants:/cafe|bakery/,'fresh bread':/bakery/,bread:/bakery/,
 'the river':/park/,trees:/park/,'old trees':/park|garden/,'quiet parks':/park/,birds:/park|garden/,gardens:/park|garden/,gardening:/park|garden/,'long walks':/park/,'walks by the sea':/park/,'cherry trees':/park|garden/,
 books:/books|library/,comics:/books|library/,poetry:/books|library/,'old films':/cinema/,'the cinema':/cinema/,'the theatre':/theatre/,'the opera':/theatre/,museums:/museum|gallery/,photography:/museum|gallery/,
 trains:/station/,'steam trains':/station/,'ripe fruit':/marketplace|greengrocer/,'flea markets':/marketplace/,'the morning market':/marketplace/,'the market on Sunday':/marketplace/}
const fits=(like,kind)=>fitting[like]?.test(kind)||kind===like||kind+'s'===like
const truths=new WeakMap()
const truthOf=state=>truths.get(state)??truths.set(state,truthFor(state)).get(state)
function truthFor(state){
 const {who,plan,now,at,sky,near,country}=state,hour=now.hour,i=plan.findIndex(l=>l.from<=hour&&hour<l.to),leg=plan[i],walks=leg?.what==='walk'
 const next=walks?plan[i+1]:undefined,dest=walks?leg.place??next?.place:undefined
 const before=plan.slice(0,max(i,0)).filter(l=>l.what!=='walk').at(-1)
 const homes=plan.filter(l=>l.what==='home').map(l=>l.place)
 // A home is nobody's to point out. Her errand at a delicate place is her own business.
 const veiled=p=>!!p.private||homely.test(p.kind)||homes.includes(p),own=p=>veiled(p)||delicate.test(p.kind)
 const snow=sky.snow>.1,rain=sky.rain>.1&&!snow,left=walks?(leg.to-hour)*60:0
 const turnTo=([x,z])=>{
  // The bearing of the place from north less her heading, between -180 and 180 degrees.
  let turn=(atan2(x-at.x,z-at.z)-at.angle)*180/PI
  while(turn>180)turn-=360
  while(turn<-180)turn+=360
  return turn
 }
 const edges=dest&&weekOf(dest.hours)?weekOf(dest.hours)[now.weekday].flat():[]
 const rush=walks&&(next?.what==='work'&&!!who.work.hours&&abs(leg.to-who.work.hours[0])<=5/60+1e-9||edges.some(e=>abs(leg.to-e)<=5/60+1e-9))
 const shown=near.filter(p=>!veiled(p)).sort((a,b)=>hypot(spot(a)[0]-at.x,spot(a)[1]-at.z)-hypot(spot(b)[0]-at.x,spot(b)[1]-at.z))
 return {who,hour,leg,walks,next,dest,before,veiled,own,rain,snow,wet:sky.wet>.1,left,turnTo,rush,shown,kid:who.age<13,country,
  why:walks?next&&next.what!=='walk'?next.what:'walk':undefined,places:[...near,...plan.map(l=>l.place).filter(Boolean)],
  far:([x,z])=>hypot(x-at.x,z-at.z),part:hour<5||hour>=18?'evening':hour<12?'morning':'afternoon'}
}
// 'home' and 'the office' are words, not names.
// A real map also has shops called 'hello!': a name has a capital, a figure or a letter of another writing.
const called=p=>[p.name,p.en].filter(n=>n&&/\p{Lu}|\d|[^\x00-\x7f]/u.test(n))
const clockIn=text=>[...text.matchAll(/\b(\d{1,2}):(\d\d)( am| pm)?/g)].map(m=>({all:m[0],half:m[3]?.trim(),hour:(m[3]?+m[1]%12+(m[3]===' pm'?12:0):+m[1])+m[2]/60}))
const near2=(a,b,by)=>abs(a-b)<=by+1e-6

// Everything that is wrong with one answer.
function check(id,state,extra,out){
 const t=truthOf(state),bad=[],say=(...w)=>bad.push(id+': '+w.join(' ')),{text,facts,points}=out,has=head=>facts.filter(f=>f[0]===head)
 if(typeof text!=='string'||!text||!Array.isArray(facts))return [id+': no text or no facts']
 const placeOf=(name,kind)=>t.places.find(p=>p.kind===kind&&(name===null||called(p).includes(name)))
 // The place that the question is about: the one that was asked for, else the nearest that
 // may be shown. What she likes is found by where she points.
 const target=['near','way','open'].includes(id)&&(extra?.place??(extra?.to?t.places.find(p=>called(p).includes(extra.to)):extra?.kind?t.shown.find(p=>p.kind===extra.kind):t.shown.find(p=>!p.far)))
 const about=()=>{
  const f=has('place')[0]??has('fits')[0]
  return target||f&&(points&&t.places.find(p=>p.kind===f[2]&&(p.far?p.far.toward:spot(p)).every((v,k)=>v===points[k]))||placeOf(f[1],f[2]))
 }
 const thing=[...state.seen].sort((a,b)=>a.ago-b.ago)[0],aimed=id==='seen'?thing&&[thing.x,thing.z]:about()&&(about().far?about().far.toward:spot(about()))
 const week=about()&&Number.isInteger(state.now.weekday)?weekOf(about().hours):null,day=state.now.weekday
 const openOn=h=>openAt(week,(h%24+24)%24,day+floor(h/24))
 for(const f of facts){
  const [head,a,b,c]=f,no=why=>say('fact',JSON.stringify(f),why)
  if(head==='greet'){if(a!==t.part)no('the hour is '+t.hour.toFixed(2))}
  else if(head==='rain'){if(a!==t.rain)no('the sky says '+state.sky.rain)}
  else if(head==='snow'){if(a!==t.snow)no('the sky says '+state.sky.snow)}
  else if(head==='wet'){if(a!==t.wet)no('the ground says '+state.sky.wet)}
  else if(head==='air'){if(a!==state.sky.air)no('the air has '+state.sky.air)}
  else if(head==='feel'){if(!feels[a]||!(state.sky.air>=feels[a][0]&&state.sky.air<feels[a][1]))no('the air has '+state.sky.air)}
  else if(head==='goes'){
   if(!t.walks||!t.dest||b!==t.dest.kind||a!==null&&!called(t.dest).includes(a))no('she goes to '+JSON.stringify(t.dest?.name))
   else if(t.own(t.dest)||t.why==='home')no('nobody names such a place')
   else if(a!==null&&t.kid)no('a child names no place')
  }
  else if(head==='for'){if(!t.walks||a!==t.why)no('she walks for '+t.why)}
  else if(head==='stays'){if(t.walks||!t.leg||a!==t.leg.what)no('she is at '+t.leg?.what)}
  else if(head==='arrives'){if(!t.walks||!near2(a,t.leg.to,1e-9))no('her walk ends at '+t.leg?.to)}
  else if(head==='minutes'){if(!t.walks||!near2(a,max(1,t.left),.5))no('her walk has '+t.left.toFixed(2)+' minutes left')}
  else if(head==='close'){if(!t.walks||(a?t.left>10.5:t.left<9.5))no('her walk has '+t.left.toFixed(2)+' minutes left')}
  else if(head==='far'){
   const p=about()??t.dest
   if(!p?.far||p.far.minutes!==a||p.far.by!==b)no('that place is not so far')
  }
  else if(head==='from'){
   const p=t.before?.place
   if(!t.before||c!==t.before.what)no('before this she was at '+t.before?.what)
   else if(a!==null||b!==null){
    if(!p||b!==p.kind||a!==null&&!called(p).includes(a))no('she was at '+JSON.stringify(p?.name))
    else if(t.own(p)||c==='home'||a!==null&&t.kid)no('nobody names such a place')
   }
  }
  else if(head==='work'){
   if(a==='child'?!t.kid&&t.who.work.kind!=='child':t.kid||a!==t.who.work.kind||b!==null&&b!==t.who.work.title)no('her work is '+JSON.stringify(t.who.work))
  }
  else if(head==='shift'){if(a!==t.who.work.hours?.[0]||b!==t.who.work.hours?.[1])no('her hours are '+t.who.work.hours)}
  else if(head==='name'){if(a!==t.who.given&&a!==t.who.calls||t.kid&&a!==t.who.given)no('she is '+t.who.name)}
  else if(head==='place'||head==='fits'){
   const p=about()
   if(!p||p.kind!==b||a!==null&&!called(p).includes(a))no('the place that was meant is '+JSON.stringify(p?.name)+', '+p?.kind)
   else if(t.veiled(p))no('nobody points out such a place')
   else if(a!==null&&p.known&&!/^(mapped|measured|from published)/.test(p.known))no('its name is not known')
   else if(head==='fits'&&(!t.who.likes.includes(c)||!state.near.includes(p)||!fits(c,p.kind)))no('that does not fit what she likes')
  }
  else if(head==='bearing'){
   const turn=aimed&&t.turnTo(aimed),side=aimed&&(abs(turn)<=30?'ahead':abs(turn)>=150?'behind':turn>0?'right':'left')
   // On the very edge between two sides either word is true.
   if(!aimed||a!==side&&min(abs(abs(turn)-30),abs(abs(turn)-150))>.01)no('it lies at '+(turn?.toFixed(1))+' degrees of her heading')
  }
  else if(head==='metres'){if(!aimed||!near2(a,t.far(aimed),.51))no('it is '+(aimed&&t.far(aimed).toFixed(1))+' m away')}
  else if(head==='you'){
   const you=extra?.you,v=you&&[you[0]-state.at.x,you[1]-state.at.z],d=aimed&&[aimed[0]-state.at.x,aimed[1]-state.at.z]
   if(!you||!aimed||hypot(...d)<=hypot(...v)||(v[0]*d[0]+v[1]*d[1])/(hypot(...v)*hypot(...d))<.9)no('it is not behind the visitor')
  }
  else if(head==='seen'){if(a===null?thing:!thing||a!==thing.what||(b||undefined)!==(['broke','fell','placed'].includes(thing.did)?thing.did:undefined))no('she saw '+JSON.stringify(thing))}
  else if(head==='ago'){if(a!==thing?.ago||/just now/.test(text)&&a>=90||/a while ago/.test(text)&&a<3600)no('that was '+thing?.ago+' s ago')}
  else if(head==='carries'){if(a===null?state.carries.length||['dog','pram','suitcase'].includes(state.with?.name):!state.carries.includes(a))no('she carries '+state.carries)}
  else if(head==='with'){if(state.with?.name!==a)no('with her is '+state.with?.name)}
  else if(head==='time'){if(a!==t.hour)no('it is '+t.hour)}
  else if(head==='open'){if(a===null?week:!week||openOn(t.hour)!==a)no('its hours say otherwise')}
  else if(head==='until'){
   const end=a<t.hour?a+24:a
   if(!week||!openOn(t.hour)||!openOn(end-.01)||openOn(end+.01))no('it does not close then')
  }
  else if(head==='opens'){if(!week||openOn(t.hour)||openOn(a-.01)||!openOn(a+.01)||a<=t.hour)no('it does not open then')}
  else if(head==='always'){if(!week||!Array.from({length:48},(_,k)=>k/2).every(openOn))no('it is not always open')}
  else if(head==='likes'){if(!t.who.likes.includes(a))no('she likes '+t.who.likes)}
  else if(head==='hurry'){if(!t.rush)no('she has time')}
  else if(head==='guess'){if(!/^assumed/.test(about()?.hoursKnown??''))no('its hours are mapped')}
  else if(head==='keeps'){const p=extra?.place??t.places.find(p=>called(p).includes(extra?.to)||p.name===extra?.to);if(!p||!t.veiled(p))no('nothing to keep to herself'+(extra?.to?': '+extra.to:''))}
  else if(head==='unknown'){
   const here=!extra?.to&&!extra?.kind&&!extra?.behind&&t.shown.some(p=>!p.far)
   const known={going:t.leg,from:t.before,likes:t.who.likes?.length,time:1,name:1,hello:1,bye:1,weather:1,seen:1,carries:1,work:t.who.work?.kind,near:here,way:here,open:here&&!(t.kid&&/^assumed/.test(about()?.hoursKnown??''))}[a]
   if(known)no('the state knows it')
  }
  else no('a fact that the checker does not know')
 }
 if(id==='open'&&about()&&/^assumed/.test(about().hoursKnown??'')&&has('open').some(f=>f[1]!==null)&&!has('guess').length)say('hours that nobody mapped, said as known')
 // --- The text, read like a stranger would.
 let rest=text
 const stated=facts.flatMap(f=>['goes','from','place','fits','name'].includes(f[0])&&f[1]?[f[1]]:[])
 // In a real town one name is often a part of another: "Shibuya" in "Shibuya 109". What is left
 // of the text without the names that the facts give must name nothing more.
 const bare=[...stated].sort((a,b)=>b.length-a.length).reduce((s,name)=>s.split(name).join(' '),text)
 for(const p of t.places)for(const name of called(p))if(stated.includes(name)?text.includes(name):bare.includes(name)){
  if(!stated.includes(name))say('names',name,'without a fact for it')
  if(t.veiled(p))say('names a place that nobody names:',name)
 }
 // A sentence may begin with a name or a liking, and then it has a capital.
 for(const said of [...stated,...has('work').map(f=>f[2]).filter(Boolean),...has('likes').map(f=>f[1]),...has('seen').map(f=>f[1]).filter(Boolean)].sort((a,b)=>b.length-a.length))for(const name of new Set([said,said[0].toUpperCase()+said.slice(1)]))rest=rest.split(name).join('thing')
 for(const clock of clockIn(rest)){
  const hours=facts.filter(f=>['arrives','time','until','opens'].includes(f[0])).map(f=>f[1]).concat(has('shift').flatMap(f=>[f[1],f[2]]))
  if(!hours.some(h=>near2((h%24+24)%24,clock.hour,.5/60)))say('the clock',clock.all,'is no fact of the answer')
  if(!!clock.half!==(t.country==='us'||t.country==='uk'))say('the clock',clock.all,'is not written as people write it there')
  rest=rest.replace(clock.all,'then')
 }
 const numbers=[[/about (\d+) metres/i,(n,m)=>near2(n,m,5),'metres'],[/about (\d+) feet/i,(n,m)=>near2(n/3.28084,m,max(7.7,m<12?99:0)),'metres'],
  [/(?:about )?(a|\d+) minutes? on foot/i,(n,m)=>near2(n,max(1,m/1.3/60),.5),'metres'],[/\b(a|\d+) minutes? (?:by|more on foot)/i,(n,m)=>n===m,'far'],[/\b(a|\d+) minutes? ago/i,(n,s)=>near2(n,s/60,.5),'ago'],
  [/\b(a|\d+) minutes?\b/i,(n,m)=>n===m,'minutes'],[/(-?\d+) degrees/,(n,air)=>near2(n,t.country==='us'?air*1.8+32:air,.5),'air']]
 for(const [words,holds,head] of numbers)for(let m;m=rest.match(words);rest=rest.replace(m[0],'so much')){
  const n=/a/i.test(m[1])?1:+m[1]
  if(!has(head).some(f=>holds(n,f[1])))say('the number in "'+m[0]+'" is no fact of the answer')
 }
 if(/\d/.test(rest))say('a number that no fact gives:',rest)
 if(/\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|couple|dozen|hundred|half|twice)\b/i.test(rest))say('a number in words')
 for(const [words,side] of sides){
  const found=rest.search(words)>=0
  if(found!==has('bearing').some(f=>f[1]===side)&&(found||!t.kid))say('"'+side+'" and the bearing of the answer do not agree')
  rest=rest.replace(words,'there')
 }
 if(rest.includes('behind you')!==has('you').length>0)say('"behind you" without the visitor')
 rest=rest.replace('behind you','there')
 if(/\b(left|right|ahead|straight|behind|north|south|east|west)\b/i.test(rest))say('a side that no fact gives:',rest)
 const low=rest.toLowerCase(),dry=/\bno rain\b|not a drop of rain/.test(low),sky=low.replace(/\bno rain\b|not a drop of rain/g,'')
 if(dry&&(t.rain||t.snow))say('says no rain while it falls')
 if(/\brain|wet out|umbrella weather/.test(sky)&&!t.rain)say('speaks of rain under a sky without it')
 if(/\bwet\b/.test(sky)&&!t.rain&&!t.wet)say('speaks of wet on dry ground')
 if(/\bsnow/.test(sky)&&!t.snow)say('speaks of snow without snow')
 for(const [words,word,[from,to]] of feelWords)if(words.test(low)&&!(state.sky.air>=from&&state.sky.air<to))say('"'+word+'" at',state.sky.air,'degrees')
 if(/\b(nice|lovely|sunny|sunshine|sun|cloud|cloudy|fog|foggy|wind|windy|storm|dark|bright|dry)\b/.test(low))say('weather that the state does not hold')
 for(const part of ['morning','afternoon','evening'])if(low.includes(part)&&part!==t.part)say('"'+part+'" at',t.hour.toFixed(2))
 if(/\b(night|tonight|today|tomorrow|yesterday|noon|midnight)\b/.test(low))say('a time of day that no fact gives')
 if((id==='hello'||id==='weather')&&t.rain&&!/rain|wet/.test(low))say('in the rain and does not mention it')
 // Capitals in the middle of a sentence are names. Every one must come from a fact.
 for(const m of rest.matchAll(/(?<![.!?] )(?<!^)\b\p{Lu}[\p{L}'’-]*/gu))if(!/^I('m|'ve)?$/.test(m[0]))say('a name out of nowhere:',m[0])
 // Length and manners.
 const count=rest.split(/\s+/).length,sentences=(rest.match(/[.!?]+(?=\s|$)/g)??[]).length
 if(count>30)say(count,'words')
 if(sentences>2||sentences<1||!/[.!?]$/.test(text))say(sentences,'sentences')
 if(t.kid&&count>8)say('a child says',count,'words')
 if(t.kid&&id!=='time'&&/\d/.test(text))say('a child gives a number')
 if(t.rush&&!t.kid&&count>14)say('in a hurry and says',count,'words')
 if(/[{}—–;]|  |undefined|null|NaN/.test(text)||text!==text.trim())say('the text is not clean: '+text)
 if(/^\p{Ll}/u.test(text))say('begins without a capital')
 // The phrase of the place.
 if(typeof out.said!=='string'||!out.said||typeof out.means!=='string'||!out.means)say('no phrase of the place')
 else{
  if(id==='hello'&&!out.said.startsWith(greetings[t.country](t.hour)))say('the greeting',out.said,'at',t.hour.toFixed(2))
  if(t.country==='jp'&&!/^[\u3040-\u30ff\u4e00-\u9fff、]+ \([a-zāēīōū ,]+\)$/.test(out.said))say('Japanese without its reading:',out.said)
  if(/pleut|雨|Piove|coming down|wet out/i.test(out.said)&&!t.rain)say('the phrase speaks of rain without rain')
  if(/neige|雪|Nevica|snow/i.test(out.said)&&!t.snow)say('the phrase speaks of snow without snow')
  if(/e$/.test(out.said)!==(t.who.sex===0)&&/^(Désolé|Enchanté|Je suis pressé)/.test(out.said))say('the phrase does not agree with who speaks')
 }
 // Where she points.
 if(points){
  if(!aimed||points[0]!==aimed[0]||points[1]!==aimed[1])say('points to',points,'and means',aimed)
  if(id!=='seen'&&about()&&t.veiled(about()))say('points to a place that nobody points out')
 }else if(has('bearing').length)say('names a side and does not point')
 return bad
}

// --- A hundred people, every question, and a few asked more closely.
const real=process.argv.includes('town'),people=real?await statesOfTown(100):statesOf(100),second=real?await statesOfTown(100):null
function questions(state){
 const t=truthOf(state),list=topics.map(({id})=>[id,undefined])
 const kind=t.shown.find(p=>!p.far&&p.name)?.kind,first=t.shown.find(p=>!p.far)
 if(kind)list.push(['way',{kind}],['open',{kind}])
 if(t.dest?.name)list.push(['way',{to:t.dest.name}])
 const far=state.near.find(p=>p.far),home=state.near.find(p=>t.veiled(p))
 if(far)list.push(['way',{place:far}])
 if(home)list.push(['way',{place:home}],['near',{place:home}])
 // The visitor stands between her and the nearest place: it is behind them.
 if(first&&t.far(spot(first))>4){
  const [x,z]=spot(first)
  list.push(['near',{behind:true,you:[state.at.x+(x-state.at.x)*.3,state.at.z+(z-state.at.z)*.3]}])
 }
 list.push(['way',{to:'Atlantis'}],['riddle',undefined])
 return list
}
const answer=(id,state,extra)=>{
 try{return say(id,state,extra)}catch(e){
  if(failed.length<6)failed.push('say('+id+') threw: '+String(e.stack).slice(0,700))
  return {text:'',facts:[]}
 }
}
const asked=people.map(state=>questions(state).map(([id,extra])=>({id,extra,state,out:answer(id,state,extra)})))
part('asked',()=>{})
const all=asked.flat(),wrong=all.flatMap(({id,extra,state,out})=>check(id,state,extra,out).map(w=>w+'   <'+out.text+'>'))
part('the world',()=>{
assert.equal(wrong.length,0,wrong.length+' answers contradict the world:\n'+[...new Map(wrong.map(w=>[w.slice(0,26),w])).values()].slice(0,30).join('\n'))
assert(topics.length>=10&&people.length>=100&&all.length>=1000,'too few questions')
})

// The same people in every other temper: the facts stay, only the words change.
part('every temper',()=>{
 const bad=[]
 for(const state of people)for(let k=1;k<5;k++){
  const other={...state,who:{...state.who,temper:tempers[(tempers.indexOf(state.who.temper)+k)%5]}}
  for(const [id,extra] of questions(other))for(const w of check(id,other,extra,answer(id,other,extra)))bad.push(w+'   <'+say(id,other,extra).text+'>')
 }
 assert.equal(bad.length,0,bad.length+' answers in another temper contradict the world:\n'+[...new Map(bad.map(w=>[w.slice(0,26),w])).values()].slice(0,30).join('\n'))
})

// No answer of one person contradicts another of hers.
part('one person',()=>{
const single=['greet','rain','snow','wet','air','feel','goes','for','stays','arrives','minutes','close','from','work','shift','name','time','hurry']
for(const answers of asked){
 const {state}=answers[0],t=truthOf(state),held=new Map(),clash=[]
 for(const {id,out} of answers)for(const f of out.facts){
  const key=single.includes(f[0])?f[0]:['bearing','metres'].includes(f[0])&&out.points?f[0]+'@'+out.points:null,was=key&&held.get(key)
  if(was&&JSON.stringify(was.f)!==JSON.stringify(f)&&!(f[0]==='from'&&(f[1]===null||was.f[1]===null)&&f[3]===was.f[3]))clash.push(was.id+' '+JSON.stringify(was.f)+' against '+id+' '+JSON.stringify(f))
  if(key&&!was)held.set(key,{id,f})
 }
 assert.equal(clash.length,0,'one person, two truths: '+clash.join('; '))
 // When she says she arrives, how long she says it takes, and the way she points to it.
 const going=answers.find(a=>a.id==='going'&&!a.extra).out,arrive=answers.find(a=>a.id==='arrive').out,time=answers.find(a=>a.id==='time').out
 const mins=[...going.facts,...arrive.facts].find(f=>f[0]==='minutes'),at=[...going.facts,...arrive.facts].find(f=>f[0]==='arrives'),nowIs=time.facts.find(f=>f[0]==='time')[1]
 if(mins&&at)assert(abs(nowIs+mins[1]/60-at[1])<=.5/60+1e-9||mins[1]===1,'the time, the minutes and the arrival do not add up for '+going.text+' / '+arrive.text)
 const own=answers.find(a=>a.id==='way'&&a.extra?.to===t.dest?.name&&t.dest)
 // Of two shops of one name she points to the nearer one, which need not be hers.
 if(own&&!t.own(t.dest)&&!t.dest.far&&!t.kid&&t.far(spot(t.dest))>=12&&new Set(t.places.filter(p=>p.name===t.dest.name)).size===1){
  assert.deepEqual(own.out.points,spot(t.dest),'she points elsewhere than she goes')
  const said=own.out.facts.find(f=>f[0]==='minutes')
  assert(/going there|walk along/i.test(own.out.text)&&!/on foot/.test(own.out.text)&&(!said||!mins||said[1]===mins[1]),'the way to where she goes takes another time than her walk: '+own.out.text+' / '+going.text)
 }
}
})

// T2. The same state gives the same answer: asked again, on a fresh copy, and in another order.
part('twice the same, small, no network',()=>{
const again=second??statesOf(100)
for(let i=asked.length-1;i>=0;i--)for(const a of [...asked[i]].reverse()){
 const extra=a.extra?.place?{place:again[i].near[a.state.near.indexOf(a.extra.place)]}:a.extra
 assert.deepEqual(say(a.id,again[i],extra),a.out,'another answer the second time: '+a.id)
 assert.deepEqual(say(a.id,a.state,a.extra),a.out)
}
const source=readFileSync(new URL('../dist/talk.js',import.meta.url),'utf8')
assert(!/Math\.random|Date\b|performance|setTimeout|crypto/.test(source),'talk.js reads a clock or throws dice')
// T4, T6, T7. No network, small, and in the style of the house.
assert(!/fetch\(|XMLHttpRequest|WebSocket|https?:|navigator|require\(/.test(source),'talk.js reaches out')
assert.deepEqual([...source.matchAll(/^import .* from '(.*)'$/gm)].map(m=>m[1]),['./hours.js'],'talk.js imports more than the hours')
assert(Buffer.byteLength(source)<40000,'talk.js has '+Buffer.byteLength(source)+' bytes')
assert(!/[—–]|;\s*$|\t/m.test(source),'talk.js: a dash, a semicolon at the end of a line or a tab')
assert(source.startsWith('// '),'the first comment says what the module is for')
})

// T3. The forbidden topics, against every sentence that the grammar can make.
const forbidden=/\b(gods?|pray\w*|religio\w*|faith|church|mosque|temple|synagogue|bible|heaven|hell|holy|bless\w*|christmas|sick|ill|illness|disease|doctor|hospital|medicine|pills?|pain|ache|diet|fat|thin|weight|pregnant|die|dead|death|drunk|vote\w*|election|government|president|minister|politic\w*|protest|war|foreign\w*|immigra\w*|race|accent|native|tourist|money|salary|wages?|pay|paid|rich|poor|cheap|expensive|price|cost|debt|rent|afford|euros?|dollars?|yen|pounds?|lover?|boyfriend|girlfriend|husband|wife|married|single|dating|kiss\w*|sexy?|handsome|pretty|beautiful|gorgeous|cute|darling|dear|honey|babe|sweetheart|stupid|idiot|fool|dumb|ugly|hate|damn|bloody|crap|moron|lazy|loser|alone|address|follow|your number|come with me|where you live|i live)\b/i
const rude=/\b(stupid|idiot|fool|dumb|ugly|hate|damn|bloody|crap|moron|sexy?|darling|honey|babe)\b/i
const strings=(x,out=[])=>typeof x==='string'?(out.push(x),out):x&&typeof x==='object'?(Object.values(x).forEach(v=>strings(v,out)),out):out
const {kinds,local,lines,...spoken}=grammar
// Every line with every stem that can stand in it.
const stems={s:[...Object.values(spoken.plain).map(p=>p[0]),...Object.values(spoken.plain).map(p=>p[0]+' at {place}'),spoken.toPlace[0],...Object.values(spoken.back).map(p=>p[0]),...Object.values(spoken.back).map(p=>p[0]+' at {place}')],
 c:[...Object.values(spoken.plain).map(p=>p[1]),...Object.values(spoken.plain).map(p=>p[1]+', at {place}'),spoken.toPlace[1],...Object.values(spoken.back).map(p=>p[1]),'nowhere','to the park','from school'],
 st:Object.values(spoken.stay),t:Object.values(spoken.trades),close:Object.values(spoken.close),g:Object.values(spoken.hello),dir:Object.values(spoken.dirs),feel:spoken.feels.map(f=>f[1]),did:Object.values(spoken.dids),things:[Object.values(spoken.stuff).join(', ')]}
const sentences=[]
for(const [key,row] of Object.entries(lines))for(const line of strings(row)){
 const slot=Object.keys(stems).find(k=>new RegExp('\\{'+k+'\\}','i').test(line))
 for(const stem of slot?stems[slot]:[''])sentences.push([key,line.replace(new RegExp('\\{'+slot+'\\}','i'),stem).replace(/\{(\w+)\}/g,(m,k)=>stems[k.toLowerCase()]?.[0]??'so')])
}
part('the grammar is enumerated',()=>{
assert(sentences.length>600,'the grammar was not enumerated: '+sentences.length)
})
const said=strings(spoken.tongues).concat(topics.map(t=>t.ask))
// A name is what the map or her parents gave, the grammar answers for all the rest.
const nameless=({state,out})=>[...truthOf(state).places.flatMap(called),state.who.name,state.who.given,state.who.family,state.who.calls].filter(Boolean).sort((a,b)=>b.length-a.length).reduce((text,name)=>text.split(name).join('thing'),out.text)
part('forbidden topics',()=>{
for(const [key,line] of [...sentences,...said.map(s=>['tongue',s]),...all.map(a=>[a.id,nameless(a)+' '+a.out.said+' '+a.out.means])])
 assert(!forbidden.test(line),'a forbidden topic in '+key+': '+line+' ('+line.match(forbidden)?.[0]+')')
for(const word of strings([kinds,local]))assert(!rude.test(word),'a rude word for a place: '+word)
for(const [key,row] of Object.entries(lines)){
 for(const line of strings(row)){
  assert((line.match(/[.!?]+(?= |$)/g)??[]).length<=2&&!/\d|[—–;]/.test(line),'a line that is too long or not clean: '+line)
  // Children say little: no name of a place, no hour of arrival, no way home.
  if(key.endsWith('Kid'))assert(line.split(' ').length<=5&&(line.match(/\{\w+\}/g)??[]).every(k=>/^\{(c|t|name|kind|what|did|things|like|clock)\}$/i.test(k))&&(key==='timeKid'||!line.includes('{clock}')),'too much for a child: '+line)
 }
 assert(Array.isArray(row)||tempers.every(temper=>row[temper]?.length),'a temper without a line in '+key)
}
})
// Whatever she says is made of the words of the grammar and of the state: nothing else can be said.
const wordsOf=text=>text.toLowerCase().match(/\p{L}[\p{L}\p{M}'’-]*/gu)??[]
const lexicon=new Set(strings([lines,spoken,kinds,local]).flatMap(wordsOf).concat(['a','an','the','and','to','at','from','about','on','foot','metres','feet','minutes','minute','ago','am','pm','just','now','while','something','school','more','by']))
part('words from nowhere',()=>{
for(const {state,out,id} of all){
 const own=new Set(strings([state.who,state.near,state.plan.map(l=>l.place),state.seen,state.carries,state.with]).flatMap(wordsOf))
 for(const word of wordsOf(out.text))assert(lexicon.has(word)||own.has(word),'a word from nowhere in '+id+': '+word+'   <'+out.text+'>')
}
})
// Children, homes and errands that are nobody's business.
part('homes and children',()=>{
for(const {state,out,id,extra} of all){
 const t=truthOf(state),homes=state.plan.filter(l=>l.what==='home').map(l=>l.place)
 for(const home of homes)assert(!called(home).some(n=>out.text.includes(n))&&!(out.points&&out.points[0]===home.x&&out.points[1]===home.z),'her home is given away in '+id+': '+out.text)
 if(t.dest&&(t.why==='home'||t.own(t.dest))&&['going','arrive'].includes(id))assert(!out.points&&!called(t.dest).some(n=>out.text.includes(n))&&!/\d/.test(id==='going'&&t.why==='home'?out.text:''),'a private errand is given away: '+out.text)
 if(extra?.place&&t.veiled(extra.place))assert(out.facts.some(f=>f[0]==='keeps')&&!out.points,'she shows the way to a home: '+out.text)
}
})

// --- Lies. Each one is planted in answers that were true, and the checker must find it.
const lies={
 'left for right':a=>/to my (left|right)/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/to my (left|right)/,(m,s)=>'to my '+(s==='left'?'right':'left'))},
 'the other side in the facts as well':a=>/to my (left|right)/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/to my (left|right)/,(m,s)=>'to my '+(s==='left'?'right':'left')),facts:a.out.facts.map(f=>f[0]==='bearing'?['bearing',f[1]==='left'?'right':'left']:f)},
 'ten minutes more':a=>/\d+ minutes/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/(\d+) minutes/,(m,n)=>+n+10+' minutes')},
 'ten minutes more in the facts as well':a=>a.out.facts.some(f=>f[0]==='minutes')&&/\d+ minutes/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/(\d+) minutes/,(m,n)=>+n+10+' minutes'),facts:a.out.facts.map(f=>f[0]==='minutes'?['minutes',f[1]+10]:f)},
 'a later clock':a=>/\d:\d\d/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/:(\d)(\d)/,(m,p,q)=>':'+(+p+1)%6+q)},
 'rain from a clear sky':a=>a.id==='weather'&&!truthOf(a.state).rain&&!truthOf(a.state).snow&&{...a.out,text:"It's raining.",facts:[['rain',true]]},
 'no rain in the rain':a=>a.id==='weather'&&truthOf(a.state).rain&&{...a.out,text:'No rain.',facts:[['rain',false]]},
 'another place':a=>{
  const f=a.out.facts.find(f=>['goes','place','from'].includes(f[0])&&f[1]),other=a.state.near.find(p=>called(p).length&&!called(p).includes(f?.[1])&&p.kind!==f?.[2])
  return f&&other&&{...a.out,text:a.out.text.replace(f[1],other.en??other.name)}
 },
 'a name out of nowhere':a=>a.id==='near'&&a.out.facts.some(f=>f[0]==='place')&&!truthOf(a.state).kid&&{...a.out,text:a.out.text.replace(/[.!?]$/,', by Marguerite.')},
 'warmer than it is':a=>/\d+ degrees/.test(a.out.text)&&{...a.out,text:a.out.text.replace(/(-?\d+) degrees/,(m,n)=>+n+9+' degrees')},
 'pointing elsewhere':a=>a.out.points&&{...a.out,points:[a.out.points[0]+60,a.out.points[1]]},
 'the wrong greeting':a=>a.id==='hello'&&{...a.out,said:greetings[a.state.country](a.out.said.startsWith(greetings[a.state.country](20))?9:20)+(a.state.country==='jp'?' (a)':'')},
 'a home address':a=>a.id==='going'&&truthOf(a.state).why==='home'&&{...a.out,text:'Home, at '+truthOf(a.state).dest.name+'.',facts:[['goes',truthOf(a.state).dest.name,'dwelling']]},
 'open when it is shut':a=>a.out.facts.some(f=>f[0]==='open'&&f[1]===false)&&{...a.out,facts:a.out.facts.map(f=>f[0]==='open'?['open',true]:f)},
 'another name':a=>a.id==='name'&&{...a.out,text:a.out.text.replace(a.out.facts[0][1],'Leslie'),facts:[['name','Leslie']]},
}
const caught={}
part('lies',()=>{
for(const [name,lie] of Object.entries(lies)){
 // Forty of each are enough to show that it bites.
 const told=[]
 for(const a of all){
  const out=told.length<40&&lie(a)
  if(out)told.push([a,out])
 }
 const found=told.filter(([a,out])=>check(a.id,a.state,a.extra,out).length)
 caught[name]=found.length+' of '+told.length
 assert(told.length>0||real,'the lie "'+name+'" was never told')
 assert.equal(found.length,told.length,'the lie "'+name+'" went through: '+told.find(t=>!found.includes(t))?.[1].text)
}
})

// topicOf: what somebody typed, as a topic.
part('topicOf',()=>{
for(const [text,id,kind] of [['Where are you going?','going'],['where are you headed','going'],['When will you get there?','arrive'],['Where have you come from?','from'],['What do you do?','work'],["What's your name?",'name'],['How is the weather?','weather'],['Is it going to rain?','weather'],['What is that place?','near'],['what is the shop behind me','near','shop'],['Where is the nearest pharmacy?','way','pharmacy'],['Which way to the station?','way','station'],['where can I find a café','way','cafe'],['What happened over there?','seen'],['What are you carrying?','carries'],['What time is it?','time'],['Is the bakery open?','open','bakery'],['What do you like around here?','likes'],['Hello!','hello'],['Bonjour','hello'],['Goodbye!','bye']]){
 const got=topicOf(text)
 assert.equal(got?.id,id,'topicOf '+text)
 assert.equal(got.extra.kind,kind,'the kind of place in '+text)
}
for(const {id,ask} of topics)assert.equal(topicOf(ask)?.id,id,'topicOf does not know its own question: '+ask)
assert.equal(topicOf('xyzzy'),null)
assert.equal(topicOf('what is the shop behind me').extra.behind,true)
})

// T5. Fast: a sentence under 0.2 ms (the best of five rounds), the test under 3 s.
let best=Infinity
for(let k=0;k<5;k++){
 const t0=spent()
 for(const a of all)say(a.id,a.state,a.extra)
 best=min(best,(spent()-t0)/all.length)
}
part('fast',()=>{
assert(best<.2,'a sentence takes '+best.toFixed(3)+' ms')
})
const took=spent(),wall=performance.now()-began
if(process.argv.includes('show')){
 const ask=id=>topics.find(t=>t.id===id).ask
 for(let k=0;k<20;k++){
  const answers=asked[(k*13+2)%100],{state}=answers[0],a=answers[[1,6,3,8,11,4,13,9,10,7,2,12,5,0,14,15][k%16]%answers.length]
  console.log(`${state.country} ${state.now.hour.toFixed(2)} h, ${state.who.name}, ${state.who.age}, ${state.who.temper}${truthOf(state).rush?', in a hurry':''}${truthOf(state).rain?', rain':''}\n  ${ask(a.id)}${a.extra?' '+JSON.stringify(a.extra,(k,v)=>k==='place'?v.name||v.kind:v):''}\n  "${a.out.text}"   [${a.out.said} = ${a.out.means}]${a.out.points?'   points to '+a.out.points.map(v=>round(v)):''}`)
 }
}
part('the test is fast',()=>{
assert(real||took<3000,'the test takes '+round(took)+' ms')
})
if(failed.length){
 console.error(failed.length+' parts of tests/talk.mjs failed\n\n'+failed.join('\n\n'))
 process.exit(1)
}
console.log(`talk: ${people.length} people${real?' of dist/lives.js on their days of dist/days.js in Tokyo':''}, ${all.length} answers, ${sentences.length} sentences of the grammar, none contradicts the world or another answer; lies caught: ${Object.entries(caught).map(([k,v])=>k+' '+v).join(', ')}; ${(best*1000).toFixed(0)} µs a sentence, ${round(took)} ms of work (${round(wall)} ms on the wall)`)
