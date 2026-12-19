import {sceneFrame,primaryTree} from './scene-frame.js?v=85795f56c66f'
// All combinations operate on ungraded floating point radiance. Motion and
// focus changes occur before the ray generators sample each frame.
import {previewParams} from './light-field.js?v=85795f56c66f'
import {syncWorker} from './residency.js?v=85795f56c66f'
import {clamp,develop} from './world.js?v=85795f56c66f'
import {imageScale} from './zoom.js?v=85795f56c66f'
import {frameBasis} from './stage.js?v=85795f56c66f'
import {stepGarden,plants} from './garden.js?v=85795f56c66f'
import {subjectBase} from './subjects.js?v=85795f56c66f'
import {cloth,saveFrame,HZ} from './drape.js?v=85795f56c66f'
import {moving,places} from './streets.js?v=85795f56c66f'
import {resolution,dimensions,prepareGPU,cpu,recordSensor} from './exposure.js?v=85795f56c66f'

const lerp=(a,b,t)=>a+(b-a)*t
const power=x=>x>=999?0:1/x
// Even optical-power spacing keeps the predicted defocus step roughly
// constant across the bracket. 999 is the camera's infinity detent.
export function focusAt(a,b,t){
 if(t===0)return a
 if(t===1)return b
 return Math.min(999,1/lerp(power(a),power(b),t))
}
const radians=Math.PI/180
export function poseAt(s,plan,t){
 const start={pan:0,tilt:0,push:0,focus:s.focus}
 const [a,b]=t<.5?[start,plan.mid]:[plan.mid,plan.end]
 const v=t<.5?t*2:2*t-1
 const k=plan.ease?v*v*(3-2*v):v
 const yaw=s.yaw+radians*lerp(a.pan,b.pan,k)
 const pitch=clamp(s.pitch-radians*lerp(a.tilt,b.tilt,k),-1.565,1.565)
 const focus=focusAt(a.focus,b.focus,k)
 const push=lerp(a.push,b.push,k)
 // Pan about the entrance pupil. In a studio the controller normally
 // rotates about the subject instead. A push travels on the original axis.
 const [forward]=frameBasis(s),[axis]=frameBasis({yaw,pitch})
 const target=s.target.map((x,i)=>x+(axis[i]-forward[i])*s.distance+forward[i]*push)
 return {target,yaw,pitch,focus}
}
export function sequence(s,p){
 const {count,duration,mode}=p
 if(!Number.isInteger(count)||count<2||count>32)throw RangeError('Invalid frame count')
 if(mode==='stack'&&!(p.near>0&&p.near<p.far&&p.far<=999))throw RangeError('Choose a near focus closer than the far focus.')
 if(mode==='long'&&s.type===10&&duration>4*count)throw RangeError('Use more frames to keep each silk exposure under four seconds.')
 if(mode!=='stack'&&!(duration>=.1&&duration<=30))throw RangeError('Choose between 0.1 and 30 seconds.')
 return Array.from({length:count},(_,i)=>{
   const u=i/(count-1)
   if(mode==='stack')return {at:0,focus:focusAt(p.near,p.far,u)}
   if(mode==='motion')return {at:u*duration,...poseAt(s,p,u)}
   // Water and street shutters straddle the sampled instant. The fabric
   // solver samples the interval behind the current clock instead.
   const shutter=duration/count
   return {at:shutter*(i+(s.type===10?1:.5)),shutter,echo:0}
 })
}

// Correct the ideal macro camera's lens extension by mapping every focus
// plane to the common field of view (the tightest crop). Prescriptions can
// have more complex breathing and are not warped here.
export function align(rgb,w,h,scale){
 if(scale===1)return rgb
 const out=new Float32Array(rgb.length)
 for(let y=0,i=0;y<h;y++){
   const Y=(y+.5-h/2)*scale+(h-1)/2,y0=Math.floor(Y),y1=Math.min(h-1,y0+1),v=Y-y0
   for(let x=0;x<w;x++){
     const X=(x+.5-w/2)*scale+(w-1)/2,x0=Math.floor(X),x1=Math.min(w-1,x0+1),u=X-x0
     const a=3*(w*y0+x0),b=3*(w*y0+x1),c=3*(w*y1+x0),d=3*(w*y1+x1)
     for(let j=0;j<3;j++)out[i++]=lerp(lerp(rgb[a+j],rgb[b+j],u),lerp(rgb[c+j],rgb[d+j],u),v)
   }
 }
 return out
}
function box(a,b,w,h,r){
 // A separable running sum keeps the cost independent of filter radius.
 for(let y=0;y<h;y++){
   const row=w*y
   let sum=0
   for(let x=-r;x<=r;x++)sum+=a[row+clamp(x,0,w-1)]
   for(let x=0;x<w;x++){
     b[row+x]=sum/(2*r+1)
     sum+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)]
   }
 }
 for(let x=0;x<w;x++){
   let sum=0
   for(let y=-r;y<=r;y++)sum+=b[x+w*clamp(y,0,h-1)]
   for(let y=0;y<h;y++){
     a[x+w*y]=sum/(2*r+1)
     sum+=b[x+w*Math.min(h-1,y+r+1)]-b[x+w*Math.max(0,y-r)]
   }
 }
}
// Pool robust log-luminance gradients across a neighbourhood. A soft mask
// avoids hard seams, while a small floor blends all planes in flat areas.
// Only the current exposure and running sums are retained at full precision.
export class Accumulator{
 constructor(w,h,stack){
   this.w=w;this.h=h;this.n=0
   this.total=new Float32Array(w*h*3)
   if(stack){
     this.weights=new Float32Array(w*h)
     this.light=new Float32Array(w*h)
     this.edge=new Float32Array(w*h)
   }
 }
 add(rgb){
   const {w,h,total,light,edge,weights}=this
   if(rgb.length!==total.length)throw RangeError('Exposure dimensions changed')
   this.n++
   if(!weights){
     for(let i=0;i<rgb.length;i++)total[i]+=rgb[i]
     return
   }
   for(let p=0,i=0;p<w*h;p++,i+=3)light[p]=Math.log1p(3*(.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2]))
   box(light,edge,w,h,1)
   for(let y=0,i=0;y<h;y++){
     const up=Math.max(0,y-2)*w,down=Math.min(h-1,y+2)*w
     for(let x=0;x<w;x++,i++){
       const dx=light[i+Math.min(2,w-1-x)]-light[i-Math.min(2,x)]
       const dy=light[down+x]-light[up+x]
       edge[i]=Math.min(1,Math.hypot(dx,dy))
     }
   }
   box(edge,light,w,h,3);box(edge,light,w,h,2)
   for(let i=0,p=0;p<w*h;p++,i+=3){
     const v=.01+edge[p],weight=v*v*v*v
     weights[p]+=weight
     total[i]+=rgb[i]*weight;total[i+1]+=rgb[i+1]*weight;total[i+2]+=rgb[i+2]*weight
   }
 }
 finish(){
   if(!this.n)throw Error('No exposures')
   const {weights,n,total}=this
   for(let i=0;i<total.length;i++)total[i]/=weights?weights[(i/3)|0]:n
   return total
 }
}

// Advance a private snapshot. Never move the user's camera, physics state,
// traffic queues or simulation clock as a side effect of making a print.
export function setFrame(s,base,frame,city,side){
 const time=base.time+frame.at
 const {at,...settings}=frame
 Object.assign(s,settings)
 if(s.type===10){
   const sim=cloth(s)
   while(sim.steps<Math.round(time*HZ))sim.tick(s)
 }else if(s.type===7&&frame.at>0){
   const model=subjectBase(s)
   const b=plants(s,model)
   if(!b.steps&&base.time)b.steps=Math.round(base.time*90)
   s.speed=1
   let dt=time-s.time
   while(dt>1e-8){
     const d=Math.min(dt,.1)
     stepGarden(s,model,d);dt-=d
   }
   s.time=time
 }else{
   if(s.type===6&&city&&!city.drop&&s.transit){
     // A jump over half a second would reset the local traffic solver.
     while(time-s.time>.4){s.time+=.35;moving(s,city,true,side)}
   }
   s.time=s.type===13&&time>20?time%20:time
 }
}
async function trace(room,s,spec,w,h,signal,report){
 const check=()=>signal.throwIfAborted()
 const {n,side,bounces}=spec
 const {geometry,dynamic,params}=sceneFrame(s,{city:room.city,side,aspect:w/h,
   portrait:room.portraitMap,bounces,spectral:room.spectral})
 const geo=primaryTree(s,geometry)
 for(;;){
   check()
   let tracer
   try{
     const device=spec.device
     tracer=device?await prepareGPU(room,params,geo,dynamic,device):cpu(room,params,geo,dynamic)
     check()
     const out=new Float32Array(3*w*h),stride=Math.max(1,Math.floor(120000/w))
     let done=0
     const progress=amount=>{done+=amount;report(done/(w*h*n),device?.label||'WASM')}
     for(let y=0;y<h;y+=stride){
       const rows=Math.min(stride,h-y)
       const strip=await tracer.band(w,h,y,rows,n,progress,check)
       check()
       for(let i=0,j=y*w*3;i<strip.length;i++)out[j++]=strip[i]/n
     }
     return out
   }catch(error){
     check()
     if(!spec.device||error instanceof RangeError)throw error
     spec.device=null;spec.fallback=true
     room.photoFailed=true;room.feedback('device')
   }finally{tracer?.dispose()}
 }
}
export async function shootSequence(room,base,plan,signal,progress,frameReady){
 const frames=sequence(base,plan),spec=resolution(room,plan)
 spec.bounces=room.bounces??10
 const [w,h]=dimensions(room.aspect,plan.side)
 const stack=plan.mode==='stack',s=structuredClone(base)
 const acc=new Accumulator(w,h,stack)
 const crop=stack?imageScale({...s,focus:plan.near}):1
 const start=performance.now()
 if(s.type===10)cloth(s).texture=cloth(room.scene).texture
 if(room.exporting)throw Error('The shutter is already open.')
 room.lock()
 try{
   for(const [i,frame] of frames.entries()){
     signal.throwIfAborted()
     setFrame(s,base,frame,room.city,plan.side)
     const rgb=await trace(room,s,spec,w,h,signal,(f,backend)=>progress(i,f,backend))
     acc.add(stack?align(rgb,w,h,imageScale(s)/crop):rgb)
     await frameReady(rgb,w,h,i,frame)
   }
   signal.throwIfAborted()
   const stats={w,h,n:spec.n,bounces:spec.bounces,seconds:(performance.now()-start)/1000,
     backend:(spec.device?.label||(spec.fallback?'WASM fallback':'WASM'))+' × '+frames.length}
   return {rgb:acc.finish(),w,h,stats,frames}
 }finally{room.unlock()}
}

// Digital negative: RGB float32, little-endian, rows bottom to top. Values
// above display white survive, with no white balance, grain or tone curve.
export function pfm({rgb,w,h}){
 const head=new TextEncoder().encode('PF\n'+w+' '+h+'\n-1.0\n')
 const out=new Uint8Array(head.length+rgb.byteLength),data=new DataView(out.buffer,head.length)
 out.set(head)
 for(let y=h-1,k=0;y>=0;y--)for(let i=3*w*y;i<3*w*(y+1);i++,k+=4)data.setFloat32(k,rgb[i],true)
 return out
}

const crcTable=Uint32Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)
 return v
})
// Store the already compressed frames directly, so no encoder, network,
// temporary files or ZIP library are required on mobile.
export function archive(files){
 const chunks=[],directory=[]
 let offset=0,size=0
 for(const [name,bytes] of files){
   const filename=new TextEncoder().encode(name),n=filename.length
   let crc=0xffffffff
   for(let i=0;i<bytes.length;i++)crc=crcTable[(crc^bytes[i])&255]^(crc>>>8)
   const local=new Uint8Array(30+n),d=new DataView(local.buffer)
   d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(12,33,true)
   d.setUint32(14,~crc,true);d.setUint32(18,bytes.length,true);d.setUint32(22,bytes.length,true)
   d.setUint16(26,n,true);local.set(filename,30)
   const central=new Uint8Array(46+n),c=new DataView(central.buffer)
   c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);central.set(local.subarray(4,30),6)
   c.setUint32(42,offset,true);central.set(filename,46)
   chunks.push(local,bytes);directory.push(central)
   size+=central.length;offset+=local.length+bytes.length
 }
 const end=new Uint8Array(22),d=new DataView(end.buffer)
 d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true)
 d.setUint32(12,size,true);d.setUint32(16,offset,true)
 return new Blob([...chunks,...directory,end],{type:'application/zip'})
}

// Grade from the immutable digital negative for every edit. Hue-preserving
// highlight compression and a smooth shadow lift precede the stock curve.
export function grade(frame,settings,image){
 const {w,h}=frame,rgb=frame.sensor?.rgb||frame.rgb,{shadows=0,highlights=0,saturation=100}=settings
 const work=new Float32Array(rgb.length)
 const scale=2**settings.ev
 for(let i=0;i<rgb.length;i+=3){
   const y=.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2],x=y*scale
   const gain=2**(shadows*.01/(1+5*x)+highlights*.01*x/(x+.8))
   for(let j=0;j<3;j++)work[i+j]=Math.max(0,lerp(y,rgb[i+j],saturation*.01)*gain)
 }
 develop(image,work,w,h,1,settings,0,h,false,false,null,!!frame.sensor)
 return image
}

const modes={stack:'Focus stack',long:'Long exposure',motion:'Camera path'}
const fixed=n=>String(+n.toFixed(4))
const fields=[['pan','Pan °',-180,180],['tilt','Tilt °',-85,85],['push','Push',-30,30],['focus','Focus',0,999]]
const stocks=['Natural','Warm stock','Monochrome','Cross-process']
const desc={
 stack:'Combine the sharpest regions at a single instant. Focus advances in equal diopters.',
 long:'Average consecutive exposures in linear light. Keep the camera fixed while the world moves.',
 motion:'Start at the viewfinder. Set the halfway and final poses, then export the frames or their average.'
}
const tone=[['ev','Exposure',-8,8,.1],['wb','White balance',2000,10500,50],
 ['highlights','Highlights',-200,100,5],['shadows','Shadows',-100,200,5],['saturation','Saturation',0,175,5]]
const outputCanvas=(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c
}
function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='Lumen-'+name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const jpeg=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('JPEG unavailable')),'image/jpeg',.965))
const getURL=b=>new Promise((ok,no)=>{
 const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(f.error);f.readAsDataURL(b)
})
// Independent optical previews leave the main viewfinder undisturbed.
function finder(room,canvas,base){
 const worker=new Worker('./trace-worker.js?v=85795f56c66f',{type:'module'})
 const {module,atlas,prints}=room.previewAssets
 worker.postMessage({module,atlas,texture:room.geometry?.art})
 if(prints)worker.postMessage({prints})
 if(room.geometry)syncWorker(worker,room.geometry,room.dynamic)
 let id=0,open=true,next=null,busy=false
 function send(m){busy=true;worker.postMessage(m)}
 worker.onmessage=({data})=>{
   busy=false
   if(!open||!next)return
   if(data.id!==id){send(next.frame);return}
   const {w,h,sample}=next.frame
   if(sample===0)next.sum=data.pixels
   else if(sample>0)for(let i=0;i<data.pixels.length;i++)next.sum[i]+=data.pixels[i]
   if(sample<0||sample===1||sample===3){
     const image=new ImageData(w,h)
     develop(image.data,sample<0?data.pixels:next.sum,w,h,Math.max(1,sample+1),next.scene)
     canvas.width=w;canvas.height=h
     canvas.getContext('2d').putImageData(image,0,0)
   }
   // The first pass is a fast centre ray. Real pupil samples are necessary
   // for a useful preview of focus shifts, even on an ideal lens.
   if(sample<3){
     next.frame.quality=1
     next.frame.sample++
     send(next.frame)
   }
 }
 return {
   show(frame){
     if(!open)return
     const [w,h]=dimensions(room.aspect,384)
     const scene={...base,...frame}
     if(scene.type===10)cloth(scene).texture=cloth(base).texture
     const params=previewParams(scene,room)
     params[1032]=Math.min(4,params[1032])
     next={scene,frame:{id:++id,rev:id,w,h,rows:h,y:0,pack:params,sample:-1,quality:0}}
     if(!busy)send(next.frame)
   },
   stop(){open=false;worker.terminate()}
 }
}

export function openBracket({room,scene,dialog,near,save,scale}){
 const unit=scene.field==='drop'?'u':'m'
 const inspect=scene.optic===0&&scene.inspect
 const pinhole=!!inspect?.deep
 const optics=(pinhole?'Pinhole':'ƒ/'+scene.stop)+(inspect?' · '+fixed(inspect.ratio)+'× inspection':'')
 // Center an odd bracket on the selected focal plane in optical power.
 const center=scene.focus,spread=scene.type===13?.006:scene.type===9?.028:scene.type===7?(scene.lens>=150?.025:.06):.22
 const low=Math.max(near,+fixed(center>=999?scene.lens*.3:center/(1+spread)))
 const high=+fixed(Math.min(999,center/(1-spread)))
 const numeric=(name,value,min,max,title)=>'<input type="number" inputmode="decimal" step="any" min="'+min+'" max="'+max+'" value="'+value+'" aria-label="'+title+'" name="'+name+'" required>'
 const key=(name,label,end)=>'<div class="sqKey"><span>'+label+'</span>'+fields.map(([k,title,min,max])=>
   numeric(name+k,k==='pan'?(end?2:1):k==='focus'?fixed(center):0,k==='focus'?near:min,max,label+' '+title)).join('')+'</div>'
 const tab=(id,title)=>'<button type="button" data-sequence="'+id+'">'+title+'</button>'
 dialog('Sequences',`
 <div id="bracket">
   <div class="sqTabs">${Object.entries(modes).map(([k,v])=>tab(k,v)).join('')}${scale?'<button id="sqScale" type="button" title="Film a zoom through the subject at the centre">Scale film</button>':''}</div>
   <div class="sqGrid">
     <div class="sqLeft">
       <div class="sqViewer">
         <canvas id="sqPrint" width="1" height="1" aria-label="Sequence preview"></canvas>
         <span id="sqBadge">Viewfinder</span>
       </div>
       <div id="sqScrub">
         <div class="sqBetween"><span id="sqLabel"></span><output id="sqPosition"></output></div>
         <input id="sqSeek" aria-label="Preview frame" type="range" min="0" max="4" step="1" value="0">
       </div>
       <div id="sqFrames" hidden></div>
       <div id="sqReview" hidden><button id="sqPlay">Play</button><button id="sqMix">Composite</button>
         <button id="sqFramesZip">Frames ↓</button><button id="sqLinear">PFM ↓</button><button id="sqRaw">DNG ↓</button>
       </div>
     </div>
     <div class="sqRight">
       <form id="sqProgram">
         <fieldset>
          <div id="sqStack" class="sqPair">
           <label>Near · ${unit}${numeric('near',low,near,999,'Near focus')}</label>
           <label>Far · ${unit}${numeric('far',high,near,999,'Far focus')}</label>
          </div>
          <div id="sqTiming" class="sqPair" hidden>
           <label>Duration · s${numeric('duration',1,.1,30,'Duration in seconds')}</label>
           <label id="sqEase">Interpolation<select name="ease"><option value="0">Linear</option><option value="1">Ease in & out</option></select></label>
          </div>
          <div id="sqPath" hidden>
            <div class="sqKey"><span></span><span>Pan °</span><span>Tilt °</span><span>Push ${unit}</span><span>Focus ${unit}</span></div>
            ${key('mid','½',false)}${key('end','End',true)}
          </div>
          <div class="sqPair">
            <label>Frames<select name="count">${[3,5,9,17,25].map(x=>'<option>'+x+'</option>').join('')}</select></label>
            <label>Samples per pixel<select name="n">${[2,4,8,16,32,64].map(x=>'<option>'+x+'</option>').join('')}</select></label>
          </div>
          <label>Long edge<select name="side"><option value="320">320 px · Proof</option><option value="768">768 px · Study</option><option value="1280">1,280 px · Fine</option><option value="1920">1,920 px · Print</option></select></label>
          <div class="sqNotes" id="sqHint"></div>
         </fieldset>
         <button class="primary" type="submit" id="sqExpose">Expose sequence</button>
       </form>
       <div id="sqDevelop" hidden>
         <div class="sqBetween"><strong>Develop</strong><button id="sqReset">Reset</button></div>
         ${tone.map(([id,label,min,max,step])=>'<label><span class="sqBetween">'+label+'<output id="read'+id+'"></output></span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" id="grade'+id+'"></label>').join('')}
         <select id="sqStock" aria-label="Film stock">${stocks.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select>
         <div class="sqPair"><button id="sqJpeg" class="secondary">JPEG ↓</button><button id="sqSave" class="primary">Save to Gallery</button></div>
         <button id="sqBack">Edit sequence</button>
       </div>
     </div>
   </div>
   <div class="sqStatus"><span id="sqStatus" role="status"></span><button id="sqStop" class="secondary" hidden>Cancel</button></div>
   <progress id="sqProgress" max="1" value="0" hidden></progress>
 </div>`,true)
 const $=id=>document.getElementById(id)
 const box=$('dialog'),root=$('bracket'),form=$('sqProgram'),f=form.elements
 const canvas=$('sqPrint'),ctx=canvas.getContext('2d',{alpha:false}),strip=$('sqFrames'),seek=$('sqSeek')
 const tabs=[...root.querySelectorAll('[data-sequence]')]
 if(pinhole){
   const stack=tabs.find(b=>b.dataset.sequence==='stack')
   stack.disabled=true
   stack.title='Focus stacking requires a finite aperture.'
 }
 if(scale)$('sqScale').onclick=()=>{
   if(job)return
   stopPreview()
   box.addEventListener('close',scale,{once:true})
   box.close()
 }
 const status=str=>{$('sqStatus').textContent=str},badge=str=>{$('sqBadge').textContent=str}
 const base=saveFrame(scene)
 if(scene.type===10)cloth(base).texture=cloth(scene).texture
 let mode,job,preview,stamp,result,plan,gradeScene,renderRequest,playback,previewTimer
 let photos=[],urls=[]
 f.count.value=5;f.n.value=room.renderer()?16:4;f.side.value=room.renderer()?768:320
 const readPlan=()=>{
   const key=name=>Object.fromEntries(fields.map(([k])=>[k,+f[name+k].value]))
   return {mode,near:+f.near.value,far:+f.far.value,duration:+f.duration.value,
     mid:key('mid'),end:key('end'),ease:!!+f.ease.value,count:+f.count.value,n:+f.n.value,side:+f.side.value}
 }
 const live=()=>box.open&&root.isConnected
 const frameLabel=frame=>mode==='stack'?(frame.focus>=999?'∞':fixed(frame.focus)+' '+unit):fixed(frame.at)+' s'
 function stopPreview(){
   clearTimeout(previewTimer);preview?.stop();preview=null
 }
 function update(){
   if(job||result||!live())return
   const p=readPlan()
   seek.max=p.count-1
   if(!form.checkValidity()){status('Check the marked settings before exposing.');return}
   let sample
   try{sample=sequence(base,p)[+seek.value]}catch(e){status(e.message);return}
   status(dimensions(room.aspect,p.side).join(' × ')+' · '+p.count+' frames · '+base.lens+' mm · '+optics)
   $('sqPosition').textContent=frameLabel(sample)
   $('sqLabel').textContent=mode==='long'?'Exposure intervals':'Preview · '+(+seek.value+1)+' / '+p.count
   badge(mode==='long'?'Starting view':mode==='stack'?'Focus preview':'Pose preview')
   clearTimeout(previewTimer)
   previewTimer=setTimeout(()=>{
     try{
       preview??=finder(room,canvas,base)
       preview.show(mode==='long'?{}:sample)
     }catch{badge('Preview unavailable')}
   },100)
 }
 function choose(id){
   mode=id
   for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.sequence===id))
   for(const [el,show] of [['sqStack',id==='stack'],['sqTiming',id!=='stack'],['sqEase',id==='motion'],['sqPath',id==='motion']]){
     $(el).hidden=!show
     for(const inp of $(el).querySelectorAll('input,select'))inp.disabled=!show||pinhole&&inp.name.endsWith('focus')
   }
   seek.max=+f.count.value-1;seek.value=id==='stack'?Math.floor(+f.count.value/2):0;seek.disabled=id==='long'
   $('sqScrub').hidden=id==='long'
   $('sqHint').textContent=desc[id]+(id==='stack'?(base.optic?' Lens breathing may shift edges.':'')+' Set 999 for infinity.':id==='motion'?' Push moves along the starting axis. The preview holds time still.':base.auto?' Auto compensates brightness.':' Manual exposure uses the full duration.')
   if(pinhole)$('sqHint').textContent+=' Pinhole inspection keeps every distance in focus.'
   update()
 }
 for(const b of tabs)b.onclick=()=>choose(b.dataset.sequence)
 form.oninput=seek.oninput=update
 function stopPlay(){
   clearInterval(playback);playback=null;$('sqPlay').textContent='Play'
 }
 function clear(){
   cancelAnimationFrame(renderRequest);stopPreview();stopPlay()
   for(const u of urls)URL.revokeObjectURL(u)
   urls=[];photos=[];result=null;strip.replaceChildren()
 }
 function settings(){
   const s={...base,film:+$('sqStock').value}
   for(const [k] of tone)s[k]=+$('grade'+k).value
   if(mode==='long')s.shutter=plan.duration
   return s
 }
 function gradeTo(c){
   const {w,h}=result
   const img=new ImageData(w,h)
   gradeScene=settings()
   grade(result,gradeScene,img.data)
   c.getContext('2d').putImageData(img,0,0)
 }
 function showMix(){
   if(!result)return
   stopPlay();cancelAnimationFrame(renderRequest)
   for(const b of strip.children)b.setAttribute('aria-pressed','false')
   $('sqMix').setAttribute('aria-pressed','true')
   badge(modes[mode]+' · '+photos.length)
   gradeTo(canvas)
 }
 function adjust(){
   for(const [k] of tone)$('read'+k).textContent=$('grade'+k).value+(k==='ev'?' EV':k==='wb'?' K':'%')
   $('sqSave').disabled=false;$('sqSave').textContent='Save to Gallery'
   cancelAnimationFrame(renderRequest);renderRequest=requestAnimationFrame(showMix)
 }
 function reset(){
   for(const [k] of tone)$('grade'+k).value=k==='saturation'?100:base[k]??0
   $('sqStock').value=base.film??0;adjust()
 }
 $('sqDevelop').oninput=adjust
 $('sqReset').onclick=reset
 $('sqMix').onclick=showMix
 function showFrame(i){
   cancelAnimationFrame(renderRequest)
   const b=strip.children[i],img=b.firstChild
   if(!img.naturalWidth)return
   $('sqMix').setAttribute('aria-pressed','false')
   for(const btn of strip.children)btn.setAttribute('aria-pressed',String(btn===b))
   ctx.drawImage(img,0,0)
   badge('Original '+(i+1)+' · '+frameLabel(result.frames[i]))
   if(playback)strip.scrollLeft=b.offsetLeft-strip.offsetLeft-(strip.clientWidth-b.clientWidth)/2
 }
 $('sqPlay').onclick=()=>{
   if(playback){stopPlay();return}
   let i=0
   $('sqPlay').textContent='Pause'
   playback=setInterval(()=>showFrame(i++%photos.length),mode==='stack'?350:clamp(1000*plan.duration/plan.count,70,1000))
 }
 $('sqJpeg').onclick=async()=>{
   showMix()
   download(await jpeg(canvas),stamp+'.jpg')
 }
 $('sqRaw').title='Download the simulated sensor exposure of the ungraded composite'
 $('sqRaw').onclick=()=>download(result.sensor.raw,stamp+'.dng')
 $('sqLinear').title='Download 32-bit scene-linear RGB before development as Portable Float Map'
 $('sqLinear').onclick=()=>download(new Blob([pfm(result)],{type:'application/octet-stream'}),stamp+'.pfm')
 $('sqFramesZip').title='Download the original JPEG exposures and camera program'
 $('sqFramesZip').onclick=async()=>{
   const copy=photos,name=stamp
   const meta={...plan,coating:room.coating,spectral:!!room.spectral,lens:base.lens,stop:base.stop,iso:base.iso,initialFocus:base.focus,unit,shutter:base.shutter,wb:base.wb,ev:base.ev,film:stocks[base.film],auto:base.auto}
   if(inspect)meta.inspection={ratio:inspect.ratio,projection:pinhole?'pinhole':'lens'}
   if(pinhole){delete meta.stop;delete meta.coating}
   const files=await Promise.all(copy.map(async(blob,i)=>['frame-'+String(i+1).padStart(3,'0')+'.jpg',new Uint8Array(await blob.arrayBuffer())]))
   files.push(['sequence.json',new TextEncoder().encode(JSON.stringify(meta,null,2))])
   download(archive(files),name+'-frames.zip')
 }
 $('sqSave').onclick=async()=>{
   const b=$('sqSave');b.disabled=true
   showMix()
   const storedScene={...base,wb:gradeScene.wb,film:gradeScene.film,ev:gradeScene.ev}
   const stats={...result.stats,backend:modes[mode]+' · '+result.stats.backend}
   const recipe={...plan,...Object.fromEntries(tone.map(([k])=>[k,gradeScene[k]]))}
   const item={id:Date.now(),raw:room.raw===0?null:result.sensor.raw,scene:storedScene,geo:base.type===6?places.get(base.key):null,stats,sequence:recipe}
   try{
     item.url=await getURL(await jpeg(canvas))
     const ok=await save(item)
     if(live()){b.textContent='Saved';status(ok?'Saved to Gallery. Reopen restores the starting camera.':'Saved for this session. Download a JPEG to keep it.')}
   }catch{if(live()){b.disabled=false;status('Gallery unavailable. Use JPEG to save this print.')}}
 }
 function edit(){
   clear()
   $('sqReview').hidden=$('sqDevelop').hidden=strip.hidden=true
   form.hidden=false
   for(const b of tabs)b.disabled=pinhole&&b.dataset.sequence==='stack'
   choose(mode)
 }
 $('sqBack').onclick=edit
 const abort=()=>{job?.abort();status('Closing the shutter…')}
 $('sqStop').onclick=abort
 function closeDuringCapture(e){
   if(!job)return
   if(e.type==='click'&&e.target!==box&&!e.target.closest('#close'))return
   e.preventDefault();e.stopImmediatePropagation();abort()
 }
 box.addEventListener('cancel',closeDuringCapture)
 box.addEventListener('click',closeDuringCapture,true)
 window.addEventListener('resize',update)
 box.addEventListener('close',()=>{
   window.removeEventListener('resize',update)
   job?.abort();clear()
   box.removeEventListener('cancel',closeDuringCapture)
   box.removeEventListener('click',closeDuringCapture,true)
   root.remove()
 },{once:true})
 form.onsubmit=async e=>{
   e.preventDefault()
   if(job||result)return
   plan=readPlan()
   try{sequence(base,plan)}catch(e){status(e.message);return}
   stopPreview();job=new AbortController()
   stamp=mode+'-'+Date.now()
   const meter=$('sqProgress')
   meter.value=0
   meter.hidden=$('sqStop').hidden=strip.hidden=false
   form.querySelector('fieldset').disabled=$('sqExpose').disabled=true
   $('sqScrub').hidden=true
   for(const b of tabs)b.disabled=true
   status('Opening the shutter…')
   const report=(i,f,backend)=>{
     if(!live()||job.signal.aborted)return
     meter.value=(i+f)/plan.count
     status(backend+' · Frame '+(i+1)+' / '+plan.count+' · '+Math.floor(100*meter.value)+'%')
   }
   const ready=async(rgb,w,h,i,frame)=>{
     if(!live())return
     canvas.width=w;canvas.height=h
     // The accumulator already owns each sample. Original frames use the
     // same optical pipeline as single shots, at their own focus and duration.
     const {pixels}=await recordSensor(rgb,w,h,{...base,...frame},
       {raw:0,coating:room.coating,spectral:room.spectral},job.signal)
     if(!live()||job.signal.aborted)return
     ctx.putImageData(new ImageData(pixels,w,h),0,0)
     badge('Frame '+(i+1)+' · '+frameLabel(frame))
     const blob=await jpeg(canvas)
     if(!live()||job.signal.aborted)return
     photos.push(blob)
     const img=new Image(),b=document.createElement('button')
     img.alt='Frame '+(i+1)+' · '+frameLabel(frame)
     img.src=URL.createObjectURL(blob);urls.push(img.src)
     b.disabled=true;b.title=img.alt;b.append(img)
     b.onclick=()=>{stopPlay();showFrame(i)}
     strip.append(b);strip.scrollLeft=strip.scrollWidth
   }
   let error
   try{
     result=await shootSequence(room,base,plan,job.signal,report,ready)
     status('Exposing composite on the sensor…')
     const scene=mode==='long'?{...base,shutter:plan.duration}:base
     // Preserve the immutable linear composite for floating-point export.
     result.sensor=await recordSensor(result.rgb.slice(),result.w,result.h,scene,
       {raw:1,coating:room.coating,spectral:room.spectral},job.signal,'Simulated '+modes[mode].toLowerCase()+' composite')
     Object.assign(result.stats,{clip:result.sensor.clip,stops:result.sensor.profile.stops})
   }catch(e){error=e}
   job=null
   if(!live())return
   form.querySelector('fieldset').disabled=$('sqExpose').disabled=false
   meter.hidden=$('sqStop').hidden=true
   if(error){
     edit();status(error.name==='AbortError'?'Sequence cancelled.':'Exposure interrupted. Try a smaller proof.')
     if(error.name!=='AbortError')console.error(error)
     return
   }
   form.hidden=true
   for(const b of strip.children)b.disabled=false
   strip.scrollLeft=0
   $('sqDevelop').hidden=$('sqReview').hidden=false
   reset()
   status(result.w+' × '+result.h+' · PFM retains scene radiance. DNG retains sensor values.')
 }
 choose(scene.type===6||scene.type===10?'long':'stack')
}
