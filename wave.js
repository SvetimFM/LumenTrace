import {cityNames,waveCity} from './wave-city.js?v=a24778a34563'
import {setups,table,material,paint,drive,glass,pitch,lightSpeed,courant} from './wave-model.js?v=a24778a34563'
import {cpuTable,gpuTable} from './wave-device.js?v=a24778a34563'

const $=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
const stage=$('stage'),setup=$('setup'),mesh=$('mesh'),plot=$('plot').getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
for(const [title,list] of [['Light',setups],['Radio',cityNames]]){
 const group=document.createElement('optgroup')
 group.label=title
 for(const [id,name] of Object.entries(list))group.append(new Option(name,id))
 setup.append(group)
}
const initial=query.get('city')
setup.value=Object.hasOwn(cityNames,initial)?initial:Object.hasOwn(setups,query.get('scene'))?query.get('scene'):'slits'
let device,scene,w,h,city,probe,drag,tool='move',pulse=false,playing=!reduce,mode=reduce?0:1
let generation=0,step=0,warm=0,dirty=false,single=0,cpu=query.has('cpu'),history=[]
let tick=0,carry=0,cycles=0,base,edits=[],pending,rebuild=false,clearField=false
const resize=(point,scale)=>({x:point.x*scale,y:point.y*scale})
const bench=point=>resize(point,640/w)
function restore({sources,count}){
 scene.sources=sources.map(point=>resize(point,w/640))
 edits.length=count
 scene.index.set(base)
 for(const item of edits)paint(scene.index,w,h,item)
 for(const {x,y} of scene.sources){
   const i=Math.floor(y)*w+Math.floor(x)
   if(!scene.index[i])scene.index[i]=1
 }
}
function state(){return {sources:scene.sources.map(bench),count:edits.length}}
const distance=m=>city?m.toFixed(2)+' m':(m*1e6).toFixed(2)+' µm'
const period=()=>Number($('wavelength').value)*1e-9/(pitch*640/w*courant)
function label(){
 $('phaseRow').hidden=scene.sources.length<2
 $('angle').value=$('phase').value+'°'
 $('ev').value=Number($('gain').value).toFixed(2)+' EV'
 const lambda=period()*scene.span/w*courant
 $('lambda').value=city?distance(lambda):$('wavelength').value+' nm'
 $('span').textContent=distance(scene.span)
 $('credit').hidden=!city
 $('undo').disabled=!history.length
 $('probe').style.left=(probe+.5)/w*100+'%'
 $('detector').textContent='Detector at '+distance((probe+.5)*scene.span/w)
 $('lights').replaceChildren(...scene.sources.map(({x,y})=>{
   const marker=document.createElement('i')
   marker.style.left=x/w*100+'%';marker.style.top=y/h*100+'%'
   return marker
 }))
 $('continuous').hidden=!pulse
 $('play').setAttribute('aria-label',playing?'Pause':'Play')
 $('playIcon').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z')
 $('field').setAttribute('aria-pressed',!!mode)
 $('intensity').setAttribute('aria-pressed',!mode)
 $('legend').textContent=mode?'Blue troughs · Amber crests':'Dark nodes · Bright antinodes'
 dirty=true
}
function update(clear=false){
 if(clear){step=0;cycles=0;carry=0;single=0;warm=0}
 // Pen samples can arrive much faster than the screen. Keep every segment
 // but upload the assembled coefficients just once before the next step.
 rebuild=true;clearField||=clear
 label()
}
function choose(next){
 tool=next
 for(const btn of $('tools').children)btn.setAttribute('aria-pressed',btn.dataset.tool===tool)
 $('hint').textContent={
   move:'Drag a source or the dashed detector. Choose Mirror or Glass to draw in the field.',
   add:'Tap an open spot to place a source. Up to seven can share the same clock.',
   wall:'Draw a reflecting wall. Try closing one slit, then open it again with Undo.',
   glass:'Draw glass to slow the wave. The shorter wavelength inside bends the wavefront.',
   erase:'Drag to clear material or touch a source to remove it. One source must remain.',
   probe:'Drag to move the detector. The graph shows relative intensity from top to bottom.'
 }[tool]
}

async function start(refine=false){
 if(!refine){history=[];edits=[];pending=null}
 else if(scene)pending={...state(),detector:(probe+.5)/w}
 const token=++generation
 drag=null;device?.dispose();device=null;scene=null;single=0
 $('notice').hidden=false;$('notice').textContent='Preparing field…'
 $('engine').value='Starting…'
 const key=setup.value
 city=Object.hasOwn(cityNames,key)
 w=Number(mesh.value);h=w*9/16;probe=Math.floor(w*.86)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h;canvas.id='surface'
 $('surface').replaceWith(canvas)
 try{
   const plan=city?await waveCity(key,w,h,key===initial&&query.get('saved')==='1'):table(key,w,h)
   if(token!==generation)return
   let current
   if(!cpu)try{
     current=await gpuTable(canvas,reason=>{if(token===generation)fallback(reason)})
   }catch(e){if(token===generation)fallback(e);return}
   else current=cpuTable(canvas)
   if(token!==generation){current.dispose();return}
   device=current;scene=plan
   $('engine').value=(city?'Radio':'Light')+' · '+device.name
   $('notice').hidden=true
   base=scene.index.slice()
   if(pending){
     restore(pending);probe=Math.floor(pending.detector*w)
     pending=null
   }else{
     $('phase').value='0';$('gain').value='0';$('wavelength').value='560'
     pulse=false;$('speed').value='1';choose('move')
   }
   tick=0;update(true)
   warm=pulse?0:Math.ceil(1100*w/640)
   if(reduce&&warm)canvas.style.visibility='hidden'
   requestAnimationFrame(t=>frame(t,token))
 }catch(e){
   if(token===generation)$('notice').textContent='Could not start this field. Try another experiment.'
   console.error(e)
 }
}
function fallback(reason){
 console.warn('Wave table switching to CPU',reason)
 cpu=true;mesh.value='320'
 start(true)
}
function graph(cut){
 const {width,height}=plot.canvas
 let peak=0
 for(let j=0;j<h;j++){
   const i=j*4,v=cut[i]**2+cut[i+1]**2
   peak=Math.max(peak,v);cut[j]=v
 }
 plot.fillStyle='#11151b';plot.fillRect(0,0,width,height)
 plot.fillStyle='#282d35'
 for(let n=1;n<8;n++)plot.fillRect(0,height*n/8,width,1)
 for(let n=1;n<4;n++)plot.fillRect(width*n/4,0,1,height)
 plot.beginPath()
 for(let j=0;j<h;j++)plot.lineTo(5+(width-14)*cut[j]/Math.max(peak,1e-12),(j+.5)*height/h)
 plot.strokeStyle='#ffba78';plot.lineWidth=3;plot.stroke()
 plot.lineTo(0,height);plot.lineTo(0,0);plot.closePath();plot.fillStyle='#ff914926';plot.fill()
}
async function frame(t,token){
 if(token!==generation)return
 const slow=device.name==='CPU'
 const speed=Number($('speed').value)
 if(playing&&!warm)carry+=Math.min(64,t-(tick||t))*.06*speed*w/640
 tick=t
 const count=warm?Math.min(warm,slow?6:32):single||Math.min(slow?4:32,Math.floor(carry))
 if(warm)warm-=count
 else if(single)single=0
 else carry=playing?Math.min(1,carry-count):0
 if(count||dirty){
   dirty=false
   if(rebuild){
     device.set(material(scene,w,h,Number($('phase').value)),clearField)
     rebuild=clearField=false
   }
   const stepsPerCycle=period()
   const drives=Array.from({length:count},()=>{
     const v=drive(step++,stepsPerCycle,pulse,cycles)
     cycles+=1/stepsPerCycle
     return v
   })
   const ev=Number($('gain').value)
   const gain=(city?72:setup.value==='slits'?104:46)*2**(ev/2)
   try{
     const cut=await device.run(drives,{probe,mode,gain})
     if(token!==generation)return
     if(!warm||!reduce){
       $('surface').style.visibility='visible'
       graph(cut)
     }
     const seconds=step*scene.span/w*courant/lightSpeed
     $('time').value=city?(seconds*1e6).toFixed(3)+' µs':(seconds*1e15).toFixed(2)+' fs'
   }catch(e){
     if(token!==generation)return
     if(!slow)fallback(e)
     else{console.error(e);$('notice').hidden=false;$('notice').textContent='Field interrupted. Reset to retry.'}
     return
   }
 }
 requestAnimationFrame(now=>frame(now,token))
}

function remember(){
 history.push(state())
 if(history.length>12)history.shift()
}
function undo(){
 if(!scene||!history.length)return
 restore(history.pop());drag=null;update(true)
 if(!pulse)warm=Math.ceil(1100*w/640)
}
function point(e){
 const rect=stage.getBoundingClientRect()
 return {x:clamp((e.clientX-rect.left)*w/rect.width,0,w-1),
         y:clamp((e.clientY-rect.top)*h/rect.height,0,h-1)}
}
function edit(p){
 if(drag.kind==='probe'){probe=Math.round(p.x);label();return}
 if(drag.kind==='move'){
   const x=clamp(p.x,w*.035,w*.965),y=clamp(p.y,h*.06,h*.94)
   if(!scene.index[Math.floor(y)*w+Math.floor(x)])return
   scene.sources[drag.id]={x,y}
 }else{
   const n={erase:1,wall:0,glass}[drag.kind]
   const segment={a:bench(drag.last),b:bench(p),r:n===0?3:11,n}
   edits.push(segment);paint(scene.index,w,h,segment)
   if(n===0)for(const src of scene.sources){
     if(scene.index[Math.floor(src.y)*w+Math.floor(src.x)])continue
     const hole={a:bench(src),b:bench(src),r:2,n:1}
     edits.push(hole);paint(scene.index,w,h,hole)
   }
 }
 drag.last=p
 update()
}
stage.onpointerdown=e=>{
 if(!scene||drag||e.button!==0)return
 stage.setPointerCapture(e.pointerId);stage.focus({preventScroll:true})
 const p=point(e),r=w*20/stage.clientWidth
 let id=scene.sources.findIndex(q=>Math.hypot(p.x-q.x,p.y-q.y)<r)
 let kind=tool
 if(kind==='move'&&id<0&&Math.abs(probe-p.x)<r)kind='probe'
 if(kind==='add'){
   if(scene.sources.length===7||!scene.index[Math.floor(p.y)*w+Math.floor(p.x)])return
   remember()
   id=scene.sources.push(p)-1;kind='move';update()
 }else if(kind!=='probe'){
   remember()
   if(kind==='erase'&&id>=0&&scene.sources.length>1){
     scene.sources.splice(id,1);update();return
   }
 }
 drag={kind,id:Math.max(0,id),last:p,pointer:e.pointerId}
 edit(p)
}
stage.onpointermove=e=>{if(drag?.pointer===e.pointerId)edit(point(e))}
stage.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)drag=null}
function transport(on){playing=on;warm=0;carry=0;single=0;label()}
$('play').onclick=()=>{if(scene)transport(!playing)}
$('step').onclick=()=>{if(scene){transport(false);single++}}
function emit(packet){
 if(!scene)return
 pulse=packet
 $('speed').value=packet?'12':'1'
 update(true);transport(true)
}
$('pulse').onclick=()=>emit(true)
$('continuous').onclick=()=>emit(false)
$('tools').onclick=e=>{const button=e.target.closest('button');if(button)choose(button.dataset.tool)}
$('reset').onclick=setup.onchange=()=>start()
mesh.onchange=()=>start(true)
$('undo').onclick=undo
$('help').onclick=()=>$('guide').showModal()
$('field').onclick=()=>{if(scene){mode=1;label()}}
$('intensity').onclick=()=>{if(scene){mode=0;label()}}
$('gain').oninput=()=>{if(scene)label()}
$('phase').oninput=()=>{if(scene)update()}
$('wavelength').oninput=()=>{if(scene)label()}
document.addEventListener('keydown',e=>{
 if(!scene||$('guide').open||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select'))return
 if(e.key===' '&&!e.target.matches('button'))$('play').click()
 else if(e.key==='.')$('step').click()
 else if(e.key.toLowerCase()==='p')emit(true)
 else if(e.key.toLowerCase()==='z')undo()
 else if(e.key.startsWith('Arrow')){
   const dx=+(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=+(e.key==='ArrowDown')-(e.key==='ArrowUp')
   if(e.shiftKey){probe=clamp(probe+(dx-dy)*4,0,w-1);label()}
   else{
     if(!e.repeat)remember()
     const {x,y}=scene.sources[0]
     drag={kind:'move',id:0};edit({x:x+dx*4,y:y+dy*4});drag=null
   }
 }else return
 e.preventDefault()
})
if(cpu)mesh.value='320'
start()
