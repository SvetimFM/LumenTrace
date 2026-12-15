import {packPlanet} from './earth-film.js?v=46610664ed1b'
import {develop} from './world.js?v=46610664ed1b'

// This worker owns a private instance of the camera module. In particular,
// weather changes and chart reads cannot change the street under the dialog.
const loaded=fetch('./lens.wasm?v=46610664ed1b').then(r=>r.arrayBuffer()).then(bytes=>
  WebAssembly.instantiate(bytes,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}})
).then(({instance})=>instance.exports)
function read(img,w,h){
 const surface=new OffscreenCanvas(w,h)
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0,w,h)
 img.close()
 const data=ctx.getImageData(0,0,w,h).data
 surface.width=surface.height=1
 return data
}
let epoch=0,packed
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
async function expose({id,images,chart,pose,settings,width:w,height:h,passes,save}){
 const api=await loaded
 if(images){packPlanet(api,images,read);packed=true}
 if(id!==epoch){chart?.close();return}
 if(!packed)throw Error('Missing planetary masks')
 if(chart)new Uint8Array(api.memory.buffer,api.blocks(),4194304).set(read(chart,1024,1024))
 const sums=new Float32Array(w*h*3)
 const raw=new Float32Array(api.memory.buffer,api.output(),262144*3)
 new Float32Array(api.memory.buffer,api.input(),1280).set(pose)
 const rows=Math.max(1,Math.floor(18000/w))
 let deadline=performance.now()+26,progress=0
 for(let pass=0;pass<passes;pass++){
   for(let y=0;y<h;y+=rows){
     const count=Math.min(rows,h-y)
     api.planetFilm(w,h,y,count,pass,1,3)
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
   develop(image,sums,w,h,pass+1,settings,0,h,true,!save)
   postMessage({id,image,altitude:pose[15],width:w,height:h,samples:pass+1,finished,save},[image.buffer])
 }
}
onmessage=({data})=>{
 epoch=data.id
 if(data.pose)expose(data).catch(e=>postMessage({id:data.id,error:e.message}))
}
