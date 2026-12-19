import {enterOrbit} from './scale-loop.js?v=85795f56c66f'
import {ceiling,transition,orbitProgress} from './earth-flight.js?v=85795f56c66f'
import {earthCamera} from './earth-camera.js?v=85795f56c66f'
import {earthAgent} from './earth-agent.js?v=85795f56c66f'
import {earthScene,surface} from './earth-render.js?v=85795f56c66f'
import {chartAt,chartRadius,instant,landing,localClock,orbitView,panEarth,pickEarth,pinAt,pins,projectPin} from './earth-navigation.js?v=85795f56c66f'
import {timeLabel} from './mapdata.js?v=85795f56c66f'
import {universe} from './continuum.js?v=85795f56c66f'

const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const arrow=svg('M12 3v17m-7-7 7 7 7-7'),close=svg('M6 6l12 12M6 18 18 6')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const decimal=new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
export function heightLabel(h){
 return h<1?Math.round(h*1000)+' m':decimal.format(h>=20?Math.round(h):h)+' km'
}
const sheet=new URL('./earth.css?v=85795f56c66f',import.meta.url).href
const defaults=universe()
let current
export async function earthFlight({
 seed=defaults.root,date=defaults.date,hour=defaults.hour,weather=defaults.weather,
 time=defaults.time,wind=defaults.wind,rain=defaults.rain,lat=surface.lat,lon=surface.lon,
 film=0,wb=5400,iso=100,sensor=0,ev=0,raw=1,coating=0,
 module=null,yaw=0,departure=null,loopFrame=null,localSite=null,districts=null,initialState=null,onSave=null,onReview=null,onExplore=null,onStory=null,onStoryReady=null,onPairs=null,onLand=()=>{},onClose=()=>{},onAgent=null
}={}){
 if(current?.isConnected)return
 if(!document.querySelector('link[data-earth]')){
   const style=document.createElement('link')
   style.rel='stylesheet';style.href=sheet;style.dataset.earth=''
   document.head.append(style)
 }
 const box=current=document.createElement('dialog')
 box.id='earthFlight'
 box.setAttribute('aria-label','Earth · Choose a landing point')
 const $=q=>box.querySelector(q)
 const source={seed,date,hour,weather,time,wind,rain,lat,lon,districts}
 const utc=instant(source)
 let pin=pinAt(clamp(initialState?.lat??lat,-85,85),initialState?.lon??lon)||pins[0]
 const state=initialState?structuredClone(initialState):
    {lat:pin.lat,lon:pin.lon,yaw,progress:departure?transition:0,eye:departure?{lat,lon}:null}
 const held=new Set(departure?.held?['e']:[])
 let lift=0,last=0
 const stopLift=()=>{held.clear();cancelAnimationFrame(lift);lift=0}
 const moving=()=>Number(held.has('q'))-Number(held.has('e'))
 function fly(t){
   lift=0
   if(!moving()||closed||landingNow||!picker.hidden)return
   const dt=clamp((t-last)/1000,.002,.09)
   last=t
   manual(state.progress+moving()*dt*(held.has('shift')?.45:.19),false,true)
   if(!landingNow&&moving()&&state.progress>0)lift=requestAnimationFrame(fly)
 }
 function engage(){
   if(engine&&!lift&&moving()&&!landingNow){last=performance.now();lift=requestAnimationFrame(fly)}
 }
 const abort=new AbortController()
 let engine,canvas,exposure,raf,idle,timer,landingNow=false,closed=false,selected=false
 box.innerHTML=`
  <canvas aria-label="Earth. Drag to orbit, tap to place a pin, scroll or pinch to change altitude."></canvas>
  <div class="efShade"></div>
  <div class="efMarks">${pins.map(p=>'<button type="button" hidden title="'+p.name+'" aria-label="Select '+p.name+'" data-city="'+p.city+'"></button>').join('')}</div>
  <div class="efMark" hidden><i></i><span></span></div>
  <div class="efHead">
    <span class="efBrand"><img src="iris.svg" alt="">Lumen <i></i><b>Earth</b></span>
    <button class="efExplore" type="button" ${onExplore?'':'hidden'}>Explore</button>
    <button id="orbitLetters" type="button" aria-haspopup="dialog" aria-label="Six frames for June" title="Six frames for June (K)" ${onStory?'':'hidden'}>${svg('M2 5h20v14H2zM2 6l10 7 10-7')}<span>Story</span></button>
    <span class="efMeta"></span>
    <button type="button" class="efReset" title="Return to orbit above the pin" aria-label="Return to orbit">${svg('M4 11a8 8 0 1 1 3 7M4 4v7h7')}</button>
    <button type="button" class="efPhoto" title="Save orbital view" aria-label="Save orbital view" disabled>${svg('M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2m12 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0')}</button>
    <button type="button" class="efClose" title="Close" aria-label="Close globe">${close}</button>
  </div>
  <span class="efFilm" hidden></span>
  <div class="efStatus" role="status">Mapping Earth…</div>
  <div class="efFoot">
    <div class="efPlace">
      <button type="button" class="efCoords" title="Center the selected pin"></button>
      <h1 tabindex="-1" autofocus></h1>
      <p class="efHint"></p>
      <div class="efActions">
        <button type="button" class="efGo">${arrow}Land here</button>
        <button type="button" class="efPlaces" aria-expanded="false" aria-controls="efPicker">Earth map ${svg('M6 15l6-6 6 6')}</button>
      </div>
    </div>
    <div class="efLevel">
      <div><span class="efZone">Altitude</span><output>13,500 km</output></div>
      <input type="range" min="0" max="1000" step="1" value="0" aria-label="Zoom from orbit to the surface">
      <div class="efScales"><button data-zoom="0">Orbit</button><button data-zoom=".36">Region</button><button data-zoom=".82">Street</button></div>
    </div>
  </div>
  <a class="efCredit" href="credits.txt" target="_blank" rel="noopener">Natural Earth · © OpenStreetMap contributors</a>
  <div class="efBackdrop" hidden>
    <section id="efPicker" aria-label="Places">
      <div><h2>Places</h2><button type="button" class="efDismiss" aria-label="Close places">${close}</button></div>
      <div class="efCities">${pins.map(p=>'<button type="button" data-city="'+p.city+'"><img alt="" src="city'+p.i+'.jpg"><span>'+p.name+'<small>'+p.place+'</small></span><time>'+timeLabel(localClock(utc,p).hour)+'</time></button>').join('')}</div>
      <button type="button" class="efPairs" ${onPairs?'':'hidden'}>Above and below · Photograph a city pair</button>
      <form>
       <label>Latitude<input aria-label="Latitude" type="number" step="any" required min="-85" max="85"></label>
       <label>Longitude<input aria-label="Longitude" type="number" step="any" required min="-180" max="180"></label>
       <button type="submit">Set pin</button>
      </form>
      <p>Tap the globe or enter coordinates between 85° S and 85° N. The six city maps are bundled. For other pins, landing or flying below 2 km requests regional map and elevation tiles from OpenFreeMap and AWS. When unavailable, Lumen generates terrain.</p>
    </section>
  </div>`
 const go=$('.efGo'),slider=$('[type=range]'),status=$('.efStatus'),marker=$('.efMark'),picker=$('.efBackdrop')
 const cityButtons=[...$('.efMarks').children]
 const cityRows=[...$('.efCities').children]
 const msg=(text,temporary=false)=>{
   clearTimeout(timer)
   status.textContent=text;status.hidden=!text
   if(temporary)timer=setTimeout(()=>msg(''),2300)
 }
 document.body.append(box)
 box.showModal()
 const reveal=enterOrbit(box,loopFrame)
 onStoryReady?.()
 function cleanup(){
   if(closed)return
   closed=true;stopLift();abort.abort();cancelAnimationFrame(raf);clearTimeout(idle);clearTimeout(timer)
   exposure?.dispose()
   onAgent?.(null)
   engine=null
   if(current===box)current=null
   box.close();box.remove()
   if(!landingNow)onClose()
 }
 $('.efExplore').onclick=()=>{
   if(landingNow||exposure?.saving)return
   stopLift()
   onExplore(cleanup,()=>manual(0,true),frameCity)
 }
 $('#orbitLetters').onclick=()=>{
   if(landingNow||exposure?.saving||!onStory)return
   stopLift()
   onStory(cleanup,()=>manual(0,true))
 }
 box.onclose=cleanup
 box.oncancel=e=>{e.preventDefault();if(!landingNow)picker.hidden?cleanup():places(false)}
 $('.efClose').onclick=()=>{if(!landingNow)cleanup()}
 go.onclick=()=>land(pin)
 async function land(point,bridge){
   if(landingNow||closed)return
   exposure?.clear()
   landingNow=true;cancelAnimationFrame(raf);clearTimeout(idle)
   box.querySelectorAll('button,input').forEach(b=>b.disabled=true)
   if(bridge){
     clearTimeout(timer);status.hidden=true
     timer=setTimeout(()=>msg(point.city?'Resolving the district…':'Loading the local map…'),600)
   }else msg(point.city?'Landing in '+point.name+'…':'Loading the selected map…')
   try{
     const result=await onLand(landing(source,point),bridge)
     if(result===false)throw Error('Landing unavailable')
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
       const shift=bridge?.offset||0
       await box.animate([{opacity:1},{opacity:0,transform:'translateY('+shift+'px)'}],{duration:bridge?360:240,fill:'forwards'}).finished
     }
     const resume=bridge&&held.has('q'),fast=held.has('shift')
     cleanup()
     if(typeof result==='function')result(resume,fast)
   }catch(e){
     console.warn('Ground entry failed',e)
     landingNow=false
     box.querySelectorAll('button,input').forEach(b=>b.disabled=false)
     $('.efPhoto').disabled=!engine
     msg('Could not open this area. Select a different location.',true)
   }
 }
 function places(open){
   if(landingNow)return
   if(open)stopLift()
   picker.hidden=!open
   $('.efPlaces').setAttribute('aria-expanded',open)
   for(const el of box.children)if(el!==picker)el.inert=open
   if(open){
     $('[aria-label=Latitude]').value=+pin.lat.toFixed(8)
     $('[aria-label=Longitude]').value=+pin.lon.toFixed(8)
     cityRows.forEach(row=>row.setAttribute('aria-pressed',String(row.dataset.city===pin.city)))
     $('.efDismiss').focus()
   }else $('.efPlaces').focus()
 }
 function frameCity(city){
   if(closed||landingNow)return
   state.progress=orbitProgress(520)
   state.yaw=0
   choose(pins.find(p=>p.city===city))
 }
 $('.efPairs').onclick=()=>{
   if(exposure?.saving||landingNow)return
   places(false)
   onPairs(cleanup,frameCity)
 }
 $('.efPlaces').onclick=()=>places(true)
 $('.efDismiss').onclick=()=>places(false)
 picker.onclick=e=>{if(e.target===picker)places(false)}
 $('form').onsubmit=e=>{
   e.preventDefault()
   choose(pinAt(+$('[aria-label=Latitude]').value,+$('[aria-label=Longitude]').value))
 }
 for(const b of [...cityButtons,...cityRows])b.onclick=()=>choose(pins.find(p=>p.city===b.dataset.city))
 function label(){
   const {lat,lon,name}=pin
   $('h1').textContent=name
   $('h1').classList.toggle('efLong',name.length>6)
   $('.efMark span').textContent=name
   $('.efCoords').textContent=Math.abs(lat).toFixed(5)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(5)+'° '+(lon<0?'W':'E')
   const mapped=chartAt(lat,lon).distance<chartRadius
   $('.efHint').textContent=pin.city||mapped?(pin.place||'Bundled map')+' · '+(matchMedia('(pointer:coarse)').matches?'Drag to orbit, pinch to descend':'Drag to orbit · Scroll or hold Q to descend'):selected?'Below 2 km, Lumen requests local map tiles':'Set a pin to request local tiles below 2 km'
   const {date,hour}=localClock(utc,pin)
   $('.efMeta').textContent=new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+'  ·  '+timeLabel(hour)+' local'
 }
 label()
 function choose(next){
   if(landingNow)return
   if(!next){msg('Choose a point between 85° S and 85° N.',true);return}
   if(!picker.hidden)places(false)
   if(exposure?.saving)exposure.clear()
   selected=true;pin=next;state.lat=pin.lat;state.lon=pin.lon;state.eye=null;state.manualHeading=false
   label();msg('');request()
 }
 function draw(){
   if(!engine||closed||landingNow)return
   const w=box.clientWidth,h=box.clientHeight
   if(w<1||h<1)return
   // Project markers and picks in CSS pixels. Only the film grid changes
   // during motion, so an adaptive resolution never moves the optical axis.
   const view=orbitView(state,w,h)
   // A Gallery restore or an automatic ascent is local. Only selecting
   // a point enables external tile requests for that pin, never for a pan.
   const active=engine.prepare(view,selected)
   $('.efPhoto').disabled=!!(exposure?.failed||engine.loadingChart)
   const H=view.camera[3],alt=heightLabel(H)
   slider.value=Math.round(state.progress*1000)
   slider.setAttribute('aria-valuetext',alt+' above Earth')
   $('output').textContent=alt
   const zone=H>=160?'Altitude':active&&view.distance<.48?'City map':engine.localCoverage||'Simulated'
   if($('.efZone').textContent!==zone)$('.efZone').textContent=zone
   const [x,y]=view.marker||[-1,-1],u=x/w,v=y/h
   marker.hidden=u<.015||u>.985||v<.04||v>.96
   marker.style.left=u*100+'%';marker.style.top=v*100+'%'
   marker.classList.toggle('efLeft',u>.68)
   marker.classList.toggle('efSmall',H<1.5)
   const drawn=marker.hidden?[]:[[u*w,v*h]]
   for(const [i,p] of pins.entries()){
     const el=cityButtons[i]
     const projected=pin.city===p.city?null:projectPin(view,p)
     el.hidden=true
     if(!projected)continue
     const [X,Y]=projected
     if(X<16||X>w-16||Y<68||Y>h-135||drawn.some(([a,b])=>Math.hypot(a-X,b-Y)<32))continue
     el.style.left=X+'px';el.style.top=Y+'px';el.hidden=false
     drawn.push([X,Y])
   }
   exposure.trace(false,true)
   clearTimeout(idle)
   if(!engine.loadingChart)idle=setTimeout(()=>exposure.trace(),160)
 }
 function request(){
   if(exposure?.saving)return
   clearTimeout(idle);exposure?.invalidate()
   cancelAnimationFrame(raf)
   raf=requestAnimationFrame(()=>{raf=null;draw()})
 }
 function manual(progress,center=false,continuous=false){
   if(landingNow)return
   if(exposure?.saving)exposure.clear()
   if(continuous&&progress>=transition&&progress>state.progress){
     // Once a pilot has panned, descend at the optical axis, not at a
     // possibly distant mark. The explicit Land button still uses the pin.
     const eye=state.eye||pin,point=pinAt(eye.lat,eye.lon)
     if(!point){stopLift();msg('Choose a location between 85° S and 85° N.',true);return}
     state.progress=transition
     cancelAnimationFrame(raf);raf=null;clearTimeout(idle)
     draw()
     const view=frame()
     const centre=engine?.landingOffset
     land(centre?pin:point,{height:ceiling,yaw:view.yaw,scale:view.camera[2],centre})
     return
   }
   state.progress=clamp(progress)
   if(center)state.eye=null
   request()
 }
 slider.oninput=()=>manual(Math.min(transition,+slider.value/1000))
 slider.onchange=()=>{if(state.progress>=transition)manual(1,false,true)}
 slider.max=Math.ceil(transition*1000)
 $('.efReset').onclick=()=>{state.manualHeading=false;manual(0,true)}
 $('.efCoords').onclick=()=>manual(state.progress,true)
 for(const button of box.querySelectorAll('[data-zoom]'))button.onclick=()=>manual(+button.dataset.zoom,true)
 $('.efPhoto').onclick=()=>{
   if(!exposure||landingNow)return
   if(raf){cancelAnimationFrame(raf);raf=null;draw()}
   if(engine.loadingChart)return
   clearTimeout(idle)
   if(exposure.saving){exposure.clear();msg('Exposure cancelled',true);request()}
   else exposure.trace(true)
 }
 const points=new Map()
 const frame=()=>orbitView(state,box.clientWidth,box.clientHeight)
 function orbit(x,y){
   if(landingNow)return
   if(exposure?.saving)exposure.clear()
   state.eye=panEarth(frame(),x,y);request()
 }
 box.onkeydown=e=>{
   e.stopPropagation()
   if(landingNow||!picker.hidden||e.altKey||e.metaKey||e.ctrlKey)return
   const key=e.key.toLowerCase()
   if(key==='k'&&!e.repeat&&onStory)return $('#orbitLetters').click()
   if(key==='x'&&!e.repeat&&onExplore)return $('.efExplore').click()
   if(key==='q'||key==='e'){
     e.preventDefault()
     held.add(key)
     if(e.shiftKey)held.add('shift')
     engage()
     return
   }
   if(e.target===slider)return
   if(e.key==='ArrowLeft')orbit(45,0)
   else if(e.key==='ArrowRight')orbit(-45,0)
   else if(e.key==='ArrowUp')orbit(0,45)
   else if(e.key==='ArrowDown')orbit(0,-45)
   else if(e.key==='+'||e.key==='=')manual(state.progress+.045,false,true)
   else if(e.key==='-')manual(state.progress-.045)
   else return
   e.preventDefault()
 }
 box.onkeyup=e=>e.stopPropagation()
 window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()),{capture:true,signal:abort.signal})
 window.addEventListener('blur',stopLift,{signal:abort.signal})
 window.addEventListener('resize',()=>{
   if(exposure?.saving)exposure.clear()
   request()
 },{signal:abort.signal})
 try{
   engine=await earthScene({...source,localSite},abort.signal,request)
   if(closed){engine=null;return}
   canvas=$('canvas')
   const settings={seed,type:12,film,wb,iso,sensor,ev,raw,coating,auto:true,stop:8,shutter:1/250}
   exposure=earthCamera(canvas,engine,settings,$('.efPhoto'),$('.efFilm'),msg,{
     onReady(){reveal?.(canvas);if(!landingNow&&status.textContent==='Mapping Earth…')msg('')},
     source,state,onSave,review:item=>{if(!closed&&!landingNow&&onReview){cleanup();onReview(item)}}
   },module)
   canvas.onwheel=e=>{
     e.preventDefault()
     manual(state.progress-clamp(e.deltaY*(e.deltaMode?16:1)*.00025,-.08,.08),false,true)
   }
   let tap=null
   canvas.onpointerdown=e=>{
     if(landingNow||e.button!==0)return
     canvas.setPointerCapture(e.pointerId)
     points.set(e.pointerId,e)
     tap=points.size===1?e:null
   }
   function span(){
     const [a,b]=points.values()
     return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
   }
   canvas.onpointermove=e=>{
     const p=points.get(e.pointerId)
     if(!p||landingNow)return
     if(tap&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<5)return
     tap=null
     const prev=points.size===2?span():0
     points.set(e.pointerId,e)
     if(prev)manual(state.progress+Math.log(span()/prev)/12.73,false,true)
     else orbit(e.clientX-p.clientX,e.clientY-p.clientY)
   }
   canvas.onpointerup=e=>{
     points.delete(e.pointerId)
     if(!tap||tap.pointerId!==e.pointerId)return
     tap=null
     const rect=canvas.getBoundingClientRect()
     const view=frame(),x=e.clientX-rect.left,y=e.clientY-rect.top
     if(view.marker&&Math.hypot(x-view.marker[0],y-view.marker[1])<10){manual(state.progress,true);return}
     const hit=pickEarth(view,x,y)
     if(!hit){msg('Tap the surface to place a pin.',true);return}
     choose(pinAt(hit.lat,hit.lon))
   }
   canvas.onlostpointercapture=canvas.onpointercancel=e=>{points.delete(e.pointerId);tap=null}
   draw()
   onAgent?.(earthAgent({
     source:{...source,localSite},settings,state,signal:abort.signal,exposure,onSave,
     busy:()=>closed||landingNow||exposure.saving||points.size>0,
     apply(next){
       stopLift()
       if(!picker.hidden)places(false)
       if(pin.lat!==next.lat||pin.lon!==next.lon)selected=false
       pin=pinAt(next.lat,next.lon)
       Object.assign(state,next)
       label();msg('');request()
     },
     exit:cleanup,
     async land(){
       stopLift()
       if(!picker.hidden)places(false)
       await land(pin)
       if(!closed)throw Error('Could not land at this pin.')
     }
   }))
   if(departure&&!matchMedia('(prefers-reduced-motion: reduce)').matches)box.animate([{opacity:0},{opacity:1}],{duration:240})
   engage()
   $('.efPhoto').disabled=!!(landingNow||engine.loadingChart)
 }catch(e){
   if(!closed&&!landingNow){console.warn('Orbit unavailable',e);msg('Globe unavailable. Choose a destination in Earth map.')}
 }
}
