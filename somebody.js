// Somebody, not anybody. A tap on a passer-by opens a small card: her name, what she
// is doing, and that all of it is assumed. Follow goes with her, Talk asks her
// something, and she answers from her day as it is (dist/lives.js, dist/days.js,
// dist/talk.js). Nobody real is meant, nothing leaves this page, and names are
// written as text, never as markup.
import {participant,trafficAt} from './streets.js?v=e4181a4310c5'
import {mapOf} from './years.js?v=e4181a4310c5'
import {landOf} from './fleets.js?v=e4181a4310c5'
import {conditions} from './weather.js?v=e4181a4310c5'
import {airOf,agesOf} from './wardrobe.js?v=e4181a4310c5'
import {bodyOf} from './people.js?v=e4181a4310c5'
import {whoIs} from './lives.js?v=e4181a4310c5'
import {townOf,planOf,whereAt} from './days.js?v=e4181a4310c5'
import {topics,say as answerOf,topicOf} from './talk.js?v=e4181a4310c5'
import {leadBy,met} from './followed.js?v=e4181a4310c5'
import {startWalk,walkOn,walkAt,newWalk} from './gait.js?v=e4181a4310c5'

const {sin,cos,atan2,hypot,exp,PI,floor}=Math
const put=(parent,tag,text,props={})=>{
 const node=Object.assign(document.createElement(tag),props)
 if(text!=null)node.textContent=text
 parent.append(node)
 return node
}
// The clock of the world, in hours.
export const hourOf=s=>((s.hour??12)+(s.time??0)/3600)%24
const weekdayOf=date=>{const d=new Date(String(date??'2026-06-21').slice(0,10)+'T12:00:00Z');return Number.isNaN(+d)?0:d.getUTCDay()}
// Where and when somebody was met: all that their day is made from.
export function sightingOf(s,a){
 const role=a.role??a.route?.role??'',w=a.route?.with
 return {seed:a.seed,x:+a.x.toFixed(2),z:+a.z.toFixed(2),angle:+(a.walk?.heading??a.angle??0).toFixed(3),hour:+hourOf(s).toFixed(4),date:s.date,
   pace:a.spot?0:+(a.route?.pace??a.speed??1.3).toFixed(2),role,...(w&&{with:w.pet?'dog':w.cart??w.name??'something'})}
}
// The person behind a sighting, with the day that goes on whether anybody looks or not.
export function lifeOf(s,city,sighting){
 const {country}=landOf(city),b=bodyOf(sighting.seed,agesOf(sighting.role,sighting.seed))
 const who=whoIs(sighting.seed,{country,date:sighting.date,role:sighting.role,sex:b.sex,age:b.age,hour:sighting.hour})
 const town=townOf(mapOf(s),city),plan=planOf(who,sighting,town)
 return {who,plan,town,country,sighting}
}
// The places of the map around a point that have a name or a kind, nearest first.
const nearOf=(town,x,z,r=90)=>(town.spots??[]).map(s=>s.place).filter(p=>p&&!p.private&&p.kind!=='home'&&hypot(p.x-x,p.z-z)<r)
 .sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z)).slice(0,12)
// What talk.js needs to know of this moment.
export function stateOf(s,life,at){
 const hour=hourOf(s),sky=conditions(s),air=airOf({lat:s.lat,date:s.date,hour})
 return {who:life.who,plan:life.plan,now:{hour,date:s.date,weekday:weekdayOf(s.date)},at,
   sky:{rain:Math.max(0,sky.fall??0),snow:Math.max(0,-(sky.fall??0)),wet:sky.wet??0,air:Number.isFinite(air)?air:15},
   near:nearOf(life.town,at.x,at.z),seen:[],country:life.country,carries:[],with:life.sighting.with}
}
const clockOf=h=>`${floor(h)%24}:${String(floor(h%1*60)).padStart(2,'0')}`
// One line on what she is doing now, in plain words.
export function doing(life,hour){
 const leg=life.plan.find(l=>hour>=l.from&&hour<l.to)??life.plan.at(-1)
 return doingNow(life,hour)+(leg&&leg.what!=='walk'&&leg.to<24?' until '+clockOf(leg.to):'')
}
function doingNow(life,hour){
 const leg=life.plan.find(l=>hour>=l.from&&hour<l.to)??life.plan.at(-1),she=life.who.sex?'He':'She',p=leg?.place
 const name=p?p.private?p.name:p.name||p.en||'a '+p.kind:''
 const to=name?(/^(home|work|school)$/.test(name)?' '+name:' to '+name):''
 return !leg?she+' is out':leg.what==='walk'?`${she} is walking${to}`:leg.what==='home'?she+' is at home':leg.what==='work'?she+' is at work':
   leg.what==='meal'?`${she} is eating${name?' at '+name:''}`:leg.what==='rest'?`${she} is taking a break${name&&!p.private?' at '+name:''}`:`${she} is at ${name||'an errand'}`
}

const style=`#somebody{pointer-events:none}
#somebody .who{pointer-events:auto;position:absolute;left:24px;bottom:132px;width:min(340px,100% - 48px);max-height:calc(100% - 156px);overflow:auto;display:grid;gap:8px;padding:12px 12px 10px;border-radius:13px;background:#091b23e8;color:#d8fffc;box-shadow:var(--rim,0 0 0 1px #9df3);backdrop-filter:blur(16px);font:inherit;font-size:14px;line-height:1.35}
#somebody header{all:unset;display:flex;gap:8px;align-items:start}
#somebody h2{flex:1;margin:0;font-size:16px;font-weight:600}
#somebody h2 small{display:block;font-weight:400;opacity:.75;font-size:13px}
#somebody p{margin:0}
#somebody .known{opacity:.7;font-size:12px}
#somebody .acts,#somebody .chips{display:flex;flex-wrap:wrap;gap:6px}
#somebody button{min-height:34px;padding:0 11px;border:0;border-radius:9px;background:#99ddf426;color:inherit;font:inherit;cursor:pointer}
#somebody button[aria-pressed=true]{background:#ffc18b;color:#2b1912}
#somebody .chips button{min-height:30px;font-size:13px}
#somebody .close{background:transparent;padding:0 8px}
#somebody .answer{padding:8px 10px;border-radius:9px;background:#ffffff12}
#somebody .answer i{display:block;font-style:normal;font-size:15px}
#somebody .answer small{opacity:.7}
#somebody form{display:flex;gap:6px}
#somebody input{flex:1;min-width:0;height:34px;padding:0 10px;border:0;border-radius:9px;background:#ffffff1c;color:inherit;font:inherit}
#somebody :focus-visible{outline:2px solid #aceaeb;outline-offset:1px}
@media (max-width:520px){#somebody .who{left:8px;right:8px;width:auto;bottom:96px;max-height:56%;overflow:auto}}`

let api=null
export function attach(world){
 if(api)return api
 let life=null,following=false,asked=false,rate=1,was=null,card=null,leg=null
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const layer=world.layer('somebody')
 if(!document.getElementById('somebodyStyle'))put(document.head,'style',style,{id:'somebodyStyle'})
 const body=()=>life&&participant(world.scene(),[life.sighting.seed,0])
 // Where she is: on the pavement as the solver has her, or, once she is followed,
 // where her day has taken her.
 const whereNow=()=>{
   const a=body(),s=world.scene()
   if(a&&a!==own)return {x:a.x,z:a.z,angle:a.walk?.heading??a.angle??0}
   const w=whereAt(life.plan,hourOf(s),life.sighting.pace||1.3)
   return {x:w.x+shift[0],z:w.z+shift[1],angle:w.angle,inside:w.inside,leg:w.leg}
 }
 // Followed, she is no longer one of the solver's: she walks her own way, on her own
 // feet. shift: how far the solver had her from where her day says, which she makes
 // up for within a few steps.
 const own={seed:0,car:false,x:0,z:0,angle:0,speed:0,role:'',walk:null,away:false,person:true},shift=[0,0]
 const now=new Float64Array(18),old=new Float64Array(18)
 let clock=NaN
 leadBy(s=>{
   if(!life||!following||s.key!==life.key)return null
   const w=whereAt(life.plan,hourOf(s),life.sighting.pace||1.3),time=s.time??0,dt=time-clock
   const x=w.x+shift[0],z=w.z+shift[1]
   own.away=!!w.inside
   if(dt===0)return own
   if(!(dt>0&&dt<8)||!own.walk){
     now[1]=x;now[2]=z;now[4]=w.speed
     startWalk(now,0,own.seed,x,z,w.angle,w.speed,own.role)
     own.walk=walkAt(own.walk??newWalk(),now,now,0,0)
   }else{
     const k=exp(-dt/1.5)
     shift[0]*=k;shift[1]*=k
     old.set(now)
     now[1]=x;now[2]=z;now[4]=w.speed
     walkOn(now,0,old,own.seed,w.angle,dt,undefined,own.role)
     walkAt(own.walk,old,now,0,1)
   }
   clock=time
   own.x=now[1];own.z=now[2];own.angle=own.walk.heading;own.speed=w.speed
   return own
 })
 function close(){
   follow(false)
   met.seed=NaN
   card?.remove();card=life=null
 }
 function follow(on){
   if(on===following)return
   following=on
   const s=world.scene()
   if(on){
     // She goes on from where the solver had her.
     const a=body(),w=whereAt(life.plan,hourOf(s),life.sighting.pace||1.3)
     shift[0]=a?a.x-w.x:0;shift[1]=a?a.z-w.z:0
     if(hypot(...shift)>12)shift[0]=shift[1]=0
     Object.assign(own,{seed:life.sighting.seed,role:life.sighting.role,walk:null,climate:undefined,dress:undefined})
     clock=NaN
     was={rate:s.rate,playing:world.playing()};world.play(true)
   }
   else if(was){s.rate=was.rate;if(!was.playing)world.play(false);was=null;rate=1}
   show()
 }
 function show(){
   if(!life)return
   const s=world.scene(),{who}=life,hour=hourOf(s)
   card?.remove()
   card=put(layer,'section',null,{className:'who'})
   card.setAttribute('role','group');card.setAttribute('aria-label','Somebody: '+who.name)
   const head=put(card,'header'),name=put(head,'h2',who.script?who.script+' · '+who.name:who.name)
   put(name,'small',`${floor(who.age)} · ${who.work.title}`)
   put(head,'button','✕',{className:'close',title:'Close',onclick:close}).setAttribute('aria-label','Close')
   put(card,'p',doing(life,hour)+'.')
   put(card,'p','Assumed: this world made her up from the statistics of the place. Nobody real is meant.'.replace('her',who.sex?'him':'her'),{className:'known'})
   const acts=put(card,'div',null,{className:'acts'})
   put(acts,'button',following?'Following':'Follow',{onclick:()=>follow(!following)}).setAttribute('aria-pressed',String(following))
   if(following&&!calm)for(const r of [1,8,60])put(acts,'button',r===1?'Her pace'.replace('Her',who.sex?'His':'Her'):r+'× faster',{onclick:()=>{rate=r;world.scene().rate=r;show()}}).setAttribute('aria-pressed',String(rate===r))
   const inLeg=life.plan.find(l=>hour>=l.from&&hour<l.to)
   if(following&&inLeg&&inLeg.what!=='walk'&&inLeg.to<24)put(acts,'button','Skip to '+clockOf(inLeg.to),{title:'Lets the clock run on to when '+(who.sex?'he':'she')+' goes on',onclick:()=>{
     const s=world.scene()
     s.time=(s.time??0)+Math.max(0,(inLeg.to-hourOf(s))*3600-5)
     world.redraw(true);show()
   }})
   const talk=put(acts,'button','Talk',{onclick:()=>{asked=!asked;show();if(asked)answer('hello')}})
   talk.setAttribute('aria-expanded',String(asked))
   if(!asked)return
   const out=put(card,'p',null,{className:'answer'});out.setAttribute('aria-live','polite')
   card.answer=out
   const chips=put(card,'div',null,{className:'chips'})
   for(const t of topics)if(t.id!=='hello')put(chips,'button',t.ask,{onclick:()=>answer(t.id)})
   const form=put(card,'form'),field=put(form,'input',null,{placeholder:'Ask something',autocomplete:'off',enterKeyHint:'send'})
   field.setAttribute('aria-label','Ask '+who.calls)
   put(form,'button','Ask',{type:'submit'})
   form.onsubmit=e=>{
     e.preventDefault()
     const t=topicOf(field.value)
     answer(t?.id??field.value,t?.extra)
     field.value=''
   }
   // The keys of the camera stay with the camera while somebody types.
   field.onkeydown=e=>e.stopPropagation()
 }
 function answer(id,extra){
   if(!life||!card?.answer)return
   const s=world.scene(),at=whereNow(),[cx,,cz]=s.target
   const a=answerOf(id,stateOf(s,life,at),{you:[cx,cz],...extra}),out=card.answer
   out.replaceChildren()
   if(a.said){const i=put(out,'i',a.said+' ');put(i,'small',a.means?'('+a.means+')':'')}
   put(out,'span',a.text)
   // She turns to whoever asks and answers; greeted she waves, asked the way she points.
   const time=s.time??0
   met.seed=life.sighting.seed;met.talks=time+2+a.text.length/18
   if(id==='hello'||id==='bye')met.waves=time+2.2
   met.points=a.points??null;met.until=a.points?time+5:0
   if(!following&&!calm)follow(true)
   world.redraw(true)
 }
 function meet(seed){
   const s=world.scene(),a=participant(s,[seed,0])
   if(!a||a.car)return false
   const kept=s.somebody?.seed===seed?s.somebody:null,sighting=kept??sightingOf(s,a)
   try{life=lifeOf(s,world.city(),sighting);life.key=s.key}
   catch(error){console.error('Somebody',error);world.tell('Nobody could say who that is');return false}
   // The sighting belongs to the world, so that she is the same after undo and in a
   // link. An edit stops the clock: her day goes on.
   if(!kept)try{const went=world.playing();world.change(scene=>{scene.somebody=sighting});if(went)world.play(true)}
   catch(error){console.warn('Somebody is not kept',error)}
   asked=false
   document.getElementById('hideSubject')?.click()
   show()
   return true
 }
 world.on('tap',({hit})=>{
   if(hit?.actor&&!hit.actor[1])return meet(hit.actor[0])
   if(life&&!following)close()
   return false
 })
 world.on('key',e=>{
   if(e.key!=='Escape'||!life)return false
   close();return true
 })
 world.on('scene',()=>close())
 // The camera goes with her: three metres behind, at the height of the eyes.
 world.on('step',(s,seconds,passed)=>{
   if(!life||!following)return
   const at=whereNow()
   // A new part of her day: the card says so. Indoors and beyond the map the
   // camera waits where she went in.
   if(at.leg!==leg){leg=at.leg;show()}
   if(at.inside)return
   // Behind her on the way, and before her, a little to the side, while they talk.
   const c=cos(at.angle),d=sin(at.angle),want=asked?[at.x+d*1.7+c*.8,1.55,at.z+c*1.7-d*.8]:[at.x-d*3,1.62,at.z-c*3],k=calm?1:1-exp(-3*Math.min(.25,passed/(s.rate||1)||.016))
   for(const i of [0,1,2])s.target[i]+=(want[i]-s.target[i])*k
   const face=asked?atan2(at.x-s.target[0],at.z-s.target[2]):at.angle,turn=atan2(sin(face-s.yaw),cos(face-s.yaw))
   s.yaw+=turn*k;s.pitch+=(-.04-s.pitch)*k
 })
 // Somebody near, without a tap: for whoever uses keys.
 const nearest=()=>{
   const s=world.scene(),[x,,z]=s.target,c=cos(s.yaw),d=sin(s.yaw)
   let best=null,least=40
   for(const a of world.city()?trafficAt(s):[]){
     const dx=a.x-x,dz=a.z-z,ahead=dx*d+dz*c,far=hypot(dx,dz)
     if(!a.car&&ahead>0&&far<least){least=far;best=a}
   }
   return best
 }
 return api={meet,close,nearest,follow,ask(id,extra){if(!life)return;asked=true;show();answer(id,extra)},get life(){return life}}
}
// Turned on from the shelf or with its key: meets whoever is nearest ahead. A card
// is also closed by its own button, so that turning it off or on again does what
// one sees: with a card it closes it, without one it meets somebody.
export function start(world){
 attach(world)
 const turn=()=>{
   if(api.life)return api.close()
   const a=api.nearest()
   if(a)api.meet(a.seed);else world.tell('Nobody is near · go closer to somebody')
 }
 turn()
 return turn
}
// A sentence of the field (dist/ask.js): "follow her", "talk to him", "say hello",
// "let her go". Says what was done, or nothing when the wish is not for us.
export function say(world,wish){
 const text=String(wish?.text??'').toLowerCase(),me=attach(world),of=wish?.of
 const want=/\b(stop following|let (her|him|them) go|leave (her|him|them))\b/.test(text)?'go':wish?.verb==='follow'||/\bfollow/.test(text)?'follow':
   /\b(talk|greet|hello|speak)\b/.test(text)?'talk':''
 if(!want||of?.kind&&of.kind!=='person'||of?.what)return
 if(want==='go'){if(!me.life)return;me.close();return 'You let them go on.'}
 if(!me.life){
   const hit=wish?.hit?.actor,seed=hit&&!hit[1]?hit[0]:me.nearest()?.seed
   if(seed==null||!me.meet(seed))return 'Nobody is near. Go closer to somebody.'
 }
 const {name}=me.life.who
 if(want==='follow')me.follow(true)
 else{const t=topicOf(text.replace(/^.*?\b(talk|speak|greet)\b( (to|with))?( (her|him|them|somebody|someone))?( about)?/,'').trim());me.ask(t?.id??'hello',t?.extra)}
 return (want==='follow'?'You follow ':'You talk to ')+name+'. Assumed: nobody real is meant.'
}
