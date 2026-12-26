// The sky in the hand: what stands in it at this moment, by name and place, the hours that
// are worth looking up for, and the clouds. A strip at the foot of the picture, so that the
// sky changes before one's eyes. Places come from dist/heavens.js, clouds from dist/clouds.js.
import {heavens,known,auroraOf} from './night.js?v=0e2865b371bb'
import {cloudsOf} from './clouds.js?v=0e2865b371bb'
import * as weather from './weather.js?v=0e2865b371bb'
import {sunlight} from './mapdata.js?v=0e2865b371bb'
import {relit,outdoors} from './indoors.js?v=0e2865b371bb'
import {depthAt,nearest,atMouth} from './metro.js?v=0e2865b371bb'
const {PI,atan2,asin,abs,max,min,round}=Math,deg=180/PI
// What the last weather left on the ground stays when another one comes (dist/weather.js).
const turned=(s,want)=>weather.turned?.(s,want)??want
// Under rain nobody sees the sun, the Moon or a star: it stops, and the ground stays as wet as it is.
const fair=s=>s.forecast||s.rain||s.snow||s.record?{...turned(s,{forecast:0}),record:undefined}:{}
export const hasSky=s=>s?.type===6&&!s.field&&!s.overlook&&!s.surround&&Number.isFinite(s.lat)&&Number.isFinite(s.lon)
const winds=['north','north-east','east','south-east','south','south-west','west','north-west']
export const windOf=az=>winds[round(((az*deg%360+360)%360)/45)%8]
const clock=h=>{const m=round(h*60)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
// The same place at another moment, with its sun.
const when=(s,hour,date=s.date)=>{const c={...s,date,hour,auto:true};sunlight(c);return c}
const time=c=>({date:c.date,hour:c.hour,az:c.az,alt:c.alt,sunMode:c.sunMode,zone:c.zone,offset:c.offset,auto:true})
// The first moment that fits, in steps of six minutes from now on, on this day and then on
// the next ones.
export function moment(s,fits,days=1){
 const from=s.hour??12,start=Date.parse(s.date)
 for(let d=0;d<days;d++)for(let k=0;k<240;k++){
   const h=(from+k/10)%24,date=new Date(start+864e5*(d+(from+k/10>=24?1:0))).toISOString().slice(0,10)
   const c=when(s,round(h*10)/10,date)
   if(fits(c))return c
 }
}
const between=(a,b)=>c=>c.alt*deg>a&&c.alt*deg<b
const later=(s,hour)=>when(s,(hour+.1)%24).alt<when(s,hour).alt
const clear={cover:.02,cirrus:0,halo:0}
const toward=(az,up,lens)=>({yaw:abs(az)>PI?az-2*PI*Math.sign(az):az,pitch:-up,...lens&&{lens}})
// What somebody can ask to see: what it does to the scene, or null where it cannot be.
export const wonders=[
 {id:'sunset',name:'Sunset',find:s=>{const c=moment(s,c=>between(1.2,3.5)(c)&&later(c,c.hour),2);return c&&{...time(c),...toward(c.az,.16,28),...fair(s),clouds:{cover:.45,cirrus:.7,halo:0}}}},
 {id:'blue',name:'Blue hour',find:s=>{const c=moment(s,c=>between(-7,-5)(c)&&later(c,c.hour),2);return c&&{...time(c),...toward(c.az,.2),...fair(s),clouds:{cover:.15,cirrus:.5,halo:0}}}},
 {id:'stars',name:'Stars',find:s=>{const c=moment(s,c=>c.alt*deg<-17&&!(known().bodies(c)[1].seen>0),29);return c&&{...time(c),pitch:-.75,lens:20,neon:0,...fair(s),clouds:clear}}},
 {id:'moon',name:'Full Moon',find:s=>{
   const c=moment(s,c=>c.alt*deg<-7&&(m=>m.phase>.985&&m.seen*deg>14&&m.seen*deg<40)(known().bodies(c)[1]),31),m=c&&known().bodies(c)[1]
   return c&&{...time(c),...toward(m.az,m.seen-.12,35),...fair(s),clouds:{cover:.3,cirrus:.2,halo:0}}}},
 {id:'rainbow',name:'Rainbow',find:s=>{const c=moment(s,between(5,14),1);return c&&{...time(c),...toward(c.az+PI,.42-c.alt*.5,18),...turned(s,{forecast:4,weatherStrength:.8}),record:undefined,clouds:{bow:1,veil:0,cover:.62}}}},
 {id:'halo',name:'Ring around the sun',find:s=>{const c=moment(s,between(16,32),1);return c&&{...time(c),...toward(c.az,c.alt,18),...fair(s),clouds:{cover:.02,cirrus:.3,halo:.85}}}},
 // The next night of a great shower in which its radiant stands high and the Moon does not.
 {id:'meteors',name:'Shooting stars',find:s=>{
   const year=+s.date.slice(0,4),nights=[year,year+1].flatMap(y=>['01-03','05-05','08-12','12-13'].map(d=>y+'-'+d)).filter(d=>d>=s.date)
   let best
   for(const date of nights)for(const hour of [22,23,0,1,2,3,4]){
     const c=when(s,hour,date),q=c.alt*deg<-15&&known().showers(c)[0],m=q&&known().bodies(c)[1]
     const worth=q?q.rate*(m.seen>0?1-.8*m.phase:1):0
     if(worth>25&&worth>(best?.worth??0))best={worth,c,q}
   }
   return best&&{...time(best.c),...toward(atan2(best.q.dir[0],best.q.dir[2]),.85,18),neon:0,...fair(s),clouds:clear}}},
 // The night of the tenth of May 2024, for everybody who slept through it.
 {id:'aurora',name:'Northern lights',find:s=>{
   const c=[23,0,1,22,2,21,3,20,4,19,5].map(h=>when(s,h,'2024-05-10')).find(c=>c.alt*deg<-9),q=c&&auroraOf(c)
   return q?.strength>.002&&{...time(c),...toward(atan2(...q.to),q.gap<-150?.9:.45,16),neon:0,...fair(s),clouds:clear}}}
]
// Ends what falls, so that a clear sky is no longer that of the rain which was there before.
const dry=s=>s.forecast||s.rain?{...turned(s,{forecast:0}),record:undefined,rain:0}:{}
// The sky is seen from the street: whoever is in a house or in a station goes out for it.
function outside(world){
 const s=world.scene(),city=world.city?.(),h=depthAt(city?.downs??[],s.target),at=h?atMouth(...(m=>[m,m.y])(nearest([h.s],s).m)):outdoors(city,s.target)
 return at?{target:at.target}:{}
}
// What a wonder makes of the scene. Only some of them want the lamps of the town out.
export const wonderOf=(world,w,found)=>({...w.id==='rainbow'?{}:dry(world.scene()),...relit(world.scene()),...found,...outside(world),optic:0,inspect:undefined})
const covers=[['As it comes',undefined],['Clear',clear],['A few',{cover:.25}],['Half',{cover:.5}],['Mostly',{cover:.8}],['Closed',{cover:.996,sheet:1,veil:.9,cirrus:0,halo:0}]]
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null)
// What stands up there now, the brightest first: {name, az, up, lens, text}.
export function present(s){
 const m=known();if(!m)return []
 const limit=m.faintest(s.alt),list=[]
 for(const b of m.bodies(s)){
   if(b.seen<.03||b.id==='moon'&&b.phase<.01||!['sun','moon'].includes(b.id)&&b.magnitude>min(limit,3))continue
   list.push({id:b.id,name:(b.id==='sun'||b.id==='moon'?'The ':'')+b.name,az:b.az,up:b.seen,phase:b.phase,waxing:b.elongation<PI,lens:b.id==='moon'?200:b.id==='sun'?35:85})
 }
 for(const q of m.brightest?.(s,7)??[])if(q.up>.08&&q.magnitude<limit)list.push({id:'star',name:q.name,az:q.az,up:q.up,lens:50,colour:q.colour})
 return list
}
export function sentence(s){
 const m=known(),alt=s.alt*deg
 if(!m)return 'The sky'
 const [,moon]=m.bodies(s),c=cloudsOf(s)
 if(c.veil>.6)return alt>0?'The sun is behind a closed sky.':'A closed sky, and no star tonight.'
 const about=moon.phase>.97?'a full Moon':moon.phase>.6?'a bright Moon':moon.phase>.35?'half a Moon':'a thin Moon'
 const stands=moon.seen>.02&&moon.phase>.02?` ${about[0].toUpperCase()+about.slice(1)} stands in the ${windOf(moon.az)}.`:''
 if(alt>-.8){
   const down=moment(s,c=>c.alt*deg<-.8,1)
   return down&&later(s,s.hour)?`The sun sets at ${clock(down.hour)}, in the ${windOf(down.az)}.${stands}`:down?`The sun is climbing. It sets at ${clock(down.hour)}.${stands}`:'The sun does not set today.'
 }
 if(alt>-6)return 'Dusk or dawn.'.replace('Dusk or dawn',later(s,s.hour)?'The sun has just set':'The sun is about to rise')+stands
 const shower=alt<-12&&c.cover<.6&&m.showers?.(s)[0],lights=alt<-9&&c.cover<.6&&auroraOf(s)
 if(lights.strength>.004)return `The ${s.lat<0?'southern':'northern'} lights are out tonight.`+stands
 if(shower?.rate>25)return `The night of the ${shower.name}: about ${round(shower.rate/5)*5} shooting stars an hour.`+stands
 return (alt>-18?'The last light of the sun is still in the air.':'Night.')+(stands||' The Moon is down.')
}
// A Moon as small as a letter, with its true face.
function moonIcon(q){
 const r=7,k=2*q.phase-1,side=q.waxing===false?0:1
 return `<svg aria-hidden="true" viewBox="-9 -9 18 18"><circle r="${r}" fill="#4a4c55"/><path fill="#fff6dc" d="M0 ${-r}A${r} ${r} 0 0 ${side} 0 ${r}A${(abs(k)*r).toFixed(2)} ${r} 0 0 ${k>0?side:1-side} 0 ${-r}"/></svg>`
}
const dot=q=>q.id==='moon'?moonIcon(q):`<i style="background:${q.id==='sun'?'#ffc45e':({mercury:'#d8c7b0',venus:'#fff3d0',mars:'#ff9466',jupiter:'#f7dfbd',saturn:'#f2d590'})[q.id]??q.colour??'#dfe8ff'}"></i>`

export async function start(world,given,end=()=>document.querySelector('[data-feature=sky]')?.click()){
 if(!document.getElementById('skyStyle')){
   const link=Object.assign(document.createElement('link'),{rel:'stylesheet',id:'skyStyle',href:new URL('./sky-panel.css?v=0e2865b371bb',import.meta.url).href})
   await new Promise(done=>{link.onload=link.onerror=done;document.head.append(link)})
 }
 const el=document.createElement('section'),came=document.activeElement
 el.id='skyPanel';el.tabIndex=-1;el.setAttribute('aria-label','Sky')
 el.innerHTML=`<header><strong id="skySaid"></strong><button type="button" id="skyClose" aria-label="Close sky" title="Close">${icon('close')}</button></header>
  <div class="skyRow" role="group" aria-label="In the sky now" id="skyNow"></div>
  <div class="skyRow"><b>Show me</b>${wonders.map(w=>`<button type="button" data-wonder="${w.id}">${w.name}</button>`).join('')}</div>
  <div class="skyRow" role="group" aria-label="Clouds"><b>Clouds</b>${covers.map(([name],i)=>`<button type="button" data-cover="${i}">${name}</button>`).join('')}</div>`
 document.body.append(el)
 const $=id=>el.querySelector('#'+id)
 let seen='',turning=0
 function apply(patch){
   const going=world.playing()
   try{world.change(s=>Object.assign(s,patch))}catch(error){world.tell(error.message);return false}
   if(going)world.play(true)
   refresh();return true
 }
 // The camera turns there in half a second. Only where it comes to rest is an edit.
 function turn(to){
   const s=world.scene(),from={yaw:s.yaw,pitch:s.pitch,lens:s.lens},goal={lens:s.lens,...to},t0=performance.now(),mine=++turning
   goal.yaw=from.yaw+atan2(Math.sin(goal.yaw-from.yaw),Math.cos(goal.yaw-from.yaw))
   const finish=()=>{Object.assign(s,from);if(world.scene()===s)apply({...goal,yaw:atan2(Math.sin(goal.yaw),Math.cos(goal.yaw)),optic:0,inspect:undefined})}
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return finish()
   const step=now=>{
     if(mine!==turning||world.scene()!==s)return
     const t=min(1,(now-t0)/550),k=t*t*(3-2*t)
     if(t===1)return finish()
     s.yaw=from.yaw+(goal.yaw-from.yaw)*k;s.pitch=from.pitch+(goal.pitch-from.pitch)*k;s.lens=from.lens*(goal.lens/from.lens)**k
     world.redraw(true);requestAnimationFrame(step)
   }
   requestAnimationFrame(step)
 }
 let list=[]
 function refresh(){
   place()
   const s=world.scene()
   if(!hasSky(s))return end()
   const sign=[s.date,s.hour.toFixed(2),s.lat,s.lon,s.forecast,s.weatherStrength,JSON.stringify(s.clouds??null),!!known()].join('|')
   if(sign===seen)return
   seen=sign;$('skySaid').textContent=sentence(s)
   list=present(s)
   $('skyNow').innerHTML=list.map((q,i)=>`<button type="button" data-star="${i}" aria-label="Look at ${q.name}, in the ${windOf(q.az)}, ${round(q.up*deg)} degrees up">${dot(q)}<span>${q.name}<small>${windOf(q.az)} · ${round(q.up*deg)}°</small></span></button>`).join('')
   $('skyNow').hidden=!list.length
   for(const b of el.querySelectorAll('[data-cover]'))b.setAttribute('aria-pressed',String(same(covers[+b.dataset.cover][1],s.clouds)))
 }
 function place(){
   const gate=document.getElementById('gate').getBoundingClientRect(),dock=document.getElementById('frontDock')?.getBoundingClientRect()
   const foot=dock?.height?innerHeight-dock.top+10:innerWidth<=600?8:max(12,innerHeight-min(gate.bottom,innerHeight)+12)
   el.style.setProperty('--sky-foot',`max(${round(foot)}px,env(safe-area-inset-bottom))`)
   if(innerWidth>600&&gate.width)el.style.setProperty('--sky-middle',round(gate.left+gate.width/2)+'px')
   else el.style.removeProperty('--sky-middle')
 }
 el.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.id==='skyClose')return end()
   if(b.dataset.star){const q=list[+b.dataset.star];return turn(toward(q.az,q.up,q.lens))}
   if(b.dataset.cover)return apply({...dry(world.scene()),clouds:covers[+b.dataset.cover][1]})
   if(b.dataset.wonder){
     const w=wonders.find(w=>w.id===b.dataset.wonder),s=world.scene(),found=known()&&w.find(s)
     if(!found)return world.tell(known()?`No ${w.name.toLowerCase()} here at this time of the year`:'The almanac is still on its way')
     turning++;apply(wonderOf(world,w,found))
   }
 }
 el.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end()}}
 const off=world.on('scene',()=>refresh()),timer=setInterval(refresh,500)
 addEventListener('resize',place);refresh();heavens().then(refresh,()=>{})
 if(came?.dataset?.feature==='sky'&&came.matches(':focus-visible'))el.querySelector('button')?.focus()
 return ()=>{
   turning++;off();clearInterval(timer);removeEventListener('resize',place)
   const inside=el.contains(document.activeElement)
   el.remove()
   if(inside)(came?.isConnected?came:document.getElementById('worldTools'))?.focus?.({preventScroll:true})
 }
}
// A sentence about the sky (docs/ask.md): "show me the northern lights", "where is Jupiter?".
// Returns what was done or seen, or nothing when it is about something else.
const said=[['aurora',/\b(northern|southern|polar) lights?\b|\baurora/],['meteors',/\bshooting stars?\b|\bmeteors?\b|\bfalling stars?\b/],['rainbow',/\brainbow/],
 ['halo',/\bhalo\b|\bring around the sun\b|\bsun ?dogs?\b/],['blue',/\bblue hour\b/],['moon',/\bfull moon\b/],['stars',/\bmilky way\b|\bstars\b|\bstarry\b/]]
const heaven=[[1,/\bclear sk(y|ies)\b|\bno clouds\b|\bcloudless\b/],[2,/\ba few clouds\b/],[5,/\bovercast\b|\bclosed sky\b/],[4,/\bmany clouds\b|\bmore clouds\b/],[3,/\bclouds?\b|\bcloudy\b/]]
export async function say(world,wish){
 const s=world.scene(),text=String(wish?.text??'').toLowerCase()
 if(!hasSky(s))return
 await heavens()
 const [id]=said.find(([,r])=>r.test(text))??[],turnTo=q=>world.change(s=>Object.assign(s,toward(q.az,q.up,q.lens),{optic:0,inspect:undefined}))
 if(id){
   const w=wonders.find(w=>w.id===id),found=w?.find(s)
   if(!found)return `No ${w.name.toLowerCase()} here at this time of the year.`
   const to=wonderOf(world,w,found)
   world.change(s=>Object.assign(s,to))
   return id==='aurora'?'The northern lights of the tenth of May 2024.':`${w.name}, ${found.date??s.date} at ${clock(found.hour??s.hour)}.`
 }
 // By its name: what is up, and what is not.
 const up=present(s).find(q=>text.includes(q.name.toLowerCase().replace(/^the /,'')))
 if(up){turnTo(up);return `${up.name} stands in the ${windOf(up.az)}, ${round(up.up*deg)} degrees up.`}
 const below=known().bodies(s).find(b=>new RegExp('\\b'+b.id+'\\b').test(text))
 if(below)return `${below.id==='moon'||below.id==='sun'?'The ':''}${below.name} is ${below.seen<.03?'below the horizon now':'too faint to be seen now'}.`
 const [i]=heaven.find(([,r])=>r.test(text))??[]
 if(i===undefined)return
 world.change(s=>Object.assign(s,{...dry(s),clouds:covers[i][1]}))
 return i===1?'A clear sky.':i===5?'A closed sky.':'Clouds.'
}
