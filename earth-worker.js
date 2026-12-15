import {loadLens} from './lens-module.js?v=0528f819f64b'
import {packPlanet} from './earth-film.js?v=0528f819f64b'
import {develop,reconstruct} from './world.js?v=0528f819f64b'
import {negative,response} from './negative.js?v=0528f819f64b'
import {dng} from './dng.js?v=0528f819f64b'

// This worker owns a private instance of the camera module. In particular,
// weather changes and chart reads cannot change the street under the dialog.
const loaded=loadLens().then(module=>new WebAssembly.Instance(module,
  {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports)
function read(img,w,h){
 const surface=new OffscreenCanvas(w,h)
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0,w,h)
 img.close()
 const data=ctx.getImageData(0,0,w,h).data
 surface.width=surface.height=1
 return data
}
let epoch=0,packed,installed,siteModule,font
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
async function expose({id,images,chart,district,pose,settings,width:w,height:h,passes,save,quick=false}){
 const api=await loaded
 if(images){packPlanet(api,images,read);packed=true}
 if(id!==epoch){chart?.close();return}
 if(!packed)throw Error('Missing planetary masks')
 if(district&&!quick){
   try{
     siteModule??=import('./orbit-site.js?v=0528f819f64b')
     font??=fetch('./type.bin?v=0528f819f64b').then(r=>r.arrayBuffer())
     const [bridge,letters]=await Promise.all([siteModule,font])
     if(epoch!==id){chart?.close();return}
     if(!installed)new Uint8Array(api.memory.buffer,api.letters(),98304).set(new Uint8Array(letters))
     installed=bridge.loadDistrict(api,district,pose,w,h,installed)
   }catch(e){
     console.warn('3D district unavailable',e)
     installed=null;district=null
   }
 }
 if(!district)installed=null
 if(chart)new Uint8Array(api.memory.buffer,district?api.detailVerts():api.blocks(),4194304).set(read(chart,1024,1024))
 if(district&&!save&&!quick&&w*h>95000){
   const k=Math.sqrt(62000/(w*h)),width=Math.round(w*k),height=Math.round(h*k)
   const draft=pose.slice()
   draft[12]*=width/w;draft[13]*=height/h;draft[14]*=height/h
   await expose({id,district,pose:draft,settings,width,height,passes:1,save:false,quick:true})
   if(id!==epoch)return
 }
 const sums=new Float32Array(w*h*3)
 const raw=new Float32Array(api.memory.buffer,api.output(),262144*3)
 new Float32Array(api.memory.buffer,api.planetSite(+!!district),33).set(pose)
 const rows=Math.max(1,Math.floor((district?2400:18000)/w))
 let deadline=performance.now()+26,progress=0,hits=0
 for(let pass=0;pass<passes;pass++){
   for(let y=0;y<h;y+=rows){
     const count=Math.min(rows,h-y)
     api.planetFilm(w,h,y,count,pass,1,3)
     hits+=api.planetHits()
     for(let j=0,k=y*w*3;j<count*w*3;j++)sums[k+j]+=raw[j]
     if(performance.now()>deadline){
       const done=Math.floor(100*(pass+(y+count)/h)/passes)
       if(save&&done>progress){postMessage({id,progress:done});progress=done}
       await tick()
       if(id!==epoch)return
       deadline=performance.now()+26
     }
   }
   const finished=pass===passes-1
   if(!finished&&(save||pass!==0))continue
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
   postMessage({id,image,digital,district:hits?district?.key:null,altitude:pose[15],width:w,height:h,samples:pass+1,finished:!quick&&finished,save},[image.buffer])
 }
}
onmessage=({data})=>{
 epoch=data.id
 if(data.pose)expose(data).catch(e=>postMessage({id:data.id,error:e.message}))
}
