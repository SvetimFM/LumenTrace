import {geographic} from './geographic.js?v=2dd5bd0e76d4'
import {snapshotOrbit,orbitShot} from './earth-record.js?v=2dd5bd0e76d4'

// Only controls, navigation state and legacy Gallery storage live here.
// Preview, still, RAW and offline film all go to the active darkroom.
export function orbitControls(surface,engine,settings,button,status,report,gallery,room){
 const location=geographic(gallery.source,settings)
 let restore,release,active,closed=false,presented=false,finished=false
 const title=button.title
 function show(text){status.hidden=!text;status.textContent=text}
 function attach(){
   if(restore||closed)return
   restore=room.bindDisplay(surface,(event,n)=>{
     if(event==='present'&&!presented){presented=true;gallery.onReady()}
     if(event==='error')report('Could not display Earth.',true)
     if(event==='ready'&&!active){
       surface.classList.add('efNegative')
       // The preview resumes behind a finished photo. Its size and its
       // buttons stay until the view changes.
       if(!finished)show('Path traced · '+(room.scene.orbitProjection.city?'District · ':'')+n+' spp')
     }
   },s=>!!s.orbitProjection)
   release=gallery.bind?.({scene:settings,title:'Earth',attitude:gallery.attitude,update:gallery.request})
 }
 function detach(){restore?.();restore=null;release?.();release=null}
 function clear(){
   active?.abort();active=null;finished=false
   button.classList.remove('exposing');button.title=title
   button.setAttribute('aria-label',title);show('')
 }
 function dispose(){closed=true;clear();detach()}
 function download(url,name){
   const link=document.createElement('a')
   link.href=url;link.download=name;link.click()
 }
 async function trace(save=false,motion=false){
   if(closed||active||!restore)return
   const film=engine.film()
   const {scene,projection}=location.resolve(film)
   room.projection=projection
   room.update(scene,motion)
   if(!save)return
   const abort=active=new AbortController()
   button.classList.add('exposing');button.title='Cancel exposure'
   button.setAttribute('aria-label',button.title)
   const recipe=snapshotOrbit(gallery.source,gallery.state,settings)
   try{
     const {url,stats,raw}=await gallery.onShoot(abort.signal)
     if(abort.signal.aborted)return
     const name='Lumen-Earth-'+settings.seed+'-'+Math.round(film.view.camera[3]*1000)+'m'
     download(url,name+'.jpg')
     const item=orbitShot(recipe,gallery.source.districts,{district:film.district?.key,stats,digital:raw},url,stats.seconds)
     const saved=await gallery.onSave?.(item)
     if(abort.signal.aborted)return
     clear();show(stats.w+' × '+stats.h+' · '+stats.n+' spp');finished=true
     if(raw){
       const action=document.createElement('button')
       action.type='button';action.className='efDNG';action.textContent='DNG ↓'
       action.onclick=()=>{
         const url=URL.createObjectURL(raw)
         download(url,name+'.dng');setTimeout(()=>URL.revokeObjectURL(url),60000)
       }
       status.append(action)
     }
     const review=document.createElement('button')
     review.type='button';review.className='efReview';review.textContent=saved?'Gallery ↗':'Review ↗'
     review.onclick=()=>gallery.review(item)
     status.append(review)
   }catch(error){
     if(!abort.signal.aborted)report(error.message,true)
   }finally{if(active===abort)clear()}
 }
 attach()
 return {trace,attach,detach,dispose,clear,location,get saving(){return !!active},
   invalidate(moved=true){if(moved)finished=false;surface.classList.remove('efNegative')}}
}
