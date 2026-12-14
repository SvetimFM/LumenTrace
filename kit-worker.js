import {engine,develop} from './world.js?v=10be40eaa4b9'
let e
onmessage=({data:{id,w,h,module,atlas,geo,dynamic,art,params,s}})=>{
 try{
   e??=engine(module)
   e.upload(geo,dynamic,atlas,art)
   e.set(params)
   e.render(w,h,0,h,0,0)
   const pixels=new Uint8ClampedArray(w*h*4)
   develop(pixels,e.pixels,w,h,1,s,0,h,false,true)
   postMessage({id,pixels},[pixels.buffer])
 }catch{postMessage({id})}
}
