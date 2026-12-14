import {formats,glass,pack} from './world.js?v=10be40eaa4b9'
import {helios,section,profileSpec} from './profiles.js?v=10be40eaa4b9'
const round=(x,n=1)=>+x.toFixed(n)
export function opticalReadout(s){
 const [,w,h,mp]=formats[s.sensor||0],crop=Math.hypot(36,24)/Math.hypot(w,h)
 return {crop:round(crop,2),equivalent:round(s.lens*crop,0),pitch:round(Math.sqrt(w*h/mp),2),pupil:round(s.lens/s.stop)}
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
export function kitHTML(scene,custom){
 const i=scene.sensor||0,j=scene.optic===6?custom.findIndex(p=>JSON.stringify(p)===JSON.stringify(scene.profile)):0
 const selected=scene.optic===6?(j<0?-1:j+6):scene.optic||0
 const F=formats[i],R=opticalReadout(scene),lens=scene.optic===6?profileSpec(scene.profile):glass[selected]
 const body=formats.map(([name,w,h,mp],k)=>`<button data-body="${k}" class="kitChoice ${k===i?'chosen':''}" aria-pressed="${i===k}">
 <span class="silicon"><i style="width:${w}px;height:${h}px;filter:saturate(${k===5?0:1})"></i></span><span><strong>${name}</strong><small>${w} × ${h} mm · ${mp} MP</small></span></button>`).join('')
 const lenses=[...glass,...custom.map(profileSpec)].map(([name,mm,stop,close,desc],k)=>`<button data-prime="${k}" class="kitChoice ${k===selected?'chosen':''}" aria-pressed="${k===selected}" title="${desc}">
 ${front(mm,k,k===5?8:custom[k-6]?.blades,stop)}<span><strong>${name}</strong><small>${k?mm+' mm · ƒ/'+stop:'18–150 mm · variable'}</small></span></button>`).join('')
 return `<div class="kitLive">
   <div class="kitImage"><canvas id="kitFrame" width="432" height="268" aria-label="Lens preview"></canvas><span id="kitWait">Developing…</span><em>Preview</em></div>
   <div class="kitMeta">
     <small>${F[0]} &nbsp; / &nbsp; ${lens[0]}</small>
     <div><b>${scene.lens}</b> mm &nbsp; ƒ/${scene.stop}</div>
     <dl><dt>35 mm equivalent</dt><dd>${R.equivalent} mm</dd><dt>Crop</dt><dd>${R.crop}×</dd><dt>Pixel pitch</dt><dd>${R.pitch} μm</dd><dt>Entrance pupil</dt><dd>≈ ${R.pupil} mm</dd></dl>
   </div></div>
   <div class="kitControls"><section><h3>Sensor</h3><div class="gear">${body}</div></section>
   <section><h3>Lens</h3><div class="gear">${lenses}</div></section></div>
   ${scene.optic>=5?section(scene.profile||helios,scene.stop):''}`
}
// A temporary worker makes a second exposure without taking ownership of the
// viewfinder, the GPU history or a photo worker. Discard stale selections.
let worker,sequence=0,latest,active=false
function close(){worker?.terminate();worker=null;active=false;latest=null}
export function previewKit(room,s){
 const canvas=document.getElementById('kitFrame'),note=document.getElementById('kitWait')
 const fail=()=>{note.textContent='Preview unavailable';close()}
 if(!worker){
   try{worker=new Worker('./kit-worker.js?v=10be40eaa4b9',{type:'module'})}catch{return fail()}
   worker.onerror=()=>{close();const el=document.getElementById('kitWait');if(el)el.textContent='Preview unavailable'}
   document.getElementById('dialog').addEventListener('close',close,{once:true})
 }
 const id=++sequence
 const w=432,h=Math.round(w*formats[s.sensor||0][2]/formats[s.sensor||0][1])
 latest=()=>{
   active=true;latest=null
   worker.onmessage=({data})=>{
     active=false
     if(canvas.isConnected&&data.id===sequence){
       if(!data.pixels)return fail()
       canvas.width=w;canvas.height=h
       canvas.getContext('2d').putImageData(new ImageData(data.pixels,w,h),0,0)
       note.hidden=true;canvas.classList.add('exposed')
     }
     latest?.()
   }
   worker.postMessage({id,w,h,...room.previewAssets,geo:room.geometry,dynamic:room.dynamic,art:room.geometry?.art||room.portraitMap,
     params:pack(s),s:{...s,transit:null}})
 }
 if(!active)latest()
}
