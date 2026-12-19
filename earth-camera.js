import {snapshotOrbit,orbitShot} from './earth-record.js?v=85795f56c66f'
import {planetCamera,planetBand} from './earth-film.js?v=85795f56c66f'
import {deviceProfile} from './device.js?v=85795f56c66f'
import {FilmBudget} from './transport.js?v=85795f56c66f'

// One film coordinator for every pose, including while dragging.
// Keep at most one motion frame in flight and one newer pose. Cancelling
// on every pointer event can starve a slow device of visible feedback.
export function earthCamera(surface,engine,settings,button,status,report,gallery=null,module=null){
 // A video take opens only the offscreen capture path, without live controls.
 const ctx=surface?.getContext('2d',{alpha:false})
 const title=button?.title
 const {compact,tier,cores,constrained,workers}=deviceProfile()
 const balanced=tier==='balanced'
 // One private lens heap per lane. Keep small devices at one and leave
 // the main thread free to update the orbit even on a busy district.
 const lanes=compact?1:Math.min(workers,balanced?2:5)
 const ms=lanes>1?30:40
 // The preview responds to measured cost. Keep the historic capture grid
 // and four independent optical samples even on a high-DPI phone.
 const low=constrained||cores<4
 const budgets={
   globe:new FilmBudget({pixels:compact?18000:balanced?27000:39000,min:6400,max:160000,ms}),
   region:new FilmBudget({pixels:compact?11000:balanced?16000:24000,min:3200,max:100000,ms}),
   cloud:new FilmBudget({pixels:compact?5200:balanced?7800:11500,min:1800,max:60000,ms}),
   ground:new FilmBudget({pixels:compact?4800:balanced?6800:9200,min:1800,max:52000,ms})
 }
 const globeLimit=compact?400000:balanced?760000:1300000
 const groundLimit=compact?175000:balanced?280000:420000
 let worker,active=0,sent=false,disabled=false,saving=false,recipe,start
 let sentChart,sentMap,running,pending,presented=false
 function show(text){
   if(!status)return
   status.textContent=text
   status.hidden=!text
 }
 function expose(on){
   if(saving===on)return
   saving=on
   button.classList.toggle('exposing',on)
   button.title=on?'Cancel orbital exposure':title
   button.setAttribute('aria-label',button.title)
 }
 function clear(){
   running?.capture?.cancel()
   if(worker)worker.postMessage({id:++active})
   pending=running=null
   show('');expose(false)
 }
 function invalidate(){
   if(running?.capture)return
   if(!running?.motion)clear()
   else pending=null
   surface.classList.remove('efNegative')
 }
 function dispose(){
   running?.capture?.cancel()
   worker?.terminate();worker=null
   active++;pending=running=null;sent=false;sentMap=sentChart=null
 }
 function failed(error){
   if(disabled)return
   console.warn('Earth camera unavailable',error)
   clear();dispose();disabled=true;if(button)button.disabled=true
   report('Earth camera unavailable. Choose a destination in Earth map.')
 }
 // Use the exact same JPEG bytes for Gallery and the download. No
 // second canvas encoding, and no dependence on the next camera pose.
 async function archive(orbit,data,blob,seconds){
   try{
     const url=await new Promise((resolve,reject)=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result);reader.onerror=reject
       reader.readAsDataURL(blob)
     })
     const item=orbitShot(orbit,gallery.source.districts,data,url,seconds)
     const stored=await gallery.onSave(item)
     if(data.id!==active)return
     const review=document.createElement('button')
     review.type='button';review.className='efReview';review.textContent=stored?'Gallery ↗':'Review ↗'
     review.title=stored?'Open the saved photograph in Gallery':'Open this photograph for this session'
     review.onclick=()=>gallery.review(item)
     status.append(review)
     if(!stored)report('Saved for this session. Keep the downloaded photograph.',true)
   }catch{
     if(data.id===active)report('Gallery unavailable. Keep the downloaded photograph.',true)
   }
 }
 function receive({data}){
   if(data.id!==active)return
   if(running?.capture){
     const {capture}=running
     if(data.progress){capture.progress?.(data.progress/100);return}
     if(data.error)capture.reject(Error(data.error))
     else capture.resolve(data)
     advance()
     return
   }
   if(data.error){failed(data.error);return}
   if(data.progress){show('Exposing · '+data.progress+'%');return}
   const {width:w,height:h,samples}=data
   if(running.motion){
     running.budget.record(w*h,data.elapsed)
     // A pending drag may be newer. Never reveal an obsolete city's frame
     // beneath a newly selected pin.
     const a=running.view.pin,b=pending?.view.pin
     if(b&&(a.lat!==b.lat||a.lon!==b.lon))return advance()
   }else{
     surface.classList.add('efNegative')
     show((data.district?'Path traced · District · ':'Path traced · ')+samples+' spp')
   }
   if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
   ctx.putImageData(new ImageData(data.image,w,h),0,0)
   if(!presented){presented=true;gallery?.onReady?.()}
   if(data.save){
     const name='Lumen-Earth-'+settings.seed+'-'+Math.round(data.altitude*1000)+'m.jpg'
     surface.toBlob(blob=>{
       if(data.id!==active)return
       expose(false)
       if(!blob){report('Unable to encode photograph',true);return}
       const a=document.createElement('a')
       a.download=name;a.href=URL.createObjectURL(blob)
       a.click()
       if(data.digital){
         const raw=document.createElement('button')
         raw.type='button';raw.className='efDNG';raw.textContent='DNG ↓'
         raw.title='Download this orbital negative'
         raw.onclick=()=>{
           const file=document.createElement('a')
           file.download=name.replace('.jpg','.dng');file.href=URL.createObjectURL(data.digital)
           file.click();setTimeout(()=>URL.revokeObjectURL(file.href),30000)
         }
         status.append(raw)
       }
       setTimeout(()=>URL.revokeObjectURL(a.href),30000)
       if(recipe)archive(recipe,data,blob,(performance.now()-start)/1000)
     },'image/jpeg',.97)
   }
   if(data.finished)advance()
 }
 function advance(){
   running=null
   if(pending)run(pending)
 }
 function trace(save=false,motion=false){
   if(disabled||saving)return
   const job={...engine.film(),motion,save}
   job.chart=job.assets.chart
   if(running?.capture&&!save){pending=job;return}
   if(running?.motion&&!save){pending=job;return}
   if(running)clear()
   run(job)
 }
 // Route an exact-size offscreen exposure through the same worker and
 // strip pool as the shutter. Its result belongs to the caller, never to
 // the live canvas, the download UI or an automatic Gallery insertion.
 async function capture(film,{width,height,samples,signal,raw,progress}){
   signal.throwIfAborted()
   if(disabled||saving||running?.capture)throw Error('Earth camera is unavailable or busy.')
   if(running)clear()
   const cancel=()=>clear()
   signal.addEventListener('abort',cancel,{once:true})
   try{
     return await new Promise((resolve,reject)=>{
       run({...film,chart:film.assets.chart,save:true,motion:false,capture:{
         width,height,samples,raw,progress,resolve,reject,
         cancel:()=>reject(signal.reason||new DOMException('Exposure interrupted','AbortError'))
       }})
     })
   }finally{signal.removeEventListener('abort',cancel)}
 }
 async function run(job){
   pending=null;running=job
   const id=++active
   const {view,key,sun,clouds,chartState,assets,district,save,motion,capture}=job
   try{
     if(save&&!capture&&gallery?.onSave){
       recipe=snapshotOrbit(gallery.source,gallery.state,settings)
       start=performance.now()
     }
     if(!capture){
       expose(save)
       if(save)show('Exposing · 0%')
     }
     if(!worker){
       worker=new Worker('./earth-worker.js?v=85795f56c66f',{type:'module'})
       worker.onerror=e=>failed(e.message)
       worker.onmessage=receive
       // Start a private instance from the already compiled lens while
       // preparing source masks. Standalone launches can still load it.
       if(module){
         try{worker.postMessage({module})}
         catch(e){if(e.name!=='DataCloneError')throw e}
       }
     }
     // Source data and the district tree remain resident across samples,
     // camera moves and shutter presses. Never read the displayed canvas.
     const chartSource=chartState>=2&&job.chart!==sentChart?job.chart:null
     const atlas=sent?undefined:assets.atlas
     let chart=chartSource
     // Browsers without a worker canvas can rasterize this one small
     // texture on the page. Orbit and masks need no canvas readback.
     if(chart?.map&&typeof OffscreenCanvas==='undefined'){
       const {chartPixels}=await import('./earth-chart.js?v=85795f56c66f')
       if(active!==id)return
       chart={pixels:chartPixels(chartSource)}
     }
     const {width:w,height:h}=view
     const budget=job.budget=budgets[planetBand(view.camera[3],district)]
     const limit=district?groundLimit:globeLimit
     const k=save?(low?1400:1920)/Math.max(w,h):Math.min(devicePixelRatio||1,Math.sqrt(limit/(w*h)))
     const round=save?Math.round:Math.floor
     const [width,height]=capture?[capture.width,capture.height]:motion?budget.grid(w,h):[Math.max(1,round(w*k)),Math.max(1,round(h*k))]
     const pose=planetCamera(view,sun,clouds,key,settings.seed,chartState,width,height)
     const samples=capture?capture.samples:motion?1:save?4:compact||low||district?2:3
     // Only the immutable map is shared by identity. Always pass the
     // current clock, edits and lighting, even when a tile stays loaded.
     const site=district&&{...district,map:district.map===sentMap?undefined:district.map}
     const options=capture?{...settings,raw:+!!capture.raw}:settings
     worker.postMessage({pose,atlas,chart,site,width,height,samples,settings:options,id,save,motion,lanes},chart?.pixels?[chart.pixels.buffer]:[])
     sent=true
     if(chartSource)sentChart=chartSource
     if(district||chart?.map)sentMap=district?.map||chart.map
   }catch(e){
     if(id!==active)return
     if(capture){capture.reject(e);advance()}
     else failed(e)
   }
 }
 return {trace,capture,clear,invalidate,dispose,get saving(){return saving},get failed(){return disabled}}
}
