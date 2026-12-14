import {engine,develop} from './world.js?v=71b3b94dfedf'
let e
onmessage=({data:{id,w,h,module,atlas,prints,geo,dynamic,art,params,s}})=>{
 try{
   e??=engine(module)
   e.upload(geo,dynamic,atlas,art)
   if(prints)e.setPrints(prints)
   e.set(params)
   e.render(w,h,0,h,0,0)
   const pixels=new Uint8ClampedArray(w*h*4)
   develop(pixels,e.pixels,w,h,1,s,0,h,false,true)
   postMessage({id,pixels},[pixels.buffer])
 }catch{postMessage({id})}
}
