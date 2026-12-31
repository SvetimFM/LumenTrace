import {cpuFilm} from './device.js?v=a24778a34563'
import {setBedBudget} from './instances.js?v=a24778a34563'
import {profile3070,walkTest} from './walk-test.js?v=a24778a34563'
import {response} from './negative.js?v=a24778a34563'
import {capture,resolution} from './exposure.js?v=a24778a34563'
import {native,nativeGrid,ratioLabel} from './gate.js?v=a24778a34563'
import {readings} from './viewfinder.js?v=a24778a34563'
import {abilities,ready} from './highlights.js?v=a24778a34563'
import {irisLabel,sceneReadout} from './readout.js?v=a24778a34563'
const $=id=>document.getElementById(id);
const stillLevels=[0,4,16,32,64,128,512,4096];
const motionRates=[24,30,40,60,90]
const sizes=[0,1280,1920,2560,3840,native],samples=[0,4,8,16,32,64,128,256,512,1024,2048,4096],bounces=[0,1,2,3,4,6,8,10,12,16,24,32];
const duration=v=>v<60?Math.max(.01,v).toFixed(v<2?2:1)+' s':v<3600?(v/60).toFixed(1)+' min':(v/3600).toFixed(1)+' h';
const amount=v=>v>=1e9?(v/1e9).toFixed(2)+' billion':(v/1e6).toFixed(1)+' million';
// Select a sensor position without firing focus, orbit, edit or landing.
// The overlay has the exact gate of the active canvas, including on touch.
function choosePoint(room,submit){
 const picker=document.createElement('div')
 picker.id='refinePicker'
 picker.innerHTML='<button id="refineTarget" aria-label="Choose a point to refine. Use the arrows then Enter, or tap the image. Escape cancels."></button>'+
   '<div><span>Choose a point to refine</span><button type="button">Cancel</button></div>'
 const cursor=picker.firstChild,cancel=picker.lastChild.lastChild
 const session=new AbortController(),{signal}=session
 let x=.5,y=.5
 function finish(){
   session.abort()
   picker.remove()
 }
 function point(u,v){
   x=Math.max(0,Math.min(1,u));y=Math.max(0,Math.min(1,v))
   cursor.style.setProperty('--x',x*100+'%')
   cursor.style.setProperty('--y',y*100+'%')
 }
 function aim(e){
   const r=cursor.getBoundingClientRect()
   point((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 }
 picker.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'){e.preventDefault();finish();room.viewfinder.focus();return}
   if(e.target!==cursor||!e.key.startsWith('Arrow'))return
   e.preventDefault()
   const d=e.shiftKey?.05:.01
   point(x+d*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+d*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
 }
 cursor.onpointermove=aim
 cursor.onclick=e=>{
   if(e.detail)aim(e)
   finish()
   room.viewfinder.focus({preventScroll:true})
   submit({x,y})
 }
 cancel.onclick=()=>{finish();room.viewfinder.focus({preventScroll:true})}
 window.addEventListener('pointerdown',e=>{if(!picker.contains(e.target))finish()},{capture:true,signal})
 window.addEventListener('blur',finish,{signal})
 picker.onfocusout=e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))finish()}
 room.viewfinder.parentElement.append(picker)
 cursor.focus({preventScroll:true})
}
// A lower sampling density and an extra display pass can both
// be active. Describe each distinct size, in processing order.
export function motionSize({reconstruct,surfaceSize,temporalSize,frameSize}){
 if(!reconstruct||!temporalSize||!frameSize)return ''
 const size=a=>a.join('×'),screen=size(frameSize),grid=size(temporalSize)
 const parts=[]
 if(surfaceSize&&size(surfaceSize)!==grid)parts.push(size(surfaceSize)+' samples')
 if(grid!==screen)parts.push(grid+' temporal')
 parts.push(screen+' output')
 return parts.join(' → ')
}
export function quality(room,dialog,notify,freeze=()=>{}){
 const settings={backend:'auto',detail:'detail',temporal:1,edge:1,still:0,fps:room.profile?.touch?30:40,side:0,n:0,bounces:10,fill:0};
 try{
  const obj=JSON.parse(localStorage.lumenEngine);
  if(sizes.includes(obj.side)&&samples.includes(obj.n)&&motionRates.includes(obj.fps)&&['auto','cpu','gpu','gl'].includes(obj.backend))Object.assign(settings,obj,{n:!obj.side&&obj.bounces==null?0:obj.n})
 }catch{}
 if(settings.backend==='gl'||settings.backend==='gpu')settings.backend='auto';
 if(!['fast','detail','native','raster'].includes(settings.detail))settings.detail='detail';
 // An experiment link is local to this page. Merely following one must
 // not change the next visit or a saved preference for CPU photography.
 let fromLink=new URLSearchParams(globalThis.location?.search).get('preview')==='raster'
 if(fromLink)Object.assign(settings,{detail:'raster',temporal:1,backend:'auto'})
 if(![0,1,2].includes(settings.coating))settings.coating=0;
 if(settings.raw!==0)settings.raw=1;
 if(!stillLevels.includes(settings.still))settings.still=0;
 if(!bounces.includes(settings.bounces))settings.bounces=10;
 let active,testing,testResult,walking=false,walkResult='',walkReport;
 if(settings.spectral!==1)settings.spectral=0;
 if(![0,1,2].includes(settings.edge))settings.edge=1;
 if(settings.temporal!==0)settings.temporal=1;
 if(settings.fill!==1)settings.fill=0;
 if(settings.bright!==0)settings.bright=1;
 if(![5,12,24].includes(settings.gardenMB))settings.gardenMB=room.profile?.compact?5:12
 function configure(){
   room.coating=settings.coating;room.raw=settings.raw
   room.bright=!!settings.bright;room.relight()
   room.fill=!!settings.fill;room.gate?.glide()
   setBedBudget(settings.gardenMB)
   room.spectral=settings.spectral;
   if(settings.cacheMB===16)room.viewBudget=16*1024**2;
   room.edge=settings.edge;room.temporal=!!settings.temporal;room.bounces=settings.bounces;room.target=settings.fps;room.backend=settings.backend;room.detail=settings.detail;room.still=settings.still;
   if(!fromLink)try{localStorage.lumenEngine=JSON.stringify(settings)}catch{}
   label()
 }
 function label(){
   const label=room.renderer()?.label||(room.probing&&settings.backend!=='cpu'?'GPU…':'WASM');
   if(!$('quality').firstElementChild)$('quality').innerHTML='<span></span>'
   readings($('quality').firstChild,room.frame||label)
   const size=motionSize(room)
   $('quality').title=size?'Temporal · '+size:'Performance and quality';
   if($('qualityBody')&&$('dialog').open)refresh()
 }
 function refinement(){
   if(!$('dialog').open||!$('refineStatus'))return
   const {status,samples,target,convergedFraction,error,message}=room.refine()
   const detail=convergedFraction!=null?Math.round(convergedFraction*100)+'% quiet':
     error!=null?'RMS '+(error*100).toFixed(1)+'%':''
   $('refineStatus').textContent=[message||status,target&&samples+' / '+target,detail].filter(Boolean).join(' · ')
   $('holdRefine').textContent=status==='paused'?'Resume':'Pause'
   $('holdRefine').disabled=!(room.goal||room.pendingGoal)||status==='complete'
   $('refineArea').hidden=!room.scene.inspect?.site
 }
 room.onRefinement=refinement
 function refresh(){
   refinement()
   const spec=resolution(room,settings);
   const dev=room.renderer(),wanted=settings.backend,city=room.scene?.type===6;
   const [w,h]=spec.size,upright=w<h,grid=nativeGrid(room.scene,upright);
   const probing=room.probing;
   const desc=room.reason;
   $('adapterState').style.background=dev?'#9cf5b4':'#ffb28d';
   $('deviceName').textContent=dev?.name||'WebAssembly · '+room.team.length+(room.team.length===1?' worker':' workers');
   const actual=(dev?.canPresent?dev.label:'WASM')+' preview · '+(spec.device?.label||'WASM')+' photos';
   $('deviceDesc').textContent=wanted==='cpu'?'WASM selected':probing?'Checking for accelerated rendering…':actual+
     (room.rayError?' · GPU street lighting unavailable for stills · '+room.rayError:'')+
     (desc&&(!dev||room.photoFailed)?' · '+desc:'')+
     (dev?.motionError?' · Temporal filter off · '+dev.motionError:'')+
     (dev?.canPresent&&room.lean?' · Smaller viewfinder, the graphics card was short of memory':'');
   $('pathInfo').textContent=room.geometry?.window?
     'Path tracing · Liquid, glass and '+room.geometry.window+' · '+room.geometry.detail[3]+' drops':room.geometry?.detail?
     'Path tracing · District and planting · '+room.geometry.ids.length+' beds · '+room.geometry.primitives.toLocaleString()+' primitives · '+(room.geometry.bytes/1048576).toFixed(1)+' MiB':
     'Path tracing · '+(city?'District':room.scene.type===13?'Liquid and glass':room.scene.type===10?'Cloth and water':room.scene.type>=7?'Subject':'Optical studio')
   $('retryGPU').hidden=!!(dev&&!room.photoFailed);
   $('retryGPU').disabled=!!testing||probing;
   $('bench').disabled=walking||!!probing&&!testing;
   if($('detailStats')&&city&&room.city?.stats){
     const {stats,static:tree}=room.city;
     const text=stats.detailed+stats.footprints+stats.distant?
       stats.detailed+' detailed · '+(stats.roofs||0)+' roof parts · '+stats.footprints+' footprints · '+stats.distant+' distant shells':'';
     const amount=(n,label)=>n?n.toLocaleString()+' '+label:'';
     $('detailStats').textContent=[text,amount(tree[3],'terrain triangles'),amount(stats.instruments,'station parts'),
       amount(stats.trees,'trees'),amount(stats.clusters,'leaf clusters'),room.refining?'Updating detail…':''].filter(Boolean).join(' · ')
   }
   $('stillInfo').textContent=!settings.still&&dev?.adaptiveStill?
     'Auto traces 8–'+(room.scene.preset==='after-rain'?48:24)+' samples per pixel. Quiet regions stop early while edges and reflections refine. Photos use their own settings.':
     settings.still>=512?'Long refinement. Sampling pauses in hidden tabs and restarts on camera changes. Photos use their own settings.':'The viewfinder refines as you hold still. Photos use their own settings.';
   const canReuse=dev?.canPresent&&!dev.motionError;
   const plan=cpuFilm(room.profile,settings.detail==='fast');
   if(!settings.still&&!dev?.canPresent&&settings.detail!=='native'&&Number.isFinite(plan.samples))
     $('stillInfo').textContent='Auto refines up to '+plan.samples+' samples per pixel on this device. Choose a sample count to refine longer. Photos use their own settings.';
   const tuned=Object.entries(profile3070).every(([key,value])=>settings[key]===value)
   $('tune3070').disabled=!!testing||tuned;
   $('tune3070').textContent=tuned?'Applied':'Apply preset';
   const memory=dev?.memory?.()
   $('memoryInfo').textContent=[
     memory?Math.ceil(memory.totalBytes/1048576)+' MiB in WebGPU buffers and history':'',
     city?(room.viewBytes/1048576).toFixed(1)+' MiB district cache in RAM':''
   ].filter(Boolean).join(' · ');
   if($('saveWalk'))$('saveWalk').hidden=!walkReport||!!testing;
   if($('walkBench')){
     $('walkBench').disabled=!walking&&!!(probing||testing);
     if(!walking){
       $('walkBench').textContent=walkResult?'Test again':'Test walk';
       $('walkResult').textContent=walkResult||'5 s walk · completed frames and 95th percentile frame time';
     }
   }
   if($('motionInfo')){
     const street=room.scene.type===6&&!room.scene.inspect&&settings.detail!=='native'
     $('motionInfo').textContent=!dev?.canPresent?'Temporal filtering needs WebGPU. Single frames are active.':
       dev.motionError?'Single frame active. Temporal filter unavailable. '+dev.motionError:
       settings.temporal?'The GPU tracks surfaces across frames to recover detail.'+
         (!street?'':settings.edge?' On large screens, the GPU upscales further when time allows.':' Choose Fine or Smooth for extra upscaling on large screens.'):
       'One fresh ray per pixel without history.';
   }
   $('detailInfo').textContent=({fast:'Favor frame rate while moving. Stopping starts a finer exposure.',detail:canReuse&&settings.temporal?'Reconstruct at display resolution, up to 4K. If the measured frame time stays over budget, reduce the tracing grid until the view gets cheaper.':'Adaptive preview with a higher resolution floor. Stopping starts a finer exposure.',native:'Lock motion to the screen’s physical pixels, up to 3840 px and 8.3 MP. Frame rate can drop, especially on WASM.'})[settings.detail];
   const pixels=dev?.canPresent?dev.previewCapacity:plan.area;
   if(settings.detail!=='native'&&pixels){
     const limit=(pixels/1e6).toFixed(2)+' MP';
     $('detailInfo').textContent=(settings.detail==='fast'&&canReuse&&settings.temporal?'Speed uses raster lighting on supported streets while moving. ':'Adjust detail to frame time. ')+
       'Viewfinder up to '+limit+' on this device. Native uses screen resolution. Photos have separate controls.'
   }
   if(settings.detail==='raster'){
     $('detailInfo').textContent=canReuse&&settings.temporal?
       'Raster keeps GPU lighting, shadows and reflections active on paused streets. Photos and unsupported views use path tracing.':
       'Choose GPU first and Temporal on a WebGPU device to use Raster on streets. The current view uses the regular renderer.'
     if(room.rasterOnly)$('stillInfo').textContent='Raster resolves the paused view at full preview size. The sample count applies to traced views.'
   }
   const sensor=response(room.scene,w,h)
   $('sensorReadout').textContent=sensor.stops.toFixed(1)+' stops at ISO '+room.scene.iso+' · '+
     (sensor.pinhole?irisLabel(room.scene)==='Pinhole'?'Pinhole inspection skips lens diffraction and coating reflections.':
       sceneReadout(room.scene,{w,h}).line:
       sensor.airy.toFixed(1)+' µm diffraction disk at 550 nm · '+(sensor.airy/sensor.pixel).toFixed(2)+' output px')
   $('negativeInfo').textContent=settings.raw?'Keep a 14-bit '+(sensor.mono?'monochrome':'Bayer')+' negative in Gallery with each photo. About '+(w*h*2/1e6).toFixed(1)+' MB extra per shot.':'Keep only the developed image in Gallery.'
   $('sizeInfo').textContent=settings.side!==native?'Photos keep the whole '+ratioLabel(room.scene,upright)+' sensor. Native gives every photosite its own pixel, '+grid.join(' × ')+'.':
     w<grid[0]?'The sensor has '+grid.join(' × ')+' photosites. This device can hold '+w+' × '+h+'.':
     'One pixel per photosite, traced in tiles. Test speed before a long exposure.'
   $('frameInfo').textContent=w+' × '+h+'  ·  '+spec.n+' samples/pixel';
   $('rayInfo').textContent=amount(w*h*spec.n)+' camera samples · '+settings.bounces+' secondary bounces max';
   for(let b of $('qualityBody').querySelectorAll('[data-option]')){
     const k=b.dataset.option;
     b.setAttribute('aria-pressed',String(b.dataset.v===String(settings[k])));
     b.disabled=!!testing||k==='temporal'&&!canReuse||k==='fps'&&settings.detail==='native'||k==='coating'&&sensor.pinhole
   }
   $('automaticInfo').textContent=!settings.n?'Auto picks samples for this renderer. Set the sample count and maximum bounces independently of image size.':(spec.n>=512?'Long exposure. Test speed before committing. ':'')+'Samples reduce noise. Bounces extend reflections and refraction. Opaque surfaces may stop early.';
   if(!testing){
     const t=testResult;
     $('bench').textContent=t?'Run again':'Test speed';
     $('speedResult').textContent=t?t.backend+' · '+t.rate.toFixed(2)+' M samples/s · about '+duration(w*h*spec.n/1e6/t.rate)+' per shot'+(t.relative?' · '+t.relative.toFixed(2)+'× vs full tree · '+(t.relative<1?'Full tree':'Camera tree')+' faster':''):room.scene?.type===6?'Compare a full tree with one optimized for this angle.':'Time a small render of this composition.'
   }
 }
 function group(title,key,values,format=v=>v){
   return '<h3>'+title+'</h3><div class="qOptions">'+values.map(v=>'<button data-option="'+key+'" data-v="'+v+'">'+format(v)+'</button>').join('')+'</div>'
 }
 function open(){
   if(testing||active||!room.scene)return;
   testResult=null;walkResult='';walkReport=null;
   // Opening the dialog pauses playback and may immediately resolve a
   // full-size still. Capture the live sizes before that can happen.
   const moving=motionSize(room)
   dialog('Performance & quality','<div id="qualityBody"><div class="adapter"><i id="adapterState"></i><div><strong id="deviceName"></strong><small id="deviceDesc"></small></div><button id="retryGPU" class="secondary">Retry GPU</button></div>'+
   '<small id="pathInfo" role="status"></small>'+
   group('Path tracing device','backend',['auto','cpu'],v=>({auto:'GPU first',cpu:'WASM'})[v])+
   '<small id="memoryInfo"></small><div class="testRow"><span>RTX 3070 Ti preset · 8 GB<small>60 fps target · Detail · 2560 px photos at 32 spp</small></span><button class="secondary" id="tune3070">Apply preset</button></div>'+
   group('Live detail','detail',['raster','fast','detail','native'],v=>({raster:'Raster',fast:'Speed',detail:'Detail',native:'Native'})[v])+'<small id="detailInfo"></small><small id="detailStats"></small>'+
   group('Plant geometry budget','gardenMB',[5,12,24],v=>v+' MiB')+
   '<small>Sets memory for plant geometry. Smaller budgets share triangle data across plants. The same flowers and insects appear in the frame, shadows and reflections.</small>'+
   group('Motion target','fps',motionRates,v=>v+' fps')+
   group('Live filtering','temporal',[1,0],v=>v?'Temporal':'Single frame')+
   (moving?'<small id="motionGrid"></small>':'')+'<small id="motionInfo"></small>'+
   (room.scene.type===6?'<div class="testRow" id="walkRow"><span id="walkResult" role="status"></span><button class="secondary" id="walkBench">Test walk</button></div><button id="saveWalk" class="secondary" hidden>Save report · JSON</button><a target="_blank" class="learnLink" href="research.html#motion">Compare the same frame ↗</a>':'')+
   group('Viewfinder · frame','fill',[0,1],v=>v?'Fill window':'Whole sensor')+
   '<small>Fill window shows the middle of the sensor from edge to edge. Photos always record the whole sensor.</small>'+
   (ready.screen&&abilities().high&&(!settings.bright||room.gpu?.panel==='bright')?group('Viewfinder · bright lights','bright',[1,0],v=>v?'Brighter than white':'Up to white')+
   '<small>Sun and neon may shine brighter than white on this screen. Photos keep their own light.</small>':'')+
   group('Viewfinder · edge antialiasing','edge',[0,1,2],v=>['Off','Fine','Smooth'][v])+
   '<small>Soften stair steps on diagonal edges. Fine protects texture. The filter fades as optical samples accumulate and leaves saved photos untouched.</small>'+
   group('Viewfinder · samples when still','still',stillLevels,v=>v||'Auto')+'<small id="stillInfo"></small>'+
   '<div class="testRow"><span id="refineStatus" role="status"></span><button class="secondary" id="holdRefine">Pause</button></div>'+
   '<div class="testRow"><label>Noise <select id="noiseGoal"><option value=".03">3%</option><option value=".01">1%</option><option value="0">Fixed passes</option></select></label></div>'+
   '<div id="refineButtons"><button class="secondary" id="chooseRefine">Choose point</button><button class="secondary" id="refineArea">Tracked point</button><button class="secondary" id="refineFrame">Full frame</button></div>'+
   '<small>Refine at native resolution, up to the selected pass count (64 on Auto). Choose a point to prioritize that area while the whole frame settles.</small>'+
   group('Photo · file format','raw',[1,0],v=>v?'JPEG + DNG':'JPEG')+'<small id="negativeInfo"></small>'+
   group('Photo · lens coating','coating',[0,1,2],v=>['As fitted','Multicoated','Uncoated'][v])+
   '<small id="sensorReadout"></small>'+
   group('Photo · long edge','side',sizes,v=>v===native?'Native':v||'Auto')+'<small id="sizeInfo"></small>'+
   group('Photo · samples per pixel','n',samples,v=>v||'Auto')+group('Maximum bounces per path','bounces',bounces)+
   group('Photo · light transport','spectral',[0,1],v=>v?'12 bands':'RGB')+
   '<small>With 12 bands, trace three wavelengths per sample across 410–685 nm every four samples. Estimated material spectra increase render time.</small>'+
   '<small id="automaticInfo"></small><div class="qStats"><strong id="frameInfo"></strong><small id="rayInfo"></small></div><a class="learnLink" target="_blank" href="research.html">How Lumen traces long rays ↗</a><div class="testRow"><span id="speedResult"></span><button class="secondary" id="bench">Test speed</button></div><button class="primary" id="finishQuality">Back to camera</button></div>');
   const box=$('dialog');
   if(moving)$('motionGrid').textContent='Last moving frame · '+moving
   const preview=()=>['backend','fps','detail','edge','temporal','bounces','still','gardenMB'].map(k=>settings[k]).join('/')
   const initial=preview()
   let submitted=false
   function request(region={}){
     const noise=+$('noiseGoal').value
     freeze()
     function start(point){
       try{
         room.refine({action:'start',samples:settings.still||64,noise,...point})
         submitted=true
         if(box.open)box.close()
       }catch(error){notify(error.message)}
     }
     if(region==='choose'){
       box.close()
       choosePoint(room,start)
     }else start(region)
   }
   $('chooseRefine').onclick=()=>request('choose')
   $('refineArea').onclick=()=>{
     const d=room.scene.inspect,ar=room.aspect||1.5
     request({x:.5+(d.base.u+(d.panX||0))*Math.max(1,1/ar),
       y:.5-(d.base.v+(d.panY||0))*Math.max(1,ar)})
   }
   $('refineFrame').onclick=()=>request()
   $('holdRefine').onclick=()=>{
     room.refine({action:room.refine().status==='paused'?'resume':'pause'})
     refinement()
   }
   $('tune3070').onclick=()=>{
     if(testing)return;
     fromLink=false
     Object.assign(settings,profile3070);
     room.photoFailed=false;room.gpuSpeed=null;room.motionStamp=0;
     walkReport=testResult=null;walkResult='';
     configure();
     if(!room.gpu||room.gpu.lost)room.connectGPU?.()
   };
   if($('saveWalk'))$('saveWalk').onclick=()=>{
     if(!walkReport)return;
     const url=URL.createObjectURL(new Blob([JSON.stringify(walkReport,null,2)],{type:'application/json'}));
     const a=document.createElement('a');a.href=url;a.download='LumenTrace-walk.json';a.click();
     setTimeout(()=>URL.revokeObjectURL(url),30000)
   };
   for(const button of $('qualityBody').querySelectorAll('[data-option]')){
     button.onclick=()=>{
       const k=button.dataset.option;
       fromLink=false
       settings[k]=k==='backend'||k==='detail'?button.dataset.v:+button.dataset.v;
       if(k==='detail'&&settings.detail==='raster'){
         settings.temporal=1;settings.backend='auto'
         if(!room.gpu||room.gpu.lost){room.backend='auto';room.connectGPU?.()}
       }
       if(k==='backend'){room.photoFailed=false;testResult=null}
       if(k==='backend'&&settings.backend==='auto'&&(!room.gpu||room.gpu.lost)){
         room.backend='auto';room.connectGPU?.()
       }
       if(k==='bounces'||k==='spectral')testResult=null;
       if(['fps','detail','backend','temporal','edge','bounces','gardenMB'].includes(k)){walkReport=null;room.gpuSpeed=null;room.motionStamp=0;walkResult=''}
       configure()
     }
   }
   $('retryGPU').onclick=async()=>{
     if(testing||room.probing)return;
     settings.backend=room.backend='auto';room.photoFailed=false;room.reason='';
     room.gpu?.failed?.clear();testResult=null;
     if(!room.gpu||room.gpu.lost)await room.connectGPU();
     configure()
   };
   if($('walkBench'))$('walkBench').onclick=async()=>{
     if(walking){testing.abort();return}
     if(testing)return;
     testing=new AbortController();walking=true;walkResult='';walkReport=null;
     const scroll=box.scrollTop;
     refresh();box.classList.add('walkTesting');
     $('walkBench').textContent='Stop';$('walkResult').textContent='Warming up…';
     try{
       walkReport=await walkTest(room,testing.signal,(t,n)=>{
         if($('walkResult'))$('walkResult').textContent=t?'Walking · '+t.toFixed(1)+' / 5 s · '+n+' frames':'Warming up…'
       });
       const {fps,p95,median,backend,temporal,gpu,adapter}=walkReport;
       walkReport.gardenMiB=settings.gardenMB;
       const size=temporal?motionSize({reconstruct:true,surfaceSize:median.painted,
         temporalSize:median.size,frameSize:median.presented??median.size}):[median.w,median.h].join('×')
       walkResult=fps.toFixed(1)+' fps · p95 '+p95.toFixed(1)+' ms · '+backend+' · '+size+' (median)'+
         (adapter.classification==='software'?' · software adapter':'')+
         (gpu?' · GPU median '+gpu.traceThroughDisplay.medianMs.toFixed(2)+' ms':' · wall clock')
     }catch(err){if(err.name!=='AbortError')walkResult=err.message}
     finally{
       box.classList.remove('walkTesting');walking=false;testing=null;
       if(box.open&&$('qualityBody')){refresh();box.scrollTop=scroll;$('walkBench').focus()}
     }
   };
   $('finishQuality').onclick=()=>box.close();
   $('bench').onclick=async()=>{
     if(testing){testing.abort();return}
     testing=new AbortController();refresh();
     $('bench').textContent='Stop';
     try{
       testResult=await capture(room,settings,testing.signal,({status,done,total})=>{
         if($('speedResult'))$('speedResult').textContent=status+' · '+Math.round(100*done/total)+'%'
       },true)
     }catch(err){if(err.name!=='AbortError')notify('Test interrupted')}
     finally{testing=null;if(box.open&&$('qualityBody'))refresh()}
   };
   // A close event arrives after the click that started the exposure.
   // Only an unapplied viewfinder change should invalidate that film.
   box.addEventListener('close',()=>{
     if(testing)testing.abort()
     else if(!submitted&&preview()!==initial)room.update(room.scene)
   },{once:true})
   refresh()
 }
 function stop(){if(active){active.abort();$('cancelPhoto').textContent='Stopping…'}}
 $('quality').onclick=open;$('cancelPhoto').onclick=stop;
 async function shoot(png=false){
   active=new AbortController();$('cancelPhoto').textContent='Cancel';$('printing').hidden=false;
   try{
    return await capture(room,png?{...settings,png}:settings,active.signal,({status,backend,done,total,n,w,h,seconds})=>{
      if(status==='Compiling WebGPU'){
        $('progressName').textContent=status;
        $('progressBar').removeAttribute('value');
        $('printRate').textContent='Viewfinder remains active';
        $('status').querySelector('span').textContent='Preparing';
        return
      }
      if(status==='Developing'||status==='Encoding'){
        $('progressName').textContent=status
        $('progressBar').removeAttribute('value')
        $('printRate').textContent=w+' × '+h+' · '+n+' spp'
        $('status').querySelector('span').textContent=status
        return
      }
      const pct=Math.min(100,100*done/total),rate=done/seconds;
      $('progressName').textContent=status==='Tracing'?backend+' · '+w+' × '+h+' · '+n+' spp':status;
      $('progressBar').value=pct;
      $('printRate').textContent=Math.floor(pct)+'%'+(rate&&seconds>.3?' · '+(rate/1e6).toFixed(2)+' M samples/s'+(pct<100?' · ~'+duration((total-done)/rate):''):'');
      $('status').querySelector('span').textContent='Exposing '+Math.floor(pct)+'%'
    })
   }finally{active=null;$('printing').hidden=true}
 }
 configure();
 return {stop,shoot,refinement,label,get busy(){return !!active||!!testing}}
}
