// The switch of the world's sound. It begins with the world's clock, after somebody has
// touched the page and never before, and remembers whoever turned it off. Everything that is
// heard is computed: hearing.js listens to the scene, sound-worklet.js plays it.
// The clock of the world is that of the sound: slow motion sounds slow, a world that stands
// still is silent, and a jump to another moment fades out and in.
import {mapOf} from './years.js?v=a24778a34563'
// So often the hearing listens, in ms. The engine leads every sound from one picture to the next.
const TICK=120
const KEY='lumenSound',saved=()=>{try{return localStorage[KEY]}catch{}},save=v=>{try{localStorage[KEY]=v}catch{}}
let sounds=false
export function attach(world){
 // Whoever starts the world hears it, unless they have turned the sound off before.
 let asked=false,fetched=false
 world.on('step',()=>{
   // What the first touch needs is fetched before it, once the world moves and the page has a moment.
   if(!fetched&&saved()!=='off'){
     fetched=true
     const idle=globalThis.requestIdleCallback??setTimeout,go=it=>idle(()=>{if(!sounds&&!it.next().done)go(it)})
     idle(()=>import('./sound-all.js?v=a24778a34563').then(({warm})=>{const s=world.scene();if(s)go(warm(s,{city:world.city(),map:mapOf(s)}))}).catch(()=>{}))
   }
   if(asked||!navigator.userActivation?.hasBeenActive)return
   asked=true
   if(saved()!=='off'&&world.playing())world.turn('sound',true)
 })
}
// A sentence to the world: "what do I hear?", "how loud is it?" (docs/ask.md).
export function say(world,{text=''}={}){
 if(!/\b(hear|listen|loud|quiet|noise|noisy)\b/i.test(text))return
 const {said,dBA}=world.heard??{}
 if(!sounds)return 'The sound is off. U turns it on.'
 if(!world.playing())return 'The world stands still, and it is silent.'
 const loud=Number.isFinite(dBA)?Math.round(dBA)+' dB(A)':''
 return (said?said+(loud&&' · '+loud):loud)||'Nothing to hear.'
}
export async function start(world){
 save('on')
 const Audio=globalThis.AudioContext??globalThis.webkitAudioContext
 if(!Audio||!globalThis.AudioWorkletNode)throw Error('this browser cannot compute sound')
 const ctx=new Audio({latencyHint:'balanced'}),waits=ctx.resume()
 let node,hearing,phrases,timer,over=false
 const off=()=>{
   save('off');over=true;sounds=false
   clearTimeout(timer);undo.forEach(f=>f());line.remove()
   if(!node){ctx.close();return}
   node.port.postMessage({on:false})
   setTimeout(()=>{node.port.postMessage('end');node.disconnect();ctx.close()},200)
 }
 const layer=world.layer('heard'),line=Object.assign(document.createElement('div'),{className:'heard'}),undo=[]
 try{
   const [hear]=await Promise.all([import('./sound-all.js?v=a24778a34563'),ctx.audioWorklet.addModule(new URL('./sound-worklet.js?v=a24778a34563',import.meta.url))])
   ;({phrases}=hear);hearing=new hear.Listener()
   node=new AudioWorkletNode(ctx,'world-sound',{numberOfInputs:0,outputChannelCount:[2]})
   node.connect(ctx.destination)
   node.port.onmessage=({data})=>{world.heard={...world.heard,...data}}
   node.onprocessorerror=()=>{if(!over)world.tell('The sound has stopped · turn it on again')}
 }catch(error){ctx.close();throw error}
 waits.catch(()=>{})
 layer.append(line)
 let stepped=-1e9,cut=true,open=false,last=0,due=Infinity
 // Keep one deadline. An impact can bring the next frame forward,
 // but a regular tick racing it must not play the same instant twice.
 const listenAt=when=>{
   if(over||when>=due)return
   clearTimeout(timer);due=when
   timer=setTimeout(tick,Math.max(1,Math.ceil(when-performance.now())))
 }
 const atOnce=()=>listenAt(Math.max(performance.now()+4,last+40))
 undo.push(world.on('step',(s,seconds,passed)=>{
   stepped=performance.now()
   // A jump, not a tick: what was heard belongs to another moment.
   if(passed<-1e-6||passed>.5*(s.rate??1)+.6)cut=true
 }),world.on('scene',()=>{cut=true}),...['hit','thunder','foot'].map(what=>world.on(what,e=>{hearing.tell(what,e);atOnce()})))
 function tick(){
   if(over)return
   due=Infinity
   const now=performance.now()
   listenAt(now+TICK)
   const goes=world.playing()&&now-stepped<700&&!document.hidden,s=world.scene()
   // A browser may keep the sound until the next touch.
   if(goes&&ctx.state==='suspended')ctx.resume()
   if(!goes||!s){if(open){open=false;node.port.postMessage({on:false});line.hidden=true}last=now;return}
   if(cut){hearing.forget();phrases.forget()}
   // since: how long ago it listened. over: how long this picture has to last.
   const since=Math.max(.004,Math.min(.25,(now-last)/1000)),span=Math.max(TICK/1000,since);last=now
   const {frame,heard,level}=hearing.hear(s,{city:world.city(),map:mapOf(s),now:ctx.currentTime+.012,over:span,since,flocks:world.flocks?.()})
   node.port.postMessage({...frame,on:true,cut:cut||!open});open=true;cut=false
   const said=phrases.say(heard,level,now/1000)
   if(said!==line.textContent)line.textContent=said
   const hidden=!said
   if(line.hidden!==hidden)line.hidden=hidden
   world.heard={...world.heard,dBA:level,said}
 }
 last=performance.now()-TICK;sounds=true
 // Turned on in a world that stands still: it begins to move, or there would be nothing to hear.
 if(!world.playing())world.play(true)
 tick()
 return off
}
