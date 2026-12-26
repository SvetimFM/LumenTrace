// Film this place. The director (director.js) scouts and hands over a film as data. This
// feature runs it through the finder with the clock of the world, and lets go of the camera
// as soon as somebody else takes it. The same film becomes a file through lumen_video.
import {direct,poseOf,shotAt} from './director.js?v=1f299a82ae99'
import {districtViews} from './district-views.js?v=1f299a82ae99'
import {detailView} from './streets.js?v=1f299a82ae99'
import {mapOf} from './years.js?v=1f299a82ae99'
import {geometryID,warm} from './stream.js?v=1f299a82ae99'
import {player} from './film-sound.js?v=1f299a82ae99'

const {min,max,abs}=Math
const pose=['target','distance','yaw','pitch','lens','stop','focus','time','ev','hour','az','alt']
const kept=s=>Object.fromEntries([...pose,'inspect'].filter(k=>k in s).map(k=>[k,structuredClone(s[k])]))
const words={wide:'The place',walk:'Somebody',face:'A face',feet:'A detail',crane:'Over the roofs'}
export const offered=world=>{const s=world.scene();return s?.type===6&&!!world.city()&&!s.inspect&&!s.orbitProjection}
// The next picture of the page, so that the scouting never holds it up for long.
export const pause=()=>new Promise(done=>globalThis.scheduler?.yield?scheduler.yield().then(done):setTimeout(done))

// Whoever turned the sound of the world off does not want music either (sound.js).
const wantsSound=()=>{try{return (localStorage.lumenFilmMusic??localStorage.lumenSound)!=='off'}catch{return true}}

// The district as the page will show it from a place, built by its workers.
export async function solids(s){
 await warm(s)
 return districtViews.get(mapOf(s),geometryID(s),detailView(s))??null
}
export function styled(){
 if(!document.getElementById('filmStyle'))document.head.append(Object.assign(document.createElement('link'),{id:'filmStyle',rel:'stylesheet',href:new URL('./film.css?v=1f299a82ae99',import.meta.url)}))
}

// "Make a movie", "a film of this place" (docs/ask.md).
export async function say(world){
 if(!offered(world))return 'Go out into a street first.'
 await world.feature('film',true)
 return true
}
export function start(world,{take=0,ended}={}){
 const first=world.scene()
 if(!offered(world))throw Error('go out into a street first')
 const home=kept(first),place=[first.type,first.key].join('/'),still=matchMedia('(prefers-reduced-motion: reduce)').matches
 const layer=world.layer('film'),view=document.getElementById('gate')
 styled()
 document.documentElement.classList.add('filming')
 layer.innerHTML=`<div class="filmCover"></div><div class="filmDesk" role="group" aria-label="Film">
  <p role="status"></p><div class="filmLine" aria-hidden="true"></div>
  <div class="filmKeys"><button type="button" data-do="hand"></button><button type="button" data-do="again">Watch again</button><button type="button" data-do="take">Another take</button><button type="button" data-do="save">Save the film</button><button type="button" data-do="music">Music</button><button type="button" data-do="stop" aria-label="Leave the film">Done</button></div></div>`
 const cover=layer.querySelector('.filmCover'),said=layer.querySelector('p'),line=layer.querySelector('.filmLine')
 const key=Object.fromEntries([...layer.querySelectorAll('button')].map(b=>[b.dataset.do,b]))
 let film=null,state='scouting',t=0,run=0,shot=null,over=false,loud=wantsSound(),tune=loud?player():null
 const say=text=>{if(said.textContent!==text)said.textContent=text}
 function show(){
   layer.dataset.state=state
   key.hand.hidden=state!=='running'&&state!=='yours'
   key.hand.textContent=state==='yours'?'Back to the film':'Take the camera'
   key.again.hidden=state!=='done';key.take.hidden=key.save.hidden=state==='scouting'
   key.music.setAttribute('aria-pressed',String(loud))
   if(state==='yours')say('The camera is yours')
   if(state==='done')say('Take '+(take+1)+(film.about?' · '+film.about:''))
 }
 const same=s=>s&&[s.type,s.key].join('/')===place
 // Write the camera of the film into the scene, as walking does.
 const put=(s,at)=>Object.assign(s,poseOf(film,at,{still}),{inspect:null})
 const ready=q=>{
   const s={...world.scene(),...poseOf(film,q.at)}
   return districtViews.get(mapOf(s),geometryID(s),detailView(s))?null:warm(s).catch(()=>{})
 }
 // Every shot is drawn once behind the cover before the film starts. The first view of a page
 // can be painted without the kernel of the street, a face with a blurred ground can not: on a
 // card that has never seen the page the kernel takes minutes, and the film ran out meanwhile.
 async function rehearse(mine){
   const patience=setTimeout(()=>{if(mine===run)say('The camera is getting ready. The first time takes a while')},4000)
   try{
     for(const q of [...film.shots.slice(1),film.shots[0]]){
       const there=once('shown')
       put(world.scene(),q.at+.01);world.redraw(true)
       await there
       // Until then the processor draws, a picture in some seconds.
       while(world.room.warming&&mine===run)await new Promise(done=>setTimeout(done,200))
       if(mine!==run)return
     }
   }finally{clearTimeout(patience)}
 }
 const once=event=>new Promise(done=>{const off=world.on(event,()=>{off();done()})})
 async function scout(){
   const mine=++run
   state='scouting';t=0;shot=null;tune?.quiet();show();say('Walking the streets')
   cover.style.opacity=.55
   world.play(false)
   const s={...world.scene(),...home},{width,height}=world.room.gate.whole
   film=await direct(s,world.city(),{take,solids,aspect:width/height,breathe:async()=>{await pause();if(mine!==run)throw Object.assign(Error('stopped'),{name:'AbortError'})},
     tell:share=>line.style.setProperty('--done',share)})
   if(mine!==run)return
   line.replaceChildren(...film.shots.map(q=>{const i=document.createElement('i');i.style.flexGrow=q.long;return i}))
   // The first two places are there before the film starts, the others while it runs.
   cover.style.opacity=1
   if(loud&&!still)try{tune?.load(film)}catch(error){console.warn('Music',error)}
   await ready(film.shots[0]);await Promise.race([film.shots[1]&&ready(film.shots[1]),new Promise(done=>setTimeout(done,2500))])
   if(mine!==run)return
   await rehearse(mine)
   if(mine===run)roll(0)
 }
 function roll(at){
   if(over)return
   t=at;shot=null;state='running'
   world.change(s=>put(s,at))
   show();cover.style.opacity=0
   world.play(true)
   if(loud&&!still)tune?.from(at)
 }
 function finish(){
   state='done';show();world.play(false)
   line.style.setProperty('--done',1);[...line.children].forEach(i=>i.style.setProperty('--at',1))
 }
 function step(s,seconds,passed){
   if(state!=='running'||!film)return
   t+=min(.25,max(0,passed))/(s.rate||1)
   // The picture follows the music, so that a cut and its chord are one. If the page was
   // away for a moment, the music follows the picture.
   const heard=loud?tune?.now():null
   if(heard!=null&&heard>=0){
     const late=heard-t
     if(abs(late)<.4)t+=late*min(1,8*max(0,passed)/(s.rate||1))
     else if(t<film.seconds-.5)tune.from(t)
   }
   if(t>=film.seconds){put(s,film.seconds-1e-3);finish();return}
   const q=shotAt(film,t)
   if(q!==shot){
     shot=q
     say(q.about&&q.kind!=='walk'?q.about:words[q.kind])
     const next=film.shots[film.shots.indexOf(q)+1]
     if(next)ready(next)
   }
   put(s,t)
   const k=film.shots.indexOf(q)
   ;[...line.children].forEach((i,j)=>i.style.setProperty('--at',j<k?1:j>k?0:(t-q.at)/q.long))
 }
 function yours(){if(state==='running'){state='yours';tune?.quiet();show()}}
 function hand(){
   if(state==='running')return yours()
   if(state==='yours'){cover.style.opacity=1;setTimeout(()=>{if(state==='yours'&&!over)roll(t)},160)}
 }
 function back(){
   const s=world.scene()
   world.play(false)
   if(same(s))world.change(s=>{delete s.crowdHour;return Object.assign(s,home)})
 }
 const again=next=>{take=next;scout().catch(failed)}
 const failed=error=>{if(error.name!=='AbortError'){console.warn('Film',error);world.tell(error.message||'Nothing to film here');leave()}}
 async function save(){
   const landscape=film.aspect>=1,long=1280,short=2*Math.round(long/(landscape?film.aspect:1/film.aspect)/2)
   const wanted={film:{take},duration:film.seconds,fps:24,samples:12,sound:loud,width:landscape?long:short,height:landscape?short:long,wait:false,download:true,name:'Lumen film'}
   leave()
   try{await world.call('video',wanted)}catch(error){world.tell(error.message)}
 }
 function music(){
   loud=!loud
   try{localStorage.lumenFilmMusic=loud?'on':'off'}catch{}
   if(!loud)tune?.quiet()
   else{
     tune??=player()
     if(film&&!still)try{tune?.load(film)}catch(error){console.warn('Music',error)}
     if(state==='running')tune?.from(t)
   }
   show()
 }
 const work={hand,music,again:()=>roll(0),take:()=>again(take+1),save,stop:()=>leave()}
 for(const [id,b] of Object.entries(key))b.onclick=e=>{e.stopPropagation();work[id]()}
 // Whoever touches the picture or walks has the camera from that moment on.
 const touch=e=>{if(!layer.querySelector('.filmDesk').contains(e.target))yours()}
 // The desk comes back for as long as a hand moves over the picture.
 let asleep=0
 const wake=()=>{layer.dataset.awake='';clearTimeout(asleep);asleep=setTimeout(()=>delete layer.dataset.awake,2600)}
 view.addEventListener('pointermove',wake,{passive:true})
 view.addEventListener('pointerdown',touch,true);view.addEventListener('wheel',touch,{capture:true,passive:true})
 const walks=new Set(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'])
 const press=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||/^(input|textarea|select)$/i.test(e.target?.tagName))return
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave()}
   else if(walks.has(e.key.toLowerCase()))yours()
 }
 addEventListener('keydown',press,true)
 const deaf=[world.on('step',step),world.on('scene',s=>{if(!same(s))leave(false)})]
 function clear(restore=true){
   if(over)return
   over=true;run++
   deaf.forEach(f=>f());view.removeEventListener('pointerdown',touch,true);view.removeEventListener('wheel',touch,true);view.removeEventListener('pointermove',wake);removeEventListener('keydown',press,true)
   tune?.close();layer.remove();document.documentElement.classList.remove('filming')
   if(restore)back()
 }
 function leave(restore=true){clear(restore);if(ended)ended();else world.turn('film',false)}
 scout().catch(failed)
 return ()=>clear()
}
