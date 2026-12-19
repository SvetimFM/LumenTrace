// The tray lives above the viewfinder, never in the exported film. Earth is
// a modal dialog, so its controls must live inside that dialog while open.
export function createTray({cancel,download,release}){
 const host=document.createElement('div')
 host.id='agentTray'
 const root=host.attachShadow({mode:'open'})
 const sheet=new URL('./agent-tray.css?v=a2675409e454',import.meta.url).href
 root.innerHTML=`
  <link rel="stylesheet">
  <section aria-label="Agent capture">
   <span class="mark" aria-hidden="true"></span>
   <img class="thumb" hidden alt="">
   <div class="info">
    <strong role="status"></strong>
    <span class="detail"></span>
   </div>
   <button class="stop">Cancel</button>
   <button class="review" aria-haspopup="dialog">Review</button>
   <button class="dismiss icon" aria-label="Dismiss notification" title="Dismiss notification">×</button>
   <progress max="1" aria-label="Capture progress"></progress>
  </section>
  <dialog aria-labelledby="captureTitle">
   <div class="heading"><h2 id="captureTitle"></h2><button class="close icon" aria-label="Close review" autofocus>×</button></div>
   <div class="media"></div>
   <div class="outputs"></div>
   <div class="foot"><span></span><button class="release"></button></div>
  </dialog>`
 const $=q=>root.querySelector(q)
 $('link').href=sheet
 const panel=$('dialog'),bar=$('progress'),thumb=$('.thumb'),stop=$('.stop')
 let current
 function mount(){
   const earth=document.querySelector('#earthFlight[open]')
   const parent=earth||document.getElementById('view')||document.body
   if(parent===host.parentNode)return
   if(panel.open)closeReview()
   host.toggleAttribute('earth',!!earth)
   parent.append(host)
 }
 const observer=new MutationObserver(mount)
 function closeReview(){
   if(panel.open)panel.close()
   $('.media').replaceChildren()
   $('.outputs').replaceChildren()
 }
 function remove(id){
   if(current?.id!==id)return
   observer.disconnect()
   closeReview()
   host.remove()
   thumb.removeAttribute('src')
   current=null
 }
 function show(job,phase,title,detail){
   if(current?.id!==job.id||current?.phase!==phase){
     if(current)remove(current.id)
     current={...job,phase}
     mount()
     observer.observe(document.body,{childList:true})
     host.dataset.phase=phase
     $('strong').textContent=title
     stop.hidden=bar.hidden=phase!=='running'
     stop.disabled=false
     stop.textContent='Cancel'
     $('.dismiss').hidden=phase==='running'
     $('.review').hidden=phase!=='done'
     thumb.hidden=!job.thumbnail
     if(job.thumbnail)thumb.src=job.thumbnail
     $('.mark').hidden=!thumb.hidden
   }
   $('.detail').textContent=detail
 }
 stop.onclick=()=>{
   stop.disabled=true
   stop.textContent='Stopping…'
   cancel(current.id)
 }
 $('.dismiss').onclick=()=>remove(current.id)
 $('.close').onclick=closeReview
 panel.oncancel=e=>{e.preventDefault();closeReview()}
 panel.onclick=e=>{if(e.target===panel&&outside(e,panel))closeReview()}
 function outside(e,node){
   const b=node.getBoundingClientRect()
   return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom
 }
 for(const type of ['keydown','keyup'])host.addEventListener(type,e=>e.stopPropagation())
 function size(n){
   return n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1000))+' KB'
 }
 const format=file=>file.name.split('.').at(-1).toUpperCase()
 const label=kind=>kind==='video'?'Video':'Photo'
 $('.review').onclick=()=>{
   const {id,kind,files,thumbnail}=current
   const video=kind==='video'
   const main=files.find(f=>f.mime?.startsWith(video?'video/':'image/')&&format(f)!=='DNG')||files[0]
   const media=document.createElement(video?'video':'img')
   if(video){
     media.controls=true
     media.playsInline=true
     media.muted=true
     if(thumbnail)media.poster=thumbnail
     media.setAttribute('aria-label','Captured video')
   }else media.alt='Captured photo'
   media.src=main.url
   $('.media').replaceChildren(media)
   $('h2').textContent=label(kind)+' review'
   for(const file of files){
     const button=document.createElement('button')
     button.textContent='Save '+format(file)+' · '+size(file.bytes)
     button.title=file.name
     button.classList.toggle('primary',file===main)
     button.onclick=()=>download(file.id)
     $('.outputs').append(button)
   }
   const clear=$('.release'),note=$('.foot span')
   note.textContent='Save a copy before leaving this tab.'
   clear.textContent='Release'
   clear.onclick=()=>{
     note.textContent='Remove these files from agent access in this tab?'
     clear.textContent='Confirm release'
     clear.onclick=()=>{remove(id);release(id)}
   }
   panel.showModal()
   if(video)media.play().catch(()=>{})
 }
 return {
   progress({id,kind,fraction,label:step}){
     const value=Math.max(0,Math.min(1,Number(fraction)||0))
     show({id,kind},'running','Rendering '+label(kind).toLowerCase(),(step?step+' · ':'')+Math.floor(value*100)+'%')
     bar.value=value
   },
   done(job){
     const {files,kind}=job
     show(job,'done',label(kind)+' ready',files.map(format).join(' + ')+' · '+size(files.reduce((sum,f)=>sum+f.bytes,0)))
   },
   error({id,kind,message}){
     show({id,kind},'error',label(kind)+' stopped',message||'Capture interrupted')
   },
   remove
 }
}
