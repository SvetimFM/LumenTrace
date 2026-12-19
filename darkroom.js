import {deviceProfile,cpuFilm,stripHeight} from './device.js?v=a2675409e454'
import {loadLens} from './lens-module.js?v=a2675409e454'
import {sceneFrame,primaryTree} from './scene-frame.js?v=a2675409e454'
import {dimensions,FilmBudget,passes} from './transport.js?v=a2675409e454'
import {develop,engine,formats} from './world.js?v=a2675409e454';
import {buildCity,moving,cameraTree,places,detailView} from './streets.js?v=a2675409e454';
import {mesh,takeMesh,geometryID} from './stream.js?v=a2675409e454';
import {loadPortrait} from './subjects.js?v=a2675409e454';
import {geometryKey} from './stage.js?v=a2675409e454';
import {edgeAA,resolveChecker} from './antialias.js?v=a2675409e454';
import {History} from './temporal.js?v=a2675409e454';
import {gpuPreview} from './gpu.js?v=a2675409e454';
import {syncWorker} from './residency.js?v=a2675409e454';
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
export class Darkroom{
  constructor(canvas,feedback){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
    this.feedback=feedback;this.rev=0;this.id=0;this.pendingPick=0;this.team=[];this.tasks=[];
    this.covers=new Set();this.output=null;this.busy=false;this.frame=null;
    this.history=new History();this.edge=1;this.profile=deviceProfile();
    // One map's neighbouring detail tiers, including the active mesh. Limit
    // resident district BVHs to 8 MiB on small devices, 16 MiB otherwise.
    this.views=new Map();
    this.viewBudget=(this.profile.tier==='desktop'?16:8)*1024**2;
    this.viewBytes=0;
  }
  renderer(s=this.scene){
    if(this.backend==='cpu')return null;
    const g=this.gpu;
    return g&&!g.lost&&!g.failed?.has(s?.type)?g:null
  }
  resolved(label,w,h,output=null){
    const key=label+' · '+w+'×'+h+(output?' ↑':'');
    this.sourceSize=[w,h];this.frameSize=output||this.sourceSize;
    if(key!==this.frame){this.frame=key;this.feedback('device')}
  }
  async portrait(){
    if(this.hasPortrait)return true;
    this.loadingPortrait??=loadPortrait().catch(()=>null);
    this.portraitMap=await this.loadingPortrait;this.loadingPortrait=null;
    return this.hasPortrait=!!this.portraitMap
  }
  async init(head=false){
    const [wasm,atlas]=await Promise.all([
      loadLens(),
      fetch('./type.bin?v=a2675409e454').then(r=>r.arrayBuffer()).then(x=>new Uint8Array(x)),
      head?this.portrait():null
    ]);
    this.live=document.getElementById('liveGPU');
    this.previewAssets={module:wasm,atlas};
    this.connectGPU=async()=>{
      if(this.probing||this.exporting)return;
      this.probing=true;this.reason='';this.feedback('device');
      try{
        const g=await gpuPreview(atlas,this.live,null,why=>{
          if(this.gpu!==g)return;
          this.reason=why;this.feedback('device');
          if(this.scene&&!this.exporting)this.update(this.scene,this.next?.quick??this.quick)
        });
        if(this.previewAssets.prints)g.setPrints(this.previewAssets.prints);
        this.gpu=g;this.photoFailed=false;
        this.optKey=null;this.gpuSpeed=null;
        // A late adapter must also accelerate the composition already on screen.
        if(this.scene&&this.backend!=='cpu'&&!this.exporting)this.update(this.scene,this.next?.quick??this.quick)
      }catch(error){this.gpu=null;this.reason=error.message}
      finally{
        this.probing=false;this.feedback('device');
      }
    };
    this.workerBudget=this.profile.workers;
    this.ensureWorkers(1);
    if(this.backend!=='cpu')this.connectGPU()
  }
  ensureWorkers(count=this.workerBudget){
    if(!count||this.team.length>=count)return;
    const {module,atlas,prints}=this.previewAssets;
    while(this.team.length<count){
      const w=new Worker('./trace-worker.js?v=a2675409e454',{type:'module'});
      w.onmessage=({data})=>this.complete(w,data);
      w.onerror=()=>{
        if(w===this.team[0])this.pickResolve?.(null)
        if(w.request){w.request.reject(Error('Worker stopped'));w.request=null}else this.feedback('error')
      };
      w.postMessage({module,atlas});
      if(prints)w.postMessage({prints});
      this.team.push(w)
    }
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
  pick(x,y,deadline=0,spot=false){
    if(this.next?.deferred)this.prepareFrame(this.next.scene,true);
    let w=this.team[0];if(!this.packed||!w)return Promise.resolve(null);
    if(this.pickResolve)this.pickResolve(null);
    return new Promise(resolve=>{
      const patches=this.geometry?.patches
      let timer
      this.pickResolve=(hit,bed,meter)=>{
        if(hit&&spot)hit.meter=meter
        clearTimeout(timer)
        this.pickResolve=null
        if(hit&&patches?.[bed])hit.patch=patches[bed]
        else if(hit&&patches&&bed===-1)hit.district=true
        resolve(hit)
      };
      if(deadline)timer=setTimeout(this.pickResolve,deadline,null)
      this.syncWorld(w,this.geometry,this.dynamic);w.postMessage({pick:++this.pendingPick,spot,rev:this.rev,pack:this.packed,at:[x,y,this.canvas.clientWidth,this.canvas.clientHeight]});
      w.rev=this.rev
    })
  }
  cacheView(base,city){
    const key=base+'|'+city.view.key;
    this.viewBytes+=city.static.byteLength-(this.views.get(key)?.static.byteLength||0);
    this.views.delete(key);this.views.set(key,city);
    while(this.views.size>1&&(this.views.size>4||this.viewBytes>this.viewBudget)){
      const oldest=this.views.keys().next().value;
      this.viewBytes-=this.views.get(oldest).static.byteLength;this.views.delete(oldest)
    }
  }
  installView(base,city){
    this.cacheView(base,city);
    this.city=city;this.cityKey=base+'|'+city.view.key;
    this.primary=this.near=this.primaryKey=this.nearKey=this.cone=this.actorsKey=null;
    this.history.clear()
  }
  refineView(scene,g,base,desired){
    if(this.refining||typeof Worker==='undefined')return;
    const job=this.refining={base,g,key:desired.key};
    mesh(scene,g,desired).then(city=>{
      if(this.refining!==job)return;
      this.refining=null;
      if(this.mapData!==g||this.district!==base)return;
      this.cacheView(base,city);
      const latest=this.scene;
      if(this.exporting||latest.type!==6||geometryID(latest)!==base)return;
      // The camera can cross several LOD cells while a worker is occupied.
      // If its destination changed, request just the latest missing mesh.
      const next=detailView(latest,this.lodSide);
      if(this.city.view.key!==next.key)this.update(latest,this.next?.quick??this.quick)
    }).catch(e=>{
      if(this.refining===job)this.refining=null;
      console.warn('District detail unavailable',e)
    })
  }
  // Only the active instrument spends samples. Retain the last visible
  // image, geometry and picking worker while a slide or orbit covers it.
  // The returned function is idempotent across landing, close and error.
  cover(keepWorkers=false){
    if(this.exporting)return ()=>{};
    const token={};this.covers.add(token);
    this.deferred=this.next?.scene||this.deferred||((this.busy||this.quick)&&this.scene);
    this.id++;this.tasks.length=0;this.next=this.pendingFrame=this.sequence=null;
    this.busy=false;this.history.clear();if(!keepWorkers)this.releaseWorkers();this.spare=null;
    if(!keepWorkers)this.device?.releaseFilm?.();
    return (redraw=true)=>{
      if(!this.covers.delete(token)||this.covers.size||!this.deferred)return;
      const scene=this.deferred;this.deferred=null;
      if(redraw)this.update(scene)
    }
  }
  update(scene,quick=false,post=false){
    if(this.exporting)return;
    if(this.covers.size){this.deferred=scene;return}
    // While a frame is in flight only its successor will be visible.
    // Defer packing actors, camera matrices and lens tables until dispatch.
    if(this.busy&&quick&&this.quick&&scene===this.scene&&!post){
      this.next={scene,quick,deferred:true};return
    }
    this.prepareFrame(scene,quick,post)
  }
  prepareFrame(scene,quick,post=false){
    const started=performance.now();
    const changed=this.scene?.type!==scene.type;
    // A new destination can arrive before the previous draft finishes.
    // Discard the remaining strips at the first worker response. A turn
    // within the same world must still finish, even under continuous input.
    const destination=[scene.type,scene.key,scene.seed,scene.lightField,scene.paneSite?.key].join('/');
    if(this.destination!==destination){
      this.destination=destination;this.output=null;
      if(this.busy&&this.running?.id===this.id)this.running.obsolete=true
    }
    this.scene=scene;
    if(changed){this.histogramBins=null;this.gpuSpeed=null;this.photoFailed=false;this.frame=null;this.feedback('device')}
    if(!this.live.hidden||this.renderer()?.canPresent)post=false;
    if(post&&this.output&&!this.next?.deferred){this.draw(this.output);return}
    if(scene.type===6||scene.type===13)
      this.lodSide=Math.min(3840,Math.max(960,nativeSide(this.canvas.clientWidth||1,this.canvas.clientHeight||1,devicePixelRatio||1)));
    if(scene.type===6){
       const side=this.lodSide;
       const base=geometryID(scene),desired=detailView(scene,side),g=places.get(scene.key);
       if(this.mapData!==g){this.views.clear();this.viewBytes=0}
       const cached=this.views.get(base+'|'+desired.key);
       if(this.district!==base||this.mapData!==g){
         this.refining=null;this.district=base;this.mapData=g;
         const prepared=takeMesh(scene);
         this.installView(base,cached||prepared||buildCity(scene,desired))
       }
       if(this.city.view.key!==desired.key){
         if(cached)this.installView(base,cached);
         else this.refineView(scene,g,base,desired)
       }
       const key=this.cityKey;
       // LOD tracks the output, not the adaptive tracing grid. Movement is
       // sampled at every displayed frame, even on high refresh rate screens.
       const rev=[key,geometryKey(scene),scene.people,scene.traffic,scene.wildlife??1,scene.shutter,scene.time,quick,scene.forecast,scene.weatherStrength,scene.rain,scene.weather,scene.alt,scene.wind,scene.date,scene.lens,scene.sensor,inspectionKey(scene),side,...scene.target.map(v=>quick?Math.round(v*5):v)].join('/');
       if(rev!==this.actorsKey){this.actorsKey=rev;this.actors=moving(scene,this.city,quick,side)}
    }else{this.actorsKey=this.actors=null}
    const frame=sceneFrame(scene,{city:this.city,actors:this.actors,quick,portrait:this.portraitMap,
      side:this.lodSide||1440,aspect:this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight),
      bounces:Math.min(10,this.bounces??10)});
    this.geometry=frame.geometry;this.dynamic=frame.dynamic;
    this.rev++;this.packed=frame.params;
    this.next={scene,quick,cpu:performance.now()-started};if(!quick||!this.quick)this.feedback(quick?'move':'preview');
    if(!this.busy)this.begin()
  }
  previewDevice(){
    const device=this.renderer()
    const pending=device?.canPresent&&device.compiling?.(this.geometry,this.packed)
    if(!pending){this.warming=null;return device}
    if(this.warming!==pending){
      this.warming=pending
      const type=this.scene.type
      pending.then(()=>{
        if(this.warming!==pending)return
        this.warming=null
        if(this.renderer()===device&&!this.exporting&&!this.covers.size)
          this.update(this.scene,this.next?.quick??this.quick)
      },error=>{
        if(this.warming!==pending)return
        this.warming=null
        this.reason=String(error.message).slice(0,180)
        device.failed??=new Set()
        device.failed.add(type)
        this.feedback('device')
      })
    }
    return null
  }
  begin(){
    if(this.next.deferred){
      const {scene,quick}=this.next;
      this.busy=false;return this.prepareFrame(scene,quick)
    }
    let {quick,cpu=0}=this.next;const beginTime=performance.now();this.next=null;
    const W=this.canvas.clientWidth,H=this.canvas.clientHeight,ar=W/H;
    // ResizeObserver also fires as hidden tabs and transient viewports collapse.
    // Leave the queue idle until a drawable viewport returns.
    if(!(W>1&&H>1)){this.busy=false;this.next={quick};return}
    this.aspect=ar;
    const previous=this.device;
    // While the shutter is waiting on a cold GPU, existing worker jobs
    // can finish, but the GPU belongs to the upcoming exposure.
    this.device=this.exporting?null:this.previewDevice();
    if(previous&&previous!==this.device)previous.releaseFilm?.();
    this.physicalSide=nativeSide(W,H,devicePixelRatio||1,this.device?.capacity);
    this.displaySide=this.detail==='native'||!this.device?.previewCapacity?this.physicalSide:
      nativeSide(W,H,devicePixelRatio||1,this.device.previewCapacity);
    this.full=Math.min(1500,Math.max(910,this.displaySide));
    this.quick=quick;
    this.adaptiveStill=false;
    this.reconstruct=!!(this.scene.type!==13&&this.device?.canPresent&&!this.device.motionError&&quick&&this.temporal);
    if(!this.reconstruct)this.history.clear();
    this.passGeo=this.geometry;this.passDyn=this.dynamic;
    if(this.scene.type===6&&this.geometry&&!this.geometry.detail){
      const s=this.scene,split=!this.device?.canPresent||!!this.device.splitBVH;
      if(!quick){
        // Curved lenses disable frustum culling. Only the eye position
        // affects traversal order, so refocusing or turning can reuse it.
        const optics=s.optic?['full']:[s.yaw,s.pitch,s.lens,s.focus,s.stop,s.sensor,inspectionKey(s)];
        const key=[this.cityKey,split,...s.target,...optics].join('/');
        if(this.primaryKey!==key){this.primaryKey=key;this.primary=primaryTree(s,this.geometry,split)}
        this.passGeo=this.primary
      }else if(!s.optic){
        const key=[this.cityKey,split,s.lens,s.sensor,s.stop,s.focus,inspectionKey(s)].join('/');
        const c=this.cone;
        if(!c||c.key!==key||Math.abs(s.yaw-c.yaw)+Math.abs(s.pitch-c.pitch)>.15||
          Math.hypot(...s.target.map((x,j)=>x-c.origin[j]))>4){
          this.cone={key,origin:s.target.slice(),yaw:s.yaw,pitch:s.pitch,
            tree:cameraTree(this.geometry,s,formats[s.sensor||0],true,split)}
        }
        this.passGeo=this.cone.tree
      }else if(Math.hypot(s.target[0],s.target[2])>75||s.target[1]>50){
        // Motion reuses a complete hierarchy ordered for the last 20 m cell.
        const key=[this.cityKey,split,...s.target.map(x=>Math.round(x/20))].join('/');
        if(this.nearKey!==key){this.nearKey=key;this.near=cameraTree(this.geometry,{...s,optic:1},formats[0],false,split)}
        this.passGeo=this.near
      }
    }
    const native=this.detail==='native',fast=this.detail==='fast',side=this.displaySide;
    if(this.device?.canPresent){
      this.photoSide=this.physicalSide;this.full=side;this.spare=null;
      // An expensive view can exceed the budget even at the normal floor.
      // Open a lower gear only after measuring sustained overload. Output
      // size and temporal histories are kept intact as tracing density varies.
      const stage=[this.scene.type,this.target,this.detail,this.reconstruct,side].join('/');
      if(this.budgetStage!==stage||this.budgetDevice!==this.device){
        this.budgetStage=stage;this.budgetDevice=this.device;
        this.relief=false;this.motionStamp=0;this.meanCost=0;this.stable=0
      }
      const mobile=this.device.previewCapacity&&this.profile.tier!=='desktop';
      const base=mobile?(this.profile.compact?512:672):832;
      this.detailFloor=Math.min(side,Math.max(base,Math.ceil(.48*side)));
      const floor=this.reconstruct?(this.relief?Math.max(480,Math.ceil(.29*side)):this.detailFloor):
        Math.max(mobile?base:1440,Math.ceil((mobile ? .54 : .7)*side));
      this.floor=native?side:Math.min(side,fast?480:floor);
      const initial=mobile?(this.profile.compact?720:960):fast?960:this.reconstruct?1440:side;
      const speed=Math.max(this.floor,Math.min(side,this.gpuSpeed||initial));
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
    const draft=Math.min(this.full,plan.draft);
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
  adjust(size,ms,gpu){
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
      const now=performance.now();
      // Distinguish an idle pause from a very expensive frame. The latter
      // still needs downscaling when every fence takes over half a second.
      if(!this.motionStamp||now-this.motionStamp>Math.max(520,ms*1.4+80)){
        this.motionStamp=now;this.meanCost=0;this.stable=0;return
      }
      this.motionStamp=now;
      const budget=840/this.target;
      const cost=Math.min(3*budget,ms);
      this.meanCost=this.meanCost ? .76*this.meanCost+.24*cost : cost;
      const rate=this.meanCost/budget;
      const direction=rate>=1.08?-1:rate<=.76?1:0;
      if(this.lastDirection!==direction){this.stable=0;this.lastDirection=direction}
      if(!direction||++this.stable<(rate>1.30?3:8))return;
      if(this.detail==='detail'){
        if(rate>1.17&&size<=this.detailFloor)this.relief=true;
        else if(rate<.76&&size>=this.detailFloor)this.relief=false
      }
      const scale=Math.min(1.125,Math.max(.76,1/Math.sqrt(rate)));
      const lower=this.relief?Math.min(this.floor,Math.max(480,Math.ceil(.29*this.displaySide))):this.floor;
      // For small viewports quantization to 64 pixels can hold the same
      // value indefinitely, even when every measured frame is over budget.
      const next=Math.round(size*scale/16)*16;
      this.gpuSpeed=Math.max(lower,Math.min(this.displaySide,next));
      this.stable=0;this.meanCost=0;return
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
      if(!this.passGeo||this.scene.optic)this.camera??=engine(this.previewAssets.module);
      if(!this.passGeo){
        // Live caustics have their own GPU passes. Keep CPU reference
        // photon tracing out of the interactive frame budget.
        if(this.quick&&sceneType===4&&device.liveCaustics)params[1026]=1;
        this.camera.set(params);tables=this.camera.prepare(true);params=tables.params;
        tables.gpuLight=params[1026]===1;
        if(this.quick)params[10]=0;
      }else if(this.scene.optic){
        const key=JSON.stringify(this.scene.profile||null)+'/'+this.scene.optic+' '+this.scene.focus+' '+this.scene.stop;
        if(key!==this.optKey){this.camera.set(params);const data=this.camera.prepare().params;this.optics=data.subarray(560,1016);this.chief=data.subarray(1064,1080);this.optKey=key}
        params.set(this.optics,560);params.set(this.chief,1064)
      }
      params[1083]=this.edge===2?1.35:this.edge;
      const grid=dimensions(ar,size),out=this.reconstruct?dimensions(ar,this.displaySide):null;
      // Jitter follows the central density. The viewfinder and Test walk
      // report the physical dispatch size, including peripheral savings.
      if(out){params.set(grid,1020);this.history.write(params,this.scene,...out,device)}
      const [w,h]=out&&device.motionGrid?device.motionGrid(params,grid,out,this.detail):grid;
      const pipelined=this.quick;
      const complete=(submitted,service)=>{
        if(!this.quick||this.exporting||this.device!==device||this.scene.type!==sceneType)return;
        const now=performance.now();
        this.measureFrame?.({now,w,h,size:out||[w,h]});
        // CPU preparation and GPU execution overlap while walking. Bound
        // the estimate by wall time and guard against batched callbacks.
        const latency=now-start+cpu;
        const cost=pipelined&&service>0?Math.min(latency,Math.max(submitted-start+cpu,service,latency*.5)):latency;
        this.adjust(size,cost,true);this.fps(h)
      };
      await device.live(this.passGeo,this.passDyn,params,w,h,this.scene,-1,false,tables,pipelined?complete:null);
      if(this.id!==id)return;
      this.live.hidden=false;
      this.pendingFrame=this.output=null;
      this.resolved(device.label,w,h,out);this.feedback('present');
      if(this.next)return this.begin();
      this.releaseWorkers();
      if(this.quick){this.busy=false;return}
      this.adaptiveStill=!!(device.adaptiveStill&&!this.still);
      params[1082]=+this.adaptiveStill;
      const [width,height]=dimensions(ar,this.displaySide),n=this.still||(this.scene.preset==='after-rain'?48:this.adaptiveStill?24:16);
      for(const {sample:i,last} of passes(n)){
        if(globalThis.document?.hidden){
          await foreground();
          if(this.id!==id)return;
          if(this.next)return this.begin()
        }
        const meter=!!this.metering&&(last||i===3||i===15||(i+1)%64===0);
        const sum=await device.live(this.passGeo,this.passDyn,params,width,height,this.scene,i,meter,tables);
        if(this.id!==id)return;
        if(this.next)return this.begin();
        if(!i||(i+1)%4===0)this.feedback('render',i+1,n);
        if(sum?.bins){this.histogramBins=sum.bins;this.feedback('meter')}
        else if(sum){
          this.output={w:width,h:height,n,rev:this.rev,quality:1,sum,image:new ImageData(width,height)};
          const f=this.output;develop(f.image.data,f.sum,f.w,f.h,f.n,this.scene,0,f.h,false)
        }
      }
      this.busy=false;this.feedback('ready',n,n)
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
    if(w.request)throw Error('Busy worker');
    return new Promise((resolve,reject)=>{
      w.request={resolve,reject};w.postMessage({...message,special:true})
    })
  }
  lock(keepPreview=false){
    if(keepPreview&&!this.device){this.exporting=true;return}
    this.history.clear();this.id++;this.tasks.length=0;this.next=null;this.exporting=true;this.busy=true;
    this.pendingFrame=null;this.output=null;this.spare=null
  }
  unlock(){
    this.exporting=false;this.busy=false;this.update(this.scene)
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
    // The initial draft is disposable too. Its sums never enter the
    // progressive sequence, which starts from a fresh full-density film.
    const interlace=!quality&&this.detail!=='native'&&this.geometry&&this.scene.type>=6&&w>4&&
      (!this.quick||this.detail==='fast'||this.profile.tier!=='desktop'||this.checker);
    if(interlace)m.quality=-1;
    const block=stripHeight(w,h,this.team.length,this.stripCost[m.quality+1],interlace);
    this.tasks.length=0;this.remaining=0;
    for(let y=0;y<h;y+=block){this.tasks.push({...m,y,rows:Math.min(block,h-y)});this.remaining++}
    // Deliver the centre of the first dense pass as it arrives. Partial
    // rows are display-only. Picking, metering and exports keep using the
    // last complete frame. Never blend drafts into the linear film.
    const draft=this.output;
    if(quality>0&&!sample&&!this.quick&&draft?.rev===this.rev&&draft.quality===0&&
       draft.w*draft.h*3<w*h&&this.remaining>=8&&this.ctx.drawImage&&globalThis.document?.createElement){
      this.tasks.sort((a,b)=>Math.abs(a.y*2+a.rows-h)-Math.abs(b.y*2+b.rows-h));
      const mid=h>>1;
      this.pendingFrame.scan={draft,ready:new Uint8Array(h),top:mid,bottom:mid,first:mid,last:mid,stamp:this.startTime}
    }
    for(let w of this.team)this.send(w)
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
    const bytes=m.w*m.rows*12;
    if(w.buffer?.byteLength>=bytes&&w.buffer.byteLength<=Math.max(65536,bytes*2))m.buffer=w.buffer;
    w.buffer=null;
    w.postMessage(m,m.buffer?[m.buffer]:[])
  }
  complete(w,m){
    if(m.special){
      const r=w.request;w.request=null;
      if(m.error)r.reject(Error(m.error));else r.resolve(m);return
    }
    if(m.pick){
      if(m.pick===this.pendingPick&&this.pickResolve){this.pickResolve(m.result,m.bed,m.meter);this.pickResolve=null}
      return
    }
    w.occupied=false;w.buffer=m.pixels.buffer;
    if(m.id!==this.id){this.send(w);return}
    const r=this.running,f=this.pendingFrame;
    const slot=r.quality+1;
    if(m.ms>0){
      const cost=m.ms*3/m.pixels.length,old=this.stripCost[slot];
      this.stripCost[slot]=old ? .85*old+.15*cost : cost
    }
    if(this.next&&(r.obsolete||r.quality>0||!this.quick&&this.next.quick)){f.pass=null;this.busy=false;this.begin();return}
    let p=m.pixels;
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
    if(r.quality<0)resolveChecker(f.sum,f.w,f.h);
    if(r.sample)for(let j=0;j<f.sum.length;j++)f.sum[j]+=f.pass[j];
    if(this.quick&&this.output?.quality===0&&this.output!==f&&f.w===this.output.w&&f.h===this.output.h)this.spare=this.output;
    f.n++;this.output=f;
    // At this point every strip has arrived and the sums are immutable.
    // Recycle the finished pass as filter scratch, never during a post edit.
    if(r.quality<=0||f.n<=4||f.n%3===0||f.n===this.maxSamples)this.draw(f,f.pass);
    if(f.n===this.maxSamples)f.pass=null;
    this.busy=false;
    if(this.quick){
      this.measureFrame?.({now:performance.now(),w:f.w,h:f.h,size:[f.w,f.h]});
      this.fps(f.h);this.adjust(Math.max(f.w,f.h),performance.now()-this.startTime+this.frameCost,false)
    }
    if(this.next){this.begin();return}
    if(r.quality<=0){
      if(this.quick)return;
      this.maxSamples=this.still||Math.min(this.autoSamples,this.scene.preset==='after-rain'?16:this.geometry?10:this.scene.type===1?24:this.scene.disp>0?9:15);
      this.sequence=passes(this.maxSamples);
      this.start(this.full,this.sequence.next().value.sample,1);return
    }
    this.feedback(f.n>=this.maxSamples?'ready':'render',f.n,this.maxSamples);
    if(f.n<this.maxSamples){
      if(globalThis.document?.hidden){
        const id=this.id;this.busy=true;
        foreground().then(()=>{
          if(this.id!==id)return;
          if(this.next)this.begin();else this.start(this.full,this.sequence.next().value.sample,1)
        })
      }else this.start(this.full,this.sequence.next().value.sample,1)
    }
  }
  draw(f,scratch=null){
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
