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
     const module=await load('./lens.wasm?v=3f580377ebbd')
     accelerated.add(module)
     return module
   }catch(error){
     if(!(error instanceof WebAssembly.CompileError))throw error
   }
 }
 return load('./lens-scalar.wasm?v=3f580377ebbd')
}
