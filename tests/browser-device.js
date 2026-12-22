// Browser equivalents of the Node test host's local reads and assertions.
// Leave the encoder, shaders, worker ABI, GPUDevice and queue untouched.
const native=navigator.gpu
export const globals={}
export function create(){
 if(!native)throw Error('WebGPU unavailable')
 return native
}
for(const key of ['isSecureContext','screen','innerWidth','innerHeight','devicePixelRatio']){
 Object.defineProperty(window,key,{value:window[key],writable:true,configurable:true})
}
export function readFileSync(path,encoding){
 const name=String(path).split('?')[0].split('/').at(-1)
 if(!Object.hasOwn(data,name))throw Error('Missing asset '+name)
 const bytes=Uint8Array.from(atob(data[name]),v=>v.charCodeAt(0))
 return encoding||name.endsWith('.json')?new TextDecoder().decode(bytes):bytes
}
function assert(value,message){
 if(!value)throw Error(message||'Assertion failed')
}
assert.equal=(a,b,msg)=>assert(Object.is(a,b),msg||'Expected '+String(b)+', got '+String(a))
function equal(a,b){
 if(Object.is(a,b))return true
 if(!a||!b||typeof a!=='object'||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false
 const keys=Object.keys(a)
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
assert.deepEqual=(a,b,msg)=>assert(equal(a,b),msg||'Expected '+JSON.stringify(b)+', got '+JSON.stringify(a))
assert.rejects=async(action,pattern)=>{
 try{await(typeof action==='function'?action():action)}catch(e){if(pattern.test(String(e)))return;throw e}
 throw Error('Expected rejection '+pattern)
}
export default assert
