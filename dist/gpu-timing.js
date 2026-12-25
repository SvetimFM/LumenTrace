// GPU timestamps are optional. Never infer GPU time from the wall clock.
// Resolve into one device-local buffer in submission order, then map a
// free staging slot. A busy readback ring skips a timing, never a frame.
// A listener receives each reading instead of the log, so that the ray
// budget can follow the GPU for hours without collecting anything.
export function gpuTiming(device,listen=null){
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
 return {
   reserve(planned=false){
     const slot=slots.find(s=>!s.pending)
     if(!slot){skipped++;return null}
     return {
       trace,display,...(planned?{lead,...aimed}:null),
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
             const reading={submitted,traceMs:Number(b-(planned?c:a))/1e6,frameMs:Number(d-a)/1e6}
             if(listen)listen(reading,note);else readings.push(reading)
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
