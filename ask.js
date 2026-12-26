// Say it, and it is there. A sentence in plain English becomes a plan (dist/ask-parse.js),
// and the plan is carried out with what the page has already (dist/ask-do.js). Nothing is
// sent anywhere: the words come from the tables of the page, and the grammar is in the page.
// The field itself belongs to the first minute (#frontField). This module gives it its ears:
// world.ask(text), suggest(text), and the tool lumen_ask for agents. docs/ask.md has the contract.
import {lexicon,nearest,fold} from './ask-words.js?v=1f299a82ae99'
import {understand,describe} from './ask-parse.js?v=1f299a82ae99'
import {carry} from './ask-do.js?v=1f299a82ae99'

let home=null,lex=null,ready=null
const memory={acts:[],it:[]},said=[]

// The one list of made things (dist/made.js), when the tools of this page make with it.
let makes=null
const making=()=>makes??=globalThis.lumenMCP?.listTools?.().some(t=>t.name==='lumen_edit'&&t.inputSchema?.properties?.action?.enum?.includes('make'))
 ?import('./made.js?v=1f299a82ae99').then(async made=>{await made.ready();return made}).catch(()=>null):null
// What its makers bring: the kinds of other teams with their own words. The catalogue, the cars and the people have theirs here.
const ours=['thing','shape','vehicle','light','text']

// Every table that has names. A new row there is a new word here.
export async function tables(world){
 const [{catalogue},{vehicles},{substances},{destinations},{skies},made]=await Promise.all([
   import('./catalogue.js?v=1f299a82ae99'),import('./vehicles.js?v=1f299a82ae99'),import('./substance.js?v=1f299a82ae99'),import('./agent-camera.js?v=1f299a82ae99'),import('./weather.js?v=1f299a82ae99'),making()])
 return {
   things:catalogue().map(({name,title})=>({name,title})),
   vehicles:vehicles.filter(Boolean).map(({name,label,words})=>({name,label,words})),
   substances:substances.map(({name})=>({name})),
   places:[...destinations].map(([id,{title}])=>({id,title})).concat([{id:'land',title:'Land'},{id:'return',title:'Return'}]),
   weathers:skies.map(s=>s.toLowerCase()),
   shapes:made?made.offer('shape').map(row=>row.name):[],
   kinds:made?made.kinds().filter(kind=>!ours.includes(kind)).map(kind=>({kind,names:made.offer(kind)})):[],
   features:(world?.shelf?.()??[]).filter(f=>f.id!=='ask').map(({id,name,words})=>({id,name,words}))
 }
}
const words=world=>ready??=tables(world).then(t=>lex=lexicon(t))

// What may be said here, fitting the place: in a city its hour and weather, elsewhere a way into one.
export function examples(world=home){
 const s=world?.scene?.()
 if(s?.type!==6)return ['Tokyo, rain, at night','Paris at sunrise','Venice in the snow','What can I say?']
 const night=s.hour<6||s.hour>19,rain=(s.forecast??0)>0
 return [night?'Sunrise':'At night',rain?'Clear sky':'Make it rain','Three chairs here','How tall is that?','Look north','No cars','Snow, at dusk','A red umbrella']
}

// What a sentence would do, in the words of the chips, and what it does not know.
function chipsOf(plan,text){
 const chips=[]
 for(const [word,three] of Object.entries(plan.near??{}))for(const near of three)
   chips.push({label:word+' → '+near,text:text.replace(new RegExp('\\b'+word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i'),near)})
 return chips
}
const unknownLine=plan=>plan.unknown.length?'I do not know '+plan.unknown.map(w=>'"'+w+'"').join(' and ')+'.':''

// Run a sentence. `dry` only says what it would do.
export async function ask(world,text,{dry=false,only=null}={}){
 world??=home
 if(!world)throw Error('The page is not ready yet.')
 text=String(text??'').slice(0,400)
 await words(world)
 const t0=performance.now()
 const plan=understand(text,lex,memory)
 if(only)plan.acts=plan.acts.filter(act=>only.includes(act.do))
 const understood=plan.acts.map(act=>describe(act,lex))
 const took=+(performance.now()-t0).toFixed(1)
 if(!dry&&(plan.unknown.length||!plan.acts.length)){
   const far=await elsewhere(world,text,plan)
   if(far)return {...far,plan,understood,ms:took}
 }
 if(!plan.acts.length){
   const line=unknownLine(plan)||'I did not understand that.'
   return {ok:false,done:0,failed:[],unknown:plan.unknown,said:line+' Try: '+examples(world).slice(0,3).join(' · '),chips:[...chipsOf(plan,text),...examples(world).slice(0,4).map(e=>({label:e,text:e}))],plan,understood,ms:took}
 }
 if(plan.acts[0].do==='help'&&plan.acts.length===1)
   return {ok:true,said:'Say a place, an hour, a weather, a thing, or a question.',chips:examples(world).map(e=>({label:e,text:e})),plan,understood,ms:took}
 if(dry)return {ok:true,said:understood.join(' · '),chips:chipsOf(plan,text),plan,understood,ms:took}
 const {sunlight}=await import('./mapdata.js?v=1f299a82ae99').catch(()=>({}))
 const out=await carry(world,plan,memory,lex,{sunlight,made:await making()})
 memory.acts=plan.acts
 if(!only&&said.at(-1)!==text)said.push(text)
 if(said.length>50)said.shift()
 const line=[...out.said,unknownLine(plan)].filter(Boolean).join(' · ')
 const chips=chipsOf(plan,text)
 if(plan.acts.some(a=>['add','change','remove','set','open'].includes(a.do))&&out.done)chips.push({label:'Undo',text:'undo'})
 // ok: something was done. What was not done is in `failed`, the words nobody knows in `unknown`, and both are in `said`.
 return {ok:out.done>0,done:out.done,failed:out.failed,unknown:plan.unknown,said:line,chips,plan,understood,ms:took}
}

// "Lisbon", "Kyoto in the rain": a word that the grammar does not know may be a place on the Earth. It is found
// offline by its name (dist/find.js of anywhere, when it is in the page), and the rest is read as a sentence of its own.
let finder
async function elsewhere(world,text,plan){
 if(plan.acts.length&&!plan.unknown.length)return null
 // Asked for only when the page can stand in a place by its name: a file that is not there is an error in the console.
 if(!globalThis.lumenMCP?.listTools?.().some(t=>t.name==='lumen_open'&&t.inputSchema?.properties?.place))return null
 finder??=import('./find.js?v=1f299a82ae99').catch(()=>null)
 const hit=await (await finder)?.spot?.(text)?.catch?.(()=>null)
 if(!hit?.place?.name)return null
 // Only when the place is the word that was not known: "a dragon and a chair" is not a journey.
 const name=fold(hit.place.name),rest=String(hit.rest??'').trim()
 if(plan.unknown.length&&!plan.unknown.some(w=>name.includes(fold(w))))return null
 const later=rest?understand(rest,lex,memory):null
 if(rest&&(!later.acts.length||later.unknown.length))return null
 const went=await world.call('open',{destination:'place',place:hit.place.name}).catch(error=>({ok:false,error:error.message}))
 if(went?.ok===false)return null
 const found=went.found??hit.place,lines=[[found.name,found.country].filter(Boolean).join(', ')]
 let chips=[]
 if(rest){const more=await ask(world,rest);if(more.said)lines.push(more.said);chips=more.chips??[]}
 if(said.at(-1)!==text)said.push(text)
 return {ok:true,done:1,failed:[],unknown:[],said:lines.join(' · '),chips}
}

// While somebody types: what the sentence would do so far, and how its last word may end.
export function suggest(text){
 if(!lex)return examples().slice(0,4).map(e=>({label:e,text:e}))
 text=String(text??'')
 if(!text.trim())return examples().slice(0,4).map(e=>({label:e,text:e}))
 const out=[],plan=understand(text,lex,memory)
 if(plan.acts.length)out.push({label:plan.acts.map(a=>describe(a,lex)).join(' · '),text})
 const last=/([\p{L}]+)$/u.exec(text)?.[1]?.toLowerCase()
 if(last&&last.length>1&&!text.endsWith(' ')){
   const heads=[]
   for(const key of lex.phrases.keys())if(key.startsWith(last)&&key!==last){heads.push(key);if(heads.length>40)break}
   heads.sort((a,b)=>a.length-b.length)
   for(const key of heads.slice(0,3))out.push({label:key,text:text.slice(0,text.length-last.length)+key})
   if(!heads.length&&plan.unknown.includes(last))for(const near of nearest(last,lex.names??[],3))out.push({label:near,text:text.slice(0,text.length-last.length)+near})
 }
 return out.slice(0,4)
}
// What was said before, the newest last. The field walks it with the arrow up.
export const history=()=>[...said]

// For agents: the tool lumen_ask of dist/webmcp.js ends here.
export const answer=({text,dry})=>ask(home,text,{dry})

export function attach(world){
 home=world
 world.ask=(text,options)=>ask(world,text,options)
 // The thing that was just tapped is what "it" means next.
 world.on('tap',({hit})=>{if(hit?.made!=null){memory.tapped='m'+hit.made;obey(world,hit.made)}else if(hit?.prop!=null)memory.tapped=hit.prop})
 world.on('scene',()=>{memory.it=[];memory.tapped=null})
 // The words are read when the page has nothing else to do, so that the first sentence is not the slow one.
 const idle=globalThis.requestIdleCallback??(f=>setTimeout(f,400))
 idle(()=>words(world).catch(e=>console.error('Ask',e)))
 keys(document.getElementById('frontField'))
 // The first minute may build its bar after this module is there.
 if(!microphone(world))idle(()=>microphone(world))
}
// "When I tap the cat, it runs away": the rule is a sentence in the `does` of the thing, and a tap says it.
// It may change the world as a hand could, no more: no photograph, no journey, no feature.
async function obey(world,id){
 const made=await making(),rules=made?.at(world.scene(),id)?.does?.when
 if(!Array.isArray(rules))return
 for(const rule of rules.slice(0,4))if(rule?.on==='tap'&&typeof rule.then==='string'){
   memory.it=['m'+id]
   const out=await ask(world,rule.then,{only:['change','remove','add','set','look','move']}).catch(()=>null)
   if(out?.said)world.tell?.(out.said)
 }
}
// The microphone. The browser itself turns the voice into words; this page never gets the sound, and it
// keeps nothing. Chrome and Safari may send the sound to their makers for that, which is said before the first use.
export function microphone(world,bar=document.querySelector('#frontAsk .frontBar')){
 const Recognition=globalThis.SpeechRecognition??globalThis.webkitSpeechRecognition
 if(!bar||!Recognition||bar.querySelector('#askVoice'))return null
 const button=document.createElement('button'),form=bar.closest('form'),field=document.getElementById('frontField')
 button.id='askVoice';button.type='button';button.title='Say it aloud';button.setAttribute('aria-label','Say it aloud');button.setAttribute('aria-pressed','false')
 button.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'
 button.style.cssText='flex:none;min-width:44px;min-height:44px;display:grid;place-items:center;background:none;border:0;color:inherit;border-radius:999px;cursor:pointer'
 let hearing=null,told=false
 const rest=()=>{hearing=null;button.setAttribute('aria-pressed','false');button.style.color='inherit'}
 button.onclick=()=>{
   if(hearing)return hearing.stop()
   if(!told){told=true;world.tell?.('Your browser turns your voice into words, and it may send the sound to its maker for that. This page keeps nothing. Tap again and speak.');return}
   const voice=new Recognition()
   voice.lang='en-US';voice.interimResults=true;voice.maxAlternatives=1
   voice.onresult=event=>{
     const heard=[...event.results].map(r=>r[0].transcript).join(' ').trim()
     if(field)field.value=heard
     if(event.results[event.results.length-1]?.isFinal&&heard){voice.stop();if(form?.requestSubmit)form.requestSubmit();else world.ask(heard)}
   }
   voice.onerror=event=>{rest();world.tell?.(event.error==='not-allowed'||event.error==='service-not-allowed'?'The microphone is not allowed for this page.':event.error==='no-speech'?'I heard nothing.':'I could not hear that. The field still takes typing.')}
   voice.onend=rest
   hearing=voice;button.setAttribute('aria-pressed','true');button.style.color='#e5484d'
   try{voice.start()}catch{rest()}
 }
 bar.append(button)
 return button
}

// ↑ and ↓ in a field go through what was said before.
function keys(field){
 if(!field)return
 let at=-1
 field.addEventListener('keydown',e=>{
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown'||!said.length)return
   if(e.key==='ArrowUp'&&field.selectionStart>0&&at<0&&field.value)return
   at=e.key==='ArrowUp'?(at<0?said.length-1:Math.max(0,at-1)):at<0?-1:at+1
   if(at>=said.length)at=-1
   field.value=at<0?'':said[at]
   e.preventDefault()
 })
 field.addEventListener('input',()=>{at=-1})
}
// A page that has no field of its own yet gets a small one for as long as somebody uses it.
function ownField(world){
 let form=document.getElementById('askOwn')
 if(form){form.hidden=false;form.place();return form.querySelector('input')}
 form=document.createElement('form');form.id='askOwn';form.setAttribute('role','search')
 // One card with a ground of its own: on a phone the page has controls on the picture's
 // lower edge, and words over words can not be read.
 form.style.cssText='position:fixed;box-sizing:border-box;left:50%;bottom:76px;transform:translateX(-50%);width:min(560px,calc(100vw - 16px));z-index:40;padding:8px;border-radius:26px;background:#0e1014e0;border:1px solid #ffffff1f;box-shadow:0 8px 30px #0008;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font:15px/1.4 system-ui,sans-serif;color:#f4f1ea'
 form.innerHTML='<div data-said aria-live="polite" hidden style="margin:2px 10px 8px"></div><div data-chips style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px"></div><input aria-label="Say what should be" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" style="box-sizing:border-box;width:100%;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid #fff3;background:#ffffff14;color:inherit;font:inherit;outline-offset:2px">'
 const field=form.querySelector('input'),line=form.querySelector('[data-said]'),row=form.querySelector('[data-chips]')
 const offer=chips=>{
   row.textContent=''
   for(const chip of chips.slice(0,6)){
     const b=document.createElement('button');b.type='button';b.textContent=chip.label
     b.style.cssText='min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #fff3;background:#ffffff14;color:inherit;font:inherit;cursor:pointer'
     // The field keeps the cursor while a chip is pressed.
     b.onpointerdown=e=>e.preventDefault()
     b.onclick=()=>{field.value=chip.text;field.focus()}
     row.append(b)
   }
 }
 const hint=()=>{const all=examples(world);field.placeholder=all[Math.floor(Date.now()/8000)%all.length]}
 form.onsubmit=async e=>{
   e.preventDefault()
   const text=field.value.trim();if(!text)return
   field.value='';line.textContent='…';line.hidden=false
   const out=await ask(world,text)
   line.textContent=out.said??'';line.hidden=!out.said;offer(out.chips??[]);hint()
 }
 field.addEventListener('keydown',e=>{
   // The keys of the camera stay with the camera while somebody types.
   e.stopPropagation()
   if(e.key==='Escape'){form.hidden=true;field.blur()}
 })
 field.addEventListener('keyup',e=>e.stopPropagation())
 // It lies on the lower edge of the picture, so that it covers no control of the camera.
 form.place=()=>{
   const b=(document.querySelector('.scopeField')??document.getElementById('screen'))?.getBoundingClientRect()
   if(!b?.width)return
   // The keyboard of a phone covers the lower half: the card stays above it.
   const view=globalThis.visualViewport,covered=view?Math.max(0,innerHeight-view.offsetTop-view.height):0
   form.style.left=b.left+b.width/2+'px';form.style.bottom=Math.max(12,innerHeight-b.bottom+14,covered+8)+'px';form.style.width=Math.min(560,b.width-16)+'px'
 }
 addEventListener('resize',form.place)
 globalThis.visualViewport?.addEventListener('resize',form.place)
 // Left alone it makes room for the picture again; "/" brings it back with what it said.
 let leave=0
 field.addEventListener('blur',()=>{leave=setTimeout(()=>{if(document.activeElement!==field)form.hidden=true},8000)})
 field.addEventListener('focus',()=>clearTimeout(leave))
 keys(field);hint();offer(examples(world).slice(0,4).map(text=>({label:text,text})))
 document.body.append(form);form.place()
 return field
}

// The key "/" leads to the one field of the page.
export function start(world){
 if(!home)attach(world)
 // The field of the first minute where it is in view, a small one of our own beside the camera.
 const front=document.getElementById('frontField'),field=front&&front.offsetParent!==null?front:ownField(world)
 field.focus();field.select?.()
 // Whoever leaves the field has left the feature, so that the next "/" leads back into it.
 const left=()=>world.feature?.('ask',false)
 field.addEventListener('blur',left,{once:true})
 return ()=>{field.removeEventListener('blur',left);if(document.activeElement===field)field.blur()}
}
