import {spotMeter} from './spot-meter.js?v=a24778a34563'
import {engine} from './lens-module.js?v=a24778a34563';
let e,art=null,revision=-1;
onmessage=({data:m})=>{
  if(m.module){e=engine(m.module);e.upload(null,null,m.atlas,m.texture);return}
  if(m.planet){art=null;e.planet(m.planet);return}
  if(m.detail){e.instance(m.detail,m.vertices,m.vertexOffset);return}
  if(m.edits){e.rewrite(m.edits);return}
  if(m.prints){e.setPrints(m.prints);return}
  if('art' in m){art=m.art;return}
  if(m.blocks||m.actors!==undefined||m.offset!==undefined){
    e.upload(m.blocks,m.actors);
    if(m.offset!==undefined)e.setTraversal(m.offset,m.traversal);
    return
  }
  if(m.rev!==revision&&m.pack){e.set(m.pack,art);revision=m.rev}
  if(m.setup){
    if(m.bins)e.installFlux(m.bins)
    return
  }
  if(m.special){
    try{
      if(m.photons){
        const bins=e.photons(...m.photons)
        postMessage({special:true,bins},[bins.buffer])
      }else if(m.prepare){
        const prepared=e.prepare(false,m.w,m.h,m.gpuLight,m.reuseSky);
        postMessage({special:true,prepared},Object.values(prepared).filter(ArrayBuffer.isView).map(a=>a.buffer))
      }else{
        const pixels=e.batch(m.w,m.h,m.y,m.rows,m.sample,m.batch);
        postMessage({special:true,pixels},[pixels.buffer])
      }
    }catch(error){postMessage({special:true,error:error.message})}
    return
  }
  if(m.pick){
    const result=e.pick(...m.at),bed=e.pixels[12],leaf=e.pixels[26],solid=e.pixels[27]
    const meter=m.spot?spotMeter(e,m.pack,result):0
    postMessage({pick:m.pick,result,bed,meter,leaf,solid,part:result.part,actorRest:result.actorRest,local:result.local,panes:result.panes,ray:result.ray});return
  }
  const start=performance.now();
  e.render(m.w,m.h,m.y,m.rows,m.sample,m.quality);
  const ms=performance.now()-start,n=m.w*m.rows*3;
  const length=m.bounceGuide?n*2:n
  const data=m.buffer?new Float32Array(m.buffer,0,length):new Float32Array(length)
  data.set(e.pixels.subarray(0,length))
  const pixels=data.subarray(0,n)
  const guide=m.bounceGuide?data.subarray(n):null
  postMessage({id:m.id,y:m.y,pixels,guide,ms},[data.buffer])
}
