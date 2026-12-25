// Public automation only. Files stay in the tab unless ?save is explicit.
const backends=new Set(),reasons=new Set()
const call=async (name,args={})=>{
 const result=await window.lumenMCP.callTool(name,args)
 if(!result.ok)throw Error(name+' '+result.error)
 if(result.backend&&(!result.status||result.status==='done')){
   backends.add(result.backend)
   if(result.fallback)reasons.add(result.fallback)
 }
 return result
}
const assert=(value,message)=>{if(!value)throw Error(message)}
const image={width:128,height:72,samples:2,bounces:5}
async function replay(name){
 const [{name:open,arguments:where},{arguments:pose},{arguments:site},{arguments:plan}]=takes[name]
 proof('Opening',name)
 await call(open,where)
 await call('lumen_camera',pose)
 const start=await call('lumen_pick',site)
 const picked=start.camera.site
 proof('Pick',picked?.title,picked?.material,start.camera.field,picked?.id)
 assert(picked?.id,'missing ID')
 if(!checkParams.has('exact')){
   for(const field of [name==='seattle'?27000000:.01,1e-4,12e-6,6.5e-16,5e-19,start.camera.field]){
     const extreme=field>1e5
     const yaw=extreme?{pitch:-90,lens:18,frameX:0,frameY:0}:name==='seattle'?{pitch:0,lens:200,frameX:start.camera.frameX,frameY:start.camera.frameY}:{}
     const {camera}=await call('lumen_camera',{field,...yaw})
     assert(camera.site.id===picked.id&&Math.abs(camera.field/field-1)<1e-9,'site or width')
     const preview=await call('lumen_preview',image)
     proof('Preview',field,preview.backend,preview.luminance.mean.toFixed(4),preview.fallback||'')
   }
   const shot=await call('lumen_photo',{...image,gallery:false,raw:true,format:'png'})
   assert(shot.files.length===2,'missing RAW')
   proof('Photo',shot.backend,...shot.files.map(f=>f.bytes))
   await call('lumen_job',{id:shot.id,action:'release'})
 }
 await record(name,plan)
}
async function water(){
 await call('lumen_open',{destination:'sun-pool',seed:1558})
 const pose={position:[.2,.52,-.42],pitch:-90,yaw:0,lens:52,focus:.52,time:2,poolDepth:.31,wind:0}
 const {camera}=await call('lumen_camera',pose)
 assert(camera.poolDepth===.31,'unconfirmed pool depth')
 const gate={x:.34,y:.58,aspect:16/9}
 const {hit}=await call('lumen_pick',{...gate,action:'splash',strength:1.3})
 assert(hit.water?.depth===.31&&hit.water.displacement===0,'impact moved the surface before contact')
 const sample=async time=>{
   await call('lumen_camera',{time})
   const {hit}=await call('lumen_pick',gate)
   assert(hit.water&&Math.abs(hit.point[1]-hit.water.displacement)<2e-6,'surface query drifted')
   return hit.water
 }
 const after=await sample(2.16)
 assert(after.displacement>.004&&Math.abs(after.verticalSpeed)>.01,'missing impact')
 const before=await sample(1.98)
 assert(before.displacement===0&&before.verticalSpeed===0,'early echo')
 assert(JSON.stringify(after)===JSON.stringify(await sample(2.16)),'replayed impact changed')
 const {camera:locked}=await call('lumen_pick',{...gate,action:'track'})
 assert(locked.site?.id,'missing surface ID')
 const {camera:later}=await call('lumen_camera',{time:2.32,field:.006})
 assert(locked.site.id===later.site?.id&&Math.abs(later.field/.006-1)<1e-9,'moving surface slipped')
 const frame=await call('lumen_preview',image)
 assert(frame.luminance.mean>0,'empty water exposure')
 proof('Water',after.displacement.toFixed(7),after.verticalSpeed.toFixed(7),locked.site.id,frame.backend)
}
async function bridge(){
 const {native,errors,registered}=await window.lumenMCP.ready
 assert(!errors?.length,'registration '+JSON.stringify(errors))
 const names='inspect open camera edit pick refine preview photo video job media'.split(' ').map(n=>'lumen_'+n).sort().join()
 const listed=window.lumenMCP.listTools()
 assert(listed.map(t=>t.name).sort().join()===names,'missing JS tools')
 assert(listed.every(t=>t.inputSchema&&t.outputSchema&&t.description),'incomplete JS schemas')
 proof('Tool discovery',listed.length,native?'registered':'JS API')
 if(native)assert(registered.slice().sort().join()===names,'missing native tools')
 if(native&&document.modelContext?.getTools&&document.modelContext?.executeTool){
   const discovered=(await document.modelContext.getTools()).filter(t=>t.name.startsWith('lumen_'))
   assert(discovered.map(t=>t.name).sort().join()===names,'native discovery')
   const result=await nativeCall(['lumen_inspect',{detail:'camera'}])
   const other=await call('lumen_inspect',{detail:'camera'})
   assert(result.ok&&result.camera.id===other.camera.id,'native inspection disagreed')
   proof('Native execution',result.camera.id)
 }
 const movie=await scout(takes.maple)
 assert(movie.width===224&&movie.height===126&&movie.frames===80,'documented scouting format')
 proof('Documented take',movie.frames,movie.backend,movie.files[0].bytes)
 await call('lumen_job',{id:movie.id,action:'release'})
}
async function record(name,plan){
 const full=checkParams.has('full')||!!plan.scale
 const fps=full?plan.fps:name==='maple'?2:1
 const scout=checkParams.has('pilot')?{width:224,height:126,samples:2,bounces:6,fps:8}:{...image,fps,samples:1}
 const job=await call('lumen_video',{...plan,...full?{}:scout,wait:false})
 proof('Film',job.id.slice(0,6),job.format,job.frames)
 let done=job,seen=0
 while(done.status==='running'){
   done=await call('lumen_job',{id:job.id,waitMs:1500})
   const step=Math.floor(done.progress*20)
   if(step>seen){
     seen=step
     proof('Film',name,step*5+'%',done.backend||'',Math.round(performance.now()/1000)+' s')
   }
 }
 assert(done.status==='done','movie '+done.status+' '+(done.error||''))
 if(name==='waterfront'){
   proof('Final site',done.observation?.id,done.observation?.field)
   assert(done.observation?.id===expectedWing.id,'different moving patch')
 }
 const data=[],file=done.files[0]
 let offset=0
 while(offset<file.bytes){
   const f=await call('lumen_media',{fileId:file.id,action:'read',offset})
   data.push(Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0)))
   offset=f.nextOffset
 }
 const movie=document.createElement('video')
 movie.muted=true
 movie.src=URL.createObjectURL(new Blob(data,{type:file.mime}))
 await new Promise((ok,no)=>{movie.onloadeddata=ok;movie.onerror=()=>no(Error(movie.error?.message))})
 assert(Math.abs(movie.duration-plan.duration)<.003,'wrong video duration '+movie.duration)
 proof('Decoded',name,movie.videoWidth,movie.videoHeight,movie.duration,done.frames,done.backend,file.bytes,done.seconds.toFixed(2))
 if(checkParams.has('save')){
   proof('Saving',file.name)
   await call('lumen_media',{fileId:file.id,action:'download'})
 }
 URL.revokeObjectURL(movie.src)
 await call('lumen_job',{id:job.id,action:'release'})
}
const settle=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
// Change the layout of the controls independently of the optical gate,
// as on a cold load while the Earth stylesheet is still in flight.
async function lateOrbitStyle(){
 const view=document.getElementById('view'),screen=document.getElementById('screen')
 Object.assign(view.style,{width:'640px',height:'360px',flex:'none'})
 const delay=document.createElement('style')
 delay.textContent='#earthFlight{height:142px!important}'
 document.head.append(delay)
 await settle()
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const pose={lat,lon,altitude:13500000,yaw:0,sensor:'full-frame'}
 await call('lumen_camera',pose)
 await settle()
 assert(document.getElementById('earthFlight').clientHeight===142,'cold controls did not load')
 delay.remove()
 await settle()
 const marker=document.querySelector('.efMark i').getBoundingClientRect()
 const gate=screen.getBoundingClientRect()
 assert(gate.width===640&&gate.height===360,'unexpected camera gate')
 const x=marker.x+marker.width/2-gate.x,y=marker.y+marker.height/2-gate.y
 const px=Math.hypot(x-.5400215824768609*640,y-.3609866923806747*360)
 const display=parseFloat(document.querySelector('#params [data-key="lens"] b').textContent)
 const {camera}=await call('lumen_inspect',{detail:'camera'})
 const expected=1.285*360*36/640
 proof('Deferred orbit controls',x,y,px,'px',display,camera.lens,expected,'mm')
 assert(px<=1,'panel geometry moved orbital marker '+px+' px')
 assert(Math.abs(display-expected)<.01&&Math.abs(camera.lens-expected)<.01,'first lens readout diverged from projection')
}
async function globePick(){
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 await call('lumen_camera',{lat,lon,altitude:13500000,yaw:0})
 const before=await call('lumen_preview',image)
 // Independent 640 x 360 earth-navigation projection of the waterfront.
 const x=.5400215824768609,y=.3609866923806747,aspect=16/9
 const {camera,hit}=await call('lumen_pick',{x,y,aspect,action:'track'})
 const {field,site}=camera
 proof('Tracked',camera.id,field,site?.title,site?.id,hit.depth)
 assert(site?.id&&field>1e7,'No high orbit lock')
 assert(Math.abs(camera.frameX-(x-.5))<1e-9&&Math.abs(camera.frameY-(.5-y)/aspect)<1e-9,'changed framing')
 const after=await call('lumen_preview',image)
 const drift=Math.abs(before.luminance.mean-after.luminance.mean)
 proof('Orbital selection luminance difference',drift)
 assert(drift<.002,'selection changed displayed orbit')
 for(const width of [12200,804,600,20,1.2,.004,.00001,6.5e-16,5e-19,40,1200,field]){
   const view=await call('lumen_camera',{field:width})
   assert(view.camera.site.id===site.id,'address slipped')
   assert(Math.abs(view.camera.field/width-1)<1e-9,'field slipped')
   const frame=await call('lumen_preview',image)
   proof('Field',width,frame.backend,frame.luminance.mean.toFixed(4))
   assert(frame.luminance.mean>.001,'empty exposure')
   if(width===field)assert(Math.abs(after.luminance.mean-frame.luminance.mean)<1e-9,'different orbit on return')
 }
}
// Once the atlas contains a city, the survey must still use the same
// off-axis optical ray in a live pick and an asynchronous movie lock.
async function lowOrbit(){
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 await call('lumen_camera',{lat,lon,altitude:530,yaw:-18,time:0})
 const point={x:.596875,y:.41484375}
 const before=await call('lumen_preview',image)
 const job=await call('lumen_video',{...image,format:'mp4',duration:.2,fps:10,speed:0,
   keyframes:[{at:0,track:point}],wait:true})
 assert(job.status==='done',job.error)
 const reference=job.observation
 await call('lumen_job',{id:job.id,action:'release'})
 const {camera,hit}=await call('lumen_pick',{...point,aspect:16/9,action:'track'})
 const after=await call('lumen_preview',image)
 proof('Resident survey',camera.site?.id,reference.id,camera.field,reference.field,hit.depth,Math.abs(before.luminance.mean-after.luminance.mean))
 assert(camera.site?.id&&camera.site.id===reference.id,'different resident site')
 assert(Math.abs(camera.field/reference.field-1)<1e-9,'different nominal width')
 assert(Math.abs(before.luminance.mean-after.luminance.mean)<.004,'framing changed during pick')
}
async function reloadCheck(state){
 const ticket='lumen.tests.reload'
 const previous=JSON.parse(sessionStorage.getItem(ticket)||'null')
 sessionStorage.removeItem(ticket)
 if(previous&&performance.getEntriesByType('navigation')[0].type==='reload'){
   const {camera,stage}=state
   proof('Reload',camera.id,camera.site?.id,camera.field,camera.time,stage.objects.length)
   assert(camera.site?.id===previous.id,'site lost on reload')
   assert(camera.time===previous.time&&camera.field===previous.field,'time or scale lost on reload')
   assert(stage.objects.length===1&&stage.objects[0].glow===4,'letter lost on reload')
   const {luminance}=await call('lumen_preview',image)
   assert(Math.abs(luminance.mean-previous.mean)<.0001,'exposure changed on reload')
   await call('lumen_camera',{time:0})
   assert((await call('lumen_inspect')).stage.objects.length===0,'future edit at t=0')
   await call('lumen_camera',{time:2})
   assert((await call('lumen_inspect')).stage.objects.length===1,'missing edit after seek')
   await call('lumen_camera',{time:0})
   const early=await call('lumen_open',{destination:'canyon',seed:8322})
   assert(!early.stage.objects.length,'future edit in unloaded place')
   await call('lumen_camera',{time:2})
   const {stage:other}=await call('lumen_inspect')
   assert(other.objects.length===1&&other.objects[0].material==='Chrome','unloaded place forgot edits')
   const {stage:otherSeed}=await call('lumen_open',{destination:'canyon',seed:8323})
   assert(otherSeed.objects.length===0,'edits leaked into another seed')
   return
 }
 const origin=await call('lumen_open',{destination:'canyon',seed:8322})
 proof('Arrival',origin.camera.time)
 await call('lumen_camera',{time:1})
 await call('lumen_edit',{action:'add',material:'Chrome',depth:2})
 await call('lumen_open',takes.maple[0].arguments)
 await call('lumen_camera',{...takes.maple[1].arguments,time:1})
 await call('lumen_edit',{action:'add',shape:'Text',text:'H',material:'Gold',glow:4,radius:.12,x:2,y:1.2,z:3})
 await call('lumen_pick',takes.maple[2].arguments)
 const {camera}=await call('lumen_camera',{field:.000002,time:2})
 const {luminance}=await call('lumen_preview',image)
 assert(camera.site?.id,'no site to resume')
 const record={time:camera.time,field:camera.field,id:camera.site.id,mean:luminance.mean}
 sessionStorage.setItem(ticket,JSON.stringify(record))
 proof('Reloading',record.id,record.field,record.time)
 location.reload()
 await new Promise(()=>{})
}
async function setupOrigin(){
 const visit=destination=>call('lumen_open',{destination,seed:8322})
 const label=async()=>call('lumen_edit',{action:'add',shape:'Text',text:'A',material:'Gold',radius:.27,x:2,y:1.2,z:3})
 const check=({stage,camera},id,count)=>{
   const letters=stage.objects.filter(o=>o.material==='Gold'&&o.shape==='Text')
   proof('Setup',id,camera.id,camera.time,stage.objects.length,letters.length)
   assert(camera.id===id&&letters.length===1&&stage.objects.length===count,'lost edit or duplicate props in '+id)
 }
 const take=takes.maple
 async function lock(){
   await call('lumen_camera',take[1].arguments)
   const {camera}=await call('lumen_pick',take[2].arguments)
   proof('Maple',camera.site?.id,camera.field)
   assert(camera.site&&Math.abs(camera.field-take[3].arguments.keyframes.at(-1).field)<.00001,'Maple starting field')
   return camera.site.id
 }
 const arrival=await visit('grove')
 proof('Arrival',arrival.camera.time)
 // Maple keyframes start at zero. Tokyo's default shutter is at 3.6 s.
 await call('lumen_camera',{time:0})
 await label()
 const original=await lock()
 for(const id of ['blossom','alpine','grove'])check(await visit(id),id,1)
 assert(await lock()===original,'wrong tree on return')
 await visit('tokyo')
 await label()
 for(const id of ['after-rain','tokyo','after-rain'])check(await visit(id),id,11)
 for(const [site,preset,count] of [['seattle','cafe',1],['alpine','bells',10],['canyon','eclipse',17]]){
   if(site!=='alpine'){
     await visit(site)
     await label()
   }
   for(const id of [preset,site,preset])check(await visit(id),id,count)
   await label()
   for(const id of ['return',site,preset]){
     const {stage,camera}=await visit(id)
     const texts=stage.objects.filter(o=>o.shape==='Text'&&o.material==='Gold')
     proof('Revisit',id,camera.id,stage.objects.length,texts.length)
     assert(texts.length===2&&stage.objects.length===count+1,'stale journal on '+id+' from '+preset)
   }
 }
}
async function localJourney(){
 await call('lumen_open',{destination:'quay',seed:8322})
 const {camera:initial}=await call('lumen_camera',{position:[4,1.64,68],time:0})
 const first=await call('lumen_preview',image)
 let origin=initial.origin?.[0]??0
 for(const desired of [1182,-407,130,4]){
   const {camera}=await call('lumen_camera',{position:[desired-origin,1.64,68]})
   proof('Local eye',desired,camera.position[0],camera.origin?.[0])
   assert(Math.abs(camera.position[0])<196,'empty district instead of resident coverage')
   assert(Math.abs(camera.position[0]+camera.origin[0]-desired)<.000001,'local origin')
   const preview=await call('lumen_preview',image)
   if(desired===4)assert(preview.preview===first.preview,'view changed on return')
   origin=camera.origin[0]
 }
}
async function angleDeck(){
 await call('lumen_open',{destination:'earth',seed:8322})
 await settle()
 const get=async()=> (await call('lumen_inspect',{detail:'camera'})).camera
 const adjust=async (key,direction)=>{
   const b=document.querySelector('#params [data-key="'+key+'"]')
   assert(b,'Missing '+key+' on deck')
   b.click()
   const dial=document.querySelector('#dial input[type=range]')
   assert(dial,'Missing dial for '+key)
   const value=Number(dial.value)
   dial.value=String(value+direction)
   dial.dispatchEvent(new Event('input',{bubbles:true}))
   dial.dispatchEvent(new Event('change',{bubbles:true}))
   await settle()
 }
 const start=await get()
 await adjust('lens',12);await adjust('elevation',5)
 const manual=await get()
 proof('Oblique deck',start.lens,start.pitch,manual.lens,manual.pitch)
 assert(manual.lens>start.lens&&manual.pitch>start.pitch,'lens dial failed')
 const before=await call('lumen_preview',image)
 const next=await call('lumen_camera',{tilt:-1,pan:20})
 assert(next.camera.pitch===manual.pitch-1,'relative tilt')
 const after=await call('lumen_preview',image)
 const raster=async result=>{
   const bitmap=new Image()
   bitmap.src=result.preview
   await bitmap.decode()
   const ctx=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d')
   ctx.drawImage(bitmap,0,0)
   return ctx.getImageData(0,0,image.width,image.height).data
 }
 const a=await raster(before),b=await raster(after)
 const delta=b.reduce((n,v,i)=>n+Math.abs(v-a[i]),0)/(image.width*image.height*3*255)
 proof('Orientation',before.luminance.mean,after.luminance.mean,before.preview===after.preview,delta)
 // A rotated composition can have almost identical average exposure. Test
 // displacement in the decoded images and verify a fixed-pose control.
 assert(delta>.01,'orientation without a new ray')
 const again=await call('lumen_preview',image)
 assert(after.preview===again.preview,'unstable fixed camera')
 document.querySelector('.efReset').click()
 await settle()
 const reset=await get()
 assert(reset.pitch===start.pitch&&reset.lens===start.lens,'orbit reset')
}
async function flightAngle(){
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const fixed={pitch:-66,lens:75,focus:233,aperture:13,yaw:-35,sensor:'full-frame'}
 const seen=new Map()
 for(const altitude of [5300,352,350,349.999,90,25,90,350,5300]){
   const {camera}=await call('lumen_camera',{...fixed,altitude,lat,lon})
   for(const key of Object.keys(fixed))assert(camera[key]===fixed[key],'manual '+key+' changed on descent at '+altitude+' to '+camera[key])
   await settle()
   const probe=await call('lumen_pick',{x:.43,y:.54,action:'probe'})
   const frame=await call('lumen_preview',image)
   const record={depth:probe.hit.depth,mean:frame.luminance.mean}
   proof('Tilt',altitude,record.depth,frame.backend,record.mean)
   assert(record.depth>0&&record.mean>0,'tilted view missed ground')
   const prev=seen.get(altitude)
   if(prev){
     assert(Math.abs(prev.depth-record.depth)<.002,'pick mismatch on return')
     assert(prev.mean===record.mean,'radiance mismatch on return')
   }
   seen.set(altitude,record)
 }
 assert(Math.abs(seen.get(350).mean-seen.get(349.999).mean)<.002,'350 m step')
}
async function earth(){
 const finder=document.getElementById('screen')
 const dims=()=>[finder.clientWidth,finder.clientHeight].join('×')
 const original=dims()
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 await settle()
 assert(!document.querySelector('dialog#earthFlight,#earthFlight canvas'),'second viewport')
 const seen=new Map()
 let drift=0
 for(const altitude of [19000,360,350,349,48,360,19000,330]){
   const {camera}=await call('lumen_camera',{lat,lon,altitude,yaw:-60})
   const actual=camera.altitude??camera.position[1]
   proof('Height',camera.id,actual)
   assert(Math.abs(actual/altitude-1)<1e-9,'altitude drift')
   await settle()
   assert(document.getElementById('screen')===finder&&dims()===original,'resized at crossing')
   const probe=await call('lumen_pick',{x:.48,y:.52,action:'probe'})
   assert(probe.hit.depth>0,'orbital hit missing')
   const frame=await call('lumen_preview',image)
   proof('Readout',probe.hit.depth.toFixed(2),frame.backend,frame.luminance.mean.toFixed(4),camera.lens?.toFixed(3))
   if(seen.has(altitude)){
     const delta=Math.abs(seen.get(altitude)-frame.luminance.mean)
     proof('Revisit',altitude,delta.toFixed(7))
     drift=Math.max(drift,delta)
   }
   seen.set(altitude,frame.luminance.mean)
 }
 assert(Math.abs(seen.get(349)-seen.get(350))<.005,'step at 350 m')
 assert(drift<.002,'revisit brightness drift '+drift)
 const {camera}=await call('lumen_pick',{x:.48,y:.52,action:'track'})
 const id=camera.site.id
 for(const field of [.0001,5e-19,camera.field]){
   const move=await call('lumen_camera',{field})
   assert(move.camera.site.id===id&&Math.abs(move.camera.field/field-1)<1e-9,'ground track')
 }
}
async function glassWindow(){
 await call('lumen_open',{destination:'seattle',seed:8322})
 const pose={position:[-157.75546888410466,1.34,-212.3788337316063],yaw:-125.83790356084069,
   pitch:-6.9992714650608585,focus:2.790163816558041,lens:18,
   weather:'off',date:'2026-06-14',hour:17.25,wind:.46,time:0,wildlife:1,sensor:'full-frame'}
 const pick={x:.5,y:.5,aspect:16/9}
 let first
 for(const throughGlass of [false,true]){
   await call('lumen_camera',pose)
   await settle()
   const {hit:probe}=await call('lumen_pick',pick)
   const {camera,hit}=await call('lumen_pick',{...pick,action:'track',...throughGlass&&{throughGlass}})
   proof('Window',throughGlass,probe.depth,hit.depth,camera.site.material)
   first??=probe.depth
   assert(first===probe.depth,'window changed on repeat')
   assert(Math.abs(probe.depth-2.7730486392974854)<.00001,'window probe lost the flower')
   assert(throughGlass?hit.depth===probe.depth:hit.depth<probe.depth&&camera.site.material==='Silica','failed to address the window')
 }
}
async function movingTraffic(){
 const poses=[
   {position:[-4.388908630165284,.62,-16.929388013174076],yaw:59.24153982081953,lens:46,focus:4},
   {position:[-9.366205405519192,1.13,6.834874713879717],yaw:-30.758460179180467,lens:66,focus:1.4}
 ]
 for(const [i,pose] of poses.entries()){
   await call('lumen_open',{destination:'seattle',seed:8322})
   await call('lumen_camera',{...pose,pitch:0,aperture:16,shutter:.004,people:1,traffic:1,wildlife:0,
     weather:'off',date:'2026-06-14',time:.87,wind:.46,wetness:0,haze:0,hour:17.25,sensor:'full-frame'})
   await settle()
   const {camera:p}=await call('lumen_pick',{x:368/640,y:183/360,action:'track',aspect:16/9})
   proof('Selected',p.site?.id,p.site?.material,p.field,...p.position)
   let first
   for(const [time,field] of [[.87,.02],[1.31,.02],[1.4,12e-6],[1.4,5e-19],[.87,.02]]){
     const {camera}=await call('lumen_camera',{time,field})
     const {position,site}=camera
     const {backend,luminance}=await call('lumen_preview',image)
     proof(i?'Person':'Vehicle',time,field,backend,luminance.mean.toFixed(6),...position)
     assert(site.id===p.site.id&&Math.abs(camera.field/field-1)<1e-9,'changed subject')
     first??={position,mean:luminance.mean}
     const shift=Math.hypot(...position.map((v,j)=>v-first.position[j]))
     if(time===1.31)assert(shift>.1,'fixed world position')
     if(time===.87)assert(shift===0&&first.mean===luminance.mean,'seek drift')
   }
   await call('lumen_camera',{position:pose.position})
   if(i===0)await call('lumen_open',{destination:'glass',seed:8322})
 }
}
async function reanchor(){
 for(const name of ['maple','seattle']){
   const [open,pose,pick]=takes[name]
   for(const step of [open,pose])await call(step.name,step.arguments)
   const {camera:start}=await call(pick.name,pick.arguments)
   const {aspect}=pick.arguments
   const ids=new Set()
   for(const [i,field] of [24e-6,4e-6,180e-9,8e-9,3.1e-10,13e-15,1.3e-15,5e-19].entries()){
     const {camera:a}=await call('lumen_camera',{field,...name==='seattle'&&{time:.035*i}})
     const point={x:.491+.012*(i%3),y:.54-.03*(i%2),aspect}
     const before=await call('lumen_preview',image)
     const {hit}=await call('lumen_pick',{...point,action:'probe'})
     const {camera:b}=await call('lumen_pick',{...point,action:'track'})
     const {camera:c}=await call('lumen_pick',{...point,action:'track'})
     const after=await call('lumen_preview',image)
     const error=Math.abs(before.luminance.mean-after.luminance.mean)
     proof('Repick',name,field,after.backend,error.toFixed(6),b.site?.id)
     assert(!ids.has(b.site.id),'Repeated site at '+field)
     assert(b.site.parent===start.site.id,'Parent '+b.site.parent+' expected '+start.site.id)
     assert(hit.site?.id===b.site.id,'Probe saw '+hit.site?.id)
     assert(c.site.id===b.site.id,'Repeat saw '+c.site.id)
     ids.add(b.site.id)
     assert(a.position.every((x,k)=>x===b.position[k])&&Math.abs(c.field/field-1)<1e-9,'Camera moved at '+field)
     assert(Math.abs(c.frameX-point.x+.5)<1e-10&&Math.abs(c.frameY-(.5-point.y)/aspect)<1e-10,'Wrong framing')
     assert(error<.002,'Changed exposure at '+field)
   }
 }
}
async function objectiveGate(){
 // A portrait file can be framed and probed from a landscape monitor.
 for(const destination of ['slide0','slide8'])for(const [width,height] of [[108,192],[192,108]]){
   await call('lumen_open',{destination,seed:8322})
   await settle()
   const aspect=width/height
   for(const [i,field] of [null,8e-9,.31e-9,13e-15,5e-19].entries()){
     if(field)await call('lumen_camera',{field})
     const x=.538-.01*i,y=.51+.013*i
     const picture={...image,width,height}
     const before=await call('lumen_preview',picture)
     const {hit}=await call('lumen_pick',{x,y,aspect})
     const track=()=>call('lumen_pick',{x,y,aspect,action:'track'})
     const {camera:a}=await track()
     const {camera:b}=await track()
     const after=await call('lumen_preview',picture)
     const error=Math.abs(before.luminance.mean-after.luminance.mean)
     const drift=Math.hypot(a.frameX*Math.max(width,height)-width*(x-.5),
                            a.frameY*Math.max(width,height)-height*(.5-y))
     proof('Objective',destination,width,height,field,after.backend,drift,error)
     assert(drift<1e-8,'Wrong aperture coordinates '+drift+' px')
     assert(hit.site?.id===a.site.id&&a.site.id===b.site.id,'Probe and lock disagree')
     assert(error<.002,'Changed slide exposure '+error)
   }
 }
}
async function offAxis(){
 for(const [destination,x,y] of [['slide0',.82,.29],['slide8',.69,.48],['drop',.47,.51]]){
   const seed=destination==='drop'?6739:8322
   await call('lumen_open',{destination,seed})
   await settle()
   const {camera:start}=await call('lumen_pick',{x,y,action:'track'})
   const site=start.site
   assert(site?.id,'Missed specimen '+destination)
   proof('Tracking',destination,site.id,site.material,start.frameX,start.frameY)
   for(const field of [16e-6,1e-7,2.4e-9,5e-19,16e-6]){
     const {camera}=await call('lumen_camera',{field,frameX:.319,frameY:-.024})
     assert(camera.site?.id===site.id,'Site slipped '+destination+' '+field)
     assert(Math.abs(camera.field/field-1)<1e-9,'Wrong scale')
     assert(Math.abs(camera.frameX-.319)<1e-9&&Math.abs(camera.frameY+.024)<1e-9,'Reframe')
     const {backend,luminance}=await call('lumen_preview',image)
     proof('Tracked',field,backend,luminance.mean.toFixed(4))
     assert(luminance.mean>0&&luminance.mean<1,'Empty frame')
   }
   if(destination!=='drop')await call('lumen_open',{destination:'return'})
 }
}
async function fullControl(){
 const el=id=>document.getElementById(id)
 await call('lumen_open',{destination:'glass',seed:8322})
 await settle()
 el('quality').click()
 el('noiseGoal').value='0'
 el('refineFrame').click()
 await settle()
 const current=async()=>(await call('lumen_refine',{action:'status'})).refinement
 const r=await current()
 assert('noise' in r&&!r.region&&r.target>0,'closing quality panel discarded native refinement')
 el('quality').click()
 if(!el('holdRefine').disabled)el('holdRefine').click()
 el('dialog').close()
 await settle()
 const resumed=await current()
 assert(resumed.target===r.target&&resumed.samples>=r.samples&&'noise' in resumed,'pause discarded native refinement')
 proof('Whole frame',resumed.status,resumed.target)
}
async function pointControl(){
 const el=id=>document.getElementById(id)
 const status=async action=>(await call('lumen_refine',{action})).refinement
 for(const destination of ['glass','earth','slide3']){
   await call('lumen_open',{destination,seed:8322})
   await settle()
   if(destination==='slide3'){
     assert(el('flow')&&!el('flow').hidden,'no specimen motion')
     el('flow').click()
     await settle()
   }
   const before=(await call('lumen_inspect',{detail:'camera'})).camera
   el('quality').click()
   assert(el('chooseRefine')&&!el('chooseRefine').disabled,destination+' cannot prioritize an arbitrary site')
   el('chooseRefine').click()
   await settle()
   assert(!el('dialog').open&&el('refineTarget'),'picker must use the active viewfinder')
   const target=el('refineTarget'),rect=target.getBoundingClientRect()
   const view=el('screen').getBoundingClientRect()
   for(const key of ['width','height','left','top'])assert(Math.abs(rect[key]-view[key])<=1,'refine gate '+key)
   const x=.231,y=.628
   target.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rect.left+x*rect.width,clientY:rect.top+y*rect.height,detail:1}))
   const goal=await status('pause')
   assert(goal.region&&Math.abs(goal.region.x-x)*rect.width<=1.01&&Math.abs(goal.region.y-y)*rect.height<=1.01,'wrong refinement point')
   assert(!el('refineTarget')&&!el('dialog').open,'picker did not release')
   if(destination==='slide3')assert(el('flow').getAttribute('aria-pressed')==='false','advancing during refinement')
   await new Promise(ok=>setTimeout(ok,260))
   async function until(test,reason){
     const start=performance.now()
     for(;;){
       const r=await status('status')
       if(test(r))return r
       assert(r.region&&performance.now()-start<60000,destination+' '+reason+' '+JSON.stringify(r))
       await new Promise(ok=>setTimeout(ok,60))
     }
   }
   const after=await until(r=>r.status==='paused'&&r.samples>0,'failed to pause')
   await new Promise(ok=>setTimeout(ok,180))
   const held=await status('status')
   assert(held.status==='paused'&&held.samples===after.samples,
     destination+' paused exposure changed '+JSON.stringify([after,held]))
   assert(after.region&&after.region.x===goal.region.x,'queued redraw lost the request')
   const now=(await call('lumen_inspect',{detail:'camera'})).camera
   for(const k of ['seed','yaw','pitch','lens','field','focus'])assert(now[k]===before[k],'moved '+k)
   const live=await status('resume')
   assert(live.region&&live.samples>=after.samples,'resume reset the film')
   const more=await until(r=>r.samples>after.samples,'failed to resume')
   el('quality').click();el('chooseRefine').click()
   await settle()
   el('refineTarget').dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Escape'}))
   assert(!el('refineTarget'),'picker did not cancel')
   assert((await status('status')).region?.x===goal.region.x,'cancel erased the previous request')
   proof('Refine',destination,goal.backend,after.status,after.samples,'resume',more.samples)
 }
}
async function setups(){
 const finder=document.getElementById('screen')
 const original=finder.getBoundingClientRect()
 for(const destination of ['slide0','slide8','earth']){
   await call('lumen_open',{destination,seed:8322})
   await settle()
   assert(!document.querySelector('dialog#matter,dialog#earthFlight,#matter canvas,#earthFlight canvas'),'second viewport on '+destination)
   const gate=finder.getBoundingClientRect()
   assert(gate.width===original.width&&gate.height===original.height&&gate.y===original.y,'gate changed')
   const {camera}=await call('lumen_camera',{ev:.5,iso:400,wb:5700,shutter:.002,auto:false})
   assert(camera.ev===.5&&camera.iso===400&&!camera.auto,'detector controls')
   const button=document.querySelector('#params [data-key="ev"]')
   assert(button&&getComputedStyle(button).visibility==='visible','main deck hidden')
   button.click()
   document.querySelector('#dial [aria-label^="Increase"]').click()
   const {camera:updated}=await call('lumen_inspect',{detail:'camera'})
   assert(updated.ev===.75,'deck and photographed camera differ')
   const photo=await call('lumen_photo',{...image,raw:true,gallery:false,format:'png'})
   proof('Shutter',destination,updated.ev,photo.backend,photo.files.length,photo.observation?.title||'')
   assert(photo.files.length===2,'preset DNG')
   await call('lumen_job',{id:photo.id,action:'release'})
   await call('lumen_open',{destination:'return'})
 }
 assert(document.getElementById('screen')===finder,'lost viewfinder')
}
async function readFile(file){
 const parts=[]
 let offset=0
 while(offset<file.bytes){
   const chunk=await call('lumen_media',{action:'read',fileId:file.id,offset})
   parts.push(Uint8Array.from(atob(chunk.base64),c=>c.charCodeAt(0)))
   offset=chunk.nextOffset
 }
 return new Blob(parts,{type:file.mime})
}
async function table(){
 const inspect=async()=> (await call('lumen_inspect')).camera
 let first=await inspect()
 if(first.id!=='lab'){
   await call('lumen_open',{destination:'lab',seed:8322})
   document.getElementById('editInstrument').click()
 }
 const editor=()=>{
   const root=document.getElementById('experiment')?.shadowRoot
   return root?.querySelector('#r-bounces')?root:null
 }
 for(let i=0;i<100&&!editor();i++)await settle()
 const tools=editor()
 assert(tools,'Missing lab controls')
 const ink=tools.querySelector('#ink')
 assert(ink.width>300&&ink.height>200,'invisible experiment controls')
 tools.querySelector('#challenges').click()
 await settle()
 assert(tools.querySelector('#modal').open,'Missing puzzles')
 tools.querySelector('#modal').close()
 tools.querySelector('[data-mode="beam"]').click()
 tools.querySelector('[data-color="3"]').click()
 await settle()
 tools.querySelector('#camera').click()
 await settle()
 const base=await inspect()
 proof('Light table',base.id,base.time,base.forward)
 assert(base.id==='lab'&&base.forward[1]===-1,'Camera handoff')
 const photo=async gallery=>{
   const job=await call('lumen_photo',{...image,format:'png',gallery,raw:true})
   assert(job.status==='done','lab exposure '+job.error)
   const data=new Uint8Array(await (await readFile(job.files[0])).arrayBuffer())
   proof('Light table',job.backend,job.files[0].bytes,job.files[1].bytes)
   await call('lumen_job',{id:job.id,action:'release'})
   return data
 }
 const a=await photo(true)
 await call('lumen_edit',{action:'add',shape:'Sphere',material:'Crystal',radius:.118,x:0,y:.119,z:0})
 const c=await photo(false)
 assert(c.length!==a.length,'glass did not enter the frame')
 await call('lumen_open',{destination:'glass'})
 document.getElementById('last').click()
 await settle()
 document.getElementById('reopen').click()
 for(let i=0;i<240;i++){
   await settle()
   const x=await call('lumen_inspect',{detail:'camera'})
   if(!x.busy&&x.camera.id==='lab')break
 }
 const b=await photo(false)
 assert(b.length===a.length&&b.every((x,i)=>x===a[i]),'Gallery changed the experiment')
 const {camera}=await call('lumen_pick',{action:'track',x:.415,y:.55})
 for(const field of [1e-3,12e-6,5e-19,camera.field]){
   const {camera:next}=await call('lumen_camera',{field})
   assert(next.site.id===camera.site.id&&Math.abs(next.field/field-1)<1e-9,'moving instrument')
   const sample=await call('lumen_preview',image)
   proof('Instrument',field,next.site.id,sample.backend,sample.luminance.mean)
 }
}
async function mountedGallery(){
 const inspect=async()=> (await call('lumen_inspect')).camera
 const read=async gallery=>{
   const job=await call('lumen_photo',{...image,format:'png',raw:true,gallery})
   assert(job.status==='done','gallery exposure '+job.error)
   const raster=await createImageBitmap(await readFile(job.files[0]))
   const canvas=new OffscreenCanvas(raster.width,raster.height)
   const ctx=canvas.getContext('2d')
   ctx.drawImage(raster,0,0)
   raster.close()
   await call('lumen_job',{id:job.id,action:'release'})
   return ctx.getImageData(0,0,canvas.width,canvas.height).data
 }
 const first=await inspect()
 assert(first.id==='slide8','expected a v26 wing link')
 await call('lumen_camera',{lampAngle:154,time:1.2,na:.45,offset:3})
 const before=await inspect()
 const a=await read(true)
 await call('lumen_open',{destination:'return'})
 await call('lumen_open',{destination:'glass'})
 document.getElementById('last').click()
 await settle()
 document.getElementById('reopen').click()
 for(let i=0;i<120&&!document.getElementById('matter');i++)await settle()
 await settle()
 const after=await inspect()
 const b=await read(false)
 const error=b.reduce((worst,x,i)=>Math.max(worst,Math.abs(x-a[i])),0)
 proof('Gallery',before.site?.id,after.site?.id,before.position,after.position,error)
 assert(first.position.some((x,i)=>before.position[i]!==x),'fixed objective position')
 assert(after.position.every((x,i)=>x===before.position[i])&&before.site.id===after.site.id,'lost wing pose')
 assert(error===0,'Gallery changed the wing exposure')
 const q=await call('lumen_pick',{x:.44,y:.51})
 const t=await call('lumen_pick',{x:.44,y:.51,action:'track'})
 assert(q.hit.site.id===t.camera.site.id&&q.hit.site.id!==before.site.id,'lost off-axis UV')
 for(const field of [.009,.032,.26,t.camera.field]){
   const {camera}=await call('lumen_camera',{field})
   assert(camera.site.id===t.camera.site.id&&Math.abs(camera.field/field-1)<1e-9,'mounted camera stopped')
   const photo=await call('lumen_preview',image)
   proof('Pullback',field,camera.focus,camera.position,photo.backend,photo.luminance.mean)
 }
 assert(!document.getElementById('matter').querySelector('#flow').hidden,'missing wing clock')
 const surface=document.getElementById('matter').querySelector('.scopeField')
 surface.dispatchEvent(new WheelEvent('wheel',{deltaY:1000,bubbles:true,cancelable:true}))
 const wide=await inspect()
 assert(Math.abs(wide.field/(t.camera.field*256)-1)<1e-9,'wheel residual lost')
 surface.dispatchEvent(new WheelEvent('wheel',{deltaY:-1000,bubbles:true,cancelable:true}))
 const returned=await inspect()
 assert(Math.abs(returned.field/t.camera.field-1)<1e-9&&returned.site.id===wide.site.id,'wheel round trip lost site')
}
async function coreLock(){
 for(const source of ['maple','seattle','slide8']){
   if(source==='slide8')await call('lumen_open',{destination:source,seed:8322})
   else for(const {name,arguments:p} of takes[source].slice(0,3))await call(name,p)
   await call('lumen_camera',{field:32e-9})
   const point={x:.564,y:.493,aspect:16/9}
   const {camera:a}=await call('lumen_pick',{...point,action:'track'})
   assert(a.site.coreDistance>0,'No separation from model core')
   const before=await call('lumen_preview',image)
   const {camera:outside}=await call('lumen_camera',{field:6.5e-16})
   assert(outside.site.id===a.site.id&&outside.site.title!=='Quarks and gluons','Incorrect model label')
   const fail=await window.lumenMCP.callTool('lumen_pick',{...point,action:'core'})
   assert(!fail.ok&&/widen/i.test(fail.error),'Invisible target '+fail.error)
   await call('lumen_camera',{field:32e-9})
   const {camera:b}=await call('lumen_pick',{...point,action:'core'})
   const after=await call('lumen_preview',image)
   const error=Math.abs(before.luminance.mean-after.luminance.mean)
   assert(b.site.id===a.site.core&&b.site.coreDistance===0,'Different model core')
   assert(error<.002,'Reframed during atom lock')
   proof('Core',source,b.site.id,error,after.backend)
   const {camera:inside}=await call('lumen_camera',{field:6.5e-16})
   assert(inside.site.id===a.site.core&&inside.site.title==='Quarks and gluons','Incorrect core label')
   const job=await call('lumen_photo',{...image,format:'png',raw:true,gallery:false})
   assert(job.status==='done','capture failed '+job.error)
   for(const file of job.files){
     const text=await (await readFile(file)).text()
     for(const field of [inside.site.id,inside.site.title,'Deep inelastic scattering',inside.site.material])assert(text.includes(field),'no '+field)
     assert(!text.includes('Illustrative model'),'a probe called a drawing')
   }
   await call('lumen_job',{id:job.id,action:'release'})
 }
}
// Each file says what formed its picture: the probe, or the drawing that the
// Model switch puts in its place.
async function metadata(){
 const [open,pose,site]=takes.maple
 for(const {name,arguments:p} of [open,pose,site])await call(name,p)
 for(const [view,formed] of [['probe','Deep inelastic scattering'],['model','Illustrative model']])for(const format of ['jpeg','png','webm','mp4']){
   const {camera}=await call('lumen_camera',{field:6.5e-16,view})
   const id=camera.site.id
   const video=['webm','mp4'].includes(format)
   const job=video?await call('lumen_video',{...image,format,wait:true,duration:.5,fps:10,speed:0,keyframes:[{at:.5,field:.0001}]}):
     await call('lumen_photo',{...image,format,raw:true,gallery:false})
   assert(job.status==='done','capture failed '+job.error)
   for(const file of job.files){
     const blob=await readFile(file)
     const content=await blob.text()
     assert(content.includes(id)&&content.includes(formed)&&content.includes('6.5e-16'),'missing site, scale or '+view+' in '+file.mime)
     assert(content.includes('Illustrative model')===(view==='model'),'wrong view in '+file.mime)
     assert(!content.includes('latitude')&&!content.includes('longitude')&&!content.includes('47.60777'),'private position in file')
     if(video)assert(content.includes('0.0001')&&content.includes('Cellulose'),'incomplete scale history')
     if(blob.type==='image/jpeg'||blob.type==='image/png'){
       const decoded=await createImageBitmap(blob)
       assert(decoded.width===image.width&&decoded.height===image.height,'metadata damaged raster')
       decoded.close()
     }
     proof('Formed by',formed,file.mime,file.bytes,id)
   }
   await call('lumen_job',{id:job.id,action:'release'})
 }
}
// No prior pick. The track event runs on the moving district in the
// offline shutter. The live camera must stay parked in its original orbit.
async function acquireMoving(){
 const {arguments:{yaw,pitch,position:eye,lens,focus,...conditions}}=takes.seattle[1]
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const {camera}=await call('lumen_camera',{lat,lon,altitude:13500000,yaw:0,...conditions})
 assert(camera.time===0&&camera.hour===17.25&&camera.date==='2026-06-14'&&camera.wind===.46,'world settings')
 const position=[-159.76608582779863,1.000384265893292,-214.11084258825184]
 const keyframes=[
   {at:0,altitude:13500000,yaw:0},
   {at:1,altitude:350,yaw},
   {at:2,altitude:1.62,yaw,lens:32,pitch:0,focus:4},
   {at:3,position:[position[0]+1,1.42,position[2]-.5],lens:50,pitch:-15,focus:1.4},
   {at:4,position,lens:200,pitch:0,focus:.24,track:{x:254/640,y:174/360}},
   {at:5,field:3e-6},{at:6,field:5e-19},
   {at:7,field:.04257450709454915},{at:7.9,field:27e6,lens:18,pitch:-90}
 ]
 const job=await call('lumen_video',{...image,format:'mp4',fps:10,duration:8,speed:.1,easing:'linear',keyframes,wait:true})
 const id='1646931367/20/310141/76363/0'
 proof('Mixed',job.backend,job.status,job.observation?.id,job.error||'',job.seconds)
 assert(job.status==='done'&&job.frames===80&&job.observation?.id===id,'different moving panel')
 const shot=await readFile(job.files[0])
 const metadata=await shot.text()
 assert(metadata.includes(id)&&metadata.includes('5e-19')&&metadata.includes('Deep inelastic scattering'),'film lost moving patch')
 await call('lumen_job',{id:job.id,action:'release'})
 const after=(await call('lumen_inspect',{detail:'camera'})).camera
 assert(camera.altitude===after.altitude&&after.id==='earth','offline track moved live camera')
}
async function queuedFlight(){
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 const height=390
 const manual={yaw:30,pitch:-62,lens:40,focus:30}
 await call('lumen_camera',{lat,lon,altitude:height,...manual})
 const wheel=(finder,deltaY)=>{
   const box=finder.getBoundingClientRect()
   finder.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY,
     clientX:box.left+box.width*.36,clientY:box.top+box.height*.52}))
 }
 const surface=document.querySelector('.efField')
 const travel=[-90,-78,-134,50,-19,-180,4]
 for(const delta of travel)wheel(surface,delta)
 const limit=performance.now()+12000
 while(document.querySelector('.efField')&&performance.now()<limit)await settle()
 const scale=Math.log(13500/.04)*.00025
 const read=async()=> (await call('lumen_inspect',{detail:'camera'})).camera
 const target=height*Math.exp(scale*travel.reduce((p,x)=>p+x,0))
 const landed=await read()
 proof('Rapid descent',landed.id,target,landed.altitude)
 assert(Math.abs(landed.altitude/target-1)<1e-9,'missed input on landing')
 for(const key in manual)assert(landed[key]===manual[key],'lost '+key)
 const finder=document.querySelector('#screen')
 for(const delta of travel.toReversed())wheel(finder,-delta)
 await settle()
 const back=await read()
 proof('Reverse',back.altitude)
 assert(Math.abs(back.altitude-height)<1e-6,'reverse did not undo descent')
}
// Desktop browser simulation of two touch contacts. Synthetic pointer
// IDs are not registered by the OS, so route capture explicitly here.
async function tapWing(){
 const [open,pose]=takes.seattle
 const finder=document.getElementById('screen')
 const read=async()=> (await call('lumen_inspect',{detail:'camera'})).camera
 const prepare=async()=>{
   await call(open.name,open.arguments)
   const {camera}=await call(pose.name,pose.arguments)
   await settle()
   return camera
 }
 finder.setPointerCapture=()=>{}
 try{
   for(const pointerType of ['touch','mouse']){
     const before=await prepare()
     const box=finder.getBoundingClientRect(),w=finder.clientWidth,h=finder.clientHeight
     const side=Math.max(w,h),pixels=Math.max(side,1.5*Math.min(w,h))
     const x=Math.round(w/2-66*pixels/640),y=Math.round(h/2-6*pixels/640)
     const point={x:x/w,y:y/h}
     const ref=await call('lumen_pick',{action:'track',...point})
     assert(ref.camera.site.material==='Chitin','expected a resolved wing')
     await prepare()
     for(const kind of ['down','up'])finder.dispatchEvent(new PointerEvent('pointer'+kind,
       {clientX:box.left+x,clientY:box.top+y,pointerType,button:0,buttons:kind==='up'?0:1,
        pointerId:122,bubbles:true,cancelable:true}))
     const limit=performance.now()+10000
     let after
     do{
       await settle()
       after=await read()
     }while(!after.site&&after.id===before.id&&performance.now()<limit)
     proof('Tap',pointerType,x,y,after.id,after.site?.id,after.field,ref.camera.site.id)
     assert(after.id===before.id,'tap navigated away from the district')
     assert(after.site?.id===ref.camera.site.id,'tap discarded the off-centre surface')
     assert(before.position.every((v,i)=>v===after.position[i])&&after.lens===before.lens,'tap moved the camera')
     assert(Math.hypot(after.frameX*side+w/2-x,after.frameY*side-h/2+y)<=1,'tap changed framing')
     const roll=count=>{
       for(let n=0;n<Math.abs(count);n++)finder.dispatchEvent(new WheelEvent('wheel',
         {clientX:box.left+x,clientY:box.top+y,deltaY:-Math.sign(count)*120,bubbles:true,cancelable:true}))
     }
     for(const count of [19,41,-49,-11]){
       roll(count)
       await settle()
       const next=await read()
       assert(next.site?.id===after.site.id,'wheel lost the original wing')
       assert(Math.abs(next.field/(after.field*Math.exp(-count*120*.0038))-1)<1e-9,'wheel lost a stop')
       after=next
     }
     assert(Math.abs(after.field/ref.camera.field-1)<1e-9,'wheel did not return')
   }
 }finally{delete finder.setPointerCapture}
}
async function touchFlight(){
 const {pins}=await call('lumen_open',{destination:'earth',seed:8322})
 const {lat,lon}=pins.find(p=>p.city==='seattle')
 await call('lumen_camera',{lat,lon,altitude:405,yaw:19,pitch:-72,lens:35,focus:30})
 const field=document.querySelector('.efField'),finder=document.querySelector('#screen')
 const rect=finder.getBoundingClientRect()
 const read=async()=> (await call('lumen_inspect',{detail:'camera'})).camera
 const point=(el,kind,id,x)=>el.dispatchEvent(new PointerEvent('pointer'+kind,{bubbles:true,cancelable:true,
   clientX:rect.left+20+x,clientY:rect.top+rect.height*.4,pointerId:id,button:0,buttons:kind==='up'?0:1,pointerType:'touch'}))
 const end=el=>{point(el,'up',102,50);point(el,'up',101,0)}
 const begin=el=>{point(el,'down',101,0);point(el,'down',102,50)}
 const stretch=(el,x)=>point(el,'move',102,x)
 try{
   for(const target of [field,finder])target.setPointerCapture=()=>{}
   begin(field)
   for(const dx of [70,125,200,150])stretch(field,dx)
   const limit=performance.now()+12000
   while(document.querySelector('.efField')&&performance.now()<limit)await settle()
   stretch(finder,250)
   stretch(finder,120)
   end(finder)
   await settle()
   const arrived=await read()
   proof('Pinch',arrived.id,arrived.altitude)
   assert(Math.abs(405*50/120-arrived.altitude)<1e-6,'touch dropped during chart load')
   await call('lumen_open',takes.maple[0].arguments)
   await call('lumen_camera',takes.maple[1].arguments)
   const {camera}=await call('lumen_pick',takes.maple[2].arguments)
   const site=camera.site.id
   for(const field of [.006,.00015,.00003,4e-8,9e-15]){
     await call('lumen_camera',{field})
     begin(finder);stretch(finder,200);end(finder)
     const tight=await read()
     assert(Math.abs(tight.field*4/field-1)<1e-9&&site===tight.site.id,'pinch lost site')
     begin(finder);stretch(finder,12.5);end(finder)
     const back=await read()
     proof('Touch',tight.field,back.field,back.site.id)
     assert(Math.abs(back.field/field-1)<1e-9&&back.site.id===site,'reverse changed address')
   }
 }finally{
   for(const target of [field,finder])delete target.setPointerCapture
 }
}
async function scaleFilm(){
 const wait=async check=>{
   const until=performance.now()+120000
   while(!check()){
     if(performance.now()>until)throw Error('Waiting for '+String(check))
     await settle()
   }
 }
 const setup=checkParams.get('subject')
 if(setup==='slide'){
   await call('lumen_open',{destination:'slide6',seed:8322})
   await call('lumen_camera',{field:3.1e-10})
 }else if(setup==='glass'||setup==='sequences'){
   await call('lumen_open',{destination:'glass',seed:8322})
 }else{
   await call('lumen_open',takes.maple[0].arguments)
   await call('lumen_camera',takes.maple[1].arguments)
   await call('lumen_pick',takes.maple[2].arguments)
 }
 const before=await call('lumen_inspect'),{camera,scaleStops}=before
 assert(scaleStops.includes('quarks')&&scaleStops.includes('limit'),'Missing scale stops')
 const ui=checkParams.has('ui')||!setup
 const video={width:128,height:72,samples:1,fps:12,duration:1,format:'mp4'}
 if(ui){
   const $=q=>document.querySelector(q)
   if(setup==='slide')$('#scopeFilm').click()
   else if(setup==='glass')document.body.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'f'}))
   else if(setup==='sequences'){
     $('#sequences').click()
     await wait(()=>$('#sqScale'))
     $('#sqScale').click()
   }else $('#surfaceFilm').click()
   await wait(()=>$('#scaleFilm [name=format]')?.value&&!$('#scaleFilm [type=submit]').disabled)
   const box=$('#scaleFilm')
   const preview=box.querySelector('.sfScreen canvas')
   const {data}=preview.getContext('2d').getImageData(0,0,preview.width,preview.height)
   assert(data.some((v,i)=>i%4!==3&&v>3),'Blank film selection preview')
   const f=box.querySelector('form').elements
   proof('Scale film',f.from.value,f.to.value,box.offsetWidth,box.offsetHeight)
   if(checkParams.has('ui')){
     $('#integration-result').hidden=true
     return
   }
   f.from.value='macro';f.to.value='limit';f.roundTrip.checked=true;f.seconds.value=1
   f.seconds.dispatchEvent(new Event('input',{bubbles:true}))
   box.querySelector('[type=submit]').click()
   await wait(()=>box.querySelector('.sfCancel').hidden)
   const movie=box.querySelector('video')
   assert(!movie.hidden,box.querySelector('.sfStatus').textContent)
   await wait(()=>movie.readyState>=2)
   assert(Math.abs(movie.duration-1)<.003&&movie.videoWidth===480,'Invalid film')
   proof('UI decoded',movie.videoWidth,movie.videoHeight,movie.duration)
   box.close()
   await wait(()=>!$('#scaleFilm'))
 }
 if(!checkParams.has('ui')){
   const scale={from:setup==='slide'?'current':setup==='earth'?'earth':'camera',to:'limit',
     ...setup==='earth'?{loop:true}:{roundTrip:true}}
   await record('preset',{...video,scale})
   const after=(await call('lumen_inspect')).camera
   assert(after.site?.id===camera.site?.id&&after.field===camera.field,'Film changed the selection')
   proof('Lock',camera.site?.id,camera.field)
 }
}
async function wideFlight(){
 const finder=document.querySelector('#screen')
 await call('lumen_open',{destination:'seattle',seed:8322})
 const {camera:start}=await call('lumen_camera',{position:[-160,1.62,-214],optic:'zoom',lens:6,focus:1.4})
 const box=finder.getBoundingClientRect()
 const read=async()=> (await call('lumen_inspect',{detail:'camera'})).camera
 const wheel=deltaY=>finder.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY,
   clientX:box.left+box.width*.43,clientY:box.top+box.height*.41}))
 const step=120*Math.log(13500/.04)*.00025
 for(let i=1;i<=18;i++)wheel(120)
 await settle()
 const high=await read()
 proof('6 mm ascent',start.id,start.altitude,high.altitude,start.altitude*Math.exp(step*18))
 assert(high.altitude>350&&Math.abs(high.altitude/(start.altitude*Math.exp(step*18))-1)<1e-8,'wide stop blocked the wheel')
 for(let i=1;i<=18;i++)wheel(-120)
 await settle()
 const landed=await read()
 for(const k of ['altitude','lens','focus','pitch','yaw'])
   assert(Math.abs(landed[k]-start[k])<1e-8,'landing changed '+k)
 const point=(type,id,x)=>finder.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,cancelable:true,
   clientX:box.left+70+x,clientY:box.top+90,pointerId:id,button:0,buttons:type==='up'?0:1,pointerType:'touch'}))
 try{
   finder.setPointerCapture=()=>{}
   point('down',101,0);point('down',102,80);point('move',102,40)
   await settle()
   const airborne=await read()
   proof('Touch takeoff',airborne.altitude)
   assert(Math.abs(airborne.altitude/start.altitude-2)<1e-8,'touch takeoff lost distance')
   point('move',102,80);point('up',102,80);point('up',101,0)
   await settle()
   const ground=await read()
   assert(ground.id===start.id&&Math.abs(ground.altitude/start.altitude-1)<1e-8&&ground.lens===6,'touch did not land')
 }finally{delete finder.setPointerCapture}
}
async function manualFlight(){
 const finder=document.querySelector('#screen')
 for(const destination of ['seattle','grove','canyon']){
   await call('lumen_open',{destination,seed:8322})
   const base={altitude:321,yaw:-61}
   const {camera:start}=await call('lumen_camera',base)
   const box=finder.getBoundingClientRect()
   const wheel=dy=>finder.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,
       deltaY:dy,clientX:box.left+box.width*.42,clientY:box.top+box.height*.48,shiftKey:true}))
   const step=async dy=>{
     wheel(dy)
     await settle()
     assert(!document.querySelector('#earthFlight'),'ascending replaced the controller')
     const {camera}=await call('lumen_inspect',{detail:'camera'})
     assert(camera.id===start.id&&camera.seed===start.seed,'world changed on ascent')
     return camera
   }
   const upper=await step(120)
   assert(upper.altitude>350,'flight clipped')
   const lower=await step(-120)
   proof('Turn',destination,start.altitude,upper.altitude,lower.altitude)
   assert(Math.abs(lower.altitude-base.altitude)<1e-6,'reverse wheel lost distance')
   for(const altitude of [680,4200,35000,13500000,4200,680]){
     const {camera}=await call('lumen_camera',{altitude})
     assert(Math.abs(camera.altitude/altitude-1)<1e-9,'flight height')
     const {backend,luminance}=await call('lumen_preview',image)
     proof(destination,altitude,backend,luminance.mean.toFixed(4))
     assert(luminance.mean>0&&luminance.mean<1,'empty exposure')
   }
   const {camera:lock}=await call('lumen_pick',{x:.53,y:.51,action:'track'})
   for(const field of [.012,1e-6,5e-19,lock.field]){
     const {camera}=await call('lumen_camera',{field})
     assert(camera.site.id===lock.site.id&&Math.abs(camera.field/field-1)<1e-9,'aerial identity')
   }
 }
}
// The browser requires these checks in a top-level tab. Give each case a
// fresh application and worker pool. The reload case alone revisits its tab.
// ?test=release&report downloads a report, never the original captures.
const suiteKey='lumen.tests.browser.v1'
function releaseCase(index,run){
 const row=run.plan[index]
 const url=new URL(location.href)
 url.hash=''
 url.search=new URLSearchParams({test:row.test,release:index}).toString()
 // A mounted slide has no parent. The v26 living wing link carries both
 // its exact seed and the path to the pollinator on the Seattle waterfront.
 if(row.test==='mounted')url.search+='&slide=8&seed=8830480&lineage='+
   'WzEsODMyMixbWzEsNDA3MDQ1MTIwMiwwLCIwIiwiMCIsIjAiXSxbMiwzMjg2MjkxMTgwLDAsIi0xNjAiLCIxIiwiLTIxNCJd'+
   'LFszLDMxNjQ1NjE4MzcsMCwiMCIsIjAiLCIwIl0sWzQsMjEyNDYzMDkxMCwwLCIwIiwiMCIsIjAiXV0sIjIwMjYtMDYtMTQiLDE3LjI1LDAsMC4yMiwwLjEzLDAuNDZd'
 if(row.test==='refine')url.search+='&compact'
 if(row.cpu)url.search+='&cpu'
 else if(run.requireGpu)url.search+='&requireGpu'
 sessionStorage.setItem(suiteKey,JSON.stringify(run))
 location.replace(url.href)
}
function startRelease(){
 const browserCases='cold-orbit refine integration bridge water regions origin reload mounted setups metadata angle turn earth low flight wide queued touch pin tap actors moving gate offaxis core reanchor table window scaleFilm film'.split(' ')
 const fallback='cold-orbit refine integration bridge water touch tap gate mounted core reanchor metadata scaleFilm film'.split(' ')
 const plan=[...browserCases.map(test=>({test,cpu:false})),...fallback.map(test=>({test,cpu:true}))]
 const run={schema:'LumenTrace/browser/1',plan,save:checkParams.has('report'),
   requireGpu:checkParams.has('requireGpu'),revision:checkParams.get('rev'),started:new Date().toISOString(),results:[]}
 releaseCase(0,run)
}
function suiteStep(){
 if(!checkParams.has('release'))return
 const run=JSON.parse(sessionStorage.getItem(suiteKey))
 const i=Number(checkParams.get('release')),row=run?.plan[i]
 if(!row||row.test!==checkParams.get('test')||row.cpu!==checkParams.has('cpu')||run.results.length!==i)
   throw Error('Start the browser suite at ?test=release')
 proof('Case',i+1,'/',run.plan.length,row.test,row.cpu?'CPU':'default')
 let done=false
 const finish=error=>{
   if(done)return
   done=true
   clearTimeout(watchdog)
   const log=[...checks.children].map(c=>c.textContent.replaceAll(/file:\/\/\/[^ )]+\//g,''))
   const passed=!error&&!log.some(s=>/^(WORKER ERROR|ERROR|error |FAIL)/.test(s))
   run.results.push({...row,passed,backends:[...backends],reasons:[...reasons],ms:Math.round(performance.now()),log,...error&&{error}})
   if(i+1<run.plan.length){releaseCase(i+1,run);return}
   sessionStorage.removeItem(suiteKey)
   const failures=run.results.filter(r=>!r.passed)
   run.finished=new Date().toISOString()
   const data=new Blob([JSON.stringify(run)],{type:'application/json'})
   if(run.save){
     const link=document.createElement('a')
     link.href=URL.createObjectURL(data)
     link.download='lumen-browser.json'
     link.click()
   }
   proof('Release checks',run.results.length,'failed',failures.length,...failures.map(f=>f.test+(f.cpu?'-cpu':'')),'bytes',data.size)
   checks.scrollTop=checks.scrollHeight
 }
 const watchdog=setTimeout(()=>finish('timeout'),240000)
 return finish
}
const finishSuite=suiteStep()
try{
 const state=await call('lumen_inspect')
 proof('Ready',state.camera.id,state.videoFormats.join(','),state.viewfinder.width,state.viewfinder.height)
 const test=checkParams.get('test')
 const run={
   regions:localJourney,low:lowOrbit,integration,scaleFilm,bridge,water,table,mounted:mountedGallery,core:coreLock,metadata,
   moving:acquireMoving,queued:queuedFlight,tap:tapWing,touch:touchFlight,wide:wideFlight,flight:manualFlight,
   'cold-orbit':lateOrbitStyle,pin:globePick,reload:()=>reloadCheck(state),origin:setupOrigin,
   turn:flightAngle,angle:angleDeck,earth,reanchor,gate:objectiveGate,offaxis:offAxis,
   window:glassWindow,actors:movingTraffic,setups,'full-refine':fullControl,
   async refine(){
     if(checkParams.has('compact')){
       Object.assign(document.getElementById('view').style,{width:'344px',height:'193px',flex:'none'})
       await settle()
     }
     await fullControl()
     await pointControl()
   },
   async 'refine-picker'(){
     await call('lumen_open',{destination:checkParams.get('subject')||'glass',seed:8322})
     await settle()
     document.getElementById('integration-result').hidden=true
     document.getElementById('quality').click()
     if(!checkParams.has('panel'))document.getElementById('chooseRefine').click()
   },
   async hud(){
     await call('lumen_open',{destination:'earth',seed:8322})
     await settle()
     document.getElementById('integration-result').hidden=true
   },
   async waterfront(){
     for(const step of takes.waterfront){
       if(step.name==='lumen_video')await record('waterfront',step.arguments)
       else await call(step.name,step.arguments)
     }
   },
   async film(){await replay('maple');await replay('seattle')},
   maple:()=>replay('maple'),seattle:()=>replay('seattle')
 }
 if(test==='release')startRelease()
 else{
   assert(Object.hasOwn(run,test),'Unknown browser check '+test)
   await run[test]()
   if(finishSuite||checkParams.has('requireGpu')){
     // Picking and pure UI tests also need an actual trace in their last
     // composition. Merely finding navigator.gpu says nothing about it.
     if(!backends.size)await call('lumen_preview',{width:64,height:36,samples:1,bounces:3})
     const {rendering}=await call('lumen_inspect',{detail:'camera'})
     assert(rendering?.adapter&&rendering.backend,'viewfinder backend not reported')
     proof('Viewfinder',rendering.backend,rendering.adapter,rendering.resolution,rendering.output,rendering.fallback)
     const expected=checkParams.has('cpu')?'WASM':checkParams.has('requireGpu')?'WebGPU':null
     if(expected)assert(backends.size===1&&backends.has(expected),'Expected '+expected+', used '+[...backends]+' '+[...reasons])
   }
   proof('PASS',Math.round(performance.now()),'ms')
   finishSuite?.()
 }
}catch(e){
 proof('FAIL',e.stack||e.message)
 finishSuite?.(e.message)
}
