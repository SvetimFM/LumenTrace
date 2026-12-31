// Optional SIMD accelerator for the final sensor worker. The only full-size
// scratch is the same single channel used by the reference in negative.js.
// A worker can process many frames without allocating the memory again.
const block=32768,header=32768
let ready
export async function sensorProcessor(){
  return ready??=(async()=>{
    const response=await fetch('./sensor.wasm?v=a24778a34563')
    if(!response.ok)return null
    const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{math:Math})
    return processor(instance.exports)
  })().catch(()=>null)
}

function processor({memory,__heap_base,blur,compose,sensor}){
  const base=Number(__heap_base)
  // Kernel triples and the coarse ghost field fit in the header. Projection
  // writes one channel in strips. When it ends the same memory holds RGB and
  // raw codes, so even a very large photo needs no extra full RGB copy.
  const ghost=base+2048,output=base+header,plane=output+block*4
  function reserve(end){
    if(end<=memory.buffer.byteLength)return true
    try{memory.grow(Math.ceil((end-memory.buffer.byteLength)/65536));return true}
    catch{return false}
  }
  return {
    scratch(w,h){
      if(w>block||!reserve(plane+4*w*(h+5)))return null
      return new Float32Array(memory.buffer,plane,w*h)
    },
    project(rgb,w,h,c,q,light,kernel,margin,b,ghosts,veil,chroma,reflection){
      const W=Math.ceil(w/q),H=Math.ceil(h/q)
      if(kernel.length>81||margin>4||ghosts?.byteLength>output-ghost)return false
      if(kernel.length>1){
        const weights=new Float64Array(memory.buffer,base,kernel.length*3)
        for(let i=0;i<kernel.length;i++)weights.set(kernel[i],i*3)
        blur(plane,W,H,base,kernel.length,margin)
      }
      if(q===1&&!chroma&&!reflection){
        for(let i=0,k=c;i<w*h;i++,k+=3)rgb[k]=light[i]
        return true
      }
      if(ghosts)new Float32Array(memory.buffer,ghost,ghosts.length).set(ghosts)
      const out=new Float32Array(memory.buffer,output,block),rows=Math.floor(block/w)
      for(let top=0;top<h;top+=rows){
        const end=Math.min(h,top+rows)
        compose(output,plane,ghost,w,h,q,b,chroma,reflection,veil,top,end)
        for(let k=c+3*top*w,i=0;k<3*end*w;k+=3)rgb[k]=out[i++]
      }
      return true
    },
    expose(rgb,w,h,codes,seed,profile,black,white){
      if(w>block||!reserve(base+block*14))return null
      const {mono,read,electrons,factor,quantization}=profile
      const count=base+block*12,rows=Math.floor(block/w)
      const samples=new Float32Array(memory.buffer,base,block*3)
      const data=codes?new Uint16Array(memory.buffer,count,block):null
      let clipped=0
      for(let top=0;top<h;top+=rows){
        const end=Math.min(h,top+rows),size=(end-top)*w
        samples.set(rgb.subarray(3*top*w,3*end*w))
        clipped+=sensor(base,codes?count:0,w,h,top,end,+mono,seed,read,electrons,factor,quantization,black,white)
        rgb.set(samples.subarray(0,3*size),3*top*w)
        if(codes)codes.set(data.subarray(0,size),top*w)
      }
      return clipped
    }
  }
}
