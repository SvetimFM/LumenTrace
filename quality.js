import {capture,resolution,dimensions} from './exposure.js'
const $=id=>document.getElementById(id);
const sizes=[0,1280,1920,2560,3840],samples=[0,4,8,16,32,64,128,256,512,1024,2048,4096],bounces=[0,1,2,3,4,6,8,10,12,16,24,32];
const duration=v=>v<60?Math.max(.01,v).toFixed(v<2?2:1)+' s':v<3600?(v/60).toFixed(1)+' min':(v/3600).toFixed(1)+' h';
const amount=v=>v>=1e9?(v/1e9).toFixed(2)+' billion':(v/1e6).toFixed(1)+' million';
export function quality(room,dialog,notify){
 const settings={backend:'auto',fps:60,side:0,n:0,bounces:10};
 try{
  const obj=JSON.parse(localStorage.lumenEngine);
  if(sizes.includes(obj.side)&&samples.includes(obj.n)&&[30,60,90].includes(obj.fps)&&['auto','cpu','gpu'].includes(obj.backend))Object.assign(settings,obj,{n:!obj.side&&obj.bounces==null?0:obj.n})
 }catch{}
 if(!bounces.includes(settings.bounces))settings.bounces=10;
 let active,testing,testResult;
 function configure(){
   room.bounces=settings.bounces;room.target=settings.fps;room.backend=settings.backend;
   try{localStorage.lumenEngine=JSON.stringify(settings)}catch{}
   label()
 }
 function label(){
   const cap=resolution(room,settings);
   $('quality').textContent=(cap.gpu?'WebGPU':room.probing&&settings.backend!=='cpu'?'GPU…':'WASM')+' · '+(settings.side?(cap.side===3840?'4K':cap.side):'Auto');
   if($('qualityBody')&&$('dialog').open)refresh()
 }
 function refresh(){
   const spec=resolution(room,settings);
   const g=room.gpu&&!room.gpu.lost,wanted=settings.backend;
   const [w,h]=dimensions(room.aspect||1.5,spec.side);
   $('deviceName').textContent=g?room.gpu.name:'WebAssembly · '+room.team.length+' workers';
   const preview=room.slowGpu||!room.gpu?.canPresent?'WASM preview · WebGPU photos':'WebGPU preview and photos';
   $('deviceDesc').textContent=wanted==='cpu'?'WASM selected · '+room.team.length+' workers':room.probing?'Looking for a WebGPU adapter…':g&&!room.photoFailed?preview+(room.slowGpu&&room.reason?' · '+room.reason:''):(room.reason||'WebGPU unavailable')+' Using WASM.';
   $('retryGPU').hidden=!!(g&&!room.slowGpu&&!room.photoFailed);
   $('retryGPU').disabled=testing||room.probing;
   $('frameInfo').textContent=w+' × '+h+'  ·  '+spec.n+' samples/pixel';
   $('rayInfo').textContent=amount(w*h*spec.n)+' camera samples · '+settings.bounces+' secondary bounces max';
   for(let b of $('qualityBody').querySelectorAll('[data-option]')){
     const k=b.dataset.option;
     b.setAttribute('aria-pressed',String(b.dataset.v===String(settings[k])));
     b.disabled=!!testing||k==='backend'&&b.dataset.v==='gpu'&&!g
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
   testResult=null;
   dialog('Performance & quality','<div id="qualityBody"><div class="adapter"><i></i><div><strong id="deviceName"></strong><small id="deviceDesc"></small></div><button id="retryGPU" class="secondary">Retry GPU</button></div>'+
   group('Renderer','backend',['auto','gpu','cpu'],v=>({auto:'GPU first',gpu:'WebGPU',cpu:'WASM'})[v])+
   group('Motion target','fps',[30,60,90],v=>v+' fps')+
   group('Photo · long edge','side',sizes,v=>v||'Auto')+
   group('Samples per pixel','n',samples,v=>v||'Auto')+group('Maximum bounces per path','bounces',bounces)+
   '<small id="automaticInfo"></small><div class="qStats"><strong id="frameInfo"></strong><small id="rayInfo"></small></div><a class="learnLink" target="_blank" href="research.html">How Lumen traces long rays ↗</a><div class="testRow"><span id="speedResult"></span><button class="secondary" id="bench">Test speed</button></div><button class="primary" id="finishQuality">Back to camera</button></div>');
   const box=$('dialog');
   for(const button of $('qualityBody').querySelectorAll('[data-option]')){
     button.onclick=()=>{
       const k=button.dataset.option;
       settings[k]=k==='backend'?button.dataset.v:+button.dataset.v;
       if(k==='backend'){room.slowGpu=false;room.photoFailed=false;room.stalls=0;testResult=null}
       if(k==='bounces')testResult=null;
       if(k==='fps'){room.speed=null;room.gpuSpeed=null}
       configure()
     }
   }
   $('retryGPU').onclick=async()=>{
     if(testing||room.probing)return;
     settings.backend='auto';room.slowGpu=false;room.photoFailed=false;room.stalls=0;room.reason='';
     if(!room.gpu||room.gpu.lost)await room.connectGPU();
     configure()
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
   box.addEventListener('close',()=>{if(testing)testing.abort();else room.update(room.scene)},{once:true});
   refresh()
 }
 function stop(){if(active){active.abort();$('cancelPhoto').textContent='Stopping…'}}
 $('quality').onclick=open;$('cancelPhoto').onclick=stop;
 async function shoot(){
   active=new AbortController();$('cancelPhoto').textContent='Cancel';$('printing').hidden=false;
   try{
    return await capture(room,settings,active.signal,({status,backend,done,total,n,w,h,seconds})=>{
      const pct=Math.min(100,100*done/total),rate=done/seconds;
      $('progressName').textContent=status==='Tracing'?backend+' · '+w+' × '+h+' · '+n+' spp':status;
      $('progressBar').value=pct;
      $('printRate').textContent=Math.floor(pct)+'%'+(rate&&seconds>.3?' · '+(rate/1e6).toFixed(2)+' M samples/s'+(pct<100?' · ~'+duration((total-done)/rate):''):'');
      $('status').querySelector('span').textContent='Exposing '+Math.floor(pct)+'%'
    })
   }finally{active=null;$('printing').hidden=true}
 }
 configure();
 return {stop,shoot,label,get busy(){return !!active||!!testing}}
}
