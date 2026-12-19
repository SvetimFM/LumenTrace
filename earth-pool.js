import {planetBand} from './earth-film.js?v=f8db8ccbd5dd'

// Each lane owns at most one outstanding strip. Never queue work for an
// entire exposure. A cancelled frame may finish its current strips, but
// new poses have exclusive ownership of the film and the WASM buffers.
function lane(module,atlas){
 const worker=new Worker(new URL('./earth-strip-worker.js?v=f8db8ccbd5dd',import.meta.url),{type:'module'})
 const slot={worker}
 function retire(){
   worker.terminate()
   slot.failed=true
   slot.geometry=slot.chart=slot.buffer=null
   slot.done?.(null)
 }
 worker.onerror=e=>{e.preventDefault();retire()}
 worker.onmessageerror=retire
 worker.onmessage=({data})=>{
   if(slot.failed)return
   if(data.ready)slot.ready=true
   else slot.done(data)
 }
 try{worker.postMessage({module,atlas})}catch{retire()}
 slot.request=job=>{
   const size=job.w*job.rows*12
   const buffer=slot.buffer?.byteLength>=size?slot.buffer:null
   return slot.pending=new Promise(resolve=>{
     // A terminated or unresponsive subworker need not send an error.
     // Bound the wait and let the coordinator finish its claimed strip.
     const timer=setTimeout(retire,5000)
     slot.done=result=>{clearTimeout(timer);resolve(result)}
     try{worker.postMessage({...job,buffer},buffer?[buffer]:[])}
     catch{retire()}
   })
 }
 return slot
}

// A posted task, unlike a chain of nested timers, does not insert an
// extra 4 ms delay between strips. Input and helper replies can run here.
const channel=new MessageChannel(),queue=[]
channel.port1.onmessage=()=>queue.shift()()
const tick=()=>new Promise(resolve=>{queue.push(resolve);channel.port2.postMessage(null)})

export function planetPool(module,atlas,lanes){
 const slots=[],local={}
 if(typeof Worker==='function')for(let i=1;i<lanes;i++){
   try{slots.push(lane(module,atlas))}catch{break}
 }
 return async function integrate({api,pose,w,h,pass,scene,chart,letters,sums,current,progress}){
   const raw=new Float32Array(api.memory.buffer,api.output(),262144*3)
   const helpers=slots.filter(s=>s.ready&&!s.failed)
   const count=helpers.length+1
   const kind=planetBand(pose[15],scene)
   const maxRows=Math.ceil(h/(2*count))
   let next=0,done=0,hits=0,remote=0
   async function trace(slot){
     // On cancellation a busy lane may have been tracing the previous pose.
     if(slot.pending)await slot.pending
     while(current()&&next<h&&!slot.failed){
       // Shorter coordinator jobs give incoming strips a chance to
       // complete. The WASM output area is large enough for 262144 pixels.
       const msTarget=slot.worker||count===1?6:2
       const goal=slot[kind]?msTarget/slot[kind]:kind==='globe'?4000:700
       const limit=Math.max(1,Math.floor(Math.max(192,Math.min(32768,goal))/w))
       const y=next,rows=Math.min(h-y,limit,maxRows)
       next+=rows
       let result
       if(slot.worker){
         let frame
         if(slot.pose!==pose){
           slot.pose=pose
           const geometry=scene?.city.static
           frame={pose,chart:slot.chart===chart?null:chart,
             geometry:slot.geometry===geometry?null:geometry,
             letters:scene&&!slot.font?letters:null,dynamic:scene?.dynamic,params:scene?.params}
           slot.chart=chart;slot.geometry=geometry
           if(scene)slot.font=true
         }
         result=await slot.request({w,h,y,rows,pass,frame})
         slot.pending=slot.done=null
         slot.buffer=result?.pixels.buffer
         if(!current())return
         if(result)remote+=rows
       }
       if(!result){
         // Also replay a failed helper's one outstanding strip locally.
         // Other completed samples remain valid and must not be counted twice.
         const start=performance.now()
         api.planetFilm(w,h,y,rows,pass,1,3)
         result={pixels:raw.subarray(0,w*rows*3),hits:api.planetHits(),ms:performance.now()-start}
       }
       const {pixels,ms}=result
       const rate=Math.max(.05,ms)/(w*rows)
       slot[kind]=slot[kind]?(slot[kind]+rate)*.5:rate
       hits+=result.hits
       if(!pass)sums.set(pixels,y*w*3)
       else for(let i=0,j=y*w*3;i<pixels.length;i++)sums[j+i]+=pixels[i]
       done+=rows
       progress?.(done)
       if(!slot.worker&&next<h)await tick()
     }
   }
   // Start peers first. The coordinator renders too, including during
   // helper startup and on browsers that do not support nested workers.
   await Promise.all([...helpers,local].map(trace))
   return {hits,remote,lanes:count}
 }
}
