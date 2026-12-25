// Then and now: one place in two years with a line between them that somebody can drag.
// Left of the line lies the picture that was there when they were asked for, right of it
// the camera goes on. It holds for as long as the camera stands still: from another place
// the two would not fit each other.
import {months} from './calendar.js?v=21db25e10399'
const {min,max,round}=Math
// Where the camera stands and how it looks. The year is not part of it, nor the sun of the day.
export const stance=s=>JSON.stringify([s.key,s.type,s.sensor??0,s.portrait??0,s.lens,s.yaw,s.pitch,s.roll??0,s.target,round(4*(s.hour??0)),!!s.inspect,!!s.home,!!s.field])
// Two years, or two months of one year.
export function names(one,two){
 const [a,b]=[one,two].map(d=>d.slice(0,4))
 return a===b&&one.slice(5,7)!==two.slice(5,7)?[one,two].map(d=>months[+d.slice(5,7)-1]):[a,b]
}
const limit=t=>min(.98,max(.02,t))
// layer: over the picture. film(): the canvas that shows it. Returns what the dial needs.
export function pair(layer,film,doc=document){
 let ready=null,held=null,at=.5
 const small=doc.createElement('canvas'),eye=small.getContext('2d',{alpha:false,willReadFrequently:true})
 small.width=small.height=8
 const box=Object.assign(doc.createElement('div'),{className:'thenNow',hidden:true})
 box.innerHTML='<div class="thenHeld"></div><b></b><b></b><div class="thenLine" role="slider" tabindex="0" aria-label="Line between then and now" aria-valuemin="0" aria-valuemax="100"><i></i></div>'
 const [back,left,right,line]=box.children
 layer.prepend(box)
 function draw(){
   back.style.clipPath=`inset(0 ${100-100*at}% 0 0)`
   line.style.left=100*at+'%'
   line.setAttribute('aria-valuenow',round(100*at))
   line.setAttribute('aria-valuetext',`${left.textContent} up to ${round(100*at)} percent, then ${right.textContent}`)
 }
 function fit(){
   const from=film()
   if(!held||!from)return
   const a=from.getBoundingClientRect(),b=box.getBoundingClientRect()
   Object.assign(held.sheet.style,{left:a.left-b.left+'px',top:a.top-b.top+'px',width:a.width+'px',height:a.height+'px'})
 }
 // A canvas of the graphics card can only be read while its frame is up, so a copy is
 // taken when a picture comes up, four in a second at most. An empty one is never kept.
 function look(scene,now=performance.now()){
   const from=film(),stands=stance(scene)
   if(!from?.width)return false
   if(ready?.date===scene.date&&ready.stands===stands&&now-ready.now<250)return true
   const sheet=ready?.sheet??Object.assign(doc.createElement('canvas'),{ariaHidden:'true'}),k=min(1,1920/max(from.width,from.height))
   sheet.width=round(from.width*k);sheet.height=round(from.height*k)
   ready=null
   try{sheet.getContext('2d',{alpha:false}).drawImage(from,0,0,sheet.width,sheet.height)}catch{return false}
   eye.drawImage(sheet,0,0,8,8)
   if(!eye.getImageData(0,0,8,8).data.some((v,i)=>i%4<3&&v>0))return false
   ready={sheet,date:scene.date,stands,now}
   return true
 }
 function drop(){
   if(!held)return false
   held.sheet.remove();held=null;box.hidden=true
   return true
 }
 function hold(scene){
   if(ready?.stands!==stance(scene)||ready.date!==scene.date)return false
   drop();held=ready;ready=null;at=.5
   back.replaceChildren(held.sheet);box.hidden=false
   fit();say(scene.date)
   return true
 }
 function say(date){if(held){[left.textContent,right.textContent]=names(held.date,date);draw()}}
 const move=to=>{at=limit(to);draw()}
 line.onkeydown=e=>{
   const by={ArrowLeft:-.05,ArrowDown:-.05,ArrowRight:.05,ArrowUp:.05}[e.key],to=e.key==='Home'?0:e.key==='End'?1:by&&at+by
   if(to===undefined)return
   e.preventDefault();e.stopPropagation();move(to)
 }
 let hand=false
 line.onpointerdown=e=>{hand=true;line.setPointerCapture(e.pointerId);e.stopPropagation()}
 line.onpointermove=e=>{if(!hand)return;const r=box.getBoundingClientRect();move((e.clientX-r.left)/r.width)}
 line.onpointerup=line.onpointercancel=()=>{hand=false}
 addEventListener('resize',fit)
 return {look,hold,drop,say,held:()=>held?.date??null,fits:scene=>!held||held.stands===stance(scene),end(){removeEventListener('resize',fit);drop();box.remove()}}
}
