// The first minute: the calm view. The world fills the window, with a place, an hour, one field to ask, a shutter
// and a quiet row of what the world can do. The whole instrument is one button away and is remembered.
// Nothing here is a second copy. A button presses the instrument's own control, a sentence goes through the tools
// of the page, and what is read (the place, the hour, the last photograph) is read from where the camera wrote it.
const doc=typeof document==='undefined'?null:document
const root=doc?.documentElement
const $=id=>doc.getElementById(id)
let world=null,arrived
const here=new Promise(done=>arrived=done)
export const calm=()=>!!root?.classList.contains('calm')

// What a sentence asks for, when nobody better is there to read it (team ask puts world.ask there).
// Clock hours are plain conventions and are said back as such: "night" is 22:00, not a measurement.
const hours=[['midnight',0],['first light',5.5],['dawn',5.5],['sunrise',6],['morning',9],['noon',12],['midday',12],['afternoon',15],
 ['golden hour',18.5],['sunset',19.5],['dusk',20.5],['blue hour',20.5],['evening',20],['tonight',22],['night',22]]
const skies=[['snow','snow'],['rain','rain'],['mist','mist'],['fog','mist'],['showers','showers'],['dry','off'],['clear','off'],['sunny','off']]
const fold=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function understand(text,places=[]){
 let rest=' '+fold(text).replace(/[,.!?;]+|:(?!\d)/g,' ').replace(/\s+/g,' ').trim()+' '
 const out={}
 const take=word=>{
   const at=rest.indexOf(' '+word+' ')
   if(at<0)return false
   rest=rest.slice(0,at)+' '+rest.slice(at+word.length+2)
   return true
 }
 // The longest name first: "new york" before "york".
 for(const [word,id] of places.map(([word,id])=>[fold(word),id]).sort((a,b)=>b[0].length-a[0].length))if(!out.place&&take(word))out.place=id
 const clock=/ (\d{1,2})(?::(\d\d))? ?(am|pm|o'clock|h)? /.exec(rest)
 if(clock&&(clock[2]||clock[3])){
   let hour=+clock[1]+(+clock[2]||0)/60
   if(clock[3]==='pm'&&hour<12)hour+=12
   if(clock[3]==='am'&&hour>=12)hour-=12
   if(hour<24){out.hour=hour;rest=rest.replace(clock[0],' ')}
 }
 for(const [word,hour] of hours)if(out.hour==null&&take(word))out.hour=hour
 for(const [word,sky] of skies)if(!out.weather&&take(word))out.weather=sky
 if(take('surprise me')||take('surprise')||take('anywhere')||take('shuffle'))out.surprise=true
 if(take('back')||take('go back'))out.back=true
 if(take('photograph')||take('photo')||take('picture'))out.photo=true
 for(const filler of ['go to','take me to','fly to','show me','make it','let it','please','with','and','the','in','at','to','it','a','go','of','take','keep'])while(take(filler));
 out.unknown=rest.trim().split(' ').filter(Boolean)
 return out
}
export const clockWords=hour=>String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.round(hour%1*60)).padStart(2,'0')

// Moments that are worth the fall. A place, an hour and a sky, in words that are shown while one flies there.
export const moments=[
 {say:'Tokyo, rain, at night',place:'tokyo',hour:22,weather:'rain'},
 {say:'Venice at first light',place:'venice',hour:5.9,weather:'off'},
 {say:'Paris, the golden hour',place:'paris',hour:20.4,weather:'off'},
 {say:'New York after the rain, blue hour',place:'nyc',hour:20.6,weather:'showers'},
 {say:'London in the morning mist',place:'london',hour:7.2,weather:'mist'},
 {say:'Seattle, snow at dusk',place:'seattle',hour:20.3,weather:'snow'},
 {say:'Venice at noon',place:'venice',hour:12,weather:'off'},
 {say:'Tokyo, a clear morning',place:'tokyo',hour:8,weather:'off'},
]
// The next one, never the one before, in an order that the seed decides.
export function nextMoment(seen,pick=Math.random){
 const left=moments.map((_,i)=>i).filter(i=>!seen.includes(i))
 const from=left.length?left:moments.map((_,i)=>i).filter(i=>i!==seen.at(-1))
 return from[Math.floor(pick()*from.length)%from.length]
}

const keep={
 get(key){try{return localStorage.getItem('lumenFront'+key)}catch{return null}},
 set(key,value){try{localStorage.setItem('lumenFront'+key,value)}catch{}}
}
// The instrument or the world. The picture glides from one shape to the other.
export function setCalm(on){
 if(!root||on===calm())return
 const flip=()=>{
   if(!on&&doc.body.classList.contains('clean'))$('clean')?.click()
   root.classList.add('frontMoved');root.classList.toggle('calm',on)
 }
 const gate=world?.room?.gate
 if(gate?.glide)gate.glide(flip)
 else flip()
 dispatchEvent(new Event('resize'))
 keep.set('',on?'calm':'camera')
 // The focus goes to the button that leads back. Never into the field: a phone would open its keyboard.
 root.classList.remove('framing')
 ;(on?$('frontCamera'):$('calmBtn'))?.focus?.({preventScroll:true})
 world?.redraw?.()
}

// A button of the calm view that stands for one of the instrument: same icon, same words, same state.
function stand(id,label){
 const b=doc.createElement('button')
 b.type='button';b.dataset.for=id;b.hidden=true
 b.onclick=()=>$(id)?.click()
 b.label=label
 return b
}
function follow(b){
 const real=$(b.dataset.for)
 b.hidden=!real||real.hidden||real.disabled
 if(b.hidden)return
 const words=b.label?.(real)??real.textContent.trim(),art=real.querySelector('svg')?.outerHTML??''
 const sign=art+'\n'+words
 if(b.sign!==sign){b.sign=sign;b.innerHTML=art;b.append(Object.assign(doc.createElement('span'),{textContent:words}))}
 if(real.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',real.getAttribute('aria-pressed'))
 if(real.title)b.title=real.title
}

// One quiet line of what the world can do. What has no room in it waits behind "More", which shows all of it.
function oneLine(row){
 const line=Object.assign(doc.createElement('div'),{id:'frontLine'}),more=Object.assign(doc.createElement('button'),{type:'button',id:'frontMore',hidden:true})
 more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/></svg><span></span>'
 more.setAttribute('aria-controls',row.id);row.before(line);line.append(row,more)
 const tiles=()=>[...row.querySelectorAll('button')].filter(b=>!b.hidden)
 const over=all=>{const top=all[0]?.offsetTop??0;return all.filter(b=>b.offsetTop>top+4)}
 const play=b=>b.dataset.for==='motion'||b.dataset.for==='walk'||['scenes','hands','sound'].includes(b.dataset.feature)||b.getAttribute('aria-pressed')==='true'
 let jump
 const open=on=>{row.classList.toggle('open',on);fit()}
 let due=0
 function measure(){
   due=0
   const wide=row.classList.contains('open'),all=tiles()
   // Live scenes already have controls in the picture. Give the
   // subject room and keep every active switch within reach.
   const live=!wide&&all.some(b=>b.dataset.feature==='scenes'&&b.getAttribute('aria-pressed')==='true')
   const rowButtons=live?all.filter(play):all
   for(const b of all)b.classList.toggle('frontExtra',live&&!play(b))
   more.hidden=!wide&&rowButtons.length===all.length
   if(more.hidden&&over(rowButtons).length)more.hidden=false
   const hid=wide?[]:over(rowButtons)
   for(const b of all)b.inert=b.classList.contains('frontExtra')||hid.includes(b)
   if(wide&&jump?.isConnected)jump.focus({preventScroll:true})
   jump=null
   more.setAttribute('aria-expanded',String(wide));more.lastChild.textContent=wide?'Less':'More'
   more.title=wide?'One line again':'Everything this world can do'
 }
 const fit=()=>{due||=requestAnimationFrame(measure)}
 more.onclick=e=>{
   const wide=row.classList.contains('open')
   if(!wide&&!e.detail)jump=tiles().find(b=>b.inert)
   open(!wide)
 }
 line.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||!row.classList.contains('open'))return
   e.preventDefault();e.stopPropagation()
   open(false);more.focus({preventScroll:true})
 })
 row.addEventListener('click',e=>{if(e.target.closest('button')&&row.classList.contains('open'))open(false)})
 // Fitting reads layout twice. Do it when the line can actually change,
 // never just because a new frame or a clock reading arrived.
 new ResizeObserver(fit).observe(line)
 new MutationObserver(records=>{
   if(records.some(r=>r.type==='childList'||r.oldValue!==r.target.getAttribute(r.attributeName)))fit()
 }).observe(row,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden','aria-pressed']})
 doc.fonts?.ready.then(fit)
 return fit
}

function build(){
 const front=$('front'),field=$('frontField'),own=$('frontOwn')
 if(!front||!field)return
 const stands=['motion','walk','aerial'].map(id=>stand(id))
 own.append(...stands)
 // Full view is the camera's H switch. Keep one reachable way back
 // when both the dock and the live controls leave the picture.
 const full=stand('clean',b=>b.getAttribute('aria-label'))
 full.id='frontClean'
 full.setAttribute('aria-keyshortcuts','H')
 $('frontTop').append(full)
 stands.push(full)
 // Open the table separately so that returning to the camera keeps unsaved edits.
 const waves=Object.assign(doc.createElement('button'),{type:'button',id:'frontWaves',disabled:true,title:'Open the wave table in a new tab'})
 waves.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12c5 0 4-9 8-9s2 18 6 18 3-9 8-9"/></svg>Wave table ↗'
 waves.onclick=()=>{
   const key=world?.scene()?.key
   const city=key==='nyc'?'manhattan':['paris','tokyo','seattle'].includes(key)?key:null
   window.open('wave.html'+(city?'?city='+city:''),'_blank','noopener')
 }
 $('frontRow').append(waves)
 oneLine($('frontRow'))()
 let due=0
 const sync=()=>{
   due=0
   for(const b of stands)follow(b)
   const name=$('worldName')?.textContent.trim(),hour=$('timePlace'),earth=doc.querySelector('#view>#earthFlight'),other=doc.querySelector('#view>#matter')
   $('frontWhere').hidden=!name||!!earth||!!other
   $('frontPlace').firstElementChild.textContent=name||''
   $('frontHour').hidden=!hour||hour.hidden
   // A narrow window keeps the hour and lets the day go, so that the place keeps its name.
   const when=hour?.textContent.replace(/\s+/g,' ').trim()||'',cut=when.indexOf(' · ')
   if($('frontHour').textContent!==when)$('frontHour').replaceChildren(...cut<0?[when]:[when.slice(0,cut),Object.assign(doc.createElement('span'),{textContent:when.slice(cut)})])
   $('frontEarth').hidden=!$('globe')||!!earth||!!other
   const last=$('last')?.style.backgroundImage
   $('frontLast').hidden=!last||last==='none'
   $('frontLast').style.backgroundImage=last||''
   $('frontShare').hidden=!!earth||!!other||!world
   full.hidden=full.hidden||!!earth||!!other||!world
   // The way back is the page's own. Whoever came down from the Earth and went nowhere else goes back up.
   if(earth)fell=true
   const back=$('frontBack'),to=returns()?$('passage').getAttribute('aria-label'):fell?'Back to the Earth':''
   back.hidden=!to||!!earth||!!other
   back.title=to||'Back';back.setAttribute('aria-label',back.title)
   back.disabled=!!$('passage')?.disabled
   if(!returns()&&fell)$('frontEarth').hidden=true
   $('frontShoot').disabled=!!$('shoot')?.disabled
   frame(!!$('shoot')?.disabled&&doc.body.classList.contains('saving'))
   // The Earth has its own words for where one is, and the microscope its own controls.
   const sheet=earth?.querySelector('.efBackdrop:not([hidden])')
   front.dataset.over=[earth&&'earth',other&&'matter',sheet&&'sheet'].filter(Boolean).join(' ')
   $('frontLine').hidden=!!earth||!!other
 }
 const soon=()=>{due||=requestAnimationFrame(sync)}
 // Only what the calm view shows is watched: states of the left rail, the name, the hour, the last photograph.
 const watch=new MutationObserver(soon)
 for(const b of stands){
   const real=$(b.dataset.for)
   if(real)watch.observe(real,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-pressed','aria-label','hidden','title','disabled']})
 }
 for(const [id,how] of [['railLeft',{subtree:true,attributes:true,attributeFilter:['hidden','aria-pressed','disabled']}],
   ['worldName',{childList:true,characterData:true,subtree:true}],['timePlace',{childList:true,characterData:true,subtree:true}],
   ['last',{attributes:true,attributeFilter:['style']}],['passage',{attributes:true,attributeFilter:['hidden','class','aria-label','disabled']}],['shoot',{attributes:true,attributeFilter:['disabled']}],['view',{childList:true}]]){
   if($(id))watch.observe($(id),how)
 }
 // The picker of the Earth opens inside its own box, which comes and goes.
 new MutationObserver(()=>{
   const sheet=doc.querySelector('#earthFlight .efBackdrop')
   if(sheet&&!sheet.frontSeen){sheet.frontSeen=true;watch.observe(sheet,{attributes:true,attributeFilter:['hidden']})}
 }).observe($('view'),{childList:true})
 sync()
 // What stands over the picture keeps clear of the dock, whatever its height is.
 const dock=$('frontDock')
 const space=new ResizeObserver(()=>{
   // The safe area can be taller than the nominal bottom margin.
   // The offset is independent of the sliding entrance animation.
   if(front.clientHeight)root.style.setProperty('--front-dock',(front.clientHeight-dock.offsetTop)+'px')
 })
 space.observe(dock);space.observe(front)

 $('frontCamera').onclick=()=>setCalm(false)
 $('calmBtn').onclick=()=>setCalm(true)
 $('frontPlace').onclick=()=>$('world').click()
 $('frontHour').onclick=()=>$('timePlace').click()
 $('frontEarth').onclick=()=>$('globe')?.click()
 $('frontLast').onclick=()=>$('last').click()
 $('frontShare').onclick=()=>$('share').click()
 $('frontShoot').onclick=()=>{
   const earth=doc.querySelector('#earthFlight .efPhoto')
   if(earth)earth.click()
   else $('shoot').click()
   done('shoot')
 }
 $('frontShuffle').onclick=()=>surprise()
 $('frontAsk').onsubmit=e=>{e.preventDefault();const text=field.value;field.value='';tries();ask(text)}
 field.onfocus=tries
 // The field says what it is for in as many words as it has room for.
 const narrow=matchMedia('(max-width:520px)'),invite=()=>field.placeholder=narrow.matches?'Ask or go anywhere':'Where to? Or say what should be'
 invite();narrow.addEventListener('change',invite)
 // While one types, whoever reads sentences may say how this one could end.
 let typing=0
 field.oninput=()=>{
   tries()
   clearTimeout(typing)
   if(world?.module&&field.value.trim())typing=setTimeout(async()=>{
     const text=field.value,chips=(await world.module('ask'))?.suggest?.(text)
     if(chips?.length&&field.value===text&&doc.activeElement===field)propose(chips)
   },180)
   else if(proposed)propose(null)
 }
 field.onblur=()=>setTimeout(tries,150)
 field.onkeydown=e=>{if(e.key==='Escape'){field.value='';field.blur();$('screen')?.focus({preventScroll:true})}}
 addEventListener('keydown',e=>{
   if(!calm()||e.ctrlKey||e.metaKey||e.altKey||$('dialog')?.open||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return
   if(e.key==='/'){e.preventDefault();field.focus()}
 })
 // A phone must not zoom the page when a finger is quick: the picture has its own zoom.
 addEventListener('dblclick',e=>{if(calm()&&e.target.closest?.('#front'))e.preventDefault()},{passive:false})
 return {sync:soon}
}

// Words that one can press: offers while the field is open and empty, or what an answer proposes next.
const offers=['Tokyo, rain, at night','Venice at first light','Make it snow','Surprise me'].map(text=>({label:text,text}))
let proposed=null
function tries(){
 const field=$('frontField'),box=$('frontTry')
 const open=doc.activeElement===field&&!field.value.trim()
 const list=proposed??(open?offers:null)
 if(list&&box.list!==list){
   box.list=list
   box.replaceChildren(...list.slice(0,4).map(({label,text})=>{
     const b=Object.assign(doc.createElement('button'),{type:'button',textContent:label??text})
     // Before the field loses the cursor, else the words are gone under the finger.
     b.onpointerdown=e=>e.preventDefault()
     b.onclick=()=>{field.blur();ask(text??label)}
     return b
   }))
 }
 box.hidden=!list
}
// An answer may propose what to say next. It stays until the next sentence, or for a short while.
function propose(chips){
 clearTimeout(propose.timer)
 proposed=Array.isArray(chips)&&chips.length?chips.filter(c=>c&&(c.text||c.label)):null
 if(proposed)propose.timer=setTimeout(()=>{proposed=null;tries()},9000)
 tries()
}

const tell=text=>world?.tell?world.tell(text):say(text)
// Before the world has come, the notice of the page is used as it is.
function say(text){
 const n=$('notice')
 if(!n)return
 n.textContent=text;n.hidden=false
 clearTimeout(say.timer);say.timer=setTimeout(()=>n.hidden=true,2600)
}
const places=()=>[['tokyo','tokyo'],['shibuya','tokyo'],['seattle','seattle'],['pike place','seattle'],['new york','nyc'],['nyc','nyc'],['times square','nyc'],
 ['manhattan','nyc'],['paris','paris'],['etoile','paris'],['london','london'],['westminster','london'],['venice','venice'],['venezia','venice'],['rialto','venice'],
 ['earth','earth'],['orbit','earth'],['space','earth'],['globe','earth']]
async function tools(){
 await here
 // What the page registered is told with other words than the list of its tools.
 await window.lumenMCP?.ready
 return window.lumenMCP?.listTools?.()??[]
}
// One sentence. Whoever reads better than this module reads first.
export async function ask(text){
 text=text.trim()
 if(!text)return
 done('ask')
 propose(null)
 const bar=doc.querySelector('.frontBar')
 bar?.setAttribute('aria-busy','true')
 try{
   const names=await tools()
   let answer
   if(world.ask)answer=await world.ask(text)
   else if(names.some(n=>(n.name??n)==='lumen_ask'))answer=await world.call('ask',{text})
   if(answer&&answer.ok!==false){if(answer.said)tell(answer.said);propose(answer.chips);return answer}
   // What the better reader did not know, the plain one may. If neither knows, the better one says why.
   try{return await plain(text)}catch(error){
     if(!answer?.said)throw error
     tell(answer.said);propose(answer.chips)
     return answer
   }
 }catch(error){
   console.warn('Ask',error);tell(error.message)
 }finally{bar?.removeAttribute('aria-busy')}
}
async function go(id){
 const r=await world.call('open',{destination:id})
 if(r?.ok===false)throw Error(r.error)
 if(id==='earth')return
 // A fall from the Earth ends on the ground of the place.
 if(doc.querySelector('#view>#earthFlight'))await world.call('open',{destination:'land'}).catch(()=>{})
}
async function plain(text){
 const want=understand(text,places())
 if(want.surprise)return surprise()
 if(want.back&&!want.place)return goBack()
 const told=[]
 if(want.place){await go(want.place);told.push(want.place==='earth'?'The Earth':$('worldName')?.textContent.trim())}
 // A name that is not one of ours may be any place on the Earth, once the page knows how to go there by name.
 if(!want.place&&want.unknown.length){
   const r=await world.call('open',{destination:'place',place:want.unknown.join(' ')}).catch(()=>null)
   if(r?.found?.name){told.push(r.found.name);want.unknown=[]}
 }
 const light={...want.hour!=null&&{hour:want.hour},...want.weather&&{weather:want.weather}}
 if(Object.keys(light).length){
   if(doc.querySelector('#view>#earthFlight'))throw Error('Land first, then the hour and the sky are yours.')
   const r=await world.call('camera',light)
   if(r?.ok===false)throw Error(r.error)
   if(want.hour!=null)told.push(clockWords(want.hour))
   if(want.weather)told.push(want.weather==='off'?'dry':want.weather)
 }
 if(want.photo){$('frontShoot').click();told.push('a photograph')}
 if(!told.length)throw Error('I do not know “'+text+'” yet. Try a city, an hour, or rain.')
 if(want.unknown.length)told.push('not understood: '+want.unknown.join(' '))
 tell(told.join(' · '))
 return {ok:true,said:told.join(' · ')}
}
export async function surprise(){
 done('ask')
 const seen=JSON.parse(keep.get('Seen')||'[]'),i=nextMoment(seen),m=moments[i]
 keep.set('Seen',JSON.stringify([...seen.filter(n=>moments[n]),i].slice(-(moments.length-1))))
 tell(m.say+' …')
 try{
   await here
   await go(m.place)
   await world.call('camera',{hour:m.hour,weather:m.weather})
   tell(m.say)
 }catch(error){console.warn('Surprise',error);tell(error.message)}
}

// A photograph has the shape of the sensor, not of the window. While it is exposed the sensor shows its whole
// frame, long enough to be seen, and then the world fills the window again.
let framing=false,framed=0,unframe=0
function frame(on){
 if(on===framing||!calm())return
 framing=on
 clearTimeout(unframe)
 const set=()=>{
   const change=()=>root.classList.toggle('framing',on)
   if(world?.room?.gate)world.room.gate.glide(change);else change()
 }
 if(on){framed=performance.now();set()}
 else unframe=setTimeout(set,Math.max(0,900-(performance.now()-framed)))
}

// The way back is the page's own: every passage is kept there, with its camera. Front only shows its button.
let fell=false
const returns=()=>{const way=$('passage');return !!way&&!way.hidden&&way.classList.contains('return')}
async function goBack(){
 if(returns())return $('passage').click()
 if(fell&&$('globe'))return $('globe').click()
 tell('This is where you began.')
}

// A postcard is a link with two more things in it: a few words of the sender, and their picture as small as
// a stamp. The receiver sees both at once, and then the stamp becomes the place itself. Nothing is stored anywhere.
const A64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const SAY=140
// Twelve bits a pixel, four a colour, on a square root scale so that the dark keeps its steps.
export function stampOf(rgba,w,h){
 let text=A64[w]+A64[h]
 for(let i=0;i<w*h;i++){
   let v=0
   for(let c=0;c<3;c++)v=v<<4|Math.round(Math.sqrt(rgba[4*i+c]/255)*15)
   text+=A64[v>>6]+A64[v&63]
 }
 return text
}
export function postcard(link,words,stamp){
 const url=new URL(link)
 words=String(words??'').replace(/\s+/g,' ').trim().slice(0,SAY)
 if(words)url.searchParams.set('say',words);else url.searchParams.delete('say')
 if(stamp)url.searchParams.set('stamp',stamp);else url.searchParams.delete('stamp')
 return url.href
}
// The sheet "Share" of the camera gets a line for the words. Its link and its buttons stay the camera's own.
function cards(w){
 const small=doc.createElement('canvas'),pen=small.getContext('2d',{alpha:false,willReadFrequently:true})
 let stamp='',want=null
 const film=()=>$('liveGPU')?.hidden===false?$('liveGPU'):$('screen')
 function take(){
   const from=film()
   if(!from?.width)return ''
   small.width=14;small.height=Math.max(4,Math.min(24,Math.round(14*from.height/from.width)))
   try{pen.drawImage(from,0,0,small.width,small.height)}catch{return ''}
   const {data}=pen.getImageData(0,0,small.width,small.height)
   return data.some((v,i)=>i%4<3&&v>3)?stampOf(data,small.width,small.height):''
 }
 // A canvas of the graphics card can only be read while its frame is up.
 w.on('shown',()=>{if(want){const made=take();if(made){stamp=made;want();want=null}}})
 $('share')?.addEventListener('click',()=>{
   const field=$('setupURL'),copy=$('copySetup'),send=$('sendSetup')
   if(!field||doc.body.classList.contains('inHall'))return
   const plain=field.value
   const words=Object.assign(doc.createElement('input'),{id:'cardWords',maxLength:SAY,placeholder:'Add a few words. They travel in the link.',autocomplete:'off'})
   words.setAttribute('aria-label','Words for whoever opens the link')
   const note=Object.assign(doc.createElement('p'),{id:'cardNote',textContent:'The link opens with a small blur of this view, then with the place itself.'})
   field.before(words,note)
   const write=()=>{field.value=postcard(plain,words.value,stamp)}
   words.oninput=write
   stamp=take()
   if(stamp)write();else{want=write;w.redraw?.()}
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(field.value);copy.textContent='Link copied'}
     catch{field.select();copy.textContent='Select and copy below'}
   }
   if(send)send.onclick=()=>navigator.share({title:'LumenTrace',text:words.value.trim()||undefined,url:field.value}).catch(e=>{if(e.name!=='AbortError')field.select()})
 })
 // The words of a card that was opened stay until the place has been seen for a while, or a hand comes.
 const said=$('cardSaid')
 if(said){
   const leave=()=>{said.classList.add('leaving');setTimeout(()=>said.remove(),600)}
   let seen=0
   w.on('shown',()=>{if(++seen===3){setTimeout(leave,6500);for(const type of ['pointerdown','keydown'])addEventListener(type,leave,{capture:true,passive:true,once:true})}})
 }
}

// Three hints at most, each when its moment has come, each gone for ever once the thing is done.
const hints={
 drag:'Drag to look around',
 tap:'Tap a house to learn what it is',
 ask:'Say where to go, or what should be'
}
let hinting=null
function hint(id){
 const box=$('frontHint')
 if(!box||hinting||keep.get('Did'+id)||!calm())return
 hinting=id
 box.textContent=hints[id];box.hidden=false
}
function done(id){
 if(!doc)return
 keep.set('Did'+id,'1')
 if(hinting===id){hinting=null;$('frontHint').hidden=true}
}

// The picture of this address, kept for the next time that it is opened (see the first script of index.html).
// The first view of an address goes to localStorage, six of them at most. The view that a tab leaves goes to
// sessionStorage, for a reload. Both stay in this browser.
const LONG=1100,MOST=6
function posters(w){
 const sheet=doc.createElement('canvas'),pen=sheet.getContext('2d',{alpha:false})
 const first=location.search+location.hash
 let touched=false,held=0,last=0,settle=0,firstKept=false
 const film=()=>{
   const earth=doc.querySelector('#view>#earthFlight')
   if(doc.querySelector('#view>#matter'))return null
   return earth?earth.querySelector('.efField canvas'):$('liveGPU')?.hidden===false?$('liveGPU'):$('screen')
 }
 // What the window shows of the film: in the calm view it may hide the ends of the frame.
 function grab(){
   const from=film()
   if(!calm()||framing||!from?.width||$('dialog')?.open||!$('load').hidden)return false
   const box=from.getBoundingClientRect(),k=Math.min(1,LONG/Math.max(innerWidth,innerHeight))
   sheet.width=Math.round(innerWidth*k);sheet.height=Math.round(innerHeight*k)
   try{pen.drawImage(from,box.left*k,box.top*k,box.width*k,box.height*k)}catch{return false}
   held=performance.now()
   return true
 }
 // A canvas of the graphics card is empty once its frame is over. An empty one is never kept.
 const empty=()=>{
   const {data}=pen.getImageData(sheet.width>>1,sheet.height>>1,8,8)
   return !data.some((v,i)=>i%4<3&&v>3)
 }
 // The sheet is read back while the page lives, and never while it leaves: a page that is going must not wait for
 // the graphics card. What a reload gets is the last look, a few seconds old at most.
 let reading=false,read=0,lastURL=null,lastAt=''
 function develop(then){
   if(reading||!held)return
   if(empty()){held=0;return}
   reading=true
   const at=location.href
   sheet.toBlob(blob=>{
     const reader=new FileReader()
     reader.onloadend=()=>{
       reading=false
       if(typeof reader.result!=='string')return
       lastURL=reader.result;lastAt=at
       then?.(lastURL)
     }
     if(blob)reader.readAsDataURL(blob);else reading=false
   },'image/jpeg',.72)
 }
 function keepFirst(){
   if(touched||firstKept)return
   develop(made=>{
     if(touched||firstKept)return
     firstKept=true
     try{
       const list=JSON.parse(localStorage.lumenPosters||'[]').filter(k=>k!==first)
       list.push(first)
       while(list.length>MOST)localStorage.removeItem('lumenPoster '+list.shift())
       for(;;)try{localStorage.setItem('lumenPoster '+first,made);break}
         catch(full){if(list.length<2)throw full;localStorage.removeItem('lumenPoster '+list.shift())}
       localStorage.lumenPosters=JSON.stringify(list)
     }catch{}
   })
 }
 w.on('shown',()=>{
   const now=performance.now()
   if(now-last<400)return
   last=now
   // The first view is kept when it has come to rest. After that a look every few seconds is enough.
   if(!touched&&!firstKept){
     if(grab()){clearTimeout(settle);settle=setTimeout(keepFirst,1500)}
   }else if(now-read>4000&&grab()){read=now;develop()}
 })
 for(const type of ['pointerdown','wheel','keydown'])addEventListener(type,()=>{touched=true;clearTimeout(settle)},{capture:true,passive:true,once:true})
 addEventListener('pagehide',()=>{
   try{
     if(lastURL&&lastAt===location.href){sessionStorage.lumenPoster=lastURL;sessionStorage.lumenPosterAt=lastAt}
     else sessionStorage.removeItem('lumenPosterAt')
   }catch{}
 })
}

// Without the class the page is the instrument alone, as it was, and this module does nothing.
const ui=doc&&$('front')&&root.classList.contains('front')?build():null
if(ui)$('frontBack').onclick=()=>goBack().catch(error=>tell(error.message))

// The shelf hands over the world after the first picture.
export function attach(w){
 world=w;arrived(w)
 if(!ui)return
 $('frontWaves').disabled=false
 ui.sync()
 const picture=$('screen')
 let moved=0
 picture.addEventListener('pointermove',e=>{if(e.buttons&&++moved>6)done('drag')},{passive:true})
 posters(w)
 cards(w)
 w.on('tap',()=>{done('tap');return false})
 w.on('scene',()=>ui.sync())
 // One after the other, and never while a sheet or the Earth has the window.
 // While the graphics card still prepares its kernel the processor draws, coarser. One quiet word says that more
 // is coming, so that nobody takes the first minute for the whole of it.
 const warm=$('frontWarm')
 let warmer=0
 const warming=()=>{
   // The street already has a complete moving picture while the long
   // exposure kernel compiles. Save the message for coarse drafts at
   // startup and for the moment the photographer stops to refine.
   const room=w.room,on=!!(room&&room.backend!=='cpu'&&!(room.painting&&room.quick)&&
     (room.warming||room.probing||room.adapterTimer!=null))
   if(warm.hidden===on)warm.hidden=!on
   clearTimeout(warmer)
   if(on)warmer=setTimeout(warming,1500)
 }
 warming()
 let shown=0
 w.on('shown',()=>{
   warming()
   if(doc.querySelector('#view>#earthFlight,#view>#matter')||$('dialog')?.open)return
   shown++
   if(shown>2&&!hinting)for(const id of ['drag','tap','ask'])if(!keep.get('Did'+id)){hint(id);break}
 })
}
