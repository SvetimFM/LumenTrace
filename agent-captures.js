import {bool,choice,int,num,obj,motionKeys,pathFor} from './agent-camera.js?v=85795f56c66f'
import {createVideo,videoFormats} from './agent-video.js?v=85795f56c66f'
import {createTray} from './agent-tray.js?v=85795f56c66f'
import {scaleStops} from './scale-path.js?v=85795f56c66f'
import {canOpenEarth} from './earth-zoom.js?v=85795f56c66f'

const shape=(side,maxSamples)=>({
 width:int(32,side,'Output pixels. Supply both dimensions for an exact frame.'),
 height:int(32,side),samples:int(1,maxSamples,'Path samples per pixel. Start low to scout a scene.'),
 bounces:int(1,20,'Light transport depth for non-Earth scenes.'),
 spectral:bool('Sample twelve wavelengths on the main camera. Use at least four samples.')
})
const output={
 wait:bool('Wait for the finished file. Defaults to true for photos, false for movies.'),
 download:bool('Request a browser download when finished. Default false. Files also remain available by ID.'),
 name:{type:'string',maxLength:64,description:'Optional filename stem, no directory.'}
}
export const previewSchema=obj(shape(960,32))
export const photoSchema=obj({...shape(4096,1024),...output,format:choice(['jpeg','png']),
 raw:bool('Also return a DNG negative.'),gallery:bool('Save in the local photo Gallery. Default true.')})
export const scaleStopsFor=s=>canOpenEarth(s)&&(!s.inspect||s.inspect.home)?[...scaleStops]:scaleStops.slice(1)
const scaleSchema=obj({
 from:choice(scaleStops,'First scale. Check scaleStops in lumen_inspect. Earth requires a geolocated ground camera.'),
 to:choice(scaleStops,'Last scale. Choose a different stop in either direction.'),
 roundTrip:bool('Return to the starting scale within the same duration. Requires at least three frames.'),
 loop:bool('Artistic match from a quark back to Earth. Only for earth to quarks. Requires at least 12 frames. Omit roundTrip.'),
 x:num(0,1,'Surface point from the left of the live viewfinder. Defaults to 0.5.'),
 y:num(0,1,'Surface point from the top of the live viewfinder. Defaults to 0.5.')
},['from','to'])
export const videoSchema=obj({...shape(4096,256),...output,format:choice(['webm','mp4'],'Use a supported WebCodecs format from lumen_inspect. No audio.'),
 duration:num(.05,600,'Seconds. Duration × fps is rounded to a whole frame count, from 2 to 36000.'),
 fps:num(1,120,'Frames per second, default 24. Both dimensions must be even.'),
 speed:num(0,8,'Simulation seconds per second. Default 1 for regular movies. Scale moves freeze the subject.'),
 easing:choice(['smooth','linear','hold'],'Interpolation along each track. Smooth is the default.'),
 scale:{...scaleSchema,description:'Trace one fixed surface across scales. Start in a camera scene. Up to 1920 pixels per side. Omit keyframes, easing, speed, bounces and spectral. Microscopic and subatomic views are representative models.'},
 keyframes:{type:'array',maxItems:120,description:'Increasing times in seconds. Each property moves independently from the starting pose. Relative moves are always relative to that initial camera. Earth takes only lat/lon/altitude/yaw.',
   items:obj({at:num(0,600),...motionKeys},['at'])}
},['duration'])
const id={type:'string',minLength:1,maxLength:80}
export const jobSchema=obj({id,action:choice(['status','cancel','release']),waitMs:int(0,30000,'Optional long poll for completion.')},['id'])
export const mediaSchema=obj({fileId:id,action:choice(['read','download']),offset:int(0,1024**3),length:int(1,262144)},['fileId','action'])
const imageBlob=(canvas,mime)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed.')),mime,.97))
const dataURL=blob=>new Promise((resolve,reject)=>{
 const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob)
})
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function dimensions(input,kind,view){
 const {width:w,height:h}=input,video=kind==='video',preview=kind==='preview'
 const ar=view.width/view.height||1
 const side=preview?384:video?640:1440
 const fit=v=>Math.max(32,video?Math.round(v/2)*2:Math.round(v))
 const width=w??fit(h?h*ar:side*Math.min(ar,1))
 const height=h??fit(width/ar)
 if(Math.max(width,height)>(preview?960:4096)||width*height>12000000)throw Error('Use up to 12 MP, 4096 per side or 960 per preview side.')
 if(video&&(width%2||height%2))throw Error('Choose even video dimensions.')
 return {width,height}
}
function thumb(c){
 const t=document.createElement('canvas'),k=Math.min(1,288/Math.max(c.width,c.height))
 t.width=Math.max(1,Math.round(c.width*k));t.height=Math.max(1,Math.round(c.height*k))
 t.getContext('2d').drawImage(c,0,0,t.width,t.height)
 return t.toDataURL('image/jpeg',.83)
}
function analyze(c){
 const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 const histogram=Array(16).fill(0)
 let sum=0,white=0,black=0
 for(let i=0;i<data.length;i+=4){
   const y=(54*data[i]+183*data[i+1]+19*data[i+2])>>8
   sum+=y;white+=y>=250;black+=y<5;histogram[y>>4]++
 }
 const n=data.length/4
 return {mean:sum/(n*255),nearWhite:white/n,nearBlack:black/n,histogram}
}
export function captures(host){
 const jobs=new Map(),files=new Map()
 let active,formats,tray
 const supported=()=>formats??=videoFormats().catch(()=>[])
 const cancel=id=>jobs.get(id)?.abort.abort()
 const download=fileId=>{
   const file=files.get(fileId)
   if(!file)throw Error('No such file in this tab. Check the returned file IDs.')
   const link=document.createElement('a')
   link.href=file.url;link.download=file.name;link.click()
   return {requested:true,fileId}
 }
 const release=id=>{
   const job=jobs.get(id)
   if(!job)return
   if(job===active)throw Error('Cancel the running exposure first.')
   for(const f of job.files){
     URL.revokeObjectURL(f.url);files.delete(f.id)
   }
   jobs.delete(id);tray?.remove(id)
 }
 const result=j=>({id:j.id,kind:j.kind,status:j.status,progress:j.fraction,
   ...j.summary,...j.error&&{error:j.error},...j.thumbnail&&{thumbnail:j.thumbnail},
   files:j.files.map(({id,name,mime,bytes})=>({id,name,mime,bytes}))})
 const attach=(job,blob,ext,mime=blob.type)=>{
   const file={id:job.id+'-'+ext,name:job.name+'.'+ext,bytes:blob.size,mime,url:URL.createObjectURL(blob),blob}
   files.set(file.id,file);job.files.push(file)
 }
 async function media({fileId,action,offset=0,length=196608}){
   if(action==='download')return download(fileId)
   const file=files.get(fileId)
   if(!file)throw Error('Unknown or released file ID. Only files from this tab’s agent captures are accessible.')
   if(offset>file.bytes)throw Error('Offset beyond end of file.')
   const nextOffset=Math.min(offset+length,file.bytes)
   const base64=(await dataURL(file.blob.slice(offset,nextOffset))).split(',')[1]
   return {fileId,mime:file.mime,bytes:file.bytes,offset,base64,nextOffset,eof:nextOffset===file.bytes}
 }
 async function job({id,action='status',waitMs=0}){
   const j=jobs.get(id)
   if(!j)throw Error('Unknown or expired job. Use lumen_inspect to list recent jobs.')
   if(action==='release'){release(id);return {id,status:'released'}}
   if(action==='cancel'&&active===j){cancel(id);await j.done}
   else if(waitMs&&active===j)await Promise.race([j.done,delay(waitMs)])
   return result(j)
 }
 async function start(kind,p,signal){
   const preview=kind==='preview',video=kind==='video',wait=p.wait??!video
   const earth=host.earth()
   const {width,height}=dimensions(p,kind,host.size())
   const samples=p.samples??(preview||video?2:8),fps=p.fps??24,frames=video?Math.round(fps*p.duration):1
   if(video&&(frames<2||frames>36000))throw Error('A movie needs 2–36000 frames. Adjust duration or fps.')
   // Pick once under the capture lock. Scale takes supply their own camera
   // path and hold the subject at a single instant in either direction.
   const scale=video&&p.scale?{x:.5,y:.5,...p.scale}:null
   if(scale){
     if(earth)throw Error('Land or open a camera scene first. Use scale.from or scale.to to include Earth.')
     if([scale.from,scale.to].includes('earth')&&!scaleStopsFor(host.scene()).includes('earth'))
       throw Error('Start from a geolocated ground camera to include Earth. Check scaleStops in lumen_inspect.')
     if(scale.from===scale.to)throw Error('Choose two different scales.')
     if(scale.loop&&(scale.from!=='earth'||scale.to!=='quarks'||scale.roundTrip))
       throw Error('Loop requires earth to quarks without roundTrip.')
     if(scale.loop&&frames<12)throw Error('A loop needs at least 12 frames.')
     if(scale.roundTrip&&frames<3)throw Error('A return trip needs at least three frames.')
     if(Math.max(width,height)>1920)throw Error('Scale films support up to 1920 pixels per side.')
     if(p.keyframes||p.easing||p.speed||p.bounces||p.spectral)
       throw Error('Scale films freeze scene time. Omit keyframes, easing, speed, bounces and spectral.')
   }
   if(earth&&(p.spectral||p.bounces!=null||p.speed!=null))throw Error('Earth uses fixed lighting depth, color and time. Omit spectral, bounces and speed.')
   const base=scale?null:earth?earth.state():host.snapshot()
   const pose=video&&!scale?pathFor(base,earth,p,frames):()=>({})
   const format=video?p.format??(await supported())[0]:p.format??'jpeg'
   if(video&&!(await supported()).includes(format))throw Error('No compatible encoder. Check videoFormats in lumen_inspect. WebCodecs requires HTTPS or localhost.')
   signal?.throwIfAborted()
   const id=crypto.randomUUID(),abort=new AbortController()
   const name=p.name?.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'')||'Lumen-'+id.slice(0,8)
   const j={id,name,kind,abort,status:'running',fraction:0,files:[],
     summary:{width,height,samples,format,...video&&{frames,fps,duration:frames/fps},...scale&&{scale:{...scale}}}}
   const stop=()=>abort.abort(),esc=e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop()}
   }
   if(active)throw Error('Another capture is in progress.')
   const unlock=host.lock(earth)
   active=j
   if(!preview)jobs.set(id,j)
   if(wait)signal?.addEventListener('abort',stop,{once:true})
   window.addEventListener('keydown',esc,true)
   window.addEventListener('pagehide',stop,{once:true})
   async function run(){
     let encoder,last=0,first=performance.now(),still
     const progress=(fraction,backend)=>{
       if(backend)j.summary[scale?'stage':'backend']=backend
       j.fraction=Math.min(.999,Math.max(fraction,j.fraction))
       if(!preview&&(!last||performance.now()-last>110)){
         last=performance.now()
         const label=video?'Frame '+Math.min(frames,1+Math.floor(fraction*frames))+' / '+frames:backend||'Developing'
         tray.progress({id,kind,fraction:j.fraction,label:scale&&backend?backend+' · '+label:label})
       }
     }
     const token=abort.signal
     async function receiveCanvas(canvas,index){
       token.throwIfAborted()
       if(!index||index===Math.floor(frames/2))j.thumbnail=thumb(canvas)
       if(video)await encoder.add(canvas)
     }
     async function receive(frame,index){
       token.throwIfAborted()
       const {canvas,stats,raw}=frame
       j.summary.backend=stats.backend;j.summary.bounces=stats.bounces
       if(preview){
         j.summary.preview=canvas.toDataURL('image/jpeg',.9)
         j.summary.luminance=analyze(canvas)
         return
       }
       await receiveCanvas(canvas,index)
       if(video)return
       still={frame,blob:await imageBlob(canvas,'image/'+format)}
       if(p.raw&&!raw)throw Error('The renderer did not return a DNG negative.')
     }
     try{
       if(!preview)tray??=createTray({cancel,download,release})
       progress(0)
       if(video)encoder=await createVideo({width,height,fps,frames,format,signal:token})
       const settings={width,height,samples,raw:!!p.raw,signal:token}
       if(scale){
         await host.scaleFilm({...scale,width,height,frames,fps,samples,signal:token,progress,onFrame:receiveCanvas})
       }else if(earth){
         for(let i=0;i<frames;i++){
           token.throwIfAborted()
           const frame=await earth.render({...settings,pose:pose(i),progress:f=>progress((i+f)/frames,'WASM')})
           await receive(frame,i)
         }
       }else{
         const {renderFilm}=await import('./agent-film.js?v=85795f56c66f')
         await renderFilm({...settings,base,room:host.room,frames,fps,progress,onFrame:receive,
           spectral:p.spectral,bounces:p.bounces,poseAt:i=>({...pose(i),time:base.time+i*(p.speed??1)/fps})})
       }
       const film=video?await encoder.finish():null
       token.throwIfAborted()
       if(video)attach(j,film,format)
       else if(!preview){
         const {frame,blob}=still
         if(p.gallery!==false)j.summary.gallery=earth?await frame.save():await host.archive(base,frame)
         attach(j,blob,format==='png'?'png':'jpg')
         if(frame.raw)attach(j,frame.raw,'dng','image/x-adobe-dng')
       }
       j.summary.seconds=(performance.now()-first)/1000
       j.status='done';j.fraction=1
       if(!preview){
         tray.done(j)
         if(p.download)for(const f of j.files)download(f.id)
       }
     }catch(e){
       const cancelled=token.aborted||e.name==='AbortError'
       j.status=cancelled?'cancelled':'failed'
       j.error=cancelled?'Capture cancelled.':e.message||'Capture failed.'
       if(!preview)tray?.error({id,kind,message:j.error})
     }finally{
       encoder?.close()
       window.removeEventListener('keydown',esc,true)
       window.removeEventListener('pagehide',stop)
       signal?.removeEventListener('abort',stop)
       active=null
       unlock()
       // Only agent-created files are retained. A tab reload clears this pool.
       let bytes=Array.from(files.values()).reduce((sum,f)=>sum+f.bytes,0)
       while(jobs.size>16||jobs.size>1&&bytes>512*1024*1024){
         const oldest=jobs.values().next().value
         bytes-=oldest.files.reduce((sum,f)=>sum+f.bytes,0);release(oldest.id)
       }
     }
   }
   j.done=run()
   if(wait)await j.done
   return result(j)
 }
 return {start,job,media,supported,busy:()=>active?.id,
   recent:()=>Array.from(jobs.values(),j=>({id:j.id,kind:j.kind,status:j.status,progress:j.fraction}))}
}
