import {printBlob,dataURL} from './photograph.js?v=0e2865b371bb'
import {bool,choice,int,num,obj,motionKeys} from './agent-camera.js?v=0e2865b371bb'
import {createVideo,videoFormats} from './agent-video.js?v=0e2865b371bb'
import {scaleStops,checkScale,scaleSite} from './scale-path.js?v=0e2865b371bb'
import {frameAspect,frameSize} from './gate.js?v=0e2865b371bb'
import {createTray} from './agent-tray.js?v=0e2865b371bb'

const shape=(side,maxSamples)=>({
 width:int(32,side,'Output pixels. Supply both dimensions for an exact frame.'),
 height:int(32,side),samples:int(1,maxSamples,'Path samples per pixel. Start low to scout a scene.'),
 bounces:int(1,20,'Scattering depth for every segment of the path.'),
 spectral:bool('Sample twelve wavelengths. Use at least four samples.')
})
const output={
 wait:bool('Wait for the finished file. Defaults to true for photos, false for movies.'),
 download:bool('Request a browser download when finished. Default false. Files also remain available by ID.'),
 name:{type:'string',maxLength:64,description:'Optional filename stem, no directory.'}
}
export const previewSchema=obj(shape(960,32))
export const photoSchema=obj({...shape(4096,1024),...output,format:choice(['jpeg','png']),
 raw:bool('Also return a DNG negative.'),gallery:bool('Save in the local photo Gallery. Default true.')})
export const videoSchema=obj({...shape(4096,256),...output,format:choice(['webm','mp4'],'Use a supported WebCodecs format from lumen_inspect. Only a film by the director has sound.'),
 duration:num(.05,600,'Seconds. Duration × fps is rounded to a whole frame count, from 2 to 36000.'),
 fps:num(1,120,'Frames per second, default 24. Both dimensions must be even.'),
 speed:num(0,8,'Simulation seconds per second. Zero freezes the subject while moving the camera. Default 1.'),
 scale:obj({
   from:choice(scaleStops,'Opening bookmark. Check scaleStops in lumen_inspect.'),
   to:choice(scaleStops,'Last bookmark. The nearest tracked site stays fixed in time.'),
   roundTrip:bool('Retrace the move within this duration.'),
   loop:bool('Earth to Quarks or Limit and continuously back to Earth, omitting the duplicate last frame.'),
   x:num(0,1,'Horizontal fraction of the viewfinder for an untracked pick.'),
   y:num(0,1,'Vertical fraction of the viewfinder for an untracked pick.')
 },['from','to']),
 film:obj({take:int(0,999,'Another number, another film of the same place.')},[],'In a district: let the director choose the shots around the camera, five for 20 seconds. Without keyframes or scale.'),
 sound:bool('For a film by the director: the place and music written for its cuts. Default true.'),
 easing:choice(['smooth','linear','hold'],'Interpolation along each track. Smooth is the default.'),
 keyframes:{type:'array',maxItems:120,description:'Increasing times in seconds. Each property moves independently from the starting pose. Relative moves are always relative to that initial camera. Use altitude to descend, position to walk. Set track at a keyframe to acquire a moving site there. Subsequent field, frameX and frameY follow that exact ray.',
   items:obj({at:num(0,600),...motionKeys,track:obj({
     x:num(0,1,'Left to right fraction in the movie frame.'),
     y:num(0,1,'Top to bottom fraction in the movie frame.'),
     core:bool('Lock the centre of the nearest selected atom at this point if visible.'),
     throughGlass:bool('Follow a subject behind a clear window.')
   },['x','y'])},['at'])}
},['duration'])
const id={type:'string',minLength:1,maxLength:80}
export const jobSchema=obj({id,action:choice(['status','cancel','release']),waitMs:int(0,30000,'Optional long poll for completion.')},['id'])
export const mediaSchema=obj({fileId:id,action:choice(['read','download']),offset:int(0,1024**3),length:int(1,262144)},['fileId','action'])
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function dimensions(input,kind,view,scene){
 const {width:w,height:h}=input,video=kind==='video',preview=kind==='preview'
 const ar=view.width/view.height||1
 const side=preview?384:video?640:1440
 // Without a size of its own a capture is the sensor, to the pixel.
 if(!w&&!h&&Math.abs(ar/frameAspect(scene,ar)-1)<1e-6){
   const [width,height]=frameSize(scene,ar,side)
   return {width,height}
 }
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
// The film of the director as a track: the very poses that the finder shows (director.js).
async function filmOf(room,base,plan,aspect,seconds,signal){
 if(plan.keyframes||plan.scale)throw Error('A film by the director brings its own keyframes.')
 if(base.type!==6||base.inspect||!room.city)throw Error('Go out into a street first.')
 const [{direct,framesOf},{solids}]=await Promise.all([import('./director.js?v=0e2865b371bb'),import('./film.js?v=0e2865b371bb')])
 const film=await direct(base,room.city,{take:plan.film.take??0,solids,aspect,seconds,breathe:async()=>{signal.throwIfAborted();await delay(0)}})
 return {film,poseAt:framesOf(film,plan.fps??24)}
}
// Both the photographer and WebMCP use the same encoder, shutter and
// camera track. The caller owns its controls and the resulting file.
export async function exposePlan({room,base,origin,viewport,plan,width,height,samples,
 frames=1,fps=24,format,signal,progress,receive}){
 const settings={width,height,samples,signal,raw:!!plan.raw}
 if(plan.scale){
   checkScale(base,plan,settings,frames,origin)
   base=await scaleSite(room,base,plan.scale,viewport,signal)
 }
 const [{renderFilm},{captureTrack}]=await Promise.all([import('./agent-film.js?v=0e2865b371bb'),import('./track.js?v=0e2865b371bb')])
 const directed=plan.film?await filmOf(room,base,plan,width/height,frames/fps,signal):null
 const track=captureTrack(base,plan,frames,settings,origin)
 let audio
 if(directed){
   track.poseAt=directed.poseAt
   const [{audioFormats},{soundOf}]=await Promise.all([import('./agent-video.js?v=0e2865b371bb'),import('./film-sound.js?v=0e2865b371bb')])
   // Without an encoder for sound the film is silent, as others are. The sound is computed
   // before the first picture: both ask the same traffic, and it does not like to go back.
   if(plan.sound!==false&&format&&(await audioFormats())[format]){
     progress?.(0,'Listening')
     audio=await soundOf(directed.film,base,room.city,{breathe:async()=>{signal?.throwIfAborted();await delay(0)}})
   }
 }
 const encoder=format?await createVideo({width,height,fps,frames,format,signal,audio}):null
 try{
   await renderFilm({...settings,...track,base,room,frames,fps,progress,
     spectral:plan.spectral,bounces:plan.bounces,
     async onFrame(frame,index){
       await receive(frame,index)
       if(encoder)await encoder.add(frame.canvas,frame.stats.observation)
     }})
   if(!encoder)return null
   const file=await encoder.finish()
   // Whether it can be heard, so that a silent film does not pass for one with sound.
   return Object.assign(file,{sound:encoder.sound??null})
 }finally{encoder?.close()}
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
   const origin=host.controller(),base=host.snapshot()
   const viewport=host.size(),{width,height}=dimensions(p,kind,viewport,base)
   const samples=p.samples??(preview||video?2:8),fps=p.fps??24,frames=video?Math.round(fps*p.duration):1
   if(video&&(frames<2||frames>36000))throw Error('A movie needs 2–36000 frames. Adjust duration or fps.')
   const scale=video&&p.scale?{x:.5,y:.5,...p.scale}:null
   if(scale)checkScale(base,p,{width,height},frames,origin)
   const format=video?p.format??(await supported())[0]:p.format??'jpeg'
   if(video&&!(await supported()).includes(format))throw Error('No compatible encoder. Check videoFormats in lumen_inspect. WebCodecs requires HTTPS or localhost.')
   signal?.throwIfAborted()
   const id=crypto.randomUUID(),abort=new AbortController()
   const name=p.name?.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'')||'Lumen-'+id.slice(0,8)
   const j={id,name,kind,abort,status:'running',fraction:0,files:[],
     summary:{width,height,samples,format,...video&&{frames,fps,duration:frames/fps},...scale&&{scale}}}
   const stop=()=>abort.abort(),esc=e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop()}
   }
   if(active)throw Error('Another capture is in progress.')
   const unlock=host.lock(origin)
   active=j
   if(!preview)jobs.set(id,j)
   if(wait)signal?.addEventListener('abort',stop,{once:true})
   window.addEventListener('keydown',esc,true)
   window.addEventListener('pagehide',stop,{once:true})
   async function run(){
     let last=0,first=performance.now(),still
     const progress=(fraction,backend)=>{
       if(backend)j.summary.backend=backend
       j.fraction=Math.min(.999,Math.max(fraction,j.fraction))
       if(!preview&&(!last||performance.now()-last>110)){
         last=performance.now()
         const label=video?'Frame '+Math.min(frames,1+Math.floor(fraction*frames))+' / '+frames:backend||'Developing'
         tray.progress({id,kind,fraction:j.fraction,label})
       }
     }
     const token=abort.signal
     async function receive(frame,index){
       token.throwIfAborted()
       const {canvas,stats,raw}=frame
       j.summary.backend=stats.backend;j.summary.bounces=stats.bounces
       if(stats.reason)j.summary.fallback=stats.reason
       if(stats.observation)j.summary.observation=stats.observation
       if(preview){
         j.summary.preview=canvas.toDataURL('image/jpeg',.9)
         j.summary.luminance=analyze(canvas)
         return
       }
       if(!index||index===Math.floor(frames/2))j.thumbnail=thumb(canvas)
       if(video)return
       still={frame,blob:await printBlob(canvas,stats.observation,'image/'+format)}
       if(p.raw&&!raw)throw Error('The renderer did not return a DNG negative.')
     }
     try{
       if(!preview)tray??=createTray({cancel,download,release})
       progress(0)
       const film=await exposePlan({room:host.room,base,origin,viewport,plan:p,width,height,samples,
         frames,fps,format:video?format:null,signal:token,progress,receive})
       token.throwIfAborted()
       if(video){attach(j,film,format);if(p.film)j.summary.sound=film.sound}
       else if(!preview){
         const {frame,blob}=still
         if(p.gallery!==false)j.summary.gallery=await host.archive(frame.scene,frame)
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
