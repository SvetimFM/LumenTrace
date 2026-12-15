import {planetCamera} from './earth-film.js?v=dc7a996938b5'

// A first response from the navigator while the camera moves. At rest a
// separate, cancellable worker returns linear-light path samples passed
// through the same development curve as the camera on the ground.
export function earthCamera(canvas,engine,settings,button,status,report){
 const surface=document.createElement('canvas')
 surface.className='efNegative';surface.setAttribute('aria-hidden','true')
 surface.hidden=true;canvas.after(surface)
 const ctx=surface.getContext('2d',{alpha:false})
 const title=button.title
 let worker,active=0,sent=false,disabled=false,saving=false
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
 async function trace(save=false){
   if(disabled||saving)return
   const id=++active
   try{
     const {view,key,sun,clouds,chartState,assets}=engine.film()
     expose(save)
     if(save)show('Exposing · 0%')
     if(!worker){
       worker=new Worker('./earth-worker.js?v=dc7a996938b5',{type:'module'})
       worker.onerror=e=>failed(e.message)
       worker.onmessage=({data})=>{
         if(data.id!==active)return
         if(data.error){failed(data.error);return}
         if(data.progress){show('Exposing · '+data.progress+'%');return}
         const {width:w,height:h,samples}=data
         if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
         ctx.putImageData(new ImageData(data.image,w,h),0,0);surface.hidden=false
         show('Path traced · '+samples+' spp')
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
     const k=save?(low?1400:1920)/Math.max(w,h):Math.min(1,Math.sqrt((low?460000:1300000)/(w*h)))
     const width=Math.max(1,Math.round(w*k)),height=Math.max(1,Math.round(h*k))
     const pose=planetCamera(view,sun,clouds,key,settings.seed,chartState,width,height)
     const passes=save?4:low?2:3
     worker.postMessage({pose,images,chart,width,height,passes,settings,id,save},transfer)
     sent=true
   }catch(e){if(id===active)failed(e)}
 }
 return {trace,clear,dispose,get saving(){return saving},get failed(){return disabled}}
}
