import {snapshotOrbit,orbitShot} from './earth-record.js?v=0528f819f64b'
import {planetCamera} from './earth-film.js?v=0528f819f64b'

// A first response from the navigator while the camera moves. At rest a
// separate, cancellable worker returns linear-light path samples passed
// through the same development curve as the camera on the ground.
export function earthCamera(canvas,engine,settings,button,status,report,gallery=null){
 const surface=document.createElement('canvas')
 surface.className='efNegative';surface.setAttribute('aria-hidden','true')
 surface.hidden=true;canvas.after(surface)
 const ctx=surface.getContext('2d',{alpha:false})
 const title=button.title
 let worker,active=0,sent=false,disabled=false,saving=false,recipe,start
 function show(text){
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
   if(worker)worker.postMessage({id:++active})
   surface.hidden=true;show('');expose(false)
 }
 function dispose(){
   worker?.terminate();worker=null
   active++;sent=false;surface.remove()
 }
 function failed(error){
   if(disabled)return
   console.warn('Earth exposure unavailable',error)
   clear();dispose();disabled=true;button.disabled=true
   report('Exposure unavailable. The live map is still active.',true)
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
 async function trace(save=false){
   if(disabled||saving)return
   const id=++active
   try{
     const {view,key,sun,clouds,chartState,assets,district}=engine.film()
     if(save&&gallery?.onSave){
       recipe=snapshotOrbit(gallery.source,gallery.state,settings)
       start=performance.now()
     }
     expose(save)
     if(save)show('Exposing · 0%')
     if(!worker){
       worker=new Worker('./earth-worker.js?v=0528f819f64b',{type:'module'})
       worker.onerror=e=>failed(e.message)
       worker.onmessage=({data})=>{
         if(data.id!==active)return
         if(data.error){failed(data.error);return}
         if(data.progress){show('Exposing · '+data.progress+'%');return}
         const {width:w,height:h,samples}=data
         if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
         ctx.putImageData(new ImageData(data.image,w,h),0,0);surface.hidden=false
         show((data.district?'Path traced · District · ':'Path traced · ')+samples+' spp')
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
       }
     }
     // Send only source maps. The traced image never reads the navigation
     // canvas. Static inputs are prepared once for each visit to Earth.
     const images=sent?undefined:await Promise.all([assets.globe,assets.region,assets.sound,assets.cities,assets.noiseMap].map(v=>createImageBitmap(v)))
     const chart=chartState>=2?await createImageBitmap(assets.chart):null
     const transfer=[...(images||[]),...(chart?[chart]:[])]
     if(active!==id){for(const img of transfer)img.close();return}
     const low=(navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||4)<4
     const {width:w,height:h}=view
     const livePixels=district?420000:low?460000:1300000
     const k=save?(low?1400:1920)/Math.max(w,h):Math.min(1,Math.sqrt(livePixels/(w*h)))
     const round=district&&!save?Math.floor:Math.round
     const width=Math.max(1,round(w*k)),height=Math.max(1,round(h*k))
     const pose=planetCamera(view,sun,clouds,key,settings.seed,chartState,width,height)
     const passes=save?4:low||district?2:3
     worker.postMessage({pose,images,chart,district,width,height,passes,settings,id,save},transfer)
     sent=true
   }catch(e){if(id===active)failed(e)}
 }
 return {trace,clear,dispose,get saving(){return saving},get failed(){return disabled}}
}
