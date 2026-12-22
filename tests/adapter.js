import {attachGlass} from './window-plant-fixture.mjs'
import {canopyProbe} from './canopy-fixture.mjs'
import {frameFor} from '../dist/light-field.js'
import {setBedBudget} from '../dist/instances.js'
import {tree} from '../dist/streets.js'
import {earthMasks} from '../dist/earth-masks.js'
import {installedView} from './installation-fixture.mjs'
import {mapleProbe} from './maple-fixture.mjs'
import {cellSample} from './cell-fixture.mjs'
import {framedStudy} from './study-fixture.mjs'
import {loadPortrait} from '../dist/subjects.js'
import {plantSample} from './plant-fixture.mjs'
import {deformedSample} from './deformed-fixture.mjs'
import {loadPlan,lightTable} from '../dist/light-table.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {mountWindow} from '../dist/window-frame.js'
import {trackedView,coverage} from '../dist/coverage.js'
import {screens} from './subject-fixture.mjs'
import {wetSetup,throughFixture,paneFixture} from './wet-fixture.mjs'
import {practicalView,reflectedView,rockView} from './practical-fixture.mjs'
import {composeWaterfront,plantLamp} from './waterfront-fixture.mjs'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {pupilTaps,projectObjective} from '../dist/objective.js'
import {specimenScene,travelScale,selectSpecimen,specimenInfo} from '../dist/specimen.js'
import {readSlide} from '../dist/matter.js'
import {geographic} from '../dist/geographic.js'
import {focusWing} from '../dist/wing.js'
import {wingSource} from '../dist/wing-field.js'
import {habitatFrame} from '../dist/roam.js'
import {beeWing,wingHit,universe,pier} from '../dist/continuum.js'
import {locationFrame} from '../dist/roam.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {orbitView,clouds,sunlightVector} from '../dist/earth-render.js'
// Browser counterpart of tests/dawn.mjs and the linear parity test.
import {checkedShader,gpuPreview,projectPupil} from '../dist/gpu.js'
import {object,engine,generate,glass} from '../dist/world.js'
import {meadowCases,meadowSetup} from './meadow-fixture.mjs'
import {waterCases,waterSetup} from './water-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {loadLens,lensKernel} from '../dist/lens-module.js'
const status=document.querySelector('#result')
const records=[]
// A cold driver compile, a stalled dispatch and a slow reference should
// be distinguishable even before the report is ready to download.
const phase=document.createElement('div')
status.before(phase)
function stage(test,activity){
 phase.textContent='Testing '+test+' · '+activity
}
const write=(...msg)=>{records.push(msg);const line=document.createElement('div');line.textContent=msg.join(' ');status.append(line)}
addEventListener('unhandledrejection',e=>write('Rejected',e.reason))
let errors=0
const fail=(...msg)=>{errors++;write('FAILED',...msg)}
// Measure raw, unbounded linear output in each of twelve regions per
// frame. Estimate sampling error on disjoint four-sample batches.
async function regions(name,camera,film,w,h,n){
 const means=rgb=>{
   if(!rgb.every(x=>Number.isFinite(x)&&x>=0))throw Error('Invalid linear sample in '+name)
   const m=new Float64Array(12)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=3*(y*w+x),k=3*((x>=w/2?1:0)+(y>=h/2?2:0))
     for(let c=0;c<3;c++)m[k+c]+=rgb[i+c]*4/(w*h*n)
   }
   return m
 }
 const batches=[]
 for(let i=0;i<12;i++){
   const start=i*n
   const ref=camera.batch(w,h,0,h,start,n)
   const gpu=await film.band(w,h,0,h,n,()=>{},()=>{},start)
   batches.push([means(ref),means(gpu)])
 }
 let peak=0,largest=0
 for(let k=0;k<12;k++){
   const stats=[0,1].map(a=>{
     const v=batches.map(b=>b[a][k])
     const m=v.reduce((s,x)=>s+x,0)/v.length
     return {m,se2:v.reduce((s,x)=>s+(x-m)**2,0)/(v.length*(v.length-1))}
   })
   const delta=Math.abs(stats[0].m-stats[1].m)
   const limit=.002+3*Math.sqrt(stats[0].se2+stats[1].se2)
   peak=Math.max(peak,delta/limit)
   largest=Math.max(largest,delta)
 }
 if(!(peak<1))fail(name,'regional linear error',peak)
 write('ROI',name,'maximum absolute difference',largest,'fraction of limit',peak)
}
// Legacy wing geometry uses the v26 f32 site function. A fused
// multiply-add can select an entirely different ridge. Compare its
// corners directly, before checking filtered irradiance and shadows.
async function membraneSites(device,source){
 const start=source.indexOf('fn wingHash')
 const code=source.slice(start,source.indexOf('fn wingNoise',start))
 const module=await checkedShader(device,'membrane-sites',code+`
   @group(0) @binding(0) var<storage,read_write> samples:array<vec4f>;
   @compute @workgroup_size(64)
   fn corners(@builtin(global_invocation_id) index:vec3u){
     let q=samples[index.x];
     samples[index.x].w=wingHash(q.x,q.y,q.z);
   }`)
 const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'corners'}})
 const round=Math.fround
 const fract=x=>round(x-Math.floor(x))
 const N=4096,words=new Float32Array(N*4)
 for(let i=0;i<N;i++){
   const x=i*2213%17087-35,y=i*4691%6089-70,k=round((i*3251%4801)/4801)
   const a=fract(round(round(x*round(.1031))+k)),b=fract(round(round(y*round(.103))+k))
   const c=fract(round(round(x*round(.0973))+k))
   const term=(a,b)=>round(a*round(b+round(33.33)))
   const d=round(round(term(a,b)+term(b,c))+term(c,a))
   words.set([x,y,k,fract(round(round(round(a+b)+2*d)*round(c+d)))],i*4)
 }
 const size=words.byteLength,U=GPUBufferUsage
 const buffer=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
 const output=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
 device.queue.writeBuffer(buffer,0,words)
 const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]})
 const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
 pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(N/64);pass.end()
 cmd.copyBufferToBuffer(buffer,0,output,0,size)
 device.queue.submit([cmd.finish()])
 await output.mapAsync(GPUMapMode.READ)
 const actual=new Float32Array(output.getMappedRange())
 let mismatches=0,worst=0
 for(let i=3;i<actual.length;i+=4)if(words[i]!==actual[i]){
   mismatches++
   worst=Math.max(worst,Math.abs(words[i]-actual[i]))
 }
 output.unmap();output.destroy();buffer.destroy()
 write('Wing site corners',N,'mismatches',mismatches,'maximum',worst)
 if(mismatches)fail('Wing geometry differs before shading')
}
async function run(){
 const source=async key=>(await fetch(key+'.wgsl')).text()
 const start=performance.now()
 const adapter=await navigator.gpu?.requestAdapter()
 if(!adapter)throw Error('No GPU adapter. Secure context '+isSecureContext)
 const device=await adapter.requestDevice()
 write('Adapter',adapter.info.vendor,adapter.info.architecture,adapter.info.description)
 device.addEventListener('uncapturederror',e=>fail(e.error.message))
 const filter=new URLSearchParams(location.search).get('group')
 await membraneSites(device,await source('subject'))
 if(filter==='corners')return
 const rays=await source('rays')
 for(const file of ['viewfinder','studio','subject','habitat','rain-glass','rain-district','objective','present','resolve','motion']){
   try{
     const compute=!['present','resolve','motion'].includes(file)
     const module=await checkedShader(device,file,await source(file),compute?rays:'')
     if(compute)for(const entryPoint of file==='studio'?['main','filterLight','photons']:['main']){
       await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
     }
     else{
       const targets=(file==='resolve'?['rgba16float','rg16float']:['rgba8unorm']).map(format=>({format}))
       await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},
         fragment:{module,entryPoint:'fragment',targets}})
       if(file==='present')await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'meter'}})
     }
     write('Built',file,Math.round(performance.now()-start),'ms')
   }catch(e){fail(file,e.message)}
 }
 {
   // Keep the display error below the same 2e-5 linear threshold used
   // for the CPU camera. Include irregular adaptive counts and edge taps.
   const w=293,h=87
   const m={...readSlide('https://example.test/?slide=8&seed=8322'),z:8,na:.65,offset:7}
   const module=await checkedShader(device,'pupil',await source('pupil'))
   const pipes=await Promise.all(['horizontal','vertical'].map(entryPoint=>
     device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})))
   const U=GPUBufferUsage
   const buffer=size=>device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
   const params=new Float32Array(1408);params.set([w,h],1020);params.set(pupilTaps(m,w,h),1376)
   const rgb=Float32Array.from({length:w*h*3},(_,i)=>(1+Math.sin(.294*i))*.45)
   const src=Float32Array.from({length:w*h*4},(_,i)=>{
     const j=i>>2,k=i%4
     return (k===3?1:rgb[3*j+k])*(1+(j%12))
   })
   const input=buffer(src.byteLength),packet=buffer(params.byteLength)
   const copy=device.createBuffer({size:src.byteLength,usage:U.MAP_READ|U.COPY_DST})
   device.queue.writeBuffer(input,0,src);device.queue.writeBuffer(packet,0,params)
   const cmd=device.createCommandEncoder()
   const result=projectPupil(device,cmd,pipes,packet,input,[buffer(src.byteLength),buffer(src.byteLength)],w,h)
   cmd.copyBufferToBuffer(result,0,copy,0,src.byteLength);device.queue.submit([cmd.finish()])
   await copy.mapAsync(GPUMapMode.READ)
   const v=new Float32Array(copy.getMappedRange())
   const ref=projectObjective(rgb,w,h,m)
   let error=0
   for(let j=0;j<w*h;j++)for(let c=0;c<3;c++)error=Math.max(error,Math.abs(v[4*j+c]/v[4*j+3]-ref[j*3+c]))
   if(!(error<.00002))fail('Pupil',error)
   else write('Pupil max error',error.toPrecision(3))
   copy.unmap()
 }
 device.destroy()
 if(new URLSearchParams(location.search).has('compile')){
   write('Compilation finished',errors,'errors',Math.round(performance.now()-start),'ms')
   return
 }
 const atlas=new Uint8Array(await (await fetch('type.bin')).arrayBuffer())
 const mod=await loadLens(),camera=engine(mod)
 const portrait=await loadPortrait()
 camera.upload(null,null,null,portrait)
 const tracer=await gpuPreview(atlas,document.querySelector('canvas'),portrait,fail)
 write('Linear comparison',tracer.name,lensKernel(mod))
 const w=128,h=72,n=4
 const masks=earthMasks()
 const map=await (await fetch('seattle.json')).json()
 function earth(hKm){
   const source={...universe(8322,{hour:17.25,rain:.13,weather:.22}),...pier,progress:orbitProgress(hKm*1000)}
   const view=orbitView(source,w,h)
   const world=locationFrame(source,'seattle',map.lat,map.lon)
   const ground=hKm<100
   if(ground)Object.assign(view,{camera:[w/2,h/2,88,hKm],centre:[0,0],yaw:0,groundSeed:world.seed})
   const district=ground?{key:'seattle',map,world}:null
   const assets={atlas:masks,chart:ground?{map,settings:{...world,lat:map.lat,lon:map.lon,rootSeed:8322}}:null}
   return geographic(source,{}).resolve({view,district,chartState:ground?2:0,assets,key:35,
     sun:sunlightVector(source),clouds:clouds(source)})
 }
 const {g,city:waterfront}=composeWaterfront(map)
 const origin=sceneFrame(g,{city:waterfront,aspect:16/9,side:640})
 camera.upload(origin.geometry,origin.dynamic,atlas);camera.set(origin.params)
 const hit=camera.pick(254,174,640,360)
 hit.patch=origin.geometry.patches[camera.pixels[12]]
 const wingAddress=beeWing(habitatFrame(g,hit.patch),wingHit(hit[10],hit[11]).id)
 const legacy=focusWing({mode:8,angle:90,seed:wingAddress.seed,time:g.time,continuum:wingAddress},hit[10],hit[11])
 const mount=wingSource({scene:g,geometry:origin.geometry},legacy)
 if(!mount)throw Error('Missing v26 wing ancestry')
 const objective=z=>({scene:specimenScene({...legacy,z},{},mount),city:waterfront})
 function mountedSection(nm){
   const m=structuredClone(legacy)
   if(!selectSpecimen(m,0,0,w,h))throw Error('No specimen')
   travelScale(m,Math.log2(specimenInfo(m,w/h).field*1e9/nm),0,0,0,0,w,h)
   return {scene:specimenScene(m,{},mount),city:waterfront}
 }
 startDetail(g,selection(hit),undefined,{x:254,y:174,w:640,h:360})
 if(g.inspect?.site?.wing!==-1)throw Error('Failed to resolve Seattle forewing')
 function oblique(field){
   const s={...g,...cameraPatch(g,{field,yaw:45,pitch:-32,lens:18,frameX:.035,frameY:.018},{width:w,height:h})}
   const source={...universe(8322,{hour:17.25,rain:.13,weather:.22}),...pier,progress:orbitProgress(s.target[1])}
   const view=trackedView(s,w,h,{...source,yaw:s.yaw,manualHeading:true})
   return geographic(source,{}).resolve({view,chartState:0,assets:{atlas:masks},key:35,
     sun:sunlightVector(source),clouds:clouds(source)})
 }
 async function surveyTest(field){
   const s={...g,...cameraPatch(g,{field,yaw:45,pitch:-32,lens:1200,frameX:.035,frameY:.018},{width:w,height:h})}
   return coverage({width:w,height:h})(s,{},{
     side:1920,ground:{map,city:waterfront}
   },AbortSignal.timeout(30000))
 }
 async function longLens(distance){
   const [x,y,z]=bed.patch.anchor
   const s={...bed.g,target:[x,y+distance,z],yaw:0,pitch:Math.PI/2,focus:distance,lens:2400,shutter:1/500}
   const view=await coverage({width:w,height:h})(s,{},{
     side:1920,ground:{map,city:bed.city}
   },AbortSignal.timeout(30000))
   return view
 }
 function skyMount(pane){
   const {g,city,patch}=composeWaterfront(map)
   const s={...g,yaw:-1.1,pitch:-1.21,lens:32,stop:32,shutter:1/500,target:[-125,212,-114]}
   return {city,scene:pane?mountWindow({...generate(13,8322),time:0},s,city):
     {...s,inspect:{ratio:1,site:{patch}}}}
 }
 function aerosol(name){
   const elevation={'district sky':350,'surface sky':3299,'upper sky':3301,'city rings':3200}[name]
   const shot=earth(elevation*.001)
   const s=shot.scene
   const direct=name==='city rings'
   s.pitch=direct?Math.PI/2:-.22
   if(!direct){
     s.orbitProjection.axes=null
     s.orbitProjection.local=true
   }
   if(name==='district sky'){s.type=6;delete s.orbitProjection;delete shot.projection}
   return shot
 }
 function prime(name){
   const [,id,zoom]=name.split(' '),optic=+id
   const s=Object.assign(generate(0,624),{yaw:0,pitch:0,optic,lens:glass[optic][1],distance:0,
     focus:2.5,stop:Math.max(5.6,glass[optic][2]),blades:8,shutter:1/500,auto:false,target:[0,.9,0],
     water:-.1,objects:[object(.06,.87,1.16,.47,0,'Gold')]})
   const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
   camera.upload(geometry,dynamic,atlas);camera.set(params)
   const hit=camera.pick(77,31.5,w,h,true)
   if(hit[0]!==0||!startDetail(s,selection(hit),undefined,{x:77,y:31.5,w,h}))throw Error('Missed prime subject')
   setField(s,s.inspect.field*Number(zoom))
   return {scene:s}
 }
 function optical(name){
   const indoor=['Dry','Sheet','Bead'].includes(name)
   const s=indoor?Object.assign(generate(13,8322),{lightField:0,sheet:name==='Dry'?0:.12}):
     Object.assign(composeWaterfront(map).g,{target:[0,85,0],pitch:0,yaw:0,distance:0,lens:110,
       objects:[Object.assign(object(0,85,2,.36,0,name),{rough:0})]})
   const city=indoor?undefined:waterfront
   const frame=sceneFrame(s,{city,aspect:w/h})
   camera.upload(frame.geometry,frame.dynamic,atlas);camera.set(frame.params)
   let x=w*.55,y=h/2,hit=camera.pick(x,y,w,h)
   if(name==='Bead'){
     find:for(let j=6;j<h-6;j++)for(let i=8;i<w-8;i++){
       const q=camera.pick(i,j,w,h)
       if(q[5]===62&&q[8]<-.72){x=i;y=j;hit=q;break find}
     }
     if(hit[5]!==62)throw Error('No bead')
   }
   if(!startDetail(s,selection(hit),undefined,{x,y,w,h})||!indoor&&hit[0]!==0)throw Error('Optical pick '+name+' '+hit[5])
   setField(s,86e-6)
   return {scene:s,city}
 }
 function commuter(name){
   const {g:s,city}=composeWaterfront(map)
   const vehicle=name==='vehicle'
   const yaw=vehicle?59.24153982081953:-30.758460179180467
   Object.assign(s,{target:vehicle?[-4.388908630165284,.62,-16.929388013174076]:[-9.366205405519192,1.13,6.834874713879717],
     yaw:yaw*Math.PI/180,pitch:0,lens:vehicle?46:66,focus:vehicle?4:1.4,stop:16,shutter:.004,people:1,traffic:1,wildlife:0,
     weather:0,date:'2026-06-14',time:.87,wind:.46,rain:0,haze:0,hour:17.25,sensor:0})
   const {geometry,dynamic,params}=sceneFrame(s,{city,aspect:16/9})
   camera.upload(geometry,dynamic,atlas);camera.set(params)
   const hit=camera.pick(368,183,640,360)
   startDetail(s,selection(hit),undefined,{x:368,y:183,w:640,h:360})
   if(!s.inspect.site.actor)throw Error('Expected an actor')
   s.time=1.4
   setField(s,12e-6)
   return {scene:s,city}
 }
 function tracked(field){
   setField(g,field)
   return {scene:g,city:waterfront}
 }
 for(const mode of [0,4,7,8]){
   for(const nm of [450,.0001]){
     const m=readSlide('https://example.test/?slide='+mode+'&seed=8322&scale=nano')
     let last
     for(const factor of [1.000001,.999999]){
       m.deep.nm=nm*factor
       const s=specimenScene(m)
       const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
       camera.upload(geometry,dynamic,atlas);camera.set(params)
       const film=await tracer.photo(camera.prepare(false,w,h),geometry,dynamic)
       try{
         const rgb=await film.band(w,h,0,h,n,()=>{},()=>{})
         if(last){
           const mae=rgb.reduce((a,v,i)=>a+Math.abs(v-last[i]),0)/(n*rgb.length)
           write('Gate',mode,nm,mae)
           if(!(mae<.002))fail('gate',mode,nm,mae)
         }
         last=rgb
       }finally{film.dispose()}
     }
   }
 }
 await loadPlan('paris')
 const maple=mapleProbe(camera,atlas)
 const wet=wetSetup()
 const bed=composeWaterfront(map,{focus:.37,lens:100})
 let multiBedFilm
 const patches=Array.from({length:8},(_,i)=>({id:i+171,anchor:[(i-3.5)*.625,1,5],heading:0}))
 const garden={key:bed.g.key,static:tree([]),habitat:{patches}}
 function beds(mb){
   const scene={...bed.g,target:[0,1,0],yaw:0,pitch:0,lens:34,optic:0,distance:0,
     stop:16,focus:5,wildlife:1,weather:.1,rain:0,sunMode:6,alt:.65,az:.1,bounces:3}
   setBedBudget(mb)
   try{
     const f=frameFor(scene,garden,tree([]),false,3840,w/h)
     if(f.geometry.ids.length!==8||f.geometry.bytes>mb*1048576)throw Error('Lost a bed')
     write('Plants',mb,f.geometry.primitives,f.geometry.bytes)
     return {scene,...f}
   }finally{setBedBudget(12)}
 }
 const succession=filter==='textures'
 // An inspection of skin after a change of art, planet and indexed
 // geometry must see exactly the same texture as the first exposure.
 let skinReference
 const history=['study skin',7,10,13,0,'deformed silk','installation canyon','study skin',
                'layers wing','layers pair','tele 29','tele 350','tele 417','study skin',
                'array 5','plant eye','study skin']
 for(const type of succession?history:[...meadowCases.map(id=>'meadow '+id),...waterCases.map(id=>'water '+id),0,'table','lab glass',2,7,10,13,'installation alpine','installation canyon',...[1,2,3,4,5].flatMap(i=>[.9,.02].map(z=>'prime '+i+' '+z)),'vehicle','person','wet 1','wet 2','wet 3','wet 4','pane wing','pane bead','pane rear','pane glass','pane liquid','pane sheet','layers wing','layers pair','layers leaf','layers flag','layers depth','studio Gold','studio Crystal','studio Chrome','deformed silk','deformed drop','deformed glass','maple 0.39','maple 0.022','maple 0.004','maple 0.00018','maple 0.000012','bed lit','bed dim','array 5','array 24','canopy','blade','tele 29','tele 350','tele 417','plant petal','plant pollen','plant thorax','plant eye','study skin','study leaf','study shell','study head','study dew','cell spicule','cell chain','cell grain','cell flagellum','through slab','through cap','lights low','lights high','flag on','flag off','rock on','rock off',...['Dry','Sheet','Bead','Gold','Crystal'].map(m=>'optical '+m),'limb','oblique','pull 85','pull 250','pull 760','garden sky','pane sky','13500 km','14 km','4.01 km','3.99 km','1.6 km','district sky','surface sky','upper sky','city rings','.35 km','.4 km','.54 km','.9 km','3.7 km',...Array.from({length:9},(_,i)=>'scope'+i),'mounted -4','mounted -0.6','mounted 2','mounted 4','mounted 7','mounted 9','wing .012','wing .001','wing .00032','wing .00013',
    ...[2,5].flatMap(i=>[1e-6,1e-8,1e-12].map(z=>'prime '+i+' '+z+' spectrum')),
    ...[6e3,450.1,449.9,8,.31,13e-6,.65e-6].map(f=>'calibration '+f),
    ...[88e-6,18e-6,2.1e-6,451e-9,449e-9,62e-9,8e-9,2.4e-9,3.1e-10,1e-12,13e-15,2.6e-15,.65e-15].map(f=>'wing '+f),
    ...[0,1,2,3,4,5,6,7,8].flatMap(mat=>['nano','molecule','atom','nucleus','quarks'].map(stage=>'model '+mat+' '+stage))]){
   const lawn=String(type).startsWith('meadow ')
   if(filter==='modules'&&!['table','lab glass','study skin'].includes(type))continue
   if(filter==='metal'&&!/^optical (Gold|Crystal)$/.test(type))continue
   if(filter==='meadow'&&!lawn)continue
   const hydro=String(type).startsWith('water ')
   if(filter==='water'&&!hydro)continue
   const calibration=String(type).startsWith('calibration ')
   const spectral=String(type).endsWith(' spectrum')
   const installation=String(type).startsWith('installation ')
   const array=String(type).startsWith('array ')
   const canopy=type==='canopy'||type==='blade'
   const tele=String(type).startsWith('tele ')
   if(filter==='glass'&&!/^(pane |wet |through |optical (Dry|Sheet|Bead))/.test(type))continue
   if(filter==='tele'&&!tele&&!canopy&&!String(type).startsWith('pull '))continue
   if(filter==='array'&&!array)continue
   if(filter==='energy'&&!array&&!/^(bed |plant |study skin|installation canyon|wing .012$)/.test(type))continue
   if(filter==='earth'&&!/^pull | km$| sky$|^city rings$|^oblique$|^limb$/.test(type))continue
   if(filter==='installations'&&!installation&&!String(type).startsWith('lights'))continue
   if(filter==='mounted'&&type!=='calibration 6000')continue
   if(filter==='sections'&&!calibration&&!spectral)continue
   try{
     stage(type,'observation')
     const begin=performance.now()
     const w=canopy?192:128,h=canopy?128:72
     const layers=canopy?canopyProbe(type==='blade'):array?beds(Number(type.slice(6))):String(type).startsWith('layers ')?screens({
       wing:[38],pair:[38,38],leaf:[39],flag:[38,32],depth:[38,38]
     }[type.slice(7)],type==='layers depth'?1:3):null
     const {scene:s,city,projection}=layers||(lawn?meadowSetup(map,type.slice(7)):hydro?waterSetup(type.slice(6)):tele?await longLens(Number(type.slice(5))):installation?installedView(type.slice(13)):calibration?mountedSection(Number(type.slice(12))):String(type).startsWith('mounted ')?objective(Number(type.slice(8))):
       String(type).startsWith('maple ')?maple(Number(type.slice(6))):
       String(type).startsWith('wing')?tracked(Number(type.slice(5))):
       String(type).startsWith('prime ')?prime(type):
       type==='district sky'||type==='surface sky'||type==='upper sky'||type==='city rings'?aerosol(type):
       type==='garden sky'||type==='pane sky'?skyMount(type==='pane sky'):
       String(type).startsWith('pull ')?await surveyTest(Number(type.slice(5))):
       type==='limb'?oblique(27e6):type==='oblique'?oblique(1.8e6):
       ['vehicle','person'].includes(type)?commuter(type):
       String(type).startsWith('through ')?throughFixture(camera,atlas,type==='through cap'):
       String(type).startsWith('cell ')?cellSample(camera,atlas,type.slice(5)):
       String(type).startsWith('study ')?framedStudy(camera,type.slice(6)):
       String(type).startsWith('bed ')?plantLamp(bed,type==='bed lit'?8:0):
       String(type).startsWith('plant ')?plantSample(camera,atlas,bed,type.slice(6),.13):
       String(type).startsWith('deformed ')?deformedSample(camera,atlas,type.slice(9)):
       String(type).startsWith('studio ')?{scene:Object.assign(generate(2,8322),{
         objects:[{...object(0,.23,0,.2,2,type.slice(7),0),rough:0}],
         yaw:0,pitch:0,target:[0,.23,0],distance:.66,stop:1e8,lens:85,focus:.46,
         optic:0,inspect:{ratio:270}
       })}:
       type==='pane wing'||type==='pane bead'?attachGlass({g,city:waterfront},type==='pane bead'):
       String(type).startsWith('pane ')?{scene:paneFixture(wet,type.slice(5))}:
       String(type).startsWith('wet ')?{scene:wet(+type.slice(4)).scene()}:
       String(type).startsWith('flag ')?reflectedView(type==='flag on'):
       String(type).startsWith('rock ')?rockView(type==='rock on'):
       String(type).startsWith('lights')?practicalView(type==='lights high'):
       String(type).startsWith('optical ')?optical(type.slice(8)):
       String(type).startsWith('model')?
       {scene:specimenScene(readSlide('https://example.test/?slide=2&seed=8322&material='+type.split(' ')[1]+'&scale='+type.split(' ')[2]))}:
       String(type).startsWith('scope')?
       {scene:specimenScene(readSlide('https://example.test/?slide='+type.slice(5)+'&seed=4294967295'))}:
       type==='table'||type==='lab glass'?{scene:lightTable(8322)}:
       typeof type==='string'?earth(parseFloat(type)):{scene:generate(type,8322)})
     if(type===13)s.lightField=1
     if(type==='lab glass')s.objects=[object(0,.13,0,.128)]
     const {geometry,dynamic,params}=layers||sceneFrame(s,{city,projection,aspect:w/h,spectral})
     if((type==='pane wing'||type==='pane bead')&&!(params[1084]&&params[342]>0&&geometry.ids?.includes('waterfront')))
       throw Error('Wet attachment discarded the living subject')
     if(tele&&(!geometry.detail||(params[1]===12&&!geometry.planet.chart)))throw Error('Survey omitted the plant or its chart')
     camera.upload(geometry,dynamic,atlas);camera.set(params)
     stage(type,'WASM reference')
     const ref=camera.batch(w,h,0,h,0,n)
     const cpu=performance.now()-begin
     const tables=camera.prepare(false,w,h,true)
     if(s.type===4&&(!tables.gpuLight||tables.flux))throw Error('CPU caustic map leaked into GPU exposure')
     if(String(type).startsWith('model')&&!tables.model)throw Error('Missing model geometry')
     const pack=tables.params
     pack[1082]=1;pack[1330]=.03
     const pending=tracer.compiling(geometry,pack)
     if(pending){
       stage(type,'WebGPU compilation')
       await pending
     }
     for(let i=-1;i<4;i++){
       stage(type,'WebGPU preview '+i)
       const result=await tracer.live(geometry,dynamic,pack,w,h,s,i,i===3,tables)
       if(i===3&&result.bins.reduce((a,b)=>a+b,0)!==49152)throw Error('Histogram readback')
     }
     stage(type,'WebGPU exposure')
     const film=await tracer.photo(camera.prepare(false,w,h,true),geometry,dynamic)
     const loaded=performance.now()
     try{
       const rgb=await film.band(w,h,0,h,n,()=>{},()=>{})
       if(!rgb.every(Number.isFinite)||!ref.every(Number.isFinite))throw Error('Invalid film')
       if(type==='study skin'){
         const mean=a=>a.reduce((v,x)=>v+x,0)/a.length/n
         write('Skin exposure',mean(ref),mean(rgb))
         if(skinReference){
           for(const [id,data] of [['gpu',rgb],['cpu',ref]]){
             const diff=data.reduce((total,v,i)=>total+Math.abs(v-skinReference[id][i]),0)/(n*data.length)
             if(!(diff<1e-6))fail('Skin on return',id,diff)
           }
         }else skinReference={gpu:rgb.slice(),cpu:ref.slice()}
       }
       if(array){
         if(multiBedFilm){
           const drift=rgb.reduce((sum,x,i)=>sum+Math.abs(x-multiBedFilm[i]),0)/(rgb.length*n)
           if(!(drift<1e-6))fail('Device drift across plant budgets',drift)
           else write('Device drift across plant budgets',drift)
         }
         multiBedFilm=rgb.slice()
       }
       const clip=v=>Math.min(1,Math.max(0,v/n))
       const error=rgb.reduce((a,v,i)=>a+Math.abs(clip(v)-clip(ref[i])),0)/rgb.length
       if(type==='1.6 km'||type==='city rings'||type==='wing .00013'){
         // Identical quadrants, then the maximum 16x16 crop. A narrow
         // occlusion or skyline shift can disappear in the frame mean.
         const crop=(x,y,width,height)=>{
           let sum=0
           for(let j=y;j<y+height;j++)for(let i=3*(j*w+x);i<3*(j*w+x+width);i++)sum+=Math.abs(clip(rgb[i])-clip(ref[i]))
           return sum/(width*height*3)
         }
         let worst=0
         for(let y=0;y+16<=h;y+=8)for(let x=0;x+16<=w;x+=8)worst=Math.max(worst,crop(x,y,16,16))
         const quarters=[0,1,2,3].map(i=>crop(i%2*w/2,Math.floor(i/2)*h/2,w/2,h/2))
         write(type,'quadrants',...quarters.map(q=>q.toPrecision(3)),'worst',worst.toPrecision(3))
         if(Math.max(...quarters)>.015||worst>.05)fail(type,'crop')
       }
       write('Timings',type,Math.round(cpu),Math.round(loaded-begin-cpu),Math.round(performance.now()-loaded))
       if(lawn||hydro||tele||/^pull | sky$|^city rings$|^4.01 km$|^3.99 km$/.test(type)||installation||calibration||layers||String(type).startsWith('bed ')||String(type).startsWith('cell ')||String(type).startsWith('study ')||String(type).startsWith('plant ')||String(type).startsWith('deformed ')||String(type).startsWith('studio ')||String(type).startsWith('through ')||String(type).startsWith('prime ')||String(type).startsWith('optical ')||String(type).startsWith('pane ')||String(type).startsWith('wet ')||['mounted 4','mounted 9','vehicle','person','lights low','lights high','flag on','flag off','rock on','rock off','1.6 km','14 km','13500 km','limb','oblique','wing .00013','wing 0.000088','wing 2.4e-9','wing 1.3e-14',13,10,0].includes(type)){
         await regions(type,camera,film,w,h,n)
       }
       if(!(error<.015&&rgb.some(v=>v>0)))fail(type,error)
       else write('Scene',type,'linear MAE',error.toPrecision(4))
     }finally{film.dispose()}
   }catch(e){fail(type,e.message)}
 }
 phase.remove()
 write('Finished',errors,'errors',Math.round(performance.now()-start),'ms')
 if(new URLSearchParams(location.search).has('save')){
   const blob=new Blob([JSON.stringify({schema:'LumenTrace/device/1',records})],{type:'application/json'})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob)
   a.download='lumen-adapter.json';a.click()
   write('Saved',blob.size)
 }
}
run().catch(e=>fail(e.message,e.stack))
