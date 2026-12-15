import {passes} from './transport.js?v=1b325994520c'
import {loadLens} from './lens-module.js?v=1b325994520c'
import {packPlanet} from './earth-film.js?v=1b325994520c'
import {develop,reconstruct} from './world.js?v=1b325994520c'
import {negative,response} from './negative.js?v=1b325994520c'
import {dng} from './dng.js?v=1b325994520c'

// This worker owns a private instance of the camera module. In particular,
// weather changes and chart reads cannot change the street under the dialog.
let loaded
const lens=module=>new WebAssembly.Instance(module,
  {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
function read(img,w,h){
 const surface=new OffscreenCanvas(w,h)
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0,w,h)
 img.close()
 const data=ctx.getImageData(0,0,w,h).data
 surface.width=surface.height=1
 return data
}
let epoch=0,packed,installed,siteModule,font,residentMap,chartBytes,chartAddress
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
async function expose({id,images,chart,site,pose,settings,width:w,height:h,samples,save,motion}){
 const api=await (loaded??=loadLens().then(lens))
 // Consume transferred inputs even if the associated camera pose was
 // cancelled during compilation. Future poses reference these by identity.
 if(images){packPlanet(api,images,read);packed=true}
 if(site?.map)residentMap=site.map
 if(chart){chartBytes=read(chart,1024,1024);chartAddress=null}
 if(id!==epoch)return
 if(!packed)throw Error('Missing planetary masks')
 let district=site&&{...site,map:residentMap}
 if(district){
   try{
     siteModule??=import('./orbit-site.js?v=1b325994520c')
     font??=fetch('./type.bin?v=1b325994520c').then(r=>r.arrayBuffer())
     const [bridge,letters]=await Promise.all([siteModule,font])
     if(epoch!==id)return
     if(!installed)new Uint8Array(api.memory.buffer,api.letters(),98304).set(new Uint8Array(letters))
     installed=bridge.loadDistrict(api,district,pose,w,h,installed,motion)
   }catch(e){
     console.warn('3D district unavailable',e)
     installed=null;district=null;chartAddress=null
   }
 }
 if(pose[19]>=2){
   // The blocks buffer is only available to the atlas when no district
   // occupies it. Restore the cached chart if its destination changes.
   const address=district?api.detailVerts():api.blocks()
   if(chartAddress!==address){
     new Uint8Array(api.memory.buffer,address,4194304).set(chartBytes)
     chartAddress=address
   }
   if(!district)installed=null
 }
 // Bridge the low-resolution live frame and a large settled frame while
 // keeping the installed district, sensor and light transport unchanged.
 if(!motion&&!save&&w*h>150000){
   const k=Math.sqrt((district?62000:130000)/(w*h)),width=Math.round(w*k),height=Math.round(h*k)
   const draft=pose.slice()
   draft[12]*=width/w;draft[13]*=height/h;draft[14]*=height/h
   await film(api,{id,district,pose:draft,settings,w:width,h:height,samples:1,quick:true})
   if(id!==epoch)return
 }
 await film(api,{id,district,pose,settings,w,h,samples,save,motion})
}
async function film(api,{id,district,pose,settings,w,h,samples,save=false,motion=false,quick=false}){
 const start=performance.now()
 const sums=new Float32Array(w*h*3)
 const raw=new Float32Array(api.memory.buffer,api.output(),262144*3)
 new Float32Array(api.memory.buffer,api.planetSite(+!!district),33).set(pose)
 const rows=Math.max(1,Math.floor((district?2400:18000)/w))
 let deadline=performance.now()+26,progress=0,hits=0
 for(const {sample:pass,first,last,total} of passes(samples)){
   for(let y=0;y<h;y+=rows){
     const count=Math.min(rows,h-y)
     api.planetFilm(w,h,y,count,pass,1,3)
     hits+=api.planetHits()
     for(let j=0,k=y*w*3;j<count*w*3;j++)sums[k+j]+=raw[j]
     if(performance.now()>deadline){
       const done=Math.floor(100*(pass+(y+count)/h)/total)
       if(save&&done>progress){postMessage({id,progress:done});progress=done}
       await tick()
       if(id!==epoch)return
       deadline=performance.now()+26
     }
   }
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
   postMessage({id,image,digital,district:hits?district?.key:null,altitude:pose[15],width:w,height:h,samples:pass+1,finished:!quick&&last,save,elapsed:performance.now()-start},[image.buffer])
 }
}
onmessage=({data})=>{
 if(data.module){loaded=lens(data.module);return}
 epoch=data.id
 if(data.pose)expose(data).catch(e=>postMessage({id:data.id,error:e.message}))
}
