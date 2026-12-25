// npm install webgpu in a disposable directory, then set DAWN_MODULE to its index.js.
// With DAWN_BACKEND=metal, vulkan or d3d12 a real driver compiles what a page asks it for, and
// optics/compiled.json keeps what it got through. A release needs that (optics/proven.py).
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
const {create,globals}=await import(process.env.DAWN_MODULE||'webgpu')
Object.assign(globalThis,globals)
const {checkedShader,onlyThrough,outlineSource,withDrawing,withLadder,withoutEyes}=await import('../dist/gpu.js')
const gpu=create(['backend='+ (process.env.DAWN_BACKEND||'null')])
const d=await(await gpu.requestAdapter()).requestDevice()
const source=k=>readFileSync('dist/'+k+'.wgsl','utf8')
const optics=['viewfinder','studio','subject','habitat','rain-glass','rain-district','objective']
const history=['rgba16float','rg16float']
// Every entry point of the display passes, with the targets it writes.
const films={present:[['fragment',['rgba8unorm']]],still:['compare','steady','spread','reveal'].map(entry=>[entry,['rgba16float']]),resolve:[['fragment',history]],
 motion:[['fragment',['rgba8unorm']],['carry',['rgba8unorm']],['plain',['rgba16float']]],recall:[['fragment',[...history,'r8unorm']],['adopt',history]],
 persist:[['develop',['rgba16float','rgba16float']],['fragment',['rgba16float']],['take',['rgba16float']],
  ['unroll',history],['confront',['rgba16float']],['survey',['rgba16float','rgba16float']],['restore',['rgba16float']]],iris:[['collect',Array(3).fill('rgba16float')],['halve',Array(3).fill('rgba16float')],['gather',Array(2).fill('rgba16float')]]}
// Geometry writes the leaf that is seen, or that something fine may cover it.
const node={format:'r32uint'},cover={format:'r8unorm'},off=target=>({...target,writeMask:0})
const drawn=[node,off(cover),cover],painted=[{format:'rgba16float'},{format:'rgb10a2unorm'}],wide=[{format:'rgba16float'}],eclipsed=[node]
const sights=[['screen','world',drawn],['outline','face',drawn],['triangle','facet',drawn],['outline','solid',drawn],
 ['veil','mark',[off(node),cover,off(cover)]],['screen','sorted',painted.map(off)],['screen','paint',painted],['screen','paint',painted,{named:1}],['screen','clouds',wide],
 ['eclipse','blocker',eclipsed],['eclipseFlat','blocker',eclipsed],['eclipse','blockerSolid',eclipsed]]
// A small world draws its first surfaces with the functions of its own kernel.
const outlines={studio:[['screen','backdrop'],['screen','paintPoint']],subject:[['screen','backdrop'],['screen','paintPoint'],['facet','face'],['box','ball'],
 ...[0,1].flatMap(grainy=>[['facetCoat','facePoint',{grainy}],['boxCoat','ballPoint',{grainy}]]),['screen','haze']],
 // A wet pane, and the picture that its rays make of the street around it.
 'rain-district':[['screen','backdrop'],['bead','beadShape'],['screen','paintPoint'],['beadCoat','beadPoint'],
  ...[['screen','faded'],['glance','sorted'],['screen','halved']].map(pass=>[...pass,{},['rgba16float','r16float']]),
  ['screen','blurring',{},['rgba16float']],['screen','haze',{},['rgba16float']]]}
// The Model switch puts the coloured drawings in front of the same file.
const modelled=withDrawing(source('rays'),source('drawing'))
// A close-up puts what the substance is made of there. The probe always has it.
const levelled=withLadder(source('rays'),source('micro'))
const jobs=[...optics,'probe','plan','relief','sight',...Object.keys(films),...Object.keys(outlines).map(k=>'outline-'+k)].map(file=>[file,file==='probe'?'levels':''])
// Without names all of them. A driver takes a minute for some, so a few runs can share them.
const asked=process.argv.slice(2),real=(process.env.DAWN_BACKEND||'null')!=='null'
// What a page asks its driver for (compile in dist/gpu.js). Its camera sees nothing but light,
// and other eyes have kernels of their own. The null device reads the whole text instead.
const eyed=['viewfinder','habitat','subject'],forms=[
 ...jobs.map(([file,part])=>[file,part,eyed.includes(file)?'':'eyes']),...eyed.map(file=>[file,'','eyes']),['viewfinder','','through'],
 ...[...optics,'section'].map(file=>[file,'drawings',real?'':'eyes']),...optics.map(file=>[file,'levels',real?'':'eyes'])]
const missing=asked.filter(name=>!forms.some(([file])=>file===name))
if(missing.length)throw Error('No kernel is called '+missing.join(', '))
const sees={'':withoutEyes,eyes:text=>text,through:onlyThrough}
for(const [file,part,eyes] of forms.filter(([file])=>!asked.length||asked.includes(file))){
 const small=outlines[file.replace('outline-','')]&&file.startsWith('outline-')&&file.replace('outline-','')
 const compute=!small&&!films[file]&&!['plan','relief','sight'].includes(file),form=[part&&'with '+part,eyed.includes(file)&&{'':'for the camera',eyes:'with other eyes',through:'through things'}[eyes]].filter(Boolean).join(' ')
 const begun=performance.now()
 const code=(compute||small?({drawings:modelled,levels:levelled}[part]??source('rays'))+'\n':'')+(small?outlineSource(source(small),source('outline'),source(file)):sees[eyes](source(file)))
 d.pushErrorScope('validation')
 const module=d.createShaderModule({code,label:'Lumen · '+file})
 const info=await module.getCompilationInfo(),scope=await d.popErrorScope()
 const messages=info.messages.filter(m=>m.type==='error')
 if(messages.length||scope){
  console.log(file,form,'ERROR')
  for(const m of messages.slice(0,12))console.log(m.lineNum,m.linePos,m.message,code.split('\n')[m.lineNum-1]?.slice(0,140))
  if(!messages.length)console.log(scope.message.slice(0,400))
  process.exitCode=1
 }else{
   if(file==='relief')for(let mode=0;mode<9;mode++)await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main',constants:{mode}}})
   else if(file==='plan')for(const entryPoint of ['weigh','settle','choose','compare','digest','assume'])await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
   else if(compute)for(const entryPoint of file==='studio'?['main','filterLight','photons']:file==='probe'?['beam']:['main'])await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
   else if(small)for(const [vertex,fragment,constants={},formats] of outlines[small])await d.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:vertex},
     fragment:{module,entryPoint:fragment,constants,targets:formats?formats.map(format=>({format})):fragment==='haze'?[{format:'rgba16float'}]:fragment.endsWith('Point')?[{format:'rgb10a2unorm'},{format:'rg16float'}]:[{format:'rg16float'}]},
     ...small==='subject'&&fragment!=='haze'&&{depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}}})
   else if(file==='sight')for(const [vertex,fragment,targets,constants] of sights)await d.createRenderPipelineAsync({layout:'auto',
     vertex:{module,entryPoint:vertex},fragment:{module,entryPoint:fragment,constants,targets},
     ...targets!==wide&&{depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}}})
   else for(const [entryPoint,formats] of films[file])await d.createRenderPipelineAsync({layout:'auto',
     vertex:{module,entryPoint:'vertex'},fragment:{module,entryPoint,targets:formats.map(format=>({format}))}})
   console.log(file,...form?[form]:[],'passed',...real?[((performance.now()-begun)/1000).toFixed(1)+' s']:[])
 }
}
// Exercise the shipping loader against the exact regression, including the
// two source locations either side of the shared prefix and parallel scopes.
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
if(real&&!process.exitCode){
 const stamp=name=>[name,'rays','drawing','micro','outline'].reduce((hash,part)=>hash.update(readFileSync('dist/'+part+'.wgsl')),createHash('sha256')).digest('hex')
 const note='optics/compiled.json',record=existsSync(note)?JSON.parse(readFileSync(note,'utf8')):{},driver=process.env.DAWN_BACKEND
 const done=[...new Set(forms.map(([file])=>file))].filter(file=>!asked.length||asked.includes(file)).map(file=>[file,stamp(file)])
 record[driver]=Object.fromEntries(Object.entries({...record[driver],...Object.fromEntries(done)}).sort())
 writeFileSync(note,JSON.stringify(record,null,1)+'\n')
}
console.log('Shader diagnostics and source lines passed')
