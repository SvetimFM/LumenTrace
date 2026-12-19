// The selected surface is fixed for this take. Never capture the composited
// page or its overlay. Only render() can supply encoder frames.
import {videoFormats} from './agent-video.js?v=85795f56c66f'
import {stops,stopLabels,describeDepth,landmark,minimumField} from './matter-depth.js?v=85795f56c66f'

const names={earth:'Earth',camera:'Camera',macro:'Macro',current:'Current view',
 ...Object.fromEntries(stops.map((s,i)=>[s,stopLabels[i]]))}
const select=(label,name,values)=>`<label>${label}<select name="${name}">${values.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`
const even=n=>Math.max(32,Math.round(n/2)*2)
function setup(f,aspect){
 const side=+f.side.value,a=+f.aspect.value||aspect
 return {from:f.from.value,to:f.to.value,seconds:+f.seconds.value,
   width:a>=1?side:even(side*a),height:a<=1?side:even(side/a),
   fps:+f.fps.value,samples:+f.samples.value,format:f.format.value,roundTrip:f.roundTrip.checked,
   ...f.loop.checked&&{loop:true}}
}
export function openScaleFilm({room,scene,slide,earth,render,microscope=false}){
 if(document.getElementById('scaleFilm'))return
 if(!document.getElementById('scaleFilmStyle')){
   const link=document.createElement('link')
   link.id='scaleFilmStyle'
   link.rel='stylesheet'
   link.href=new URL('./scale-controls.css?v=85795f56c66f',import.meta.url).href
   document.head.append(link)
 }
 const source=microscope?document.querySelector('#matter canvas'):
   room?.live&&!room.live.hidden?room.live:room?.canvas
 const aspect=(source?.clientWidth/source?.clientHeight)||room?.aspect||16/9
 const levels=[...stops]
 if(scene)levels.unshift('camera','macro')
 if(scene&&earth)levels.unshift('earth')
 if(microscope)levels.push('current')
 const labels=slide.material>=5?{...names,molecule:'Lattice'}:names
 const choices=levels.map(key=>[key,labels[key]])
 const box=document.createElement('dialog')
 box.id='scaleFilm'
 box.setAttribute('aria-labelledby','scaleFilmTitle')
 box.innerHTML=`<div class="dialogTitle">
   <h2 id="scaleFilmTitle">Scale film</h2>
   <button type="button" aria-label="Close film" autofocus>${icon('close')}</button>
 </div>
 <form>
   <div class="sfGrid">
     <div class="sfView">
       <div class="sfScreen">
         <canvas aria-label="Film preview"></canvas>
         <video playsinline controls muted aria-label="Play finished film" hidden></video>
         <span class="sfBadge">Selection</span>
       </div>
       <div class="sfCaption"></div>
     </div>
     <fieldset>
       <div class="sfRoute">
         ${select('From','from',choices)}
         <button class="sfSwap" type="button" aria-label="Reverse zoom" title="Reverse zoom">
           <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
             <path d="M3 8h18l-4-4M21 16H3l4 4"/>
           </svg>
         </button>
         ${select('To','to',choices)}
       </div>
       <div class="sfTrip">
         <label title="Follow the same route in reverse"><input type="checkbox" name="roundTrip">Return trip</label>
         <span>End where you started</span>
         <label hidden title="Use an artistic transition from quarks to Earth"><input type="checkbox" name="loop">Loop to Earth</label>
       </div>
       <label>Seconds<input name="seconds" type="number" inputmode="numeric" min="1" max="60" step="1" value="8" required></label>
       ${select('Frame rate','fps',[12,24,30].map(n=>[n,n+' fps']))}
       ${select('Aspect ratio','aspect',[[16/9,'16 ∶ 9'],[0,'Viewfinder'],[9/16,'9 ∶ 16'],[1,'Square'],[40/17,'Cinema']])}
       ${select('Long edge','side',[480,960,1280,1920].map(n=>[n,n+' px']))}
       ${select('Camera quality','samples',[[1,'1 sample'],[4,'4 samples'],[16,'16 samples']])}
       ${select('Format','format',[])}
     </fieldset>
   </div>
   <progress aria-label="Film progress" value="0" max="1" hidden></progress>
   <div class="sfFooter">
     <div><span class="sfSummary"></span><span class="sfStatus" role="status"></span></div>
     <button class="primary" type="submit" disabled>${icon('film')} Render film</button>
     <button class="secondary sfCancel" type="button" hidden>Cancel</button>
     <button class="secondary sfEdit" type="button" hidden>New take</button>
     <a class="primary" download hidden>${icon('download')} Save video</a>
   </div>
 </form>`
 const $=q=>box.querySelector(q),form=$('form'),f=form.elements,fieldset=$('fieldset')
 const canvas=$('canvas'),badge=$('.sfBadge'),video=$('video'),save=$('a')
 const start=$('[type=submit]'),cancel=$('.sfCancel'),edit=$('.sfEdit'),close=$('.dialogTitle button')
 const message=$('.sfStatus'),meter=$('progress'),summary=$('.sfSummary')
 let active,url
 f.from.value=microscope?'current':levels[0]
 f.to.value=microscope&&slide.deep?.nm<=minimumField?levels[0]:'quarks'
 const {name,atom}=describeDepth(slide)
 // A named model and the exact microscope view can share the same width.
 // The renderer would have nowhere to travel between those endpoints.
 const currentStop=slide.deep?stops.find(key=>Math.abs(landmark(slide,key)/slide.deep.nm-1)<1e-10):
   !slide.z?'slide':null
 const equivalent=key=>key==='current'&&currentStop?currentStop:key
 function settings(event){
   const canLoop=f.from.value==='earth'&&f.to.value==='quarks'
   if(!canLoop||event?.target===f.roundTrip)f.loop.checked=false
   if(f.loop.checked)f.roundTrip.checked=false
   f.loop.parentElement.hidden=!canLoop
   $('.sfTrip span').hidden=canLoop
   const same=equivalent(f.from.value)===equivalent(f.to.value),options=setup(f,aspect)
   const {seconds,width,height,fps,from,to}=options
   const model=[from,to].some(k=>stops.includes(k)||k==='current')
   $('.sfCaption').textContent=options.loop?'An artistic transition joins the quark model to Earth.':model?`Illustrative model · ${name} → ${atom}`:'The camera moves while the scene stays still.'
   summary.textContent=`${width} × ${height} · ${seconds*fps} frames · Silent`
   start.disabled=!f.format.value||same||!f.seconds.validity.valid
   if(f.format.value)message.textContent=same?'Choose two different scales.':
     !f.seconds.validity.valid?'Set a duration of 1–60 seconds.':
     width*height*fps*seconds*options.samples>1.2e8?'High quality can take several minutes.':''
 }
 function preview(frame){
   if(!frame?.width||!frame.height)return
   const s=Math.min(1,960/Math.max(frame.width,frame.height))
   const w=Math.max(1,Math.round(s*frame.width)),h=Math.max(1,Math.round(s*frame.height))
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   canvas.getContext('2d').drawImage(frame,0,0,w,h)
 }
 function mode(state){
   const running=state==='running',review=state==='review'
   box.classList.toggle('sfReview',review)
   fieldset.hidden=review;fieldset.disabled=running
   meter.hidden=cancel.hidden=!running
   close.disabled=running
   start.hidden=running||review
   video.hidden=edit.hidden=save.hidden=!review
   canvas.hidden=badge.hidden=review
   if(!running&&!review){
     badge.textContent='Selection'
     try{preview(source)}catch{badge.textContent='Preview unavailable'}
     settings()
   }
 }
 function release(){
   if(!url)return
   video.pause();video.loop=false;video.removeAttribute('src');video.load()
   URL.revokeObjectURL(url);url=null;save.removeAttribute('href')
 }
 function stop(){
   if(!active)return
   cancel.disabled=true
   message.textContent='Stopping…'
   active.abort()
 }
 form.oninput=settings
 $('.sfSwap').onclick=()=>{
   const from=f.from.value
   f.from.value=f.to.value;f.to.value=from
   settings()
 }
 edit.onclick=()=>{release();mode('setup');f.from.focus()}
 close.onclick=()=>box.close()
 cancel.onclick=stop
 form.onsubmit=async e=>{
   e.preventDefault()
   if(active||start.hidden||start.disabled||!box.open)return
   const options=setup(f,aspect),{from,to,format,seconds,fps}=options
   active=new AbortController()
   const {signal}=active
   mode('running');cancel.disabled=false;cancel.focus()
   message.textContent='Preparing film…';meter.value=0
   try{
     const blob=await render({...options,signal,
       progress:(fraction,label)=>{
         if(signal.aborted)return
         meter.value=fraction
         message.textContent=(label||'Rendering')+' · '+Math.floor(meter.value*100)+'%'
       },
       onFrame:(frame,i)=>{
         if(signal.aborted)return
         preview(frame)
         badge.textContent=`Frame ${i+1} / ${fps*seconds}`
       }
     })
     if(!box.open)return
     signal.throwIfAborted()
     url=URL.createObjectURL(blob)
     video.loop=!!options.loop
     save.href=video.src=url
     save.download=`Lumen-${from}-to-${to}${options.loop?'-loop':''}.${format}`
     mode('review')
     const size=blob.size<1e6?Math.ceil(blob.size/1e3)+' KB':(blob.size/1e6).toFixed(1)+' MB'
     message.textContent=`${format.toUpperCase()} · ${size} · Save before closing.`
     $('.sfCaption').textContent=`${labels[from]} ${options.roundTrip?'⇄':'→'} ${labels[to]} · ${seconds} s · ${fps} fps${options.loop?' · Loop':''}`
     video.play().catch(()=>{})
     save.focus()
   }catch(err){
     if(!box.open)return
     release();mode('setup')
     message.textContent=signal.aborted?'Render cancelled.':err.message||'Could not render this film.'
     start.focus()
   }finally{active=null}
 }
 // Keep the native dialog focus trap and Escape behavior. An in-flight
 // Escape cancels only this take, leaving the camera and slide untouched.
 for(const type of ['keydown','keyup'])box.addEventListener(type,e=>e.stopPropagation())
 box.oncancel=e=>{if(active){e.preventDefault();stop()}}
 document.body.append(box);box.showModal()
 const done=new Promise(resolve=>box.onclose=()=>{
   stop();release();box.remove();resolve()
 })
 message.textContent='Checking video support…'
 mode('setup')
 videoFormats().catch(()=>[]).then(formats=>{
   if(!box.open)return
   for(const type of ['mp4','webm'])if(formats.includes(type))f.format.add(new Option(type.toUpperCase(),type))
   if(!formats.length)message.textContent='Video export requires WebCodecs on HTTPS or localhost. Try another browser.'
   settings()
 })
 return done
}
