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
export function syncWorker(w,geometry,dynamic){
  if(!geometry)return;
  const base=geometry.source||geometry,view=geometry.traversal||null;
  if(geometry.detail&&(w.detail!==geometry.detail||w.vertices!==geometry.vertices)){
    w.postMessage({detail:geometry.detail,vertices:geometry.vertices})
  }
  w.detail=geometry.detail;w.vertices=geometry.vertices
  const changed=base!==w.static;
  if(w.art!==base.art){w.art=base.art;w.postMessage({art:w.art||null})}
  if(changed||view!==w.traversal||dynamic!==w.dynamic){
    const packet={};
    if(changed)packet.blocks=base.subarray();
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
}
