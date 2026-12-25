// Lights brighter than white: the curve, its twin in WGSL and the choice of the canvas.
// With DAWN_MODULE the shipping passes also run on the null device, and with
// DAWN_BACKEND=metal the numbers of the card are read back.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {room,headroom,film,opened,tone,decode,encode,vivid,toWide,abilities,watchScreen,choosePanel,plainPanel,ready} from '../dist/highlights.js'

const today=v=>Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))**.455
const grid=[];for(let i=0;i<=6000;i++)grid.push(i<3000?i/600:5*1.004**(i-3000))
for(const v of grid){
 assert.equal(tone(v,room(1)),today(v),'With a headroom of 1 every number is that of today')
 assert.equal(tone(v),today(v))
 if(v<=1)assert.equal(tone(v,room()),today(v),'Nothing up to diffuse white may change')
}
for(const peak of [1.2,2,headroom,8]){
 const more=room(peak),light=v=>decode(tone(v,more))
 let last=-1,least=1
 for(const v of grid){
  const l=light(v)
  assert(l>last||v>1e4,'The curve must rise everywhere: '+v);last=l
  assert(l<peak,'Above the headroom at '+v)
  assert(tone(v,more)>=today(v))
  if(v>1&&v<1e3)least=Math.min(least,(light(v*1.05)/l-1))
 }
 // A patch that ends at one value looks cut out. The film ends at 7.24.
 if(peak>=2)assert((light(30)-light(10))/light(10)>.08,'The shoulder is flat')
 assert(last>.98*peak,'The headroom is not used')
 // No step and no visible kink, not where the opening starts and not where the film ends.
 const slope=(v,h=1e-5)=>(light(v+h)-light(v))/h
 for(const [from,to,step] of [[.2,20,.02],[.95,1.05,.001],[7.2,7.3,.001]])for(let v=from;v<to;v+=step)assert(Math.abs(slope(v+step)-slope(v))<4*step*peak,'A kink at '+v)
}

// The hue of a light. Today's film cuts every channel at white, so that a red sign turns
// yellow. The opened one must stay nearer to the light that came through the lens.
const hue=([r,g,b])=>{
 const l=Math.cbrt(.4122*r+.5363*g+.0514*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b)
 return [1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]
}
const angle=(a,b)=>{const [p,q]=hue(a),[u,v]=hue(b);return 180/Math.PI*Math.abs(Math.atan2(p*v-q*u,p*u+q*v))}
let before=0,after=0,count=0
for(const exposure of [1.5,2,4,8,20])for(const c of [[1,.08,.05],[1,.45,.08],[1,.75,.4],[.1,.4,1],[.9,.1,.6],[.1,1,.5]]){
 const x=c.map(v=>v*exposure),old=x.map(v=>decode(tone(v))),now=x.map(v=>decode(tone(v,room())))
 before+=angle(c,old);after+=angle(c,now);count++
 assert(angle(c,now)<=angle(c,old)+.6,'More hue shift than today '+[c,exposure,angle(c,now),angle(c,old)])
}
console.log('Hue shift of bright colours, degrees:',(before/count).toFixed(1),'today,',(after/count).toFixed(1),'opened')
assert(after<.75*before)
const grey=[2,2,2].map(v=>tone(v,room()));assert(grey[0]===grey[1]&&grey[1]===grey[2])

// The large gamut: greys and ordinary colours stay, a colour at the edge moves outwards.
for(const v of [0,.02,.3,1,1.6])assert(vivid([v,v,v]).every(x=>Math.abs(x-v)<2e-6),'A grey changed')
const brick=[.63,.38,.31],plainly=toWide(brick.map(decode)).map(encode)
assert.deepEqual(vivid(brick),plainly)
const neon=vivid([1,.08,.1]).map(decode),same=toWide([1,.08,.1].map(decode))
assert(neon[0]>=same[0]&&neon[1]<.4*same[1],'Neon stays inside the small gamut')
for(let i=0,last;i<=1000;i++){
 const now=vivid([.9,.9*(1-i/1000),.05]);if(last)assert(now.every((v,k)=>Math.abs(v-last[k])<.004),'A step in the gamut')
 last=now
}

// The twin in WGSL. Every step works on one channel, so the text runs as it stands.
for(const file of ['present','motion']){
 const wgsl=read('dist/'+file+'.wgsl','utf8')
 const cut=name=>{const m=wgsl.match(new RegExp('^fn '+name+'\\((.*\\}|[^]*?\\n\\})$','m'));assert(m,file+' has no '+name);return m[0]}
 const js=text=>text.replace(/\/\/.*/g,'').replace(/->vec\w+/g,'').replace(/let (\w+):\w+/g,'const $1').replace(/:vec3f/g,'').replace(/vec3f/g,'').replace(/select/g,'pick')
   .replace(/(?<![\w.])(\d*\.\d+|\d+\.)(?=\D)/g,m=>String(+m)).replace(/^fn/,'function')
 const make=name=>Function('pick','max','pow','return '+js(cut(name)))((no,yes,ask)=>ask?yes:no,Math.max,Math.pow)
 const twin={opened,encode,decode}
 for(const name in twin){const f=make(name);for(const v of grid)if(v<1e6)assert(Math.abs(f(v)-twin[name](v))<=1e-12*(1+twin[name](v)),file+' '+name+' '+v)}
 const lift=cut('vivid'),numbers=[...lift.matchAll(/dot\(light,vec3f\(([^)]*)\)\)/g)].map(m=>m[1].split(',').map(Number))
 numbers.forEach((row,i)=>assert.deepEqual(row,[0,1,2].map(k=>toWide([0,1,2].map(j=>+(j===k)))[i])))
 assert(numbers.length===3&&/smoothstep\(\.6,1\.,1\.-least\/most\)/.test(lift))
 // Who does not ask gets the line of today, letter by letter.
 assert.match(wgsl,/override glow:f32=0\.;\noverride wide:f32=0\.;/)
 assert.match(cut('grade'),/let y:vec3f=color\*\(2\.51\*color\+\.03\)\/\(color\*\(2\.43\*color\+\.59\)\+\.14\);\n if\(wide>0\.\)\{return [^\n]*\}\n return vec4f\(pow\(clamp\(y,vec3f\(0\),vec3f\(1\)\),vec3f\(\.455\)\),1\.\);\n\}$/)
 assert.match(cut('grade'),/vivid\(pow\(clamp\(y,vec3f\(0\),vec3f\(1\)\)\+glow\*lit\*opened\(color\),vec3f\(\.455\)\)\)/)
}

// The canvas. A browser is a set of answers and what it makes of a wish.
const chrome=o=>({...o,toneMapping:o.toneMapping??{mode:'standard'},colorSpace:o.colorSpace??'srgb'})
const old=({toneMapping,...o})=>({...o,colorSpace:o.colorSpace??'srgb'})
function canvas(understand){
 const calls=[];let now=null
 return {calls,configure(o){calls.push(o);now=understand?.(o)??null},...(understand&&{getConfiguration:()=>now})}
}
const device={},mac={vendor:'Apple Computer, Inc.',maxTouchPoints:0},phone={vendor:'Apple Computer, Inc.',maxTouchPoints:5},google={vendor:'Google Inc.'},fox={vendor:''}
const all={wide:true,high:true},exactly=[{device,format:'bgra8unorm',alphaMode:'opaque'}]
const run=(understand,able,nav)=>{const c=canvas(understand),panel=choosePanel(c,device,'bgra8unorm',able,nav);return [panel,c.calls]}
let [panel,calls]=run(chrome,{wide:false,high:false},google)
assert.deepEqual(calls,exactly,'An ordinary screen gets the canvas of today');assert.deepEqual([panel.name,panel.constants],['plain',undefined])
assert.deepEqual(run(null,all,google)[1],exactly,'A browser that can not be asked gets the canvas of today');
[panel,calls]=run(chrome,all,google)
assert.deepEqual(calls,[{device,format:'rgba16float',alphaMode:'opaque',colorSpace:'display-p3',toneMapping:{mode:'extended'}}])
assert.deepEqual([panel.name,panel.format,panel.constants],['bright','rgba16float',{wide:1,glow:room()}])
assert.equal(run(chrome,all,phone)[0].name,'bright')
assert.equal(run(chrome,all,mac)[0].name,'wide','Safari on a Mac says more than it does')
assert.equal(run(old,all,mac)[0].name,'wide')
assert.equal(run(chrome,{wide:true,high:false},google)[0].name,'wide');
[panel,calls]=run(old,all,fox)
assert.equal(panel.name,'plain');assert.deepEqual(calls.at(-1),exactly[0],'The last word must be the canvas of today')
assert.equal(run(o=>{if(o.colorSpace)throw TypeError('no such format');return o},all,fox)[0].name,'plain')

// Wishes: whoever asks for other contrasts keeps the calm picture.
const asks=(...yes)=>abilities(q=>yes.includes(q)),p3='(color-gamut: p3)',high='(dynamic-range: high)'
assert.deepEqual(asks(),{wide:false,high:false});assert.deepEqual(asks(high),{wide:false,high:false})
assert.deepEqual(asks(p3,high),all)
for(const wish of ['(prefers-contrast)','(forced-colors: active)'])assert.deepEqual(asks(p3,high,wish),{wide:true,high:false})
assert.deepEqual(abilities(),{wide:false,high:false},'Without a window nothing may be asked')
console.log('Curve, twin and canvas agree')

if(process.env.DAWN_MODULE){
 const {create,globals}=await import(process.env.DAWN_MODULE)
 Object.assign(globalThis,globals,{isSecureContext:true,devicePixelRatio:1,screen:{width:320,height:200}})
 const metal=process.env.DAWN_BACKEND==='metal',api=create(['backend='+(metal?'metal':'null')])
 const adapter=await api.requestAdapter(),card=await adapter.requestDevice(),errors=[]
 card.addEventListener('uncapturederror',e=>errors.push(e.error.message))
 if(metal){
  // What the card makes of the two last lines, against the twin.
  const wgsl=read('dist/present.wgsl','utf8'),part=wgsl.slice(wgsl.indexOf('override glow'),wgsl.indexOf('fn grade'))
  const module=card.createShaderModule({code:part+`@group(0) @binding(0) var<storage,read_write> v:array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let color=v[id.x].rgb;let y:vec3f=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);
 v[id.x]=vec4f(vivid(pow(clamp(y,vec3f(0),vec3f(1))+glow*opened(color),vec3f(.455))),wide);}`})
  const pipe=await card.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main',constants:{wide:1,glow:room()}}})
  const n=4096,given=new Float32Array(4*n).map((_,i)=>40*((i*.7548776662466927)%1)**4)
  const make=usage=>card.createBuffer({size:16*n,usage}),store=make(GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC),back=make(GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST)
  card.queue.writeBuffer(store,0,given)
  const cmd=card.createCommandEncoder(),pass=cmd.beginComputePass()
  pass.setPipeline(pipe);pass.setBindGroup(0,card.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:store}}]}));pass.dispatchWorkgroups(n/64);pass.end()
  cmd.copyBufferToBuffer(store,0,back,0,16*n);card.queue.submit([cmd.finish()]);await back.mapAsync(GPUMapMode.READ)
  const got=new Float32Array(back.getMappedRange());let worst=0
  for(let i=0;i<n;i++)vivid([...given.subarray(4*i,4*i+3)].map(v=>tone(v,room()))).forEach((v,k)=>worst=Math.max(worst,Math.abs(v-got[4*i+k])))
  console.log('Card against twin, largest difference',worst.toExponential(1));assert(worst<2e-4)
 }
 globalThis.fetch=async path=>new Response(read('dist/'+path))
 const answers=new Set(),listeners=[]
 globalThis.matchMedia=query=>({get matches(){return answers.has(query)},addEventListener:(type,f)=>listeners.push(f)})
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vendor:'Google Inc.',hardwareConcurrency:8,
  gpu:{getPreferredCanvasFormat:()=>'bgra8unorm',requestAdapter:async()=>({requestDevice:async()=>card})}}})
 const {gpuPreview}=await import('../dist/gpu.js'),{generate}=await import('../dist/world.js')
 const {sceneFrame}=await import('../dist/scene-frame.js'),{History}=await import('../dist/temporal.js')
 let set=[],now=null,texture
 const context={configure(o){set.push(o);now=o;texture?.destroy();texture=null},getConfiguration:()=>chrome(now),unconfigure(){},
  getCurrentTexture:()=>texture?.width===view.width&&texture.height===view.height?texture:
   texture=card.createTexture({size:[view.width,view.height],format:now.format,usage:GPUTextureUsage.RENDER_ATTACHMENT})}
 const view={width:64,height:48,getContext:()=>context},scene=generate(10,4242)
 const {geometry,dynamic,params}=sceneFrame(scene,{aspect:1.5}),history=new History()
 const camera=await gpuPreview(read('dist/type.bin'),view,null,e=>errors.push(e))
 assert.deepEqual(set.map(({device,...o})=>o),[{format:'bgra8unorm',alphaMode:'opaque'}])
 // A move, its rest with a poster, and the still under it, for the view and for a borrowed one.
 async function shoot(show){
  for(let i=0;i<3;i++){
   params.set([96,64],1020);params[1106]=1;history.write(params,scene,192,128,camera)
   await camera.live(geometry,dynamic,params,96,64,scene,-1,false,null,null,show,null,i?{}:null)
  }
  const still=params.slice();still[1033]=0
  await camera.live(geometry,dynamic,still,192,128,scene,0,true,null,null,show,null,show?null:{cover:.5})
 }
 const formats=()=>set.map(o=>o.format+(o.toneMapping?' '+o.toneMapping.mode:'')+(o.colorSpace?' '+o.colorSpace:''))
 await shoot();assert.equal(set.length,1,'The canvas was set up again without need')
 assert.equal(camera.relight(true),false)
 watchScreen(()=>assert(camera.relight(true)))
 answers.add(p3).add(high)
 assert.equal(camera.relight(true),false,'Not finished, and shown all the same')
 ready.screen=true;set=[];listeners[0]()
 assert.equal(camera.panel,'bright')
 await shoot();assert.deepEqual(formats(),['rgba16float extended display-p3'])
 set=[];await shoot(()=>{});await shoot()
 assert.deepEqual(formats(),['bgra8unorm','rgba16float extended display-p3'],'A borrowed view is an ordinary picture')
 set=[];assert(camera.relight(false),'The switch in the settings does nothing');await shoot();assert.deepEqual(formats(),['bgra8unorm display-p3'])
 set=[];answers.clear();assert(camera.relight(true));await shoot();assert.deepEqual(formats(),['bgra8unorm'])
 await card.queue.onSubmittedWorkDone()
 assert.deepEqual(errors,[]);console.log('The shipping passes paint every kind of canvas')
 camera.dispose()
}
process.exit(0)
