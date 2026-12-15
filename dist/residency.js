// A split BVH consists of an immutable district and a short primary-ray
// traversal. All node and leaf offsets are in floats, even in RGBA textures.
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

// Write an arbitrary aligned range to a 1024-wide RGBA32F texture. The
// traversal almost always starts partway into a row. Never overwrite the
// final primitives of the resident district, including on short updates.
export function textureRange(gl,src,offset=0){
  if(offset%4||src.length%4)throw RangeError('Unaligned geometry');
  const x=(offset%4096)/4;
  let y=offset>>12,k=0;
  function rows(col,w,h){
    gl.texSubImage2D(gl.TEXTURE_2D,0,col,y,w,h,gl.RGBA,gl.FLOAT,src,k);
    y+=h;k+=4*w*h
  }
  if(x)rows(x,Math.min(1024-x,src.length/4),1);
  if(src.length-k>=4096)rows(0,1024,(src.length-k)>>12);
  if(k<src.length)rows(0,(src.length-k)/4,1)
}
export function textureUploader(gl,bind,textures){
  let resident,previous,dynamic;
  return (world,items)=>{
    if(previous!==world){
      const base=world.source||world,view=world.traversal;
      bind(0,textures[0]);
      if(base!==resident)textureRange(gl,base);
      if(view){
        if(base!==resident||!previous?.traversal){
          const header=base.slice(0,4);header[2]=base.length;
          textureRange(gl,header)
        }
        textureRange(gl,view,base.length)
      }else if(base===resident&&previous?.traversal)textureRange(gl,base.subarray(0,4));
      resident=base;previous=world
    }
    if(items!==dynamic){bind(1,textures[1]);textureRange(gl,items);dynamic=items}
  }
}
