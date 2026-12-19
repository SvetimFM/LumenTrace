import {deviceProfile} from './device.js?v=f8db8ccbd5dd';
import {passes} from './transport.js?v=f8db8ccbd5dd'
import {gpuTiming} from './gpu-timing.js?v=f8db8ccbd5dd';
import {points} from './sampling.js?v=f8db8ccbd5dd';
import {exposure} from './world.js?v=f8db8ccbd5dd';
// The motion controller budgets a uniform grid. Keep its central samples
// exactly aligned (including parity), then space rays progressively farther
// apart towards the edges. Only the temporal pass can undo this transform.
// Nominal size and the two coefficients occupy 1092–1095 in the GPU packet.
export function motionGrid(params,[w,h],[ow,oh],detail){
  params.fill(0,1092,1096);
  if(detail==='native'||w>=ow||h>=oh||Math.min(w,h)<64)return [w,h];
  // Fade in as the camera falls below native. At the strongest setting
  // the outermost ray density is at least 60% on each axis.
  const reduction=Math.min(detail==='fast' ? .15 : .12,.48*(1-Math.max(w/ow,h/oh)));
  const x=w-2*Math.floor(w*reduction*.5),y=h-2*Math.floor(h*reduction*.5);
  // At the rim, t - bend * (t - .25)^2 must equal the actual grid ratio.
  if(x<w||y<h)params.set([w,h,(1-x/w)/.5625,(1-y/h)/.5625],1092);
  return [x,y]
}
async function shader(file){
  const r=await fetch('./'+file+'.wgsl?v=f8db8ccbd5dd');
  if(!r.ok)throw Error(`Failed to load ${file}.wgsl (HTTP ${r.status})`);
  return r.text()
}
// Pop synchronously, before any await. Shader creation can overlap across
// a scene switch and both error scopes and the shared source are device-wide.
export async function checkedShader(device,file,source,common=''){
 const prefix=common?common+'\n':'';
 const code=prefix+source,label=`Lumen · ${file}.wgsl`;
 let module,scope;
 device.pushErrorScope('validation');
 try{module=device.createShaderModule({label,code})}
 finally{scope=device.popErrorScope()}
 const [validation,info]=await Promise.all([scope,module.getCompilationInfo?.()]);
 const error=info?.messages.find(m=>m.type==='error');
 if(error||validation){
   const offset=common?common.split('\n').length:0;
   const line=error?.lineNum||0,shared=line>0&&line<=offset;
   const where=(shared?'rays':file)+`.wgsl`+(line?`:${shared?line:line-offset}:${error.linePos}`:'');
   const reason=error?.message||validation.message;
   const failure=new Error(where+' '+reason);
   failure.shader=file;
   console.error(failure.message,code.split('\n')[line-1]||'',info?.messages||validation);
   throw failure
 }
 return module
}
export async function chooseAdapter(api){
 if(!api)throw Error('This browser does not expose WebGPU here. Open this page in a current browser with graphics acceleration enabled.');
 let fallback=false;
 for(const options of [{powerPreference:'high-performance'},{},{featureLevel:'compatibility'}]){
   const a=await api.requestAdapter(options).catch(()=>null);
   if(!a)continue;
   if(a.info?.isFallbackAdapter||a.isFallbackAdapter){fallback=true;continue}
   return a
 }
 throw Error(fallback?'The browser offers only a software adapter. Check graphics acceleration and drivers.':'No usable WebGPU adapter was returned. Check graphics acceleration and drivers.')
}
export async function gpuPreview(atlas,canvas,texture,onFailure){
 if(!globalThis.isSecureContext)throw Error('WebGPU requires HTTPS or localhost.');
 const adapter=await chooseAdapter(navigator.gpu);
 const info=adapter.info||{},name=info.description||[info.vendor,info.architecture].filter(Boolean).join(' ')||'WebGPU adapter';
 const timing=adapter.features?.has('timestamp-query');
 const d=await adapter.requestDevice({requiredFeatures:timing?['timestamp-query']:[]}),U=GPUBufferUsage,Q=d.queue;
 let timer;
 function timeWalk(){
   if(timer||!timing)return null;
   const active=timer=gpuTiming(d);
   return ()=>{timer=null;return active.finish()}
 }
 const [common,presentation]=await Promise.all([shader('rays'),shader('present')]),modules=new Map();
 function compile(file,compute=false){
   if(!modules.has(file))modules.set(file,shader(file).then(source=>checkedShader(d,file,source,compute?common:'')));
   return modules.get(file)
 }
 async function pipeline(file,entryPoint='main'){
   const module=await compile(file,true);
   return d.createComputePipelineAsync({label:'Lumen · '+file+' / '+entryPoint,layout:'auto',compute:{module,entryPoint}})
 }
 const pipelines=new Map(),ready=new WeakSet();
 let lost=false;
 const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
 ctx?.configure({device:d,format,alphaMode:'opaque'});
 const mod=await checkedShader(d,'present',presentation);
 const display=await d.createRenderPipelineAsync({label:'Lumen · present',layout:'auto',vertex:{module:mod,entryPoint:'vertex'},fragment:{module:mod,entryPoint:'fragment',targets:[{format}]}});
 // Track actual application allocations, excluding swapchain, device
 // overhead, readback and temporary photo packets. Sizes are in bytes.
 let allocated=0;
 const buffer=size=>{
   const b=d.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC});
   allocated+=b.size;
   return b
 };
 const staging=size=>d.createBuffer({size,usage:U.COPY_DST|U.MAP_READ});
 function drop(b){
   if(b){allocated-=b.size;b.destroy()}
 }
 // Keep the compiled pipelines when the film changes. Each pipeline needs
 // only its current bind group, including the histogram and display passes.
 const bindings=new Map();
 function bind(pipe,buffers){
   const old=bindings.get(pipe);
   if(old&&buffers.every((b,i)=>old.buffers[i]===b))return old.group;
   const g=group(pipe,buffers.map(buffer=>({buffer})));
   bindings.set(pipe,{buffers,group:g});
   return g
 }
 // The hard limit applies to Native. Only automatic preview sizing uses
 // a smaller budget on devices with shared memory or a small screen.
 const {tier}=deviceProfile();
 const capacity=Math.min(3840*2160,Math.floor(Math.min(d.limits.maxBufferSize,d.limits.maxStorageBufferBindingSize)/16));
 const previewCapacity=Math.min(capacity,tier==='compact'?2**20:tier==='balanced'?2**21:capacity);
 const boxes=[null,null,buffer(1280*4),null,null];
 let guide;
 function dropHistory(){
   for(const f of frames)for(const t of f.tex)t.destroy();
   frames=[];index=0
 }
 function dropFilm(){
   dropHistory();bindings.clear();
   drop(boxes[3]);drop(guide);boxes[3]=guide=null
 }
 function releaseFilm(){
   // Covering the viewfinder can race a pending pipeline compilation.
   // Leave the canvas and scene intact for an instant return to a still.
   generation++;dropFilm()
 }
 function reserveFilm(pixels,shrink){
   if(!(pixels>0&&pixels<=capacity))throw RangeError('Film exceeds device capacity');
   // Bucket small viewport changes. Never shrink an accumulating exposure.
   const size=Math.min(capacity,Math.ceil(pixels/65536)*65536);
   const current=(boxes[3]?.size||0)/16;
   if(current>=size&&!(shrink&&tier!=='desktop'&&current>=size*1.5))return;
   dropFilm();boxes[3]=buffer(size*16);guide=buffer(size*8)
 }
 // History stays in GPU memory at the physical output size. A change of
 // tracing scale does not reallocate it, discard it or resize the canvas.
 let filters,frames=[],index=0;
 const historyFormats=['rgba16float','rg16float'];
 async function renderPipeline(file,formats){
   const module=await compile(file);
   return d.createRenderPipelineAsync({label:'Lumen · '+file,layout:'auto',vertex:{module,entryPoint:'vertex'},
     fragment:{module,entryPoint:'fragment',targets:formats.map(format=>({format}))}})
 }
 function group(pipe,resources){
   return d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:resources.map((resource,binding)=>({binding,resource})).filter(e=>e.resource.buffer!==null)})
 }
 const attachment=view=>({view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]});
 function draw(cmd,pipe,group,colorAttachments,timestampWrites){
   const pass=cmd.beginRenderPass({colorAttachments,timestampWrites});
   pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.draw(3);pass.end()
 }
 function targets(w,h,[resolve,motion]){
   if(frames[0]?.w===w&&frames[0].h===h)return;
   dropHistory();
   frames=[0,1].map(()=>{
     const tex=historyFormats.map(format=>d.createTexture({size:[w,h],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}));
     const views=tex.map(t=>t.createView());
     return {w,h,tex,views,outputs:views.map(attachment),show:group(motion,[{buffer:boxes[2]},...views])}
   });
   for(const [i,f] of frames.entries())f.resolve=group(resolve,[{buffer:boxes[2]},{buffer:boxes[3]},{buffer:guide},...frames[1-i].views])
 }
 // Reuse the large immutable panorama and wave buffers while the lens or
 // camera moves. Only the object planes and caustic map can change per pose.
 let tableKey,studioBuffers,previousTables;
 let illumination,lightFailed=false;
 async function lightPasses(b){
   const module=await compile('studio',true);
   const sums=buffer(384*384*12);
   async function lightKernel(entryPoint,slots){
     const pipeline=await d.createComputePipelineAsync({label:'Lumen · studio / '+entryPoint,layout:'auto',compute:{module,entryPoint}});
     const entries=slots.map(binding=>({binding,resource:{buffer:binding===7?sums:binding===8?b[6]:b[binding]}}));
     return [pipeline,d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries})]
   }
   const kernels=await Promise.all([lightKernel('photons',[0,1,2,4,6,7]),lightKernel('filterLight',[7,8])]);
   return cmd=>{
     cmd.clearBuffer(sums);
     for(const [pipeline,group] of kernels){
       const pass=cmd.beginComputePass();
       pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(48,48);pass.end()
     }
   }
 }
 function optical(pipe,data){
   const b=studioBuffers??=[buffer(32*76*4),buffer(2048*281*12),boxes[2],null,buffer(512*512*12),null,buffer(384*384*12)];
   const g=bind(pipe,[b[0],b[1],boxes[2],boxes[3],b[4],guide,b[6]]);
   // All samples of a static exposure share a prepared packet. In
   // particular the pool's 1.7 MiB caustic field changes only on a new pose.
   const changed=previousTables!==data;
   if(changed)Q.writeBuffer(b[0],0,data.planes);
   const key=data.params.slice(0,3).join('/');
   if(tableKey!==key){Q.writeBuffer(b[1],0,data.sky);Q.writeBuffer(b[4],0,data.wave);tableKey=key}
   if(data.params[1]===4){
     if(data.gpuLight){
       previousTables=null;
       return [g,illumination??=lightPasses(b).catch(error=>{lightFailed=true;throw error})]
     }
     if(changed)Q.writeBuffer(b[6],0,data.flux)
   }
   previousTables=data;
   return [g]
 }
 function lettering(){
   if(!boxes[4]){
     boxes[4]=buffer(98304+18*320*180*4);
     Q.writeBuffer(boxes[4],0,atlas)
   }
   return boxes[4]
 }
 // The front of this storage buffer is the immutable street lettering.
 function setPrints(bytes){
   check();
   if(bytes.byteLength>18*320*180*4||bytes.byteLength%4)throw RangeError('Invalid gallery atlas');
   if(bytes.byteLength)Q.writeBuffer(lettering(),98304,bytes)
 }
 // Only allocate the local hierarchy when the photographed field of view
 // resolves a living subject. Main district buffers stay resident.
 let localNodes,localVertices,nodes,vertices;
 function habitat(pipe,world){
   // Match the actual packet size, including when the photographer lowers
   // the budget, without evicting the district or rebuilding the pipeline.
   if(nodes?.size!==world.detail.byteLength||vertices?.size!==world.vertices.byteLength){
     drop(nodes);drop(vertices)
     nodes=buffer(world.detail.byteLength);vertices=buffer(world.vertices.byteLength)
     localNodes=localVertices=null
   }
   if(localNodes!==world.detail){Q.writeBuffer(nodes,0,world.detail);localNodes=world.detail}
   if(localVertices!==world.vertices){Q.writeBuffer(vertices,0,world.vertices);localVertices=world.vertices}
   return bind(pipe,world.window?[...boxes,guide,nodes]:[...boxes,guide,nodes,vertices])
 }
 let map,lastTexture;
 function study(pipe,world){
   const tex=world.art||texture;
   // The subject shader requires this binding even when there is no
   // portrait in the scene. One texel suffices until its image is loaded.
   const bytes=tex?1024*1024*4:4;
   if(!map||map.size<bytes){drop(map);map=buffer(bytes)}
   if(tex&&tex!==lastTexture){Q.writeBuffer(map,0,tex);lastTexture=tex}
   return bind(pipe,[...boxes.slice(0,4),map,guide])
 }
 let prev,prevDynamic,resident;
 function fail(why){if(!lost){lost=true;onFailure?.(String(why).slice(0,160))}}
 d.lost.then(event=>fail(event.message||'WebGPU device lost'));
 d.addEventListener('uncapturederror',event=>fail(event.error?.message||'WebGPU validation failed'));
 function check(){if(lost)throw Error('GPU device lost')}
 function upload(world,moving){
   check();
   boxes[0]??=buffer(1440012*4);boxes[1]??=buffer(179204*4);
   if(prev!==world){
     const base=world.source||world,split=!!world.traversal;
     // Slot 2 is the absolute float offset of the primary traversal. The
     // underlying tree is shared with workers and must never be mutated.
     const replaced=base!==resident;
     if(replaced)Q.writeBuffer(boxes[0],0,base);
     if(split){
       if(replaced||!prev?.traversal)Q.writeBuffer(boxes[0],8,new Float32Array([base.length]));
       Q.writeBuffer(boxes[0],base.byteLength,world.traversal)
     }else if(!replaced&&prev?.traversal)Q.writeBuffer(boxes[0],8,base.subarray(2,3));
     resident=base;prev=world
   }
   if(prevDynamic!==moving){Q.writeBuffer(boxes[1],0,moving);prevDynamic=moving}
 }
 function dispatch(pipe,g,w,h,params,light,timestampWrites){
   check();points(params,params[1024],params[1025]);Q.writeBuffer(boxes[2],0,params);
   const cmd=d.createCommandEncoder();
   light?.(cmd);
   const pass=cmd.beginComputePass({timestampWrites});
   pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();
   return cmd
 }
 async function submit(cmd,read,size){
   if(read)cmd.copyBufferToBuffer(boxes[3],0,read,0,size*16);
   Q.submit([cmd.finish()]);
   if(!read){await Q.onSubmittedWorkDone();check();return}
   await read.mapAsync(GPUMapMode.READ,0,size*16);
   try{
     check();
     const f=new Float32Array(read.getMappedRange(0,size*16)),rgb=new Float32Array(size*3);
     let light=0;
     for(let i=0,j=0;i<f.length;i+=4){
       rgb[j++]=f[i];rgb[j++]=f[i+1];rgb[j++]=f[i+2];light+=f[i]+f[i+1]+f[i+2]
     }
     if(f[3]!==1||f[f.length-1]!==1||!Number.isFinite(light))throw Error('Incomplete exposure');
     return rgb
   }finally{read.unmap()}
 }
 // The scene and reconstruction kernels compile independently. Keep a
 // rejected filter out of the primary pipeline; report it only on demand.
 function motionPasses(){
   return filters??=Promise.all([renderPipeline('resolve',historyFormats),renderPipeline('motion',[format])])
     .then(passes=>({passes}),error=>({error}))
 }
 let meterPipeline;
 function lightMeter(){
   return meterPipeline??=d.createComputePipelineAsync({label:'Lumen · histogram',layout:'auto',compute:{module:mod,entryPoint:'meter'}}).then(pipe=>{
     return {pipe,bins:buffer(512)}
   })
 }
 async function readMeter(cmd,{pipe,bins}){
   const g=bind(pipe,[boxes[3],boxes[2],bins]),read=staging(512);
   try{
     cmd.clearBuffer(bins);
     const pass=cmd.beginComputePass();
     pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(32,24);pass.end();
     cmd.copyBufferToBuffer(bins,0,read,0,512);Q.submit([cmd.finish()]);
     await read.mapAsync(GPUMapMode.READ);check();
     return {bins:new Uint32Array(read.getMappedRange()).slice()}
   }finally{read.destroy()}
 }
 // Preview, progressive stills and the shutter share compiled pipelines
 // and immutable tables. The shutter only changes the film stripe and samples.
 function kernel(world,data){
   const file=!world?'studio':world.window?'rain-district':data.params[1]===13?'rain-glass':world.detail?'habitat':data.params[1]>=7?'subject':'viewfinder';
   if(!pipelines.has(file)){
     const pending=pipeline(file)
     pipelines.set(file,pending)
     pending.then(()=>ready.add(pending),()=>pipelines.delete(file))
   }
   return pipelines.get(file)
 }
 // Let the camera trace with its worker pool while a new kernel compiles.
 function compiling(world,params){
   const promise=kernel(world,{params})
   return ready.has(promise)?null:promise
 }
 function sceneGroup(pipe,world,moving,data){
   if(!world)return optical(pipe,data);
   upload(world,moving);
   if(data.params[1]===13&&!world.window)return [bind(pipe,[...boxes.slice(0,4),null,guide])];
   if(!world.detail&&data.params[1]>=7)return [study(pipe,world)];
   lettering();
   return [world.detail?habitat(pipe,world):bind(pipe,[...boxes,guide])]
 }
 let previousFrame,lastFence=0,generation=0;
 async function live(world,moving,params,w,h,scene,first=-1,last=false,tables=null,completed=null){
   const turn=++generation;
   const temporal=params[1033]===1&&first<0;
   const ow=temporal?params[1036]:w,oh=temporal?params[1037]:h;
   // Preserve the existing threshold for tracing direct sun visibility.
   // Packing the periphery must not turn off shadows in the center.
   const side=temporal?Math.max(w,h,params[1092],params[1093]):Math.max(w,h);
   params.set([w,h,0,h,Math.max(0,first),1,+(first<0),2**exposure(scene),(scene.wb-5400)/3400,scene.film,+(scene.sensor===5),+(side>=800)],1020);
   const data=tables||{params},kernels=kernel(world,data);
   const pending=temporal?motionPasses():null;
   const pipe=await kernels;
   let fx;
   if(temporal){
     const {passes,error}=await pending;
     if(error)throw Object.assign(new Error(error.message),{motionFilter:true});
     fx=passes
   }
   const meter=last?await lightMeter():null;
   if(turn!==generation)return;
   // Reserve once for this output size, independent of the motion grid.
   reserveFilm(Math.max(w*h,ow*oh),temporal||first===0);
   if(temporal){
     if(frames[0]?.w!==ow||frames[0].h!==oh)params[1039]=0;
     targets(ow,oh,fx)
   }else if(frames.length&&tier!=='desktop')dropHistory();
   const [g,illuminationPass]=sceneGroup(pipe,world,moving,data);
   const light=illuminationPass?await illuminationPass:null;
   if(turn!==generation)return;
   if(canvas.width!==ow||canvas.height!==oh){canvas.width=ow;canvas.height=oh}
   const stamp=completed?timer?.reserve():null;
   const cmd=dispatch(pipe,g,w,h,params,light,stamp?.trace);
   const screen=[attachment(ctx.getCurrentTexture().createView())];
   if(temporal){
     const f=frames[index^=1];
     draw(cmd,fx[0],f.resolve,f.outputs);
     draw(cmd,fx[1],f.show,screen,stamp?.display)
   }else draw(cmd,display,bind(display,[boxes[3],boxes[2]]),screen,stamp?.display);
   if(completed){
     // One pending fence plus the just-submitted frame. The next RAF can
     // prepare geometry without blocking on a round trip to the GPU process.
     stamp?.resolve(cmd);
     const prior=previousFrame,film=boxes[3],submitted=performance.now();
     Q.submit([cmd.finish()]);
     stamp?.read(submitted);
     previousFrame=Q.onSubmittedWorkDone().then(()=>{
       check();
       if(film!==boxes[3])return;
       // Resolve timestamps are a CPU-side proxy for service time. Do not
       // charge the preceding packet's queue wait to every following frame.
       const now=performance.now(),service=now-Math.max(submitted,lastFence);
       lastFence=now;completed(submitted,service)
     }).catch(e=>fail(e.message));
     if(prior)await prior;
     return
   }
   if(meter)return readMeter(cmd,meter);
   return submit(cmd,null,w*h)
 }
 async function photo(data,world,moving){
   const turn=++generation;
   data.params[1082]=0;
   const temp=[];
   const dispose=()=>temp.forEach(b=>b.destroy());
   try{
     const pipe=await kernel(world,data);
     if(turn!==generation)throw Error('Exposure interrupted');
     dropHistory();reserveFilm(262144,true);
     const [g]=sceneGroup(pipe,world,moving,data);
     const read=staging(262144*16);temp.push(read);
     let budget=128*1024;
     return {dispose,async band(w,h,y,rows,n,progress,checkCancel){
       const size=w*rows,params=data.params;
       if(size>262144)throw RangeError('Stripe too large');
       let rgb;
       const width=()=>Math.min(16,Math.max(1,Math.floor(budget/size)));
       for(const {sample:first,count:batch,last} of passes(n,width)){
         checkCancel();if(turn!==generation)throw Error('Exposure interrupted');
         const begin=performance.now();
         params.set([w,h,y,rows,first,batch,0],1020);
         const cmd=dispatch(pipe,g,w,rows,params);
         rgb=await submit(cmd,last?read:null,size);
         progress(size*batch);
         const ms=performance.now()-begin;
         budget=Math.min(2097152,Math.max(32768,size*batch*Math.min(2,Math.max(.5,32/Math.max(1,ms)))));
       }
       return rgb
     }}
   }catch(error){dispose();throw error}
 }
 function memory(){
   const historyBytes=frames.reduce((n,f)=>n+f.w*f.h*12,0);
   const filmBytes=(boxes[3]?.size||0)+(guide?.size||0);
   return {bufferBytes:allocated,filmBytes,historyBytes,totalBytes:allocated+historyBytes}
 }
 return {name,capacity,previewCapacity,releaseFilm,compiling,memory,timeWalk,motionGrid,label:"WebGPU",live,photo,setPrints,adaptiveStill:true,splitBVH:true,canPresent:!!ctx,get liveCaustics(){return !lightFailed},get lost(){return lost}}
}
