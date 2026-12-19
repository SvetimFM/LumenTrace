import {spotMeter} from './spot-meter.js?v=85795f56c66f'
import {engine} from './lens-module.js?v=85795f56c66f';
let e,portrait,revision=-1;
onmessage=({data:m})=>{
  if(m.module){e=engine(m.module);portrait=m.texture;e.upload(null,null,m.atlas,portrait);return}
  if(m.detail){e.instance(m.detail,m.vertices);return}
  if(m.prints){e.setPrints(m.prints);return}
  if('art' in m){e.upload(null,null,null,m.art||portrait);return}
  if(m.blocks||m.actors||m.offset!==undefined){
    e.upload(m.blocks,m.actors);
    if(m.offset!==undefined)e.setTraversal(m.offset,m.traversal);
    return
  }
  if(m.rev!==revision&&m.pack){e.set(m.pack);revision=m.rev}
  if(m.setup)return;
  if(m.special){
    try{
      if(m.prepare){
        const prepared=e.prepare();
        postMessage({special:true,prepared},Object.values(prepared).map(a=>a.buffer))
      }else{
        const pixels=e.batch(m.w,m.h,m.y,m.rows,m.sample,m.batch);
        postMessage({special:true,pixels},[pixels.buffer])
      }
    }catch(error){postMessage({special:true,error:error.message})}
    return
  }
  if(m.pick){
    const result=e.pick(...m.at),bed=e.pixels[12]
    const meter=m.spot?spotMeter(e,m.pack,result):0
    postMessage({pick:m.pick,result,bed,meter});return
  }
  const start=performance.now();
  e.render(m.w,m.h,m.y,m.rows,m.sample,m.quality);
  const ms=performance.now()-start,n=m.w*m.rows*3;
  const pixels=m.buffer?new Float32Array(m.buffer,0,n):new Float32Array(n);
  pixels.set(e.pixels.subarray(0,n));
  postMessage({id:m.id,y:m.y,pixels,ms},[pixels.buffer])
}
