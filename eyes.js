// Other ways to see (key I). The street stays the same and so does the camera: what changes
// is what of a surface counts, its warmth or its light beyond red. The choice is a word of
// the scene (scene.eyes), so undo, a photograph, the tab and a shared link keep it.
//
// This module is the dial: names that people know, one line that says what is seen and why,
// the scale of the colours, and a thermometer that points at a place in the picture. How warm
// things are is worked out in dist/heat.js, how it is shown in dist/eyes-film.js.
import {canSee,filmWay,heatColour,longest,palettes,seeWith} from './eyes-film.js?v=21db25e10399'
import {airAt,degrees,flashAt,heatOf,heatSpan,lightWay,surfaceRise} from './heat.js?v=21db25e10399'
import {bat,soundLoss,soundSpeed} from './waves.js?v=21db25e10399'
import {conditions} from './weather.js?v=21db25e10399'

// Fahrenheit where people read it.
const american=()=>/^en-(US|LR|KY|BS|BZ)|^es-(US|PR)/.test(globalThis.navigator?.language||'')
export const warmth=(t,us=american(),digits=0)=>(us?t*1.8+32:t).toFixed(digits).replace(/^-0(\.0+)?$/,'0$1').replace('-','−')+(us?' °F':' °C')
const asphalt={share:.9,store:1200,eps:.94}
export function heatLine(s,us=american()){
 const w=heatOf(s),air=airAt(s),say=t=>warmth(t,us),high=Math.max(0,Math.sin(s.alt??.6)),wet=(conditions(s).wet||0)>.3
 const shade=air+surfaceRise(w,asphalt),sun=air+surfaceRise(w,{...asphalt,lit:high})
 if(wet)return `Everything glows by its warmth. The rain has cooled the street to about the air, ${say(air)}, and people stand out.`
 if(high>.08&&sun>shade+3)return `Everything glows by its warmth. Air ${say(air)}, asphalt in the sun ${say(sun)}, in the shade ${say(shade)}. Glass mirrors the cold sky.`
 const why=shade>air+1.5?'it still gives back the heat of the day':shade<air-1.5?'the cold sky draws the heat out of it':'about the same'
 return `Everything glows by its warmth. Air ${say(air)}, asphalt ${say(shade)}: ${why}. Glass mirrors the cold sky.`
}
// A flower or an insect in front of the lens.
const small=s=>s.type===7||s.type===9
export const ways=[
 {way:0,name:'Eyes',line:()=>'What your eyes see.'},
 {way:1,name:'Heat',line:heatLine},
 {way:2,name:'Infrared',line:s=>small(s)?'Light just beyond red. Leaves and petals keep almost nothing of it, so the whole plant shines.':Math.sin(s.alt??1)>.03?
   'Light just beyond red. Leaves throw nearly all of it back and turn white. The blue sky has almost none and turns black.':
   'Light just beyond red. Lamps are made for eyes and give little of it, so the night is darker than it looks.',films:['As colour film','In black and white']},
 {way:3,name:'Bee',line:s=>s.type===7?'What a bee sees and we do not: the outer half of the petals shines in ultraviolet, and the dark ring shows where the honey is. The ring is drawn like that of a sunflower.':s.eyesPalette?'Ultraviolet alone, as a camera takes it. Leaves, paint and glass are dark in it. Snow, metal and many petals are not.':
   'What a bee sees: green, blue and ultraviolet, moved into colours for you. Petals carry signs that only it can read.',films:['Ultraviolet alone','With the colours of a bee']},
 {way:4,name:'Flash',line:()=>'Light on its way. A flash goes off, and the clock stands almost still. Tap where it should start.'},
 {way:5,name:'X-ray',line:s=>small(s)?'Rays as soft as a flower needs them. The more water lies in their way, the darker, so you see every petal through all the others.':s.eyesPalette?'What is dense is white. The rays go through houses, cars and people, and only the ground stops them.':
   'Rays that go through houses, cars and people. Orange is wood and flesh, green is stone and glass, blue is metal. The darker, the more of it.',films:['Black and white, as at the doctor','Colours of an airport scanner']},
 {way:6,name:'Night vision',line:s=>s.type===6&&Math.sin(s.alt??1)>0?'A tube that makes every spark of light visible. By day it has far too much. Turn the clock to the night.':
   'A tube that makes every spark of light visible. The grain is real: light comes in single grains, and here there are few.',films:['White screen','Green screen']},
 {way:7,name:'Dog',line:()=>'A dog has no word for red: red and green look alike to it. It sees blue and yellow, a quarter as sharply as you, and at night better.'},
 {way:8,name:'Bat',line:s=>`What a call too high for our ears brings back. Near is warm, far is blue. Leaves and people answer from every side, a smooth wall only where it faces you. Of each metre the air swallows ${soundLoss(bat,airAt(s)).toFixed(1)} decibels, so the far side of a square is silent.`},
 {way:9,name:'Radio',line:()=>'Wifi from the homes is blue, the phones in people’s pockets are orange. One step of colour is ten decibels. The rings come from the ground, which throws the waves back. Where the routers stand is invented.'},
 {way:10,name:'Polarised',line:()=>'Light swings, and here its colour says in which direction. Grey swings every way. The blue sky has most order at a right angle to the sun, and bees steer by it. What glass and water throw back lies flat.'},
 {way:11,name:'Eagle',line:()=>'An eagle sees about twice as finely as you. Here is the same picture twice as near: so much it can tell apart from where you stand.'}
]
// The temperature behind a colour of the picture: the nearest of the scale. Null at its ends,
// where the colour only says "at least" or "at most".
const tables=new Map()
export function readColour(rgb,palette=0){
 let table=tables.get(palette)
 if(!table)tables.set(palette,table=Array.from({length:513},(_,i)=>heatColour(i/512,palette).map(v=>255*Math.min(1,Math.max(0,v)))))
 let best=1e9,at=0
 table.forEach((c,i)=>{const far=(c[0]-rgb[0])**2+(c[1]-rgb[1])**2+(c[2]-rgb[2])**2;if(far<best){best=far;at=i}})
 return at/512
}
const css=`#eyes{position:absolute;inset:0;pointer-events:none;z-index:4;color:#f6f6f6;font-size:13px}
#eyes .eyesDial{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);width:min(94%,840px);box-sizing:border-box;padding:10px 12px;border:1px solid #fff2;border-radius:14px;background:#0f1013c4;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);pointer-events:auto}
/* A centred row that is too long loses its left end, so the margins centre it. */
#eyes .chips{padding:0}
#eyes .chips button:first-child{margin-left:auto}
#eyes .chips button:last-child{margin-right:auto}
#eyes .chips button{height:34px}
#eyes p{margin:8px 2px 0;line-height:1.45;color:#dcdce0;text-align:center;text-wrap:balance}
#eyes .eyesScale{display:flex;align-items:center;gap:10px;width:100%;margin-top:9px;padding:3px 2px;font-size:12px;font-variant-numeric:tabular-nums;color:#dcdce0;border-radius:6px}
#eyes .eyesScale[hidden]{display:none}
#eyes .eyesScale i{flex:1;height:9px;border-radius:5px;box-shadow:inset 0 0 0 1px #fff3}
#eyes .eyesClock{display:flex;align-items:center;gap:10px;margin-top:8px;font-variant-numeric:tabular-nums}
#eyes .eyesClock[hidden]{display:none}
#eyes .eyesClock button{min-width:58px;height:30px;border-radius:8px;background:#fff1;color:#ffb48a}
#eyes .eyesClock input{flex:1;min-width:0;accent-color:#ff814b}
#eyes .eyesClock output{min-width:112px;text-align:right;color:#dcdce0}
#eyes .eyesFilm{display:block;margin:6px auto 0;padding:5px 10px;border-radius:7px;font-size:12px;color:#ffb48a}
#eyes .eyesFilm:hover{background:#fff1}
#eyes .eyesFilm[hidden]{display:none}
#eyes .eyesSpot{position:absolute;width:19px;height:19px;margin:-10px 0 0 -10px;border:1.5px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #0008,inset 0 0 0 1px #0008}
#eyes .eyesSpot[hidden]{display:none}
#eyes .eyesSpot b{position:absolute;left:25px;top:-5px;padding:4px 8px;border-radius:7px;background:#0f1013d9;font-weight:560;white-space:nowrap;font-variant-numeric:tabular-nums}
#eyes .eyesSpot.left b{left:auto;right:25px}
@media(max-width:600px){#eyes .eyesDial{bottom:8px;padding:8px 9px}#eyes p{font-size:12px;margin-top:6px}}`

// What people say for it (docs/ask.md). A dog alone is an animal, "like a dog" is a way to see.
const spoken=[[/x-? ?rays?/,5],[/night[- ]vision|night goggles/,6],[/like a bat|bat'?s eyes|echo/,8],[/like a dog|dog'?s eyes/,7],[/like a bee|bee'?s eyes|ultraviolet|\buv\b/,3],
 [/wi-?fi|radio waves/,9],[/polari[sz]/,10],[/like an eagle|eagle'?s eyes|eagle eyes?/,11],[/speed of light|light on its way/,4],[/thermal|\bheat\b(?!\s*-?wave)|temperatures/,1],[/infra-?red/,2],[/normal eyes|my own eyes|human eyes/,0]]
export const wayOf=text=>spoken.find(([say])=>say.test(text.toLowerCase().replaceAll('’',"'")))?.[1]??null
export function say(world,wish){
 let way=wayOf(wish.text)
 if(way===null)return
 if(/\b(off|stop|without|no)\b/i.test(wish.text))way=0
 const s=world.scene(),{name,line}=ways.find(w=>w.way===way)
 if(!canSee(s,way))return name+' does not work here. Try it in a street.'
 if(filmWay(s)!==way)world.change(s=>{turnTo(s,way);return s})
 if(way)world.turn('eyes',true)
 return way?name+'. '+line(world.scene()):line(s)
}
const clocked=way=>way===4||way===8
// Whoever wants less motion gets a moment in the middle of the flash, not its dark beginning.
const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// The scene seen another way, with the film that somebody chose for it.
function turnTo(s,way,palette){
 seeWith(s,way);s.eyesPalette=palette??+(way===5&&small(s));s.eyesTime=clocked(way)&&!calm()?0:undefined
 if(way===4)s.eyesFrom=flashAt(s)
}
let open=null
export const offered=s=>canSee(s,7)
// A scene that comes with another way to see, from a link, the album or undo, brings the dial.
export function attach(world){
 const look=()=>{if(filmWay(world.scene()??{})&&!open)world.turn?.('eyes',true)}
 world.on('scene',look);world.on('shown',look);look()
}
export function start(world){
 if(!offered(world.scene()))throw Error('it works where a camera can stand')
 const layer=world.layer('eyes'),el=(tag,more={})=>Object.assign(document.createElement(tag),more)
 const style=el('style',{textContent:css}),dial=el('div',{className:'eyesDial'}),chips=el('div',{className:'chips'}),line=el('p')
 const scale=el('button',{type:'button',className:'eyesScale',title:'Other colours'}),low=el('span'),bar=el('i'),high=el('span')
 const spot=el('div',{className:'eyesSpot',hidden:true}),label=el('b'),dot=el('canvas',{width:3,height:3})
 const pen=dot.getContext('2d',{willReadFrequently:true})
 dial.setAttribute('role','group');dial.setAttribute('aria-label','Ways to see')
 line.setAttribute('aria-live','polite')
 scale.append(low,bar,high);spot.append(label);dial.append(chips,line,scale);layer.append(style,dial,spot)
 // Every way keeps the film that somebody chose for it.
 const films=new Map()
 let at=[.5,.42],last=''
 const choose=(edit,quiet)=>{
   const moved=world.playing()
   if(quiet){edit(world.scene());world.redraw()}else world.change(s=>{edit(s);return s})
   if(moved&&!world.playing())world.play(true)
   show()
 }
 const buttons=ways.map(({way,name})=>{
   const b=el('button',{type:'button',textContent:name})
   b.onclick=()=>{if(filmWay(world.scene())!==way)choose(s=>{films.set(filmWay(s),s.eyesPalette);turnTo(s,way,films.get(way))});else if(clocked(way))roll(!running)}
   chips.append(b)
   return b
 })
 const other=el('button',{type:'button',className:'eyesFilm',hidden:true})
 line.after(other)
 other.onclick=()=>choose(s=>{s.eyesPalette=s.eyesPalette?0:1})
 // The clock of the flash. While it runs, every picture is one moment later.
 const clock=el('div',{className:'eyesClock',hidden:true}),run=el('button',{type:'button'}),slide=el('input',{type:'range',min:0,step:.5}),said=el('output')
 slide.setAttribute('aria-label','Time since the flash or the call')
 clock.append(run,slide,said);line.after(clock)
 let running=false,due=0
 const still=calm()
 // Of a flash the clock counts nanoseconds, of a call milliseconds there and back.
 const top=s=>filmWay(s)===8?Math.round(5e4/soundSpeed(airAt(s))):Math.min(longest,Math.max(24,Math.round(9*(s.focus||10))))
 function tick(){
   const s=world.scene(),now=s.eyesTime??18,end=top(s)
   said.textContent=filmWay(s)===8?now?`${now.toFixed(0)} ms · ${(now/2000*soundSpeed(airAt(s))).toFixed(1)} m`:'all echoes':`${now.toFixed(1)} ns · ${(now*lightWay).toFixed(1)} m`
   slide.max=end;slide.value=now
   run.textContent=running?'Pause':'Play';run.setAttribute('aria-pressed',String(running))
 }
 function moment(ns){const s=world.scene();s.eyesTime=ns;tick();world.redraw(true)}
 // One crossing takes about seven seconds. The next moment waits for the picture of this one.
 function next(){
   if(!running)return
   const s=world.scene(),end=top(s),now=performance.now(),step=Math.min(120,now-due)*end/7000
   due=now;moment((s.eyesTime??0)+step>end?0:Math.round(10*((s.eyesTime??0)+step))/10)
 }
 const roll=on=>{running=on;due=performance.now();tick();if(on)requestAnimationFrame(next);else world.redraw()}
 run.onclick=()=>roll(!running)
 slide.oninput=()=>{running=false;moment(+slide.value)}
 slide.onchange=()=>world.redraw()
 scale.onclick=()=>choose(s=>{s.eyesPalette=((s.eyesPalette||0)+1)%palettes.length})
 // The thermometer reads the finished picture: what is seen is what it says.
 function measure(){
   const s=world.scene(),from=[document.getElementById('liveGPU'),document.getElementById('screen')].find(c=>c&&!c.hidden&&c.width>1)
   if(filmWay(s)!==1||!from){spot.hidden=true;return}
   try{
     pen.clearRect(0,0,3,3)
     pen.drawImage(from,Math.round(at[0]*from.width)-1,Math.round(at[1]*from.height)-1,3,3,0,0,3,3)
     const p=pen.getImageData(0,0,3,3).data
     if(!p[3])return
     const rgb=[0,1,2].map(c=>{let sum=0;for(let i=c;i<36;i+=4)sum+=p[i];return sum/9})
     const [a,b]=heatSpan(s),v=readColour(rgb,s.eyesPalette||0),t=warmth(degrees(a+(b-a)*v,airAt(s)),american(),0)
     label.textContent=v<=.004?'below '+t:v>=.996?'over '+t:t
     spot.hidden=false
     spot.style.left=100*at[0]+'%';spot.style.top=100*at[1]+'%'
     spot.classList.toggle('left',at[0]>.8)
   }catch{spot.hidden=true}
 }
 function show(){
   const s=world.scene(),way=filmWay(s),air=airAt(s),key=[s.type,s.field,way,s.eyesPalette,s.eyesSpan,s.date,s.hour?.toFixed(1),s.key,s.temperature,s.rain,s.forecast].join()
   if(key===last)return
   last=key
   buttons.forEach((b,i)=>{b.classList.toggle('active',ways[i].way===way);b.setAttribute('aria-pressed',String(ways[i].way===way));b.hidden=!canSee(s,ways[i].way)})
   const chosen=buttons[ways.findIndex(w=>w.way===way)]
   if(chosen)chips.scrollLeft=chosen.offsetLeft-chips.offsetLeft-(chips.clientWidth-chosen.offsetWidth)/2
   line.textContent=(ways.find(w=>w.way===way)??ways[0]).line(s)
   scale.hidden=way!==1
   const more=ways.find(w=>w.way===way)?.films
   other.hidden=!more;if(more)other.textContent=more[s.eyesPalette?1:0]
   clock.hidden=!clocked(way)
   // A sentence, a link or an agent can begin it too: at its beginning the clock starts by itself.
   if(!clocked(way))running=false
   else if(!running&&!still&&s.eyesTime===0)roll(true)
   else tick()
   if(way===1){
     const [a,b]=heatSpan(s).map(v=>warmth(degrees(v,air)));low.textContent=a;high.textContent=b
     scale.setAttribute('aria-label',`Colours from ${a} to ${b}: ${palettes[s.eyesPalette||0]}. Press for others`)
     bar.style.background='linear-gradient(90deg,'+Array.from({length:17},(_,i)=>'rgb('+heatColour(i/16,s.eyesPalette||0).map(v=>Math.round(255*Math.min(1,Math.max(0,v))))+')').join()+')'
   }
 }
 const gate=layer.parentElement
 const point=e=>{
   const r=layer.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
   if(e.target.closest?.('.eyesDial')||x<0||y<0||x>1||y>1)return
   at=[x,y];measure()
 }
 gate.addEventListener('pointermove',point);gate.addEventListener('pointerdown',point)
 const ears=[
   world.on('shown',()=>{if(!offered(world.scene())){world.turn?.('eyes',false);return}show();measure();if(running)requestAnimationFrame(next)}),
   world.on('tap',({hit})=>{
     const s=world.scene()
     if(filmWay(s)!==4||!hit||!(hit[5]>=0))return false
     // Two hands above what was touched, or in front of it.
     const n=[hit[6],hit[7],hit[8]],p=[hit[2],hit[3],hit[4]]
     choose(s=>{s.eyesFrom=p.map((v,i)=>v+.35*n[i]);s.eyesTime=still?undefined:0});roll(!still)
     return true
   }),
   world.on('step',()=>{show();measure()}),
   // Another city is seen the same way.
   world.on('scene',(now,before)=>{if(offered(now)&&now.eyes===undefined&&before?.eyes)choose(s=>{seeWith(s,before.eyes);s.eyesPalette=before.eyesPalette},true)})]
 open=layer
 if(!filmWay(world.scene()))choose(s=>{s.eyes=canSee(s,1)?1:7})
 show();measure()
 return ()=>{
   running=false;ears.forEach(off=>off())
   gate.removeEventListener('pointermove',point);gate.removeEventListener('pointerdown',point)
   layer.replaceChildren();open=null
   if(filmWay(world.scene()??{}))world.change(s=>seeWith(s,0))
 }
}
