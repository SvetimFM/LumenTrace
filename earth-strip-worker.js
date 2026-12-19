// A tracing lane only needs the compiled lens and the packed view. The
// coordinator owns map construction, accumulation, development and export.
import {planetLens,installPlanet} from './earth-film.js?v=217fbe275e73'
let api,raw,blocksChart=false
onmessage=({data})=>{
 const {module,atlas,frame,w,h,y,rows,pass,buffer}=data
 if(module){
   api=planetLens(module)
   installPlanet(api,atlas)
   raw=new Float32Array(api.memory.buffer,api.output(),262144*3)
   postMessage({ready:true})
   return
 }
 if(frame){
   const {pose,chart,letters,geometry,dynamic,params}=frame
   const heap=api.memory.buffer
   const map=new Uint8Array(heap,api.detailVerts(),4194304)
   if(chart){map.set(chart);blocksChart=false}
   if(params){
     if(letters)new Uint8Array(heap,api.letters(),98304).set(letters)
     if(geometry)new Float32Array(heap,api.blocks(),1440012).set(geometry)
     new Float32Array(heap,api.actors(),179204).set(dynamic)
     new Float32Array(heap,api.input(),1280).set(params)
     api.setup()
     blocksChart=false
   }else if(pose[19]>=2&&!blocksChart){
     new Uint8Array(heap,api.blocks(),4194304).set(map)
     blocksChart=true
   }
   new Float32Array(heap,api.planetSite(+!!params),33).set(pose)
 }
 const start=performance.now()
 api.planetFilm(w,h,y,rows,pass,1,3)
 const length=w*rows*3
 const pixels=buffer?new Float32Array(buffer,0,length):new Float32Array(length)
 pixels.set(raw.subarray(0,length))
 postMessage({pixels,hits:api.planetHits(),ms:performance.now()-start},[pixels.buffer])
}
