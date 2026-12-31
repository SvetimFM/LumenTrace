// GPU timestamps are optional. Never infer GPU time from the wall clock.
// Resolve into one device-local buffer in submission order, then map a
// free staging slot. A busy readback ring skips a timing, never a frame.
// A listener receives each reading instead of the log, so that the ray
// budget can follow the GPU for hours without collecting anything.
export function gpuTiming(device,listen=null,keep=!listen){
 if(!device.features?.has('timestamp-query'))return null
 const usage=GPUBufferUsage
 const querySet=device.createQuerySet({type:'timestamp',count:4})
 const resolution=device.createBuffer({size:32,usage:usage.QUERY_RESOLVE|usage.COPY_SRC})
 const slots=Array.from({length:4},()=>({
   staging:device.createBuffer({size:32,usage:usage.COPY_DST|usage.MAP_READ}),pending:null
 }))
 const readings=[]
 let skipped=0
 const pass=i=>({querySet,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1})
 const trace=pass(0),display=pass(2)
 // Before the trace of a planned frame come the passes that aim it.
 const lead={querySet,beginningOfPassWriteIndex:0}
 const aimed={trace:{querySet,beginningOfPassWriteIndex:2,endOfPassWriteIndex:1},display:{querySet,endOfPassWriteIndex:3}}
 // A tiled GPU can launch the next vertex stage long before the
 // preceding fragments finish. Time adjacent passes end to end,
 // including the last film if there is one. These intervals divide
 // the critical path, not the busy time of individual shader cores.
 const direct={surface:{querySet,endOfPassWriteIndex:2},
   trace:{querySet,endOfPassWriteIndex:1},display:aimed.display}
 return {
   reserve(planned=false,surfaces=false){
     const slot=slots.find(s=>!s.pending)
     if(!slot){skipped++;return null}
     // A warmed sky can skip both compute passes. Shadows, underwater
     // light and mirrors can all come first. Write query zero exactly
     // once, whichever optional pass actually opens this frame.
     let pending=planned
     return {
       trace,display,...(planned?surfaces?direct:aimed:null),
       firstPass(){
         if(pending){pending=false;return lead}
       },
       resolve(cmd){
         cmd.resolveQuerySet(querySet,0,4,resolution,0)
         cmd.copyBufferToBuffer(resolution,0,slot.staging,0,32)
       },
       read(submitted,note){
         slot.pending=slot.staging.mapAsync(GPUMapMode.READ).then(()=>{
           try{
             // Subtract before converting to avoid truncating long clocks.
             // A tiled GPU runs the vertex stage of the display pass while the
             // trace is still on the shader cores, so c may precede b. Only
             // the two ends have an order that every architecture keeps.
             const [a,b,c,d]=new BigUint64Array(slot.staging.getMappedRange())
             if(b<a||d<b||d===a||d-a>20000000000n||planned&&(c<a||c>b)){skipped++;return}
             // A direct frame uses this slot for the local lighting pass.
             // Its entire cost is independent of the count of paths.
             const reading={submitted,traceMs:note?.rays===0?0:Number(b-(planned?c:a))/1e6,frameMs:Number(d-a)/1e6}
              // The direct path has three ordered intervals in the same
              // four queries. No extra passes, counters or readback.
              if(keep&&planned&&note?.rays===0){
                reading.beforeLightMs=Number(c-a)/1e6
                reading.localLightMs=Number(b-c)/1e6
                reading.afterLightMs=Number(d-b)/1e6
              }
             listen?.(reading,note)
             if(keep)readings.push(reading)
           }finally{slot.staging.unmap()}
         },()=>{skipped++}).finally(()=>{slot.pending=null})
       }
     }
   },
   async finish(){
     try{
       await Promise.all(slots.map(s=>s.pending))
       return {readings:readings.sort((a,b)=>a.submitted-b.submitted),skipped}
     }finally{
       querySet.destroy();resolution.destroy()
       for(const s of slots)s.staging.destroy()
     }
   }
 }
}
