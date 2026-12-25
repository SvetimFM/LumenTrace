// Find the best picture here. The scouting of the director (director.js) without the film:
// six pictures of this place, each with its own subject, light and moment. Whoever chooses
// one stands there with the camera, and Undo leads back.
import {direct,framesFrom} from './director.js?v=e4181a4310c5'
import {renderFilm} from './agent-film.js?v=e4181a4310c5'
import {captureTrack} from './track.js?v=e4181a4310c5'
import {offered,pause,styled,solids} from './film.js?v=e4181a4310c5'
const {round,max}=Math,names={wide:'The place',walk:'Somebody',face:'A face',crane:'From above'}
export {offered}

// "Show me the best pictures" (docs/ask.md).
export async function say(world){
 if(!offered(world))return 'Go out into a street first.'
 await world.feature('finds',true)
 return true
}
export function start(world){
 if(!offered(world))throw Error('go out into a street first')
 styled()
 const layer=world.layer('finds'),stop=new AbortController(),place=world.scene().key
 let take=0,over=false,run=0
 document.documentElement.classList.add('filming')
 layer.innerHTML=`<div class="findsDesk" role="group" aria-label="The best pictures here"><p role="status"></p><div class="findsRow"></div>
  <div class="filmKeys"><button type="button" data-do="more">Six others</button><button type="button" data-do="stop">Done</button></div></div>`
 const said=layer.querySelector('p'),row=layer.querySelector('.findsRow'),more=layer.querySelector('[data-do=more]')
 const failed=error=>{if(over||error.name==='AbortError')return;console.warn('Pictures',error);world.tell(error.message);leave()}
 async function look(){
   const mine=++run,check=()=>{if(over||mine!==run)throw Object.assign(Error('stopped'),{name:'AbortError'})}
   more.disabled=true;row.replaceChildren();said.textContent='Walking the streets for a good place'
   world.play(false)
   const base=structuredClone(world.scene()),{width,height}=world.room.gate.whole,aspect=width/height
   const album=await direct(base,world.city(),{take,aspect,solids,stills:true,breathe:async()=>{await pause();check()},tell:v=>row.style.setProperty('--done',v)})
   check()
   const frames=framesFrom(album),w=aspect>=1?480:2*round(240*aspect),h=2*round(w/aspect/2)
   const cards=frames.map(f=>{
     const b=document.createElement('button'),text=document.createElement('span')
     b.type='button';b.disabled=true;b.style.aspectRatio=aspect
     text.textContent=f.about??names[f.kind];b.append(text)
     b.onclick=()=>{
       const {kind,about,crowdHour,...pose}=f
       world.change(s=>Object.assign(s,pose,{inspect:null}));leave()
     }
     return b
   })
   row.replaceChildren(...cards)
   said.textContent='Developing six pictures'
   const settings={width:w,height:h,samples:10},track=captureTrack(base,{duration:1},6,settings)
   await renderFilm({...track,...settings,room:world.room,base,frames:6,fps:24,signal:stop.signal,
     poseAt:i=>{const {kind,about,crowdHour,...pose}=frames[max(0,Math.min(5,round(i)))];return pose},
     onFrame({canvas},i){
       check()
       const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(canvas,0,0,w,h)
       cards[i].prepend(c);cards[i].disabled=false
     }})
   check()
   said.textContent='Choose one to stand there';more.disabled=false
   world.redraw()
 }
 more.onclick=()=>{take++;look().catch(failed)}
 layer.querySelector('[data-do=stop]').onclick=()=>leave()
 const press=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave()}}
 addEventListener('keydown',press,true)
 const deaf=world.on('scene',s=>{if(s.key!==place)leave()})
 function clear(){
   if(over)return
   over=true;stop.abort();deaf();removeEventListener('keydown',press,true);layer.remove();document.documentElement.classList.remove('filming');world.redraw()
 }
 function leave(){clear();world.turn('finds',false)}
 look().catch(failed)
 return clear
}
