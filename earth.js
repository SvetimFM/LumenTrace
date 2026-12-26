import {filmScale} from './world.js?v=0e2865b371bb'
import {ceiling,transition,orbitProgress,flightSpan,wheelRange,descent,pastEdge} from './earth-flight.js?v=0e2865b371bb'
import {orbitControls} from './orbit-controls.js?v=0e2865b371bb'
import {earthAgent,orbitPose} from './earth-agent.js?v=0e2865b371bb'
import {earthScene,surface} from './earth-render.js?v=0e2865b371bb'
import {chartAt,chartRadius,instant,landing,localClock,orbitView,panEarth,pickEarth,pinAt,pins,projectPin} from './earth-navigation.js?v=0e2865b371bb'
import {timeLabel} from './mapdata.js?v=0e2865b371bb'
import {globeReadout} from './readout.js?v=0e2865b371bb'
import {probePanel,passWheel} from './probe-panel.js?v=0e2865b371bb'
import {universe} from './continuum.js?v=0e2865b371bb'
import {readings} from './viewfinder.js?v=0e2865b371bb'

const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const arrow=svg('M12 3v17m-7-7 7 7 7-7'),close=svg('M6 6l12 12M6 18 18 6')
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const decimal=new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
export function heightLabel(h){
 return h<1?Math.round(h*1000)+' m':decimal.format(h>=20?Math.round(h):h)+' km'
}
const sheet=new URL('./earth.css?v=0e2865b371bb',import.meta.url).href
const defaults=universe()
let current
export async function earthFlight({
 seed=defaults.root,date=defaults.date,hour=defaults.hour,weather=defaults.weather,
 time=defaults.time,wind=defaults.wind,rain=defaults.rain,lat=surface.lat,lon=surface.lon,
 film=0,wb=5400,iso=100,sensor=0,ev=0,raw=1,coating=0,polar=-1,blades=0,upright,auto=true,stop=8,shutter=1/250,bind,refresh,refreshValues,
 room,onShoot,yaw=0,previous=null,localSite=null,districts=null,initialState=null,onSave=null,onReview=null,onExplore=null,onStory=null,onStoryReady=null,onPairs=null,onLand=()=>{},onApproach=null,onClose=()=>{},onAgent=null,onTurn=null,onBeyond=null
}={}){
 if(current?.isConnected)return
 if(!document.querySelector('link[data-earth]')){
   const style=document.createElement('link')
   style.rel='stylesheet';style.href=sheet;style.dataset.earth=''
   document.head.append(style)
 }
 const box=current=document.createElement('section')
 box.id='earthFlight';box.tabIndex=-1
 box.setAttribute('aria-label','Earth · Choose a landing point')
 const $=q=>box.querySelector(q)
 const source={seed,date,hour,weather,time,wind,rain,lat,lon,districts,localSite,previous}
 const settings={seed,type:12,film,wb,iso,sensor,upright,ev,raw,coating,auto,stop,shutter,blades,polar}
 let utc=instant(source)
 let pin=pinAt(clamp(initialState?.lat??lat,-85,85),initialState?.lon??lon)||pins[0]
 const state=initialState?structuredClone(initialState):
    {lat:pin.lat,lon:pin.lon,yaw,progress:0,eye:null}
 const held=new Set()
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
 let arriving=null,engine,field,exposure,raf,idle,timer,landingNow=false,closed=false,selected=false
 box.innerHTML=`
  <div class="stage"><div class="gate">
  <div class="efField" role="application" tabindex="0" aria-label="Earth. Drag to orbit. Right-drag or use Tilt and Heading to look around. Tap to place a pin, hold to track, scroll or pinch to change altitude."></div>
  <div class="efShade"></div>
  <div class="efMarks">${pins.map(p=>'<button type="button" hidden title="'+p.name+'" aria-label="Select '+p.name+'" data-city="'+p.city+'"></button>').join('')}</div>
  <div class="efMark" hidden><i></i><span></span></div>
  </div></div>
  <div class="efHead">
    <div class="efTitle"><span class="efBrand"><b>Earth</b></span><span class="efMeta"></span></div>
    <div class="efTools">
    <button class="efExplore" type="button" aria-keyshortcuts="X" ${onExplore?'':'hidden'}>${svg('M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m12.5-3.5-2 5-5 2 2-5Z')}<span>Explore</span></button>
    <button id="orbitLetters" type="button" aria-haspopup="dialog" aria-label="Six frames for June" title="Six frames for June (K)" aria-keyshortcuts="K" ${onStory?'':'hidden'}>${svg('M2 5h20v14H2zM2 6l10 7 10-7')}<span>Story</span></button>
    <button type="button" class="efTurn" title="Turn camera (C)" aria-label="Turn camera" aria-keyshortcuts="C" ${onTurn?'':'hidden'}>${svg('M4.6 10h8.8A1.6 1.6 0 0 1 15 11.6v5.3a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 16.9v-5.3A1.6 1.6 0 0 1 4.6 10M11.5 5.5h4a4.5 4.5 0 0 1 4.5 4.5v4m-2.7-2.6 2.7 2.8 2.7-2.8')}</button>
    <button type="button" class="efReset" title="Return to orbit above the pin" aria-label="Return to orbit">${svg('M4 11a8 8 0 1 1 3 7M4 4v7h7')}</button>
    <button type="button" class="efPhoto" title="Save orbital view" aria-label="Save orbital view" disabled>${svg('M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2m12 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0')}</button>
    <button type="button" class="efClose" title="Close" aria-label="Close globe" aria-keyshortcuts="Escape">${close}</button>
    </div>
  </div>
  <span class="efFilm" hidden></span>
  <div class="efStatus" role="status">Mapping Earth…</div>
  <div class="efFoot">
    <div class="efPlace">
      <div class="efPin">
      <button type="button" class="efCoords" title="Center the selected pin"></button>
      <h1 tabindex="-1" autofocus></h1>
      <p class="efHint"></p>
      </div>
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
  <a class="efCredit" href="credits.txt" target="_blank" rel="noopener">NASA GIBS · Copernicus · © OpenStreetMap contributors</a>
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
      <p>Tap the globe or enter coordinates between 85° S and 85° N. The six city maps are bundled. For other pins, landing or flying below 2 km requests map and elevation tiles from OpenFreeMap and AWS. Unless your browser saves data, some 30 MB of satellite pictures follow from AWS, found through Element 84. What is unavailable, Lumen generates.</p>
    </section>
  </div>`
 const go=$('.efGo'),slider=$('[type=range]'),status=$('.efStatus'),marker=$('.efMark'),nameTag=$('.efMark span'),picker=$('.efBackdrop')
 const cityButtons=[...$('.efMarks').children]
 const cityRows=[...$('.efCities').children]
 const probe=probePanel()
 $('.efHint').after(probe.box)
 passWheel(probe.box,()=>field)
 const msg=(text,temporary=false)=>{
   clearTimeout(timer)
   status.textContent=text;status.hidden=!text
   if(temporary)timer=setTimeout(()=>msg(''),2300)
 }
 // A cold controls stylesheet can change the overlay height between
 // draw and present. Only the camera canvas defines the optical gate.
 const finder=room.viewfinder,host=finder.closest('#view')
 host.append(box)
 box.focus({preventScroll:true})
 onStoryReady?.()
 function cleanup(){
   if(closed)return
   closed=true;stopLift();stopGlide();abort.abort();cancelAnimationFrame(raf);clearTimeout(idle);clearTimeout(timer)
   exposure?.dispose()
   onAgent?.(null)
   engine=null
   if(current===box)current=null
   box.remove()
   finder.focus({preventScroll:true})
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
 $('.efClose').onclick=()=>{if(!landingNow)cleanup()}
 $('.efTurn').onclick=()=>{if(!landingNow&&!exposure?.saving)onTurn()}
 // Land by flying there. Pressing again skips ahead, any other input
 // stops at the current altitude and returns the controls.
 let glide=null
 const goLabel=go.innerHTML
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 go.onclick=()=>{
   if(glide||still.matches||!engine||document.hidden){stopGlide();land(pin)}
   else startGlide()
 }
 function stopGlide(){
   if(!glide)return false
   cancelAnimationFrame(glide.raf);glide=null
   box.classList.remove('efFlying');go.innerHTML=goLabel
   return true
 }
 function startGlide(){
   if(landingNow||closed||exposure?.saving)return
   stopLift()
   const view=frame()
   const curve=descent(Math.max(ceiling+1,view.camera[3]*1000))
   // A drag or a tilted lens is undone on the way, never in one step.
   glide={curve,time:0,last:performance.now(),eye:state.eye,pitch:state.pitch,lens:state.lens&&{ratio:state.lens/autoLens()}}
   delete state.focus
   box.classList.add('efFlying');go.textContent='Skip flight'
   msg('');onApproach?.(landing(source,pin))
   glide.raf=requestAnimationFrame(glideStep)
 }
 function glideStep(now){
   if(!glide||closed||landingNow)return
   const g=glide
   g.time=Math.min(g.curve.duration,g.time+clamp((now-g.last)/1000,0,.07));g.last=now
   const near=clamp(g.time/3.4),k=near*near*near*(10+near*(6*near-15))
   if(g.eye){
     const home=orbitView({...state,eye:null},finder.clientWidth,finder.clientHeight).eye
     const turn=((home.lon-g.eye.lon+540)%360+360)%360-180
     state.eye=k<1?{lat:g.eye.lat+(home.lat-g.eye.lat)*k,lon:g.eye.lon+turn*k}:null
   }
   if(g.pitch!=null){if(k<1)state.pitch=g.pitch+(Math.PI/2-g.pitch)*k;else delete state.pitch}
   if(g.lens){if(k<1)state.lens=autoLens()*g.lens.ratio**(1-k);else delete state.lens}
   manual(orbitProgress(g.curve.height(g.time)),false,true)
   // Queue the next step behind the draw that manual() requested. In the
   // other order every step would cancel the frame before it is drawn.
   if(glide===g)g.raf=requestAnimationFrame(glideStep)
 }
 const autoLens=()=>{
   const w=finder.clientWidth,h=finder.clientHeight
   return orbitView({...state,lens:undefined},w,h).camera[2]/filmScale({lens:1,sensor:settings.sensor},w,h)
 }
 for(const type of ['pointerdown','wheel','keydown'])box.addEventListener(type,e=>{
   if(!glide||go.contains(e.target)&&(type!=='keydown'||e.key==='Enter'||e.key===' '))return
   if(type==='keydown'&&['Shift','Control','Alt','Meta','Tab'].includes(e.key))return
   stopGlide()
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
 },{capture:true,signal:abort.signal})
 async function land(point,bridge){
   if(landingNow||closed)return
   exposure?.clear()
   arriving=bridge??null
   landingNow=true;cancelAnimationFrame(raf);clearTimeout(idle)
   box.querySelectorAll('button,input').forEach(b=>b.disabled=true)
   if(bridge){
     clearTimeout(timer);status.hidden=true
     timer=setTimeout(()=>msg(point.city?'Resolving the district…':'Loading the local map…'),600)
   }else msg(point.city?'Landing in '+point.name+'…':'Loading the selected map…')
   try{
     exposure?.detach()
     if(bridge)Object.assign(bridge,{manualPitch:state.pitch!=null,pitch:state.pitch,lens:state.lens,focus:state.focus})
     const result=await onLand(landing(source,point),bridge,settings,source.districts)
     if(result===false)throw Error('Landing unavailable')
     const resume=bridge&&held.has('q'),fast=held.has('shift')
     // Keep the live contact pair when the survey overlay leaves the
     // viewfinder. A pinch is a single logarithmic displacement.
     const contacts=Array.from(points.values())
     cleanup()
     if(typeof result==='function')result(resume,fast,contacts)
   }catch(e){
     console.warn('Ground entry failed',e)
     exposure?.attach()
     landingNow=false;arriving=null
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
   nameTag.textContent=name
   $('.efCoords').textContent=Math.abs(lat).toFixed(5)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(5)+'° '+(lon<0?'W':'E')
   const mapped=chartAt(lat,lon).distance<chartRadius
   readings($('.efHint'),pin.city||mapped?(pin.place||'Bundled map')+' · '+(matchMedia('(pointer:coarse)').matches?'Drag to orbit, hold to track':'Drag to orbit · Scroll to descend · Shift-click to track'):selected?'Below 2 km, Lumen requests local map tiles':'Set a pin to request local tiles below 2 km')
   const {date,hour}=localClock(utc,pin)
   readings($('.efMeta'),new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+'  ·  '+timeLabel(hour)+' local')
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
 // The name flies to the upper right of its pin. Near an edge or a control
 // it takes another corner, and without any room the pin stands alone.
 function flag(x,y,room){
   marker.classList.remove('efBare')
   const W=nameTag.offsetWidth,H=nameTag.offsetHeight
   for(const [left,down] of [[0,0],[1,0],[0,1],[1,1]]){
     const X=left?x-50-W:x+50,Y=down?y+44-H:y-44
     if(X<room.left||X+W>room.right||Y<room.top||Y+H>room.bottom)continue
     marker.classList.toggle('efLeft',!!left);marker.classList.toggle('efDown',!!down)
     return [X,Y,X+W,Y+H]
   }
   marker.classList.add('efBare')
   return null
 }
 function draw(){
   if(!engine||closed||landingNow)return
   room.gate?.fit()
   const w=finder.clientWidth,h=finder.clientHeight
   if(w<1||h<1)return
   // Project markers and picks in CSS pixels. Only the film grid changes
   // during motion, so an adaptive resolution never moves the optical axis.
   state.sensor=settings.sensor
   const view=orbitView(state,w,h)
   refreshValues?.()
   // A Gallery restore or an automatic ascent is local. Only selecting
   // a point enables external tile requests for that pin, never for a pan.
   const active=engine.prepare(view,selected)
   $('.efPhoto').disabled=!!(exposure?.failed||engine.loadingChart)
   const H=view.camera[3],alt=heightLabel(H)
   slider.value=Math.round(state.progress*1000)
   slider.setAttribute('aria-valuetext',alt+' above Earth')
   $('output').textContent=alt
   probe.show(globeReadout(view,settings))
   const zone=H>=160?'Altitude':active&&view.distance<.48?'City map':engine.localCoverage||'Simulated'
   if($('.efZone').textContent!==zone)$('.efZone').textContent=zone
   const [x,y]=view.marker||[-1,-1],u=x/w,v=y/h
   marker.hidden=u<.015||u>.985||v<.04||v>.96
   marker.style.left=u*100+'%';marker.style.top=v*100+'%'
   marker.classList.toggle('efSmall',H<1.5)
   const drawn=marker.hidden?[]:[[u*w,v*h]]
   // Controls that stand beside the picture leave all of it to the pins.
   // Those over it leave the band between the tools and the altitude.
   const free=['side','slim','stack'].includes(host.dataset.margin)
   const top=free?16:68,foot=free?16:Math.max(16,h+finder.parentElement.offsetTop-$('.efFoot').offsetTop+8)
   const name=marker.hidden?null:flag(u*w,v*h,{left:8,right:w-8,top:top-8,bottom:h-foot+8})
   for(const [i,p] of pins.entries()){
     const el=cityButtons[i]
     const projected=pin.city===p.city?null:projectPin(view,p)
     el.hidden=true
     if(!projected)continue
     const [X,Y]=projected
     if(X<16||X>w-16||Y<top||Y>h-foot||drawn.some(([a,b])=>Math.hypot(a-X,b-Y)<32))continue
     if(name&&X>name[0]-16&&X<name[2]+16&&Y>name[1]-16&&Y<name[3]+16)continue
     el.style.left=X+'px';el.style.top=Y+'px';el.hidden=false
     drawn.push([X,Y])
   }
   exposure.trace(false,true)
   clearTimeout(idle)
   if(!engine.loadingChart)idle=setTimeout(()=>exposure.trace(),160)
 }
 function request(){redraw(true)}
 // New map data sharpens the same view.
 function sharpen(){redraw(false)}
 function redraw(moved){
   if(exposure?.saving)return
   clearTimeout(idle);exposure?.invalidate(moved)
   cancelAnimationFrame(raf)
   raf=requestAnimationFrame(()=>{raf=null;draw()})
 }
 function manual(progress,center=false,continuous=false){
   if(landingNow){
     if(arriving&&continuous){
       const change=(state.progress-progress)*flightSpan
       arriving.travel=(arriving.travel||0)+change
     }
     return
   }
   // At the top the wheel goes on turning: what lies beyond is somebody else's.
   if(pastEdge(progress,state.progress,continuous)&&onBeyond){onBeyond(edgeView());return}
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
     const flight=glide&&{curve:glide.curve,time:glide.time,at:performance.now()}
     stopGlide()
     land(centre||flight?pin:point,{height:Math.max(1.62,ceiling*(.04/13500)**(progress-transition)),yaw:view.yaw,scale:view.camera[2],centre,flight})
     return
   }
   state.progress=clamp(progress)
   if(center)state.eye=null
   request()
 }
 slider.oninput=()=>manual(Math.min(transition,+slider.value/1000))
 slider.onchange=()=>{if(state.progress>=transition)manual(1,false,true)}
 slider.max=Math.ceil(transition*1000)
 $('.efReset').onclick=()=>{
   state.manualHeading=false;delete state.pitch;delete state.lens;delete state.focus
   manual(0,true)
 }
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
 const frame=()=>orbitView(state,finder.clientWidth,finder.clientHeight)
 // What the globe shows right now, for whoever continues from here: the point under the
 // eye, the moment, where the middle of the lens is in the frame and how long the lens is.
 const edgeView=()=>{
   const v=frame()
   return {lat:v.eye.lat,lon:v.eye.lon,height:v.camera[3],utc,centre:[v.camera[0]/v.width,v.camera[1]/v.height],lens:v.camera[2]/Math.min(v.width,v.height)}
 }
 const angle=180/Math.PI
 const attitude={
   read(key){
     if(key==='elevation')return -(state.pitch??Math.PI/2)*angle
     if(key==='heading')return ((frame().yaw*angle+180)%360+360)%360-180
     if(key==='focus')return state.focus??Math.min(1000,frame().camera[3]*1000)
     if(key==='lens')return state.lens??frame().camera[2]/filmScale({lens:1,sensor:settings.sensor},finder.clientWidth,finder.clientHeight)
   },
   write(key,value){
     const param={elevation:'pitch',heading:'yaw',lens:'lens',focus:'focus'}[key]
     if(!param)return false
     Object.assign(state,orbitPose(state,{[param]:value}))
     return true
   }
 }
 function turn(x,y){
   const v=frame()
   if(exposure?.saving)exposure.clear()
   const pitch=clamp((state.pitch??Math.PI/2)-Math.atan2(y,v.camera[2]),-Math.PI/2,Math.PI/2)
   Object.assign(state,orbitPose(state,{pitch:-pitch*angle,pan:-angle*Math.atan2(x,v.camera[2])}))
   request()
 }
 function orbit(x,y){
   if(landingNow)return
   if(exposure?.saving)exposure.clear()
   state.eye=panEarth(frame(),x,y);request()
 }
 box.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'&&!landingNow){
     e.preventDefault();picker.hidden?cleanup():places(false);return
   }
   if(landingNow||!picker.hidden||e.altKey||e.metaKey||e.ctrlKey)return
   const key=e.key.toLowerCase()
   if(key===' '&&!e.repeat&&!e.target.matches('button,input')){e.preventDefault();return $('.efPhoto').click()}
   if(key==='k'&&!e.repeat&&onStory)return $('#orbitLetters').click()
   if(key==='x'&&!e.repeat&&onExplore)return $('.efExplore').click()
   if(key==='c'&&!e.repeat&&onTurn)return $('.efTurn').click()
   if(key==='q'||key==='e'){
     e.preventDefault()
     held.add(key)
     if(e.shiftKey)held.add('shift')
     engage()
     return
   }
   if(e.target===slider)return
   const steer=e.shiftKey?turn:orbit
   if(e.key==='ArrowLeft')steer(45,0)
   else if(e.key==='ArrowRight')steer(-45,0)
   else if(e.key==='ArrowUp')steer(0,45)
   else if(e.key==='ArrowDown')steer(0,-45)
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
   engine=await earthScene(source,abort.signal,sharpen)
   if(closed){engine=null;return}
   field=$('.efField')
   exposure=orbitControls(finder,engine,settings,$('.efPhoto'),$('.efFilm'),msg,{
     onReady(){if(!landingNow&&status.textContent==='Mapping Earth…')msg('')},
     source,state,onSave,onShoot,bind,attitude,request,review:item=>{if(!closed&&!landingNow&&onReview){cleanup();onReview(item)}}
   },room)
   field.onwheel=e=>{
     e.preventDefault()
     manual(state.progress-wheelRange(e)/flightSpan,false,true)
   }
   let tap=null,pressed=0,aim=null
   field.oncontextmenu=e=>e.preventDefault()
   field.onpointerdown=e=>{
     if(landingNow||e.button!==0&&e.button!==2)return
     if(e.button===2||e.altKey)aim=e.pointerId
     field.focus({preventScroll:true})
     field.setPointerCapture(e.pointerId)
     points.set(e.pointerId,e)
     tap=points.size===1&&aim!==e.pointerId?e:null;pressed=performance.now()
   }
   function span(){
     const [a,b]=points.values()
     return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
   }
   field.onpointermove=e=>{
     const p=points.get(e.pointerId)
     if(!p||landingNow&&points.size!==2)return
     if(tap&&Math.hypot(tap.clientX-e.clientX,tap.clientY-e.clientY)<5)return
     tap=null
     const prev=points.size===2?span():0
     points.set(e.pointerId,e)
     if(prev)manual(state.progress+Math.log(span()/prev)/flightSpan,false,true)
     else if(aim===e.pointerId)turn(e.clientX-p.clientX,e.clientY-p.clientY)
     else orbit(e.clientX-p.clientX,e.clientY-p.clientY)
   }
   field.onpointerup=e=>{
     points.delete(e.pointerId)
     if(aim===e.pointerId)aim=null
     if(!tap||tap.pointerId!==e.pointerId)return
     tap=null
     const rect=finder.getBoundingClientRect(),w=finder.clientWidth,h=finder.clientHeight
     const view=frame(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height
     if(e.shiftKey||performance.now()-pressed>500){
       controller.track({x,y,w,h}).catch(error=>msg(error.message,true))
       return
     }
     if(view.marker&&Math.hypot(x-view.marker[0],y-view.marker[1])<10){manual(state.progress,true);return}
     const hit=pickEarth(view,x,y)
     if(!hit){msg('Tap the surface to place a pin.',true);return}
     choose(pinAt(hit.lat,hit.lon))
   }
   field.onlostpointercapture=field.onpointercancel=e=>{points.delete(e.pointerId);if(aim===e.pointerId)aim=null;tap=null}
   draw()
   const controller=earthAgent({
     gate:()=>({width:finder.clientWidth,height:finder.clientHeight}),source,settings,state,signal:abort.signal,exposure,onSave,
     busy:()=>closed||landingNow||exposure.saving||points.size>0,
     apply(next){
       stopLift()
       if(!picker.hidden)places(false)
       if(pin.lat!==next.lat||pin.lon!==next.lon)selected=false
       pin=pinAt(next.lat,next.lon)
       Object.assign(state,next)
       if(utc!==instant(source)){
         utc=instant(source)
         for(const row of cityRows){
           const p=pins.find(q=>q.city===row.dataset.city)
           row.querySelector('time').textContent=timeLabel(localClock(utc,p).hour)
         }
       }
       refresh?.()
       label();msg('');cancelAnimationFrame(raf);raf=null;draw()
     },
     pause(){
       stopLift()
       if(raf){cancelAnimationFrame(raf);raf=null;draw()}
       clearTimeout(idle)
     },
     async ready(){
       if(raf){cancelAnimationFrame(raf);raf=null;draw()}
       await engine.ready(abort.signal)
       if(!closed&&!landingNow)draw()
     },
     exit:cleanup,
     async land(height,ray,metric){
       stopLift()
       if(!picker.hidden)places(false)
       if(ray)await land(ray.point,{height,yaw:ray.yaw,scale:ray.scale,ray})
       else if(height==null)await land(pin)
       else{
         const view=frame(),centre=engine.landingOffset
         const point=centre?pin:pinAt(view.eye.lat,view.eye.lon)
         await land(point,{height,yaw:view.yaw,scale:view.camera[2],centre,metric})
       }
       if(!closed)throw Error('Could not land at this pin.')
     }
   })
   controller.edge=edgeView
   onAgent?.(controller)
   engage()
   $('.efPhoto').disabled=!!(landingNow||engine.loadingChart)
 }catch(e){
   if(!closed&&!landingNow){console.warn('Orbit unavailable',e);msg('Globe unavailable. Choose a destination in Earth map.')}
 }
}
