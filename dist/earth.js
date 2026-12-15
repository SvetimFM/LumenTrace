import {earthRenderer,orbitView,surface} from './earth-render.js'
import {timeLabel,wrap} from './mapdata.js'
import {universe} from './continuum.js'

const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const arrow=svg('M12 3v17m-7-7 7 7 7-7'),pause=svg('M9 5v14m6-14v14')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=x=>(3-2*x)*x*x
const decimal=new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
export function heightLabel(h){
 return h<1?Math.round(h*1000)+' m':decimal.format(h>=20?Math.round(h):h)+' km'
}
const sheet=new URL('./earth.css',import.meta.url).href
const defaults=universe()
let current
export async function earthFlight({
 seed=defaults.root,date=defaults.date,hour=defaults.hour,weather=defaults.weather,
 time=defaults.time,wind=defaults.wind,rain=defaults.rain,lat=surface.lat,lon=surface.lon,
 onLand=()=>{},onClose=()=>{}
}={}){
 if(current?.isConnected)return
 if(!document.querySelector('link[data-earth]')){
   const style=document.createElement('link')
   style.rel='stylesheet';style.href=sheet;style.dataset.earth=''
   document.head.append(style)
 }
 const box=current=document.createElement('dialog')
 box.id='earthFlight'
 box.setAttribute('aria-label','Earth to Seattle')
 const $=q=>box.querySelector(q)
 const state={seed,date,hour,weather,time,wind,rain,lat,lon,dx:0,dy:0,progress:0}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const abort=new AbortController()
 let engine,canvas,raf,idle,descent,landing=false,closed=false
 box.innerHTML=`
  <canvas aria-label="Earth in orbit. Drag to rotate, scroll or pinch to change altitude."></canvas>
  <div class="efShade"></div>
  <div class="efHead">
    <span class="efBrand"><img src="iris.svg" alt="">Lumen <i></i><b>Convergence</b></span>
    <span class="efMeta"></span>
    <button type="button" class="efReset" title="Return to orbit" aria-label="Return to orbit">${svg('M4 11a8 8 0 1 1 3 7M4 4v7h7')}</button>
    <button type="button" class="efPhoto" title="Save orbital view" aria-label="Save orbital view" disabled>${svg('M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2m12 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0')}</button>
    <button type="button" class="efClose" title="Close" aria-label="Close flight">${svg('M6 6l12 12M6 18 18 6')}</button>
  </div>
  <div class="efMark" hidden><i></i><span>Seattle</span></div>
  <div class="efStatus" role="status">Mapping Earth…</div>
  <div class="efFoot">
    <div class="efPlace">
      <div class="efCoords"></div>
      <h1 tabindex="-1" autofocus>Seattle</h1>
      <div class="efActions"><button type="button" class="efGo" disabled>${arrow}Descend</button><button type="button" class="efSkip">Skip to street</button></div>
    </div>
    <div class="efLevel">
      <div><span class="efZone">Earth orbit</span><output>13,500 km</output></div>
      <input type="range" min="0" max="1000" step="1" value="0" aria-label="Descent to the waterfront">
      <div class="efHelp">Drag to orbit · Scroll to descend</div>
    </div>
  </div>
  <a class="efCredit" href="credits.txt" target="_blank" rel="noopener">Natural Earth · © OpenStreetMap contributors</a>`
 const go=$('.efGo'),slider=$('input'),status=$('.efStatus'),marker=$('.efMark')
 const msg=text=>{status.textContent=text;status.hidden=!text}
 $('.efCoords').textContent=lat.toFixed(4)+'° N   '+Math.abs(lon).toFixed(4)+'° W'
 $('.efMeta').textContent=new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+'  ·  '+timeLabel(hour)+' PT'
 document.body.append(box)
 box.showModal()
 function cleanup(){
   if(closed)return
   closed=true;abort.abort();cancelAnimationFrame(raf);clearTimeout(idle)
   engine?.dispose()
   engine=null
   if(current===box)current=null
   box.close();box.remove()
   if(!landing)onClose()
 }
 box.onclose=cleanup
 box.oncancel=e=>{e.preventDefault();if(!landing)cleanup()}
 $('.efClose').onclick=()=>{if(!landing)cleanup()}
 async function land(){
   if(landing||closed)return
   landing=true;descent=null;cancelAnimationFrame(raf);clearTimeout(idle)
   box.querySelectorAll('button,input').forEach(b=>b.disabled=true)
   msg('Arriving at the waterfront…')
   try{
     await onLand()
     if(!reduced)await box.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).finished
   }catch(e){
     console.warn('Waterfront entry failed',e)
     landing=false
   }finally{cleanup()}
 }
 $('.efSkip').onclick=land
 function draw(settled=false){
   if(!engine||closed||landing)return
   const w=box.clientWidth,h=box.clientHeight
   if(w<1||h<1)return
   const ratio=Math.min(devicePixelRatio||1,Math.sqrt((settled?engine.limit:engine.live)/(w*h)))
   const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio))
   if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
   const view=orbitView(state,width,height)
   engine.paint(view)
   const H=view.camera[3],label=heightLabel(H)
   slider.value=Math.round(state.progress*1000)
   slider.setAttribute('aria-valuetext',label+' above Earth')
   $('output').textContent=label
   const zone=H>1500?'Earth orbit':H>180?'Pacific Northwest':H>19?'Puget Sound':H>1.2?'Elliott Bay':'Waterfront'
   if($('.efZone').textContent!==zone)$('.efZone').textContent=zone
   const [x,y]=view.marker||[-1,-1],u=x/width,v=y/height
   marker.hidden=u<.04||u>.96||v<.14||v>.72
   marker.style.left=u*100+'%';marker.style.top=v*100+'%'
   marker.classList.toggle('efLeft',u>.68)
   marker.classList.toggle('efSmall',H<1.5)
   const hint=state.progress<.27?'Drag to orbit · Scroll to descend':'Drag vertically to change altitude'
   if($('.efHelp').textContent!==hint)$('.efHelp').textContent=hint
   canvas.style.cursor=state.progress<.27?'grab':'ns-resize'
   if(!descent&&!settled){
     clearTimeout(idle)
     idle=setTimeout(()=>draw(true),180)
   }
 }
 function request(){
   cancelAnimationFrame(raf)
   raf=requestAnimationFrame(()=>draw())
 }
 function running(value){
   go.innerHTML=value?pause+'Pause':arrow+(state.progress>=.999?'Land':state.progress?'Resume':'Descend')
 }
 function pauseFlight(){
   if(descent){descent=null;cancelAnimationFrame(raf);request()}
   running(false)
 }
 function manual(progress){
   if(landing)return
   state.progress=clamp(progress);state.dx=0;state.dy=0
   pauseFlight();request()
 }
 function tick(now){
   if(!descent||landing||closed)return
   const d=descent
   d.start??=now
   const t=clamp((now-d.start)/d.duration)
   const a=smooth(clamp(t*5))
   state.dx=d.dx*(1-a);state.dy=d.dy*(1-a)
   state.progress=d.from+(1-d.from)*(.74*t+.26*smooth(t))
   draw()
   if(t===1)land()
   else raf=requestAnimationFrame(tick)
 }
 function toggle(){
   if(!engine||landing||closed)return
   if(descent){pauseFlight();return}
   if(reduced||state.progress>=.999){land();return}
   clearTimeout(idle);cancelAnimationFrame(raf)
   descent={from:state.progress,dx:state.dx,dy:state.dy,duration:Math.max(850,8600*(1-state.progress))}
   running(true);raf=requestAnimationFrame(tick)
 }
 go.onclick=toggle
 slider.oninput=()=>manual(+slider.value/1000)
 $('.efReset').onclick=()=>manual(0)
 $('.efPhoto').onclick=()=>{
   if(!engine||landing)return
   pauseFlight();draw(true)
   const a=document.createElement('a')
   a.href=canvas.toDataURL('image/jpeg',.97)
   a.download='Lumen-Earth-'+seed+'-'+Math.round(state.progress*1000)+'.jpg'
   a.click()
 }
 const points=new Map()
 function orbit(x,y){
   if(landing)return
   // Keep near-field navigation inside the range covered by the local chart.
   const m=clamp(1-state.progress/.27)
   if(!m)return
   state.dx=wrap(state.dx-x*m*m)
   state.dy=clamp(state.dy+y*m*m,-115,40)
   pauseFlight();request()
 }
 box.onkeydown=e=>{
   e.stopPropagation()
   if(landing||e.altKey||e.metaKey||e.ctrlKey||e.target===slider)return
   if(e.key==='ArrowLeft')orbit(7,0)
   else if(e.key==='ArrowRight')orbit(-7,0)
   else if(e.key==='ArrowUp')manual(state.progress-.025)
   else if(e.key==='ArrowDown')manual(state.progress+.025)
   else if(e.key===' '&&e.target.tagName!=='BUTTON')toggle()
   else return
   e.preventDefault()
 }
 box.onkeyup=e=>e.stopPropagation()
 window.addEventListener('resize',()=>{if(!descent)request()},{signal:abort.signal})
 try{
   engine=await earthRenderer($('canvas'),state,abort.signal)
   if(closed||landing){engine.dispose();engine=null;return}
   canvas=$('canvas')
   canvas.onwheel=e=>{
     e.preventDefault()
     manual(state.progress+clamp(e.deltaY*(e.deltaMode?16:1)*.00025,-.08,.08))
   }
   canvas.onpointerdown=e=>{
     if(landing)return
     canvas.setPointerCapture(e.pointerId)
     points.set(e.pointerId,e)
     pauseFlight()
   }
   function span(){
     const [a,b]=points.values()
     return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
   }
   canvas.onpointermove=e=>{
     const p=points.get(e.pointerId)
     if(!p||landing)return
     const prev=points.size===2?span():0
     points.set(e.pointerId,e)
     if(prev)manual(state.progress+Math.log(span()/prev)/12.73)
     else if(state.progress<.27){
       const speed=145/Math.min(box.clientWidth,box.clientHeight)
       orbit((e.clientX-p.clientX)*speed,(e.clientY-p.clientY)*speed)
     }else manual(state.progress+(e.clientY-p.clientY)/box.clientHeight)
   }
   canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>points.delete(e.pointerId)
   canvas.ondblclick=toggle
   canvas.onwebglcontextlost=()=>{
     if(closed||landing)return
     pauseFlight();go.disabled=true;$('.efPhoto').disabled=true
     msg('Orbit interrupted. Skip to street to keep exploring.')
   }
   msg('')
   draw()
   go.disabled=false;$('.efPhoto').disabled=false
 }catch(e){
   if(!closed&&!landing){console.warn('Orbit unavailable',e);msg('Orbit unavailable. Skip to street to explore Seattle.')}
 }
}
