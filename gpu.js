import {nearGrass,closeToGrass,patchWords} from './draw-grass.js?v=a24778a34563'
import {precipitationFilm} from './precipitation.js?v=a24778a34563'
import {streetSky} from './street-sky.js?v=a24778a34563'
import {waterScale,bottomGrid,basinGrid,basinPasses,illuminate,sunBytes,fluxBytes,lightGroups,shapeSun,depositSun,submergedPasses,immerse} from './caustics.js?v=a24778a34563'
import {bodyHistory} from './body-history.js?v=a24778a34563'
import {imageRef,imageBytes} from './print-asset.js?v=a24778a34563'
import {writeVertices,studioSkyKey} from './residency.js?v=a24778a34563'
import {maxPacket,groundLightAt} from './practical.js?v=a24778a34563'
import {cloudSlots} from './clouds.js?v=a24778a34563'
import {wingCharts,wingWords} from './wing.js?v=a24778a34563'
import {maskBytes} from './earth-coast.js?v=a24778a34563'
import {planetBytes} from './earth-film.js?v=a24778a34563'
import {groundWords} from './surroundings.js?v=a24778a34563'
import {substanceTable} from './substance.js?v=a24778a34563'
import {hullTable} from './hull.js?v=a24778a34563'
import {named} from './solids.js?v=a24778a34563'
import {deviceProfile,lighter,compileInTurn} from './device.js?v=a24778a34563';
import {passes,shutterRows,shutterSpan,shutterStack,transferPixels,stripPixels,sectionOnly,beamOnly,mixedBeam,drawing,shares} from './transport.js?v=a24778a34563'
import {gpuTiming} from './gpu-timing.js?v=a24778a34563';
import {points,Shifts} from './sampling.js?v=a24778a34563';
import {exposure} from './world.js?v=a24778a34563';
import {sceneWords,solidLimit} from './budget.js?v=a24778a34563';
import {placeCasters,castWords} from './caster.js?v=a24778a34563';
import {edition,changedSince} from './hidden.js?v=a24778a34563'
import {hasBasin,mirrors,mirrorPlane,mirrorView,mirrorPart,mirroredSolids,holdsPanes,panesInView,movingPanes,viewer,wetStreets} from './mirror.js?v=a24778a34563';
import {defocused,irisBytes,irisTable,opening,paneSpread,narrow} from './iris.js?v=a24778a34563';
import {FillLight,fillReading} from './fill-light.js?v=a24778a34563';
import {sorted,within,waterLists,bodyList,reedList,submergedWords,submergedLists,cameraCone,cameraSolids} from './draw-lists.js?v=a24778a34563';
import {skySums} from './sky-sums.js?v=a24778a34563';
import {lightState,sameLight,setsToAdd} from './light-map.js?v=a24778a34563';
import {abilities,choosePanel,plainPanel,ready as finished} from './highlights.js?v=a24778a34563'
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
// A sparse motion frame does not trace a coarser grid. It spends the same
// number of rays on the output pixels that know least (optics/recall.py).
// The list, its bookkeeping and the pixel map live in the idle part of the
// film and guide storage, which needs at least four output pixels per ray.
// A section, a microscope image and an objective are views of a regular film,
// and so is a picture by a beam, which writes to every pixel.
// A close-up of a substance has something else in every pixel.
const scanned=params=>params[1372]>0&&params[1373]<1||params[1280]>0&&params[1314]>0
// Its picture of a tracked place only moves with the window onto that place, and
// so does everything on a slide.
export const swept=params=>scanned(params)&&params[1280]>0&&[0,11].includes(params[1324])||relieved(params)
// The surface of a slide is a function, which the device carves into a table as
// fine as the picture (optics/relief.py). Below half a micrometre a beam sees
// atoms and no relief.
export const relieved=params=>params[1324]===11&&(!sectionOnly(params)||beamOnly(params)&&params[1280]*1e9>500)
// Everything that the table depends on: the size of the picture, the slide with
// its clock, but no lamp, and the site in focus, which it holds as well.
export const reliefInputs=[1148,1149,1281,1282,1325,1326,...Array.from({length:16},(_,i)=>1344+i),1363,1364,1365,1366,1367,1368,1369]
export function plannable(params,query,ow,oh,world){
  return !gridKept(params,query,world)&&!paneKept(params,world)&&(!params[1324]||params[1324]===12)&&!scanned(params)&&Math.min(ow,oh)>=64&&Math.max(ow,oh)<=65534&&query!=='section'&&query!=='objective'
}
// A ray in a small world is cheap, and its shading leaves little to chance.
// Such a view traces a complete grid that moves by a part of a cell in every
// frame, and the picture on the screen gathers its points (optics/persist.wgsl).
export function gridKept(params,query,world){
  // Of X-rays there is no surface to paint, so the rays do it all.
  return !params[1324]&&!scanned(params)&&params[2168]!==5&&(query==='studio'||query==='subject'&&!((world?.source||world)?.[3]<0))
}
// If a lens looks at a wet pane, it blurs the street behind by degrees. Then the
// rays only fill a small picture of all directions, and how the drops, the film
// and the glass show it is a formula (dist/outline-rain-district.wgsl).
export function paneKept(params,world){
  return !!world?.window&&params[1]===13&&!params[1324]&&!(params[1280]>0)&&!params[1342]&&!(params[47]>.5)&&
    paneBlur(params)>.01
}
// Half the angle over which the lens spreads what is far away.
const paneBlur=p=>Math.min(p[33],950*p[35])*.0005/(p[34]*p[35])
// How long that picture remembers, in frames: as long as nothing changes, and
// while the street is alive.
const paneMemory=[128,10]
export function planFrame(params,query,w,h,ow,oh,world){
  params.fill(0,1016,1020)
  const columns=8*Math.ceil(w/8),rows=8*Math.max(1,Math.floor(w*h/columns/8))
  if(params[1033]!==1||!plannable(params,query,ow,oh,world)||4*columns*rows>ow*oh)return null
  params[1016]=columns;params[1017]=rows
  return [columns,rows]
}
// A frame may paint fewer points than the screen has pixels. Every frame moves
// them, so that a pixel has soon been seen all over (optics/persist.wgsl).
export function paintedSize(params,share,w,h){
  const size=[w,h].map(n=>Math.max(1,Math.round(n*share)))
  return [...size,share===1?1:shareOf(params,size,[w,h])]
}
// Points per pixel of the screen along an axis, as the film gate has them.
const shareOf=(params,...sizes)=>{
  const [a,b]=sizes.map(s=>Math.max(Math.max(...s)/params[45],Math.min(...s)/params[46]))
  return a/b
}
// The street kernels list their solids in view, and a rectilinear lens keeps
// their edges straight. There the rasterizer finds the first surface at every
// output pixel (optics/sight.py), and the rays only have to bring the light. From
// the air the lens may be shifted.
export function exactSight(params,query){
  return (query==='viewfinder'||query==='habitat')&&!(params[47]>.5)&&!(params[2168]>3)&&
    (params[1]===12&&params[1324]===12||params[1]===6&&!params[1334]&&!params[1335])
}
// A close-up has something else in every pixel, which only rays can tell. Whoever
// calls that paintable lets the camera wait for them without a picture.
export const paintable=(params,query,world)=>exactSight(params,query)&&plannable(params,query,64,64,world)
// The globe without a place on it is a formula everywhere. No ray has to look.
// The painter reads the first words of the packet as a uniform (optics/sight.py).
const sightWords=4*2360
export const bare=params=>params[1]===12&&!(params[1801]>0)
// The finest billows of a low cloud are about 75 m wide, and four texels of a map are
// enough for one. So many painted pixels may share a texel when the eye is above them.
export function cloudGrain(params){
  const above=viewer(params)[1]-(params[cloudSlots]?params[cloudSlots+2]+params[cloudSlots+3]:1645)
  return above>0?Math.max(1,Math.min(4,2**Math.floor(Math.log2(75*params[1061]/(4*above))))):4
}
// The storage layout determines the geometry query. A local chart changes
// nothing in it, so zooming cannot invalidate the compiled optical pipeline.
export function queryFor(world,p){
 if(sectionOnly(p))return beamOnly(p)?'probe':'section'
 if(!world)return 'studio'
 if(p[1324]===11)return 'objective'
 if(world.window)return 'rain-district'
 if(p[1]===13)return 'rain-glass'
 if(world.detail)return 'habitat'
 return p[1]>=7&&p[1]!==12?'subject':'viewfinder'
}
async function shader(file){
  const r=await fetch('./'+file+'.wgsl?v=a24778a34563');
  if(!r.ok)throw Error(`Failed to load ${file}.wgsl (HTTP ${r.status})`);
  return r.text()
}
// The kernel of a small world with the passes that draw its outlines and its
// coat. A coat takes all light for granted that the rays look for.
export const outlineSource=(kernel,outline,own)=>[kernel,outline,own].join('\n')
  .replace('const painting=false;','const painting=true;').replace('const grainy=true;','override grainy:bool=true;')
// Whether a pixel is fine enough to show the grain of a surface, in a picture
// that begins a bit in front of the plane of focus. See grainPitch in rays.wgsl.
export function grainSeen(p){
  const pixels=Math.max(Math.max(p[1020],p[1021])/p[45],Math.min(p[1020],p[1021])/p[46])/p[1106]
  return p[1280]>0||.7e6*p[35]/(p[33]*pixels)<40
}
// Every material pipeline keeps the original source, including the
// order of all declarations. The other passes see only their dependencies.
// Older unmarked files are still valid on their own.
export function streetSources(source){
 const [header,...sections]=source.split('// passes ')
 const parts={shapes:[],volume:[],sky:[],paint:[header]}
 for(const section of sections){
   const end=section.indexOf('\n'),body=section.slice(end+1)
   parts.paint.push(body)
   for(const family of section.slice(0,end).split(' '))if(family!=='paint')parts[family].push(body)
 }
 return Object.fromEntries(Object.entries(parts).map(([key,text])=>[key,text.join('')]))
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
// Only the Model switch loads the coloured drawings, and the section kernel
// is made of them. What a substance is made of comes with a close-up. Every
// other pipeline keeps the stubs in rays.wgsl.
const inPlace=(common,name,source)=>{
 const [before,rest]=common.split(`// BEGIN ${name} stub\n`)
 return before+source+rest.split(`// END ${name} stub\n`)[1]
}
export const withDrawing=(common,source)=>inPlace(common,'drawing',source)
export const withLadder=(common,source)=>inPlace(common,'ladder',source)
// The parts of a kernel that this view needs beyond the light.
export const partsOf=p=>drawing(p)?'drawing':p[1314]>0?'micro':''

// The other ways to see branch in the innermost loops. The camera's own kernel
// is compiled without them, so nobody pays for eyes that they do not use.
// The passes that develop a picture keep the switch: there it costs nothing.
export const withoutEyes=source=>source.includes('fn surfaceStep')?source.replaceAll('u[2168]','0.'):source
// X-rays, the bat and the radio end where they meet things, before anything is shaded. Their
// kernel leaves out all of that and is compiled in a fraction of the time.
const ends=[['return worldStepHit(q,r,depth,medium,limit,h);','return finishPath(vec3f(0.));'],['(through||asks||!upperTransfer(q,r,depth,medium))','true']]
export const onlyThrough=source=>ends.reduce((s,[from,to])=>s.replace(from,to),source)

// The same print from another film: the picture that dist/still.wgsl leaves.
export function calmSource(present){
 const [before,rest]=present.split('var<storage,read> frame:array<vec4f>;')
 return before+'var frame:texture_2d<f32>;'+rest.replace('let sum=frame[p.y*size.x+p.x];','var sum=textureLoad(frame,p,0);sum=vec4f(sum.rgb*sum.a,sum.a);')
}

// The filter over the first samples of a still (dist/still.wgsl). Off until it has
// beaten the fading moving picture on real scenes: then nothing of it is compiled or kept.
export const stills={calm:false}

export async function gpuPreview(atlas,canvas,texture,onFailure,{bright=true,lean=0}={}){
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
   return await createPreview(d,atlas,canvas,texture,onFailure,name,timing,bright,lean)
 }catch(error){
   d.destroy()
   throw error
 }
}
async function createPreview(d,atlas,canvas,texture,onFailure,name,timing,bright,lean){
 const {tier,halvings,last}=lighter(deviceProfile().tier,lean)
 if(tier==='compact')compileInTurn(d)
 const U=GPUBufferUsage,Q=d.queue;
 let timer;
 function timeWalk(){
   if(timer||!timing)return null;
   // Recording a walk must not take the clock away from the frame
   // controller. Otherwise a measured walk runs at its initial density.
   const active=timer=gpuTiming(d,(reading,note)=>{
     if(timer===active)gauge={...reading,...note}
   },true);
   return ()=>{timer=null;return active.finish()}
 }
 // Planned frames follow the clock of the GPU where it has one.
 let pulse,gauge=null
 function clock(){
   return pulse??=gpuTiming(d,(reading,note)=>{gauge={...reading,...note}})
 }
 const [common,presentation]=await Promise.all([shader('rays'),shader('present')]),modules=new Map();
 const prefixes={}
 const prefixed=part=>!part?common:prefixes[part]??=shader(part).then(source=>(part==='micro'?withLadder:withDrawing)(common,source))
 // part: what a close-up or the coloured model puts in front of a kernel. eyes: '' the camera,
 // 'eyes' another way to see, 'through' one without light.
 function compile(file,compute=false,part='',eyes=''){
   const key=[file,part,eyes].join('+');
   if(!modules.has(key))modules.set(key,Promise.all([shader(file),compute?prefixed(part):''])
     .then(([source,prefix])=>checkedShader(d,file,eyes==='eyes'?source:eyes==='through'?onlyThrough(source):withoutEyes(source),prefix)));
   return modules.get(key)
 }
 async function pipeline(file,entryPoint='main',part='',eyes=''){
   const module=await compile(file,true,part,eyes);
   // The probe has no other form, so it needs no other name.
   const name=file+(part&&file!=='probe'?' + '+part:'')+(eyes&&' + '+eyes)
   return d.createComputePipelineAsync({label:'Lumen · '+name+' / '+entryPoint,layout:'auto',compute:{module,entryPoint}})
 }
 const pipelines=new Map(),ready=new WeakSet();
 let lost=false;
 const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
 // What the canvas is set up for (dist/highlights.js), what a view of its own should have,
 // and what a borrowed one gets, whose pixels go on to an ordinary canvas.
 let asked
 const shows=wanted=>{if(!finished.screen)return {wide:false,high:false};const {wide,high}=abilities();return {wide,high:high&&wanted}}
 function choose(can){asked=can.wide+'/'+can.high;return choosePanel(ctx,d,format,can)}
 const everyday=plainPanel(format)
 let panel=choose(shows(bright)),best=panel
 const mod=await checkedShader(d,'present',presentation),kits={}
 // The passes that paint on the canvas, for each panel that was needed.
 const kit=panel=>kits[panel.name]??={
   display:d.createRenderPipelineAsync({label:'Lumen · present',layout:'auto',vertex:{module:mod,entryPoint:'vertex'},
     fragment:{module:mod,entryPoint:'fragment',constants:panel.constants,targets:[{format:panel.format}]}})
 }
 await kit(best).display
 function fit(wanted){
   if(panel.name===wanted.name)return
   ctx.configure({device:d,...wanted.canvas});panel=wanted
   // A picture made for the other panel has other numbers.
   dropPoster()
 }
 // The window moved to another screen, or a wish changed. Setting up a canvas clears it:
 // only do so when there is news. True if the view has to be painted again.
 function relight(wanted){
   const can=shows(wanted)
   if(lost||!ctx||asked===can.wide+'/'+can.high)return false
   panel=best=choose(can);dropPoster()
   return true
 }
 // Track actual application allocations, excluding swapchain, device
 // overhead, readback and temporary photo packets. Sizes are in bytes.
 let allocated=0,pictures=0;
 // These attachments are cleared, used in one pass, then discarded.
 // Allow a tile GPU to keep those samples on chip when supported.
 const onePass=GPUTextureUsage.RENDER_ATTACHMENT|(GPUTextureUsage.TRANSIENT_ATTACHMENT??0)
 const texelBytes={r8unorm:1,rg8unorm:2,rgba16float:8}
 // Everything drawn into and read again. Other formats take four bytes.
 function sheet(o){
   const t=d.createTexture(o),[w,h,layers=1]=o.size,free=t.destroy.bind(t)
   let bytes=0
   for(let i=0;i<(o.mipLevelCount||1);i++)bytes+=Math.max(1,w>>i)*Math.max(1,h>>i)*layers*(o.sampleCount||1)*(texelBytes[o.format]||4)
   pictures+=bytes
   t.destroy=()=>{pictures-=bytes;bytes=0;free()}
   return t
 }
 const buffer=(size,usage=0)=>{
   const b=d.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC|usage});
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
 const most=Math.min(3840*2160,Math.floor(Math.min(d.limits.maxBufferSize,d.limits.maxStorageBufferBindingSize)/16));
 const previewCapacity=Math.min(most,(tier==='compact'?2**20:tier==='balanced'?2**21:most)>>halvings);
 // After a card ran out of memory Native has an end as well.
 const capacity=lean?Math.min(most,2*previewCapacity):most;
 const boxes=[null,null,null,null,null];
 // Most cameras need only the fixed headers. Grow in powers of two when
 // the receiver index gains lamps. A rebind invalidates temporal groups,
 // but an accumulating film and the scene tables can stay in place.
 function reserveParams(params){
   if(!params.byteLength||params.byteLength>maxPacket*4)throw RangeError('Invalid camera packet');
   if(boxes[2]?.size>=params.byteLength)return;
   // What the frames remember stays true. Only their bindings are stale.
   for(const f of frames)f.planned=f.seenBy=0
   bindings.clear();
   drop(boxes[2]);
   boxes[2]=buffer(Math.min(4*maxPacket,2**Math.ceil(Math.log2(params.byteLength))),U.UNIFORM);
 }
 let guide
 function dropHistory(still=false){
   frames.forEach((f,i)=>forget(i))
   frames=[];index=0
   dropSight();dropPoster();dropScreens();dropMesh();dropShapes();dropBlurs();dropScatter();falling.clear()
   if(!still)dropCalm()
 }
 function dropExposure(){
   bindings.clear()
   drop(boxes[3]);drop(guide);boxes[3]=guide=null
   settledFilm=null
   for(const f of frames){
     f.planned=f.seenBy=0
     f.plan=f.recall=f.resolve=null
   }
 }
 function dropFilm(){
   dropHistory();dropAround();dropExposure()
 }
 function releaseFilm(shelve=false){
   // Covering the viewfinder can race a pending pipeline compilation.
   // Leave the canvas and scene intact for an instant return to a still.
   generation++;dropFilm();dropSun();dropObjective();sky.clear()
   if(shelve){
     // A long-hidden street has another copy of its geometry, lettering
     // and terrain on the host. Leave the pipelines and the canvas alive.
     drop(boxes[0]);drop(boxes[2]);drop(boxes[4]);dropPortrait()
     motion.release();localNodes.release();localVertices.release()
     boxes[0]=boxes[1]=boxes[2]=boxes[4]=null
     nodes=prev=resident=coast=chart=survey=ground=null
   }
 }
 function checkCapacity(pixels){
   if(!(pixels>0&&pixels<=capacity))throw RangeError('Film exceeds device capacity')
 }
 function reserveFilm(pixels,shrink,keep=false,photo=false,packed=0){
   checkCapacity(pixels)
   // Bucket small viewport changes. Never shrink an accumulating exposure.
   const size=Math.min(capacity,Math.ceil(pixels/65536)*65536);
   const current=(boxes[3]?.size||0)/16;
   // A fixed exposure never runs temporal reprojection, adaptive stopping
   // or list planning. Its shaders still declare the guide binding. A
   // minimal buffer satisfies that binding. Between sizes, a packed
   // shutter reuses that slot for ordered RGB sums. Rebuild a
   // regular guide before a live pass.
   const guideBytes=packed||(photo?16:size*8)
   const fits=guide?.size>=guideBytes&&(packed||guide.size<=Math.max(16,8*current))
   if(current>=size&&fits&&!(shrink&&(photo||tier!=='desktop')&&current>=size*1.5))return;
   // A planned street can reproject both sample and screen grids.
   // Refresh bindings that refer to the old exposure, leaving its
   // independent motion textures intact. Other grids start afresh.
   if(current&&keep){dropExposure();dropPoster();dropCalm()}
   else if(current)dropFilm()
   else for(const f of frames)f.planned=f.seenBy=0
   boxes[3]=buffer(size*16);guide=buffer(guideBytes)
 }
 // A change of tracing scale alone leaves the screen history intact.
 let filters,frames=[],index=0;
 const historyFormats=['rgba16float','rg16float'],wishFormat='r8unorm';
 async function renderPipeline(file,formats,entryPoint='fragment',blend,constants,corner='vertex'){
   const module=await compile(file);
   return d.createRenderPipelineAsync({label:'Lumen · '+file+' / '+entryPoint,layout:'auto',vertex:{module,entryPoint:corner},
     fragment:{module,entryPoint,constants,targets:formats.map(format=>({format,blend}))}})
 }
 // One picture for a moving view, the pause after it and the next move. The
 // last frame of the moving view stays up (poster) until a still exposure is
 // worth showing. When the camera moves on, the finished exposure becomes the
 // memory of the first moving frame.
 let relay,poster=null,settledFilm=null
 async function relayPasses(panel=best){
   const over={srcFactor:'constant',dstFactor:'one-minus-constant',operation:'add'},own=kit(panel)
   relay??=Promise.all([renderPipeline('recall',historyFormats,'adopt'),renderPipeline('persist',[wide],'take')])
     .then(([adopt,take])=>({adopt,take,count:d.createBuffer({size:16,usage:U.UNIFORM|U.COPY_DST})})).catch(()=>null)
   own.carry??=renderPipeline('motion',[panel.format],'carry',{color:over,alpha:over}).catch(()=>null)
   const [shared,carry]=await Promise.all([relay,own.carry])
   return shared&&carry&&{...shared,carry}
 }
 function dropPoster(){poster?.tex.destroy();poster=null;settledFilm=null}
 function presentPoster(cmd,screen,handover,weight,timestampWrites){
   const bindings=poster.bindings??=group(handover.carry,[{buffer:null},poster.view])
   draw(cmd,handover.carry,bindings,screen,timestampWrites,
     pass=>pass.setBlendConstant([weight,weight,weight,weight]))
 }
 // The moving street already has a graded texture when it is
 // handing off to an exposure. A direct Raster frame can use the
 // same storage to filter for a larger screen, entirely on the GPU.
 function presentationPass(face){
   const own=kit(face)
   own.enlarge??=renderPipeline('motion',[face.format],'enlarge',undefined,undefined,'panelCorner')
     .then(pipe=>own.enlargement=pipe,error=>{
       console.warn('Using the temporal image at its own size',error)
       return null
     })
   return own.enlargement
 }
 function keepPoster(cmd,show,f,w,h){
   if(poster?.w!==w||poster.h!==h){
     poster?.tex.destroy()
     const tex=sheet({label:'Lumen · poster',size:[w,h],format:panel.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
     poster={w,h,tex,view:tex.createView()}
   }
   draw(cmd,show,f.show,[attachment(poster.view)])
 }
 // The first samples of a still are noisy, and the picture that has just come to
 // rest is not, though it takes some light for granted. As long as samples come
 // in, the screen shows the still through a filter that follows this picture
 // (dist/still.wgsl). The film never sees it. Compiled behind the first picture.
 const wide='rgba16float'
 let calmer,calm=null
 // What the filter needs to paint on this canvas, once it is compiled.
 const calmFor=panel=>kits[panel.name]?.calmReady
 function calmPasses(panel){
   const own=kit(panel)
   return own.calm??=(async()=>{
     const [plain,module,...steps]=await(calmer??=Promise.all([renderPipeline('motion',[wide],'plain'),checkedShader(d,'present',calmSource(presentation)),
       ...['compare','steady','spread','reveal'].map(entry=>renderPipeline('still',[wide],entry))]))
     const print=await d.createRenderPipelineAsync({label:'Lumen · still / print',layout:'auto',vertex:{module,entryPoint:'vertex'},
       fragment:{module,entryPoint:'fragment',constants:panel.constants,targets:[{format:panel.format}]}})
     const admit=await collectLens(module)
     return own.calmReady={plain,steps,print,admit}
   })().catch(error=>{console.warn('A still shows its samples as they come',error);return null})
 }
 function dropCalm(){calm?.tex.forEach(t=>t.destroy());calm=null}
 function calmSheet(name){
   const t=sheet({label:'Lumen · still '+name,size:[calm.w,calm.h],format:wide,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   calm.tex.push(t);calm.views.push(t.createView())
 }
 function keepPrior(cmd,f,w,h,tools){
   if(!tools)return
   if(calm?.w!==w||calm.h!==h){dropCalm();calm={w,h,tex:[],views:[]};calmSheet('prior')}
   draw(cmd,tools.plain,group(tools.plain,[...f.parts,{buffer:null},{buffer:null},f.air]),[attachment(calm.views[0])])
 }
 // share: how much of the filter is left.
 function calmed(cmd,share,screen,timestampWrites,tools){
   if(calm.tex.length<3){calmSheet('notes');calmSheet('more notes')}
   const [prior,...notes]=calm.views,[compare,steady,spread,reveal]=tools.steps,film={buffer:boxes[3]},u={buffer:boxes[2]},none={buffer:null}
   let at=1
   const step=(pipe,given,...inputs)=>{
     const pass=cmd.beginRenderPass({colorAttachments:[attachment(notes[at^=1])]})
     pass.setPipeline(pipe);pass.setBindGroup(0,group(pipe,inputs));pass.draw(3,1,0,given);pass.end()
   }
   step(compare,0,u,film,{buffer:guide},prior)
   step(steady,0,u,none,none,prior,notes[at])
   for(const wideness of [1,2,4,8,16])step(spread,wideness,u,none,none,prior,notes[at])
   step(reveal,Math.round(1000*share),u,film,none,prior,notes[at])
   if(scatter)scatterLight(cmd,[tools.admit,...scatter.passes.slice(1)],[notes[at],u])
   draw(cmd,tools.print,printGroup(tools.print,notes[at]),screen,timestampWrites)
 }
 // A still that ends early shows its film at once.
 async function unveil(){
   if(!calm)return
   dropCalm();check()
   const display=await kit(panel).display,cmd=d.createCommandEncoder()
   printStill(cmd,display,[attachment(ctx.getCurrentTexture().createView())])
   Q.submit([cmd.finish()])
 }
 function group(pipe,resources){
   return d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:resources.map((resource,binding)=>({binding,resource})).filter(e=>e.resource.buffer!==null)})
 }
 const attachment=view=>({view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]});
 // The planner, the comparison and the recall share one fixed layout. The
 // unused slots of a single entry point never reach the driver.
 const sky=streetSky({d,compile,buffer,sheet,drop})
 const falling=precipitationFilm({d,compile,sheet,buffer,drop,attachment,group})
 let planner,incidentLight,cubic,tally,blank,frameCount=0
 // The incident pass reads first surfaces directly. It shares the
 // previous view with the optical planner but never visits its ray
 // buffers or runs its scheduling, convergence and recall passes.
 const sampleHistory=()=>cubic??=d.createSampler({magFilter:'linear',minFilter:'linear'})
 const historyTargets=[...historyFormats,wishFormat]
 function incidentPass(){
   return incidentLight??=renderPipeline('recall',historyTargets,'incident')
     .then(incident=>({passes:{incident,cubic:sampleHistory()}})).catch(error=>({error}))
 }
 function plannerPasses(){
   return planner??=(async()=>{
     const [module,recall]=await Promise.all([compile('plan'),renderPipeline('recall',historyTargets)])
     const visibility=GPUShaderStage.COMPUTE
     const layout=d.createBindGroupLayout({entries:[
       {binding:0,visibility,buffer:{type:'read-only-storage'}},
       ...[1,2,3].map(binding=>({binding,visibility,buffer:{type:'storage'}})),
       ...[4,5,6].map(binding=>({binding,visibility,texture:{sampleType:'unfilterable-float'}})),
       {binding:7,visibility,texture:{sampleType:'float'}},{binding:8,visibility,sampler:{type:'non-filtering'}},
       ...[9,10].map(binding=>({binding,visibility,texture:{sampleType:'unfilterable-float'}}))]})
     const pipelines=d.createPipelineLayout({bindGroupLayouts:[layout]})
     const steps=await Promise.all(['weigh','settle','choose','compare','digest'].map(entryPoint=>
       d.createComputePipelineAsync({label:'Lumen · plan / '+entryPoint,layout:pipelines,compute:{module,entryPoint}})))
     tally=buffer(32)
     return {layout,steps,recall,cubic:sampleHistory(),nearest:d.createSampler()}
   })().then(passes=>({passes}),error=>({error}))
 }
 function planGroups(f,old,passes,seen,sun){
   const buffers=[{buffer:boxes[2]},{buffer:boxes[3]},{buffer:guide}]
   if(f.historyPass!==passes||f.planned!==seen||f.panes!==seen?.panes||f.horizon!==sun){
     if(!seen?.guide)blank??=sheet({size:[1,1],format:'rgba16float',usage:GPUTextureUsage.TEXTURE_BINDING})
     const view=(seen?.guide||blank).createView()
     f.plan=f.recall=f.incident=null
     f.planned=seen;f.panes=seen?.panes;f.horizon=sun;f.historyPass=passes
     if(passes.layout){
       f.plan=d.createBindGroup({layout:passes.layout,entries:[...buffers,{buffer:tally},...old.views,view,old.wishes,passes.nearest,lookView(),firstView('panes','rgba16float')]
         .map((resource,binding)=>({binding,resource}))})
       f.recall=group(passes.recall,[...buffers,...old.views,passes.cubic,view,{buffer:null},lookView(),firstView('marks','r8unorm')])
     }else f.incident=sun&&slotGroup(passes.incident,{0:buffers[0],5:passes.cubic,6:view,8:lookView(),12:sun,
       10:firstView('points','rgba16float'),11:firstView('witness','rgba16float')})
   }
   return f
 }
 // Compiled in the background. Until it is ready, and on a device without
 // storage in the vertex stage, frames remember surfaces from traced points.
 let streetModules
 function stageModules(){
   return streetModules??=shader('sight').then(async source=>{
     const code=streetSources(source)
     const material=checkedShader(d,'sight',code.paint)
     const pass=name=>code[name]?checkedShader(d,'sight-'+name,code[name]):material
     const [shapes,volume,sky,paint]=await Promise.all([pass('shapes'),pass('volume'),pass('sky'),material])
     return {shapes,volume,sky,paint}
   })
 }
 let sight,sightReady,first=null,spare
 function sightPasses(){
   return sight??=(async()=>{
     const stages=await stageModules(),{shapes:module,sky}=stages
     const visibility=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT
     // The parameters are bound twice: whole as storage, the fixed ones as uniform.
     const inputs=(slots,visibility)=>[...slots.map(binding=>({binding,visibility,buffer:{type:'read-only-storage'}})),{binding:8,visibility,buffer:{}}]
     const glass={binding:14,visibility,buffer:{}}
     const changing={binding:28,visibility:GPUShaderStage.VERTEX,buffer:{type:'read-only-storage'}}
     const layout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15],visibility),changing,glass]})
     const shared=d.createPipelineLayout({bindGroupLayouts:[layout]}),all=GPUColorWrite.ALL
     const vaultLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4],GPUShaderStage.FRAGMENT),glass]}),vaults=d.createPipelineLayout({bindGroupLayouts:[vaultLayout]})
     const vault=(entryPoint,...formats)=>d.createRenderPipelineAsync({label:'Lumen · sight / '+entryPoint,layout:vaults,
       vertex:{module:sky,entryPoint:'screen'},fragment:{module:sky,entryPoint,targets:formats.map(format=>({format}))}})
     const canvasLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15],GPUShaderStage.FRAGMENT),
       {binding:9,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:10,visibility:GPUShaderStage.FRAGMENT,sampler:{}},
       {binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'uint'}},
       {binding:6,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:7,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}},glass,
       {binding:11,visibility:GPUShaderStage.FRAGMENT,buffer:{}},
       {binding:12,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'uint',viewDimension:'2d-array'}},
       {binding:13,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'non-filtering'}},
       {binding:16,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'unfilterable-float'}},
       {binding:25,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:'3d'}},
       ...[17,18,19,20,21,29].map(binding=>({binding,visibility:GPUShaderStage.FRAGMENT,texture:{}}))]})
     const paneLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15],visibility),glass,
       {binding:25,visibility:GPUShaderStage.FRAGMENT,texture:{viewDimension:'3d'}},
       {binding:6,visibility:GPUShaderStage.FRAGMENT,texture:{}},{binding:10,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]})
     // What the panes mirror adds up, what they let through multiplies.
     const pane=d.createRenderPipelineAsync({label:'Lumen · sight / glaze',layout:d.createPipelineLayout({bindGroupLayouts:[paneLayout]}),
       vertex:{module:sky,entryPoint:'sheet'},primitive:{topology:'triangle-strip',cullMode:'front'},
       fragment:{module:sky,entryPoint:'glaze',targets:[{format:'rgba16float',blend:{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'src-alpha'}}}]},
       depthStencil:{format:'depth32float',depthWriteEnabled:false,depthCompare:'greater'}})
     const filmLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15],visibility),glass,
       ...[6,7,23,24].map(binding=>({binding,visibility:GPUShaderStage.FRAGMENT,texture:{}})),
       {binding:10,visibility:GPUShaderStage.FRAGMENT,sampler:{}}]})
     const sheetFilm=d.createRenderPipelineAsync({label:'Lumen · sight / waterFilm',layout:d.createPipelineLayout({bindGroupLayouts:[filmLayout]}),
       vertex:{module,entryPoint:'curtain'},
       fragment:{module,entryPoint:'waterFilm',targets:[{format:'rgba16float'}]},
       depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}})
     const castLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15],visibility),changing,{binding:11,visibility,buffer:{}},glass]})
     const casting=d.createPipelineLayout({bindGroupLayouts:[castLayout]})
     const caster=(vertex,fragment,topology,constants={},module=fragment==='blockerSolid'?stages.volume:stages.shapes)=>d.createRenderPipelineAsync({label:'Lumen · sight / '+fragment,layout:casting,
       vertex:{module,entryPoint:vertex,constants},primitive:{topology},fragment:{module,entryPoint:fragment,targets:[{format:'r32uint'}]},
       depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}})
     const make=(vertex,fragment,topology,cullMode,depth={},constants={},masks=[all,0],layout=shared,
       module=fragment==='solid'||fragment==='grove'?stages.volume:stages.shapes)=>d.createRenderPipelineAsync({
       label:'Lumen · sight / '+fragment,layout,vertex:{module,entryPoint:vertex,constants},primitive:{topology,cullMode},
       fragment:{module,entryPoint:fragment,targets:[{format:'r32uint',writeMask:masks[0]},{format:'r8unorm',writeMask:masks[1]},{format:'rg8unorm',writeMask:masks[0]}]},
       depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater',...depth}})
     const canvas=d.createPipelineLayout({bindGroupLayouts:[canvasLayout]})
     // level: the depth of the pixels that belong to a painter. sorted() leaves it there.
     const painter=(entryPoint,level=0,constants={},sorting=false,module=entryPoint==='paint'?stages.paint:sky)=>d.createRenderPipelineAsync({label:'Lumen · sight / '+entryPoint,layout:canvas,
       vertex:{module,entryPoint:'screen',constants:{level}},fragment:{module,entryPoint,constants,targets:['rgba16float','rgb10a2unorm','rgba16float','rgba16float'].map(format=>({format,writeMask:sorting?0:all}))},
       depthStencil:{format:'depth32float',depthWriteEnabled:sorting,depthCompare:sorting?'always':'equal'}})
     const riverLayout=d.createBindGroupLayout({entries:[...inputs([0,1,2,4,15,27],visibility),changing,glass,
       {binding:10,visibility:GPUShaderStage.FRAGMENT,sampler:{}},{binding:22,visibility:GPUShaderStage.FRAGMENT,texture:{}}]})
     const river=d.createPipelineLayout({bindGroupLayouts:[riverLayout]})
     spare={lake:async()=>{
       const module=await checkedShader(d,'lake',await shader('lake'))
       return d.createRenderPipelineAsync({label:'Lumen · lake / gather',layout:'auto',vertex:{module,entryPoint:'screen'},
         fragment:{module,entryPoint:'gather',targets:[{format:'rgba16float'}]}})
     },flank:async()=>{
       const [shape,shine,block,focus,under,thin,waterDepth]=await Promise.all([
         ...basinPasses(d,module,shared,!lean),...submergedPasses(d,module,river),
         make('waterFace','waterDepth','triangle-list','none',{depthCompare:'always'},{},[all,0],river)])
       return {shape,shine,block,focus,under,thin,waterDepth}
     },
       // In either channel cover accumulates as 1 - product(1 - cover).
       meadowLight:()=>d.createRenderPipelineAsync({label:'Lumen · sight / meadowCover',layout:shared,
         vertex:{module,entryPoint:'meadowSun'},primitive:{topology:'triangle-strip'},
         fragment:{module,entryPoint:'meadowCover',targets:[{format:'rg8unorm',
           blend:{color:{srcFactor:'one',dstFactor:'one-minus-src'},alpha:{}}}]}}),
       meadow:()=>make('meadowStrip','meadowFace','triangle-strip','none'),
       outlineCover:()=>d.createRenderPipelineAsync({label:'Lumen · sight / outlineCover',layout:shared,
         primitive:{topology:'triangle-strip'},multisample:{count:4},
         vertex:{module,entryPoint:'outlineSample'},fragment:{module,entryPoint:'outlineCover',targets:[{format:'r8unorm'}]}}),
       frond:()=>d.createRenderPipelineAsync({label:'Lumen · sight / frond',layout:shared,
         vertex:{module,entryPoint:'frondAt'},fragment:{module,entryPoint:'frond',targets:[{format:'rgba8unorm',
           blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]}}),
       grove:()=>make('outline','grove','triangle-strip','back',{},{rounded:1}),
       sorted:()=>painter('sorted',0,{},true),water:()=>painter('paint',.75,{basin:1}),named:()=>painter('paint',1,{named:1}),globe:()=>painter('globe',.5),
       layers:()=>Promise.all([vault('layers','rgba16float','rgba16float','rg16float'),vault('fore','rgba16float')])}
     // The far faces of a bounding box remain when the eye is inside it.
     const mean=d.createRenderPipelineAsync({label:'Lumen · sight / reflectedMean',layout:'auto',
       vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'reflectedMean',targets:[{format:'rgb10a2unorm'}]}})
     const paving=d.createRenderPipelineAsync({label:'Lumen · sight / pavement',layout:'auto',
       vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'pavement',targets:[{format:'rgba8unorm'}]}})
     const [waterFilm,reflections,pavement,paint,clouds,glaze,blocks,flats,solids,...pipes]=await Promise.all([sheetFilm,mean,paving,painter('paint'),vault('clouds','rgba16float'),pane,
       caster('eclipse','blocker','triangle-strip',{rounded:0}),caster('eclipseFlat','blocker','triangle-list'),
       caster('eclipse','blockerSolid','triangle-strip',{rounded:1}),
       make('screen','world','triangle-list','none',{depthCompare:'always'}),
       make('outline','face','triangle-strip','front',{},{rounded:0}),
       make('triangle','facet','triangle-list','none'),
       make('outline','solid','triangle-strip','back',{},{rounded:1}),
       make('veil','mark','triangle-strip','none',{depthWriteEnabled:false},{},[0,all])])
     return sightReady={layout,pipes,waterFilm,filmLayout,riverLayout,canvasLayout,paint,pavement,vaultLayout,clouds,paneLayout,glaze,castLayout,casters:[[blocks,14],[flats,3],[solids,14]],
       reflections,smooth:d.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'}),plain:d.createSampler()}
   })().catch(error=>{console.warn('First surfaces are left to the rays',error);return null})
 }
 // Solids that name a substance have a painter of their own, and so has the planet
 // around a place (optics/sight.wgsl). Each is compiled once a scene needs it.
 const extras={},extraPipes={}
 function extra(name){
   sightPasses()
   return extras[name]??=stageModules().then(()=>spare[name]()).then(pipe=>extraPipes[name]=pipe)
     .catch(error=>{console.warn(`The painter ${name} is left to the rays`,error);return null})
 }
 const naming=new WeakMap()
 function namesAny(world,moving){
   const still=world.source||world
   if(!naming.has(still))naming.set(still,named(still))
   return naming.get(still)||named(moving)
 }
 // Who gives every pixel its look, in this order. A painter that is alone finds its
 // own depth everywhere. From above, the clouds and the air before the ground are laid
 // over it.
 function coatsOf(world,moving,params){
   const planet=params[1800]===12&&!params[54]
   if(bare(params))return ['globe']
   const names=namesAny(world,moving),water=params[1]===6&&hasBasin(world)
   const coats=[...(planet||names||water?['sorted']:[]),'paint',...(planet?['globe']:[]),...(water?['water']:[]),...(names?['named']:[])]
   if(moving?.[0]&&params[2167]>0)coats.push('flank')
   return planet&&viewer(params)[1]>700?[...coats,'layers']:coats
 }
 // Until the painter of the substances is compiled, the common one stands in for it.
 const needed=names=>names.filter(name=>name!=='paint'&&name!=='named'&&name!=='water')
 // null: something is not ready yet.
 function paintWith(world,moving,params){
   const names=coatsOf(world,moving,params),pipe=name=>extraPipes[name]||sightReady.paint
   sightPasses()
   names.filter(name=>name!=='paint').forEach(extra)
   if(!lean&&tier!=='compact'&&names.includes('flank'))extra('lake')
   if(!sightReady||!needed(names).every(name=>extraPipes[name]))return null
   const water=names.includes('water')&&!!extraPipes.water
   if(!water&&names.includes('water'))names.splice(names.indexOf('water'),1)
   return {water,lastly:extraPipes.named?-1:names.indexOf('named'),coats:names.filter(name=>name!=='layers'&&name!=='flank').map(pipe),flank:names.includes('flank')?extraPipes.flank:null,start:names[0]==='globe'?.5:0,layers:names.includes('layers')?extraPipes.layers:null}
 }
 // The city as the sun sees it. What stands still is drawn again only when
 // the sun, the city or the middle of a layer has moved.
 const castSize=tier==='compact'?1024:2048
 let casts=null
 function sunView(cmd,tree,moving,params,glass,firstPass){
   // Without a solid nothing throws a shadow.
   const high=(params[4]>0||params[2206]>0)&&tree[0]>0
   if(!casts||high&&casts.size===1){
     dropCasts()
     const size=high?castSize:1,usage=GPUTextureUsage.RENDER_ATTACHMENT
     const map=sheet({label:'Lumen · casters',size:[size,size,6],format:'r32uint',usage:usage|GPUTextureUsage.TEXTURE_BINDING})
     const light=sheet({label:'Lumen · reflected sunlight',size:[96,32],format:'rgba8unorm',usage:usage|GPUTextureUsage.TEXTURE_BINDING})
     casts={size,map,light,returning:light.createView(),view:map.createView({dimension:'2d-array'}),data:new Float32Array(castWords),keys:[],
       depth:high?sheet({label:'Lumen · caster depth',size:[size,size],format:'depth32float',usage:onePass}):null,
       layers:[0,1,2,3,4,5].map(baseArrayLayer=>map.createView({dimension:'2d',baseArrayLayer,arrayLayerCount:1})),
       store:d.createBuffer({label:'Lumen · sun',size:4*castWords,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}
   }
   const previous=casts.keys[6]
   const redrawn=high?placeCasters(casts,params,tree,moving,boxes[0],found):(casts.data.fill(0),casts.keys.length=0,[])
   const changed=casts.data[34]>0&&previous!==casts.keys[6]
   Q.writeBuffer(casts.store,0,casts.data,0,changed?castWords:36)
   if(!redrawn.length)return
   // Every layer draws what can lie in it, with the softest edge around that.
   const still=redrawn.filter(layer=>layer!==3),axes=[0,4].map(i=>[...casts.data.subarray(i,i+3)]),parts=[]
   casts.list=listed(casts.list,still.length*tree[0])
   let end=0
   for(const layer of still){
     const [x,y,scale]=casts.data.subarray(8+4*layer,11+4*layer),half=1/scale
     const nodes=layer===2?null:found(tree[0]),n=nodes?within(tree,axes,[x,y],half*(1+4/casts.size)+2.1,nodes):tree[0]
     parts[layer]=sorted(tree,casts.list.nodes,{nodes,n,at:end});end=parts[layer].at(-1)
   }
   if(end)Q.writeBuffer(casts.list.store,0,casts.list.nodes,0,end)
   const group=d.createBindGroup({layout:sightReady.castLayout,entries:[...[0,1,2,4].map(binding=>({binding,resource:{buffer:boxes[binding]}})),{binding:8,resource:{buffer:boxes[2],size:sightWords}},{binding:11,resource:{buffer:casts.store}},{binding:15,resource:{buffer:casts.list.store}},{binding:28,resource:{buffer:motionList.store}},{binding:14,resource:{buffer:glass}}]})
   for(const layer of redrawn){
     const pass=cmd.beginRenderPass({label:'Lumen · sun',timestampWrites:firstPass?.(),colorAttachments:[attachment(casts.layers[layer])],
       depthStencilAttachment:{view:casts.depth.createView(),depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}})
     pass.setBindGroup(0,group)
     sightReady.casters.slice(0,layer===4?1:3).forEach(([pipe,corners],i)=>{
       const [from,to]=(layer===3?motionList.starts:parts[layer]).slice(i,i+2)
       if(to>from){pass.setPipeline(pipe);pass.draw(corners,to-from,0,layer*0x2000000+from)}
     })
     pass.end()
   }
 }
 // What only a district needs: its shadows and the list for its mirror.
 function dropSun(){dropCasts();for(const list of [ahead,solids,behind,sheets,motionList])drop(list?.store);ahead=solids=behind=sheets=motionList=null}
 function dropCasts(){
   if(casts){
     drop(casts.list?.store)
     for(const t of [casts.map,casts.light,casts.depth,casts.store])t?.destroy()
   }
   casts=null
 }
 // The first surfaces at w x h points of the output, and what they look like.
 function sightView(label,w,h){
   const usage=GPUTextureUsage.RENDER_ATTACHMENT
   // Only the camera consumes fine edges, cover and lighting metadata.
   // Mirrors can clear these fields and discard them on the same tile.
   const reflected=label!=='first'
   const layer=(name,format,size=[w,h],mipLevelCount=1)=>{
     const scratch=reflected&&(name==='cover'||name==='border'||name==='witness'||
       name==='points'&&label!=='mirrored')
     return sheet({label:'Lumen · '+label+' '+name,size,format,mipLevelCount,
       usage:scratch?onePass:usage|GPUTextureUsage.TEXTURE_BINDING})
   }
   const levels=label==='mirrored'?Math.min(7,1+Math.floor(Math.log2(Math.max(w,h)))):1
   const look=layer('look','rgb10a2unorm',[w,h],levels)
   const scale=Array.from({length:levels},(_,baseMipLevel)=>look.createView({baseMipLevel,mipLevelCount:1}))
   return {w,h,nodes:layer('node','r32uint'),marks:layer('cover','r8unorm'),
     guide:layer('surface','rgba16float'),look,scale,borders:layer('border','rg8unorm'),points:layer('points','rgba16float'),witness:layer('witness','rgba16float'),
     clouds:layer('clouds','rgba16float',[Math.ceil(w/4),Math.ceil(h/4)]),
     depth:sheet({size:[w,h],format:'depth32float',usage:reflected?onePass:usage}),
     glass:d.createBuffer({label:'Lumen · '+label,size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}
 }
 function dropView(view){
   drop(view?.patches);drop(view?.units);view?.lake?.twin.destroy()
   if(view)for(const part of ['nodes','marks','guide','look','borders','points','witness','clouds','fore','haze','rest','depth','glass','panes','immersed','bedDepth','flux','lawn'])view[part]?.destroy()
 }
 // Rough paving and glass use half the grid along both axes.
 const paneScale=2
 // The solids in front of the eye by their nodes in its own tree, those behind
 // the ground's mirror and behind that of a pane, and the panes, by their nodes
 // in the full tree.
 let motionList=null,ahead=null,solids=null,behind=null,sheets=null,sheen=null
 // Nodes on their way from a search to a list.
 let hits=new Uint32Array(0)
 const found=n=>hits.length<n?hits=new Uint32Array(n):hits
 function listed(list,n){
   n=Math.max(4,n)
   if(list?.nodes.length>=n)return list
   drop(list?.store)
   return {nodes:new Uint32Array(n),store:buffer(4*n)}
 }
 // Keep the same order within each shape. The camera, the two possible
 // reflections and the sun all consume these indices before the next pose.
 // Bit 24 still selects the moving tree, even in a shadow layer.
 function listMotion(moving,outline,level){
   const n=moving?.[0]||0
   const space=level==null?n:submergedWords(moving)
   motionList=listed(motionList,Math.ceil(space/1024)*1024)
   const list=motionList
   list.scratch??=new Uint8Array(list.nodes.length)
   const starts=n?sorted(moving,list.nodes,{scratch:list.scratch}):[0,0,0,0,0]
   list.eyes=outline&&n?bodyList(moving,list.nodes,starts):-1
   let end=starts[4]+Math.max(0,list.eyes)
   if(level!=null){
     list.water=submergedLists(moving,list.nodes,starts,end,level)
     end+=list.water.count+list.water.thin
   }
   if(end)Q.writeBuffer(list.store,0,list.nodes,0,end)
   list.starts=starts.map(k=>0x1000000+k)
 }
 // A wave changes the address at which the water sees a tree. Reuse
 // the reflected tree before sampling it through that moving wave.
 // The reflected paint pass normally discards both spare outputs.
 // Keep one as this frame's destination and reserve just one twin.
 function lakeViews(image,active,base,spacing){
   let pair=image?.lake
   if(pair&&(!active||pair.base!==base||pair.spacing!==spacing)){
     pair.twin.destroy()
     image.lake=pair=null
   }
   if(!active)return null
   if(!pair){
     const twin=sheet({label:'Lumen · reflected shore',size:[image.w,image.h],format:'rgba16float',
       usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
     const views=[image.points,twin].map(t=>t.createView())
     // The new twin reads as zero, an invalid previous depth.
     pair=image.lake={base,spacing,twin,at:1,views}
   }
   pair.at^=1
   return pair
 }
 function gatherLake(cmd,pass,pair,shows){
   const {width,height}=pair.twin
   const x=Math.max(0,Math.floor(shows[0]-2)),y=Math.max(0,Math.floor(shows[1]-2))
   const w=Math.min(width,Math.ceil(shows[2]+2))-x,h=Math.min(height,Math.ceil(shows[3]+2))-y
   draw(cmd,pass,pair.groups[pair.at],[attachment(pair.views[pair.at])],undefined,
     p=>p.setScissorRect(x,y,Math.max(0,w),Math.max(0,h)))
 }
 function look(cmd,w,h,world,moving,params,firstPass,mirroring,{coats,start,layers,lastly,flank},finished,horizon,reflection){
   if(first?.w!==w||first.h!==h){dropSight();first=sightView('first',w,h)}
   // Reserve the largest reflected image for this grid. A change
   // in frame time adjusts the viewport without replacing textures.
   const density=flank?waterScale(tier,w,h):2
   const mirrorScale=Math.max(density,reflection)
   const mirrored=(label,scale)=>sightView(label,Math.ceil(w/scale),Math.ceil(h/scale))
   // A district with moving water can replace an ordinary street
   // at the same grid size. Only the reflected view needs to change.
   if(first.image&&first.mirrorCapacity!==density){dropView(first.image);first.image=null}
   if(mirroring){
     first.image??=mirrored('mirrored',density)
     first.mirrorCapacity=density
   }
   const base=world.source||world,image=mirroring?first.image:null
   const ground=mirrorPlane(base,params),seen=image&&mirrorPart(params,base,mirrorView(params,ground))
   // Panes are drawn over the picture. The plane with the most glass in view
   // shows a mirror image, the others only the light of the sky.
    const still=holdsPanes(base)
    const {nodes,plane}=still?panesInView(params,base,sheen):{nodes:[],plane:null}
    const films=[]
    if(params[1019]&1024)movingPanes(moving,nodes,films)
    const panes=nodes.length+films.length
    if(still||panes){
      sheets=listed(sheets,panes);sheets.nodes.set(nodes);sheets.nodes.set(films,nodes.length)
      if(panes)Q.writeBuffer(sheets.store,0,sheets.nodes,0,panes)
    }
    const glazed=still||nodes.length>0
   if(glazed){
     first.panes??=sheet({label:'Lumen · panes',size:[w,h],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
      sheen=plane
     if(plane)first.room??=mirrored('room',paneScale)
    }else if(first.panes){
      first.panes.destroy();first.panes=null
      if(first.views)first.views.panes=null
    }
    // From above there are clouds and air before all of it.
   const grain=cloudGrain(params)
   for(const [part,k,format] of [['fore',grain,'rgba16float'],['haze',4,'rgba16float'],['rest',4,'rg16float']]){
     const size=[w,h].map(n=>Math.ceil(n/k)),old=first[part]
     if(old&&(!layers||old.width!==size[0]||old.height!==size[1])){old.destroy();first[part]=null;if(first.views)first.views[part]=null}
     if(layers)first[part]??=sheet({label:'Lumen · first '+part,size,format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   }
   const room=plane&&first.room,opposite=room&&mirrorView(params,plane)
   const level=[0,1,0,ground.offset],set=(view,...values)=>{const v=new Float32Array(20);v.set(values.flat());Q.writeBuffer(view.glass,0,v)}
   // Left and right are swapped in a mirror. The image holds nothing beside its part.
   const swapped=([left,top,right,bottom])=>[w-right,top,w-left,bottom],shows=seen?swapped(seen.part).map((v,i)=>v/mirrorScale+(i<2?.5:-.5)):[0,0,0,0]
   const [cells,resolution]=basinGrid(tier)
   set(first,1,ground.step,1,seen?mirrorScale:0,level,opposite?[...plane.normal,plane.offset]:[0,0,0,0],paneScale,grain,cells,resolution,shows)
   listMotion(moving,flank&&params[1]===6&&(params[1019]&1024)&&params[1083]&&params[1106]<.8,flank?params[2159]:null)
   sunView(cmd,base,moving,params,first.glass,firstPass)
   const tree=world.traversal||(base[2]?base.subarray(base[2]):base)
   ahead=listed(ahead,tree[0]+patchWords)
   // The order of the view changes when the eye has moved by a few steps.
   const shore=flank&&params[2159]>=0?params[2159]:null
   const eye=viewer(params)
   // A split tree has already been culled by the optical camera.
   // For tiny packets the existing sorted list fits in a few KiB.
   const cone=params[1]===6&&tree===base&&tree[0]>=1024?cameraCone(params,eye,ahead.cone):null
   if(ahead.of!==base||ahead.tree!==world.traversal||ahead.shore!==shore||ahead.cone!==cone){
     const nodes=cone?found(tree[0]):null,n=cone?cameraSolids(tree,cone,nodes):tree[0]
     const starts=sorted(tree,ahead.nodes,{solids:base,grove:true,nodes,n})
     Object.assign(ahead,{of:base,tree:world.traversal,starts,cone,shore})
     ahead.lake=shore==null?null:waterLists(tree,base,ahead.nodes,starts,shore)
     ahead.reeds=ahead.lake?reedList(tree,base,ahead,eye,ahead.nodes.length-patchWords):0
     if(starts.at(-1))Q.writeBuffer(ahead.store,0,ahead.nodes,0,starts.at(-1)+ahead.reeds)
   }
   const grass=nearGrass(ahead,tree,base,params,eye,tier==='desktop')
   if(grass){
     if(!extras.meadow)extra('meadow')
     if(!extras.meadowLight)extra('meadowLight')
     const from=ahead.nodes.length-1-2*grass
     Q.writeBuffer(ahead.store,4*from,ahead.nodes,from,2*grass+1)
   }
   if(image)solids=listed(solids,base[0])
   if(room)behind=listed(behind,base[0])
   // At night the wave table still clips submerged surfaces. The
   // extra irradiance grid is used only by the daytime area pass.
   if(flank?.focus&&params[4]>0)first.units??=buffer(fluxBytes(resolution))
   else if(first.units){drop(first.units);first.units=null}
   if(flank){
     const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
     const [bw,bh]=bottomGrid(tier,w,h,params,reflection)
     if(first.immersed?.width!==bw||first.immersed.height!==bh){
       releaseBottom()
       first.immersed=sheet({label:'Lumen · submerged surfaces',size:[bw,bh],format:'rgba16float',usage})
       if(bw!==w||bh!==h)first.bedDepth=sheet({label:'Lumen · submerged depth',size:[bw,bh],format:'depth32float',usage:onePass})
     }
     first.patches??=buffer(sunBytes(cells))
     first.flux??=sheet({label:'Lumen · submerged light',size:[resolution,resolution],format:'rgba16float',usage})
   }else if(first.immersed){
     drop(first.patches);first.patches=first.daylight=null
     releaseBottom();first.flux.destroy();first.flux=first.river=null
   }
   const side=tier==='desktop'?1024:512
   const lawn=grass&&extraPipes.meadow&&extraPipes.meadowLight?(first.lawn??=sheet({label:'Lumen · grass light',
     size:[side,side],format:'rg8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})):null
   const lake=lakeViews(first.image,seen&&flank&&extraPipes.lake&&params[1]===6&&
     (params[1019]&1056)===1056&&params[2168]===0&&params[1083]>0&&params[1106]<.85&&
     reflection<2&&!wetStreets(params),base,mirrorScale)
   const key=[lake,lawn,...boxes,casts,image,ahead,solids,room,behind,motionList,first.panes,sheets,!!films.length,layers,first.fore,first.immersed,first.units,horizon]
   if(first.key?.some((b,i)=>b!==key[i])??true){
     first.key=key
     const input=(binding,resource)=>({binding,resource}),store=slots=>[...slots.map(i=>input(i,{buffer:boxes[i]})),input(8,{buffer:boxes[2],size:sightWords})]
     const nothing=format=>(plain[format]??=sheet({size:[1,1],format,usage:GPUTextureUsage.TEXTURE_BINDING})).createView()
     for(const view of [image,room,first])if(view){
       const glass=input(14,{buffer:view.glass}),shown=view===first&&image,list=view===first?ahead:view===room?behind:solids
       view.group=d.createBindGroup({layout:sightReady.layout,entries:[...store([0,1,2,4]),glass,input(15,{buffer:list.store}),input(28,{buffer:motionList.store})]})
       view.sky=d.createBindGroup({layout:sightReady.vaultLayout,entries:[...store([0,1,2,4]),glass]})
       const canvas=reflection=>d.createBindGroup({layout:sightReady.canvasLayout,entries:[...store([0,1,2,4]),input(15,{buffer:list.store}),glass,input(5,view.nodes.createView()),input(20,casts.returning),
         input(25,horizon??sky.open()),
         input(29,view===first&&lawn?lawn.createView():nothing('rg8unorm')),
         input(21,view===first&&flank?first.immersed.createView():nothing('rgba16float')),
         input(6,reflection??(shown?shown.look.createView():nothing('rgb10a2unorm'))),input(7,shown?shown.guide.createView():nothing('rgba16float')),
         input(9,view.clouds.createView()),input(10,sightReady.smooth),input(11,{buffer:casts.store}),input(12,casts.view),input(13,sightReady.plain),
         input(16,view===first&&glazed?first.panes.createView():nothing('rgba16float')),
         ...['fore','haze','rest'].map((part,i)=>input(17+i,view===first&&layers?first[part].createView():nothing(part==='rest'?'rg16float':'rgba16float')))]})
       if(view===first&&lake){
         lake.groups=lake.views.map((_,i)=>slotGroup(extraPipes.lake,{0:{buffer:boxes[2]},1:{buffer:first.glass},
           2:image.scale[0],3:image.guide.createView(),4:lake.views[i^1],5:sightReady.smooth,6:image.nodes.createView()}))
         lake.canvases=lake.views.map(canvas)
         view.canvas=null
       }else view.canvas=canvas()
     }
     if(flank)first.daylight=lightGroups(d,flank,boxes[2],{buffer:boxes[2],size:sightWords},first.glass,first.patches,first.units)
     if(flank)first.river=d.createBindGroup({layout:sightReady.riverLayout,entries:[...store([0,1,2,4]),input(14,{buffer:first.glass}),
       input(15,{buffer:ahead.store}),input(27,{buffer:first.patches}),input(28,{buffer:motionList.store}),
       input(10,sightReady.smooth),input(22,first.flux.createView())]})
     first.paving=slotGroup(sightReady.pavement,{0:{buffer:boxes[0]},1:{buffer:boxes[1]},2:{buffer:boxes[2]},
       8:{buffer:boxes[2],size:sightWords},11:{buffer:casts.store},12:casts.view})
     if(films.length)first.curtain=d.createBindGroup({layout:sightReady.filmLayout,entries:[
       ...store([0,1,2,4]),input(14,{buffer:first.glass}),input(15,{buffer:sheets.store}),
       input(6,image?image.look.createView():nothing('rgb10a2unorm')),input(7,image?image.guide.createView():nothing('rgba16float')),
       input(10,sightReady.smooth),input(23,first.look.createView()),input(24,first.guide.createView())]})
     else first.curtain=null
     if(glazed)first.sheets=d.createBindGroup({layout:sightReady.paneLayout,entries:[...store([0,1,2,4]),input(14,{buffer:first.glass}),input(15,{buffer:sheets.store}),
       input(25,horizon??sky.open()),input(6,room?room.look.createView():nothing('rgb10a2unorm')),input(10,sightReady.smooth)]})
   }
   if(lawn){
     const pass=cmd.beginRenderPass({label:'Lumen · grass light',colorAttachments:[attachment(lawn.createView())]})
     pass.setBindGroup(0,first.group);pass.setPipeline(extraPipes.meadowLight)
     pass.draw(4,grass*64)
     if(params[4]>.049||params[2206]>0){
       const split=ahead.middle
       if(split)pass.draw(14,split*512,6*64)
       if(grass>split)pass.draw(8,(grass-split)*512,3*64,split*512)
     }
     pass.end()
   }
   // At most three texels per visible body. All views and mirrors in
   // this frame use the same incoming light, even outside the camera.
   const field=params[groundLightAt],subjects=field&&params[field+1024]
   if(subjects&&params[1019]&1024&&params[4]>0&&casts.data[18]>0)
     draw(cmd,sightReady.pavement,first.paving,[attachment(casts.returning)],firstPass?.(),
       pass=>pass.setScissorRect(0,0,96,Math.ceil(subjects/32)))
   // Sum light at three depths. Alpha holds the nearest occluder. The
   // dry view clears its depth again after this second projection.
   if(flank){
     const {shape,focus,under,thin}=flank
     {
       const pass=cmd.beginComputePass({label:'Lumen · incident wave surface',timestampWrites:firstPass?.()})
       shapeSun(pass,cells,shape,first.daylight.shape);pass.end()
     }
     if(first.units)depositSun(cmd,cells,first.units,focus,first.daylight.focus)
     const light=cmd.beginRenderPass({label:'Lumen · riverbed light',timestampWrites:firstPass?.(),colorAttachments:[attachment(first.flux.createView())]})
     if(params[4]>0)illuminate(light,cells,motionList.water,flank,first.daylight.shine,first.group)
     light.end()
     const pass=cmd.beginRenderPass({label:'Lumen · underwater',colorAttachments:[attachment(first.immersed.createView())],
       depthStencilAttachment:{view:(first.bedDepth||first.depth).createView(),depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}})
     immerse(pass,motionList.water,under,thin,first.river);pass.end()
   }
   const [backdrop,...pipes]=sightReady.pipes,waterDepth=flank?.waterDepth
   const paint=(view,starts,clip)=>{
     const depth=view.depth.createView(),glass=!clip&&glazed
     const fresh={view:depth,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}
     const pass=cmd.beginRenderPass({label:'Lumen · '+(clip?'mirrored':'first')+' solids',colorAttachments:
       [view.nodes,view.marks,view.borders].map((t,i)=>({...attachment(t.createView()),storeOp:clip&&i?'discard':'store'})),
       depthStencilAttachment:{...fresh,depthStoreOp:glass?'store':'discard'},timestampWrites:firstPass?.()})
     clip?.(pass,1)
     pass.setBindGroup(0,view.group)
     pass.setPipeline(backdrop);pass.draw(3)
     let skip=0
     if(!clip&&ahead.lake){
       // A trough can lie below the level lawn under the water.
       // Cover it first. A hill or any object with actual relief
       // competes for visibility against the moving surface itself.
       const [from,land,lake]=ahead.lake
       if(land){pass.setPipeline(pipes[1]);pass.draw(3,land,0,from)}
       pass.setBindGroup(0,first.river);pass.setPipeline(waterDepth)
       pass.draw(3,lake,0,from+land)
       pass.setBindGroup(0,view.group)
       skip=land+lake
     }
     pipes.slice(0,clip?3:4).forEach((pipe,i)=>{
       if(i===2&&starts[5]>starts[4]){
         // While the smaller pipeline compiles, the ordinary solid
         // pass covers precisely the same trees, including in mirrors.
         if(!extras.grove)extra('grove')
         pass.setPipeline(extraPipes.grove||pipe)
         pass.draw(14,starts[5]-starts[4],0,starts[4])
       }
       pass.setPipeline(pipe)
       for(const list of [starts,motionList.starts]){
         const from=list[i]+(i===1&&list===starts?skip:0),n=list[i+1]-from
         if(n)pass.draw(i===1?3:14,n,0,from)
       }
     })
     if(!clip&&params[1084])pass.draw(14,Math.floor(params[1090]/2)+1,0,0x2000000)
     if(!clip&&grass&&extraPipes.meadow){
       pass.setPipeline(extraPipes.meadow)
       // Encode the interval count in firstVertex. One pipeline
       // and one address space for three resolutions.
       const {near,middle}=ahead
       if(near)pass.draw(26,near*512,12*64)
       if(middle>near)pass.draw(14,(middle-near)*512,6*64,near*512)
       if(grass>middle)pass.draw(8,(grass-middle)*512,3*64,middle*512)
     }
     pass.end()
     if(!clip&&layers){
       draw(cmd,layers[0],view.sky,['clouds','haze','rest'].map(part=>attachment(view[part].createView())))
       draw(cmd,layers[1],view.sky,[attachment(view.fore.createView())])
     }else draw(cmd,sightReady.clouds,view.sky,[attachment(view.clouds.createView())],undefined,clip&&(pass=>clip(pass,4)))
     if(glass){
       const pass=cmd.beginRenderPass({label:'Lumen · panes',colorAttachments:[{...attachment(first.panes.createView()),clearValue:[0,0,0,1]}],depthStencilAttachment:{view:depth,depthReadOnly:true}})
       if(nodes.length){pass.setPipeline(sightReady.glaze);pass.setBindGroup(0,first.sheets);pass.draw(14,nodes.length)}
       pass.end()
     }
     // From here on the depth says whose pixel it is, see paintWith().
     // Develop overwrites points and witness after the incident pass
     // has consumed them. A reflection or a path exposure needs neither.
     const keep=!clip&&params[1]===6&&(params[1019]&1024)!==0&&params[2168]===0
     const film=keep&&films.length
     const points=view===image&&lake?lake.views[lake.at]:view.points.createView()
     const fields=[points,view.witness.createView()].map(t=>({...attachment(t),storeOp:keep?'store':'discard'}))
     const canvas=cmd.beginRenderPass({colorAttachments:[attachment(view.guide.createView()),attachment(view.scale[0]),...fields],
       depthStencilAttachment:{...fresh,depthClearValue:start},timestampWrites:clip||film?undefined:finished})
     clip?.(canvas,1)
     canvas.setBindGroup(0,view===first&&lake?lake.canvases[lake.at]:view.canvas)
     coats.forEach((coat,i)=>{
       // The one that stands in finds its pixels at the depth of the other.
       if(i===lastly)canvas.setViewport(0,0,view.look.width,view.look.height,1,1)
       canvas.setPipeline(coat);canvas.draw(3)
     })
     canvas.end()
     if(film){
       // Only the nearest film modifies the light at a pixel. Keep the
       // background depth and colour readable until refraction is done.
       const pass=cmd.beginRenderPass({label:'Lumen · water film',
         colorAttachments:[{view:view.points.createView(),loadOp:'load',storeOp:'store'}],depthStencilAttachment:fresh,timestampWrites:finished})
       pass.setPipeline(sightReady.waterFilm);pass.setBindGroup(0,first.curtain)
       pass.draw(3,films.length,0,nodes.length);pass.end()
     }
   }
   // One more view, for the eye behind a mirror. Only the part that something
   // shows is drawn: what lies between two columns and two rows.
   const reflect=(view,eye,list,[left,top,right,bottom],scale)=>{
     const nodes=found(base[0]),n=mirroredSolids(base,eye,nodes),starts=sorted(base,list.nodes,{nodes,n,grove:true,marks:false})
     Q.writeBuffer(list.store,0,list.nodes,0,starts.at(-1))
     set(view,-1,eye.lean,scale,0,eye.plane.normal,eye.plane.offset,[0,0,0,+!!eye.plane.level])
     paint(view,starts,(pass,part)=>{
       const size=[w,h].map(n=>n/scale/part),whole=[view.w,view.h].map(n=>Math.ceil(n/part))
       const from=[left,top].map((v,i)=>Math.max(0,Math.min(whole[i],Math.floor(v/scale/part))-1))
       const to=[right,bottom].map((v,i)=>Math.min(whole[i],Math.ceil(v/scale/part)+1))
       if(part===1)pass.setViewport(0,0,...size,0,1)
       pass.setScissorRect(...from,Math.max(0,to[0]-from[0]),Math.max(0,to[1]-from[1]))
     })
   }
   if(seen)reflect(image,seen,solids,swapped(seen.part),mirrorScale)
   if(lake)gatherLake(cmd,extraPipes.lake,lake,shows)
   if(seen&&wetStreets(params)){
     const {reflections}=sightReady
     image.averages??=image.scale.slice(1).map((view,i)=>[slotGroup(reflections,{6:image.scale[i]}),[attachment(view)]])
     for(const [bindings,output] of image.averages)draw(cmd,reflections,bindings,output)
   }
   if(opposite)reflect(room,opposite,behind,swapped(plane.rect),paneScale)
   paint(first,ahead.starts,null)
   return first
 }
 function releaseBottom(){
   first.immersed?.destroy();first.bedDepth?.destroy()
   first.immersed=first.bedDepth=null
   if(first.views)first.views.immersed=null
 }
 function dropSight(){
   dropView(first?.image);dropView(first?.room);dropView(first)
   first=null
 }
 // The look belongs to the newest planned frame. Without one there is a
 // single texel that nobody reads.
 const plain={}
 function firstView(part,format){
   if(first?.[part])return (first.views??={})[part]??=first[part].createView()
   return plain[part]??=sheet({size:[1,1],format,usage:GPUTextureUsage.TEXTURE_BINDING}).createView()
 }
 const lookView=()=>firstView('look','rgb10a2unorm')
 // What the lens blurs in a moving view, at a quarter of the output scale.
 let iris,irisReady=null,blurs=null
 function irisPasses(){
   const formats=Array(3).fill('rgba16float')
   return iris??=Promise.all([renderPipeline('iris',formats,'collect'),renderPipeline('iris',formats,'halve'),renderPipeline('iris',formats.slice(1),'gather')])
     .then(([collect,halve,gather])=>irisReady={collect,halve,gather}).catch(()=>null)
 }
 function dropBlurs(){
   if(blurs)for(const t of [...blurs.layers,...blurs.out,blurs.haze,blurs.taps])t.destroy()
   blurs=null
 }
 function reserveBlurs(ow,oh,blades){
   const w=Math.ceil(ow/4),h=Math.ceil(oh/4)
   if(blurs?.w!==w||blurs.h!==h){
     dropBlurs()
     const levels=1+Math.floor(Math.log2(Math.max(w,h)))
     const layer=mipLevelCount=>sheet({label:'Lumen · blur',size:[w,h],format:'rgba16float',mipLevelCount,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
     blurs={w,h,levels,layers:[layer(levels),layer(levels),layer(levels)],out:[layer(1),layer(1)],
       taps:d.createBuffer({label:'Lumen · iris',size:irisBytes,usage:U.UNIFORM|U.COPY_DST})}
     blurs.haze=layer(1);blurs.veil=blurs.haze.createView()
     blurs.views=blurs.out.map(t=>t.createView())
     blurs.at=blurs.layers.map(t=>Array.from({length:levels},(_,baseMipLevel)=>t.createView({baseMipLevel,mipLevelCount:1})))
   }
   if(blurs.blades!==blades){blurs.blades=blades;Q.writeBuffer(blurs.taps,0,irisTable(blades))}
   return blurs
 }
 function defocus(cmd,{collect,halve,gather},f){
   const skip={buffer:null}
   draw(cmd,collect,group(collect,[{buffer:boxes[2]},f.picture||f.views[0],f.depth||f.views[1],lookView()]),blurs.at.map(v=>attachment(v[0])))
   // The mip views do not change between frames. The final gather
   // also depends on the parameter allocation, which can grow.
   if(!blurs.reductions){
     blurs.reductions=[]
     for(let i=1;i<blurs.levels;i++){
       const sources=blurs.at.map(v=>v[i-1])
       const targets=blurs.at.map(v=>attachment(v[i]))
       blurs.reductions.push([group(halve,[...Array(6).fill(skip),...sources]),targets])
     }
     blurs.sources=blurs.layers.map(t=>t.createView())
     blurs.targets=blurs.views.map(attachment)
   }
   for(const [bindings,targets] of blurs.reductions)draw(cmd,halve,bindings,targets)
   if(blurs.params!==boxes[2]){
     blurs.params=boxes[2]
     blurs.gather=group(gather,[{buffer:boxes[2]},...Array(4).fill(skip),{buffer:blurs.taps},...blurs.sources,smoothLens()])
   }
   draw(cmd,gather,blurs.gather,blurs.targets)
 }
 let smooth=null
 // A single scatter profile for the moving finder, settled film and
 // meter. All levels are linear. They never feed back into the film,
 // sample counts, temporal reconstruction or recorded measurements.
 let scatter=null,scattering,admission,stillAdmission
 const emptyLens=()=>plain.blur??=sheet({size:[1,1],format:wide,usage:GPUTextureUsage.TEXTURE_BINDING}).createView()
 const smoothLens=()=>smooth??=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
 const collectLens=module=>d.createComputePipelineAsync({label:'Lumen · lens / admit',layout:'auto',compute:{module,entryPoint:'admit'}})
 function scatterPasses(moving){
   const ready=moving?admission:stillAdmission
   if(ready)return ready
   const lens=entryPoint=>d.createRenderPipelineAsync({label:'Lumen · lens / '+entryPoint,layout:'auto',
     vertex:{module:mod,entryPoint:'vertex'},fragment:{module:mod,entryPoint,targets:[{format:wide}]}})
   // Both lenses share their pyramid. Only the input differs, so a
   // moving view can start without compiling the still admission.
   scattering??=Promise.all([lens('reduceLens'),lens('spreadLens')])
   const gather=async first=>{
     const [admit,[reduce,spread]]=await Promise.all([first,scattering])
     return [admit,reduce,spread]
   }
   if(!moving)return stillAdmission=gather(collectLens(mod))
   return admission=gather(compile('motion').then(collectLens))
 }
 function dropScatter(){
   if(scatter)for(const t of scatter.textures)t.destroy()
   scatter=null
 }
 function reserveScatter(w,h,passes){
   if(!passes){dropScatter();return}
   if(scatter?.w===w&&scatter.h===h&&scatter.u===boxes[2]){scatter.passes=passes;return}
   dropScatter()
   const [,reduce,spread]=passes,textures=[],levels=[],skip={buffer:null}
   const make=(w,h,write=false)=>{
     const usage=GPUTextureUsage.TEXTURE_BINDING|(write?GPUTextureUsage.STORAGE_BINDING:GPUTextureUsage.RENDER_ATTACHMENT)
     const t=sheet({label:'Lumen · lens',size:[w,h],format:wide,usage})
     textures.push(t)
     return t.createView()
   }
   let x=Math.ceil(w/4),y=Math.ceil(h/4)
   for(let j=0;j<5;j++){
     const previous=levels.at(-1)
     const sum=make(x,y,!j),light=make(x,y)
     levels.push({sum,light,reduce:!previous?null:group(reduce,[...Array(6).fill(skip),previous.sum])})
     if(x<=2||y<=2)break
     x=Math.ceil(x/2);y=Math.ceil(y/2)
   }
   for(let j=levels.length-1;j>=0;j--){
     const level=levels[j],broad=levels[j+1]?.light??emptyLens()
     level.spread=group(spread,[skip,{buffer:boxes[2]},skip,skip,broad,smoothLens(),level.sum])
   }
   scatter={w,h,u:boxes[2],textures,levels,view:levels[0].light,passes}
 }
 function scatterLight(cmd,[admit,reduce,spread],inputs){
   const {levels}=scatter
   // Each 16 by 16 group covers 15 by 15 cells of four pixels each.
   const views=inputs.slice()
   while(views.length<10)views.push({buffer:null})
   views.push(levels[0].sum)
   run(cmd,admit,group(admit,views),Math.ceil(scatter.w/60),Math.ceil(scatter.h/60))
   for(let j=1;j<levels.length;j++)draw(cmd,reduce,levels[j].reduce,[attachment(levels[j].sum)])
   for(let j=levels.length-1;j>=0;j--)draw(cmd,spread,levels[j].spread,[attachment(levels[j].light)])
 }
 function printGroup(pipe,film,bins){
   return group(pipe,[film,{buffer:boxes[2]},{buffer:bins??null},{buffer:bins?guide:null},scatter?.view??emptyLens(),smoothLens()])
 }
 function printStill(cmd,pipe,screen,timing){
   const film={buffer:boxes[3]}
   if(scatter)scatterLight(cmd,scatter.passes,[film,{buffer:boxes[2]}])
   if(screen)draw(cmd,pipe,printGroup(pipe,film),screen,timing)
 }
 // The passes that show a frame, or read it on a regular grid.
 function shown(f,[resolve,motion],picture=null,depth=f.views[1],air=null){
   const view=lookView()
   if(f.seenBy!==view||f.motion!==motion||f.blurs!==blurs||f.scatter!==scatter||f.picture!==picture||f.depth!==depth||f.air!==(air??emptyLens())){
     const old=frames[1-frames.indexOf(f)]
     f.seenBy=view;f.motion=motion;f.blurs=blurs;f.scatter=scatter;f.picture=picture;f.depth=depth
     const nothing=emptyLens
     f.parts=[{buffer:boxes[2]},picture||f.views[0],depth,view,firstView('borders','rg8unorm'),...(blurs?.views||[nothing(),nothing()]),smoothLens(),blurs?.veil||nothing()]
     f.air=air??nothing()
     f.show=group(motion,[...f.parts,scatter?.view??nothing(),{buffer:null},f.air])
     if(boxes[3])f.resolve=group(resolve,[{buffer:boxes[2]},{buffer:boxes[3]},{buffer:guide},...old.views,view])
   }
   return f
 }
 function run(cmd,pipe,bindings,x,y=1,timestampWrites){
   const pass=cmd.beginComputePass({timestampWrites})
   pass.setPipeline(pipe);pass.setBindGroup(0,bindings);pass.dispatchWorkgroups(x,y);pass.end()
 }
 function draw(cmd,pipe,group,colorAttachments,timestampWrites,clip){
   const pass=cmd.beginRenderPass({colorAttachments,timestampWrites});
   clip?.(pass)
   pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.draw(3);pass.end()
 }
 function forget(i){
   const f=frames[i]
   if(!f)return
   for(const t of f.tex)t.destroy()
   if(frames[i^1]?.map!==f.map)f.map.destroy()
   frames[i]=undefined
 }
 // The memory of the last frame, and room for that of this one. A planned
 // frame reads a memory of any size. A regular grid needs its own.
 function targets(w,h,any){
   if(frames.length&&!any&&(frames[index].w!==w||frames[index].h!==h)){frames.forEach((f,i)=>forget(i));frames=[]}
   const fresh=!frames.length
   if(fresh)index=0
   for(const i of [index,index^1]){
     const f=frames[i]
     if(f&&(i===index||f.w===w&&f.h===h))continue
     forget(i)
     const layer=(format,label)=>sheet({label,size:[w,h],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
     // Memories of one size share the map of wishes. It is read before it is written.
     const other=frames[i^1],tex=historyFormats.map(format=>layer(format)),views=tex.map(t=>t.createView())
     const map=other?.w===w&&other.h===h?other.map:layer(wishFormat,'Lumen · wishes')
     frames[i]={w,h,k:1,shift:[0,0],scale:[0,0],tex,views,map,wishes:map.createView(),outputs:views.map(attachment)}
     for(const f of frames)if(f)f.planned=f.seenBy=0
   }
   return fresh
 }
 // The picture on the screen, at its own size. One is read, one written.
 let screens=null
 const shifts=new Shifts(),coatShifts=new Shifts()
 // Each camera has its own source of samples. Compile only the
 // passes used by that camera. Returning to it reuses the pipelines.
 const memorySteps={
   street:{develop:[wide,wide],fragment:[wide]},
   grid:{unroll:historyFormats,confront:[wide],survey:[wide,wide],restore:[wide]},
   scan:{scan:[wide]}
 }
 const persist={},persistReady={}
 function persistPasses(kind){
   return persist[kind]??=Promise.all(Object.entries(memorySteps[kind])
     .map(async([entry,formats])=>[entry,await renderPipeline('persist',formats,entry)]))
     .then(rows=>persistReady[kind]=Object.fromEntries(rows))
     .catch(error=>{console.warn('Pictures are not kept',error);return null})
 }
 // The slots of optics/persist.wgsl that one of its passes reads.
const keptGroup=(pipe,slots)=>group(pipe,Array.from({length:17},(_,i)=>i?slots[i]||{buffer:null}:{buffer:boxes[2]}))
 // These layers describe coverage at the density of the history,
 // independent of jitter and of the smaller surface grid. They need
 // neither a second set of materials nor their own history.
 function releaseLayer(name){
   const layer=screens?.[name]
   if(!layer)return
   layer.colour.destroy();layer.samples?.destroy()
   screens[name]=null
 }
 function inkLayer(cmd,name,enabled,w,h,blank){
   if(!enabled||!extraPipes[name]){
     releaseLayer(name)
     if(enabled&&!extras[name])extra(name)
     return blank
   }
   const mesh=name==='outlineCover'
   let layer=screens[name]
   if(layer?.colour.width!==w||layer.colour.height!==h){
     releaseLayer(name)
     const target={label:'Lumen · '+name,size:[w,h],format:mesh?'r8unorm':'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT}
     const colour=sheet({...target,usage:target.usage|GPUTextureUsage.TEXTURE_BINDING})
     const view=colour.createView()
     const samples=mesh?sheet({...target,sampleCount:4,usage:onePass}):null
     const output=mesh?{view:samples.createView(),resolveTarget:view,loadOp:'clear',storeOp:'discard'}:attachment(view)
     layer=screens[name]={colour,view,samples,output}
   }
   const pass=cmd.beginRenderPass({label:'Lumen · '+name,colorAttachments:[layer.output]})
   pass.setPipeline(extraPipes[name]);pass.setBindGroup(0,first.group)
   if(mesh){
     const {starts,eyes}=motionList
     pass.draw(3,starts[2]-starts[1],0,starts[1])
     if(eyes)pass.draw(16,eyes,3,starts[4])
   }else pass.draw(6,ahead.reeds,0,ahead.starts[5])
   pass.end()
   return layer.view
 }
 function details(cmd,params,surfaceDetail){
   const [w,h,r]=[params[1104],params[1105],params[1106]]
   const shore=surfaceDetail&&first?.immersed&&params[1]===6&&params[2167]>0&&(params[1019]&1024)&&params[1083]>0
   const blank=firstView('emptyInk','r8unorm')
   const active=shore&&w*h<=1920000
   return {
     3:shore?firstView('immersed'):blank,
     9:inkLayer(cmd,'frond',active&&r<.89&&ahead.reeds,w,h,blank),
     14:inkLayer(cmd,'outlineCover',active&&r<.8&&motionList.eyes>=0,w,h,blank)
   }
 }
function dropScreens(){
   releaseLayer('outlineCover');releaseLayer('frond')
   drop(screens?.turns)
   screens?.tex.forEach(t=>t.destroy())
   screens=null
 }
 // A frame of the moving bodies costs four vec4s per transform.
 // Only old and new poses are compared. No additional screen map.
 function turns(moving,params,scene){
   const last=screens.bodies
   screens.bodies=params[1]===6&&scene&&moving?bodyHistory(moving,params,scene.time,last):null
   const data=screens.bodies?.rows
   if(!screens.turns||screens.turns.size<(data?.byteLength||16)){
     drop(screens.turns)
     // Reserve room for the next change of pose or level of detail.
     screens.turns=buffer(2**Math.ceil(Math.log2(Math.max(16,data?.byteLength||0))))
   }
   if(data||last||!screens.cleared)Q.writeBuffer(screens.turns,0,data||new Float32Array(4))
   screens.cleared=!data
   return {11:{buffer:screens.turns},13:firstView('nodes','r32uint')}
 }
 // The outlines of a small world: which surface every pixel of the screen
 // shows, and the sky. It reads the geometry that the rays of the kernel read.
 const outlines=new Map()
 function outlinePasses(kernel){
   if(outlines.has(kernel))return outlines.get(kernel).passes
   const entry={passes:null}
   outlines.set(kernel,entry)
   entry.pending=(async()=>{
     const parts=await Promise.all([kernel,'outline','outline-'+kernel].map(shader))
     const module=await checkedShader(d,'outline-'+kernel,outlineSource(...parts),common)
     const slots=kernel==='subject'?[0,1,2,4]:[0,1,2,6],{VERTEX,FRAGMENT}=GPUShaderStage
     const world=slots.map(binding=>({binding,visibility:VERTEX|FRAGMENT,buffer:{type:'read-only-storage'}}))
     const seen=[10,11,12].map(binding=>({binding,visibility:FRAGMENT,texture:{sampleType:'unfilterable-float'}}))
     const layouts=[world,[...world,...seen]].map(entries=>d.createBindGroupLayout({entries}))
     const [shared,coated]=layouts.map(layout=>d.createPipelineLayout({bindGroupLayouts:[layout]})),targets=[{format:shapeFormat}]
     const make=(vertex,fragment,topology,depthCompare,constants={})=>d.createRenderPipelineAsync({label:'Lumen · outline / '+fragment,layout:fragment.endsWith('Point')?coated:shared,
       vertex:{module,entryPoint:vertex},fragment:{module,entryPoint:fragment,constants,targets:fragment.endsWith('Point')?coatFormats.map(format=>({format})):targets},primitive:{topology},
       ...(kernel==='subject'?{depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare}}:null)})
     const bodies=(all,constants)=>kernel==='subject'?all.map(([vertex,fragment],i)=>make(vertex,fragment,i?'triangle-strip':'triangle-list','greater',constants)):[]
     const shapesOf=(first,...rest)=>[make(...first,'triangle-list','always'),...bodies(rest,{})]
     const coatOf=grainy=>bodies([['facetCoat','facePoint'],['boxCoat','ballPoint']],{grainy:+grainy})
     // Behind the plants lies a garden that is always out of focus.
     const hazy=kernel==='subject'?d.createRenderPipelineAsync({label:'Lumen · outline / haze',layout:shared,vertex:{module,entryPoint:'screen'},
       fragment:{module,entryPoint:'haze',targets:[{format:'rgba16float'}]},primitive:{topology:'triangle-list'}}):null
     const [[backdrop,...drawn],coats,haze]=await Promise.all([
       shapesOf(['screen','backdrop'],['facet','face'],['box','ball']),
       [make('screen','paintPoint','triangle-list','always'),...coatOf(false)]].map(all=>Promise.all(all)).concat(hazy))
     // Only from close by the coat shows grain. The shader that knows it is slower
     // everywhere, so it is made when it is needed for the first time.
     let rough=null
     entry.passes={slots,layouts,backdrop,drawn,haze,coats:near=>{
       if(near&&!rough){rough=coats;Promise.all(coatOf(true)).then(all=>rough=[coats[0],...all],error=>console.warn('The coat stays without grain',error))}
       return near&&rough||coats
     }}
   })().catch(error=>console.warn('Outlines are left to the rays',error))
   return null
 }
 // The same for a wet pane, whose drops are found one by one. And the passes that
 // gather what the rays have found around it.
 let glazing=null
 function panePasses(){
   if(glazing)return glazing.passes
   const entry=glazing={passes:null};
   (async()=>{
     const parts=await Promise.all(['rain-district','outline','outline-rain-district'].map(shader))
     const module=await checkedShader(d,'outline-rain-district',outlineSource(...parts),common)
     const make=(vertex,fragment,formats,topology='triangle-list',mix)=>d.createRenderPipelineAsync({label:'Lumen · pane / '+fragment,layout:'auto',
       vertex:{module,entryPoint:vertex},fragment:{module,entryPoint:fragment,targets:formats.map(format=>({format,blend:mix&&{color:mix,alpha:mix}}))},primitive:{topology}})
     const strip='triangle-strip',operation='add'
     const [backdrop,bead,paint,beadPaint,faded,sorted,halved,blurring,haze]=await Promise.all([
       make('screen','backdrop',[shapeFormat]),make('bead','beadShape',[shapeFormat],strip),
       make('screen','paintPoint',coatFormats),make('beadCoat','beadPoint',coatFormats,strip),
       make('screen','faded',aroundFormats,'triangle-list',{srcFactor:'zero',dstFactor:'constant',operation}),
       make('glance','sorted',aroundFormats,'point-list',{srcFactor:'one',dstFactor:'one',operation}),
       make('screen','halved',aroundFormats),make('screen','blurring',aroundFormats.slice(0,1)),make('screen','haze',['rgba16float'])])
     entry.passes={shapes:[backdrop,bead],coats:[paint,beadPaint],faded,sorted,halved,blurring,haze}
   })().catch(error=>console.warn('The pane is left to the rays',error))
   return null
 }
 // The street around the pane as sums over the rays of many frames.
 const aroundFormats=['rgba16float','r16float'],aroundSize=512,aroundLevels=8
 let around=null
 function dropAround(){around?.tex.forEach(t=>t.destroy());around=null}
 function lookAround(cmd,{faded,sorted,halved,blurring},params,world,rays){
   if(!around){
     const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
     const tex=aroundFormats.map((format,i)=>sheet({label:'Lumen · around '+['light','nearness'][i],size:[aroundSize,aroundSize],mipLevelCount:aroundLevels,format,usage}))
     tex.push(sheet({label:'Lumen · around blurred',size:[aroundSize,aroundSize],format:aroundFormats[0],usage}))
     around={tex,views:tex.map(t=>t.createView()),levels:Array.from({length:aroundLevels},(_,baseMipLevel)=>tex.slice(0,2).map(t=>t.createView({baseMipLevel,mipLevelCount:1}))),place:null,state:null,source:null}
   }
   const place=params.slice(334,341),state=[...params.subarray(2,27),...params.subarray(38,128)],source=world.source||world
   const alike=(a,b)=>!!a&&a.every((x,i)=>Object.is(x,b[i])),here=around.source===source&&alike(around.place,place)
   const keep=1-1/paneMemory[+!alike(around.state,state)]
   Object.assign(around,{place,state,source})
   const pass=cmd.beginRenderPass({label:'Lumen · pane / gather',colorAttachments:around.levels[0].map(view=>({...attachment(view),loadOp:here?'load':'clear'}))})
   if(here){pass.setPipeline(faded);pass.setBlendConstant([keep,keep,keep,keep]);pass.draw(3)}
   pass.setPipeline(sorted);pass.setBindGroup(0,slotGroup(sorted,{2:{buffer:boxes[2]},16:{buffer:boxes[3]},17:{buffer:guide}}));pass.draw(rays);pass.end()
   for(let k=1;k<aroundLevels;k++){
     const [light,near]=around.levels[k-1]
     draw(cmd,halved,slotGroup(halved,{13:light,15:near}),around.levels[k].map(attachment))
   }
   draw(cmd,blurring,slotGroup(blurring,{2:{buffer:boxes[2]},13:around.views[0],14:smooth}),[attachment(around.views[2])])
 }
 const lookedAround=()=>({13:around.views[0],14:smooth,15:around.views[1],18:around.views[2]})
 // What a pass reads that asks for rays where there are none: a distance of -1.
 let empty=null
 function nowhere(){
   if(!empty){
     const texture=sheet({label:'Lumen · nowhere',size:[1,1],format:'rgba16float',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
     Q.writeTexture({texture},new Uint16Array([0xbc00,0xbc00,0xbc00,0xbc00]),{bytesPerRow:8},[1,1]);empty=texture.createView()
   }
   return empty
 }
 const slotGroup=(pipe,slots)=>group(pipe,Array.from({length:19},(_,i)=>slots[i]||{buffer:null}))
 // Drops are drawn as boxes around them, the film between them once.
 function drawPane(cmd,label,[whole,drops],views,world,params,seen){
   const pass=cmd.beginRenderPass({label,colorAttachments:views.map(attachment)})
   for(const pipe of [whole,drops]){
     pass.setPipeline(pipe);pass.setBindGroup(0,slotGroup(pipe,{2:{buffer:boxes[2]},6:{buffer:nodes},...seen}))
     pipe===whole?pass.draw(3):pass.draw(4,world.detail[params[342]+3])
   }
   pass.end()
 }
 const shapeFormat='rg16float',coatFormats=['rgb10a2unorm','rg16float']
 let shapes=null,coat=null
 function dropCoat(){coat?.tex.forEach(t=>t.destroy());coat=null}
 function dropShapes(){dropCoat();shapes?.tex.forEach(t=>t.destroy());shapes=null}
 function reserveCoat(w,h){
   if(coat?.w===w&&coat.h===h)return
   dropCoat()
   const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
   const tex=[...coatFormats,'depth32float'].map((format,i)=>sheet({label:'Lumen · coat '+['color','place','depth'][i],size:[w,h],format,usage:i===2?onePass:usage}))
   coat={w,h,tex,views:tex.map(t=>t.createView())}
 }
 function reserveShapes(w,h){
   if(shapes?.w===w&&shapes.h===h)return
   dropShapes()
   const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
   const layer=(name,format)=>sheet({label:'Lumen · outline '+name,size:[w,h],format,usage:name==='depth'?onePass:usage})
   const tex=[layer('a',shapeFormat),layer('b',shapeFormat),layer('depth','depth32float')]
   shapes={w,h,tex,views:tex.map(t=>t.createView()),at:0,filled:false,shake:null}
 }
 function outlineGroup({slots,layouts},world,seen=[]){
   const of=i=>world&&i===4?map:world||i===2?boxes[i]:studioBuffers[i]
   return d.createBindGroup({layout:layouts[+!!seen.length],entries:[...slots.map(binding=>({binding,resource:{buffer:of(binding)}})),...seen.map((resource,i)=>({binding:10+i,resource}))]})
 }
 function outline(cmd,passes,world){
   const {backdrop,drawn}=passes,depth=shapes.views[2]
   const pass=cmd.beginRenderPass({label:'Lumen · outline',colorAttachments:[attachment(shapes.views[shapes.at^=1])],
     depthStencilAttachment:drawn.length?{view:depth,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}:undefined})
   pass.setBindGroup(0,outlineGroup(passes,world))
   pass.setPipeline(backdrop);pass.draw(3)
   // A tree with n leaves has 2n-1 nodes.
   drawn.forEach((pipe,i)=>{pass.setPipeline(pipe);pass.draw(i?14:3,((world.source||world)[0]+1)/2)})
   pass.end()
   shapes.filled=true
 }
 // What a frame with a complete grid has found out about the kept picture.
 let mesh=null
 function dropMesh(){mesh?.tex.forEach(t=>t.destroy());mesh=null}
 function reserveMesh(w,h){
   if(mesh?.w===w&&mesh.h===h)return
   dropMesh()
   const tex=['witness','least','greatest'].map(name=>sheet({label:'Lumen · grid '+name,size:[w,h],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}))
   mesh={w,h,tex,views:tex.map(t=>t.createView())}
 }
 function reserveScreens(w,h){
   const make=()=>sheet({label:'Lumen · screen',size:[w,h],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   if(!screens){
     const tex=[make(),make()]
     screens={tex,views:tex.map(t=>t.createView()),at:0,filled:false}
     return
   }
   // Reprojection reads the old size and writes the new one. Replace
   // just the destination, then replace its partner on the next write.
   const i=screens.at^1,t=screens.tex[i]
   if(t.width===w&&t.height===h)return
   t.destroy()
   screens.tex[i]=make()
   screens.views[i]=screens.tex[i].createView()
 }
 // Reuse the large immutable panorama while the lens or
 // camera moves. Only the object planes and caustic map can change per pose.
 let tableKey,studioBuffers,previousTables;
 let illumination,lightFailed=false,lit=null,laid=0;
 async function lightPasses(b){
   const module=await compile('studio',true);
   async function lightKernel(entryPoint,slots){
     const pipeline=await d.createComputePipelineAsync({label:'Lumen · studio / '+entryPoint,layout:'auto',compute:{module,entryPoint}});
     return [pipeline,slots]
   }
   const kernels=await Promise.all([lightKernel('photons',[0,2,7]),lightKernel('filterLight',[2,7,8])]);
   const sums=buffer(384*384*12);
   // It goes to the queue by itself. A frame that is given up before it is sent
   // off would otherwise leave a wrong count of what lies in the map.
   return quick=>{
     const more=setsToAdd(laid,quick);if(!more)return
     const cmd=d.createCommandEncoder()
     if(!laid)cmd.clearBuffer(sums);
     Q.writeBuffer(boxes[2],1136*4,new Float32Array([laid,laid+more]))
     for(const [pipeline,slots] of kernels){
       const inputs=Array(9).fill(null)
       for(const i of slots)inputs[i]=i===7?sums:i===8?b[6]:i===2?boxes[2]:b[i]
       const pass=cmd.beginComputePass();
       pass.setPipeline(pipeline);pass.setBindGroup(0,bind(pipeline,inputs));pass.dispatchWorkgroups(48,48,pipeline===kernels[0][0]?more:1);pass.end()
     }
     Q.submit([cmd.finish()]);laid+=more
   }
 }
 let displayCells,lastCells
 function optical(pipe,data,display){
   const b=studioBuffers??=[buffer(32*76*4),buffer(2*2048*281*12),null,null,null,null,buffer(384*384*12)];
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
   const key=studioSkyKey(data.params);
   if(tableKey!==key){Q.writeBuffer(b[1],0,data.sky);Q.writeBuffer(b[1],data.sky.byteLength,skySums(data.sky));tableKey=key}
   if(data.params[1]===4){
     if(data.gpuLight){
       previousTables=data
       const state=changed||!lit?lightState(data.params):lit
       if(!sameLight(state,lit)){lit=state;laid=0}
       if(!setsToAdd(laid,true))return [g]
       return [g,illumination??=lightPasses(b).catch(error=>{
         previousTables=lit=null;lightFailed=true;throw error
       })]
     }
     if(changed)Q.writeBuffer(b[6],0,data.flux)
   }
   previousTables=data;
   return [g]
 }
 // The front of binding 4 is street lettering and gallery prints, then the
 // table of substances that every solid may name and that of the hulls. Their
 // places are written in optics/hull.py as well. Keep the coast, periodic
 // noise and optional chart behind the same offsets on all terrestrial
 // mounts. This leaves two slots for local BVHs within the baseline
 // eight-buffer WebGPU limit.
 const tableOffset=98304+18*320*180*4,hullOffset=tableOffset+substanceTable().byteLength,coastOffset=hullOffset+hullTable().byteLength,chartOffset=coastOffset+maskBytes+512*512*4
 // The ground around a place and then the measured Earth follow the largest
 // chart at fixed addresses.
 const groundOffset=chartOffset+4*1024*1024,surveyOffset=groundOffset+4*groundWords
 let coast,chart,prints,survey,ground
 function lettering(planet){
   const words=planet?.survey&&(tier!=='compact'&&planet.survey.fine||planet.survey.base)
   const size=words?surveyOffset+words.byteLength:planet?.ground?surveyOffset:planet?chartOffset+(planet.chart?.byteLength||0):coastOffset
   if(!boxes[4]||boxes[4].size<size){
     drop(boxes[4])
     boxes[4]=buffer(size)
     Q.writeBuffer(boxes[4],0,atlas)
     if(prints?.byteLength)Q.writeBuffer(boxes[4],98304,prints)
     Q.writeBuffer(boxes[4],tableOffset,substanceTable())
     Q.writeBuffer(boxes[4],hullOffset,hullTable())
     coast=chart=survey=ground=null
   }
   if(words&&words!==survey){
     Q.writeBuffer(boxes[4],surveyOffset,words)
     survey=words
   }
   if(planet?.ground&&planet.ground.words!==ground){
     Q.writeBuffer(boxes[4],groundOffset,planet.ground.words)
     ground=planet.ground.words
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
   const use=(data,tail=0)=>{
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
   use.release=()=>{drop(dest);dest=resident=null;small=0}
   return use
 }
 const localNodes=localStorage(),localVertices=localStorage(),motion=localStorage()
 const emptyTree=new Float32Array(4)
 // The nodes of the frame that is being put together. Every call of localNodes
 // may replace the buffer, and an earlier pass may have bound it already.
 let nodes=null
 function habitat(pipe,world,params){
   dropPortrait()
   nodes=localNodes(world.detail)
   const vertices=localVertices(world.vertices,params[1084]?wingWords*4:0)
   if(params[1084])uploadVeins(vertices,world.vertices.byteLength,params)
   return bind(pipe,[...boxes,guide,nodes,vertices])
 }
 let map,lastTexture;
 // The picture of a portrait has 4 MB. No other scene reads it.
 function dropPortrait(){drop(map);map=lastTexture=null}
 function study(pipe,world,params){
   uploadVeins(boxes[1],boxes[1].size-wingWords*4,params)
   const tex=imageRef(world)||texture;
   // The subject shader requires this binding even when there is no
   // portrait in the scene. One texel suffices until its image is loaded.
   const bytes=tex?1024*1024*4:4;
   if(map?.size!==bytes){dropPortrait();map=buffer(bytes)}
   if(tex&&tex!==lastTexture){Q.writeBuffer(map,0,imageBytes(tex));lastTexture=tex}
   return bind(pipe,[...boxes.slice(0,4),map,guide])
 }
 let prev,resident,edits=0;
 // Room for the solids of this scene and for the order in which a camera meets them.
 // It grows by steps, so that a step into the next street rarely asks for another.
 // What stood in the old one is written again, and every group is bound again.
 function reserveScene(base){
   const need=4*(base.length+4+8*base[0]),most=4*sceneWords(solidLimit)
   if(boxes[0]?.size>=Math.min(need,most))return
   drop(boxes[0])
   boxes[0]=buffer(Math.min(most,2**20*Math.ceil(1.1*need/2**20)))
   prev=resident=null
 }
 function fail(why,recoverable=false,scarce=false){if(!lost){lost=true;onFailure?.(String(why).slice(0,160),recoverable,scarce)}}
 d.lost.then(event=>fail(event.message||'WebGPU device lost',true));
 // Without memory a buffer is an empty shell, and everything after it an error of its own.
 // The first message counts. A lighter device follows (dist/darkroom.js), until there is
 // nothing left to leave out.
 d.addEventListener('uncapturederror',({error})=>{
   const scarce=!!globalThis.GPUOutOfMemoryError&&error instanceof GPUOutOfMemoryError
   fail(scarce?'The graphics card has no memory left':error?.message||'WebGPU validation failed',scarce&&!last,scarce)
 });
 function check(){if(lost)throw Error('GPU device lost')}
 function upload(world,moving,params){
   check();
   const base=world.source||world
   reserveScene(base)
   // Only isolated wing studies append the venation table here. District
   // beds keep it in the vertex buffer. Size by the actual moving packet.
   const wing=!world.detail&&(params[1]===7||params[1084])
   boxes[1]=motion(moving||emptyTree,wing?wingWords*4:0)
   if(prev!==world){
     const split=!!world.traversal;
     // Slot 2 is the absolute float offset of the primary traversal. The
     // underlying tree is shared with workers and must never be mutated.
     const replaced=base!==resident;
     if(replaced)Q.writeBuffer(boxes[0],0,base);
     if(split){
       if(replaced||!prev?.traversal)Q.writeBuffer(boxes[0],8,new Float32Array([base.length]));
       if(replaced||world.traversal!==prev?.traversal)Q.writeBuffer(boxes[0],base.byteLength,world.traversal)
     }else if(!replaced&&prev?.traversal)Q.writeBuffer(boxes[0],8,base.subarray(2,3));
     if(replaced)edits=edition(base)
     resident=base;prev=world
   }
   // Single solids that somebody has taken away or put back.
   for(const k of changedSince(resident,edits))Q.writeBuffer(boxes[0],4*k,resident,k,16)
   edits=edition(resident)
 }
 // The only change between consecutive bands of a live exposure is the
 // destination row. Write it on the queue *after* submitting the preceding
 // pass. A large shutter can reuse rows below a persistent part of the film.
 const row=new Float32Array(1)
 function dispatch(pipe,g,w,h,params,light,timestampWrites,y=0,setup=null,beam=null,firstPass=undefined,base=0){
   check();
   // A folded shutter reuses rows 0..h of the strip. u[1022] is
   // the row in the scene and the address of the packed sum.
   if(beam?.accumulate){params[1022]=y;params[1023]=h}
   if(y){
     if(beam?.accumulate)Q.writeBuffer(boxes[2],1022*4,params,1022,2)
     else{row[0]=base+y;Q.writeBuffer(boxes[2],1031*4,row)}
   }else{
     params[1031]=base;points(params,params[1024],params[1025]);Q.writeBuffer(boxes[2],0,params)
   }
   light?.(params[1026]>.5);
   const cmd=d.createCommandEncoder();
   setup?.(cmd);
   if(relieved(params))carve(cmd,params,params[1022]+base+y,h,firstPass?.());
   const pass=cmd.beginComputePass({timestampWrites});
   pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));
   if(beam){
     // A second pass can add a particle beam or fold this strip into a larger shutter.
     pass.setPipeline(beam.pipe);pass.setBindGroup(0,beam.group);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8))
   }
   pass.end();
   return cmd
 }
 // A dispatch holds at most 65535 groups along one axis.
 function tiles(n){const x=Math.min(1024,n);return [x,Math.ceil(n/x)]}
 async function traceBands(pipe,g,w,h,params,turn,obsolete,light,stamp,timingOwner,setup=null,beam=null,overlap=false,base=0){
   // Bound the work in one command buffer, including padded edge lanes.
   // A dense high-DPI view through a wing can otherwise keep a single
   // compute pass running long enough for the GPU watchdog to reset.
   // Keep the common two-band motion case pipelined. Yield at least once
   // per pair for the compositor, cancellation and device loss.
   const rows=8*Math.max(1,Math.floor(4096/Math.ceil(w/8)))
   let cmd,pending
   for(let y=0;y<h;y+=rows){
     const tail=y+rows>=h,t=stamp?.trace
     const mark=!t||!y&&tail?t:!y?{querySet:t.querySet,beginningOfPassWriteIndex:t.beginningOfPassWriteIndex}:
       tail?{querySet:t.querySet,endOfPassWriteIndex:t.endOfPassWriteIndex}:undefined
     cmd=dispatch(pipe,g,w,Math.min(rows,h-y),params,y?null:light,mark,y,y?null:setup,beam,y?undefined:stamp?.firstPass,base)
     if(tail)break
     Q.submit([cmd.finish()])
     if(overlap){
       // At most two stripes outstanding. Wait for the older one while
       // the next renders. The final submission covers the last pair.
       // If cancellation wins, still observe any abandoned rejection.
       const previous=pending
       pending=y+2*rows<h?Q.onSubmittedWorkDone().then(()=>null,error=>error):null
       if(!previous)continue
       const failure=await previous
       if(failure)throw failure
     }else if(y/rows%2===1)await Q.onSubmittedWorkDone()
     else continue
     if(turn!==generation||obsolete?.())return null
     check()
     if(timer!==timingOwner)stamp=null
   }
   return cmd
 }
 // A frame without rays goes straight from visibility to local lighting.
 function paintedFrame(params,setup){
   params[1031]=0;points(params,params[1024],params[1025]);Q.writeBuffer(boxes[2],0,params)
   const cmd=d.createCommandEncoder()
   setup(cmd)
   return cmd
 }
 // Optional. If the compact sum is unavailable, keep as many ordinary
 // rows as possible. Both routes have the same allocation ceiling.
 let stacked
 function folding(){
   return stacked??=compile('stack').then(module=>d.createComputePipelineAsync({
     label:'Lumen · stack / accumulate',layout:'auto',compute:{module,entryPoint:'accumulate'}
   })).catch(()=>null)
 }
 // A photograph can stay on the card for every time sample. Map at most
 // 4 MiB at once when it closes, even if the accumulated film is much larger.
 async function submit(cmd,read,size,validate,from=0,to=0,rgb=null,packedAt=-1){
   if(!read){
     Q.submit([cmd.finish()])
     await Q.onSubmittedWorkDone();check();return
   }
   const packed=packedAt>=0
   let light=0
   for(let start=0;start<size;){
     const count=Math.min(size-start,packed?transferPixels:read.size/16),bytes=packed?count*12+8:count*16
     if(packed)cmd.copyBufferToBuffer(guide,packedAt+start*12+(start/transferPixels)*8,read,0,bytes)
     else cmd.copyBufferToBuffer(boxes[3],(from+start)*16,read,0,bytes)
     Q.submit([cmd.finish()])
     await read.mapAsync(GPUMapMode.READ,0,bytes)
     try{
       check();validate()
       const f=new Float32Array(read.getMappedRange(0,bytes))
       rgb??=new Float32Array(size*3)
       // Read the retained rows once. Beyond them, add each
       // instant directly to its place in the same linear RGB array.
       if(packed){
         if(to){
           for(let i=2,j=(to+start)*3;i<f.length;i+=3){
             rgb[j++]+=f[i];rgb[j++]+=f[i+1];rgb[j++]+=f[i+2];light+=f[i]+f[i+1]+f[i+2]
           }
         }else{
           rgb.set(f.subarray(2),start*3)
           for(let i=2;i<f.length;i+=3)light+=f[i]+f[i+1]+f[i+2]
         }
       }else if(to){
         for(let i=0,j=(to+start)*3;i<f.length;i+=4){
           rgb[j++]+=f[i];rgb[j++]+=f[i+1];rgb[j++]+=f[i+2];light+=f[i]+f[i+1]+f[i+2]
         }
       }else for(let i=0,j=start*3;i<f.length;i+=4){
         rgb[j++]=f[i];rgb[j++]=f[i+1];rgb[j++]=f[i+2];light+=f[i]+f[i+1]+f[i+2]
       }
       const complete=packed?f[0]===1&&f[1]===1:f[3]===1&&f[f.length-1]===1
       if(!complete||!Number.isFinite(light))throw Error('Incomplete exposure')
     }finally{read.unmap()}
     start+=count
     if(start<size)cmd=d.createCommandEncoder()
   }
   return rgb
 }
 // The scene and reconstruction kernels compile independently. Keep a
 // rejected filter out of the primary pipeline; report it only on demand.
 // Specialize once per display. A cold district can have many
 // breaths or rain plumes, none of which refract the background.
 function hasFlame(u){
   if(u[1]===6&&u[47]<=.5){
     for(let i=0;i<u[2215];i++)if(u[2222+8*i]===2)return true
   }
   return false
 }
 function motionPasses(panel=best,fire=false){
   filters??=renderPipeline('resolve',historyFormats)
   return kit(panel)[fire?'overFire':'motion']??=Promise.all([filters,
     renderPipeline('motion',[panel.format],'fragment',undefined,{...panel.constants,heatHaze:+fire})])
     .then(passes=>({passes}),error=>({error}))
 }
 let meterPipeline;
 function lightMeter(){
   return meterPipeline??=d.createComputePipelineAsync({label:'Lumen · histogram',layout:'auto',compute:{module:mod,entryPoint:'meter'}}).then(pipe=>{
     return {pipe,bins:buffer(516)}
   })
 }
 async function readMeter(cmd,{pipe,bins},film){
   const g=printGroup(pipe,{buffer:film},bins),read=staging(516);
   try{
     cmd.clearBuffer(bins);
     const pass=cmd.beginComputePass();
     pass.setPipeline(pipe);pass.setBindGroup(0,g);pass.dispatchWorkgroups(32,24);pass.end();
     cmd.copyBufferToBuffer(bins,0,read,0,516);Q.submit([cmd.finish()]);
     dropScatter()
     await read.mapAsync(GPUMapMode.READ);check();
     const values=new Uint32Array(read.getMappedRange());
     return {bins:values.slice(0,128),quiet:values[128]/(256*192)}
   }finally{read.destroy()}
 }
 // Preview, progressive stills and the shutter share compiled pipelines
 // and immutable tables. The shutter only changes the film stripe and samples.
 function kernel(world,data,quick=data.params[1033]===1,resident=false){
   const p=data.params,file=queryFor(world,p)
   if(file==='probe')return compiled(file,'beam')
   const part=partsOf(p),other=part!=='drawing'&&p[2168]>0&&['viewfinder','habitat','subject'].includes(file)
   const eyes=!other?'':file==='viewfinder'&&[5,8,9].includes(p[2168])?'through':'eyes'
   const whole=pipelines.get([file,'main',part,eyes].join('/'))
   // Moving pictures go on without the ladder while its kernel compiles. A
   // still waits for it.
   if(part==='micro'&&quick&&!ready.has(whole)){
     const plain=pipelines.get([file,'main','',eyes].join('/'))
     if(ready.has(plain))return plain
   }
   return resident?whole:compiled(file,'main',part,eyes)
 }
 // A new plant bed changes the exposure kernel even on a short walk.
 // Some WebKit drivers serialize rendering behind that compilation.
 // Leave the cold kernel alone until the view comes to rest. An already
 // resident one still contributes paths whenever the budget allows.
 function deferRays(world,params,moving,quick=true){
   if(params[1]!==6||!paintable(params,queryFor(world,params),world))return false
   const job=kernel(world,{params},quick,true)
   // An exposure already on its way needs a listener even if the view
   // stops for just one frame. Never hide a failed kernel or painter.
   return !job&&dry[coatsOf(world,moving,params).join()]!==false
 }
 const line=new Map(),guesses=new Set(),interrupted=new Map(),missed=new WeakMap()
 const rayIssue=job=>missed.get(job)
 let wanted='',running=0,brushing=0
 // The beam draws substances with the same code as light does.
 function compiled(file,entryPoint='main',part=file==='probe'?'micro':'',eyes='',guess=false){
   const key=[file,entryPoint,part,eyes].join('/')
   // Keep a failed street kernel distinct from the independent painter.
   // One bounded retry after a driver interruption, never once per frame.
   if(interrupted.has(key)&&Date.now()>=interrupted.get(key)){
     interrupted.set(key,Infinity);pipelines.delete(key)
   }
   if(!pipelines.has(key)){
     const pending=new Promise((resolve,reject)=>line.set(key,async()=>{
       // Where a guess can lead, the painters are the first that somebody will need.
       if(guesses.has(key)&&(file==='viewfinder'||file==='habitat'))await painters(['sorted','paint','globe','named','layers']).catch(()=>{})
       return pipeline(file,entryPoint,part,eyes).then(resolve,reject)
     }))
     pipelines.set(key,pending)
     pending.then(()=>ready.add(pending),error=>{
       if(file!=='viewfinder'&&file!=='habitat'){pipelines.delete(key);return}
       const message=String(error?.message||error)
       missed.set(pending,message.slice(0,180))
       if(!interrupted.has(key)&&/XPC_ERROR|interrupted connection/i.test(message))interrupted.set(key,Date.now()+30000)
     })
   }
   if(guess)guesses.add(key)
   else{guesses.delete(key);wanted=key}
   forward()
   return pipelines.get(key)
 }
 // A driver shares itself among all that it is asked for, and a street takes it minutes.
 // So what paints comes first, then the kernel of the view that somebody has. Another
 // place waits until nothing is on its way, and a guess waits for all of them.
 function forward(){
   if(brushing)return
   const next=line.has(wanted)?wanted:running?null:[...line.keys()].find(key=>!guesses.has(key))??[...line.keys()][0]
   if(!next)return
   const start=line.get(next);line.delete(next);running++
   start().finally(()=>{running--;forward()})
 }
 // The electron half of a mixed picture. It reads no table of atoms.
 async function beamPass(data,world){
   if(!mixedBeam(data.params))return null
   const pipe=await compiled('probe','beam')
   return {pipe,bind:()=>({pipe,group:bind(pipe,[level??=buffer(16),heights(data,world),boxes[2],boxes[3],null,guide])})}
 }
 // Let the camera trace with its worker pool while a new kernel compiles.
 // A cold driver can need more than a minute for a street kernel. Start
 // it once while the camera is still in orbit. A failure is reported by
 // the first frame that really needs this kernel, as without the hint.
 const hinted=new Map()
 function prewarm(file,entryPoint='main'){
   const key=file+'/'+entryPoint
   if(hinted.has(key)||lost)return hinted.get(key)
   hinted.set(key,compiled(file,entryPoint,undefined,'',true).catch(()=>{}))
   return hinted.get(key)
 }
 // A probe is at most ten octaves from the place where its beam takes over.
 function prewarmBeam(params){
   if(params[1372]>0)prewarm('probe','beam')
 }
 function compiling(world,params,moving,quick=false){
   // The small passes first. Together they take a fraction of the time.
   if(exactSight(params,queryFor(world,params)))painters(coatsOf(world,moving,params))
   const jobs=[kernel(world,{params},quick),mixedBeam(params)&&compiled('probe','beam'),relieved(params)&&carver(params)]
   return jobs.find(job=>job&&!ready.has(job))||null
 }
 // Everything that shows a street without a single ray. True once it is ready
 // for this view, before that its promise, null where only rays can tell.
 const brushes={},dry={},dresses={}
 let commonReady=false
 function painters(names){
   const key=names.join()
   if(brushes[key])return brushes[key]
   // The map determined the exact combination only just now. If the
   // common passes and every required extra finished during the survey,
   // the current pose can draw immediately. Waiting even for a resolved
   // promise would discard it and pack the whole street a second time.
   const first=needed(names),available=()=>commonReady&&first.every(name=>extraPipes[name])
   brushing++
   const done=()=>{brushing--;if(names.includes('named'))extra('named');if(names.includes('water'))extra('water');forward()}
   if(available()){
     dry[key]=true
     brushes[key]=Promise.resolve(true)
   }else{
     brushes[key]=Promise.all([sightPasses(),incidentPass(),persistPasses('street'),motionPasses(),...first.map(extra)])
       .then(([,plan,history,motion])=>{
         commonReady=!!(sightReady&&history&&!plan.error&&!motion.error)
         return dry[key]=available()
       },()=>dry[key]=false)
   }
   brushes[key].then(done,done)
   return brushes[key]
 }
 // Maps and traffic are prepared by a worker. A live link already tells
 // us which first-surface passes it needs. Prepare them concurrently,
 // without a speculative district kernel or render target allocation.
 function prepareStreet(basin=false){
   const names=['sorted','paint','globe']
   if(basin)names.push('flank')
   const ready=painters(names)
   // Start lens scatter alongside geometry. A live view that uses
   // it handles any failure when it actually needs this promise.
   scatterPasses(true).catch(()=>{})
   return ready
 }
 // The promise of the painter of the substances, as long as another one stands in for it.
 function dressing(world,params,moving){
   const coats=coatsOf(world,moving,params)
   if(!lean&&tier!=='compact'&&coats.includes('flank'))coats.push('lake')
   const left=coats.filter(name=>(name==='named'||name==='water'||name==='lake')&&!extraPipes[name])
   if((!extraPipes.meadow||!extraPipes.meadowLight)&&closeToGrass(world,params,tier==='desktop')){
     if(!extraPipes.meadow)left.push('meadow')
     if(!extraPipes.meadowLight)left.push('meadowLight')
   }
   return left.length?dresses[left.join()]??=Promise.all(left.map(extra)):null
 }
 function painting(world,params,moving){
   if(!paintable(params,queryFor(world,params),world))return null
   const names=coatsOf(world,moving,params),promise=painters(names)
   return dry[names.join()]??promise
 }
 let model,lastModel,wing,lastWing,relief=null,level
 // What the beam knows about heights: the relief of a slide, the unrolled hairs
 // and veins of a wing, or nothing where the packet alone answers.
 function heights({sites,params},world){
   if(relieved(params))return carving(params,world).table
   if(!sites)return level??=buffer(16)
   if(wing?.size!==sites.byteLength){drop(wing);wing=buffer(sites.byteLength);lastWing=null}
   if(lastWing!==sites){Q.writeBuffer(wing,0,sites);lastWing=sites}
   return wing
 }
 // The table has a rim of 26 sites for the shadows that fall into the picture.
 // It holds the whole film, or as many rows of a large photograph as fit. Every
 // slide has a pipeline without the forms of the others.
 const rim=26,tableSites=Math.min(tier==='desktop'?2**24:2**22,d.limits.maxStorageBufferBindingSize/8)
 function carver(params){
   const key='relief/'+params[1359]
   if(!pipelines.has(key)){
     const pending=compile('relief').then(module=>d.createComputePipelineAsync({label:'Lumen · relief',layout:'auto',
       compute:{module,entryPoint:'main',constants:{mode:params[1359]}}}))
     pipelines.set(key,pending)
     pending.then(pipe=>{carvers[params[1359]]=pipe;ready.add(pending)},()=>pipelines.delete(key))
   }
   return pipelines.get(key)
 }
 const carvers=[]
 function carving(params,world){
   const columns=params[1148]+2*rim+1,rows=params[1149]+2*rim+1,veins=world?.source||world
   if(!(params[1148]>0&&params[1149]>0))throw RangeError('Invalid objective dimensions')
   const held=Math.min(rows,Math.floor(tableSites/columns)-1),size=8*columns*(held+1)
   if(held<2*rim+2)throw RangeError('Objective relief exceeds the device')
   relief??={table:null,held:0,key:null,first:0,veins:null,chart:null}
   if(relief.table?.size!==size){drop(relief.table);relief.table=buffer(size);relief.key=null}
   if(relief.held!==held){relief.held=held;relief.key=null}
   if(relief.veins!==veins){
     if(relief.chart?.size!==veins.byteLength){drop(relief.chart);relief.chart=buffer(veins.byteLength)}
     Q.writeBuffer(relief.chart,0,veins);relief.veins=veins;relief.key=null
   }
   return relief
 }
 // A film of this size, or the largest of its shape with a table of its own.
 function tableSize(w,h){
   const k=Math.min(1,Math.sqrt(tableSites/((w+2*rim+1)*(h+2*rim+2))))
   return [w,h].map(n=>Math.max(1,Math.floor(n*k)))
 }
 const uncarved=params=>!relief?.key||reliefInputs.some((slot,i)=>relief.key[i]!==params[slot])
 // Carve what these rows of the film can see, unless it is there already.
 function carve(cmd,params,from,count,timestampWrites){
   const {table,held}=relief,columns=params[1148]+2*rim+1,rows=params[1149]+2*rim+1,scale=params[1149]/params[1021]
   let top=Math.floor(from*scale)+rim,end=Math.ceil((from+count)*scale)+rim+1
   // Shadows reach 70 sites, and so does the light between two surfaces. The
   // slope of a ray through an open iris can carry it much further.
   const reach=Math.min(Math.ceil(210+(params[1378]>0?.1*Math.max(params[1148],params[1149])*params[1379]:0)),Math.floor((held-(end-top))/2))
   top=Math.max(0,top-reach);end=Math.min(rows,end+reach)
   const stale=uncarved(params)
   if(stale||top<relief.first||end>relief.first+held){
     relief.first=Math.min(top,rows-held);relief.key=reliefInputs.map(slot=>params[slot])
     Q.writeBuffer(boxes[2],1150*4,new Float32Array([relief.first,held]))
     const pass=cmd.beginComputePass({label:'Lumen · relief',timestampWrites}),pipe=carvers[params[1359]]
     pass.setPipeline(pipe);pass.setBindGroup(0,bind(pipe,[boxes[2],table,relief.chart]))
     pass.dispatchWorkgroups(Math.ceil(columns/8),Math.ceil((held+1)/8));pass.end()
   }else Q.writeBuffer(boxes[2],1150*4,new Float32Array([relief.first,held]))
 }
 function dropObjective(){
   drop(relief?.table);drop(relief?.chart);drop(wing);relief=wing=lastWing=null
 }
 function sceneGroup(pipe,world,moving,data){
   if(!world?.detail||sectionOnly(data.params)||data.params[1324]===11){
     localNodes();localVertices()
   }
   if(relief&&!relieved(data.params)||wing&&!data.sites)dropObjective()
   if(sectionOnly(data.params)){
     if(!data.model)throw Error('Missing scientific geometry')
     if(!model||model.size<data.model.byteLength){drop(model);model=buffer(data.model.byteLength)}
     if(data.model!==lastModel){Q.writeBuffer(model,0,data.model);lastModel=data.model}
     return [bind(pipe,[model,beamOnly(data.params)?heights(data,world):null,boxes[2],boxes[3],null,guide])]
   }
   if(model){drop(model);model=lastModel=null}
   if(data.params[1324]===11)return [bind(pipe,[carving(data.params,world).table,null,boxes[2],boxes[3],null,guide])]
   if(!world)return optical(pipe,data,moving?.display);
   upload(world,moving,data.params);
   if(data.params[1]===13&&!world.window)return [bind(pipe,[...boxes.slice(0,4),null,guide])];
   if(!world.detail&&data.params[1]>=7&&data.params[1]!==12)return [study(pipe,world,data.params)];
   lettering(world.planet)
   if(!pipe)return []
   return [world.detail?habitat(pipe,world,data.params):bind(pipe,[...boxes,guide])]
 }
 let previousFrame,lastFence=0,generation=0;
 // What the surfaces of a street throw at each other. The last rays of every
 // planned frame bring it to the processor, a frame or two later.
 const fill=new FillLight(),fillSlots=[]
 function fillBack(cmd,params){
   if(params[1138]!==1)return null
   let slot=fillSlots.find(s=>!s.busy)
   if(!slot){
     if(fillSlots.length>2)return null
     fillSlots.push(slot={store:staging(fillReading)})
   }
   slot.busy=true
   cmd.copyBufferToBuffer(boxes[3],boxes[3].size-fillReading,slot.store,0,fillReading)
   return ()=>slot.store.mapAsync(GPUMapMode.READ).then(()=>{
     try{fill.add(new Float32Array(slot.store.getMappedRange()))}finally{slot.store.unmap()}
   },()=>{}).finally(()=>{slot.busy=false})
 }
 async function live(world,moving,params,w,h,scene,first=-1,last=false,tables=null,completed=null,show=null,obsolete=null,rest=null,raster=false,presentationSize=null,reflection=1,surfaceDetail=true){
   const turn=++generation;
   const temporal=params[1033]===1&&first<0;
   const sw=temporal?params[1036]:w,sh=temporal?params[1037]:h;
   // Adapt ray density without switching off visibility or reflection
   // when a grid crosses a particular pixel count.
   params.set([w,h,0,h,Math.max(0,first),1,+(first<0),2**exposure(scene),(scene.wb-5400)/3400,scene.film,+(scene.sensor===5)],1020);
   params[1323]=0
   const data=tables||{params}
   const list=temporal?planFrame(params,queryFor(world,data.params),w,h,sw,sh,world):null
   // Raster mode stays on the surface solver even with a resident
   // exposure kernel. A full camera pass can still request paths.
   const surfaces=raster&&!!list&&painting(world,params,moving)===true
   // With explicit Raster there is no transition to an optical still.
   // An optional enlargement needs only the final graded picture.
   const surfaceOnly=surfaces&&raster==='only'&&!last
   if(surfaceOnly)rest=null
   const direct=surfaces||completed&&list&&deferRays(world,data.params,moving)
   const kernels=direct?null:kernel(world,data)
   // A borrowed view is copied to an ordinary canvas, which ends at white.
   const face=show?everyday:best,{display:front}=kit(face)
   const visible=params[2168]===0&&params[1324]!==11&&params[1372]*(1-params[1373])<1&&
     !sectionOnly(params)&&Math.min(sw,sh)>=16
   const halo=visible?scatterPasses(temporal):null
   // A moving street can use the same direct-light path while the kernel
   // compiles or when the time budget belongs entirely to visibility.
   const early=surfaces||!!list&&(bare(params)||!ready.has(kernels))&&painting(world,params,moving)===true
   if(temporal)falling.prepare(params)
   const pending=temporal?[motionPasses(face,hasFlame(params)),list&&(early?incidentPass():plannerPasses())]:null
   // A raster view goes directly to the canvas. Only a transition
   // between motion and an exposure needs the two handover passes.
   const relayNeeded=rest||!surfaceOnly&&temporal&&(list||paneKept(params,world)||gridKept(params,queryFor(world,data.params),world)||swept(params))
   const transfer=relayNeeded?relayPasses(face):null
   const district=early&&sky.prepare(scene,params)
   const pipe=early?null:await (kernels??kernel(world,data)),mixed=await beamPass(data,world);
   if(relieved(params))await carver(params)
   prewarmBeam(params);
   let fx,plan=null;
   if(temporal){
     const {passes,error}=await pending[0];
     if(error)throw Object.assign(new Error(error.message),{motionFilter:true});
     fx=passes
     if(list){
       const made=await pending[1]
       if(made.error)throw Object.assign(new Error(made.error.message),{motionFilter:true})
       plan=made.passes
     }
   }
   const skyline=district?await district:null
   const meter=last?await lightMeter():null,spread=await halo;
   const handover=await transfer,display=await front
   if(turn!==generation)return;
   // Reserve once for this output size, independent of the motion grid.
   reserveParams(params);
   // Explicit raster needs neither the ray sums nor their guides.
   // Keep both in adaptive mode where a single frame can switch back.
   if(surfaceOnly){
     checkCapacity(Math.max(w*h,sw*sh))
     if(boxes[3]){dropExposure();dropPoster()}
   }else reserveFilm(Math.max(w*h,sw*sh),temporal||first===0,list&&params[1]===6&&params[1039]>.5);
   const exact=list&&exactSight(params,queryFor(world,data.params))&&paintWith(world,moving,params)
   const query=queryFor(world,data.params)
   const wet=temporal&&!list&&paneKept(params,world)
   const small=wet||temporal&&!list&&gridKept(params,query,world),gridded=small&&(wet?panePasses():outlinePasses(query))
   const beamed=temporal&&!list&&!small&&swept(params)
   const memoryKind=exact?'street':small?'grid':beamed?'scan':null
   const passes=memoryKind&&(persistReady[memoryKind]||(persistPasses(memoryKind),null))
   const grid=!!gridded&&!!passes,keeping=small&&!grid?null:passes,pane=wet&&grid,scan=beamed&&!!passes
   if(params[1]!==6&&params[1]!==12)dropSun()
   if(!early||params[1]!==6||scene.field==='alpine')sky.clear()
   if(params[1]!==13)dropAround()
   // What is painted (ow x oh) can be smaller than what is shown (sw x sh).
   // The rays of a pane belong to no pixel at all.
   const rayGrid=pane?[1,1]:[w,h]
   const [ow,oh,share]=grid||scan?[...rayGrid,shareOf(params,rayGrid,[sw,sh])]:paintedSize(params,keeping?Math.max(shares.at(-1),Math.min(1,params[1106]||1)):1,sw,sh)
   // In a small world that is the grid of rays. The paint has its own points.
   const wish=Math.max(shares.at(-1),Math.min(1,params[1106]||1)),paint=grid?paintedSize(params,wish,sw,sh):null
   if(temporal){
     const old=screens?.tex[screens.at]
     const resize=old&&(old.width!==sw||old.height!==sh)
     if(resize&&!(list&&keeping&&params[1]===6&&params[1039]>.5&&screens.filled))dropHistory()
     if(targets(ow,oh,!!list||grid||scan))params[1039]=0
     if(keeping)reserveScreens(sw,sh)
     else dropScreens()
     if(grid){reserveMesh(ow,oh);reserveShapes(sw,sh);reserveCoat(...paint)}
     else{dropMesh();dropShapes()}
     const was=frames[index],now=frames[index^1]
     // A regular grid is compared point by point, at one scale.
     if(!list&&!grid&&!scan&&Math.abs(was.scale[0]/params[1061]-1)*Math.max(ow,oh)>=1)params[1039]=0
     params.set([ow,oh],1036);params[1061]*=share;params[1062]*=share
     params.set([sw,sh,share,was.k,was.w,was.h,...was.shift,...was.scale],1104)
     if(params[1]===12)params.set(was.lens||[0,0],1160)
     if(list||grid||scan)params.set(keeping?shifts.next(params,ow,oh,share):[0,0],1034)
     Object.assign(now,{k:share,shift:list||grid||scan?[params[1034],params[1035]]:[0,0],scale:[params[1061],params[1062]],lens:[params[1334],params[1335]]})
   }else if(frames.length&&tier!=='desktop')dropHistory(rest?.calm>0);
   if(!rest||!temporal&&!(rest.calm>0))dropCalm()
   // The relief is as fine as the screen, also under a coarser grid of rays.
   if(relieved(params))params.set(temporal?tableSize(sw,sh):[w,h],1148)
   const [g,illuminationPass]=sceneGroup(pipe,world,moving,data),beam=mixed?.bind();
   const light=illuminationPass?await illuminationPass:null;
   if(turn!==generation||obsolete?.())return false
   const timingOwner=timer
   const stamp=completed?(timer||(plan||grid||scan?clock():null))?.reserve(!!plan||relieved(params)&&uncarved(params),early&&!!exact):null
   let target=null,setup=null,ofLight=false
   if(temporal)params.set(opening(params),1124)
   const lens=temporal&&(pane?paneSpread(params)>narrow:defocused(params,world,moving))?irisReady||(irisPasses(),null):null
   if(lens)reserveBlurs(sw,sh,params[11])
   if(plan){
     // The kernel sees the full output film. Only the list is short.
     params.fill(0,1092,1098);params[1082]=0
     params.set([ow,oh,0,list[1]],1020)
     params[1018]=frameCount=(frameCount+1)%65536
     // The history of a regular grid carries a plain sample count.
     // The light alone cannot be shown without the surfaces it fell on.
     // From high above a street is too small to show what it mirrors.
     const mirroring=!!exact&&mirrors(world,params)&&(params[1]!==12||!bare(params)&&viewer(params)[1]<1500&&!params[1334]&&!params[1335])
     if(frames[index].light&&(!exact||frames[index].mirroring!==mirroring))params[1039]=0
     params[1019]=+(frames[index].listed===false)+2*!!exact+4*!!frames[index].light+8*mirroring+16*!!lens+32*!!keeping+64*!!(keeping&&screens.filled)+128*(!!exact&&holdsPanes(world))+1024*early+2048*!!exact?.water
     frames[index^1].mirroring=mirroring
     ofLight=!!exact
     params[1138]=+(ofLight&&!early)
     if(ofLight){fill.at(world.source||world,params[1039]>.5);fill.write(params)}
     const n=list[0]*list[1],cells=[Math.ceil(ow/64),Math.ceil(oh/64)]
     setup=cmd=>{
       const firstPass=stamp?.firstPass
       const horizon=early?sky.paint(cmd,skyline,world.source||world,params,viewer(params),firstPass):null
       const surfaces=exact?look(cmd,ow,oh,world,moving,params,firstPass,mirroring,exact,stamp?.surface,horizon,surfaceDetail?reflection:2):null
       target=planGroups(frames[index^1],frames[index],plan,surfaces,horizon)
       if(early)return
       if(params[1039]<.5||frames[index].early)cmd.clearBuffer(tally)
       cmd.clearBuffer(guide,0,16*n);cmd.clearBuffer(boxes[3],20*n,4*ow*oh)
       run(cmd,plan.steps[0],target.plan,...cells,firstPass?.());run(cmd,plan.steps[1],target.plan,1)
       run(cmd,plan.steps[2],target.plan,...cells)
     }
   }else if(temporal){
     params[1138]=0
     if(grid){
       const n=frameCount%4096,shake=[(n*.7548776662466927+.5)%1-.5,(n*.5698402909980532+.5)%1-.5]
       params.set([...shake,...(shapes.shake||shake)],1114);shapes.shake=shake
       const own=params.slice();for(const i of [1061,1112])own[i]*=paint[2]/(i===1061?share:params[1107]||share)
       params.set([...paint,...coatShifts.next(own,...paint)],1118)
       // What a surface returns to another one is soft, and by far the most
       // expensive part of a ray among leaves: every fourth ray looks for it.
       if(params[1]>=7&&params[1]<10)params[1082]=-2
     }
     params[1018]=frameCount=(frameCount+1)%65536;params[1019]=+!frames[index].listed+4*!!frames[index].light+16*!!lens+288*grid+32*scan+64*(screens?.filled&&(scan||grid&&shapes.filled))+512*(pane||grid&&params[1]>=7&&params[1]<10)
     if(params[1]===13){
       const half=Math.atan(.5*Math.hypot(sw,sh)*share/params[1061])
       params.set([+pane,Math.cos(Math.min(1.5,half+1.5*paneBlur(params)))],1136)
     }
   }
   // The still exposure of this very view is the best memory there is.
   const finished=settledFilm;settledFilm=null
   const match=!screens||screens.tex[screens.at].width===sw&&screens.tex[screens.at].height===sh
   if(match&&plan&&handover&&finished&&params[1039]>.5&&finished.lens.every((v,i)=>v===params[33+i])&&finished.w===sw&&finished.h===sh&&finished.film===boxes[3]&&frames[index].listed&&frames[index].w===ow&&frames[index].h===oh){
     const aim=setup
     setup=cmd=>{
       const from=frames[index],to=frames[index^1]
       Q.writeBuffer(handover.count,0,new Float32Array([finished.samples,+finished.adaptive,sw,sh]))
       draw(cmd,handover.adopt,group(handover.adopt,[{buffer:boxes[2]},{buffer:finished.film},{buffer:null},...from.views,{buffer:null},{buffer:null},{buffer:handover.count},lookView()]),to.outputs,stamp?.firstPass())
       // The exposure is the memory now, on the points of the frame it replaces.
       const {k,shift,scale,lens}=to
       Object.assign(to,{listed:true,light:from.light,k:from.k,shift:from.shift,scale:from.scale,lens:from.lens})
       Object.assign(from,{k,shift,scale,lens});index^=1
       if(keeping&&screens.filled){
         draw(cmd,handover.take,keptGroup(handover.take,{6:screens.views[screens.at],9:to.views[1],10:{buffer:finished.film},11:{buffer:handover.count}}),[attachment(screens.views[screens.at^1])])
         screens.at^=1
       }
       aim(cmd)
     }
   }
   if((scan||grid&&shapes.filled)&&handover&&finished&&params[1039]>.5&&screens.filled&&finished.lens.every((v,i)=>v===params[33+i])&&finished.w===sw&&finished.h===sh&&finished.film===boxes[3])setup=cmd=>{
     Q.writeBuffer(handover.count,0,new Float32Array([finished.samples,+finished.adaptive,sw,sh]))
     draw(cmd,handover.take,keptGroup(handover.take,{6:screens.views[screens.at],9:scan?nowhere():shapes.views[shapes.at],10:{buffer:finished.film},11:{buffer:handover.count}}),[attachment(screens.views[screens.at^1])])
     screens.at^=1
   }
   const cmd=early?paintedFrame(params,setup):
     await traceBands(pipe,g,list?list[0]:w,list?list[1]+8*(params[1138]===1):h,params,turn,obsolete,light,stamp,timingOwner,setup,beam)
   if(!cmd||turn!==generation||obsolete?.())return false
   const timing=timer===timingOwner?stamp:null
   // Acquire the canvas only after all awaited work. Post, metering and
   // reprojection run once on a complete exposure, never on a partial band.
   // A settled picture shares its size with the still that follows.
   // A moving street can enlarge the final colour after either lighting pass.
   const larger=completed&&temporal&&list&&!rest&&!show&&presentationSize&&presentationSize[0]>sw&&presentationSize[1]>sh&&
     Math.max(...presentationSize)<=d.limits.maxTextureDimension2D&&presentationPass(face)
   const cw=larger?presentationSize[0]:sw,ch=larger?presentationSize[1]:sh
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   fit(face)
   if(!larger&&poster?.large)dropPoster()
   // Settled pixels count their deviations. Without them the filter is blind.
   const tools=calmFor(face),calming=!temporal&&rest?.calm>0&&tools&&calm?.w===w&&calm.h===h&&params[1082]>.5
   const covered=!temporal&&!calming&&rest&&handover&&poster?.w===w&&poster.h===h?rest.cover:0
   const screen=covered<1?[attachment(ctx.getCurrentTexture().createView())]:null;
   reserveScatter(sw,sh,spread)
   if(temporal){
     const f=frames[index^=1]
     f.listed=!!plan;f.light=ofLight;f.early=early
     if(early){
       draw(cmd,plan.incident,f.incident,[...f.outputs,attachment(f.wishes)],timing?.trace)
     }else if(plan){
       run(cmd,plan.steps[3],f.plan,...tiles(list[0]*list[1]/64))
       run(cmd,plan.steps[4],f.plan,Math.ceil(ow/64),Math.ceil(oh/64))
       draw(cmd,plan.recall,f.recall,[...f.outputs,attachment(f.wishes)])
     }else if(grid){
       const last=shapes.views[shapes.at],[witness,least,greatest]=mesh.views
       smooth??=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
       if(pane){
         lookAround(cmd,gridded,params,world,w*h)
         drawPane(cmd,'Lumen · pane / outline',gridded.shapes,[shapes.views[shapes.at^=1]],world,params);shapes.filled=true
         drawPane(cmd,'Lumen · pane / coat',gridded.coats,coat.views.slice(0,2),world,params,lookedAround())
       }else{
       outline(cmd,gridded,world)
       draw(cmd,keeping.unroll,keptGroup(keeping.unroll,{10:{buffer:boxes[3]},12:{buffer:guide}}),f.outputs)
       {
         const [pass]=[cmd.beginRenderPass({label:'Lumen · outline / coat',colorAttachments:coat.views.slice(0,2).map(attachment),
           depthStencilAttachment:gridded.drawn.length?{view:coat.views[2],depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'discard'}:undefined})]
         pass.setBindGroup(0,outlineGroup(gridded,world,[...f.views.slice(0,2),shapes.views[shapes.at]]))
         // The mesh of a lake is a cloth, which only rays know.
         gridded.coats(grainSeen(params)).slice(0,params[1]===10?1:3).forEach((pipe,i)=>{pass.setPipeline(pipe);i?pass.draw(i>1?14:3,((world.source||world)[0]+1)/2):pass.draw(3)})
         pass.end()
       }
       draw(cmd,keeping.confront,keptGroup(keeping.confront,{1:f.views[0],2:f.views[1],6:screens.views[screens.at],7:smooth,14:last}),[attachment(witness)])
       draw(cmd,keeping.survey,keptGroup(keeping.survey,{1:f.views[0],2:f.views[1],8:witness}),[attachment(least),attachment(greatest)])
       }
       const [ofRays,ofTags]=pane?[nowhere(),nowhere()]:f.views
       draw(cmd,keeping.restore,keptGroup(keeping.restore,{1:ofRays,2:ofTags,6:screens.views[screens.at],7:smooth,11:greatest,12:least,13:shapes.views[shapes.at],14:last,15:coat.views[0],16:coat.views[1]}),[attachment(screens.views[screens.at^1])])
       screens.at^=1;screens.filled=true
     }
     else if(scan){
       smooth??=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
       draw(cmd,keeping.scan,keptGroup(keeping.scan,{6:screens.views[screens.at],7:smooth,10:{buffer:boxes[3]}}),[attachment(screens.views[screens.at^=1])])
       screens.filled=true
     }
     else draw(cmd,fx[0],shown(f,fx).resolve,f.outputs);
     if(keeping&&!grid&&!scan){
       smooth??=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
       const {develop,fragment:gather}=keeping,[ground,seen,witness]=['guide','points','witness'].map(part=>firstView(part))
       const given={2:f.views[1],4:ground,6:screens.views[screens.at],7:smooth,10:firstView('fore','rgba16float'),
         15:{buffer:boxes[0]},16:{buffer:boxes[4]},...turns(moving,params,scene)}
       draw(cmd,develop,keptGroup(develop,{...given,1:f.views[0],3:lookView(),9:frames[index^1].views[1]}),[attachment(seen),attachment(witness)])
       draw(cmd,gather,keptGroup(gather,{...given,5:seen,8:witness,12:firstView('borders','rg8unorm'),...details(cmd,params,surfaceDetail)}),[attachment(screens.views[screens.at^=1])])
       screens.filled=true
     }
     const layer=grid?shapes.views[shapes.at]:scan?nowhere():f.views[1]
     const air=falling.project(cmd,params,boxes[2],layer)
     shown(f,fx,keeping?screens.views[screens.at]:null,layer,air)
     if(lens&&pane)draw(cmd,gridded.haze,slotGroup(gridded.haze,{2:{buffer:boxes[2]},6:{buffer:nodes},...lookedAround()}),[attachment(blurs.veil)])
     else if(lens&&grid&&params[1]>=7&&params[1]<10){
       const pass=cmd.beginRenderPass({label:'Lumen · outline / haze',colorAttachments:[attachment(blurs.veil)]})
       pass.setPipeline(gridded.haze);pass.setBindGroup(0,outlineGroup(gridded,world));pass.draw(3);pass.end()
     }
     if(lens)defocus(cmd,lens,f)
     if(scatter)scatterLight(cmd,spread,f.parts.slice(0,4))
     if(larger){
       keepPoster(cmd,fx[1],f,sw,sh)
       poster.large??=slotGroup(larger,{1:poster.view,7:smoothLens()})
       draw(cmd,larger,poster.large,screen,timing?.display)
     }else if(rest&&handover){
       // Grade and defocus just once. This is the exact image the
       // handover will use again over the first samples at rest.
       keepPoster(cmd,fx[1],f,sw,sh)
       presentPoster(cmd,screen,handover,1,timing?.display)
     }else draw(cmd,fx[1],f.show,screen,timing?.display)
     // What is on a slide is measured: its noise is shown as it is.
     if(!surfaceOnly&&stills.calm&&params[1324]!==11&&!sectionOnly(params)){calmPasses(face);if(rest)keepPrior(cmd,f,sw,sh,tools)}
   }else{
     if(calming)calmed(cmd,rest.calm,screen,timing?.display,tools)
     else if(screen||meter)printStill(cmd,display,screen,timing?.display);
     if(screen&&covered>0){
       presentPoster(cmd,[{...screen[0],loadOp:'load'}],handover,covered)
     }
     // A film that another view or a photo writes to is no longer this view.
     settledFilm=rest&&first>=7?{w,h,film:boxes[3],samples:first+1,adaptive:params[1082]>.5,lens:params.slice(33,36)}:null
   }
   if(completed){
     // One pending fence plus the just-submitted frame. The next RAF can
     // prepare geometry without blocking on a round trip to the GPU process.
     timing?.resolve(cmd);
     const measured=temporal?fillBack(cmd,params):null,prior=previousFrame,film=boxes[3]||frames,submitted=performance.now();
     Q.submit([cmd.finish()]);measured?.();
     show?.(canvas);timing?.read(submitted,{rays:early?0:list?list[0]*list[1]:w*h,share:list?share:grid||scan?wish:1});
     previousFrame=Q.onSubmittedWorkDone().then(()=>{
       check();
       if(film!==(boxes[3]||frames))return;
       // Resolve timestamps are a CPU-side proxy for service time. Do not
       // charge the preceding packet's queue wait to every following frame.
       const now=performance.now(),service=now-Math.max(submitted,lastFence);
       lastFence=now;completed(submitted,service,(plan||grid||scan)&&gauge,{
         samples:early?0:list?list[0]*list[1]:w*h,
         presented:[cw,ch],painted:paint?[paint[0],paint[1]]:[ow,oh],share:list?share:grid||scan?wish:1
       })
     }).catch(e=>fail(e.message));
     if(prior)await prior;
     if(early)return {painted:[ow,oh],presented:[cw,ch]}
     if(larger)return {presented:[cw,ch]}
     return
   }
   if(meter)return readMeter(cmd,meter,boxes[3]);
   const measured=temporal?fillBack(cmd,params):null,done=submit(cmd,null,w*h)
   measured?.()
   if(screen)show?.(canvas)
   if(early){await done;return {painted:[ow,oh]}}
   return done
 }
 function filmLimit(mixed){
   const limit=mixed||lean?(tier==='desktop'?2097152:262144):
     tier==='desktop'?4194304:tier==='balanced'?1920*1440:262144
   return Math.min(capacity,limit)
 }
 const studioSpan=(w,h,n)=>!lean&&tier!=='compact'?shutterSpan(w,h,filmLimit(false),n):0
 async function photo(data,world,moving,exposure){
   const turn=++generation;
   data.params[1082]=0;
   const temp=[];
   const dispose=()=>temp.forEach(b=>b.destroy());
   try{
     const pipe=await kernel(world,data),mixed=await beamPass(data,world),slide=relieved(data.params);
     if(slide)await carver(data.params)
     if(turn!==generation)throw Error('Exposure interrupted');
     // An ordered sequence of single-sample shutter instants can leave
     // the linear sum in its original film. The token is private to one
     // exposure. Interrupted sessions may never continue using a different
     // camera's samples, even if that camera happened to use the same size.
     const {sequence,first:offset,w:width,h:height}=exposure||{}
     const area=width*height
     // The default 1920 × 1280 and 1920 × 1440 shutters fit without
     // downloading each stratum. Leave compact and memory-recovery
     // profiles striped. A mixed beam adds light and particles in two
     // passes, so preserve its original floating-point addition order.
     const cap=filmLimit(mixed)
     // A range of a studio shutter addresses the original sensor,
     // but the destination in the film always starts at zero.
     const top=sequence?.top??0,sensor=sequence?.sensor??height
     if(sequence?.rows!=null&&(mixed||slide||area>cap||height!==sequence.rows||
       !(Number.isInteger(top)&&top>=0&&height>0&&top+height<=sensor)))
       throw Error('Invalid shutter range')
     const split=!mixed&&!slide&&!lean&&tier!=='compact'
     const plan=sequence&&shutterStack(width,height,cap,split)
     const fold=plan?await folding():null
     if(turn!==generation)throw Error('Exposure interrupted')
     const keep=fold?plan.rows:sequence?shutterRows(width,height,cap,split):0
     const resident=keep>0&&keep===height
     const held=resident?0:keep
     if(sequence&&offset&&(keep||sequence.keep)&&(sequence.turn!==turn-1||offset!==sequence.next||
       keep!==sequence.keep||width!==sequence.w||height!==sequence.h||
       top!==sequence.origin||sensor!==sequence.fullHeight))
       throw Error('Nonconsecutive shutter samples')
     const size=fold?transferPixels:resident?area:held?cap:transferPixels
     dropHistory();reserveParams(data.params);reserveFilm(size,true,false,true,fold?plan.capacity:0);
     // The size of the film decides about the table of a slide.
     const lay=slide?null:sceneGroup(pipe,world,moving,data)
     let g=lay?.[0],beam=slide?null:mixed?.bind()
     let transfer
     if(fold){
       const bindSum=(offset,size)=>group(fold,[{buffer:boxes[2]},{buffer:boxes[3]},{buffer:guide,offset,size}])
       beam={pipe:fold,group:bindSum(0,plan.bytes),accumulate:true}
       if(held)transfer={pipe:fold,group:bindSum(plan.offset,plan.tail)}
     }
     let light=lay?.[1]?await lay[1]:null
     if(turn!==generation)throw Error('Exposure interrupted')
     const read=resident&&offset+1<sequence.count?null:staging(Math.min(transferPixels,size)*16)
     if(read)temp.push(read);
     let budget=128*1024,nextRow=0
     return {dispose,resident,held,packed:!!fold,async band(w,h,y,rows,n,progress,checkCancel,start=0,target=null){
       const size=w*rows,params=data.params
       const retaining=keep>0&&y===0,base=retaining||fold?0:held
       if(keep){
         if(w!==width||h!==height||y!==nextRow||n!==1||start!==offset||!(rows>0&&y+rows<=h)||
            (retaining?rows!==keep:fold?size>stripPixels:w*(base+rows)>cap)||held&&(!(target instanceof Float32Array)||target.length!==3*area))
           throw RangeError('Invalid shutter band')
       }else if(size>262144)throw RangeError('Stripe too large');
       if(slide){params.set([w,h],1148);[g]=sceneGroup(pipe,world,moving,data);beam=mixed?.bind()}
       const validate=()=>{checkCancel();if(turn!==generation)throw Error('Exposure interrupted')}
       let rgb;
       const batchSize=()=>Math.min(16,Math.max(1,Math.floor(budget/size)));
       for(const {sample:first,count:batch,last} of passes(n,batchSize)){
         validate()
         const begin=performance.now();
         // u[1022] + u[1031] addresses the original image row.
         // Only u[1031] advances the destination in the GPU film.
         params.set([w,sequence?sensor:h,y-base+top,rows+base,start+first,batch,0],1020)
         params[1323]=retaining&&!fold?0:start
         const cmd=await traceBands(pipe,g,w,rows,params,turn,checkCancel,light,null,null,null,transfer&&!retaining?transfer:beam,retaining,base)
         light=null
         validate()
         if(!cmd)throw Error('Exposure interrupted')
         const map=last&&(!retaining||offset+1===sequence.count)
         rgb=await submit(cmd,map?read:null,size,validate,base*w,held?y*w:0,target,fold?retaining?0:plan.offset:-1)
         validate()
         if(keep){
           nextRow+=rows
           if(nextRow===h)Object.assign(sequence,{turn,next:start+batch,keep,w,h,origin:top,fullHeight:sensor})
         }
         progress(size*batch);
         const ms=performance.now()-begin;
         budget=Math.min(2097152,Math.max(32768,size*batch*Math.min(2,Math.max(.5,32/Math.max(1,ms)))));
       }
       return rgb
     }}
   }catch(error){dispose();throw error}
 }
 function memory(){
   const filmBytes=(boxes[3]?.size||0)+(guide?.size||0);
   return {bufferBytes:allocated,filmBytes,historyBytes:pictures,totalBytes:allocated+pictures}
 }
 function dispose(){
   lost=true
   sky.clear()
   ctx?.unconfigure?.()
   d.destroy()
 }
 return {name,capacity,previewCapacity,releaseFilm,relight,get panel(){return best.name},compiling,prepareStreet,painting,dressing,prewarm,deferRays,rayIssue,memory,timeWalk,dispose,motionGrid,plans:(world,params,ow,oh)=>{const query=queryFor(world,params);return gridKept(params,query,world)?'grid':paneKept(params,world)?'pane':plannable(params,query,ow,oh,world)?'list':swept(params)&&'scan'},label:"WebGPU",live,photo,shutterSpan:studioSpan,unveil,setPrints,adaptiveStill:true,splitBVH:true,canPresent:!!ctx,get liveCaustics(){return !lightFailed},get lost(){return lost}}
}
