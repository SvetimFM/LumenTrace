// The weather in the hand: its kinds as pictures, the one that is there right now, and the
// one of the day somebody was born. A strip at the foot of the picture and no dialog, so
// that the sky changes before one's eyes. What the weather is and does: dist/weather.js.
// Where a real one comes from: dist/weather-now.js, and only after a press on a button.
import {skies,conditions,turned,said,hasWeather} from './weather.js?v=21db25e10399'
import {fetchWeather,nowAt,dayOf,dayWords,dayName,firstDay,credit,unreachable} from './weather-now.js?v=21db25e10399'
import {sunAt} from './stage.js?v=21db25e10399'
import {sunlight} from './mapdata.js?v=21db25e10399'

const RECORD=skies.indexOf('Record'),cloud='<path d="M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 8.1 3.5 3.5 0 0 1 17 15Z"/>'
const draw=body=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const wet='<g stroke="#74b9ff">',sun='<g stroke="#ffc45e">'
const kinds=[
 ['Off','Clear',sun+'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/></g>'],
 ['Mist','Mist',sun+'<path d="M7.5 11a4.5 4.5 0 0 1 9 0M12 2.5v2M4.8 5.8l1.4 1.4M19.2 5.8l-1.4 1.4"/></g><path d="M3 14.5h18M6 18h12"/>'],
 ['Fog','Fog','<path d="M4 6.5h12M8 10.2h13M3 13.9h14M7 17.6h12"/>'],
 ['Showers','Showers',sun+'<path d="M14.5 6.2a3.6 3.6 0 0 1 5.3 4.3M17.5 1.8v1.4M21.8 4.2l-1.1 1"/></g><path d="M6.5 16a3.5 3.5 0 0 1-.4-6.97 4.8 4.8 0 0 1 9.3.9A3 3 0 0 1 15.5 16Z"/>'+wet+'<path d="m8 19-.7 1.9M13 19l-.7 1.9"/></g>'],
 ['Rain','Rain',cloud+wet+'<path d="m8 18-1.1 3M12.5 18l-1.1 3M17 18l-1.1 3"/></g>'],
 ['Storm','Storm',cloud+'<path stroke="#ffd34d" d="M13 13.5 10.5 18h3.5l-2 4"/>'+wet+'<path d="m6.8 18-.9 2.5M18 18l-.9 2.5"/></g>'],
 ['Snow','Snow',cloud+'<path stroke="#fff" stroke-width="2.2" d="M7.5 18.5v.01M12 18v.01M16.5 18.5v.01M9.8 21.5v.01M14.3 21.5v.01"/>']
].map(([sky,name,body])=>({mode:skies.indexOf(sky),name,icon:draw(body)}))
const clockText=h=>{const m=Math.min(1439,Math.round(h*60));return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}

// The colour of the air behind an hour, by the height of the sun in degrees.
const lights=[[-14,[15,19,38]],[-6,[42,48,86]],[-1,[150,92,92]],[5,[178,140,116]],[14,[96,136,178]],[90,[92,142,192]]]
export function skyColour(alt){
 const k=Math.max(1,lights.findIndex(([a])=>alt<=a)),[a,from]=lights[k-1],[b,to]=lights[k],t=Math.min(1,Math.max(0,(alt-a)/(b-a)))
 return 'rgb('+from.map((v,i)=>Math.round(v+(to[i]-v)*t)).join()+')'
}
// The picture of a day: 24 hours wide, 66 high.
export function ribbon(day,place){
 const H=66,n=v=>+v.toFixed(2),low=Math.min(...day.temp),high=Math.max(...day.temp)
 const warm=t=>47-23*(high-low<.5?.5:(t-low)/(high-low)),tall=v=>v<.05?0:Math.min(40,4+11*Math.sqrt(v))
 const sky=Array.from({length:25},(_,h)=>{const s={...place,hour:h};sunlight(s);return `<stop offset="${n(h/24)}" stop-color="${skyColour(s.alt*180/Math.PI)}"/>`}).join('')
 const over=day.cloud.map((c,h)=>`<rect x="${h}" width="1.02" height="${H}" fill="#8f949d" opacity="${n(.62*c*c)}"/><rect x="${h}" width="1.02" height="${n(3+13*c)}" fill="#e9ecf2" opacity="${n(.12+.5*c)}"/>`).join('')
 const fell=day.rain.map((r,h)=>{
   const s=day.snow[h],whole=tall(r+s),white=whole*(s/(r+s||1))
   return whole?`<rect x="${h+.1}" y="${n(H-whole)}" width=".8" height="${n(white)}" fill="#fff"/><rect x="${h+.1}" y="${n(H-whole+white)}" width=".8" height="${n(whole-white)}" fill="#4aa3ff"/>`:''
 }).join('')
 const flash=day.code.map((c,h)=>c>=95?`<path d="M${h+.6} 16 ${h+.3} 26h.4L${h+.4} 36" fill="none" stroke="#ffd34d" stroke-width="2" vector-effect="non-scaling-stroke"/>`:'').join('')
 const line=day.temp.map((t,h)=>`${h+.5} ${n(warm(t))}`).join('L')
 const at=t=>{const h=day.temp.indexOf(t);return {x:Math.min(97,Math.max(3,(h+.5)/.24)),y:warm(t),text:String(Math.round(t)).replace('-','−')+'°'}}
 return {svg:`<svg aria-hidden="true" viewBox="0 0 24 ${H}" preserveAspectRatio="none"><defs><linearGradient id="wxLight">${sky}</linearGradient></defs><rect width="24" height="${H}" fill="url(#wxLight)"/>${over}${fell}${flash}<path d="M${line}" fill="none" stroke="#ffd9a8" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`,
   high:at(high),low:at(low)}
}
// The hour of a day that shows best what it was: the one in which most fell, by daylight.
export function tellingHour(day,hour){
 let best=-1,most=.1
 for(let h=8;h<17;h++)if(day.rain[h]+3*day.snow[h]>most){most=day.rain[h]+3*day.snow[h];best=h}
 return best<0?hour:best+.5
}

export {say} from './weather-said.js?v=21db25e10399'
export async function start(world,given,end=()=>world.leave?world.leave('weather'):document.querySelector('[data-feature=weather]')?.click()){
 if(!document.getElementById('weatherStyle')){
   const link=Object.assign(document.createElement('link'),{rel:'stylesheet',id:'weatherStyle',href:new URL('./weather-panel.css?v=21db25e10399',import.meta.url).href})
   await new Promise(done=>{link.onload=link.onerror=done;document.head.append(link)})
 }
 const el=document.createElement('section'),came=document.activeElement
 el.id='weatherPanel';el.tabIndex=-1;el.setAttribute('aria-label','Weather')
 el.innerHTML=`<header><strong id="wxSaid"></strong><button type="button" id="wxClose" aria-label="Close weather" title="Close (3)">${icon('close')}</button></header>
  <div class="wxChoice"><div class="wxKinds" role="group" aria-label="Kinds of weather">${kinds.map(k=>`<button type="button" data-mode="${k.mode}">${k.icon}<span>${k.name}</span></button>`).join('')}</div>
  <div class="wxReal" role="group" aria-label="Real weather"><button type="button" id="wxNow" title="The weather that is there right now">${icon('pin')}Now</button><button type="button" id="wxOpen" aria-expanded="false" aria-controls="wxBorn">${icon('time')}The day you were born</button></div></div>
  <form id="wxBorn" hidden><label for="wxDate">When were you born?</label><input type="date" id="wxDate" required min="${firstDay}" autocomplete="off"><button>Show me</button>
  <p>Only the day and the place, to about 10 km, go to Open-Meteo. We keep nothing. A link that you share shows the day.</p></form>
  <label class="wxStrength"><span>Light</span><input type="range" id="wxStrength" min="0.1" max="1" step="0.05" aria-label="Strength"><span>Heavy</span></label>
  <div class="wxDay" hidden><div class="wxSky"><span id="wxPicture"></span><b id="wxHigh"></b><b id="wxLow"></b><i><span></span></i><input type="range" id="wxHour" min="0" max="23.75" step="0.25" aria-label="Hour of the day"></div>
  <div class="wxHours" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>
  <p id="wxNote" role="status" hidden></p><small id="wxCredit" hidden>Weather data: <a href="${credit.link}" target="_blank" rel="noopener noreferrer">${credit.name}</a>, ${credit.licence}</small>`
 document.body.append(el)
 const $=id=>el.querySelector('#'+id),show=(node,on)=>{node.hidden=!on}
 let asking=null,sentence='',seen='',painted='',held=null

 // One press is one step back in Undo, and the street goes on if it was going.
 function apply(patch){
   const going=world.playing()
   try{world.change(s=>Object.assign(s,patch(s)))}catch(error){world.tell(error.message);return false}
   if(going)world.play(true)
   refresh();return true
 }
 // While a finger drags, the scene follows at once. Only where it comes to rest is an edit.
 function drag(patch){
   const s=world.scene()
   if(held?.scene!==s)held={scene:s,base:{...s},keys:new Set}
   const now=patch({...held.base})
   for(const k in now)held.keys.add(k)
   Object.assign(s,now);world.redraw(true);refresh()
 }
 function rest(patch){
   if(held?.scene===world.scene())for(const k of held.keys)if(k in held.base)held.scene[k]=held.base[k];else delete held.scene[k]
   held=null;apply(patch)
 }
 const atHour=hour=>s=>{const c={...s,hour};sunAt(c,0);const {az,alt,sunMode,zone,offset}=c;return {hour,az,alt,sunMode,zone,offset}}
 const strong=weatherStrength=>s=>turned(s,{weatherStrength})
 const stop=()=>{asking?.abort();asking=null;for(const b of el.querySelectorAll('[aria-busy]'))b.removeAttribute('aria-busy')}

 async function real(button,date,finish){
   stop()
   const s=world.scene(),{lat,lon,key,name}=s,mine=asking=new AbortController,today=nowAt(lat,lon).date
   button.setAttribute('aria-busy','true');sentence='Asking the weather service…';refresh()
   try{
     const record=await fetchWeather({lat,lon,date:date??today,today,signal:mine.signal})
     if(asking!==mine)return
     stop()
     const now=world.scene()
     if(now.key!==key||now.lat!==lat||now.lon!==lon){sentence='';return refresh()}
     const day=date??today,hour=date?tellingHour(dayOf(record,day),now.hour):nowAt(lat,lon).hour
     sentence=''
     if(apply(s=>{const c={...s,date:day};return {...turned(s,{forecast:RECORD,record}),warmer:undefined,date:day,...atHour(hour)(c)}}))finish(day,name)
   }catch(error){
     if(asking!==mine)return
     stop();sentence=error.kind?error.message:unreachable
     if(!error.kind)console.warn('Weather',error)
   }
   refresh()
 }
 // What is known of the day, said once and again whenever the scene shows it.
 const words=s=>{
   const day=dayOf(s.record,s.date),name=s.privatePin?'':s.name
   if(!day)return `This is the weather of ${dayName(new Date(Date.parse(s.record.from)+2*864e5).toISOString().slice(0,10))}.`
   const now=nowAt(s.lat,s.lon)
   if(now.date===s.date&&Math.abs(now.hour-s.hour)<.3)return `This is ${name||'the place'} right now, at ${clockText(now.hour)}.`
   return dayWords(s.record,s.date,name,{lying:conditions({...s,hour:0,time:0}).lying})
 }
 function refresh(){
   place()
   const s=world.scene()
   if(!hasWeather(s))return
   const mode=s.forecast??0,recorded=mode===RECORD&&!!s.record,level=s.weatherStrength??.8,text=said(s),hour=s.hour
   const sign=[mode,level,text,hour,s.date,s.name,sentence,!!asking].join('|')+(recorded?s.record.from+s.record.temp:'')
   if(sign===seen)return
   seen=sign
   $('wxSaid').textContent=text
   for(const b of el.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(+b.dataset.mode===mode))
   const now=nowAt(s.lat,s.lon)
   $('wxNow').setAttribute('aria-pressed',String(recorded&&now.date===s.date&&Math.abs(now.hour-hour)<.3))
   $('wxStrength').value=level;$('wxStrength').setAttribute('aria-valuetext',text)
   show(el.querySelector('.wxStrength'),mode&&!recorded)
   const day=recorded&&dayOf(s.record,s.date)
   show(el.querySelector('.wxDay'),!!day)
   if(day){
     const id=s.record.from+s.date+s.lat+s.lon+s.record.temp
     if(id!==painted){
       const r=ribbon(day,{lat:s.lat,lon:s.lon,date:s.date})
       painted=id;$('wxPicture').innerHTML=r.svg
       for(const [b,l,dy] of [[$('wxHigh'),r.high,-17],[$('wxLow'),r.low,3]]){b.textContent=l.text;b.style.left=l.x+'%';b.style.top=l.y+dy+'px'}
     }
     $('wxHour').value=hour;$('wxHour').setAttribute('aria-valuetext',clockText(hour)+', '+text)
     const mark=el.querySelector('.wxSky i'),x=hour/24
     mark.style.left=100*x+'%';mark.firstChild.textContent=clockText(hour);mark.style.setProperty('--lean',-100*Math.min(.96,Math.max(.04,x))+'%')
   }
   const note=sentence||(recorded?words(s):'')
   if($('wxNote').textContent!==note)$('wxNote').textContent=note
   show($('wxNote'),!!note);show($('wxCredit'),recorded)
 }
 // At the foot of the picture. In the calm view (dist/front.js) over its field, on a phone
 // over the dials of the camera, which nobody needs while choosing a sky.
 function place(){
   const gate=document.getElementById('gate').getBoundingClientRect(),dock=document.getElementById('frontDock')?.getBoundingClientRect()
   const foot=dock?.height?innerHeight-dock.top+10:innerWidth<=600?8:Math.max(12,innerHeight-Math.min(gate.bottom,innerHeight)+12)
   el.style.setProperty('--wx-foot',`max(${Math.round(foot)}px,env(safe-area-inset-bottom))`)
   if(innerWidth>600&&gate.width)el.style.setProperty('--wx-middle',Math.round(gate.left+gate.width/2)+'px')
   else el.style.removeProperty('--wx-middle')
 }

 for(const b of el.querySelectorAll('[data-mode]'))b.onclick=()=>{
   stop();sentence=''
   apply(s=>({...turned(s,{forecast:+b.dataset.mode,weatherStrength:s.weatherStrength??.6}),record:undefined,warmer:undefined}))
 }
 $('wxStrength').oninput=e=>drag(strong(+e.target.value))
 $('wxStrength').onchange=e=>rest(strong(+e.target.value))
 $('wxHour').oninput=e=>drag(atHour(+e.target.value))
 $('wxHour').onchange=e=>rest(atHour(+e.target.value))
 const open=on=>{show($('wxBorn'),on);$('wxOpen').setAttribute('aria-expanded',String(on))}
 $('wxNow').onclick=()=>{open(false);real($('wxNow'),null,()=>{})}
 $('wxOpen').onclick=()=>{
   open($('wxBorn').hidden)
   const {lat,lon}=world.scene()
   $('wxDate').max=nowAt(lat,lon).date
   if(!$('wxBorn').hidden)$('wxDate').focus()
 }
 $('wxBorn').onsubmit=e=>{
   e.preventDefault()
   const date=$('wxDate').value
   if(date)real($('wxOpen'),date,()=>{open(false);$('wxDate').value='';if(el.contains(document.activeElement)||document.activeElement===document.body)$('wxHour').focus()})
 }
 $('wxClose').onclick=()=>end()
 // The keys of the camera sleep while somebody writes or turns a dial here.
 el.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return $('wxBorn').hidden?end():(open(false),$('wxOpen').focus())}
   if(e.target.matches('input'))e.stopPropagation()
 }
 const gone=[world.on('scene',s=>{stop();sentence='';hasWeather(s)?refresh():end()})]
 // Undo, a sentence and the hour of the sun change the weather too.
 const timer=setInterval(refresh,400)
 addEventListener('resize',place)
 refresh()
 // Whoever came with the keyboard goes on with it here.
 const keyed=came?.dataset?.feature==='weather'&&came.matches(':focus-visible')
 if(keyed)el.querySelector('[aria-pressed=true]')?.focus()
 return ()=>{
   stop();clearInterval(timer);removeEventListener('resize',place)
   for(const off of gone)off()
   const inside=el.contains(document.activeElement)
   el.remove()
   if(inside)(came?.isConnected?came:document.getElementById('worldTools'))?.focus?.({preventScroll:true})
 }
}
