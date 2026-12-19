import {passes} from './transport.js?v=a2675409e454'
import {loadLens} from './lens-module.js?v=a2675409e454'
import {installPlanet,planetLens} from './earth-film.js?v=a2675409e454'
import {planetPool} from './earth-pool.js?v=a2675409e454'
import {develop,reconstruct} from './world.js?v=a2675409e454'
import {negative,response} from './negative.js?v=a2675409e454'
import {dng} from './dng.js?v=a2675409e454'

// This worker owns a private instance of the camera module. In particular,
// weather changes and chart reads cannot change the street under the dialog.
let loaded,compiled,integrate,chartBytes,letters
function lens(module){compiled=module;return planetLens(module)}
let epoch=0,packed,installed,siteModule,font,residentMap,pendingChart,blocksChart=false
let preview=new Float32Array(0)
async function expose({id,lanes=1,atlas,chart,site,pose,settings,width:w,height:h,samples,save,motion}){
 const api=await (loaded??=loadLens().then(lens))
 // A pose can be cancelled during module compilation. Retain its assets
 // for later poses, but skip drawing charts the user has already left.
 if(atlas){integrate=planetPool(compiled,atlas,lanes);installPlanet(api,atlas);packed=true}
 if(chart)pendingChart=chart
 if(site?.map||chart?.map)residentMap=site?.map||chart.map
 if(id!==epoch)return
 if(!packed)throw Error('Missing planetary masks')
 if(pose[19]>=2&&pendingChart){
   const {chartPixels}=await import('./earth-chart.js?v=a2675409e454')
   if(id!==epoch)return
   const bytes=pendingChart.pixels||chartPixels(pendingChart)
   if(lanes>1)chartBytes=bytes
   new Uint8Array(api.memory.buffer,api.detailVerts(),4194304).set(bytes)
   pendingChart=null;blocksChart=false
 }
 let district=site&&{...site,map:residentMap}
 if(district){
   try{
     siteModule??=import('./orbit-site.js?v=a2675409e454')
     font??=fetch('./type.bin?v=a2675409e454').then(r=>r.arrayBuffer())
     const [bridge,bytes]=await Promise.all([siteModule,font])
     if(epoch!==id)return
     if(!letters){letters=new Uint8Array(bytes);new Uint8Array(api.memory.buffer,api.letters(),98304).set(letters)}
     blocksChart=false
     installed=bridge.loadDistrict(api,district,pose,w,h,installed,motion)
   }catch(e){
     console.warn('3D district unavailable',e)
     installed=null;district=null
   }
 }
 // Aerial views have no close-up planting mesh. Its unused vertex
 // buffer holds the chart. When flying outside the district, the atlas
 // reads from the blocks buffer and can reuse the same bytes there.
 if(pose[19]>=2&&!district&&!blocksChart){
   const chart=new Uint8Array(api.memory.buffer,api.detailVerts(),4194304)
   new Uint8Array(api.memory.buffer,api.blocks(),4194304).set(chart)
   installed=null;blocksChart=true
 }
 // Bridge the low-resolution live frame and a large settled frame while
 // keeping the installed district, sensor and light transport unchanged.
 if(!motion&&!save&&w*h>150000){
   const k=Math.sqrt(Math.min(.25,(district?62000:130000)/(w*h)))
   const width=Math.max(1,Math.round(w*k)),height=Math.max(1,Math.round(h*k))
   const draft=pose.slice()
   draft[12]*=width/w;draft[13]*=height/h;draft[14]*=height/h
   await film(api,{id,district,pose:draft,settings,w:width,h:height,samples:1,quick:true})
   if(id!==epoch)return
 }
 await film(api,{id,district,pose,settings,w,h,samples,save,motion})
}
async function film(api,{id,district,pose,settings,w,h,samples,save=false,motion=false,quick=false}){
 const start=performance.now()
 // Motion grids change every few frames. Share a grow-only buffer
 // across drafts. An obsolete pass never writes again after yielding.
 const size=w*h*3
 if((motion||quick)&&preview.length<size)preview=new Float32Array(size)
 const sums=motion||quick?preview.subarray(0,size):new Float32Array(size)
 new Float32Array(api.memory.buffer,api.planetSite(+!!district),33).set(pose)
 let progress=0,hits=0,remoteRows=0
 const current=()=>id===epoch
 for(const {sample:pass,first,last,total} of passes(samples)){
   const result=await integrate({api,pose,w,h,pass,scene:district?installed:null,
     chart:chartBytes,letters,sums,current,progress:save?rows=>{
       const done=Math.floor(100*(pass+rows/h)/total)
       if(done>progress){postMessage({id,progress:done});progress=done}
     }:null})
   if(!current())return
   hits+=result.hits;remoteRows+=result.remote
   if(!last&&(save||!first))continue
   const image=new Uint8ClampedArray(w*h*4)
   // Keep the accumulator linear and untouched between optical samples.
   let digital=null
   if(save){
     const scene={...settings,lens:pose[14]*response(settings,w,h).pixel*.001}
     const rgb=reconstruct(sums,w,h,pass+1,scene)
     for(let i=0;i<rgb.length;i++)rgb[i]/=pass+1
     const shot=negative(rgb,w,h,scene,settings)
     if(shot.codes)digital=dng(shot,scene,'Simulated orbital exposure')
     develop(image,rgb,w,h,1,scene,0,h,true,false,null,true)
   }else develop(image,sums,w,h,pass+1,settings,0,h,true,true)
   postMessage({id,image,digital,lanes:result.lanes,remoteRows,district:hits?district?.key:null,altitude:pose[15],width:w,height:h,samples:pass+1,finished:!quick&&last,save,elapsed:performance.now()-start},[image.buffer])
 }
}
onmessage=({data})=>{
 if(data.module){loaded=lens(data.module);return}
 epoch=data.id
 if(data.pose)expose(data).catch(e=>postMessage({id:data.id,error:e.message}))
}
