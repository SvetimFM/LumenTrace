// npm install webgpu in a disposable directory, then set DAWN_MODULE to its index.js.
import {readFileSync} from 'node:fs'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals)
const gpu=create(['backend='+ (process.env.DAWN_BACKEND||'null')])
const d=await(await gpu.requestAdapter()).requestDevice()
const source=k=>readFileSync('dist/'+k+'.wgsl','utf8')
const optics=['viewfinder','studio','subject','habitat','rain-glass','rain-district','objective']
for(const file of [...optics,'section','pupil','present','resolve','motion']){
 const compute=!['present','resolve','motion','pupil'].includes(file)
 const code=(compute?source('rays')+'\n':'')+source(file)
 d.pushErrorScope('validation')
 const module=d.createShaderModule({code,label:'Lumen · '+file})
 const info=await module.getCompilationInfo(),scope=await d.popErrorScope()
 const messages=info.messages.filter(m=>m.type==='error')
 if(messages.length||scope){
  console.log(file,'ERROR')
  for(const m of messages.slice(0,12))console.log(m.lineNum,m.linePos,m.message,code.split('\n')[m.lineNum-1]?.slice(0,140))
  if(!messages.length)console.log(scope.message.slice(0,400))
  process.exitCode=1
 }else{
   if(file==='pupil')for(const entryPoint of ['horizontal','vertical'])await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
   else if(compute)for(const entryPoint of file==='studio'?['main','filterLight','photons']:['main'])await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
   else await d.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},fragment:{module,entryPoint:'fragment',targets:(file==='resolve'?['rgba16float','rg16float']:['rgba8unorm']).map(format=>({format}))}})
   console.log(file,'passed')
 }
}
// Exercise the shipping loader against the exact regression, including the
// two source locations either side of the shared prefix and parallel scopes.
const {checkedShader}=await import('../dist/gpu.js')
const {default:assert}=await import('node:assert/strict')
const bad='fn broken(){let a=true||false&&true;}'
const log=console.error
const uncaught=[]
d.addEventListener('uncapturederror',e=>uncaught.push(e.error))
try{
 console.error=()=>{}
 await Promise.all([
   assert.rejects(checkedShader(d,'example','\n'+bad,'// prefix\n// shared'),/example\.wgsl:2:\d+ .*parenthes/),
   assert.rejects(checkedShader(d,'example','',bad),/rays\.wgsl:1:\d+ .*parenthes/),
   checkedShader(d,'viewfinder',source('viewfinder'),source('rays'))
 ])
}finally{console.error=log}
assert.deepEqual(uncaught,[])
d.destroy()
console.log('Shader diagnostics and source lines passed')
