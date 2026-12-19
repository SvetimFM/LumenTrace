// Feature detection uses an empty module returning i8x16.splat(0).
// Old engines download just the scalar binary. Both have the same ABI.
const probe=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,
 10,8,1,6,0,65,0,253,15,11])
const accelerated=new WeakSet()
export const lensKernel=module=>accelerated.has(module)?'SIMD128':'Scalar'
async function load(path){
 const response=await fetch(path)
 if(!response.ok)throw Error('Camera module unavailable ('+response.status+')')
 return WebAssembly.compile(await response.arrayBuffer())
}
export async function loadLens(){
 if(WebAssembly.validate(probe)){
   try{
     const module=await load('./lens.wasm?v=a7e1d00edb8c')
     accelerated.add(module)
     return module
   }catch(error){
     if(!(error instanceof WebAssembly.CompileError))throw error
   }
 }
 return load('./lens-scalar.wasm?v=a7e1d00edb8c')
}

// Keep this binding dependency-free. Trace workers need the compiled lens
// and packed scene buffers, without loading the scene editors and generators.
export function engine(wasm){
  const instance=new WebAssembly.Instance(wasm,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}});
  const api=instance.exports;
  const data=new Float32Array(api.memory.buffer,api.input(),1280),pixels=new Float32Array(api.memory.buffer,api.output(),512*512*3);
  return {
   prepare(shared=false){
     const planes=api.prepare(),copy=(addr,n)=>{const a=new Float32Array(api.memory.buffer,addr,n);return shared?a:a.slice()};
     const obj={params:data.slice()};
     if(data[1]<6){
       obj.planes=copy(planes,32*76);
       obj.sky=copy(api.getSky(),2048*281*3);
       obj.wave=copy(api.getWave(),512*512*3);
       obj.flux=copy(api.getFlux(),data[1]===4?384*384*3:4)
     }
     return obj
   },
   batch(w,h,y,rows,first,n){
     if(w*rows>65536)throw RangeError('Strip too large');
     const addr=api.renderBatch(w,h,y,rows,first,n);
     return new Float32Array(api.memory.buffer,addr,w*rows*3).slice()
   },
   setPrints(bytes){new Uint8Array(api.memory.buffer,api.letters()+98304,18*320*180*4).set(bytes)},
   setTraversal(offset,nodes){
    const city=new Float32Array(api.memory.buffer,api.blocks(),1440012);
    if(offset)city.set(nodes,offset);
    city[2]=offset
   },
   instance(nodes,vertices){
    if(nodes)new Float32Array(api.memory.buffer,api.detailBlocks(),5242880).set(nodes)
    if(vertices)new Float32Array(api.memory.buffer,api.detailVerts(),1048576).set(vertices)
   },
   upload(blocks,actors,letters,texture){
    if(blocks?.detail){this.instance(blocks.detail,blocks.vertices);blocks=blocks.source}
    if(texture)new Uint8Array(api.memory.buffer,api.portrait(),4194304).set(texture);
    if(blocks)new Float32Array(api.memory.buffer,api.blocks(),1440012).set(blocks);
    if(actors)new Float32Array(api.memory.buffer,api.actors(),179204).set(actors);
    if(letters)new Uint8Array(api.memory.buffer,api.letters(),98304).set(letters)
  },set(p){data.set(p);api.setup()},pixels,render:api.render,pick(x,y,w,h){api.pick(x,y,w,h);return pixels.slice(0,12)}}
}
