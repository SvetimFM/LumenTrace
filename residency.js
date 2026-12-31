import {imageRef,imageBytes} from './print-asset.js?v=a24778a34563'
import {edition,changedSince} from './hidden.js?v=a24778a34563'
// A split BVH consists of an immutable district and a short primary-ray
// traversal. All node and leaf offsets are in floats.
// Shadow and secondary rays always visit the complete district.
const packets=new WeakMap();
function exactSlice(view){
  if(view.byteLength===view.buffer.byteLength)return view;
  // Structured clone copies the entire backing store of a subarray. Compact
  // once per view before broadcasting it to the workers.
  let packet=packets.get(view);
  if(!packet){packet=view.slice();packets.set(view,packet)}
  return packet
}
// Both backends can skip an identical prefix only when this particular
// destination still has it. The opaque tag belongs to a validated layout.
export function vertexStart(previous,next){
  return next?.layout&&previous?.layout===next.layout?next.layout.words:0
}
// A destination may miss any number of poses. Skip a flower only if
// the exact same immutable joint result is already at the same address.
// Emit at most one extra contiguous write per bed. A cold buffer always
// gets the entire chart, including padding and bounds.
export function writeVertices(previous,next,write){
  let start=vertexStart(previous,next)
  if(start&&previous.fixed&&next.fixed){
    for(const area of next.fixed){
      if(!previous.fixed.some(a=>a.tag===area.tag&&a.start===area.start&&a.end===area.end))continue
      if(start<area.start)write(start,area.start-start)
      start=area.end
    }
  }
  if(start<next.length)write(start,next.length-start)
}
export function syncWorker(w,geometry,dynamic){
  const display=dynamic?.display
  if(display&&display!==w.display){
    const {base,cells}=dynamic
    // A worker may have skipped any number of shutter instants. Restore
    // its own previous overlay to the common base, then apply this one.
    if(base&&w.tableBase===base&&w.cells.length+cells.length<display.length/2){
      const updates=new Uint32Array(2*(w.cells.length+cells.length))
      let n=0
      for(const i of w.cells){updates[n++]=i;updates[n++]=base[i]}
      for(const i of cells){updates[n++]=i;updates[n++]=display[i]}
      if(n)w.postMessage({actors:{updates}},[updates.buffer])
    }else w.postMessage({actors:{display}})
    w.detail=w.dynamic=null
  }
  w.display=display
  w.tableBase=dynamic?.base;w.cells=dynamic?.cells
  if(!geometry)return;
  if(geometry.planet){
    const {atlas,chart,survey,ground}=geometry.planet
    const delta={}
    if(w.atlas!==atlas){w.atlas=delta.atlas=atlas;w.art=undefined}
    if(chart&&w.chart!==chart){w.chart=delta.chart=chart}
    if(survey&&w.survey!==survey.base)w.survey=delta.survey=survey.base
    if(ground&&w.ground!==ground.words)w.ground=delta.ground=ground.words
    if(delta.atlas||delta.chart||delta.survey||delta.ground)w.postMessage({planet:delta})
  }
  const base=geometry.source||geometry,view=geometry.traversal||null;
  if(geometry.detail&&(w.detail!==geometry.detail||w.vertices!==geometry.vertices)){
    const vertexOffset=vertexStart(w.vertices,geometry.vertices)
    const src=geometry.vertices
    // Sending a subarray alone would clone the entire backing store.
    let vertices=src
    if(vertexOffset){
      vertices=packets.get(src)
      if(!vertices){vertices=src.slice(vertexOffset);packets.set(src,vertices)}
    }
    w.postMessage({detail:geometry.detail,vertices,vertexOffset})
  }
  w.detail=geometry.detail;w.vertices=geometry.vertices
  const changed=base!==w.static;
  const art=imageRef(base)
  if(w.art!==art){w.art=art;w.atlas=null;w.postMessage({art:imageBytes(art)||null})}
  if(changed||view!==w.traversal||dynamic!==w.dynamic){
    const packet={};
    if(changed){packet.blocks=base.subarray();w.edits=edition(base)}
    if(view&&(changed||view!==w.traversal)){
      packet.offset=base.length;packet.traversal=exactSlice(view)
    }else if(!view&&!changed&&w.traversal){
      // Clearing the pointer suffices, no copy of the old district.
      packet.offset=0
    }
    if(dynamic!==w.dynamic)packet.actors=dynamic;
    w.postMessage(packet);
    w.static=base;w.traversal=view;w.dynamic=dynamic
  }
  const edits=changedSince(base,w.edits)
  if(edits.length){w.postMessage({edits:edits.map(k=>[k,base.slice(k,k+16)])});w.edits=edition(base)}
}

// Production frames use positive integer revisions and temporary picks
// use negative ones. Neither can stand for an offline or prepared pose.
// In particular, never advance the central camera while sampling a shutter.
let sequence=0
export function shutterRevision(){return 'exposure/'+ ++sequence}

// All WASM lanes see exactly the same caustics. Partition sunlight paths,
// never their receivers. An arbitrarily distant path can focus on any tile.
// Use integer addition so the scheduling order cannot affect the film.
export async function prepareLight(room,pack,rev,active){
  const workers=room.team.slice(),total=384*384*4
  if(workers.length<2||workers.every(w=>w.light===rev))return
  let merged
  await Promise.all(workers.map(async (w,i)=>{
    const first=Math.floor(i*total/workers.length)
    const photons=[first,Math.floor((i+1)*total/workers.length)-first]
    for(let retries=0;active();retries++){
      if(!room.team.includes(w))w=room.team[i%room.team.length]
      if(!w)throw Error('No light workers available')
      w.rev=rev;w.light=null
      try{
        const {bins}=await room.request(w,{photons,pack,rev})
        if(!active())return
        if(!merged)merged=bins
        else for(let j=0;j<merged.length;j++)merged[j]+=bins[j]
        return
      }catch(error){
        if(!error.workerLost||retries>6)throw error
      }
    }
  }))
  if(!active())return
  for(const w of room.team){
    // A pick may have temporarily replaced this worker's pose.
    w.postMessage({setup:true,rev,pack:w.rev===rev?null:pack,bins:merged})
    w.rev=w.light=rev
  }
}

// Mirrors environment() in optics/render.c. The sun is evaluated
// separately. A camera movement or a new shutter instant leaves this
// table intact. Keep the seed, scene, style and three colours distinct.
export function studioSkyKey(p){
 let key=p[0]+'/'+p[1]+'/'+p[2]
 for(let i=12;i<21;i++)key+='/'+p[i]
 return key
}

// Preparation belongs to the shutter or the current preview, whichever
// holds the camera. Keep worker zero available after a fast pan and never
// overwrite a pending answer when a higher priority exposure takes over.
export async function prepareTables(room,params,geometry,dynamic,width,height,gpuLight=false,sky){
  const worker=room.team[0]
  if(params[1]===13&&params[1342])room.syncWorld(worker,geometry,dynamic)
  const rev=worker.rev=shutterRevision()
  // Keep one immutable worker copy for this exposure. Reuse it even
  // across row groups. The GPU can upload it again after an interruption.
  const key=sky&&params[1]<6?studioSkyKey(params):null
  const previous=key&&sky.key===key?sky.table:null
  const {prepared}=await room.request(worker,{prepare:true,pack:params,rev,w:width,h:height,gpuLight,reuseSky:!!previous})
  if(previous)prepared.sky??=previous
  if(key&&prepared.sky&&prepared.sky!==previous){
    sky.key=key
    sky.table=prepared.sky
  }
  return prepared
}
