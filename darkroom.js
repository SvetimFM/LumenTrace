import {districtViews} from './district-views.js?v=a24778a34563'
import {lensCentre} from './spatial.js?v=a24778a34563'
import {PlantStream,preparePlants} from './plant-stream.js?v=a24778a34563'
import {sectionPick} from './surface-frame.js?v=a24778a34563'
import {fixedShutter} from './shutter.js?v=a24778a34563'
import {tagActor,tagInstance,tagBed} from './actor-id.js?v=a24778a34563'
import {Refinement} from './refinement.js?v=a24778a34563'
import {spherical,coverage} from './coverage.js?v=a24778a34563'
import {deviceProfile,cpuFilm,stripHeight} from './device.js?v=a24778a34563'
import {watchScreen} from './highlights.js?v=a24778a34563'
import {filmAspect} from './gate.js?v=a24778a34563'
import {loadLens,lensKernel} from './lens-module.js?v=a24778a34563'
import {sceneFrame,primaryTree} from './scene-frame.js?v=a24778a34563'
import {dimensions,FilmBudget,RayBudget,StreetBudget,passes,sectionOnly,opaqueDistrict} from './transport.js?v=a24778a34563'
import {develop,engine,formats} from './world.js?v=a24778a34563';
import {districtView,cameraTree,detailView,withTraversal} from './streets.js?v=a24778a34563';
import {mapOf} from './years.js?v=a24778a34563';
import {mesh,takeMesh,geometryID,resolveDistrict} from './stream.js?v=a24778a34563';
import {loadPortrait} from './subjects.js?v=a24778a34563';
import {edgeAA,resolveBounces,resolveChecker} from './antialias.js?v=a24778a34563';
import {History} from './temporal.js?v=a24778a34563';
import {gpuPreview,queryFor} from './gpu.js?v=a24778a34563';
import {FrameLead} from './frame-lead.js?v=a24778a34563'
import {Warmth} from './warmth.js?v=a24778a34563'
import {syncWorker,prepareLight,prepareTables} from './residency.js?v=a24778a34563';
import {terrestrial} from './earth-flight.js?v=a24778a34563'
import {onSurvey} from './earth-survey.js?v=a24778a34563'
import {onGround} from './surroundings.js?v=a24778a34563'
// The viewfinder stays on WASM while the browser replaces a lost
// graphics process. Limit both the frequency and the total attempts.
const adapterDelays=[1000,5000,20000,60000,120000]
// After the lens reaches its safe working distance the eye stays put,
// while the inspection window and aperture can still change.
const inspectionKey=s=>s.inspect?[s.inspect.ratio,+s.inspect.deep,...(s.inspect.point||[])].join(':'):'';
// Do not enqueue more still samples while a mobile browser is in the
// background. The active revision is checked again on resuming.
function foreground(){
  return new Promise(resolve=>{
    const wake=()=>{
      if(document.hidden)return;
      document.removeEventListener('visibilitychange',wake);resolve()
    };
    document.addEventListener('visibilitychange',wake)
  })
}
// Round both axes the same way as dispatch, including for portrait screens.
export function nativeSide(w,h,dpr=1,capacity=3840*2160){
  const ar=Math.max(w/h,h/w);
  let n=Math.max(1,Math.min(3840,Math.round(Math.max(w,h)*dpr),Math.floor(Math.sqrt(capacity*ar))+1));
  while(n*Math.max(1,Math.round(n/ar))>capacity&&n>1)n--;
  return n
}
// Under sustained load keep the central sampling density independent
// of the number of traces. Still frames and Native never enter this path.
// How much of the last moving picture still covers a still exposure of n
// samples. The first few are noisier than what they replace.
const cover=n=>n<3?1:n>=9?0:(9-n)/7
// How much of the filter over the first samples of a still is left after n of
// them (dist/still.wgsl). The last picture is the bare sum.
const calm=(n,of)=>Math.max(0,Math.min(1,2-2*n/Math.min(of,24)))
const motionFloor=side=>Math.max(320,Math.ceil(side/6))
const motionCenter=side=>Math.min(side,Math.max(480,Math.ceil(.29*side)))
// A question may leave from elsewhere than the picture: along the straight
// line, without the glass of a mounted prime and set to infinity where no lens
// breathes, or from a few steps behind the camera. Or from where the camera
// is going to stand, with the lens as it will be set there.
export function posed({ideal,behind,from}={},params){
 if(!params||!ideal&&!behind&&!from)return null
 params=params.slice()
 if(ideal){params[35]=1e7;params[47]=0}
 behind?.forEach((v,i)=>params[30+i]-=v)
 if(from){params.set([0,...from.eye],29);params[35]=from.focus}
 return params
}
// The cone of a nearer plane is a little wider and holds every ray of a
// farther one. One serves while the focus follows its subject.
export const conePlane=focus=>2**Math.floor(Math.log2(focus))
export class Darkroom{
  constructor(canvas,feedback){
    this.viewfinder=canvas
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
    this.feedback=feedback;this.rev=0;this.id=0;this.pendingPick=0;this.team=[];this.tasks=[];
    this.covers=new Set();this.output=null;this.busy=false;this.frame=null;
    this.history=new History();this.edge=1;this.bright=true;this.lean=0;this.profile=deviceProfile();
    // A card that was short of memory gets no kernels on a guess.
    this.warmth=new Warmth(this.profile,device=>!this.lean&&!this.busy&&!this.quick&&!this.painting&&!this.disposed&&!globalThis.document?.hidden&&this.device===device)
    this.closing=new AbortController()
    // All viewports and captures share one district buffer budget.
    districtViews.limit=(this.profile.tier==='desktop'?16:8)*1024**2
    this.plants=new PlantStream(error=>{
      if(!this.scene||this.exporting||this.next?.deferred)return
      if(error){
        this.plantFallback=true
        console.warn('Preparing plant geometry locally',error)
      }
      this.resumeGeometry()
    })
  }
  resumeGeometry({district=false}={}){
    if(!this.scene||this.exporting||this.geometryError||this.next?.deferred)return
    // A district worker returning during a Raster pan is equivalent
    // to a cache hit in installView. History.write still rejects a cut,
    // a changed scene or an edit. Flowers and stills resolve afresh.
    if(!district||!this.requestedQuick||!this.rasterOnly||this.pendingGoal)this.history.clear()
    this.requestedGoal=this.pendingGoal
    this.update(this.scene,this.requestedQuick)
  }
  stopRefinement(){
    const current=this.goal
    if(!current)return
    this.goal=null
    current.wake?.()
  }
  refine({action='status',...options}={}){
    if(action==='start'){
      if(!this.scene||this.covers.size||this.exporting)throw Error('Wait until the viewfinder is available')
      const recipe=new Refinement(options)
      this.stopRefinement()
      this.requestedGoal=recipe
      this.update(this.scene)
    }else if(action==='pause'||action==='resume'){
      const goal=this.goal??this.pendingGoal
      if(!goal||goal.status==='complete')return this.refine()
      goal.pause=action==='pause'
      if(!goal.pause&&goal.wake&&this.device?.lost){
        // The paused GPU film was lost. Resume the same request from
        // sample zero on the replacement device or on the worker pool.
        this.redisplay()
      }else if(!goal.pause&&goal.wake){
        goal.status='rendering'
        const wake=goal.wake
        goal.wake=null
        wake()
      }
    }else if(action!=='status')throw Error('Unknown refinement control')
    const state=this.geometryError?{status:'failed',message:this.geometryError,samples:0,target:0}:
      (this.goal??this.pendingGoal)?.read()??{status:this.quick?'moving':this.busy||this.painting&&!this.rasterOnly||this.rasterOnly&&!this.device?'rendering':'idle',
      samples:this.quick||this.rasterOnly?0:this.output?.n??this.progressive??0,target:this.quick||this.rasterOnly?0:this.maxSamples}
    const active=this.device&&!this.device.lost?this.device:null
    const backend=active?.label||'WASM'
    const adapter=active?.name??lensKernel(this.previewAssets?.module)
    const fallback=this.rayError||(active?'':this.backend==='cpu'?'WASM selected':
      this.warming?'WebGPU pipeline compiling':this.probing?'Connecting to WebGPU':
      this.device?.lost?this.reason||'GPU device lost':this.goal?.n&&this.renderer()?'Continuing the WASM exposure':
      this.reason||'WebGPU unavailable')
    return {...state,loading:!!this.loadingGeometry,backend,adapter,fallback,
      resolution:this.sourceSize?.slice(),output:this.frameSize?.slice(),cacheBytes:this.viewBytes}
  }
  nextPass(f){
    if(this.next)return this.begin()
    if(this.goal?.pause){
      this.goal.status='paused'
      this.goal.wake=()=>{if(this.goal&&f.rev===this.rev)this.nextPass(f)}
      this.feedback('device');return
    }
    if(globalThis.document?.hidden){
      const id=this.id;this.busy=true
      foreground().then(()=>{if(this.id===id){this.busy=false;this.nextPass(f)}})
    }else this.start(this.full,this.sequence.next().value.sample,1)
  }
  renderer(s=this.scene){
    if(this.backend==='cpu')return null;
    const g=this.gpu;
    return g&&!g.lost&&!g.failed?.has(s?.type)?g:null
  }
  resolved(label,w,h,output=null,planned=false,display=output,surface=null){
    // A planned frame fills every output pixel. Its rays have no grid.
    const key=label+' · '+(planned?output.join('×')+' · '+Math.round(w*h/1000)+'k rays':w+'×'+h+(output?' ↑':''));
    const previous=this.frameSize,grid=this.temporalSize,old=this.surfaceSize;
    this.sourceSize=[w,h];this.frameSize=display||this.sourceSize;
    this.temporalSize=output;
    this.surfaceSize=planned?surface:output?this.sourceSize:null;
    if(key!==this.frame||this.frameSize[0]!==previous?.[0]||this.frameSize[1]!==previous?.[1]||
       grid?.[0]!==output?.[0]||grid?.[1]!==output?.[1]||
       this.surfaceSize?.[0]!==old?.[0]||this.surfaceSize?.[1]!==old?.[1]){
      this.frame=key;this.feedback('device')
    }
  }
  async portrait(){
    if(this.hasPortrait)return true;
    this.loadingPortrait??=loadPortrait().catch(()=>null);
    this.portraitMap=await this.loadingPortrait;this.loadingPortrait=null;
    return this.hasPortrait=!!this.portraitMap
  }
  // A film owns its backend until unlock. A lost adapter can be replaced
  // once the current job has finished on workers. Prevent a driver that
  // immediately loses each replacement from starting a reconnect loop.
  retryAdapter(){
    if(this.disposed||this.backend==='cpu'||this.adapterTimer!=null)return
    const delay=adapterDelays[this.adapterAttempt]
    if(delay==null)return
    this.adapterAttempt++
    this.adapterTimer=setTimeout(()=>{
      this.adapterTimer=null
      this.adapterPending=true
      this.recoverGPU()
    },delay)
  }
  recoverGPU(){
    if(this.disposed||this.exporting||this.probing)return
    if(this.adapterPending){
      this.adapterPending=false
      if(this.backend!=='cpu'&&(!this.gpu||this.gpu.lost))this.connectGPU(true)
      return
    }
    const lost=this.pendingLoss
    if(!lost)return
    this.pendingLoss=null
    if(this.backend==='cpu'||this.gpu!==lost||!lost.lost)return
    const now=performance.now()
    // A driver can lose several replacements before it stabilizes. Delay
    // the second and subsequent attempts. A device that survived 30 s
    // gets a fresh budget, independent of the time spent in retry timers.
    // A system that is short of memory takes the device away without a reason.
    // Whoever loses it again so soon asks for less.
    if(this.lastRecovery!=null&&now-this.lastRecovery<30000&&!lost.scarce){this.lean++;return this.retryAdapter()}
    this.adapterAttempt=0
    this.lastRecovery=now
    this.connectGPU(true)
  }
  // Never mix two estimators in a partially accumulated film. Carry only
  // the photographer's requested sampling target across a device change.
  redisplay(cleared=false){
    if(!this.scene||this.exporting)return
    const goal=this.goal??this.pendingGoal
    if(goal){
      // A late shader is an opportunity to accelerate a future exposure.
      // Once a requested film has a sample, its estimator owns it. A
      // queued pass will choose its device at begin(), after loading.
      if(!cleared&&(this.next||this.pendingGoal||goal.status==='complete'||goal.n&&(goal.pause||!this.device?.lost)))return
      const next=new Refinement({samples:goal.limit,noise:goal.noise,...goal.region})
      next.pause=goal.pause
      this.requestedGoal=next
    }
    this.update(this.scene,this.next?.quick??this.quick)
  }
  // Another screen under the window, or another wish for its highlights. While a photo
  // is exposed the question waits. The view is painted again after it anyway. A canvas
  // that was set up anew is empty, so that even a finished exposure starts again.
  relight(){
    if(!this.exporting&&this.gpu?.relight?.(this.bright))this.redisplay(true)
  }
  prepareStreet(basin=false){
    // The adapter and the district can arrive in either order.
    this.basinExpected=basin
    const g=this.gpu
    if(!this.lean&&this.backend!=='cpu'&&g?.canPresent&&!g.lost)g.prepareStreet?.(basin)
  }
  async init(head=false,liveStreet=false){
    const [wasm,atlas]=await Promise.all([
      loadLens(),
      fetch('./type.bin?v=a24778a34563').then(r=>r.arrayBuffer()).then(x=>new Uint8Array(x)),
      head?this.portrait():null
    ]);
    if(this.disposed)return
    // Behind a street or a window the Earth goes on. What satellites saw of it
    // may arrive after the first picture. The globe redraws by itself.
    const late=()=>{if(this.scene&&terrestrial(this.scene)||this.scene?.type===13)this.redisplay()}
    onSurvey(late,this.closing.signal);onGround(late,this.closing.signal)
    this.live=document.getElementById('liveGPU');
    watchScreen(()=>this.relight(),this.closing.signal)
    // A short tab switch should keep the view ready. After a longer
    // absence an explicit raster view can give back its history, shadow
    // maps and mirrors. An optical accumulation belongs to its owner.
    let away,eviction
    const cancel=()=>{clearTimeout(eviction);eviction=null}
    const canRelease=()=>this.rasterOnly&&this.detail==='raster'&&!this.covers.size&&
      !this.exporting&&!this.viewport&&!this.goal&&!this.requestedGoal&&!this.pendingGoal
    const {signal}=this.closing
    signal.addEventListener('abort',cancel,{once:true})
    document.addEventListener('visibilitychange',()=>{
      cancel()
      if(!document.hidden){away?.();away=null;return}
      if(this.profile.compact){away??=this.cover();return}
      if(canRelease())eviction=setTimeout(()=>{
        eviction=null
        if(document.hidden&&canRelease())away=this.cover(false,true)
      },30000)
    },{signal})
    this.previewAssets={module:wasm,atlas};
    this.connectGPU=async(recovery=false)=>{
      if(this.disposed||this.probing||this.exporting)return;
      if(this.adapterTimer!=null)clearTimeout(this.adapterTimer)
      this.adapterTimer=null;this.adapterPending=false
      if(!recovery||this.adapterAttempt==null)this.adapterAttempt=0
      if(!recovery){this.lastRecovery=null;this.lean=0}
      if(this.gpu?.lost)this.gpu.dispose?.()
      this.probing=true;if(!recovery)this.reason='';this.feedback('device');
      let g
      try{
        g=await gpuPreview(atlas,this.live,null,(why,recoverable,scarce)=>{
          if(!g||this.gpu!==g)return;
          this.reason=why;this.feedback('device');
          if(scarce){this.lean++;g.scarce=true}
          if(recoverable)this.pendingLoss=g
          this.redisplay()
          this.recoverGPU()
        },{bright:this.bright,lean:this.lean});
        if(this.disposed){g.dispose();return}
        if(g.lost)throw Object.assign(Error('GPU lost during initialization'),{adapterUnavailable:true})
        if(recovery)this.lastRecovery=performance.now()
        if(this.previewAssets.prints)g.setPrints(this.previewAssets.prints);
        this.gpu=g;this.photoFailed=false;this.reason='';
        this.optKey=null;this.gpuSpeed=null;
        if(liveStreet&&!this.scene&&!recovery)this.prepareStreet(this.basinExpected)
        // A late adapter must also accelerate the composition already on screen.
        if(this.backend!=='cpu')this.redisplay()
      }catch(error){
        g?.dispose()
        this.gpu=null;this.reason=error.message
        if(error.adapterUnavailable)this.retryAdapter()
      }
      finally{
        this.probing=false
        if(!this.disposed){this.feedback('device');this.recoverGPU()}
      }
    };
    this.workerBudget=this.profile.workers;
    this.ensureWorkers(1);
    if(this.backend!=='cpu'){
      const loading=this.connectGPU()
      // An explicit raster preview does not start an interim worker
      // exposure. Unsupported devices still use the normal fallback.
      if(this.detail==='raster')await loading
    }
  }
  // Only call on final departure. A cached page must be able to resume.
  dispose(){
    this.releasePose?.()
    this.warmth?.stop()
    clearTimeout(this.exposureTimer)
    if(this.disposed)return
    this.disposed=true
    this.closing.abort()
    if(this.adapterTimer!=null)clearTimeout(this.adapterTimer)
    this.adapterTimer=this.pendingLoss=this.warming=null
    this.adapterPending=false
    this.plants.stop()
    this.gpu?.dispose?.()
    this.gpu=this.device=null
    for(const w of this.team.splice(0)){
      w.onmessage=w.onerror=w.onmessageerror=null
      w.terminate()
    }
  }
  ensureWorkers(count=this.workerBudget){
    if(this.disposed||!count||this.team.length>=count)return;
    const {module,atlas,prints}=this.previewAssets;
    while(this.team.length<count){
      const w=new Worker('./trace-worker.js?v=a24778a34563',{type:'module'});
      w.onmessage=({data})=>this.complete(w,data);
      w.onerror=error=>{error.preventDefault?.();this.loseWorker(w,error)}
      w.onmessageerror=w.onerror
      w.postMessage({module,atlas});
      if(prints)w.postMessage({prints});
      this.team.push(w)
    }
  }
  // An unfinished strip is owned by exactly one lane until its reply.
  // Only resubmit current work. Old preview revisions must stay cancelled.
  loseWorker(w,error){
    const i=this.team.indexOf(w)
    if(i<0)return
    w.onmessage=w.onerror=w.onmessageerror=null
    w.terminate();this.team.splice(i,1)
    if(!i)this.pickResolve?.(null)
    this.reason=String(error.message||'Lens worker stopped').slice(0,180)
    const failure=Object.assign(Error(this.reason),{workerLost:true})
    for(const pending of w.requests?.splice(0)??[])pending.reject(failure)
    w.request=null
    if(w.strip?.id===this.id&&this.pendingFrame)this.tasks.unshift({...w.strip,buffer:null})
    w.strip=null
    this.workerBudget=Math.max(1,this.team.length)
    if(!this.team.length){
      // A broken module must not cause an unbounded worker restart loop.
      if(this.restarting){this.busy=false;this.feedback('error');return}
      this.restarting=true
      this.ensureWorkers(1)
    }
    this.feedback('device')
    for(const lane of this.team)this.send(lane)
  }
  releaseWorkers(){
    // Each pool member has its own WASM heap. Keep only worker zero for
    // picking and photo preparation when the worker film is inactive.
    if(!this.workerBudget||this.exporting||this.team.length<2||this.team.some(w=>w.request))return;
    for(const w of this.team.splice(1)){
      w.onmessage=w.onerror=null;w.terminate()
    }
  }
  setPrints(bytes){
    if(bytes.byteLength>18*320*180*4||bytes.byteLength%4)throw RangeError('Invalid gallery atlas');
    this.previewAssets.prints=bytes;
    this.history.clear();
    if(this.gpu&&!this.gpu.lost)this.gpu.setPrints(bytes);
    for(const w of this.team)w.postMessage({prints:bytes})
  }
  // Autofocus looks again on its own now and then. It never displaces a
  // question that the photographer or a tool has asked.
  async pick(x,y,deadline=0,spot=false,gate=null){
    if(gate?.idle)return this.asked?null:this.depthAt(x,y,deadline,spot,gate)
    this.asked=(this.asked||0)+1
    try{return await this.depthAt(x,y,deadline,spot,gate)}
    finally{this.asked--}
  }
  async depthAt(x,y,deadline,spot,gate){
    if(this.chart?.task)await this.chart.task
    if(this.next?.deferred)this.prepareFrame(this.next.scene,true);
    const source=this.observation,projection=this.projection,city=this.scene?.orbitProjection?projection?.city:this.city
    const sensor={x,y,w:this.canvas.clientWidth,h:this.canvas.clientHeight,...gate}
    // A pointer may arrive while the parent still covers an empty
    // resident slot. Resolve the captured request, never a later camera.
    const other=posed(gate??{},this.packed)
    const hit=this.loadingGeometry&&source?await this.pickAt(source,city,sensor,projection,spot):
      await this.surfacePick(source,city,sensor,projection,spot,deadline,this.geometry,this.dynamic,other??this.packed,other?-2-this.pendingPick:this.rev)
    // The worker can answer several frames after the pointer event.
    // Only surface addressing consumes this snapshot, never a save file.
    if(hit&&source)Object.defineProperty(hit,'observation',{value:source})
    return hit
  }
  // Continue a geographic pick in a freshly resolved survey before the
  // first presentation. A private revision prevents later strips using
  // this temporary camera. The selected ray is never a centre ray.
  async pickAt(s,city,gate,projection=null,spot=false){
    const {w,h}=gate
    const scene=typeof s.scene==='function'?s.scene():s
    const ticket=this.pendingPick
    this.plantPick?.abort()
    const controller=this.plantPick=new AbortController()
    try{
      if(!opaqueDistrict(scene))city=await resolveDistrict(scene,city,controller.signal)
      if(ticket!==this.pendingPick||controller.signal.aborted)return null
      if(!this.plantFallback)try{
        await preparePlants(scene,city,w/h,controller.signal,Math.max(960,w,h))
      }catch(error){
        if(!controller.signal.aborted)console.warn('Resolving planting locally',error)
      }
    }catch(error){
      if(controller.signal.aborted)return null
      throw error
    }finally{if(this.plantPick===controller)this.plantPick=null}
    if(controller.signal.aborted||ticket!==this.pendingPick)return null
    const frame=sceneFrame(s,{city,aspect:w/h,projection,side:Math.max(960,w,h)})
    return this.surfacePick(frame.request,city,gate,projection,spot,8000,frame.geometry,frame.dynamic,posed(gate,frame.params)??frame.params,-2-this.pendingPick)
  }
  async surfacePick(request,city,gate,projection,spot,deadline,geometry,dynamic,params,rev){
    const {x,y}=gate
    if(request&&params?.[1280]>0&&params[1280]*1e9<params[1327]){
      const source=request.scene()
      const pupil=source.inspect?.base?.through&&params[1342]
        ?(await prepareTables(this,params,geometry,dynamic,0,0)).params.subarray(1286,1290):null
      const local=sectionPick(source,gate,pupil)
      if(local)return local
    }
    if(gate.core)throw Error('Zoom in below 30 µm first.')
    let hit=await this.rayPick(x,y,deadline,spot,gate,geometry,dynamic,params,rev)
    // A coarse crown can omit a twig in front of the stem. Resolve the
    // nearest visible hit on the SAME optical ray and shutter sample before
    // issuing a permanent address. Superseding pointer events cancel it.
    if(!request||!city||hit?.[5]!==9||hit.instance==null||hit[9]<120||hit[9]>128)return hit
    const s=request.scene()
    if(s.type!==6)return hit
    const base=geometryID(s),g=mapOf(s),seen=new Set()
    if(!g)return hit
    while(hit?.[5]===9&&hit.instance!=null&&hit[9]>=120&&hit[9]<=128&&
          city.view.instance!==hit.instance&&!seen.has(hit.instance)&&seen.size<4){
      const ticket=this.pendingPick,instance=hit.instance
      seen.add(instance)
      const inspect={point:Array.from(hit.slice(2,5)),site:{instance},ratio:1}
      const view=detailView({...s,inspect})
      city=districtViews.get(g,base,view)??await mesh(s,g,view)
      if(ticket!==this.pendingPick)return null
      const frame=sceneFrame(request,{city,projection})
      hit=await this.rayPick(x,y,deadline,spot,gate,frame.geometry,frame.dynamic,posed(gate,frame.params)??frame.params,-2-ticket)
    }
    return hit
  }
  rayPick(x,y,deadline,spot,gate,geometry,dynamic,params,rev){
    const w=this.team[0];if(!params||!w||gate?.idle&&this.asked)return Promise.resolve(null);
    if(this.pickResolve)this.pickResolve(null);
    return new Promise(resolve=>{
      const patches=geometry?.patches
      let timer
      this.pickResolve=(hit,bed,meter,leaf,solid)=>{
        tagInstance(geometry,hit,solid)
        tagActor(dynamic,hit,leaf)
        if(hit&&spot)hit.meter=meter
        clearTimeout(timer)
        this.pickResolve=null
        tagBed(patches,hit,bed)
        resolve(hit)
      };
      if(deadline)timer=setTimeout(this.pickResolve,deadline,null)
      this.syncWorld(w,geometry,dynamic);w.postMessage({pick:++this.pendingPick,spot,rev,pack:params,at:[x,y,gate?.w??this.canvas.clientWidth,gate?.h??this.canvas.clientHeight,!!gate?.surface]});
      w.rev=rev
    })
  }
  get viewBytes(){return districtViews.bytes}
  get viewCount(){return districtViews.size}
  get viewBudget(){return districtViews.limit}
  set viewBudget(bytes){districtViews.limit=bytes}
  installView(base,city){
    districtViews.retain(this.mapData,city)
    this.city=city;this.cityKey=base+'|'+city.view.key;
    this.primary=this.near=this.primaryKey=this.nearKey=this.cone=this.treeSource=this.actorsKey=null;
    // More detail on the way through a place leaves its surfaces their names
    // and places. What rays have found out about them stays. Not so elsewhere.
    if(this.viewOf!==base||this.viewMap!==this.mapData)this.history.clear()
    this.viewOf=base;this.viewMap=this.mapData
  }
  refineView(scene,g,base,desired){
    if(this.refining)return;
    const task=mesh(scene,g,desired)
    const job=this.refining={base,g,key:desired.key};
    const finish=(city,error)=>{
      if(this.refining!==job)return
      this.refining=null
      const latest=this.scene
      if(this.exporting||this.mapData!==g||this.district!==base||
         latest?.type!==6||geometryID(latest)!==base)return
      // The camera may have crossed several cells during the build.
      // Only a failure at its current destination can stop a refinement.
      const next=detailView(latest)
      if(this.city.view.key===next.key)return
      if(next.key===job.key){
        if(error){
          this.pendingGoal=null
          this.loadingGeometry=false
          this.geometryError='Unable to load district detail. Retry refinement.'
          this.feedback('geometryError',this.geometryError)
          this.onRefinement?.()
          console.warn('District detail unavailable',error)
          return
        }
        // The active frame can use its result even at zero cache budget.
        this.installView(base,city)
      }
      this.resumeGeometry({district:true})
    }
    task.then(city=>finish(city),error=>finish(null,error))
  }
  // Borrow a viewport without creating a second scheduler, device, clock
  // or worker pool. Invalidate the outgoing frame before changing targets.
  bindDisplay(canvas,feedback,accept){
    const keys=['canvas','ctx','scene','feedback','projection','covers','deferred','accept',
      'geometry','dynamic','packed','observation','aspect','output','frame','still','maxSamples',
      'geometryError','viewport','displaySide','physicalSide','photoSide','destination','passGeo','passDyn','passPack','device','quick']
    const saved=Object.fromEntries(keys.map(k=>[k,this[k]]))
    const cancel=()=>{
      this.stopRefinement()
      this.plants.stop();this.plantPick?.abort();this.pendingGoal=null;this.loadingGeometry=false
      this.cancelCoverage()
      this.id++;this.rev++;this.tasks.length=0;this.next=this.pendingFrame=this.sequence=null
      this.busy=false;this.output=this.spare=this.frame=null
      this.history.clear();this.pickResolve?.(null)
    }
    cancel()
    this.covers=new Set();this.accept=accept;this.deferred=null;this.viewport=null
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false})
    this.feedback=(event,...args)=>{
      feedback(event,...args)
      if(this.goal)this.onRefinement?.()
    }
    this.aspect=filmAspect(this.scene,canvas.clientWidth,canvas.clientHeight)
    if(canvas!==this.viewfinder)this.live.hidden=true
    let bound=true
    return ()=>{
      if(!bound)return
      bound=false;cancel();Object.assign(this,saved)
      for(const w of this.team)w.rev=-1
    }
  }
  // Use the same queue when a control panel borrows the camera.
  // Moving a slider only replaces the pending pose. A detached panel
  // cannot receive more strips or consume a slot in the worker pool.
  outlet(canvas,feedback=()=>{}){
    let input,closed=false
    const restore=this.bindDisplay(canvas,feedback,scene=>scene===input)
    return {
      show:(scene,width,height,samples=4,draft=156)=>{
        if(closed)return
        input=scene
        this.viewport={width,height,draft};this.still=samples
        if(this.running)this.running.obsolete=true
        this.update(scene)
      },
      stop:(resume=true)=>{
        if(closed)return
        closed=true;restore()
        if(resume&&this.scene)this.update(this.scene)
      }
    }
  }
  // A covered viewport does not request samples.
  cover(keepWorkers=false,resumeMotion=false){
    this.releasePose?.()
    if(this.exporting)return ()=>{};
    this.stopRefinement()
    const moving=resumeMotion&&this.quick&&this.scene
    const token={};this.covers.add(token);
    this.deferred=this.next?.scene||this.deferred||((this.busy||this.quick||this.painting)&&this.scene);
    this.id++;this.tasks.length=0;this.next=this.pendingFrame=this.sequence=null;
    this.busy=false;this.history.clear();if(!keepWorkers)this.releaseWorkers();this.spare=null;
    if(!keepWorkers)this.device?.releaseFilm?.(this.rasterOnly&&this.detail==='raster');
    return (redraw=true)=>{
      if(!this.covers.delete(token)||this.covers.size||!this.deferred)return;
      const scene=this.deferred;this.deferred=null;
      if(redraw)this.update(scene,scene===moving)
    }
  }
  cancelCoverage(){
    this.chart?.controller.abort()
    this.chart=null
  }
  // Keep one pending request while the latest chart loads. A replaced
  // destination can never repaint the frame that superseded it.
  project(scene,quick){
    const width=this.viewport?.width||this.canvas.clientWidth
    const height=this.viewport?.height||this.canvas.clientHeight
    const key=[scene.key,scene.seed,width,height].join('/')
    if(this.chart?.key!==key){
      this.cancelCoverage()
      this.chart={key,controller:new AbortController(),resolve:coverage({width,height})}
    }
    const flight=this.chart
    flight.next={scene:this.asShown(scene,()=>structuredClone(scene)),quick}
    if(flight.task)return flight.task
    const load=async()=>{
      const {signal}=flight.controller
      try{
        while(flight.next&&!signal.aborted){
          const {scene,quick}=flight.next
          flight.next=null
          const ground={city:this.city,map:mapOf(scene)}
          const view=await flight.resolve(scene,{},{ground,side:Math.max(960,width,height)},signal)
          if(signal.aborted||flight.next||this.exporting||this.covers.size)continue
          this.projection=view.projection
          this.prepareFrame(view.scene,quick,false)
        }
      }catch(error){
        if(!signal.aborted){this.reason=error.message;this.feedback('error')}
      }finally{flight.task=null}
    }
    return flight.task=load()
  }
  // On a busy street the last submitted view can finish between
  // display callbacks. Reserve its successor without packing a pose.
  // The scene is live, so begin() takes the latest state at dispatch.
  // Never replace a waiting manual edit, still or new destination.
  acceptsMotion(scene){
    return !this.busy||!this.quick||!!this.streetMotion&&scene===this.scene&&!this.next
  }
  update(scene,quick=false,post=false){
    if(this.exporting||this.accept&&!this.accept(scene))return;
    if(this.exposureTimer!=null){clearTimeout(this.exposureTimer);this.exposureTimer=null}
    if(this.covers.size){this.deferred=scene;return}
    if(spherical(scene))return this.project(scene,quick)
    if(this.chart&&!scene.orbitProjection){this.cancelCoverage();this.projection=null}
    // While a frame is in flight only its successor will be visible.
    // Defer packing actors, camera matrices and lens tables until dispatch.
    if(this.busy&&quick&&this.quick&&scene===this.scene&&!post){
      this.next={scene,quick,deferred:true};return
    }
    this.prepareFrame(scene,quick,post)
  }
  // The finder shows a lens on its way to another distance. The scene
  // always holds the distance it is meant to reach.
  asShown(scene,draw){
    const {focus}=scene,{shown}=this
    if(shown?.scene!==scene)return draw()
    scene.focus=shown.focus
    try{return draw()}finally{scene.focus=focus}
  }
  prepareFrame(scene,quick,post=false){
    this.releasePose?.()
    this.geometryError=null
    const started=performance.now();
    const changed=this.scene?.type!==scene.type;
    // A new destination can arrive before the previous draft finishes.
    // Discard the remaining strips at the first worker response. A turn
    // within the same world must still finish, even under continuous input.
    const destination=[scene.type,scene.key,scene.seed,scene.lightField,scene.paneSite?.key,scene.orbitProjection?.city,scene.specimen?.mode,+!!scene.specimen?.pupal].join('/');
    if(this.streetBudget&&(!quick||scene!==this.scene||this.destination!==destination))this.streetBudget.lead=null
    if(this.destination!==destination){
      this.destination=destination;this.output=null;
      if(this.busy&&this.running?.id===this.id)this.running.obsolete=true
    }
    this.scene=scene;
    if(changed){this.histogramBins=null;this.gpuSpeed=null;this.photoFailed=false;this.frame=null;this.feedback('device')}
    if(!this.live.hidden||this.renderer()?.canPresent)post=false;
    if(post&&this.output&&!this.next?.deferred){this.draw(this.output);return}
    let waiting=false
    if(scene.type===6||scene.type===13)
      this.lodSide=Math.min(3840,Math.max(960,nativeSide(this.canvas.clientWidth||1,this.canvas.clientHeight||1,devicePixelRatio||1)));
    if(scene.type===6){
       const base=geometryID(scene),desired=detailView(scene),g=mapOf(scene);
       const cached=districtViews.get(g,base,desired)
       if(this.district!==base||this.mapData!==g){
         this.refining=null;this.district=base;this.mapData=g;
         const prepared=takeMesh(scene);
         this.installView(base,cached||prepared||districtView(scene,desired,g))
       }
       if(this.city.view.key!==desired.key){
         if(cached)this.installView(base,cached);
         else{
           this.refineView(scene,g,base,desired)
           waiting=true
         }
       }
    }
    const city=scene.orbitProjection?this.projection?.city:this.city
    const {width:W=this.canvas.clientWidth,height:H=this.canvas.clientHeight}=this.viewport??{},aspect=filmAspect(scene,W,H)
    // A raster preview sees the street's stems and the live pollinators.
    // Only an optical exposure, a pick or an inspection needs the linked mesh.
    const device=this.renderer(scene)
    const surface=this.detail==='raster'&&this.temporal&&device?.canPresent&&!device.motionError&&scene.type===6&&
      !this.requestedGoal&&!this.viewport&&!this.exporting&&!scene.inspect&&!scene.specimen&&!scene.optic&&!scene.orbitProjection
    if(surface)this.plants.stop()
    const available=surface?[]:this.plantFallback?null:this.plants.preview(scene,city,aspect,this.lodSide||1440)
    this.requestedQuick=quick
    this.loadingGeometry=waiting||!surface&&available!==null
    this.pendingGoal=this.loadingGeometry?this.requestedGoal:null
    // Parent coverage may be presented once as a draft. A final
    // accumulation starts from zero on the complete set of children.
    if(this.loadingGeometry){quick=true;this.requestedGoal=null}
    const frame=this.asShown(scene,()=>sceneFrame(scene,{projection:this.projection,city,quick,portrait:this.portraitMap,
      side:this.lodSide||1440,aspect,available,raster:surface,
      bounces:Math.min(10,this.bounces??10)}));
    this.actorsKey=frame.actorsKey;
    this.geometry=frame.geometry;this.dynamic=frame.dynamic;
    this.rev++;this.packed=frame.params;this.observation=frame.request;
    this.stopRefinement()
    const goal=this.goal=this.requestedGoal
    this.requestedGoal=null
    this.next={scene,quick,goal,cpu:performance.now()-started};if(!quick||!this.quick)this.feedback(quick?'move':'preview');
    if(!this.busy)this.begin()
  }
  // Evaluate the shutter on the original immutable observation. A
  // metering or pick request between passes must still see the centre.
  // A fixed, three-colour cloth exposure has three exact poses in one
  // correlated path packet and does not need additional host substeps.
  settledSample(index,n){
    const {observation,scene:s}=this
    if(n<=1||!s.shutter||s.type===10&&s.echo===2)return null
    if(!index)this.strata=fixedShutter(s,s,n,observation.world)
    const at=this.strata[index]?.resolve?.()?.scene??observation.scene()
    const {budget,frame}=observation
    const snap=sceneFrame(at,{...budget,samples:n,aspect:frame.camera.aspect,quick:false,instant:true,
       projection:this.projection,city:s.orbitProjection?this.projection?.city:this.city,portrait:this.portraitMap})
    let geometry=snap.geometry
    if(s.type===6){
      if(!at.inspect&&this.primary&&(geometry.source||geometry)===this.treeSource)
        geometry=withTraversal(geometry,this.primary)
      else geometry=primaryTree(at,geometry,!this.device?.canPresent||!!this.device.splitBVH)
    }
    return {geometry,dynamic:snap.dynamic,params:snap.params,scene:at}
  }
  // Wait for a complete picture and a pause in input. Starting the
  // expensive shader even once between two gestures can block WebKit's
  // GPU process. Requested films and native detail always go straight in.
  afterPause(device){
    this.exposureTimer=setTimeout(()=>{
      this.exposureTimer=null
      if(this.disposed||this.quick||this.busy||this.exporting||this.covers.size||
        !this.painting||this.renderer()!==device)return
      const job=device.compiling?.(this.geometry,this.packed,this.dynamic)
      if(job)this.watchKernel(device,job)
      else this.redisplay()
    },800)
    this.exposureTimer.unref?.()
  }
  watchKernel(device,pending){
    this.warming=pending
    const type=this.scene.type
    pending.then(()=>{
      if(this.warming!==pending)return
      this.warming=null
      if(this.renderer()===device&&!this.covers.size)this.redisplay()
    },error=>{
      if(this.warming!==pending)return
      this.warming=null
      if(type===6&&device.rayIssue?.(pending)){
        this.rayError=device.rayIssue(pending)
        this.feedback('device')
        if(this.renderer()===device&&!this.covers.size)this.redisplay()
        return
      }
      this.reason=String(error.message).slice(0,180)
      device.failed??=new Set()
      device.failed.add(type)
      this.feedback('device')
    })
  }
  previewDevice(quick=false){
    const device=this.renderer()
    this.painting=false
    const eligible=this.temporal&&!this.goal&&!this.viewport&&this.detail!=='native'&&device?.canPresent&&!device.motionError
    const requested=eligible&&this.detail==='raster'&&this.scene.type===6&&
      device.painting?.(this.geometry,this.packed,this.dynamic)
    this.rasterOnly=!!requested
    const direct=requested||eligible&&device.deferRays?.(this.geometry,this.packed,this.dynamic,quick)
    const pending=!direct&&device?.canPresent&&device.compiling?.(this.geometry,this.packed,this.dynamic,quick&&this.temporal)
    this.rayError=this.scene.type===6&&pending&&device.rayIssue?.(pending)||''
    if(!pending){
      this.warming=null
      if(this.scene?.orbitProjection)device?.prewarm?.('habitat')
      if(!direct)return device
    }
    // A driver can lose the large street pipeline after the view is
    // already running. Keep motion on the GPU. Let stills, inspection
    // and unsupported lenses go to the full worker renderer.
    if(this.rayError){
      this.warming=null
      if(!quick||this.goal||this.viewport||this.scene.inspect)return null
    }else if(pending&&this.warming!==pending)this.watchKernel(device,pending)
    // The painter of a street is ready long before the kernel of its rays.
    const painter=requested||(this.temporal&&this.detail!=='native'&&!device.motionError?device.painting?.(this.geometry,this.packed,this.dynamic):null)
    if(painter===true){
      this.painting=true
      const dressing=device.dressing?.(this.geometry,this.packed,this.dynamic)
      if(dressing&&this.dressing!==dressing){
        this.dressing=dressing
        dressing.then(()=>{if(this.painting&&this.renderer()===device&&!this.covers.size)this.redisplay()})
      }
      return device
    }
    if(painter&&this.painter!==painter){
      this.painter=painter
      painter.then(()=>{if(this.painter===painter&&this.renderer()===device&&!this.covers.size)this.redisplay()})
    }
    return null
  }
  begin(){
    if(this.next.deferred){
      const {scene,quick}=this.next;
      this.busy=false;return this.prepareFrame(scene,quick)
    }
    this.progressive=0
    let {quick,cpu=0}=this.next;const beginTime=performance.now();this.next=null;
    const W=this.viewport?.width??this.canvas.clientWidth,H=this.viewport?.height??this.canvas.clientHeight,ar=filmAspect(this.scene,W,H);
    // ResizeObserver also fires as hidden tabs and transient viewports collapse.
    // Leave the queue idle until a drawable viewport returns.
    if(!(W>1&&H>1)){this.busy=false;this.next={quick};return}
    this.aspect=ar;
    const previous=this.device;
    // While the shutter is waiting on a cold GPU, existing worker jobs
    // can finish, but the GPU belongs to the upcoming exposure.
    this.rasterOnly=false
    this.device=this.exporting?null:this.previewDevice(quick);
    if(previous&&previous!==this.device)previous.releaseFilm?.();
    if(this.rasterOnly&&!this.device){
      // The pending painter schedules redisplay on completion or error.
      this.quick=quick;this.busy=false
      return
    }
    this.physicalSide=this.viewport?Math.max(W,H):nativeSide(W,H,devicePixelRatio||1,this.device?.capacity);
    this.displaySide=this.viewport||this.goal||this.detail==='native'||!this.device?.previewCapacity?this.physicalSide:
      nativeSide(W,H,devicePixelRatio||1,this.device.previewCapacity);
    this.full=Math.min(1500,Math.max(910,this.displaySide));
    this.quick=quick;
    this.adaptiveStill=false;
    // Rain on a window is remembered as long as the lens looks at the window,
    // and a slide as long as it has a relief.
    const held={[this.scene.type===13]:'pane',[!!this.scene.specimen]:'scan'}.true
    const fleeting=held&&this.device?.plans?.(this.geometry,this.packed,1,1)!==held
    // At native detail every pixel of the globe has a ray, which leaves nothing to chance.
    const whole=!!this.scene.orbitProjection&&this.detail==='native'
    const temporal=!!(!whole&&!fleeting&&this.device?.canPresent&&!this.device.motionError&&this.temporal)
    this.reconstruct=temporal&&!!quick
    this.streetMotion=null
    if(this.reconstruct&&this.scene.type===6&&!this.scene.inspect&&!this.viewport&&!this.goal&&
       this.detail!=='native'&&this.device?.previewCapacity&&this.device.plans?.(this.geometry,this.packed,128,128)==='list'){
      const key=[this.displaySide,ar,this.target,this.detail].join('/')
      if(this.streetKey!==key||this.streetDevice!==this.device){
        this.streetKey=key;this.streetDevice=this.device
        const [w,h]=dimensions(ar,this.displaySide)
        this.streetBudget=new StreetBudget(w*h,this.profile.touch,this.detail==='fast'||this.rasterOnly,this.rasterOnly)
      }
      this.streetMotion=this.streetBudget
      this.displaySide=Math.min(this.displaySide,nativeSide(...dimensions(ar,this.displaySide),1,this.streetMotion.area))
    }
    // A view that comes to rest keeps its picture. A photo starts afresh.
    this.resting=temporal&&!quick&&(!!this.history.last||this.painting)&&!this.exporting
    if(!this.reconstruct&&!this.resting)this.history.clear();
    this.strata=null
    this.passGeo=this.geometry;this.passDyn=this.dynamic;
    if(this.scene.type===6&&this.geometry&&!this.rasterOnly){
      const s=this.scene,split=!this.device?.canPresent||!!this.device.splitBVH;
      const source=this.geometry.source||this.geometry,eye=s.distance?lensCentre(s):s.target
      const focus=this.packed[35]
      if(this.treeSource!==source){
        this.treeSource=source
        this.primary=this.near=this.primaryKey=this.nearKey=this.cone=null
      }
      if(!quick){
        // Curved lenses disable frustum culling. Only the eye position
        // affects traversal order, so refocusing or turning can reuse it.
        const optics=s.optic?['full']:[s.yaw,s.pitch,s.lens,focus,s.stop,s.sensor,inspectionKey(s)];
        const key=[this.cityKey,split,...eye,...optics].join('/');
        if(this.primaryKey!==key){this.primaryKey=key;this.primary=primaryTree({...s,focus},source,split)}
        this.passGeo=withTraversal(this.geometry,this.primary)
      }else if(!s.optic){
        const near=conePlane(focus)
        const key=[this.cityKey,split,s.lens,s.sensor,s.stop,near,inspectionKey(s)].join('/');
        const c=this.cone;
        if(!c||c.key!==key||Math.abs(s.yaw-c.yaw)+Math.abs(s.pitch-c.pitch)>.15||
          Math.hypot(...eye.map((x,j)=>x-c.origin[j]))>4){
          this.cone={key,origin:eye.slice(),yaw:s.yaw,pitch:s.pitch,
            tree:cameraTree(source,{...s,focus:near},formats[s.sensor||0],true,split)}
        }
        this.passGeo=withTraversal(this.geometry,this.cone.tree)
      }else if(Math.hypot(eye[0],eye[2])>75||eye[1]>50){
        // Motion reuses a complete hierarchy ordered for the last 20 m cell.
        const key=[this.cityKey,split,...eye.map(x=>Math.round(x/20))].join('/');
        if(this.nearKey!==key){this.nearKey=key;this.near=cameraTree(source,{...s,optic:1},formats[0],false,split)}
        this.passGeo=withTraversal(this.geometry,this.near)
      }
    }
    const native=!!this.viewport||!!this.goal||this.detail==='native',fast=this.detail==='fast',side=this.displaySide;
    if(this.device?.canPresent){
      this.photoSide=this.physicalSide;this.full=side;this.spare=null;
      // An expensive view can exceed the budget even at the normal floor.
      // Open a lower gear only after measuring sustained overload. Output
      // size and temporal histories are kept intact as tracing density varies.
      const stage=[this.scene.type,this.target,this.detail,this.reconstruct,side].join('/');
      if(this.budgetStage!==stage||this.budgetDevice!==this.device){
        this.budgetStage=stage;this.budgetDevice=this.device;
        this.relief=false;this.motionStamp=0;this.cadence=null
      }
      const mobile=this.device.previewCapacity&&this.profile.tier!=='desktop';
      const base=mobile?(this.profile.compact?512:672):832;
      this.detailFloor=Math.min(side,Math.max(base,Math.ceil(.48*side)));
      // On first entry, a close lit mesh can cover the whole sensor in
      // one step. Start with the existing reduced grid instead of queuing
      // two expensive full-frame launches before the first timing sample.
      const p=this.packed
      const dense=this.reconstruct&&this.passGeo?.detail&&p[1084]&&
        .14*p[33]>.25*p[45]*Math.hypot(p[30],p[31],p[32])
      if(dense&&!this.denseView&&!native){
        this.relief=true
        this.gpuSpeed=Math.min(this.gpuSpeed||side,motionFloor(side))
        this.cadence=null
      }
      if(quick)this.denseView=!!dense
      const floor=this.reconstruct?(this.relief?motionFloor(side):this.detailFloor):
        Math.max(mobile?base:1440,Math.ceil((mobile ? .54 : .7)*side));
      this.floor=native?side:Math.min(side,fast?Math.min(480,floor):floor);
      const initial=mobile?(this.profile.compact?720:960):fast?960:this.reconstruct?1440:side;
      const speed=Math.max(this.floor,Math.min(side,this.gpuSpeed||initial));
      if(quick)this.gpuSpeed=speed
      return this.accelerated(quick?speed:side,cpu+performance.now()-beginTime)
    }
    // All worker views use the same area controller. Never lower the
    // geometry LOD or change the camera to meet a frame-time target.
    const street=this.scene.type===6;
    if(native)this.full=side;
    else if(street)this.full=Math.min(side,fast?1280:1920);
    else if(this.geometry)this.full=Math.min(side,fast?768:1050);
    else this.full=Math.min(side,this.full);
    this.photoSide=this.full;
    const plan=cpuFilm(this.profile,fast);
    // Let the CPU pixel budget determine settled desktop detail in the
    // forest and studio too. Keep photo defaults and motion independent.
    if(!native&&!fast&&this.geometry&&this.profile.tier==='desktop')this.full=Math.min(side,2560);
    if(!native)this.full=Math.min(this.full,nativeSide(W,H,devicePixelRatio||1,plan.area));
    const stage=[this.destination,this.detail,this.target,side,ar].join('/');
    if(this.workerStage!==stage){
      this.workerStage=stage;this.stripCost=[];
      this.checker=false;this.headroom=0;
      const area=n=>Math.max(1,Math.floor(Math.min(n,this.full)**2/Math.max(ar,1/ar)));
      this.workerBudgetGrid=new FilmBudget({pixels:area(plan.initial),
        min:area(plan.floor),max:area(street?1280:864),ms:820/(this.target||60)});
    }
    const grid=this.workerBudgetGrid.grid(...dimensions(ar,this.full));
    const draft=Math.min(this.full,this.viewport?.draft??plan.draft);
    this.frameCost=cpu+performance.now()-beginTime;
    this.autoSamples=native?Infinity:plan.samples;
    this.start(quick?(native?side:Math.max(...grid)):this.arriving?Math.min(320,draft):draft,0,0)
  }
  syncWorld(w,geometry,dynamic){syncWorker(w,geometry,dynamic)}
  fps(height){
    const now=performance.now();
    if(!this.lastFrame||now-this.lastFrame>520){this.firstFrame=now;this.frames=0}
    this.lastFrame=now;this.frames++;
    if(now-this.firstFrame>=360){
      this.feedback('frames',(this.frames-1)*1000/(now-this.firstFrame),height);
      this.frames=1;this.firstFrame=now
    }
  }
  // Rays for the next planned frame. One budget per view keeps its last value
  // when only the size of the window changes.
  // kind: how the rays are spread (plans in gpu.js). In a street they bring only
  // light, which every surface remembers: half of them cost a third of a
  // decibel. A small world also shows its reflections by them.
  rayBudget(device,[w,h],kind=this.rayKind){
    const stage=[this.budgetStage,w,h,this.rayKind=kind].join('/')
    if(this.rayStage!==stage||this.rayDevice!==device){
      const old=this.rayDevice===device?this.rays?.pixels:0
      this.rayStage=stage;this.rayDevice=device
      // A beam reads one value per pixel, and light only fills in the rest.
      const max=Math.max(4096,Math.floor(kind==='scan'?w*h:w*h/4)),small=device.previewCapacity&&this.profile.tier!=='desktop'
      // The first few submissions may all precede a usable timer reading.
      // A touch screen can show 1.2 M pixels but an ordinary tablet street
      // only paints about 0.1–0.2 M new surface samples each frame.
      // Start in that range. After the first budget, retain the learned
      // scale through a resize. Still and native grids are independent.
      const available=this.streetMotion&&this.profile.touch?2e5:1.6e6
      const share=old?this.rays.share:Math.min(1,Math.sqrt(available/(w*h)))
      this.rays=new RayBudget({min:Math.min(max,kind==='scan'?max>>4:small?6144:kind==='list'?8192:16384),max,
        ms:this.streetMotion?.allowance(this.target)??.8*1000/this.target,
        pixels:Math.min(max,old||(kind==='scan'?max>>1:small?16384:65536)),share})
      this.gaugeAt=0
    }
    return this.rays
  }
  // Bring a moving picture to rest: a few more frames of the same view, with
  // more rays than motion can afford. The last one stays on the screen until
  // the still exposure behind it is better. False without such a picture.
  async settleView(device,params,tables,show,obsolete){
    const out=dimensions(this.aspect,this.displaySide)
    const kind=this.detail!=='native'&&device.plans?.(this.passGeo,params,...out)
    if(!kind)return false
    const rays=this.rayBudget(device,out,kind),area=out[0]*out[1]
    const grid=new FilmBudget({pixels:kind==='scan'?area:Math.min(area/4,Math.max(3*rays.pixels,area/40)),max:area}).grid(...out)
    // More readings of a beam resolve more atoms than the list of a moving one.
    if(sectionOnly(params)){
      tables=await prepareTables(this,params,this.passGeo,this.passDyn,...grid)
      if(obsolete())return false
      params=tables.params
    }
    let kept=false
    // The frames keep their size, so that the still can hand its light back.
    // At rest, resolve the full live grid even if the last moving
    // frame had to reduce its coverage. This is the final raster image.
    const share=this.rasterOnly?1:rays.share
    const aspect=kind==='list'&&!this.goal&&!this.viewport?this.aspect:0
    for(let i=0;i<Math.min(16,8/share);i++){
      const p=params.slice()
      if(!this.passGeo)p[10]=0
      p.set(grid,1020);p[1106]=share
      // A view that opens at rest has no picture yet. The painter makes one.
      if(!this.history.write(p,this.scene,...out,device,undefined,true,aspect)&&(i||!this.painting)){this.history.clear();return kept}
      const shown=await device.live(this.passGeo,this.passDyn,p,...grid,this.scene,-1,false,
        tables&&{...tables,params:p},null,show,obsolete,{},this.rasterOnly?'only':this.painting&&!this.warming)
      if(shown===false||obsolete())return kept
      kept=shown?.painted?shown:true
    }
    return kept
  }
  pace(rays,gauge,held,count,ms,share){
    // Without a GPU clock the fence is the only witness, and it often waits
    // for a display tick. Then only react to frames that miss their tick.
    if(!gauge){
      const period=1000/this.target
      if(count)rays.record(count,ms>.8*period&&ms<1.2*period?rays.ms:ms)
      // A street can already move while the exposure kernel is being
      // compiled. On devices without timestamps it still needs a budget.
      else rays.measure({rays:0,frameMs:ms,traceMs:0,share},held)
    }else if(gauge.submitted!==this.gaugeAt){
      this.gaugeAt=gauge.submitted
      rays.measure(gauge,held)
    }
  }
  adjust(size,ms,gpu,timing){
    if(this.detail==='native')return;
    if(!gpu){
      const [w,h]=dimensions(this.aspect,size);
      const grid=this.workerBudgetGrid;
      grid.record(w*h,ms);
      if(this.geometry&&this.profile.tier==='desktop'&&this.detail!=='fast'){
        // At the floor a dense frame can cost twice as much as the next
        // checker frame. Switching on pixel count alone alternates the two
        // every frame. Return only once the measured ray budget can sustain
        // a dense grid, with some margin for the next turn.
        if(!this.checker)this.checker=grid.pixels===grid.min&&ms>grid.ms*1.1;
        else{
          const ample=grid.pixels>=2.4*grid.min&&ms<grid.ms*1.1;
          // A small viewport can reach its maximum before this threshold.
          const capped=grid.pixels===grid.max&&ms<grid.ms*.4;
          this.headroom=ample||capped?this.headroom+1:0;
          if(this.headroom>=4){
            this.checker=false;this.headroom=0;
            grid.pixels=Math.max(grid.min,Math.round(.5*grid.pixels))
          }
        }
      }
      return
    }
    if(this.reconstruct){
      // Hysteresis prevents resize churn and ignores the first shader compile.
      const now=timing?.now??performance.now();
      // Distinguish an idle pause from a very expensive frame. The latter
      // still needs downscaling when every fence takes over half a second.
      if(!this.motionStamp||now-this.motionStamp>Math.max(520,ms*1.4+80)){
        this.motionStamp=now;this.cadence=null;return
      }
      // A late fence from a different grid must not undo the last change.
      if(timing&&this.gpuSpeed&&size!==this.gpuSpeed)return
      const previous=this.motionStamp
      this.motionStamp=now
      const period=1000/this.target
      // A warmed submission longer than five refresh periods is already
      // far outside the hysteresis band. Path work scales with film area.
      if(ms>period*5){
        this.cadence=null
        this.relief=true
        const next=size*Math.max(.21,Math.sqrt(1.2*period/ms))
        this.gpuSpeed=Math.min(this.displaySide,Math.max(motionFloor(this.displaySide),Math.round(next/16)*16))
        return
      }
      // Browsers often deliver two neighbouring GPU fences on
      // display ticks. Track completed cadence and queue age across
      // a whole window. A full refresh alone is not an overrun.
      if(this.cadence?.size!==size)this.cadence={size,start:previous,frames:0,age:0,cost:0,slow:0}
      const c=this.cadence
      c.frames++
      c.age+=Math.min(3,(timing?.latency??ms)/period)
      c.cost+=Math.min(3,ms/period)
      c.slow=ms>period*1.29?c.slow+1:0
      if(c.slow<3&&c.frames<16)return
      this.cadence=null
      const cadence=(now-c.start)/(period*c.frames)
      const cost=c.cost/c.frames,age=c.age/c.frames
      let scale=1
      if(c.slow>=3||cost>1.22||age>2.05){
        scale=Math.max(.76,Math.sqrt(.85/Math.max(cost,ms/period,age*.60)))
      }else if(age>1.64||cost>1.065||(cadence>1.048&&cost>.91)){
        scale=.92
      }else if(cost<.79&&age<1.11){
        scale=cost<.65&&size<this.detailFloor*.75?1.2:1.125
      }else if(cadence<1.026&&cost<1.04&&age<1.49&&size<this.detailFloor*.92){
        scale=1.08
      }
      if(scale===1)return
      const next=Math.round(size*scale/16)*16
      if(scale<1&&next<this.detailFloor)this.relief=true
      if(scale>1&&next>=this.detailFloor)this.relief=false
      const lower=this.relief?Math.min(this.floor,motionFloor(this.displaySide)):this.floor
      this.gpuSpeed=Math.max(lower,Math.min(this.displaySide,next))
      return
    }
    const ratio=Math.sqrt((820/this.target)/Math.max(1,ms));
    const step=32;
    const next=step*Math.round(size*(Math.abs(ratio-1)<.10?1:Math.max(.78,Math.min(1.12,ratio)))/step);
    this.gpuSpeed=Math.min(this.displaySide,Math.max(this.floor,next))
  }
  async accelerated(size,cpu){
    this.busy=true;const id=++this.id;this.tasks.length=0;
    const ar=this.aspect,device=this.device,sceneType=this.scene.type;
    try{
      const start=performance.now();
      let params=this.packed,tables=null;
      if(!sectionOnly(params)&&(!this.passGeo||this.scene.optic))this.camera??=engine(this.previewAssets.module);
      if(!sectionOnly(params)&&!this.passGeo){
        this.camera.set(params)
        tables=this.camera.prepare(true,0,0,device.liveCaustics)
        params=tables.params
        if(this.quick)params[10]=0;
      }else if(!sectionOnly(params)&&this.scene.optic){
        const key=JSON.stringify(this.scene.profile||null)+'/'+this.scene.optic+' '+this.scene.focus+' '+this.scene.stop;
        if(key!==this.optKey){this.camera.set(params);const data=this.camera.prepare().params;this.optics=data.subarray(560,1016);this.chief=data.subarray(1064,1080);this.optKey=key}
        params.set(this.optics,560);params.set(this.chief,1064)
      }
      params[1083]=this.edge===2?1.35:this.edge;
      const out=this.reconstruct?dimensions(ar,this.displaySide):null
      const kind=out&&this.detail!=='native'&&device.plans?.(this.passGeo,params,...out)
      const rays=kind?this.rayBudget(device,out,kind):null
      const center=out&&this.relief?Math.max(size,motionCenter(this.displaySide)):size
      const grid=rays?rays.grid(...out):dimensions(ar,center)
      // Jitter follows the central density. The viewfinder and Test walk
      // report the physical dispatch size, including peripheral savings.
      if(out){params.set(grid,1020);params[1106]=rays?.share??1;this.history.write(params,this.scene,...out,device,undefined,!!rays,this.streetMotion?ar:0)}
      const [w,h]=out&&!rays&&device.motionGrid?device.motionGrid(params,grid,out,this.detail,size):grid;
      if(sectionOnly(params)||params[1329]>0||params[1]===13&&params[1342]){
        tables=await prepareTables(this,params,this.passGeo,this.passDyn,w,h,device.liveCaustics)
        if(id!==this.id)return
        params=tables.params
      }
      const stage=this.budgetStage,pipelined=this.quick,street=this.streetMotion,plantBytes=this.passGeo?.bytes??0,beds=this.passGeo?.ids?.length??0;
      // A live desktop Raster frame has no shutter or convergence
      // work to protect. Regular motion keeps advancing the clock.
      const late=pipelined&&street?.rasterOnly&&!this.profile.touch&&this.latePose!==false
      const lead=late?(street.lead??=new FrameLead()):null
      let finished=false,wake
      const complete=(submitted,service,gauge,work)=>{
        finished=true;wake?.()
        if(!this.quick||this.exporting||this.device!==device||this.scene.type!==sceneType||this.budgetStage!==stage)return;
        const now=performance.now();
        // CPU preparation and GPU execution overlap while walking. Bound
        // the estimate by wall time and guard against batched callbacks.
        const latency=now-start+cpu;
        lead?.observe(now,service,submitted-start+cpu)
        const cost=pipelined&&service>0?Math.min(latency,Math.max(submitted-start+cpu,service,latency*.5)):latency;
        this.measureFrame?.({now,submitted,w,h,size:out||[w,h],...work,prepareMs:cpu,submitMs:submitted-start,
          fenceMs:service,latencyMs:latency,costMs:cost,plantBytes,beds})
        if(rays){
          // Without GPU timestamps, the completed frame still gives
          // us the whole cost of a Raster view. There were no rays to
          // subtract. Keep the CPU and queue costs in that estimate.
          const direct=street?.rasterOnly&&work?.samples===0&&service>0
          const reading=gauge||(direct&&{submitted,rays:0,frameMs:cost,traceMs:0,share:work.share})
          street?.pace(reading?rays:null,this.target,gauge?service:cost)
          this.pace(rays,reading,submitted-start+cpu,work?.samples??(params[1019]&1024?0:w*h),cost,work?.share)
          street?.record(rays,reading)
        }
        else this.adjust(size,cost,true,{now,latency})
        this.fps(rays?out[1]:h)
      };
      const show=this.canvas!==this.viewfinder?source=>{
        if(id!==this.id)return
        if(this.canvas.width!==source.width)this.canvas.width=source.width
        if(this.canvas.height!==source.height)this.canvas.height=source.height
        this.ctx.drawImage(source,0,0)
      }:null
      // Finish one motion frame even under continuous input. A queued view
      // can preempt a native still between GPU submissions.
      const obsolete=()=>this.id!==id||(!pipelined&&!!this.next)
      const kept=this.resting&&await this.settleView(device,params,tables,show,obsolete)
      if(this.id!==id)return
      // A painted view has no rays yet. An exposure would wait for them, minutes
      // on a new card, and hold up the view that somebody has asked for since.
      if(this.next&&(kept||this.painting))return this.begin()
      // The still exposure waits for its kernel. Then the view is shown again.
      const waits=kept&&this.painting
      const panel=!show&&pipelined&&out&&this.edge?street?.presentation(...out,ar):null
      const result=kept||await device.live(this.passGeo,this.passDyn,params,w,h,this.scene,-1,false,tables,pipelined?complete:null,show,obsolete,undefined,this.rasterOnly?'only':!!street?.raster,panel,
        !show&&pipelined?street?.reflection:undefined,!show&&pipelined?street?.surfaceDetail:undefined);
      if(this.id!==id)return;
      if(result===false&&this.next)return this.begin()
      // live() has waited for the previous submission. Its successor
      // is now on the GPU. Leave the next pose mutable until it's due.
      // Manual edits, covers, a still or a fast fence end the wait.
      if(lead&&!finished&&result?.painted&&!show&&(!this.next||this.next.deferred)&&!this.disposed){
        const ms=lead.wait(performance.now())
        if(ms){
          await new Promise(resolve=>{
            const timer=setTimeout(resolve,ms)
            wake=this.releasePose=()=>{clearTimeout(timer);resolve()}
          })
          if(this.releasePose===wake)this.releasePose=null
          wake=null
          if(this.id!==id)return
        }
      }
      this.live.hidden=!!show;
      this.pendingFrame=this.output=null;
      if(result?.painted)this.resolved(this.rasterOnly?device.label+' · Raster':device.label,...result.painted,out,false,result.presented)
      else{
        // The ray list and the visible surfaces of a planned frame
        // have different dimensions. Only the latter feeds upscaling.
        const surface=kind==='list'&&(params[1019]&32)?[params[1036],params[1037]]:null
        this.resolved(device.label,w,h,out,!!rays,result?.presented,surface)
      }
      this.feedback('present');
      if(this.next)return this.begin();
      this.releaseWorkers();
      if(waits&&!this.warming&&!this.rasterOnly)this.afterPause(device)
      if(this.quick||waits){this.busy=false;return}
      const goal=this.goal
      this.adaptiveStill=!!(device.adaptiveStill&&(goal?goal.noise>0:!this.still));
      const roi=goal?.region
      params.set([goal?.noise||0,roi?.x??.5,roi?.y??.5,roi?.radius||0],1330)
      params[1082]=+this.adaptiveStill;
      const [width,height]=dimensions(ar,this.displaySide),n=this.maxSamples=goal?.limit||this.still||(this.scene.preset==='after-rain'?48:this.adaptiveStill?24:16);
      if(sectionOnly(params)&&(width!==w||height!==h)){
        tables=await prepareTables(this,params,this.passGeo,this.passDyn,width,height)
        if(id!==this.id)return
        params=tables.params
      }
      for(const {sample:i,last} of passes(n)){
        if(globalThis.document?.hidden){
          await foreground();
          if(this.id!==id)return;
          if(this.next)return this.begin()
        }
        const meter=!!(goal?.noise&&(last||(i+1)%4===0))||!show&&!!this.metering&&(last||i===3||i===15||(i+1)%64===0);
        const timed=this.settledSample(i,n)
        if(timed){
          const p=timed.params
          p.set(params.subarray(1330,1334),1330)
          p[1082]=params[1082];p[1083]=params[1083]
          tables=null;params=p
          if(!timed.geometry&&!sectionOnly(p)&&(sceneType!==4||device.liveCaustics)){
            // Reuse the panorama and leave caustic work on the device.
            this.camera.set(p)
            tables=this.camera.prepare(true,0,0,device.liveCaustics)
            params=tables.params
          }else if(!timed.geometry||timed.scene.optic||sectionOnly(p)||p[1]===13&&p[1342]){
            tables=await prepareTables(this,p,timed.geometry,timed.dynamic,width,height)
            if(id!==this.id)return
            if(this.next)return this.begin()
            params=tables.params
          }
        }
        const sum=await device.live(timed?.geometry??this.passGeo,timed?.dynamic??this.passDyn,
          params,width,height,timed?.scene??this.scene,i,meter,tables,null,show,obsolete,kept?{cover:cover(i+1),calm:this.adaptiveStill?calm(i+1,n):0}:null);
        if(this.id!==id)return;
        if(this.next)return this.begin();
        this.progressive=i+1
        if(goal&&sum?.quiet!=null)goal.quiet=sum.quiet
        goal?.progress(i+1)
        if(goal||!i||(i+1)%4===0)this.feedback('render',i+1,n);
        if(sum?.bins){this.histogramBins=sum.bins;this.feedback('meter')}
        else if(sum){
          this.output={w:width,h:height,n,rev:this.rev,quality:1,sum,image:new ImageData(width,height)};
          const f=this.output;develop(f.image.data,f.sum,f.w,f.h,f.n,this.scene,0,f.h,false)
        }
        if(goal?.status==='complete'){await device.unveil?.();break}
        if(goal?.pause&&this.goal===goal){
          goal.status='paused';this.feedback('device')
          await new Promise(resolve=>{goal.wake=resolve})
          if(this.id!==id)return
          if(this.next)return this.begin()
        }
      }
      this.busy=false;this.feedback('ready',this.progressive,n)
      if(!this.quick)this.warmth?.rest(device,queryFor(this.geometry,this.packed))
    }catch(error){
      if(this.id!==id)return;
      const message=String(error.message).slice(0,180);
      if(this.reconstruct&&error.motionFilter&&!device.lost&&!device.motionError){
        // If an optional filter cannot be created, keep the base ray tracer.
        device.motionError=message;this.history.clear();this.busy=false;this.feedback('device');
        if(this.next)this.begin();else this.update(this.scene,this.next?.quick??this.quick);
        return
      }
      this.reason=message;
      (device.failed??=new Set()).add(sceneType);this.frame=null;
      this.busy=false;this.live.hidden=true;this.feedback('device');
      if(this.next)this.begin();else this.update(this.scene,this.next?.quick??this.quick)
    }
  }
  request(w,message){
    return new Promise((resolve,reject)=>{
      ;(w.requests??=[]).push({resolve,reject})
      w.request=w.requests[0]
      try{w.postMessage({...message,special:true})}
      catch(error){this.loseWorker(w,error)}
    })
  }
  lock(keepPreview=false){
    this.releasePose?.()
    this.stopRefinement()
    this.plants.stop();this.plantPick?.abort();this.pendingGoal=null;this.loadingGeometry=false
    if(keepPreview&&!this.device){this.exporting=true;return}
    this.history.clear();this.id++;this.tasks.length=0;this.next=null;this.exporting=true;this.busy=true;
    this.pendingFrame=null;this.output=null;this.spare=null
  }
  unlock(){
    this.exporting=false;this.busy=false;this.gpu?.relight?.(this.bright);this.update(this.scene);this.recoverGPU()
  }
  start(size,sample,quality){
    this.ensureWorkers();
    this.busy=true;
    this.startTime=performance.now();const ar=this.aspect;
    const [w,h]=dimensions(ar,size);
    const m={id:++this.id,w,h,sample,quality,rev:this.rev};
    if(sample===0){
      const reuse=this.spare?.w===w&&this.spare.h===h?this.spare:null;
      this.spare=null;
      this.pendingFrame={w,h,n:0,rev:this.rev,quality,sum:reuse?.sum||new Float32Array(w*h*3),image:reuse?.image||new ImageData(w,h)};
    }
    this.passPack=this.packed;this.running=m;
    if(quality){
      const timed=this.settledSample(sample,this.maxSamples)
      if(timed){
        this.passGeo=timed.geometry;this.passDyn=timed.dynamic;this.passPack=timed.params
        m.rev=this.rev+'@'+sample
      }
    }
    // The initial draft is disposable too. Its sums never enter the
    // progressive sequence, which starts from a fresh full-density film.
    const interlace=!quality&&this.detail!=='native'&&this.geometry&&this.scene.type>=6&&w>4&&
      (!this.quick||this.detail==='fast'||this.profile.tier!=='desktop'||this.checker);
    if(interlace)m.quality=-1;
    const block=stripHeight(w,h,this.team.length,this.stripCost[m.quality+1],interlace);
    // A separate guide lives only as long as this disposable draft.
    const kind=this.passPack?.[1]
    if(!quality&&w*block<=131072&&(kind>=7&&kind<=9||this.passPack?.[1084]>0&&(kind===6||kind===12||kind===13)))
      m.bounceGuide=true
    this.tasks.length=0;this.remaining=0;
    for(let y=0;y<h;y+=block){this.tasks.push({...m,y,rows:Math.min(block,h-y)});this.remaining++}
    // Deliver the centre of the first dense pass as it arrives. Partial
    // rows are display-only. Picking, metering and exports keep using the
    // last complete frame. Never blend drafts into the linear film.
    const draft=this.output;
    if(quality>0&&!sample&&!this.quick&&draft?.rev===this.rev&&draft.quality===0&&
       draft.w*draft.h*3<w*h&&this.remaining>=8&&this.ctx.drawImage&&globalThis.document?.createElement){
      this.tasks.sort((a,b)=>Math.abs(a.y*2+a.rows-h)-Math.abs(b.y*2+b.rows-h));
      const mid=this.goal?.region?Math.min(h-1,Math.floor(this.goal.region.y*h)):h>>1;
      this.pendingFrame.scan={draft,ready:new Uint8Array(h),top:mid,bottom:mid,first:mid,last:mid,stamp:this.startTime}
    }
    if(quality>0&&this.goal)this.goal.order(this.tasks,w,h)
    if(quality>0&&kind===4&&this.team.length>1){
      // Keep these rows private while older workers finish stale strips.
      // A takeover can cancel this pass without touching its replacement.
      const tasks=this.tasks.splice(0)
      const active=()=>this.id===m.id&&!this.next
      const release=()=>{
        if(this.id!==m.id)return
        if(this.next){this.busy=false;this.begin();return}
        this.tasks.push(...tasks)
        for(const w of this.team)this.send(w)
      }
      prepareLight(this,this.passPack,m.rev,active).then(release,error=>{
        if(active())console.warn('Rebuilding caustics locally',error)
        release()
      })
    }else for(const w of this.team)this.send(w)
  }
  reveal(f,y,rows){
    const {w,h,scan}=f;
    scan.ready.fill(1,y,y+rows);
    while(scan.top&&scan.ready[scan.top-1])scan.top--;
    while(scan.bottom<h&&scan.ready[scan.bottom])scan.bottom++;
    const now=performance.now();
    if(now-scan.stamp<50||scan.first-scan.top+scan.bottom-scan.last<Math.max(8,h/32)||document.hidden)return;
    if(scan.first===scan.last){
      // Preserve the small backing image across the one canvas resize.
      const tmp=document.createElement('canvas'),d=scan.draft;
      tmp.width=d.w;tmp.height=d.h;
      tmp.getContext('2d',{alpha:false}).putImageData(d.image,0,0);
      this.canvas.width=w;this.canvas.height=h;
      this.ctx.drawImage(tmp,0,0,w,h);tmp.width=tmp.height=1;
      this.frame='WASM · refining';this.feedback('device')
    }
    const band=(y,end)=>{
      if(y>=end)return;
      develop(f.image.data.subarray(y*w*4,end*w*4),f.sum.subarray(y*w*3,end*w*3),w,end-y,1,this.scene,y,h,true,true);
      this.ctx.putImageData(f.image,0,0,0,y,w,end-y)
    };
    band(scan.top,scan.first);band(scan.last,scan.bottom);
    scan.first=scan.top;scan.last=scan.bottom;scan.stamp=now
  }
  send(w){
    if(w.occupied||!this.tasks.length)return;
    let m=this.tasks.shift();w.occupied=true;
    this.syncWorld(w,this.passGeo,this.passDyn);if(w.rev!==m.rev){w.rev=m.rev;m.pack=this.passPack}
    const bytes=m.w*m.rows*(m.bounceGuide?24:12);
    if(w.buffer?.byteLength>=bytes&&w.buffer.byteLength<=Math.max(65536,bytes*2))m.buffer=w.buffer;
    w.buffer=null;
    w.strip=m
    try{w.postMessage(m,m.buffer?[m.buffer]:[])}
    catch(error){this.loseWorker(w,error)}
  }
  complete(w,m){
    this.restarting=false
    if(m.special){
      const r=w.requests.shift();w.request=w.requests[0]||null;
      if(m.error)r.reject(Error(m.error));else r.resolve(m);return
    }
    if(m.pick){
      if(m.pick===this.pendingPick&&this.pickResolve){
        for(const key of ['local','part','actorRest','panes','ray'])if(m[key])m.result[key]=m[key]
        this.pickResolve(m.result,m.bed,m.meter,m.leaf,m.solid)
        this.pickResolve=null
      }
      return
    }
    w.strip=null;w.occupied=false;w.buffer=m.pixels.buffer;
    if(m.id!==this.id){this.send(w);return}
    const r=this.running,f=this.pendingFrame;
    const slot=r.quality+1;
    if(m.ms>0){
      const cost=m.ms*3/m.pixels.length,old=this.stripCost[slot];
      this.stripCost[slot]=old ? .85*old+.15*cost : cost
    }
    if(this.next&&(r.obsolete||r.quality>0||!this.quick&&this.next.quick)){f.pass=null;this.busy=false;this.begin();return}
    let p=m.pixels;
    if(m.guide&&r.bounceGuide){
      f.guide??=new Float32Array(f.sum.length)
      f.guide.set(m.guide,m.y*r.w*3)
    }
    if(!r.sample)f.sum.set(p,m.y*r.w*3);
    else{
      // Only expose complete passes to the shutter and the color controls.
      f.pass??=new Float32Array(f.sum.length);
      f.pass.set(p,m.y*r.w*3)
    }
    // send() may transfer and detach the completed strip's buffer.
    const rows=p.length/(r.w*3);
    this.send(w);
    if(--this.remaining){
      if(f.scan&&!this.next)this.reveal(f,m.y,rows);
      return
    }
    f.scan=null;
    if(f.guide){resolveBounces(f.sum,f.guide,f.w,f.h);f.guide=null}
    if(r.quality<0)resolveChecker(f.sum,f.w,f.h);
    if(r.quality>0&&!this.next&&this.goal){
      this.goal.measure(f)
      this.goal.progress(f.n+1)
      if(this.goal.status==='complete')this.maxSamples=f.n+1
    }
    if(r.sample)for(let j=0;j<f.sum.length;j++)f.sum[j]+=f.pass[j];
    if(this.quick&&this.output?.quality===0&&this.output!==f&&f.w===this.output.w&&f.h===this.output.h)this.spare=this.output;
    f.n++;this.output=f;
    // At this point every strip has arrived and the sums are immutable.
    // Recycle the finished pass as filter scratch, never during a post edit.
    if(r.quality<=0||f.n<=4||f.n%3===0||f.n===this.maxSamples)this.draw(f,f.pass);
    if(f.n===this.maxSamples)f.pass=null;
    this.busy=false;
    if(this.quick){
      this.measureFrame?.({now:performance.now(),w:f.w,h:f.h,size:[f.w,f.h],checker:r.quality<0});
      this.fps(f.h);this.adjust(Math.max(f.w,f.h),performance.now()-this.startTime+this.frameCost,false)
    }
    if(this.next){this.begin();return}
    if(r.quality<=0){
      if(this.quick)return;
      this.maxSamples=this.goal?.limit||this.still||Math.min(this.autoSamples,this.scene.preset==='after-rain'?16:this.geometry?10:this.scene.type===1?24:this.scene.disp>0?9:15);
      this.sequence=passes(this.maxSamples);
      this.start(this.full,this.sequence.next().value.sample,1);return
    }
    this.feedback(f.n>=this.maxSamples?'ready':'render',f.n,this.maxSamples);
    if(f.n<this.maxSamples)this.nextPass(f)
  }
  draw(f,scratch=null){
    if(globalThis.document?.hidden&&!this.viewport){
      if(!this.waitingPrint)foreground().then(()=>{
        const pending=this.waitingPrint
        this.waitingPrint=null
        if(pending?.id===this.id&&pending.frame===this.output&&!this.exporting)this.draw(pending.frame)
      })
      this.waitingPrint={id:this.id,frame:f}
      return
    }
    this.histogramBins=null;
    // A white balance or exposure edit just repainted the entire draft.
    const scan=this.pendingFrame?.scan;
    if(scan?.draft===f)scan.first=scan.last=this.pendingFrame.h>>1;
    if(this.canvas.width!==f.w||this.canvas.height!==f.h){this.canvas.width=f.w;this.canvas.height=f.h}
    develop(f.image.data,f.sum,f.w,f.h,f.n,this.scene,0,f.h,false,this.quick&&!!this.passGeo,scratch);
    const strength=(this.edge===2?1.35:this.edge)*Math.max(0,(8-f.n)/7);
    if(strength)this.aaRows=edgeAA(f.image.data,f.w,f.h,strength,this.aaRows);
    this.ctx.putImageData(f.image,0,0);this.live.hidden=true;
    this.resolved(!this.quick&&f.quality===0?'WASM draft':'WASM',f.w,f.h);this.feedback('present');
  }
}
