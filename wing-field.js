// Resolve ancestry before taking any geometry. A Gallery replay, an unlinked
// slide or a wing from another seed must never borrow the active district.
import {sameLocation,beeWing,here,wingId,wingStrip} from './continuum.js?v=3f580377ebbd'
import {habitatFrame} from './roam.js?v=3f580377ebbd'

export function wingSource(room,m){
 if(!room?.packed||m.mode!==8||m.continuum?.kind!=='wing')return null
 const {scene:s,geometry:g,dynamic,packed}=room
 if(!s||!g||!dynamic||s.type!==6&&s.type!==7)return null
 const id=wingId(m.continuum)
 const owns=w=>sameLocation(beeWing(w,id),m.continuum)
 let bed=-1
 if(s.type===7&&s.continuum?.kind==='flower'&&owns(here(s)))bed=0
 else if(g.patches){
   const ground=s.type===6?s:s.surround?.ground
   if(ground)bed=g.patches.findIndex(p=>owns(habitatFrame(ground,p)))
 }
 if(bed<0||s.type===6&&!g.detail||Math.abs((s.time||0)-(m.time||0))>.006)return null
 // Subarray views exclude renderer-specific extension properties. The
 // parent buffers stay attached to the viewfinder after postMessage.
 return {bed,strip:wingStrip(id),angle:m.angle,seed:m.seed,
   blocks:(g.source||g).subarray(),dynamic:dynamic.subarray(),
   detail:g.detail,vertices:g.vertices,params:packed.slice(),
   atlas:room.previewAssets?.atlas}
}

// One source per microscope worker. The angular cache is local to this
// worker and never goes into save files, shared links or Gallery records.
export function wingProbe(api){
 let parent=null,last=''
 return (source,m,projection)=>{
   if(source!==undefined&&source!==parent){parent=source;last=''}
   if(!parent||!api.wingField||m.pupal||parent.seed!==m.seed||
      parent.strip!==wingStrip(wingId(m.continuum)))return null
   const [,,,x,y]=projection
   const key=[x,y,m.angle].join('/')
   if(last===key)return {active:true,uploaded:false}
   const write=(pointer,a)=>new Float32Array(api.memory.buffer,pointer,a.length).set(a)
   if(!last){
     if(parent.detail){
       write(api.detailBlocks(),parent.detail)
       write(api.detailVerts(),parent.vertices)
     }
     write(api.actors(),parent.dynamic)
     if(parent.atlas)new Uint8Array(api.memory.buffer,api.letters(),98304).set(parent.atlas)
   }
   // The relief generator reuses the street storage for its vein chart.
   write(api.blocks(),parent.blocks)
   write(api.input(),parent.params)
   api.setup()
   const ok=api.wingField(parent.bed,x*.001,y*.001,parent.strip,(m.angle-parent.angle)*Math.PI/180)
   last=ok?key:''
   return {active:!!ok,uploaded:true}
 }
}
