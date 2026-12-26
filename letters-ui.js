import {letters,composition,contactSheet,letterOf} from './field-letters.js?v=0e2865b371bb'

const $=id=>document.getElementById(id)
const mark='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7M3 18l6-6m12 6-6-6"/></svg>'
const nth=i=>String(i+1).padStart(2,'0')

export function lettersUI({dialog,travel,roll,openPhoto,exhibiting}){
 const button=document.createElement('button')
 button.id='letters';button.title='Six frames for June (K)';button.setAttribute('aria-label','Six frames for June')
 button.setAttribute('aria-haspopup','dialog')
 button.innerHTML=mark+'<span>Story</span>'
 $('gallery').before(button)
 const tip=document.createElement('button')
 tip.id='letterHint';tip.hidden=true
 $('tip').after(tip)
 let sheet=[],count=0,selected=0,tracking=false,unread=null,context,cover,finale=false
 try{cover=localStorage.lumenJuneCover}catch{}
 function update(){
   const previous=sheet
   sheet=contactSheet(roll())
   count=sheet.filter(Boolean).length
   if($('dialog').open&&$('lettersBook')&&sheet.some((shot,i)=>shot!==previous[i])){
     if(!prints())finale=false
     draw()
   }
   for(const b of [button,$('orbitLetters')]){
     if(!b)continue
     b.dataset.unread=String(!!unread)
     b.querySelector('span').textContent=count?'Story · '+count+'/6':'Story'
   }
 }
 function saved(item){
   const id=letterOf(item)
   if(!id)return
   unread=id
   selected=letters.findIndex(l=>l.id===id)
   update()
   return count===6?'Six frames complete · Open Story to hang your prints':'New letter from June · Open Story'
 }
 function guide(scene,w,h){
   if(!tracking||!w||!h){tip.hidden=true;return}
   const result=composition(scene,w,h)
   const entry=letters[selected]
   const visible=result?.id===entry.id
   if(tip.hidden===visible)tip.hidden=!visible
   if(!visible)return
   const text=unread===entry.id?'Read June’s reply':result.probe?.cell&&result.ok?'Centre a swimmer and take a photo':result.tip
   if(tip.textContent!==text)tip.textContent=text
   const ready=String(result.ok&&!result.probe?.cell)
   if(tip.dataset.ready!==ready)tip.dataset.ready=ready
 }
 function open(origin={}){
   context=origin
   const latest=letters.findIndex(l=>l.id===unread)
   finale=!!(prints()&&exhibiting()&&latest<0)
   if(finale)selected=letters.findIndex(l=>l.id===cover)
   else if(latest>=0)selected=latest
   else if(!tracking&&sheet.some(item=>!item))selected=sheet.findIndex(item=>!item)
   draw()
 }
 function draw(focus=false){
   const l=letters[selected],item=sheet[selected],done=count===letters.length
   if(unread===l.id){unread=null;update()}
   const note=finale?'My ticket says one way. I’m coming home on Thursday. Get the table by the window. Let’s miss the ferry again.':item?l.reply:l.request
   const view=item?'Your photograph':'Location study'
   const preview=letters.map((letter,i)=>`<button type="button" data-letter="${letter.id}"
     aria-label="${nth(i)} · ${letter.name}${sheet[i]?' · Exposed':''}" aria-pressed="${i===selected}">
     <img alt="" src="${letter.image}.jpg"><small>${nth(i)}</small>${sheet[i]?'<b aria-hidden="true"></b>':''}
     <span>${letter.place}</span></button>`).join('')
   const first=sheet.findIndex(item=>!item)
   dialog('Six frames for June',`<div id="lettersBook">
    <p class="letterIntro">Your sister June has spent eleven years on the Moon. This morning, six requests arrived from the observatory. Photograph them in any order.</p>
    <div class="letterSpread">
     <figure><img alt="${view} · ${l.place}"><figcaption>${view} &nbsp; / &nbsp; ${l.place}</figcaption></figure>
     <section>
      <small>${finale?'The last letter':(item?'Reply':'Letter')+' &nbsp; '+nth(selected)+' &nbsp; / &nbsp; 06'}</small>
      <h3>${finale?'A return ticket':l.name}</h3>
      <blockquote>“${note}”</blockquote>
      ${item?'<p class="letterDone">In your contact sheet</p>':'<p>'+l.hint+'</p>'}
      <div class="letterActions">
       ${finale?'<button id="homeLetter" class="primary">Return to the café</button>':item&&done?'<button id="hangLetters" class="primary">Hang all six</button>':
         item?'<button id="nextLetter" class="primary">Next letter</button>':''}
       <button id="visitLetter" class="${item?'secondary':'primary'}">${item?'Retake':'Visit '+l.place}</button>
       ${item?'<button id="letterPrint" class="secondary">View photo</button>':''}
      </div>
     </section>
    </div>
    <div class="letterProofs">${preview}</div>
    <div class="letterFoot"><span>${count} / 6 &nbsp; · &nbsp; ${done?'Choose a frame above to centre the exhibition.':'Your latest matching photos stay in this browser.'}</span>
    <button id="resumeLetters">${tracking?'Hide hints':'Resume exploring'}</button></div>
   </div>`,true,true)
   const main=$('lettersBook').querySelector('figure img')
   main.src=item?.url||l.image+'.jpg'
   for(const [i,b] of [...$('lettersBook').querySelectorAll('[data-letter]')].entries()){
     if(sheet[i])b.querySelector('img').src=sheet[i].url
     b.onclick=()=>{finale=false;selected=i;draw(true)}
   }
   if(focus)$('lettersBook').querySelector('[aria-pressed=true]').focus({preventScroll:true})
   const next=$('nextLetter')
   if(next)next.onclick=()=>{selected=first;draw(true)}
   $('resumeLetters').onclick=()=>{tracking=false;tip.hidden=true;$('dialog').close()}
   $('visitLetter').onclick=()=>{tracking=true;tip.hidden=true;unread=null;leave(()=>travel(l),l.destination==='earth')}
   if(item)$('letterPrint').onclick=()=>leave(()=>openPhoto(item))
   if(finale)$('homeLetter').onclick=()=>leave(()=>travel({destination:'reunion'}))
   else if(done)$('hangLetters').onclick=()=>{
     cover=l.id;tracking=false;tip.hidden=true;unread=null
     try{localStorage.lumenJuneCover=cover}catch{}
     leave(()=>travel({destination:'exhibition'}))
   }
 }
 async function leave(action,orbit=false){
   const {exit,recenter}=context
   context={}
   $('dialog').close()
   if(orbit&&recenter){recenter();return}
   if(exit)await exit()
   await action()
 }
 function insert(origin){
   const link=document.createElement('button')
   link.id='storyLink'
   link.innerHTML=mark+'<strong>Six frames for June</strong><span>'+count+' / 6</span>'
   $('worldNote').before(link)
   link.onclick=()=>open(origin)
 }
 function prints(){
   if(!cover||count!==letters.length)return null
   const i=letters.findIndex(l=>l.id===cover)
   if(i<0)return null
   // Local slots 12–17 face the far shore. Put the chosen print at 14.
   return sheet.map((_,j)=>sheet[(i+j+4)%6])
 }
 update()
 return {open,guide,update,saved,prints,insert,button,tip,get tracking(){return tracking}}
}
