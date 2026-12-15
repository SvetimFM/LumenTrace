import {frameFor} from './light-field.js?v=dc7a996938b5'
import {pack,develop,engine,formats} from './world.js?v=dc7a996938b5';
import {buildCity,moving,cameraTree,places,detailView} from './streets.js?v=dc7a996938b5';
import {mesh,takeMesh,geometryID} from './stream.js?v=dc7a996938b5';
import {loadPortrait,buildSubject} from './subjects.js?v=dc7a996938b5';
import {geometryKey} from './stage.js?v=dc7a996938b5';
import {motionDisplay} from './weave.js?v=dc7a996938b5';
import {edgeAA} from './antialias.js?v=dc7a996938b5';
import {History} from './temporal.js?v=dc7a996938b5';
import {gpuPreview} from './gpu.js?v=dc7a996938b5';
import {syncWorker} from './residency.js?v=dc7a996938b5';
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
    this.output=null;this.busy=false;this.pending=false;this.frame=null;
    this.history=new History();this.edge=1;
    // One map's neighbouring detail tiers, including the active mesh. Limit
    // resident district BVHs to 8 MiB on small devices, 16 MiB otherwise.
    this.views=new Map();
    this.viewBudget=((globalThis.navigator?.deviceMemory||4)<=4?8:16)*1024**2;
    this.viewBytes=0;
  }
  renderer(s=this.scene){
    if(this.backend==='cpu')return null;
    const usable=g=>g&&!g.lost&&!g.failed?.has(s?.type);
    const gpu=usable(this.gpu)?this.gpu:null;
    const gl=s?.type===6&&!this.geometry?.detail&&usable(this.cityGL)?this.cityGL:null;
    return this.backend==='gl'&&s?.type===6?gl:gpu||gl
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
      fetch('./lens.wasm?v=dc7a996938b5').then(r=>r.arrayBuffer()).then(v=>WebAssembly.compile(v)),
      fetch('./type.bin?v=dc7a996938b5').then(r=>r.arrayBuffer()).then(x=>new Uint8Array(x)),
      head?this.portrait():null
    ]);
    this.live=document.getElementById('liveGPU');
    this.motion=document.getElementById('motionGL');
    this.glCanvas=document.getElementById('streetGL');
    this.previewAssets={module:wasm,atlas};
    this.ensureCityGPU=async()=>{
      if(this.glTried||this.glProbing||this.backend==='cpu'||this.exporting)return;
      this.glTried=true;this.glProbing=true;this.glReason='';this.feedback('device');
      try{
        const {cityGPU}=await import('./city-gl.js?v=dc7a996938b5');
        const gl=await cityGPU(this.glCanvas,atlas,why=>{
          if(this.cityGL!==gl)return;
          this.glReason=why;this.feedback('device');
          if(this.scene?.type===6&&!this.exporting)this.update(this.scene,this.next?.quick??this.quick)
        },this.backend==='gl');
        if(this.previewAssets.prints)gl.setPrints(this.previewAssets.prints);
        this.cityGL=gl;this.photoFailed=false;this.gpuSpeed=null;
      }catch(error){this.cityGL=null;this.glReason=String(error.message).slice(0,160)}
      finally{
        this.glProbing=false;this.feedback('device');
        if(this.cityGL&&this.scene?.type===6&&this.renderer()===this.cityGL&&!this.exporting)this.update(this.scene,this.next?.quick??this.quick)
      }
    };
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
        if(this.scene?.type===6&&(!this.gpu||this.backend==='gl'))this.ensureCityGPU()
      }
    };
    this.workerBudget=Math.min(navigator.deviceMemory<=2?3:6,Math.max(1,(navigator.hardwareConcurrency||5)-1));
    this.ensureWorkers(1);
    if(this.backend!=='cpu')this.connectGPU()
  }
  ensureWorkers(count=this.workerBudget){
    if(!count||this.team.length>=count)return;
    const {module,atlas,prints}=this.previewAssets;
    while(this.team.length<count){
      const w=new Worker('./trace-worker.js?v=dc7a996938b5',{type:'module'});
      w.onmessage=({data})=>this.complete(w,data);
      w.onerror=()=>{if(w.request){w.request.reject(Error('Worker stopped'));w.request=null}else this.feedback('error')};
      w.postMessage({module,atlas});
      if(prints)w.postMessage({prints});
      this.team.push(w)
    }
  }
  releaseWorkers(){
    // Each pool member has its own WASM heap. Keep only worker zero for
    // picking and photo preparation after a successful GPU presentation.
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
    if(this.cityGL&&!this.cityGL.lost)this.cityGL.setPrints(bytes);
    for(const w of this.team)w.postMessage({prints:bytes})
  }
  pick(x,y){
    let w=this.team[0];if(!this.packed||!w)return Promise.resolve(null);
    if(this.pickResolve)this.pickResolve(null);
    return new Promise(resolve=>{
      const patches=this.geometry?.patches
      this.pickResolve=(hit,bed)=>{
        if(hit&&patches?.[bed])hit.patch=patches[bed]
        else if(hit&&patches&&bed===-1)hit.district=true
        resolve(hit)
      };
      this.syncWorld(w,this.geometry,this.dynamic);w.postMessage({pick:++this.pendingPick,rev:this.rev,pack:this.packed,at:[x,y,this.canvas.clientWidth,this.canvas.clientHeight]});
      w.rev=this.rev
    })
  }
  motionPreview(scene){
    if(this.motionFailed||this.exporting||this.backend==='cpu'||scene.optic||this.renderer(scene)?.canPresent)return false;
    if(!(this.canvas.clientWidth>1&&this.canvas.clientHeight>1))return false;
    try{
      this.display??=motionDisplay(this.motion);
      if(!this.display){this.motionFailed=true;return false}
      this.motion.hidden=false;
      const h=this.display(scene,this.target,this.detail,nativeSide(this.canvas.clientWidth,this.canvas.clientHeight,devicePixelRatio||1));
      this.live.hidden=this.glCanvas.hidden=true;
      this.resolved('WebGL 2',this.motion.width,this.motion.height);
      this.id++;this.tasks.length=0;this.pendingFrame=null;this.next=null;
      this.scene=scene;this.aspect=this.canvas.clientWidth/this.canvas.clientHeight;this.busy=false;this.quick=true;
      this.fps(h);this.feedback('present');return true
    }catch(e){
      this.motionFailed=true;this.motion.hidden=true;
      console.warn('Using ray preview for motion',e.message);return false
    }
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
  update(scene,quick=false,post=false){
    if(this.exporting)return;
    const started=performance.now();
    const changed=this.scene?.type!==scene.type;
    this.scene=scene;
    if(changed){this.histogramBins=null;this.speed=this.gpuSpeed=null;this.photoFailed=false;this.frame=null;this.feedback('device')}
    if(scene.type===6&&!this.probing&&!this.renderer()?.canPresent)this.ensureCityGPU();
    if(quick&&scene.type===10&&this.motionPreview(scene))return;
    this.motion.hidden=true;
    if(!this.live.hidden||!this.glCanvas.hidden||this.renderer()?.canPresent)post=false;
    if(post&&this.output){this.draw(this.output);return}
    if(scene.type===6){
       const side=Math.min(3840,Math.max(960,nativeSide(this.canvas.clientWidth||1,this.canvas.clientHeight||1,devicePixelRatio||1)));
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
       this.lodSide=side;this.geometry=this.city.static;
       const key=this.cityKey;
       // LOD tracks the output, not the adaptive tracing grid. Movement is
       // sampled at every displayed frame, even on high refresh rate screens.
       const rev=[key,geometryKey(scene),scene.people,scene.traffic,scene.wildlife??1,scene.shutter,scene.time,quick,scene.rain,scene.weather,scene.alt,scene.wind,scene.date,scene.lens,scene.sensor,side,...scene.target.map(v=>quick?Math.round(v*5):v)].join('/');
       if(rev!==this.actorsKey){this.actorsKey=rev;this.dynamic=moving(scene,this.city,quick,side)}
    }else if(scene.type>=7){
       const g=buildSubject(scene,quick);
       if(scene.type===8)g.static.art=this.portraitMap;
       this.geometry=g.static;this.dynamic=g.dynamic;this.actorsKey=null
    }else{this.geometry=null;this.dynamic=null;this.actorsKey=null}
    const joined=frameFor(scene,this.city,this.dynamic,quick,this.lodSide||1440,this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight))
    if(joined){this.geometry=joined.geometry;this.dynamic=joined.dynamic}
    this.rev++;this.packed=joined?.params||pack(scene);this.packed[1032]=Math.min(10,this.bounces??10);
    this.next={scene,quick,cpu:performance.now()-started};if(!quick||!this.quick)this.feedback(quick?'move':'preview');
    if(!this.busy)this.begin()
  }
  begin(){
    let {quick,cpu=0}=this.next;const beginTime=performance.now();this.next=null;
    const W=this.canvas.clientWidth,H=this.canvas.clientHeight,ar=W/H;
    // ResizeObserver also fires as hidden tabs and transient viewports collapse.
    // Leave the queue idle until a drawable viewport returns.
    if(!(W>1&&H>1)){this.busy=false;this.next={quick};return}
    this.aspect=ar;
    this.device=this.renderer();
    this.displaySide=nativeSide(W,H,devicePixelRatio||1,this.device?.capacity);
    this.full=Math.min(1500,Math.max(910,this.displaySide));
    this.quick=quick;
    this.adaptiveStill=false;
    this.reconstruct=!!(this.device?.canPresent&&!this.device.motionError&&quick&&this.temporal);
    if(!this.reconstruct)this.history.clear();
    this.passGeo=this.geometry;this.passDyn=this.dynamic;
    if(this.scene.type===6&&this.geometry&&!this.geometry.detail){
      const s=this.scene,split=!this.device?.canPresent||!!this.device.splitBVH;
      if(!quick){
        // Curved lenses disable frustum culling. Only the eye position
        // affects traversal order, so refocusing or turning can reuse it.
        const optics=s.optic?['full']:[s.yaw,s.pitch,s.lens,s.focus,s.stop,s.sensor];
        const key=[this.cityKey,split,...s.target,...optics].join('/');
        if(this.primaryKey!==key){this.primaryKey=key;this.primary=cameraTree(this.geometry,s,formats[s.sensor||0],false,split)}
        this.passGeo=this.primary
      }else if(!s.optic){
        const key=[this.cityKey,split,s.lens,s.sensor,s.stop,s.focus].join('/');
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
      this.full=side;
      // An expensive view can exceed the budget even at the normal floor.
      // Open a lower gear only after measuring sustained overload. Output
      // size and temporal histories are kept intact as tracing density varies.
      const stage=[this.scene.type,this.target,this.detail,this.reconstruct,side].join('/');
      if(this.budgetStage!==stage||this.budgetDevice!==this.device){
        this.budgetStage=stage;this.budgetDevice=this.device;
        this.relief=false;this.motionStamp=0;this.meanCost=0;this.stable=0
      }
      this.detailFloor=Math.min(side,Math.max(832,Math.ceil(.48*side)));
      const floor=this.reconstruct?(this.relief?Math.max(480,Math.ceil(.29*side)):this.detailFloor):Math.max(1440,Math.ceil(.7*side));
      this.floor=native?side:Math.min(side,fast?480:floor);
      const initial=fast?960:this.reconstruct?1440:side;
      const speed=Math.max(this.floor,Math.min(side,this.gpuSpeed||initial));
      return this.accelerated(quick?speed:side,cpu+performance.now()-beginTime)
    }
    if(this.scene.type===6){
      this.full=native?side:Math.min(side,fast?1280:1920);
      this.floor=Math.min(this.full,native?side:fast?320:640);
      const live=Math.max(this.floor,Math.min(this.full,this.speed||(fast?480:848)));
      return this.start(quick?live:Math.min(this.full,this.output?720:448),0,0)
    }
    this.floor=Math.min(side,fast?224:this.geometry?352:448);
    const live=native?side:Math.min(side,Math.max(this.floor,this.speed||(fast?336:this.geometry?448:544)));
    if(native)this.full=side;
    if(this.geometry){
      if(!native)this.full=Math.min(this.full,Math.max(850,Math.round(1050*Math.sqrt(Math.max(ar,1/ar)/1.64))));
      if(fast&&this.scene.type===7)this.full=Math.min(this.full,760);
      if(this.scene.type===10){
        if(!native)this.full=Math.min(this.full,this.scene.echo===2?792:1024);
        if(!quick&&(this.scene.echo||this.scene.shutter>.05))return this.start(410,0,1,true)
      }
      this.start(quick?live:Math.min(this.full,fast?470:576),0,0)
    }else this.start(quick?live:546,0,0)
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
    if(gpu&&this.reconstruct){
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
    const step=gpu?32:16;
    const next=step*Math.round(size*(Math.abs(ratio-1)<.10?1:Math.max(.78,Math.min(1.12,ratio)))/step);
    if(gpu)this.gpuSpeed=Math.min(this.displaySide,Math.max(this.floor,next));
    else this.speed=Math.min(this.scene.type===6?this.full:780,Math.max(this.floor,next))
  }
  async accelerated(size,cpu){
    this.busy=true;const id=++this.id;this.tasks.length=0;
    const ar=this.aspect,device=this.device,sceneType=this.scene.type;
    const dimensions=side=>[Math.max(1,Math.round(ar>1?side:side*ar)),Math.max(1,Math.round(ar>1?side/ar:side))];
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
        if(this.quick){params[10]=0;params[1032]=Math.min(4,params[1032])}
      }else if(this.scene.optic){
        const key=JSON.stringify(this.scene.profile||null)+'/'+this.scene.optic+' '+this.scene.focus+' '+this.scene.stop;
        if(key!==this.optKey){this.camera.set(params);const data=this.camera.prepare().params;this.optics=data.subarray(560,1016);this.chief=data.subarray(1064,1080);this.optKey=key}
        params.set(this.optics,560);params.set(this.chief,1064)
      }
      params[1083]=this.edge===2?1.35:this.edge;
      const [w,h]=dimensions(size),out=this.reconstruct?dimensions(this.displaySide):null;
      if(out){params.set([w,h],1020);this.history.write(params,this.scene,...out,device)}
      const pipelined=this.quick&&device===this.gpu;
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
      if(this.quick&&!pipelined)complete();
      this.live.hidden=device!==this.gpu;this.glCanvas.hidden=device!==this.cityGL;
      this.pendingFrame=this.output=null;
      this.resolved(device.label,w,h,out);this.feedback('present');
      if(this.next)return this.begin();
      this.releaseWorkers();
      if(this.quick){this.busy=false;return}
      this.adaptiveStill=!!(device.adaptiveStill&&!this.still);
      params[1082]=+this.adaptiveStill;
      const [width,height]=dimensions(this.displaySide),n=this.still||(this.scene.preset==='after-rain'?48:this.adaptiveStill?24:16);
      for(let i=0;i<n;i++){
        if(globalThis.document?.hidden){
          await foreground();
          if(this.id!==id)return;
          if(this.next)return this.begin()
        }
        const meter=!!this.metering&&(i+1===n||i===3||i===15||(i+1)%64===0);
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
      if(this.reconstruct&&(error.motionFilter||device===this.cityGL)&&!device.lost&&!device.motionError){
        // If an optional filter cannot be created, keep the base ray tracer.
        device.motionError=message;this.history.clear();this.busy=false;this.feedback('device');
        if(this.next)this.begin();else this.update(this.scene,this.next?.quick??this.quick);
        return
      }
      if(device===this.cityGL)this.glReason=message;else this.reason=message;
      (device.failed??=new Set()).add(sceneType);this.frame=null;
      this.busy=false;this.live.hidden=this.glCanvas.hidden=true;this.feedback('device');
      if(this.scene.type===6&&!this.renderer())this.ensureCityGPU();
      if(this.next)this.begin();else this.update(this.scene,this.next?.quick??this.quick)
    }
  }
  request(w,message){
    if(w.request)throw Error('Busy worker');
    return new Promise((resolve,reject)=>{
      w.request={resolve,reject};w.postMessage({...message,special:true})
    })
  }
  lock(){
    this.history.clear();this.id++;this.tasks.length=0;this.next=null;this.exporting=true;this.busy=true;
    this.pendingFrame=null;this.output=null
  }
  unlock(){
    this.exporting=false;this.busy=false;this.update(this.scene)
  }
  start(size,sample,quality,preflight=false){
    this.ensureWorkers();
    this.busy=true;
    this.startTime=performance.now();const ar=this.aspect;
    let w=Math.max(1,Math.round(ar>1?size:size*ar)),h=Math.max(1,Math.round(ar>1?size/ar:size));
    const m={id:++this.id,w,h,sample,quality,rev:this.rev,preflight};
    if(sample===0){
      this.pendingFrame={w,h,n:0,rev:this.rev,quality,sum:new Float32Array(w*h*3),image:new ImageData(w,h)};
    }
    this.passPack=this.packed;this.running=m;
    const interlace=!quality&&this.quick&&this.geometry&&this.detail==='fast'&&this.scene.type!==6&&w>4;
    if(interlace)m.quality=-1;
    let block=Math.max(5,Math.min(58,Math.ceil(h/(this.team.length*(interlace?2:4)))));
    this.tasks.length=0;this.remaining=0;
    for(let y=0;y<h;y+=block){this.tasks.push({...m,y,rows:Math.min(block,h-y)});this.remaining++}
    for(let w of this.team)this.send(w)
  }
  send(w){
    if(w.occupied||!this.tasks.length)return;
    let m=this.tasks.shift();w.occupied=true;
    this.syncWorld(w,this.passGeo,this.passDyn);if(w.rev!==m.rev){w.rev=m.rev;m.pack=this.passPack}
    w.postMessage(m)
  }
  complete(w,m){
    if(m.special){
      const r=w.request;w.request=null;
      if(m.error)r.reject(Error(m.error));else r.resolve(m);return
    }
    if(m.pick){
      if(m.pick===this.pendingPick&&this.pickResolve){this.pickResolve(m.result,m.bed);this.pickResolve=null}
      return
    }
    w.occupied=false;
    if(m.id!==this.id){this.send(w);return}
    const r=this.running,f=this.pendingFrame;
    if(this.next&&r.quality>0){f.pass=null;this.busy=false;this.begin();return}
    let p=m.pixels;
    if(!r.sample)f.sum.set(p,m.y*r.w*3);
    else{
      // Only expose complete passes to the shutter and the color controls.
      f.pass??=new Float32Array(f.sum.length);
      f.pass.set(p,m.y*r.w*3)
    }
    this.send(w);
    if(--this.remaining)return;
    if(r.sample)for(let j=0;j<f.sum.length;j++)f.sum[j]+=f.pass[j];
    f.n++;this.output=f;
    // At this point every strip has arrived and the sums are immutable.
    // Recycle the finished pass as filter scratch, never during a post edit.
    if(r.quality<=0||f.n<=4||f.n%3===0||f.n===this.maxSamples)this.draw(f,f.pass);
    if(f.n===this.maxSamples)f.pass=null;
    this.busy=false;
    if(this.quick){
      this.measureFrame?.({now:performance.now(),w:f.w,h:f.h,size:[f.w,f.h]});
      this.fps(f.h);this.adjust(Math.max(f.w,f.h),performance.now()-this.startTime,false)
    }
    if(this.next){this.begin();return}
    if(r.preflight){
      this.maxSamples=this.still||(this.scene.echo===2?5:10);
      this.start(this.full,0,1);return
    }
    if(r.quality<=0){
      if(this.quick)return;
      this.maxSamples=this.still||(this.scene.preset==='after-rain'?16:this.geometry?10:this.scene.type===1?24:this.scene.disp>0?9:15);
      this.start(this.full,0,1);return
    }
    this.feedback(f.n>=this.maxSamples?'ready':'render',f.n,this.maxSamples);
    if(f.n<this.maxSamples){
      if(globalThis.document?.hidden){
        const id=this.id;this.busy=true;
        foreground().then(()=>{
          if(this.id!==id)return;
          if(this.next)this.begin();else this.start(this.full,f.n,1)
        })
      }else this.start(this.full,f.n,1)
    }
  }
  draw(f,scratch=null){
    this.histogramBins=null;
    if(this.canvas.width!==f.w||this.canvas.height!==f.h){this.canvas.width=f.w;this.canvas.height=f.h}
    develop(f.image.data,f.sum,f.w,f.h,f.n,this.scene,0,f.h,false,this.quick&&!!this.passGeo,scratch);
    const strength=(this.edge===2?1.35:this.edge)*Math.max(0,(8-f.n)/7);
    if(strength)this.aaRows=edgeAA(f.image.data,f.w,f.h,strength,this.aaRows);
    this.ctx.putImageData(f.image,0,0);this.live.hidden=this.glCanvas.hidden=true;
    this.resolved('WASM',f.w,f.h);this.feedback('present');
  }
}
