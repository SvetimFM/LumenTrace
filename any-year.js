// The dial of the years. It turns the year of scene.date and nothing else, and
// dist/years.js makes the town of that year. So a year is in links, undo and
// photographs like the hour. The town is built beside the picture, and the old
// one stays until the new one is ready. Of many wishes only the last one counts.
import {FIRST,LAST,NOW,yearOf,mapOf,newsOf} from './years.js?v=0e2865b371bb'
import {places} from './places.js?v=0e2865b371bb'
import {warm,whatIs} from './stream.js?v=0e2865b371bb'
import {sunlight} from './mapdata.js?v=0e2865b371bb'
import {months,seasonOn} from './calendar.js?v=0e2865b371bb'
import {paths,pathOf,seaLine} from './years-ahead.js?v=0e2865b371bb'
import {cultureAt} from './cultures.js?v=0e2865b371bb'
import {countryOf} from './things.js?v=0e2865b371bb'
import {thingIn} from './bygone-things.js?v=0e2865b371bb'
import {fleetOf,fleetAt} from './fleets.js?v=0e2865b371bb'
import {basisOf} from './gazetteer.js?v=0e2865b371bb'
import {pair} from './then-now.js?v=0e2865b371bb'
const {min,max,round,abs}=Math
const clamp=y=>min(LAST,max(FIRST,round(y)))
// The town is mapped, and somebody stands in it.
export const offered=world=>{const s=world.scene();return s?.type===6&&!s.inspect&&!s.field&&!s.home&&places.get(s.key)?.version>=2}
// The same day of another year, or of another month. The 29th of February is not in every year.
export function dated(date,year,month=+date.slice(5,7)){
 const last=new Date(Date.UTC(year,month,0)).getUTCDate()
 return [year,String(month).padStart(2,'0'),String(min(+date.slice(8,10),last)).padStart(2,'0')].join('-')
}
// What one would notice first in the streets of a year.
const light={gas:'gaslight',mantle:'gaslight',arc:'arc lamps',bulb:'electric lamps',mercury:'pale mercury lamps',sodium:'orange street lamps'}
export function marks(g){
 if(!(g?.year<NOW)||!g.buildings.length)return ''
 const culture=cultureAt(g.lat,g.lon),fleet=fleetAt(fleetOf(culture,g.year)),said=[light[thingIn('lamp',{},countryOf(culture),g.year,culture.name)?.split('@')[1]]]
 const horses=(fleet?.kinds??[]).reduce((n,[{row},w])=>n+(row?.voice==='hooves'?w:0),0)
 if(g.roads.length&&horses>.03)said.push(horses>.35?'horses in the streets':'the last horse carts')
 if(g.rails?.some(q=>q[2]?.assumed&&q[0]==='tram'))said.push('streetcars')
 if(g.rails?.some(q=>q[2]?.assumed&&q[2].top))said.push('the elevated railway')
 const text=said.filter(Boolean).join(', ')
 return text&&text[0].toUpperCase()+text.slice(1)+'. '
}
// What was new in the streets that year, by the names of today.
export function fresh(g){
 const said=g?.year<=NOW&&newsOf(g).get(g.year)
 if(!said)return ''
 const names=said.slice(0,2).map(q=>q.name),more=said.length-names.length
 return 'Just built: '+(more?names.join(', ')+` and ${more} more`:names.join(' and '))+(g.year<1990&&said.slice(0,2).some(q=>!q.famous)?` (today's name${said.length>1?'s':''})`:'')+'. '
}
// What the town of a year is made of, in one line.
export function tally(g){
 const {stood,of}=g?.tally??{},year=g?.year??NOW
 if(year>NOW)return `Nobody knows. ${seaLine(year,g.path)}, says the IPCC`+(g.planted?`. ${g.planted} more trees`:'')
 if(!of)return year===NOW?'The town as it is mapped today':'The town of today'
 // A town that nobody has founded yet: Seattle in 1850.
 if(!stood&&!g.buildings.length)return 'Nobody has built a town here yet'
 return `${stood===of?'All':stood} of ${of} houses stood already`+(stood<of?', what was here before is assumed':'')
}
// A house that somebody tapped: since when it stands there, and the year to go to for
// what was there before it. For one of the past, the year in which the next one came.
export function lifeOf(place,year){
 const built=place?.kind==='building'&&place.lines.find(q=>q.what==='Built')
 if(!built||!place.born)return null
 const to=place.until??(place.born>FIRST?place.born-1:null)
 return {text:`${place.title}, built ${built.value}`+(basisOf(built.known)[1]==='assumed'?', assumed':''),to:to!==null&&to<=NOW&&to!==year?to:null,say:place.until?'What came after':'What was here before'}
}
const word=year=>year===NOW?'Today':year<NOW?`${NOW-year} years ago`:`in ${year-NOW} years`
const seconds=20
// What a sentence can ask of the dial: a year, what stood here in one, a century or two
// years side by side. dist/ask-do.js brings it here and shows what comes back.
let dial=null
const span=(text,year)=>year??+(text.match(/\b(1[89]\d\d|20\d\d|2100)\b/)?.[0]??NaN)
export async function say(world,{text='',verb,year}){
 const play=/\b(century|play)\b/i.test(text),beside=/\b(compare|side by side|then and now)\b/i.test(text),asks=verb==='tell'
 year=span(text,year)
 if(!play&&!beside&&!asks&&Number.isNaN(year))return
 if(!offered(world))return 'The years turn in the streets of a town. Go into one first.'
 if(year<FIRST||year>LAST)return `The dial goes from ${FIRST} to ${LAST}.`
 if(play||beside){
   if(!dial){await world.feature?.('time',true);if(!dial)return}
   if(play){dial.play();return `A century in ${seconds} seconds.`}
   return dial.beside(Number.isNaN(year)?undefined:year)?'Then on the left, now on the right. Drag the line.':true
 }
 const s=world.scene(),now=yearOf(s.date)
 // Without a year: what was here before the time that one sees.
 if(Number.isNaN(year))year=now>1900?1900:FIRST
 const next={...s,date:dated(s.date,year)}
 if(next.sunMode!==6)sunlight(next)
 await warm(next)
 if(asks)return `In ${year}: ${marks(mapOf(next))}${tally(mapOf(next))}.`
 if(world.scene().key!==s.key)return
 if(year!==now)world.change(q=>{q.date=next.date;if(q.sunMode!==6)sunlight(q)})
 // The dial comes with it, so that one sees where to go on from here.
 if(!dial)await world.feature?.('time',true)
 return `${year}. ${marks(mapOf(next))}${tally(mapOf(next))}.`
}

export function start(world){
 if(!offered(world))throw Error('go out into a street first')
 const layer=world.layer('years'),undo=[]
 if(!document.getElementById('yearsStyle'))document.head.append(Object.assign(document.createElement('link'),{id:'yearsStyle',rel:'stylesheet',href:new URL('./any-year.css?v=0e2865b371bb',import.meta.url)}))
 layer.innerHTML=`<div class="yearDesk" role="group" aria-label="Year and season">
  <div class="yearHead"><strong></strong><span class="yearWord"></span><span class="yearKeys"><button type="button" data-do="play" title="A century in ${seconds} seconds"></button><button type="button" data-do="pair" aria-pressed="false" title="This year and another, side by side">Compare</button><button type="button" data-do="today">Today</button><button type="button" data-do="close" aria-label="Close" title="Close · 4">×</button></span></div>
  <div class="yearTape" role="slider" tabindex="0" aria-label="Year" aria-valuemin="${FIRST}" aria-valuemax="${LAST}"><div class="yearScale"></div><i></i></div>
  <div class="yearMonths" role="group" aria-label="Month">${months.map((m,i)=>`<button type="button" data-month="${i+1}" aria-label="${m}"><span>${m}</span></button>`).join('')}</div>
  <div class="yearPaths" role="group" aria-label="How it goes on" hidden>${Object.entries(paths).map(([id,q])=>`<button type="button" data-path="${id}" title="${q.id}">${q.name}</button>`).join('')}</div>
  <div class="yearHouse" hidden><span></span><button type="button" data-do="house"></button></div>
  <p role="status"></p></div>`
 const desk=layer.firstElementChild,big=desk.querySelector('strong'),said=desk.querySelector('.yearWord'),tape=desk.querySelector('.yearTape'),scale=desk.querySelector('.yearScale'),note=desk.querySelector('p')
 const key=Object.fromEntries([...desk.querySelectorAll('[data-do]')].map(b=>[b.dataset.do,b])),strip=[...desk.querySelectorAll('[data-month]')],ways=[...desk.querySelectorAll('[data-path]')]
 // One mark for a year. A longer one and its number for each decade.
 const step=7
 scale.style.width=(LAST-FIRST)*step+'px'
 for(let y=FIRST;y<=LAST;y+=10)scale.append(Object.assign(document.createElement('b'),{textContent:y%20?'':y,style:`left:${(y-FIRST)*step}px`}))
 scale.append(Object.assign(document.createElement('u'),{style:`left:${(NOW-FIRST)*step}px`}))
 // A dot for each year that brought something with a name.
 for(const y of newsOf(mapOf(world.scene())).keys())scale.append(Object.assign(document.createElement('s'),{style:`left:${(y-FIRST)*step}px`}))
 let date=world.scene().date,ahead=pathOf(world.scene()),busy=false,over=false,apart=true,run=0,resting
 const year=()=>yearOf(date),same=()=>{const s=world.scene();return s.date===date&&(year()<=NOW||pathOf(s)===ahead)}
 function draw(){
   const y=year()
   big.textContent=y;said.textContent=word(y)
   tape.setAttribute('aria-valuenow',y);tape.setAttribute('aria-valuetext',y+', '+word(y))
   scale.style.transform=`translateX(${-(y-FIRST)*step}px)`
   for(const [i,b] of strip.entries())b.setAttribute('aria-pressed',String(i+1===+date.slice(5,7)))
   key.today.disabled=y===NOW
   ways[0].parentNode.hidden=y<=NOW
   for(const b of ways)b.setAttribute('aria-pressed',String(b.dataset.path===ahead))
   key.play.innerHTML=run?'Stop':'Play<span> a century</span>'
 }
 function explain(){
   const s=world.scene()
   const g=mapOf(s)
   note.textContent=fresh(g)+marks(g)+tally(g)+' · '+seasonOn(s.date,s.lat,s.lon)
 }
 async function settle(){
   if(busy)return
   busy=true
   try{
     while(!over&&!same()){
       const want=date,way=ahead,before=world.scene(),next={...before,date:want,ahead:way}
       desk.setAttribute('aria-busy','true')
       if(next.sunMode!==6)sunlight(next)
       await warm(next)
       if(over)return
       const now=world.scene()
       if(now.key!==before.key){date=now.date;break}
       world.change(s=>{s.date=want;if(way==='middle')delete s.ahead;else s.ahead=way;if(s.sunMode!==6)sunlight(s)},!apart)
       apart=false;explain()
     }
   }catch(error){date=world.scene().date;ahead=pathOf(world.scene());halt();world.tell('This year could not be built · '+error.message)}
   finally{busy=false;if(!over){desk.removeAttribute('aria-busy');draw()}}
 }
 // All turns of the dial until it rests are one step for undo.
 function turn(to,way=ahead){
   if(to===date&&way===ahead)return
   date=to;ahead=way;told(null);draw();settle()
   clearTimeout(resting);resting=setTimeout(()=>{if(!run)apart=true},1500)
 }
 const go=y=>turn(dated(date,clamp(y)))
 // Tap a house and the dial knows its years. The tap goes on to the camera, which
 // focuses there as always.
 const row=desk.querySelector('.yearHouse');let asked=0
 function told(life){
   row.hidden=!life
   if(!life)return
   row.firstElementChild.textContent=life.text
   key.house.hidden=life.to===null;key.house.textContent=life.say;key.house.title=String(life.to)
   key.house.onclick=()=>{halt();told(null);go(life.to)}
 }
 async function about({hit,scene}){
   if(busy)return
   const mine=++asked,place=await whatIs(scene,hit).catch(()=>null)
   if(!over&&mine===asked&&!busy&&world.scene().date===scene.date)told(lifeOf(place,yearOf(scene.date)))
 }
 // Then and now. From another year the other side is today, from today the year that was
 // looked at last.
 const film=()=>{const card=document.getElementById('liveGPU');return card?.hidden===false?card:document.getElementById('screen')}
 const two=pair(layer,film);let other=1900
 function beside(to){
   halt()
   if(to!==undefined||!two.drop()){
     if(busy||!two.hold(world.scene())){world.tell('One moment, the picture is not ready yet');return false}
     const y=year()
     if(y!==NOW)other=y
     go(to??(y===NOW?other:NOW))
   }
   key.pair.setAttribute('aria-pressed',String(!!two.held()))
   return !!two.held()
 }
 function watch(){
   const s=world.scene()
   if(!two.fits(s)){two.drop();key.pair.setAttribute('aria-pressed','false')}
   if(!busy)two.look(s)
   two.say(s.date)
 }
 function halt(){if(run){run=0;apart=true;draw()}}
 function play(){
   if(run){halt();return}
   // On from an early year, otherwise the last hundred years and more.
   const from=year()<=NOW-60?year():1900,mine=run=performance.now(),length=1000*seconds*min(1,(NOW-from)/100)
   apart=true
   const tick=()=>{
     if(over||run!==mine)return
     const t=min(1,(performance.now()-mine)/length)
     go(from+(NOW-from)*t)
     if(t===1){halt();return}
     setTimeout(tick,120)
   }
   go(from);tick()
 }
 key.play.onclick=play
 key.pair.onclick=()=>beside()
 key.today.onclick=()=>{halt();go(NOW)}
 key.close.onclick=()=>world.close('time')
 for(const b of ways)b.onclick=()=>{halt();turn(date,b.dataset.path)}
 for(const b of strip)b.onclick=()=>{halt();turn(dated(date,year(),+b.dataset.month))}
 tape.onkeydown=e=>{
   const by={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10}[e.key]
   const to=e.key==='Home'?FIRST:e.key==='End'?LAST:by&&year()+by*(e.shiftKey?10:1)
   if(to===undefined)return
   e.preventDefault();e.stopPropagation();halt();go(to)
 }
 // The tape follows the finger, a tap goes to the year under it.
 let hold=null
 tape.onpointerdown=e=>{halt();hold={x:e.clientX,from:year(),far:0};tape.setPointerCapture(e.pointerId);tape.focus({preventScroll:true})}
 tape.onpointermove=e=>{if(!hold)return;const by=e.clientX-hold.x;hold.far=max(hold.far,abs(by));if(hold.far>4)go(hold.from-by/step)}
 tape.onpointerup=e=>{
   if(hold&&hold.far<=4){const r=tape.getBoundingClientRect();go(hold.from+(e.clientX-r.left-r.width/2)/step)}
   hold=null
 }
 tape.onpointercancel=()=>{hold=null}
 let rolled=0
 const wheel=e=>{e.preventDefault();e.stopPropagation();halt();rolled+=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY;const by=Math.trunc(rolled/12);if(by){rolled-=12*by;go(year()+by)}}
 tape.addEventListener('wheel',wheel,{passive:false})
 // Undo, a link or a walk to another town can change the year as well.
 const follow=()=>{
   if(busy||hold||run)return
   if(!offered(world)){world.close('time');return}
   if(!same()){date=world.scene().date;ahead=pathOf(world.scene());draw()}
   explain()
 }
 undo.push(world.on('tap',said=>{about(said)}),world.on('shown',()=>{watch();follow()}),world.on('scene',()=>{halt();follow()}))
 draw();explain()
 dial={beside,play:()=>{if(!run)play()}}
 return ()=>{over=true;dial=null;run=0;clearTimeout(resting);for(const off of undo)off();two.end();layer.remove()}
}
