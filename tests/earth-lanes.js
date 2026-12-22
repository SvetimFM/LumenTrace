// Exercise the real shared worker and film queue. Only instrument rows,
// never alter geometry, traversal order, sample numbers or worker replies.
export async function earthLanes({lanes,rounds=3,fallback=false},load=id=>import('./'+id+'.js')){
 const [{Darkroom},{exposeFrame},{orbitProgress},{orbitView,pins},{earthScene},{geographic},{universe}]=await Promise.all(
   ['darkroom','exposure','earth-flight','earth-navigation','earth-render','geographic','continuum'].map(load))
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const source={...universe(8322),lat,lon,yaw:.37,seed:8322}
 const settings={film:0,wb:5400,iso:100,sensor:0,ev:0,auto:true,stop:8,shutter:1/250}
 const abort=new AbortController()
 const room=new Darkroom(document.createElement('canvas'),()=>{})
 room.backend='cpu'
 await room.init()
 room.workerBudget=lanes;room.ensureWorkers()
 const query=await earthScene(source,abort.signal),location=geographic(source,settings)
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
 const results={}
 let rows=0,lost=0
 const request=room.request.bind(room)
 room.request=(worker,task)=>{
   if(worker!==room.team[0]){
     rows+=task.rows
     if(fallback&&task.sample+task.batch>1){
       lost++
       queueMicrotask(()=>worker.onerror({message:'Simulated loss'}))
       // The batch was already claimed. Complete through the outstanding
       // request queue and let the real retry logic handle its rejection.
     }
   }
   return request(worker,task)
 }
 async function send(heightM,w,h,n,district,raw=0,interrupt=false){
   const view=orbitView({...source,progress:orbitProgress(heightM)},w,h)
   const input=await query.filmAt(view,abort.signal)
   if(!district)input.district=null
   if(!!input.district!==district)throw Error('Unexpected map at '+heightM)
   const film=location.resolve(input)
   room.scene=film.scene;room.aspect=w/h;room.lock()
   rows=0
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   const start=performance.now(),stop=new AbortController()
   let data
   try{
     const result=await exposeFrame(room,{side:w,n,bounces:6,raw},stop.signal,
       p=>{if(interrupt&&p.done)stop.abort()},{...film,canvas,readLinear:f=>data=f.slice()})
     if(interrupt)throw Error('Cancellation ignored')
     if(result.stats.n!==n||result.stats.backend!=='WASM')throw Error('Unexpected budget')
     const ms=performance.now()-start
     if(raw)results.negative=await digest(await result.raw.arrayBuffer())
     return {ms,rows,signature:await digest(data)}
   }catch(error){if(!interrupt||error.name!=='AbortError')throw error}
 }
 try{
   await send(13500000,260,150,1,false)
   for(const [name,args] of Object.entries({
     orbit:[13500000,420,252,3,false],clouds:[24000,260,150,1,false],
     seattle:[520,176,104,2,true],drag:[520,120,75,1,true],
     atlas:[520,120,75,1,false],shutter:[520,96,64,4,true,1]
   })){
     const baseline=await send(...args)
     if(fallback){
       if(!lost||room.team.length!==1)throw Error('Lane failure was not exercised')
       return baseline.signature
     }
     const ms=[]
     for(let i=0;i<rounds;i++){
       const data=await send(...args)
       if(data.signature!==baseline.signature)throw Error('Unstable '+name)
       ms.push(data.ms)
     }
     results[name]={...baseline,ms,active:room.team.length}
   }
   await send(520,640,360,4,true,1,true)
   const after=await send(13500000,420,252,3,false)
   if(after.signature!==results.orbit.signature)throw Error('Bad cancellation replay')
   return results
 }finally{abort.abort();for(const w of room.team)w.terminate()}
}
