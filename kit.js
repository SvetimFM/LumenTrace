import {previewParams} from './light-field.js?v=a2675409e454'
import {formats,glass} from './world.js?v=a2675409e454'
import {helios,section,profileSpec} from './profiles.js?v=a2675409e454'
const round=(x,n=1)=>+x.toFixed(n)
import {atFocal,focalAt,focalGroup,imageScale,objective,zoomSpec,limitZoom} from './zoom.js?v=a2675409e454'
const focalStops=[6,16,24,35,50,85,135,300,600,1200,2400]
const angle=(s,w)=>360/Math.PI*Math.atan(w/(2*s.lens*imageScale(s)*(s.inspect?.ratio||1)))
export function opticalReadout(s){
 const [,w,h,mp]=formats[s.sensor||0],crop=Math.hypot(36,24)/Math.hypot(w,h)
 return {crop:round(crop,2),equivalent:round(s.lens*crop*(s.inspect?.ratio||1),0),pitch:round(Math.sqrt(w*h/mp),2),pupil:s.inspect?.deep?0:round(objective(s)/s.stop),angle:round(angle(s,w),2),relay:round((s.inspect?.ratio||1)*s.lens/objective(s),2)}
}
function bodyShape(k,w,h){
 // Sensor footprints share a common scale and sit inside the same mount.
 return `<svg aria-hidden="true" viewBox="0 0 82 60">
 <defs><linearGradient id="die${k}" x2=".8" y2="1"><stop stop-color="#496462"/><stop offset=".27" stop-color="#94c6b6"/><stop offset=".52" stop-color="#52888e"/><stop offset=".89" stop-color="#4b4364"/><stop offset="1" stop-color="#997f93"/></linearGradient></defs>
 <path stroke="#85898d" fill="#24262b" d="M3 49V17Q3 12 8 12H23L29 5H53L59 12H74Q79 12 79 17V49Q79 54 74 54H8Q3 54 3 49Z"/>
 <path stroke="#919497" d="M9 9h10M64 9h8"/><path stroke="#121215" stroke-width="6" d="M11 20v28"/>
 <circle cx="41" cy="32" r="20.4" fill="#0c0e14" stroke="#686e77" stroke-width="2.5"/><circle fill="#ff9255" cx="62" cy="20" r="1.5"/>
 <rect x="${41-w*.45}" y="${32-h*.45}" width="${w*.9}" height="${h*.9}" stroke="#e3e9e6" stroke-width=".65" fill="url(#die${k})" style="filter:saturate(${k===5?0:1.3})"/></svg>`
}
function front(mm,index,n,f){
 const radius=Math.max(5,Math.min(15,16/Math.sqrt(f)))
 const blades=Array.from({length:n||32},(_,i)=>{
   const a=i*2*Math.PI/(n||32)
   return round(32+radius*Math.cos(a))+','+round(32+radius*Math.sin(a))
 }).join(' ')
 return `<svg aria-hidden="true" viewBox="0 0 64 64"><defs>
 <radialGradient id="coating${index}" cx=".63" cy=".39" r=".75"><stop stop-color="#06080e"/><stop offset=".46" stop-color="#1a1a26"/><stop offset=".72" stop-color="${['#598484','#625078','#488997','#776deb','#498c70','#c08555'][index%6]}"/><stop offset=".84" stop-color="#112330"/><stop offset="1" stop-color="#08090b"/></radialGradient>
 </defs><circle cx="32" cy="32" r="30" stroke="#47484b" fill="#101113"/><circle cx="32" cy="32" r="27" stroke="#8b8d90" stroke-width="2" stroke-dasharray=".55 2.1" fill="none"/>
 <circle cx="32" cy="32" r="23" fill="url(#coating${index})" stroke="#39373c"/><polygon points="${blades}" fill="#090a10" stroke="#adb4c144"/>
 <path d="M16 26Q21 11 40 16" fill="none" stroke="#ddf6fbbb" stroke-linecap="round" stroke-width="1.5"/>
 <circle cx="25" cy="24" r="3" fill="#cde7fe42"/><circle cx="32" cy="5" r="1.55" fill="#ff9e70"/></svg>`
}
export function kitReadout(s){
 const F=formats[s.sensor||0],R=opticalReadout(s),lens=s.optic===6?profileSpec(s.profile):glass[s.optic||0]
 return `<small>${F[0]} &nbsp; / &nbsp; ${lens[0]}</small>
   <div><b>${round(s.lens,2)}</b> mm &nbsp; ${s.inspect?.deep?'Pinhole':'ƒ/'+s.stop}</div>
   <dl><dt>35 mm equivalent</dt><dd>${R.equivalent} mm</dd>
   <dt>${s.optic?'Min. focus':'Horizontal field'}</dt><dd>${s.optic?lens[3]+' m':R.angle+'°'}</dd>
   <dt>Sensor pitch</dt><dd>${R.pitch} μm</dd>
   <dt>${R.relay>1?'Ideal relay':'Entrance pupil'}</dt><dd>${R.relay>1?R.relay+'×':'≈ '+R.pupil+' mm'}</dd></dl>`
}
export function kitHTML(scene,custom){
 const i=scene.sensor||0,j=scene.optic===6?custom.findIndex(p=>JSON.stringify(p)===JSON.stringify(scene.profile)):0
 const selected=scene.optic===6?(j<0?-1:j+6):scene.optic||0
 const body=formats.map(([name,w,h,mp],k)=>`<button data-body="${k}" class="kitChoice ${k===i?'chosen':''}" aria-pressed="${i===k}">
 ${bodyShape(k,w,h)}<span><strong>${name}</strong><small>${w} × ${h} · ${mp} MP</small></span></button>`).join('')
 const lenses=[...glass,...custom.map(profileSpec)].map(([name,mm,stop,close,desc],k)=>`<button data-prime="${k}" class="kitChoice ${k===selected?'chosen':''}" aria-pressed="${k===selected}" title="${desc}">
 ${front(mm,k,k===5?8:custom[k-6]?.blades,k===selected?scene.stop:stop)}<span><strong>${name}</strong><small>${k?mm+' mm · ƒ/'+stop:zoomSpec}</small></span></button>`).join('')
 return `<div class="kitLive">
   <div class="kitImage"><canvas id="kitFrame" width="432" height="268" aria-label="Lens preview"></canvas><span id="kitWait">Developing…</span>
   <canvas id="kitA" hidden aria-hidden="true"></canvas><i id="splitLine" hidden></i><input type="range" id="split" hidden min="0" max="100" value="50" aria-label="Split lens comparison">
   <button id="pinFrame" title="Keep this view to compare another lens">Compare</button><em id="kitCaption">Preview</em></div>
   <div class="kitMeta">${kitReadout(scene)}</div></div>
   <div id="zoomRail" ${scene.optic?'hidden':''}>
    <div><label for="focalRange" id="focalBand">${focalGroup(scene.lens)}</label>
    <input id="focalRange" type="range" min="0" max="2000" step="1" value="${Math.round(atFocal(scene.lens)*2000)}" aria-valuetext="${round(scene.lens,2)} mm">
    <label><input aria-label="Exact focal length in millimeters" id="mm" inputmode="numeric" type="number" min="6" max="2400" step="any" value="${round(scene.lens,2)}"> mm</label></div>
    <div class="focalStops">${focalStops.map(x=>`<button data-mm="${x}" aria-pressed="${x===scene.lens}">${x}</button>`).join('')}</div>
   </div>
   <div class="kitControls"><section><h3>Optics</h3><div class="gear">${lenses}</div></section>
   <section><h3>Camera body</h3><div class="gear">${body}</div></section></div>
   ${scene.optic>=5?section(scene.profile||helios,scene.stop):''}`
}
let reference
export function wireKit(s,room,start,edit){
 const el=id=>document.getElementById(id),canvas=el('kitFrame'),pin=el('pinFrame'),a=el('kitA'),split=el('split'),line=el('splitLine')
 const display=()=>{
   a.hidden=split.hidden=line.hidden=!reference
   pin.textContent=reference?'Clear A':'Compare'
   el('kitCaption').textContent=reference?'A · '+reference.caption:'Preview'
   if(reference){
     a.width=reference.w;a.height=reference.h;a.getContext('2d').putImageData(reference.pixels,0,0)
     split.value=reference.cut;split.oninput()
   }
 }
 split.oninput=()=>{
   reference.cut=+split.value
   a.style.clipPath='inset(0 '+(100-reference.cut)+'% 0 0)'
   line.style.left=reference.cut+'%'
 }
 pin.onclick=()=>{
   if(reference)reference=null
   else if(canvas.classList.contains('exposed')){
     const {width:w,height:h}=canvas
     reference={w,h,cut:50,caption:formats[s.sensor||0][0]+' · '+round(s.lens,2)+' mm',pixels:canvas.getContext('2d').getImageData(0,0,w,h)}
   }else return
   display()
 }
 el('dialog').addEventListener('close',()=>reference=null,{once:true})
 display()
 if(!s.optic){
   const ring=el('focalRange'),field=el('mm'),stops=document.querySelectorAll('[data-mm]')
   let held=false
   function set(mm,quick){
     if(!held)start()
     held=quick
     s.lens=limitZoom(mm)
     if(!quick)ring.value=Math.round(atFocal(s.lens)*2000)
     field.value=s.lens
     ring.setAttribute('aria-valuetext',s.lens+' mm')
     el('focalBand').textContent=focalGroup(s.lens)
     el('kit').querySelector('.kitMeta').innerHTML=kitReadout(s)
     for(const b of stops)b.setAttribute('aria-pressed',String(+b.dataset.mm===s.lens))
     canvas.classList.remove('exposed');el('kitWait').hidden=false
     edit(quick)
     previewKit(room,s)
   }
   ring.oninput=()=>set(focalAt(+ring.value/2000),true)
   ring.onchange=()=>set(focalAt(+ring.value/2000),false)
   field.onchange=()=>field.value?set(+field.value,false):field.value=s.lens
   field.onkeydown=e=>{if(e.key==='Enter')field.blur()}
   for(const b of stops)b.onclick=()=>set(+b.dataset.mm,false)
 }
 previewKit(room,s)
}
// A temporary worker makes a second exposure without taking ownership of the
// viewfinder, the GPU history or a photo worker. Discard stale selections.
let worker,sequence=0,latest,active=false
function close(){worker?.terminate();worker=null;active=false;latest=null}
export function previewKit(room,s){
 const canvas=document.getElementById('kitFrame'),note=document.getElementById('kitWait')
 const fail=()=>{note.textContent='Preview unavailable';close()}
 if(!worker){
   try{worker=new Worker('./kit-worker.js?v=a2675409e454',{type:'module'})}catch{return fail()}
   worker.onerror=()=>{close();const el=document.getElementById('kitWait');if(el)el.textContent='Preview unavailable'}
   document.getElementById('dialog').addEventListener('close',close,{once:true})
 }
 const id=++sequence
 const w=432,h=Math.round(w*formats[s.sensor||0][2]/formats[s.sensor||0][1])
 const {type,seed,iso,wb,film,shutter,auto,stop,polar,ev,sensor}=s
 const frame={id,w,h,params:previewParams(s,room),s:{type,seed,iso,wb,film,shutter,auto,stop,polar,ev,sensor}}
 if(s.inspect)frame.s.inspect={meter:s.inspect.meter}
 const assets={...room.previewAssets,geo:room.geometry,dynamic:room.dynamic,art:room.geometry?.art}
 if(active&&!latest)worker.postMessage({cancel:id-1})
 latest=()=>{
   active=true;latest=null
   worker.onmessage=({data})=>{
     if(canvas.isConnected&&data.id===sequence&&!data.cancelled){
       if(!data.pixels)return fail()
       canvas.width=data.width;canvas.height=data.height
       canvas.getContext('2d').putImageData(new ImageData(data.pixels,data.width,data.height),0,0)
       note.hidden=true;canvas.classList.add('exposed')
     }
     if(!data.quick){active=false;latest?.()}
   }
   // Immutable assets stay in the worker. Changing a lens sends parameters
   // plus any updated actors, without cloning the gallery or portrait map.
   for(const [name,value] of Object.entries(assets)){
     if(value&&value!==worker.resident?.[name])frame[name]=name==='geo'&&ArrayBuffer.isView(value)?value.subarray():value
   }
   try{worker.postMessage(frame,[frame.params.buffer]);worker.resident=assets}catch{fail()}
 }
 if(!active)latest()
}
