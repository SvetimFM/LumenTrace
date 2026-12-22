import {imageRef,imageBytes} from './print-asset.js?v=2dd5bd0e76d4'
import {writeVertices} from './residency.js?v=2dd5bd0e76d4'
import {maxPacket} from './practical.js?v=2dd5bd0e76d4'
import {wingCharts,wingWords} from './wing.js?v=2dd5bd0e76d4'
import {pupilTaps} from './objective.js?v=2dd5bd0e76d4'
import {maskBytes} from './earth-coast.js?v=2dd5bd0e76d4'
import {planetBytes} from './earth-film.js?v=2dd5bd0e76d4'
import {deviceProfile} from './device.js?v=2dd5bd0e76d4';
import {passes,sectionOnly} from './transport.js?v=2dd5bd0e76d4'
import {gpuTiming} from './gpu-timing.js?v=2dd5bd0e76d4';
import {points} from './sampling.js?v=2dd5bd0e76d4';
import {exposure} from './world.js?v=2dd5bd0e76d4';
// The motion controller budgets paths. Keep full density in the
// neighbourhood of the tracked point. Reduce the density linearly with
// eccentricity, then hold it at 44% per axis even under sustained overload.
// Both branches meet with the same derivative, including on portrait gates.
// Motion data uses slots 1092–1097, never consumed by a still exposure.
export function motionGrid(params,[w,h],[ow,oh],detail,work=Math.max(w,h)){
  // Slot 1082 is the adaptive sample rule. A negative value applies
  // only to one-sample motion with a depth/material resolve.
  params[1082]=0
  params.fill(0,1092,1098)
  if(detail==='native'||w>=ow||h>=oh||Math.min(w,h)<64)return [w,h]
  const scale=Math.min(1,work/Math.max(w,h))
  const reduction=Math.min(detail==='fast' ? .15 : .12,.48*(1-Math.max(w/ow,h/oh)))
  const full=Math.min(1,1.36*scale)
  function axis(n,k,position){
    const side=Math.round(full*n)
    const cut=2*Math.floor(Math.max(0,side-n*scale*(1-reduction))*.5)
    if(!cut){params[1092+k]=side;return side}
    const loss=cut/side
    // Integrate the linear falloff over the outer 75% of the radius.
    // Beyond 21% savings the final segment has constant density.
    const bend=loss<=.21?loss/.5625:.0784/(.42-loss)
    const center=Math.max(-.94,Math.min(.94,position))
    // Translate by an integer number of omitted columns. The sample
    // phase of a focused ray must never slide with a change of density.
    const skip=Math.max(1,Math.min(cut-1,Math.round((1+center)*cut/2)))
    params[1092+k]=side
    params[1094+k]=bend
    params[1096+k]=2*skip/cut-1
    return side-cut
  }
  const long=params[1280]>0?2*Math.max(ow,oh):0
  const x=axis(w,0,long*(params[1281]||0)/ow)
  const y=axis(h,1,-long*(params[1282]||0)/oh)
  if(params[1084]&&params[1033]===1&&work<.35*Math.max(ow,oh))params[1082]=-2
  if(w===x&&h===y)params.fill(0,1092,1098)
  return [x,y]
}
// The storage layout determines the geometry query. Every optical
// layout carries the same section response, so zooming to a local
// chart cannot invalidate the compiled optical pipeline.
export function queryFor(world,p){
 if(sectionOnly(p))return 'section'
 if(!world)return 'studio'
 if(p[1324]===11)return 'objective'
 if(world.window)return 'rain-district'
 if(p[1]===13)return 'rain-glass'
 if(world.detail)return 'habitat'
 return p[1]>=7&&p[1]!==12?'subject':'viewfinder'
}
async function shader(file){
  const r=await fetch('./'+file+'.wgsl?v=2dd5bd0e76d4');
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
 if(fallback)throw Error('The browser offers only a software adapter. Check graphics acceleration and drivers.')
 // A restarting graphics process can return null for every power mode.
 // Keep this case distinct from unsupported features or a shader error.
 const error=Error('No usable WebGPU adapter was returned. Check graphics acceleration and drivers.')
 error.adapterUnavailable=true
 throw error
}
// Only two temporary films are needed, regardless of aperture diameter.
// The unfiltered progressive accumulator remains valid for another sample.
export function projectPupil(device,cmd,pipes,params,film,scratch,w,h){
 let source=film
 for(let i=0;i<6;i++){
   const vertical=i>=3,pipe=pipes[+vertical],dest=scratch[i&1]
   const entries=[source,params,dest].map((buffer,binding)=>({binding,resource:{buffer}}))
   const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})
   const pass=cmd.beginComputePass()
   pass.setPipeline(pipe);pass.setBindGroup(0,group)
   pass.dispatchWorkgroups(Math.ceil((vertical?h:w)/256),vertical?w:h)
   pass.end()
   source=dest
 }
 return source
}

export async function gpuPreview(atlas,canvas,texture,onFailure){
 if(!globalThis.isSecureContext)throw Error('WebGPU requires HTTPS or localhost.');
 const adapter=await chooseAdapter(navigator.gpu);
 const info=adapter.info||{},name=info.description||[info.vendor,info.architecture].filter(Boolean).join(' ')||'WebGPU adapter';
 const timing=adapter.features?.has('timestamp-query');
 let d
 try{
   d=await adapter.requestDevice({requiredFeatures:timing?['timestamp-query']:[]})
 }catch(error){
   if(error.name!=='OperationError')throw error
   throw Object.assign(Error(error.message||'WebGPU device unavailable'),{adapterUnavailable:true})
 }
 try{
   return await createPreview(d,atlas,canvas,texture,onFailure,name,timing)
 }catch(error){
   d.destroy()
   throw error
 }
}
async function createPreview(d,atlas,canvas,texture,onFailure,name,timing){
 const U=GPUBufferUsage,Q=d.queue;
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
 const boxes=[null,null,null,null,null];
 // Most cameras need only the fixed headers. Grow in powers of two when
 // the receiver index gains lamps. A rebind invalidates temporal groups,
 // but an accumulating film and the scene tables can stay in place.
 function reserveParams(params){
   if(!params.byteLength||params.byteLength>maxPacket*4)throw RangeError('Invalid camera packet');
   if(boxes[2]?.size>=params.byteLength)return;
   dropHistory();bindings.clear();
   drop(boxes[2]);
   boxes[2]=buffer(Math.min(4*maxPacket,2**Math.ceil(Math.log2(params.byteLength))));
 }
 let guide,pupilPasses,scratch
 function dropPupil(){
   scratch?.forEach(drop)
   scratch=null
 }
 function dropHistory(){
   for(const f of frames)for(const t of f.tex)t.destroy();
   frames=[];index=0
 }
 function dropFilm(){
   dropHistory();dropPupil();bindings.clear();
   drop(boxes[3]);drop(guide);boxes[3]=guide=null
 }
 function releaseFilm(){
   // Covering the viewfinder can race a pending pipeline compilation.
   // Leave the canvas and scene intact for an instant return to a still.
   generation++;dropFilm();dropObjective()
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
 // Reuse the large immutable panorama while the lens or
 // camera moves. Only the object planes and caustic map can change per pose.
 let tableKey,studioBuffers,previousTables;
 let illumination,lightFailed=false,lightQuick;
 async function lightPasses(b){
   const module=await compile('studio',true);
   async function lightKernel(entryPoint,slots){
     const pipeline=await d.createComputePipelineAsync({label:'Lumen · studio / '+entryPoint,layout:'auto',compute:{module,entryPoint}});
     return [pipeline,slots]
   }
   const kernels=await Promise.all([lightKernel('photons',[0,2,7]),lightKernel('filterLight',[7,8])]);
   const sums=buffer(384*384*12);
   return (cmd,quick)=>{
     cmd.clearBuffer(sums);
     for(const [pipeline,slots] of kernels){
       const inputs=Array(9).fill(null)
       for(const i of slots)inputs[i]=i===7?sums:i===8?b[6]:i===2?boxes[2]:b[i]
       const pass=cmd.beginComputePass();
       pass.setPipeline(pipeline);pass.setBindGroup(0,bind(pipeline,inputs));pass.dispatchWorkgroups(48,48,!quick&&pipeline===kernels[0][0]?4:1);pass.end()
     }
   }
 }
 let displayCells,lastCells
 function optical(pipe,data,display){
   const b=studioBuffers??=[buffer(32*76*4),buffer(2048*281*12),null,null,null,null,buffer(384*384*12)];
   // A light table and a caustic pool never occupy the same stage.
   if(display!==lastCells){
     if(displayCells&&display?.byteLength!==displayCells.size){drop(displayCells);displayCells=null}
     if(display){
       displayCells??=buffer(display.byteLength)
       Q.writeBuffer(displayCells,0,display)
     }
     lastCells=display
   }
   const g=bind(pipe,[b[0],b[1],boxes[2],boxes[3],null,guide,displayCells||b[6]]);
   // All samples of a static exposure share a prepared packet. In
   // particular the pool's 1.7 MiB caustic field changes only on a new pose.
   const changed=previousTables!==data;
   if(changed)Q.writeBuffer(b[0],0,data.planes);
   const key=data.params.slice(0,3).join('/');
   if(tableKey!==key){Q.writeBuffer(b[1],0,data.sky);tableKey=key}
   if(data.params[1]===4){
     if(data.gpuLight){
       const quick=data.params[1026]>.5
       if(!changed&&lightQuick===quick)return [g]
       previousTables=data;lightQuick=quick
       return [g,illumination??=lightPasses(b).catch(error=>{
         previousTables=null;lightFailed=true;throw error
       })]
     }
     if(changed)Q.writeBuffer(b[6],0,data.flux)
   }
   previousTables=data;
   return [g]
 }
 // The front of binding 4 is street lettering and gallery prints.
 // Keep the coast, periodic noise and optional chart behind the same
 // offsets on all terrestrial mounts. This leaves two slots for local
 // BVHs within the baseline eight-buffer WebGPU limit.
 const coastOffset=98304+18*320*180*4,chartOffset=coastOffset+maskBytes+512*512*4
 // The measured Earth follows the largest chart at a fixed address.
 const surveyOffset=chartOffset+4*1024*1024
 let coast,chart,prints,survey
 function lettering(planet){
   const words=planet?.survey&&(tier!=='compact'&&planet.survey.fine||planet.survey.base)
   const size=words?surveyOffset+words.byteLength:planet?chartOffset+(planet.chart?.byteLength||0):coastOffset
   if(!boxes[4]||boxes[4].size<size){
     drop(boxes[4])
     boxes[4]=buffer(size)
     Q.writeBuffer(boxes[4],0,atlas)
     if(prints?.byteLength)Q.writeBuffer(boxes[4],98304,prints)
     coast=chart=survey=null
   }
   if(words&&words!==survey){
     Q.writeBuffer(boxes[4],surveyOffset,words)
     survey=words
   }
   if(planet&&planet.atlas!==coast){
     Q.writeBuffer(boxes[4],coastOffset,planetBytes(planet.atlas))
     coast=planet.atlas
   }
   if(planet?.chart&&planet.chart!==chart){
     Q.writeBuffer(boxes[4],chartOffset,planet.chart)
     chart=planet.chart
   }
   return boxes[4]
 }
 function setPrints(bytes){
   check()
   if(bytes.byteLength>18*320*180*4||bytes.byteLength%4)throw RangeError('Invalid gallery atlas')
   const dest=lettering()
   prints=bytes.slice()
   if(bytes.byteLength)Q.writeBuffer(dest,98304,prints)
 }
 const wingTables=new WeakMap()
 function uploadVeins(dest,offset,params){
   if(params[1]!==7&&!params[1084])return
   const chart=wingCharts(),last=wingTables.get(dest)
   if(last?.chart!==chart||last.offset!==offset){
     Q.writeBuffer(dest,offset,chart)
     wingTables.set(dest,{chart,offset})
   }
   params[1386]=offset/4
 }
 // The cap grid at the end of a hierarchy changes size as drops merge.
 // Keep its capacity independent of the posed vertices and immutable UVs.
 // All lookups use explicit packet counts. Padding is never geometry.
 function localStorage(){
   let dest,resident,small=0
   return (data,tail=0)=>{
     const need=(data?.byteLength||0)+tail
     const held=dest?.size||0
     small=need*2<held&&(!data||held-need>=65536)?small+1:0
     if(need>held||small>=12){
       const page=need<65536?4096:65536
       drop(dest)
       dest=need?buffer(Math.ceil(need/page)*page):null
       resident=null;small=0
     }
     if(data&&data!==resident){
       writeVertices(resident,data,(first,count)=>Q.writeBuffer(dest,4*first,data,first,count))
       const chart=wingTables.get(dest)
       if(chart&&data.byteLength>chart.offset)wingTables.delete(dest)
       resident=data
     }
     return dest
   }
 }
 const localNodes=localStorage(),localVertices=localStorage(),motion=localStorage()
 const emptyTree=new Float32Array(4)
 function habitat(pipe,world,params){
   const nodes=localNodes(world.detail)
   const vertices=localVertices(world.vertices,params[1084]?wingWords*4:0)
   if(params[1084])uploadVeins(vertices,world.vertices.byteLength,params)
   return bind(pipe,[...boxes,guide,nodes,vertices])
 }
 let map,lastTexture;
 function study(pipe,world,params){
   uploadVeins(boxes[1],boxes[1].size-wingWords*4,params)
   const tex=imageRef(world)||texture;
   // The subject shader requires this binding even when there is no
   // portrait in the scene. One texel suffices until its image is loaded.
   const bytes=tex?1024*1024*4:4;
   if(!map||map.size<bytes){drop(map);map=buffer(bytes)}
   if(tex&&tex!==lastTexture){Q.writeBuffer(map,0,imageBytes(tex));lastTexture=tex}
   return bind(pipe,[...boxes.slice(0,4),map,guide])
 }
 let prev,resident;
 function fail(why,recoverable=false){if(!lost){lost=true;onFailure?.(String(why).slice(0,160),recoverable)}}
 d.lost.then(event=>fail(event.message||'WebGPU device lost',true));
 d.addEventListener('uncapturederror',event=>fail(event.error?.message||'WebGPU validation failed'));
 function check(){if(lost)throw Error('GPU device lost')}
 function upload(world,moving,params){
   check();
   boxes[0]??=buffer(1440012*4)
   // Only isolated wing studies append the venation table here. District
   // beds keep it in the vertex buffer. Size by the actual moving packet.
   const wing=!world.detail&&(params[1]===7||params[1084])
   boxes[1]=motion(moving||emptyTree,wing?wingWords*4:0)
   if(prev!==world){
     const base=world.source||world,split=!!world.traversal;
     // Slot 2 is the absolute float offset of the primary traversal. The
     // underlying tree is shared with workers and must never be mutated.
     const replaced=base!==resident;
     if(replaced)Q.writeBuffer(boxes[0],0,base);
     if(split){
       if(replaced||!prev?.traversal)Q.writeBuffer(boxes[0],8,new Float32Array([base.length]));
       if(replaced||world.traversal!==prev?.traversal)Q.writeBuffer(boxes[0],base.byteLength,world.traversal)
     }else if(!replaced&&prev?.traversal)Q.writeBuffer(boxes[0],8,base.subarray(2,3));
     resident=base;prev=world
   }
 }
 // The only change between consecutive bands of a live exposure is the
 // destination row. Write it on the queue *after* submitting the preceding
 // pass. An export always starts at row zero of a band-sized accumulator.
 const row=new Float32Array(1)
 function dispatch(pipe,g,w,h,params,light,timestampWrites,y=0){
   check();
   if(y){
     row[0]=y;Q.writeBuffer(boxes[2],1031*4,row)
   }else{
     params[1031]=0;points(params,params[1024],params[1025]);Q.writeBuffer(boxes[2],0,params)
   }
   const cmd=d.createCommandEncoder();
   light?.(cmd,params[1026]>.5);
   const pass=cmd.beginComputePass({timestampWrites});
   pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();
   return cmd
 }
 async function traceBands(pipe,g,w,h,params,turn,obsolete,light,stamp,timingOwner){
   // Bound the work in one command buffer, including padded edge lanes.
   // A dense high-DPI view through a wing can otherwise keep a single
   // compute pass running long enough for the GPU watchdog to reset.
   // Keep the common two-band motion case pipelined. Yield at least once
   // per pair for the compositor, cancellation and device loss.
   const rows=8*Math.max(1,Math.floor(4096/Math.ceil(w/8)))
   let cmd
   for(let y=0;y<h;y+=rows){
     const tail=y+rows>=h,t=stamp?.trace
     const mark=!t||!y&&tail?t:!y?{querySet:t.querySet,beginningOfPassWriteIndex:t.beginningOfPassWriteIndex}:
       tail?{querySet:t.querySet,endOfPassWriteIndex:t.endOfPassWriteIndex}:undefined
     cmd=dispatch(pipe,g,w,Math.min(rows,h-y),params,y?null:light,mark,y)
     if(tail)break
     Q.submit([cmd.finish()])
     if(y/rows%2===1){
       await Q.onSubmittedWorkDone()
       if(turn!==generation||obsolete?.())return null
       check()
       if(timer!==timingOwner)stamp=null
     }
   }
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
     return {pipe,bins:buffer(516)}
   })
 }
 async function readMeter(cmd,{pipe,bins},film){
   const g=bind(pipe,[film,boxes[2],bins,guide]),read=staging(516);
   try{
     cmd.clearBuffer(bins);
     const pass=cmd.beginComputePass();
     pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(32,24);pass.end();
     cmd.copyBufferToBuffer(bins,0,read,0,516);Q.submit([cmd.finish()]);
     await read.mapAsync(GPUMapMode.READ);check();
     const values=new Uint32Array(read.getMappedRange());
     return {bins:values.slice(0,128),quiet:values[128]/(256*192)}
   }finally{read.destroy()}
 }
 // Preview, progressive stills and the shutter share compiled pipelines
 // and immutable tables. The shutter only changes the film stripe and samples.
 function kernel(world,data){return compiled(queryFor(world,data.params))}
 function compiled(file){
   if(!pipelines.has(file)){
     const pending=pipeline(file)
     pipelines.set(file,pending)
     pending.then(()=>ready.add(pending),()=>pipelines.delete(file))
   }
   return pipelines.get(file)
 }
 // Let the camera trace with its worker pool while a new kernel compiles.
 // A cold driver can need more than a minute for a street kernel. Start
 // it once while the camera is still in orbit. A failure is reported by
 // the first frame that really needs this kernel, as without the hint.
 const hinted=new Set()
 function prewarm(file){
   if(hinted.has(file)||lost)return
   hinted.add(file);compiled(file).catch(()=>{})
 }
 function compiling(world,params){
   const promise=kernel(world,{params})
   return ready.has(promise)?null:promise
 }
 let model,lastModel,relief,lighting,lastSites
 function objectiveGroup(pipe,data){
   const {sites,field}=data
   if(!sites||!field)throw Error('Missing specimen geometry')
   if(sites.byteLength>d.limits.maxStorageBufferBindingSize)throw Error('Specimen geometry exceeds WebGPU adapter limit')
   if(relief?.size!==sites.byteLength){
     drop(relief);relief=buffer(sites.byteLength);lastSites=null
   }
   if(lighting?.size!==field.byteLength){
     drop(lighting);lighting=buffer(field.byteLength);lastSites=null
   }
   if(lastSites!==sites){
     Q.writeBuffer(relief,0,sites);Q.writeBuffer(lighting,0,field)
     lastSites=sites
   }
   return bind(pipe,[relief,lighting,boxes[2],boxes[3],null,guide])
 }
 function dropObjective(){
   drop(relief);drop(lighting);relief=lighting=lastSites=null
 }
 function sceneGroup(pipe,world,moving,data){
   if(!world?.detail||sectionOnly(data.params)||data.params[1324]===11){
     localNodes();localVertices()
   }
   if(sectionOnly(data.params)){
     if(relief)dropObjective()
     if(!data.model)throw Error('Missing scientific geometry')
     if(!model||model.size<data.model.byteLength){drop(model);model=buffer(data.model.byteLength)}
     if(data.model!==lastModel){Q.writeBuffer(model,0,data.model);lastModel=data.model}
     return [bind(pipe,[model,null,boxes[2],boxes[3],null,guide])]
   }
   if(model){drop(model);model=lastModel=null}
   if(data.params[1324]===11)return [objectiveGroup(pipe,data)]
   if(relief)dropObjective()
   if(!world)return optical(pipe,data,moving?.display);
   upload(world,moving,data.params);
   if(data.params[1]===13&&!world.window)return [bind(pipe,[...boxes.slice(0,4),null,guide])];
   if(!world.detail&&data.params[1]>=7&&data.params[1]!==12)return [study(pipe,world,data.params)];
   lettering(world.planet)
   return [world.detail?habitat(pipe,world,data.params):bind(pipe,[...boxes,guide])]
 }
 let previousFrame,lastFence=0,generation=0;
 async function live(world,moving,params,w,h,scene,first=-1,last=false,tables=null,completed=null,show=null,obsolete=null){
   const turn=++generation;
   const temporal=params[1033]===1&&first<0;
   const ow=temporal?params[1036]:w,oh=temporal?params[1037]:h;
   // Adapt ray density without switching off visibility or reflection
   // when a grid crosses a particular pixel count.
   params.set([w,h,0,h,Math.max(0,first),1,+(first<0),2**exposure(scene),(scene.wb-5400)/3400,scene.film,+(scene.sensor===5)],1020);
   params[1323]=0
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
   const taps=pupilTaps(scene.specimen,w,h)
   if(taps){
     params.set(taps,1376)
     pupilPasses??=Promise.all(['horizontal','vertical'].map(entryPoint=>compile('pupil').then(module=>
       d.createComputePipelineAsync({label:'Lumen · pupil / '+entryPoint,layout:'auto',compute:{module,entryPoint}}))))
   }
   const focus=taps?await pupilPasses:null
   if(turn!==generation)return;
   // Reserve once for this output size, independent of the motion grid.
   reserveParams(params);
   reserveFilm(Math.max(w*h,ow*oh),temporal||first===0);
   if(temporal){
     if(frames[0]?.w!==ow||frames[0].h!==oh)params[1039]=0;
     targets(ow,oh,fx)
   }else if(frames.length&&tier!=='desktop')dropHistory();
   const [g,illuminationPass]=sceneGroup(pipe,world,moving,data);
   const light=illuminationPass?await illuminationPass:null;
   if(turn!==generation||obsolete?.())return false
   const timingOwner=timer
   const stamp=completed?timer?.reserve():null
   const cmd=await traceBands(pipe,g,w,h,params,turn,obsolete,light,stamp,timingOwner)
   if(!cmd||turn!==generation||obsolete?.())return false
   const timing=timer===timingOwner?stamp:null
   // Acquire the canvas only after all awaited work. Post, metering and
   // reprojection run once on a complete exposure, never on a partial band.
   if(canvas.width!==ow||canvas.height!==oh){canvas.width=ow;canvas.height=oh}
   let visible=boxes[3]
   if(focus){
     scratch??=[buffer(visible.size),buffer(visible.size)]
     visible=projectPupil(d,cmd,focus,boxes[2],visible,scratch,w,h)
   }else if(scratch)dropPupil()
   const screen=[attachment(ctx.getCurrentTexture().createView())];
   if(temporal){
     const f=frames[index^=1];
     draw(cmd,fx[0],f.resolve,f.outputs);
     draw(cmd,fx[1],f.show,screen,timing?.display)
   }else draw(cmd,display,bind(display,[visible,boxes[2]]),screen,timing?.display);
   if(completed){
     // One pending fence plus the just-submitted frame. The next RAF can
     // prepare geometry without blocking on a round trip to the GPU process.
     timing?.resolve(cmd);
     const prior=previousFrame,film=boxes[3],submitted=performance.now();
     Q.submit([cmd.finish()]);
     show?.(canvas);timing?.read(submitted);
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
   if(meter)return readMeter(cmd,meter,visible);
   const finished=submit(cmd,null,w*h)
   show?.(canvas)
   return finished
 }
 async function photo(data,world,moving,exposure){
   const turn=++generation;
   data.params[1082]=0;
   const temp=[];
   const dispose=()=>temp.forEach(b=>b.destroy());
   try{
     const pipe=await kernel(world,data);
     if(turn!==generation)throw Error('Exposure interrupted');
     // An ordered sequence of single-sample shutter instants can leave
     // the linear sum in its original film. The token is private to one
     // exposure. Interrupted sessions may never continue using a different
     // camera's samples, even if that camera happened to use the same size.
     const {sequence,first:offset,w:width,h:height}=exposure||{}
     const area=width*height
     const resident=!!sequence&&area<=Math.min(capacity,tier==='desktop'?2097152:262144)
     if(resident&&offset&&(sequence.turn!==turn-1||offset!==sequence.next))
       throw Error('Nonconsecutive shutter samples')
     const size=resident?area:262144
     dropHistory();reserveParams(data.params);reserveFilm(size,true);
     const [g,illuminationPass]=sceneGroup(pipe,world,moving,data)
     let light=illuminationPass?await illuminationPass:null
     if(turn!==generation)throw Error('Exposure interrupted')
     const read=resident&&offset+1<sequence.count?null:staging(size*16)
     if(read)temp.push(read);
     let budget=128*1024;
     return {dispose,resident,async band(w,h,y,rows,n,progress,checkCancel,start=0){
       const size=w*rows,params=data.params;
       if(resident){
         if(w!==width||h!==height||rows!==h||y||n!==1||start!==offset)throw RangeError('Invalid shutter band')
       }else if(size>262144)throw RangeError('Stripe too large');
       let rgb;
       const batchSize=()=>Math.min(16,Math.max(1,Math.floor(budget/size)));
       for(const {sample:first,count:batch,last} of passes(n,batchSize)){
         checkCancel();if(turn!==generation)throw Error('Exposure interrupted');
         const begin=performance.now();
         params.set([w,h,y,rows,start+first,batch,0],1020);
         params[1323]=resident?0:start;
         const cmd=await traceBands(pipe,g,w,rows,params,turn,checkCancel,light)
         light=null
         checkCancel()
         if(!cmd||turn!==generation)throw Error('Exposure interrupted')
         rgb=await submit(cmd,last?read:null,size)
         if(resident){sequence.turn=turn;sequence.next=start+batch}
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
 function dispose(){
   lost=true
   ctx?.unconfigure?.()
   d.destroy()
 }
 return {name,capacity,previewCapacity,releaseFilm,compiling,prewarm,memory,timeWalk,dispose,motionGrid,label:"WebGPU",live,photo,setPrints,adaptiveStill:true,splitBVH:true,canPresent:!!ctx,get liveCaustics(){return !lightFailed},get lost(){return lost}}
}
