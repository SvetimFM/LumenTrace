import {entryField,edgeOf,totalZoom,maxDepth,minimumField,stops,stopLabels,fieldOf,landmark,phase,describeDepth,unitLabel,restoreDepth,writeDepth,shiftDepth,materialOf} from './matter-depth.js?v=85795f56c66f'
import {mesoBridge} from './meso.js?v=85795f56c66f'
import {deviceProfile} from './device.js?v=85795f56c66f'
import {FilmBudget,dimensions} from './transport.js?v=85795f56c66f'
import {wingSource} from './wing-field.js?v=85795f56c66f'
import {microscopeRenderer} from './micro-pass.js?v=85795f56c66f'
import {encodeWorld,decodeWorld,wingHit,surfaceAddress} from './continuum.js?v=85795f56c66f'
import {specimen,siteInfo} from './specimen.js?v=85795f56c66f'
import {pollinatorPose} from './garden.js?v=85795f56c66f'
import {subjectBase} from './subjects.js?v=85795f56c66f'
import {packLights} from './lighting.js?v=85795f56c66f'
import {focusWing,wingFrame,wingNotes,wingLayer,constrainWing,wingLimit,wingLabel,wingAxes,objective,apertures} from './wing.js?v=85795f56c66f'
import {lotSeed} from './architecture.js?v=85795f56c66f'
export const samples=['Cell walls','Woven threads','Mineral strata','Thin film','Living water','Wing scales','Leaf pores','Pollen','Bee wing']
// Project the garden key onto the moving, unrolled wing. The angle can
// subsequently be changed at the microscope without moving the specimen.
export function wingLighting(scene,id=1){
 if(!scene.lights?.length||scene.wildlife===0||!scene.blooms?.points)return {}
 const base=subjectBase(scene),f={},lights=new Float32Array(96)
 if(!base?.butterfly?.bee)return {}
 const center=pollinatorPose(base,scene.blooms.points,scene.time,null,f)
 packLights(scene,lights)
 const l=center.map((x,i)=>lights[64+i]-(scene.surround?0:x))
 const dot=u=>u.reduce((s,x,i)=>s+x*l[i],0)/(Math.hypot(...l)||1)
 const x=dot(f.x),y=dot(f.y),z=dot(f.z)
 const a=Math.sign(id)*(x*f.ca+y*f.sa),b=y*f.ca-x*f.sa
 const span=f.cf*a+f.sf*z,normal=f.cf*z-f.sf*a
 const [dx,dy]=wingAxes(Math.abs(id)===2)
 const angle=(360+Math.round(180/Math.PI*Math.atan2(-dy*span-dx*b,dx*span-dy*b)))%360
 return {angle,incident:[Math.max(-1,Math.min(1,normal)),...lights.slice(68,71)]}
}
export function specimenLabel(m){
 const info=siteInfo(m)
 if(!info)return 'Representative model'
 const name=describeDepth(m).name
 return (name===info.label?'':info.label+' · ')+name+(info.proxy?' proxy':' model')
}
export function surface(scene,hit){
 const {mode,site,material}=specimen(scene,hit)
 const continuum=surfaceAddress(scene,hit,mode)
 const m={mode,site,material,continuum,seed:continuum.seed,time:continuum.time,x:0n,y:0n,bits:48,z:0,
   angle:Math.round(Math.atan2(hit[8]||0,hit[6]??1)*180/Math.PI+180)%360}
 if(mode!==8)return m
 Object.assign(m,wingLighting(scene,wingHit(hit[10],hit[11])?.id))
 return focusWing(m,hit[10],hit[11])
}
// At a deep zoom, retain the exact high bits and convert only a local
// neighbourhood to floats. The camera can cross the usual 2^53 wall.
const fixed=(n,e)=>BigInt(Math.round(n*2**(33+e-Math.floor(e))))<<BigInt(Math.floor(e)-33)
export function move(m,dz,u=0,v=0,dx=0,dy=0){
 const z=Math.min(m.mode===8?wingLimit:Infinity,Math.max(0,m.z+dz)),bits=Math.max(m.bits,Math.ceil(z)+48)
 const shift=BigInt(bits-m.bits)
 for(const [k,p,d] of [['x',u,dx],['y',v,dy]]){
   m[k]=(m[k]<<shift)+fixed(p-d,bits-m.z)-fixed(p,bits-z)
 }
 m.z=z;m.bits=bits
 if(m.mode===8)constrainWing(m)
}
// Travel is the finite user-facing axis. The fixed-point operator above
// remains usable for decoding historical slides whose addresses ran deeper.
export function travelScale(m,dz,u=0,v=0,dx=0,dy=0,w=1200,h=820){
 const edge=edgeOf(m),entry=entryField(m,w,h),prior=totalZoom(m)
 if(!Number.isFinite(dz+u+v+dx+dy))return
 const limit=maxDepth(m,w,h)
 const z=prior+dz>=limit-1e-10?limit:Math.max(0,prior+dz)
 const optical=Math.min(z,edge)-m.z
 // Stop moving the parent slide once the feature has been selected.
 if(optical||(!m.deep&&z<=edge&&(dx||dy))){
   let anchor=[u,v],pan=[dx,dy]
   if(m.mode===8){
     const {local}=wingFrame(w,h)
     anchor=local(u,v);pan=local(dx,dy)
   }
   move(m,optical,...anchor,...pan)
 }
 if(m.deep||z>edge){
   if(z===prior&&!dx&&!dy)return
   shiftDepth(m,z,entry,dx,dy)
   if(m.deep&&z===limit)m.deep.nm=minimumField
 }
}
export function layers(m){
 // Keep the original specimen and its fine structure in register.
 // Only historical, out-of-range addresses need the old octave decoder.
 const octave=m.z<=edgeOf(m)?0:m.z/2
 const u=new Float32Array(19),band=Math.floor(octave),t=octave-band,fade=t*t*(3-2*t)
 const fine=m.mode>=4?.045:.22
 for(let i=0;i<3;i++){
   const n=band+i,e=n*2,local=k=>{
     const b=BigInt(m.bits-e)
     return Number(BigInt.asIntN(Number(b)+6,m[k])>>(b-32n))/2**32
   }
   u.set([local('x')*7,local('y')*7,7*2**(e-m.z),[(1-fine)*(1-fade),fine+(1-2*fine)*fade,fine*fade][i],lotSeed(m.seed,n,0)/4294967296],5*i)
 }
 const a=m.angle*Math.PI/180
 u.set([m.mode,Math.cos(a),Math.sin(a),m.seed/4294967296],15)
 return u
}
export function slideParams(m){
 const data=new Float32Array(20)
 data.set(layers(m))
 // Wing relief has its own chart instead of the three generic octaves.
 if(m.mode===8){
   data.fill(0,0,15)
   if(m.incident)data.set([1,...m.incident],0)
 }
 data[19]=m.time||0
 return data
}
export const zoomLabel=z=>{
 const v=2**z
 if(z>=50)return '2^'+Number(z.toFixed(3))+'×'
 if(v>=1e4){
   const k=Math.floor(Math.log10(v)/3)
   return +(v/1000**k).toPrecision(4)+['','k','M','B','T'][k]+'×'
 }
 return (v<16?v.toFixed(2):+v.toPrecision(5))+'×'
}

// Links retain signed fixed-point centres. Never downcast a pan to a double,
// even for a slide that has been zoomed out after a deep exploration.
const maxZoom=16384,defaultSeed=8322
function origin(mode,seed=defaultSeed){
 return {mode,seed,x:0n,y:0n,bits:48,z:0,angle:135,time:0}
}
export function slideLink(m,base){
 const url=new URL('drop.html',base)
 url.searchParams.set('slide',m.mode)
 url.searchParams.set('seed',m.seed)
 writeDepth(m,url.searchParams)
 if(siteInfo(m))url.searchParams.set('specimen',m.site)
 const lineage=encodeWorld(m.continuum)
 if(lineage)url.searchParams.set('lineage',lineage)
 const state=[m.mode===8?2:1,m.bits,m.z,m.angle,m.time??0,m.x.toString(16),m.y.toString(16)]
 if(m.mode===8)state.push(+!!m.pupal,m.na??'',m.offset??'',...(m.incident||[]))
 url.hash='scope='+state.join(',')
 return url.href
}
function restoreSpecimen(m,q){
 if(!restoreDepth(m,q))return null
 if(q.has('specimen')){
   m.site=q.get('specimen')
   if(q.getAll('specimen').length!==1||!siteInfo(m))return null
 }
 return m
}
export function readSlide(href){
 try{
   const url=new URL(href),q=url.searchParams
   if(q.getAll('slide').length!==1||!(/^[0-8]$/).test(q.get('slide'))||q.getAll('seed').length>1)return null
   const seed=q.get('seed')??String(defaultSeed)
   if(!/^\d{1,10}$/.test(seed)||+seed>0xffffffff)return null
   const m=origin(+q.get('slide'),+seed)
   if(q.has('lineage')){
     if(q.getAll('lineage').length!==1)return null
     m.continuum=decodeWorld(q.get('lineage'))
     if(!m.continuum)return null
   }
   if(!url.hash)return restoreSpecimen(m,q)
   const wing=m.mode===8&&url.hash.startsWith('#scope=2,')
   if((!wing&&!url.hash.startsWith('#scope=1,'))||url.hash.length>8500)return null
   const xs=url.hash.slice(9).split(',')
   if(wing){
     if(![9,13].includes(xs.length)||!['0','1'].includes(xs[6]))return null
     if(xs[6]==='1')m.pupal=true
     if(xs[7]!==''){
       if(!apertures.some(a=>String(a)===xs[7]))return null
       m.na=Number(xs[7])
     }
     if(xs[8]!==''){
       if(!/^-?\d{1,2}$/.test(xs[8])||Math.abs(+xs[8])>20)return null
       m.offset=+xs[8]
     }
     if(xs.length===13){
       const key=xs.slice(9)
       if(key.some(v=>v.length>32||!/^[-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v)))return null
       m.incident=key.map(Number)
       if(Math.abs(m.incident[0])>1||m.incident.slice(1).some(x=>x<0||x>100))return null
     }
     xs.length=6
   }
   if(xs.length!==6)return null
   const [bits,z,angle,time]=xs.slice(0,4).map(v=>v.length<=32&&/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v)?Number(v):NaN)
   if(![bits,z,angle,time].every(Number.isFinite)||!Number.isInteger(bits)||bits>maxZoom+48||
      z<0||z>maxZoom||bits<48+Math.ceil(z)||angle<0||angle>360||time<0||time>1e8)return null
   const [x,y]=xs.slice(4).map(v=>{
     if(!/^-?[0-9a-f]+$/i.test(v)||v.length>Math.ceil(bits/4)+12)throw Error('Invalid centre')
     return v[0]==='-'?-BigInt('0x'+v.slice(1)):BigInt('0x'+v)
   })
   const restored={...m,bits,z,angle,time,x,y}
   if(m.mode===8){
     if(bits>48+wingLimit||z>wingLimit)return null
     // v16 links above 64× explicitly represented developing tissue.
     if(!wing&&z>=6)restored.pupal=true
     constrainWing(restored)
     if(restored.x!==x||restored.y!==y)return null
   }
   return restoreSpecimen(restored,q)
 }catch{return null}
}
const legends=[
 'Trace the ridges between neighboring cells and the raised centers inside them.',
 'Follow a thread across the weave. The fine ribs run along each strand.',
 'Turn the light across the bands to bring out the folds in the rock.',
 'Play the slide to watch color ripple across a shifting film.',
 'Play the current to follow drifting diatoms. Zoom in to see the pores in their silica shells.',
 'Look for scalloped edges, tiny crossbars and ridges on each overlapping scale.',
 'Play the slide to see pairs of guard cells open and close each pore.',
 'Side lighting reveals the three furrows and spines on each pollen grain.'
]
const glyphs={
 film:'M3 5h12v14H3zM15 10l6-4v12l-6-4Z',
 back:'M15 5l-7 7 7 7',
 share:'M12 14V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
 next:'M5 12h14m-6-6 6 6-6 6',
 prev:'M19 12H5m6-6-6 6 6 6',
 pick:'m7 10 5 5 5-5',
 home:'M4 12a8 8 0 1 0 2-5M4 4v5h5M12 9v6m-3-3h6',
 light:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
 play:'M7 4l12 8-12 8Z',
 pause:'M8 5v14m8-14v14',
 shot:'M3 8h4l2-3h6l2 3h4v12H3zM8.5 13.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
 cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
 info:'M12 11v5m0-9v.3M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'

export function microscope(m,module,save,journey,swim,{underwater=false,linked=false,detector=null,onExplore=null,room=null,film=null,entrance=null,onOrbit=null}={}){
 if(document.getElementById('matter'))return
 // Migrate old recursive zooms at the same address, bounded at the proton.
 if(!m.deep&&m.z>edgeOf(m)){
   const prior=m.z
   m.z=edgeOf(m);travelScale(m,prior-m.z)
 }
 const original=m.mode
 const box=document.createElement('dialog')
 box.id='matter'
 box.setAttribute('aria-label','Microscope')
 box.innerHTML=`<canvas aria-label="Procedural material study" tabindex="0"></canvas>
 <div class="scopeWait" role="status">Focusing…</div>
 <div class="scopeHead">
   <button id="exitLayer" aria-label="Return" title="Return">${icon('back')}<span>Return</span></button>
   <button class="scopeExplore" ${onExplore?'':'hidden'}>Explore</button><strong>Microscope</strong>
   <div class="scopeLinks">
     <button id="beyond" hidden></button>
     <button id="scopeFilm" aria-label="Scale film" title="Scale film (F)" ${film?'':'hidden'}>${icon('film')}<span>Film</span></button>
     <button class="scopeShare" aria-label="Share slide" title="Share slide">${icon('share')}<span>Share</span></button>
     <button class="scopeSwim" ${swim?'':'hidden'}>${icon('cube')}${underwater?'Back to 3D':'Swim in 3D'}</button>
   </div>
 </div>
 <div class="scopeSpecimen">
   <div class="scopePicker">
     <span class="scopeIndex"></span>
     <label><select aria-label="Microstructure">${samples.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select>${icon('pick')}</label>
     <button class="scopeInfo" aria-label="Slide information" aria-expanded="true">${icon('info')}</button>
   </div>
   <div class="wingSteps" role="group" aria-label="Wing study" hidden>
     <button data-stop="0">Wing</button><button data-stop="4">Membrane</button><button data-stop="7">Pupal cells</button>
   </div>
   <div class="scopeBench" hidden>
     <label title="Numerical aperture of the simulated air objective">NA
       <select aria-label="Numerical aperture">${apertures.map(a=>'<option value="'+a+'">'+a.toFixed(2)+'</option>').join('')}</select>
     </label>
     <label>Focus <input type="range" min="-20" max="20" aria-label="Focus offset in micrometres"><span></span></label>
   </div>
   <div class="scopeCaption"><p></p><small>Simulated slide · Relative magnification</small></div>
 </div>
 <div class="scopeRuler" hidden aria-label="Simulated scale"><span></span><i></i></div>
 <div class="scopeCopy" hidden><input aria-label="Slide link" readonly><button>Done</button></div>
 <div class="depthTrack">
   <div class="depthReadout"><strong></strong><span></span></div>
   <button id="scopeLoop" title="Artistic transition from the quark model back to orbit" hidden>Loop to Earth${icon('next')}</button>
   <div class="depthRail" role="group" aria-label="Scales of matter">
    ${stops.map((id,i)=>'<button data-level="'+id+'" aria-label="'+stopLabels[i]+'">'+stopLabels[i]+'</button>').join('')}
   </div>
   <input type="range" min="0" step="any" aria-label="Scale of matter">
 </div>
 <div class="scopeBar">
   <div class="scopeLight">
     ${icon('light')}<input type="range" min="0" max="360" aria-label="Light direction">
     <span></span>
   </div>
   <div class="scopeScale">
     <button aria-label="Zoom out">−</button>
     <button class="scopeValue" aria-label="Set magnification" aria-expanded="false"><output></output>${icon('pick')}</button>
     <button aria-label="Zoom in">+</button>
     <button aria-label="Reset view" title="Reset view">${icon('home')}</button>
     <form class="scopeFine" hidden>
       <label>Magnification <input type="text" inputmode="decimal" aria-label="Relative magnification" maxlength="32" required></label>
       <button type="submit">Set</button>
       <div>${[1,2,4,16,64,256].map(v=>'<button type="button" data-zoom="'+v+'">'+v+'×</button>').join('')}</div>
     </form>
   </div>
   <div class="scopeActions">
     <button id="flow" hidden aria-label="Play" aria-pressed="false"></button>
     <button id="exposeLayer">${icon('shot')}<span>Capture</span></button>
   </div>
 </div>
 <div class="scopeToast" role="status" hidden></div>`
 document.body.append(box)
 box.showModal()
 const $=s=>box.querySelector(s),c=$('canvas'),ctx=c.getContext('2d',{alpha:false})
 // Retain only the rendered camera image for the brief optical handoff.
 // The overlay never enters a capture or the fixed-point slide coordinates.
 let transition,blend
 if(entrance?.frame?.width&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const frame=entrance.frame,aspect=c.clientWidth/c.clientHeight
   const outside=document.createElement('canvas')
   outside.width=Math.max(1,Math.round(Math.min(960,960*aspect)))
   outside.height=Math.max(1,Math.round(outside.width/aspect))
   const context=outside.getContext('2d',{alpha:false})
   context.drawImage(frame,0,0,outside.width,outside.height)
   outside.id='scopeEntrance'
   c.after(outside)
   $('.scopeWait').hidden=true
   transition=()=>{
     const target=document.createElement('canvas')
     target.width=c.width;target.height=c.height
     target.getContext('2d').drawImage(c,0,0)
     // Save the surface before drawing an intermediate field into outside.
     const start=document.createElement('canvas')
     start.width=outside.width;start.height=outside.height
     start.getContext('2d').drawImage(outside,0,0)
     const draw=mesoBridge(start,target,{material:materialOf(m),seed:m.seed,startNm:entrance.nm,
       endNm:fieldOf(m,c.clientWidth,c.clientHeight),angle:m.angle})
     let first
     function step(now){
       first??=now
       const t=Math.min(1,(now-first)/420)
       if(t===1||!alive||record){outside.remove();return}
       draw(context,t*t*(3-2*t))
       blend=requestAnimationFrame(step)
     }
     blend=requestAnimationFrame(step)
   }
 }
 const pick=$('select'),flow=$('#flow'),light=$('.scopeLight input'),capture=$('#exposeLayer'),fine=$('.scopeFine')
 const field=$('.scopeFine input'),value=$('.scopeValue'),toast=$('.scopeToast'),copy=$('.scopeCopy')
 const reset=$('[aria-label="Reset view"]'),minus=$('[aria-label="Zoom out"]'),plus=$('[aria-label="Zoom in"]')
 const bench=$('.scopeBench'),na=$('.scopeBench select'),offset=$('.scopeBench input'),ruler=$('.scopeRuler')
 const track=$('.depthTrack'),axis=track.querySelector('input'),rail=[...box.querySelectorAll('.depthRail button')]
 const sessions=new Map(),pts=new Map()
 const {compact,tier}=deviceProfile()
 const maxSide=compact?960:tier==='balanced'?1280:1600
 const budget=new FilmBudget({pixels:compact?9000:18000,min:4200,max:compact?48000:108000,ms:compact?34:45})
 let motionGrid,adjustment,lastWidth,lastHeight
 let busy=false,next=0,first=true,record=false,alive=true,job,worker,local
 let source,sourceSent=false,specimen
 let playing=false,lastTick=0,frame=0,timer,settle,watchdog,shown=0,version=0
 function note(text,delay=3000){
   toast.hidden=false;toast.textContent=text
   clearTimeout(timer)
   if(delay)timer=setTimeout(()=>toast.hidden=true,delay)
 }
 function setPlaying(active){
   playing=active
   cancelAnimationFrame(frame)
   if(playing){
     lastTick=performance.now()
     frame=requestAnimationFrame(tick)
   }
   const label=playing?'Pause':'Play'
   flow.setAttribute('aria-label',label)
   flow.setAttribute('aria-pressed',String(playing))
   flow.title=label
   flow.innerHTML=icon(playing?'pause':'play')+'<span>'+label+'</span>'
 }
 function tick(now){
   if(!alive||!playing)return
   if(!busy&&!record&&!document.hidden&&now-lastTick>=1000/30){
     m.time=(m.time||0)+Math.min(.25,(now-lastTick)*.001);lastTick=now;draw(1,true)
   }
   frame=requestAnimationFrame(tick)
 }
 flow.onclick=()=>{
   if(record||flow.hidden)return
   setPlaying(!playing)
   draw(playing?1:2)
 }
 function recording(on){
   record=on
   for(const el of box.querySelectorAll('button,select,input'))el.disabled=on
   $('#exposeLayer span').textContent=on?'Exposing…':'Capture'
   if(!on)indicate()
 }
 function fail(){
   if(!alive)return
   $('.scopeWait').hidden=true
   busy=false;next=0;recording(false);setPlaying(false)
   note('Slide unavailable. Try another specimen or return to the camera.',0)
 }
 async function fallback(){
   clearTimeout(watchdog)
   if(!alive||local)return
   worker?.terminate();worker=null
   try{
     local=microscopeRenderer(module,{sliceMs:7})
     if(job&&busy)await request(job)
   }catch{fail()}
 }
 async function request(task){
   try{
     task.start=performance.now()
     if(task.quality>1)caption('Tracing…')
     const wing=task.snapshot.mode===8&&(!task.snapshot.deep||task.snapshot.deep.nm>task.snapshot.deep.entry/2)
     if(wing&&source===undefined)source=wingSource(room,task.snapshot)
     if(worker){
       worker.postMessage({...task,module:first?module:null,source:wing&&!sourceSent?source:undefined})
       if(wing)sourceSent=true
       first=false
       watchdog=setTimeout(fallback,task.quality===3?90000:20000)
     }else{
       const response=await local({...task,source},()=>alive&&!task.cancelled,()=>new Promise(requestAnimationFrame),receive)
       if(response&&alive)await receive(response)
     }
   }catch{if(worker)fallback();else fail()}
 }
 try{
   worker=new Worker('./matter-worker.js?v=85795f56c66f',{type:'module'})
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.onmessageerror=fallback
   worker.onmessage=({data})=>{if(alive&&worker)receive(data)}
 }catch{fallback()}
 function cancelPending(){
   if(!job||job.quality===3||job.cancelled)return
   job.cancelled=true
   worker?.postMessage({cancel:true})
 }
 function visibility(){
   if(document.hidden){
     clearTimeout(watchdog)
     if(job&&job.quality!==3){
       next=next||job.quality
       cancelPending()
     }
   }else{
     if(worker&&job)watchdog=setTimeout(fallback,job.quality===3?90000:20000)
     if(!busy&&next)draw(next)
   }
 }
 document.addEventListener('visibilitychange',visibility)
 function draw(level=1,inFrame=false){
   if(!alive)return
   next=level===3||next===3?3:level
   if(busy){
     if(job?.quality===2)cancelPending()
     return
   }
   if(document.hidden&&next!==3)return
   busy=true;job=null
   if(inFrame)submit()
   else requestAnimationFrame(submit)
 }
 function submit(){
   if(!alive)return
   if(document.hidden&&next!==3){busy=false;return}
   const quality=next;next=0
   const width=Math.max(1,c.clientWidth),height=Math.max(1,c.clientHeight),aspect=width/height
   lastWidth=width;lastHeight=height
   const long=Math.max(width,height)*devicePixelRatio
   const settled=Math.min(maxSide,Math.max(compact?640:900,Math.ceil(long)))
   // Keep one grid while adjusting the same site so the worker can reuse
   // its geometry. Slow frames still force a smaller motion grid.
   const [w,h]=quality===1
     ?adjustment&&motionGrid||budget.grid(...dimensions(aspect,Math.min(1920,Math.max(width,height))))
     :dimensions(aspect,quality===3?1920:settled)
   // A single medium grid bridges the wait for the first full-resolution
   // sample on large displays. Skip it if motion already resolves this much.
   const coarse=quality===2&&w*h>320000&&budget.pixels<75000?dimensions(aspect,compact?320:416):null
   job={w,h,quality,coarse,refocus:adjustment==='focus',data:slideParams(m),snapshot:{...m},version,detector:quality===3?detector:null}
   request(job)
 }
 function caption(status,field=false){
   if(m.deep){
     const {atom}=describeDepth(m)
     $('.scopeCaption small').textContent=atom+' · Illustrative model · '+(status==='Path traced'?'Settled':status)
     return
   }
   if(m.site&&m.mode!==8){
     $('.scopeCaption small').textContent=specimenLabel(m)+' · '+status
     return
   }
   $('.scopeCaption small').textContent=m.mode===8
     ?'Model · '+(field?'Scene radiance':m.incident?'Field key':'Bench lamp')+' · '+status
     :'Simulated slide · Illustrative scale · '+status
 }
 async function receive(data){
   clearTimeout(watchdog)
   if(data.error){fallback();return}
   if(data.working){if(!document.hidden)watchdog=setTimeout(fallback,20000);return}
   const {quality,snapshot,version:revision}=job
   const [w,h]=data.grid||[job.w,job.h]
   if(data.cancelled){busy=false;job=null;if(next)draw(next);return}
   if(quality===1){
     const elapsed=data.elapsed??performance.now()-job.start
     if(!job.refocus)budget.record(w*h,elapsed)
     if(revision===version)motionGrid=elapsed>budget.ms*1.5?null:[w,h]
   }
   if(revision===version||quality===3||quality===1&&phase(snapshot)===phase(m)&&snapshot.mode===m.mode&&!!snapshot.pupal===!!m.pupal&&performance.now()-shown>75){
     caption(data.grid?'Tracing':data.progress?'Refining · '+data.spp+'/4':quality===1?'Tracing':'Path traced',data.field)
     if(c.width!==w||c.height!==h){c.width=w;c.height=h}
     ctx.putImageData(new ImageData(data.pixels,w,h),0,0)
     c.dataset.samples=data.spp
     c.dataset.phase=data.progress?'refining':quality===1?'motion':quality===2?'settled':'capture'
     if(revision===version&&!record)$('#scopeLoop').disabled=false
     if(!shown)$('.scopeWait').hidden=true
     if(transition){transition();transition=null}
     shown=performance.now()
   }
   if(data.progress){
     if(worker&&!document.hidden)watchdog=setTimeout(fallback,20000)
     return
   }
   if(quality===3){
     try{
       const url=await new Promise((ok,no)=>c.toBlob(blob=>{
         if(!blob)return no(Error('JPEG unavailable'))
         const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob)
       },'image/jpeg',.955))
       const stored=await save(url,snapshot,data.digital)
       note(stored?'Saved to Gallery':'Saved for this session')
     }catch{note('Could not save this exposure')}
     recording(false)
   }
   busy=false;job=null;if(next)draw(next)
 }
 const limit=()=>maxDepth(m,c.clientWidth||1200,c.clientHeight||820)
 const go=z=>refresh(z-totalZoom(m))
 function visitLevel(key){
   if(record)return
   hideFine()
   if(key==='slide')go(0)
   else{
     const nm=landmark(m,key)
     const z=edgeOf(m)+Math.log2(entryField(m,c.clientWidth,c.clientHeight)/nm)
     go(z)
     if(m.deep){
       m.deep={...m.deep,nm,x:0,y:0}
       indicate()
     }
   }
   c.focus({preventScroll:true})
 }
 for(const b of rail)b.onclick=()=>visitLevel(b.dataset.level)
 axis.oninput=()=>go(Number(axis.value))
 function scaleUI(){
   const {level,title,note}=describeDepth(m),wing=m.mode===8,model=!!m.deep
   const w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),nm=fieldOf(m,w,h)
   $('#scopeLoop').hidden=!onOrbit||m.deep?.nm!==minimumField
   const old=box.dataset.level
   box.dataset.level=level
   track.querySelector('strong').textContent=model?title:samples[m.mode]
   track.querySelector('.depthReadout span').textContent=(model?'Model · ':'')+unitLabel(nm)+' across'+(m.deep?.nm===minimumField?' · Limit':'')
   rail[2].textContent=materialOf(m)>=5?'Lattice':'Molecule'
   rail[2].setAttribute('aria-label',rail[2].textContent)
   for(const b of rail)b.setAttribute('aria-pressed',String(b.dataset.level===level))
   axis.max=limit();axis.value=totalZoom(m)
   axis.style.setProperty('--read',100*totalZoom(m)/limit()+'%')
   axis.setAttribute('aria-valuetext',(model?title:samples[m.mode])+', '+unitLabel(nm)+' across')
   bench.hidden=$('.wingSteps').hidden=!wing||model
   ruler.hidden=false
   flow.hidden=model||![3,4,6].includes(m.mode)
   if(flow.hidden&&playing)setPlaying(false)
   $('.scopeSwim').hidden=!swim||wing||model
   if(model){
     $('.scopeCaption p').textContent=note
     c.setAttribute('aria-label',title+' · illustrative model · '+unitLabel(nm)+' across')
   }else if(!wing){
     $('.scopeCaption p').textContent=legends[m.mode]
     c.setAttribute('aria-label','Procedural material study · '+samples[m.mode])
   }
   if(old!==level)caption('Preview')
   if(!wing||model){
     const pitch=nm/Math.max(w,h),goal=Math.min(w*.19,100)*pitch
     const base=10**Math.floor(Math.log10(goal))
     const length=base*([5,2,1].find(v=>v*base<=goal)||1)
     ruler.querySelector('i').style.width=length/pitch+'px'
     ruler.querySelector('span').textContent=unitLabel(length)
   }
 }
 function indicate(){
   scaleUI()
   if(m.mode===8&&!m.deep){
     const step=wingLayer(m.z,m.pupal)
     const label=wingLabel(m)
     pick.options[8].textContent=label
     $('.wingSteps button:nth-child(2)').textContent=m.pupal?'Adult':'Membrane'
     const {pitch,rayleigh}=objective(m,Math.max(1,c.clientWidth),Math.max(1,c.clientHeight))
     const base=10**Math.floor(Math.log10(100*pitch))
     const length=base*([5,2,1].find(k=>k*base<=100*pitch)||1)
     ruler.querySelector('i').style.width=length/pitch+'px'
     const distance=length>=1000?(length/1000)+' mm':+length.toPrecision(3)+' µm'
     ruler.querySelector('span').textContent=distance
     na.title='Simulated wing · Rayleigh separation '+rayleigh.toFixed(2)+' µm at 550 nm'
     na.value=String(m.na??.25);offset.value=m.offset||0
     $('.scopeBench span').textContent=(m.offset>0?'+':'')+(m.offset||0)+' µm'
     $('.scopeCaption p').textContent=wingNotes[step]
     for(const [i,b] of [...$('.wingSteps').children].entries())b.setAttribute('aria-pressed',String(i===step))
     c.setAttribute('aria-label',step===2?'Developing pupal epithelium model · '+label:'Adult bee · '+label)
   }
   $('output').textContent=zoomLabel(totalZoom(m))
   minus.disabled=totalZoom(m)===0&&(!linked||m.mode!==original);plus.disabled=totalZoom(m)>=limit()-1e-9
   light.value=m.angle
   $('.scopeLight span').textContent=m.angle+'°'
   light.setAttribute('aria-valuetext',m.angle+' degrees')
   $('.scopeLight svg').style.transform='rotate('+m.angle+'deg)'
 }
 function refresh(dz=0,x=0,y=0,dx=0,dy=0){
   if(record||!alive)return
   if(linked&&m.mode===original&&totalZoom(m)===0&&dz<0)return box.close()
   if(dz>0&&totalZoom(m)>=limit()-1e-9&&!dx&&!dy)return
   if(dz||dx||dy)travelScale(m,dz,x,y,dx,dy,c.clientWidth,c.clientHeight)
   motionGrid=null
   changed()
 }
 function changed(control){
   adjustment=control
   const current=m.pupal?'pupa':m.mode
   if(specimen!==current){
     // A pending exposure must never appear under another specimen's label.
     specimen=current;shown=0
     ctx.clearRect(0,0,c.width,c.height)
     delete c.dataset.samples;delete c.dataset.phase
     $('.scopeWait').hidden=!!transition
   }
   version++;indicate()
   // Never start an orbital match on an earlier scale that is still on screen.
   $('#scopeLoop').disabled=true
   if(c.dataset.phase)c.dataset.phase='pending'
   draw(1);clearTimeout(settle);settle=setTimeout(()=>{if(!playing&&!record)draw(2)},180)
 }
 const pos=e=>{
   const r=c.getBoundingClientRect(),d=Math.max(r.width,r.height,1)
   return [(e.clientX-r.left-r.width*.5)/d,(e.clientY-r.top-r.height*.5)/d]
 }
 const span=()=>{const [a,b]=pts.values();return Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const center=()=>{const [a,b=a]=pts.values();return [(a[0]+b[0])*.5,(a[1]+b[1])*.5]}
 c.onpointerdown=e=>{
   if(pts.size>1||record)return
   c.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e));c.focus({preventScroll:true})
 }
 c.onpointermove=e=>{
   if(!pts.has(e.pointerId))return
   const a=center(),dist=pts.size===2?span():1
   pts.set(e.pointerId,pos(e));const b=center()
   refresh(pts.size===2?Math.log2(span()/dist):0,b[0],b[1],b[0]-a[0],b[1]-a[1])
 }
 c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>pts.delete(e.pointerId)
 c.onwheel=e=>{e.preventDefault();refresh(Math.max(-1,Math.min(1,-e.deltaY*(e.deltaMode?.18:e.ctrlKey?.015:.008))),...pos(e))}
 c.ondblclick=e=>refresh(1,...pos(e))
 minus.onclick=e=>refresh(e.shiftKey?-.1:-1)
 plus.onclick=e=>refresh(e.shiftKey?.1:1)
 reset.onclick=()=>{
   Object.assign(m,{x:0n,y:0n,bits:48,z:0})
   delete m.deep;delete m.pupal;delete m.offset;refresh()
 }
 na.onchange=()=>{m.na=Number(na.value);changed('focus')}
 offset.oninput=()=>{m.offset=Number(offset.value);changed('focus')}
 light.oninput=()=>{m.angle=+light.value;changed('light')}
 function hideFine(){fine.hidden=true;value.setAttribute('aria-expanded','false')}
 value.onclick=()=>{
   if(!fine.hidden){hideFine();return}
   value.setAttribute('aria-expanded','true')
   fine.hidden=false
   field.value=totalZoom(m)<15?String(+(2**totalZoom(m)).toFixed(6)):'2^'+totalZoom(m)
   field.setCustomValidity('');field.focus();field.select()
 }
 field.oninput=()=>field.setCustomValidity('')
 fine.onsubmit=e=>{
   e.preventDefault()
   const n=field.value.trim().replace(',','.')
   const z=n.startsWith('2^')&&n.length>2?Number(n.slice(2)):Math.log2(Number(n))
   if(!Number.isFinite(z)||z<0||z>limit()+.0005){
     field.setCustomValidity('Enter 1 or more, up to '+'2^'+limit().toFixed(3)+'.');field.reportValidity();return
   }
   hideFine();go(n==='2^'+limit().toFixed(3)?limit():z);c.focus()
 }
 for(const b of fine.querySelectorAll('button[data-zoom]'))b.onclick=()=>{hideFine();go(Math.log2(+b.dataset.zoom))}
 for(const b of $('.wingSteps').children)b.onclick=()=>{
   const stop=+b.dataset.stop
   if(stop===0)reset.click()
   else if(stop===7){
     m.pupal=true
     refresh(m.z<6?7-m.z:0)
   }else{
     const dz=m.pupal?0:stop-m.z
     delete m.pupal
     refresh(dz)
   }
   c.focus()
 }
 function select(){
   bench.hidden=ruler.hidden=$('.wingSteps').hidden=m.mode!==8
   pick.options[8].textContent=samples[8]
   $('.scopeSwim').hidden=!swim||m.mode===8
   caption('Preview')
   c.setAttribute('aria-label','Procedural material study')
   pick.value=m.mode
   $('.scopeIndex').textContent=String(m.mode+1).padStart(2,'0')
   $('.scopeCaption p').textContent=legends[m.mode]
   flow.hidden=![3,4,6].includes(m.mode)
   setPlaying(false)
   if(journey){
     const b=$('#beyond'),dest=journey()
     b.hidden=!dest
     if(dest){b.textContent=dest.title;b.insertAdjacentHTML('beforeend',icon('next'));b.onclick=()=>{box.close();dest.enter()}}
   }
   refresh()
 }
 pick.onchange=()=>{
   sessions.set(m.mode,{...m})
   for(const key of ['pupal','na','offset','incident','continuum','material','site','deep'])delete m[key]
   Object.assign(m,sessions.get(+pick.value)||{...origin(+pick.value,m.seed),time:m.time||0})
   select()
 }
 $('.scopeInfo').onclick=e=>{
   const cap=$('.scopeCaption')
   cap.hidden=!cap.hidden
   e.currentTarget.setAttribute('aria-expanded',String(!cap.hidden))
 }
 $('.scopeSwim').onclick=()=>{if(swim){box.close();swim({...m})}}
 $('.scopeShare').onclick=async()=>{
   const url=slideLink(m,location.href)
   if(playing){setPlaying(false);draw(2)}
   try{await navigator.clipboard.writeText(url);note('Slide link copied')}
   catch{
     const link=$('.scopeCopy input')
     copy.hidden=false;link.value=url;link.focus();link.select()
   }
 }
 $('.scopeCopy button').onclick=()=>{copy.hidden=true;c.focus()}
 box.onpointerdown=e=>{
   if(e.target===c)toast.hidden=true
   if(!fine.hidden&&!fine.contains(e.target)&&!value.contains(e.target))hideFine()
   if(!copy.hidden&&!copy.contains(e.target))copy.hidden=true
 }
 $('.scopeExplore').onclick=()=>{
   if(!record&&onExplore)onExplore(()=>new Promise(resolve=>{
     box.addEventListener('close',resolve,{once:true})
     box.close()
   }))
 }
 $('#scopeLoop').onclick=()=>{
   if(!onOrbit||record||!alive||m.deep?.nm!==minimumField)return
   // The last field remains a finite physical illustration. A deliberate
   // choice starts a fresh orbital approach with the same world clock.
   const still=document.createElement('canvas')
   still.width=c.width;still.height=c.height
   still.getContext('2d').drawImage(c,0,0)
   box.addEventListener('close',()=>onOrbit(still),{once:true})
   box.close()
 }
 $('#scopeFilm').onclick=async()=>{
   if(record||!film)return
   setPlaying(false);pts.clear();hideFine()
   await film(structuredClone(m),original===m.mode)
   if(alive)c.focus({preventScroll:true})
 }
 $('#exitLayer').onclick=()=>box.close()
 capture.onclick=()=>{if(record)return;pts.clear();setPlaying(false);clearTimeout(settle);recording(true);draw(3)}
 box.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'&&(!fine.hidden||!copy.hidden)){e.preventDefault();hideFine();copy.hidden=true;c.focus();return}
   if(record||['INPUT','SELECT'].includes(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key.toLowerCase()==='f'&&film&&!e.repeat){e.preventDefault();return $('#scopeFilm').click()}
   if(e.key.toLowerCase()==='x'&&!e.repeat)return $('.scopeExplore').click()
   if(e.key.toLowerCase()==='j'){e.preventDefault();box.close();return}
   if(e.key.toLowerCase()==='o'&&!$('#scopeLoop').hidden&&!e.repeat)return $('#scopeLoop').click()
   if(e.key==='End'){e.preventDefault();visitLevel('quarks');return}
   if(e.key==='+'||e.key==='=')refresh(1)
   if(e.key==='-')refresh(-1)
   if(e.target!==c)return
   if(e.key===' '){e.preventDefault();if(!flow.hidden)flow.click()}
   if(e.key==='Home')reset.click()
   const step=e.shiftKey?.02:.1
   if(e.key.startsWith('Arrow')){
     e.preventDefault()
     refresh(0,0,0,step*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),step*((e.key==='ArrowUp')-(e.key==='ArrowDown')))
   }
 }
 const resized=()=>{
   if(lastWidth===c.clientWidth&&lastHeight===c.clientHeight)return
   pts.clear();refresh()
 }
 const resize=new ResizeObserver(resized);resize.observe(c)
 box.oncancel=e=>{if(record)e.preventDefault()}
 box.onclose=()=>{
   alive=false;cancelAnimationFrame(blend);cancelAnimationFrame(frame);resize.disconnect();worker?.terminate()
   document.removeEventListener('visibilitychange',visibility)
   clearTimeout(timer);clearTimeout(settle);clearTimeout(watchdog);box.remove()
 }
 select();c.focus()
 if(matchMedia('(max-height: 510px)').matches||m.mode===8&&matchMedia('(max-width: 700px)').matches)$('.scopeInfo').click()
 if(!m.deep)note(matchMedia('(pointer: coarse)').matches?'Pinch to magnify · Drag to explore':'Scroll to magnify · Drag to explore',1800)
}
