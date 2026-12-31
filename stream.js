import {districtViews,districtMap} from './district-views.js?v=a24778a34563'
import {settled} from './made-static.js?v=a24778a34563'
import {trafficJob,trafficState,acceptTraffic,helpWith,handOver} from './traffic-time.js?v=a24778a34563'
import {dressing} from './actors.js?v=a24778a34563'
import {geometrySide} from './spatial.js?v=a24778a34563'
import {shiftEdits} from './world-edits.js?v=a24778a34563'
import {heightAt,groundsAt} from './ground.js?v=a24778a34563'
import {terrainWeight,ceiling} from './earth-flight.js?v=a24778a34563'
import {district} from './district.js?v=a24778a34563'
import {places,attach,street,detailView,geometryID,sample,trafficAt} from './streets.js?v=a24778a34563'
import {shifted} from './relief.js?v=a24778a34563'
import {sunlight,spots} from './mapdata.js?v=a24778a34563'
import {overlooks} from './overlooks.js?v=a24778a34563'
import {fields,frameField} from './field.js?v=a24778a34563'
import {grove,groveSpot} from './journey.js?v=a24778a34563'
import {landAround,surveyWithin} from './earth-survey.js?v=a24778a34563'
import {seePin} from './surroundings.js?v=a24778a34563'
import {outlook} from './arrive.js?v=a24778a34563'
import {deviceProfile,generous} from './device.js?v=a24778a34563'
import {mapOf,mapSoon,yearOf,NOW} from './years.js?v=a24778a34563'

const pending=new Map(),prepared=new WeakMap(),queue=new WeakMap()
let worker,seq=0,local=typeof Worker==='undefined'
// A map does not change once it is made. It goes to the worker with its first
// job and stays there, with all that the worker has found out about it. If the
// worker has dropped it for others it asks, and the map goes there again.
const numbers=new WeakMap(),sent=new Set()
let maps=0
function post(id,job){
 const {g:own,later,...rest}=job,g=own?.today??own
 if(!g){
   worker.postMessage({id,job:later?{...rest,awaits:true}:rest})
   later?.then(colour=>worker?.postMessage({id,colour}))
   return
 }
 // The worker makes a map of another year itself, from the map of today.
 if(!numbers.has(g))numbers.set(g,++maps)
 const map=numbers.get(g)
 worker.postMessage({id,job:{...rest,map,...!sent.has(map)&&{g}}})
 sent.add(map)
}
export const plantWorkersAvailable=()=>!local
export const requestPlant=recipe=>run({kind:'plant',recipe})
function run(job){
 if(!worker&&!local){
   try{
     worker=new Worker('./district-worker.js?v=a24778a34563',{type:'module'})
     worker.onmessage=({data:{id,value,error,missing}})=>{
       const entry=pending.get(id)
       if(missing!==undefined)sent.delete(missing)
       if(!entry)return
       if(missing!==undefined&&!error){
         try{post(id,entry.job)}catch(e){pending.delete(id);entry.reject(e)}
         return
       }
       pending.delete(id)
       if(error)entry.reject(Error(error))
       else entry.resolve(value)
     }
     worker.onerror=()=>{
       local=true;worker.terminate();worker=null
       // Steps of the traffic are no help if they are not made beside the pictures.
       for(const entry of pending.values())entry.resolve(entry.job.kind==='traffic'?null:district(entry.job))
       pending.clear()
     }
   }catch{local=true}
 }
 if(local)return district(job)
 return new Promise((resolve,reject)=>{
   const id=++seq
   pending.set(id,{resolve,reject,job})
   try{post(id,job)}catch(e){pending.delete(id);reject(e)}
 })
}
// Whoever plays a street has its next steps made here.
if(!local)helpWith(async(s,map,job)=>!local&&mapOf(s)===map?run({kind:'traffic',scene:recipe(s),view:detailView(s),g:map,...job}):null)
// The chart and ground camera join the same flight. Retain only a few
// successful extracts in memory. Failed requests can be retried immediately.
const pins=new Map(),terrain=new Map()
function shared(cache,key,job){
 if(cache.has(key)){
   const request=cache.get(key)
   cache.delete(key);cache.set(key,request)
   return request
 }
 if(job.kind==='map'&&globalThis.navigator?.onLine===false)return Promise.reject(Error('Offline'))
 const request=run(job)
 cache.set(key,request)
 request.catch(()=>{if(cache.get(key)===request)cache.delete(key)})
 if(cache.size>5)cache.delete(cache.keys().next().value)
 return request
}
export function resolvePin(lat,lon){
 // Whoever comes here by a link is faster than the map of the globe, which knows how dry and
 // how green the land is. The worker gets that later, and looks for the streets meanwhile.
 const country=landAround(lat,lon),later=country?null:surveyWithin(5000).then(()=>landAround(lat,lon)?.colour)
 const map=shared(pins,lat+','+lon,{kind:'map',lat,lon,relief:true,colour:country?.colour,...later&&{later}})
 // Streets first. Then what a satellite saw of the ground around them.
 map.then(()=>{if(generous())seePin(lat,lon,{finest:+deviceProfile().compact})},()=>{})
 return map
}
// A private Gallery replay may use an existing map, but must never
// disclose a stored location to a tile provider on a cache miss.
export function cachedPin(lat,lon){
 return pins.get(lat+','+lon)
}
export async function resolveTerrain(home,seed){
 // The map of the globe is on its way when a link leads here directly.
 await surveyWithin(3500)
 const country=landAround(home.lat,home.lon),key=[home.lat,home.lon,home.biome,seed,!!country].join(',')
 return shared(terrain,key,{kind:'synthetic',home,seed,country})
}
export {geometryID} from './streets.js?v=a24778a34563'
// A mesh belongs to a map, season and optical view. A shutter, pick and
// preview can join the same worker job. Retain no completed jobs here.
const underway=new WeakMap()
// All of a scene that decides what stands in a district.
function recipe(s){
 const {key,seed,region,signs,zone,date,ahead,field,overlook,spot,worldSeed,setupId,continuum}=s
 // Of what is made, the worker gets the list that has rested: that is what it builds in.
 return {type:6,key,seed,region,signs,zone,date,ahead,field,overlook,spot,worldSeed,setupId,...(s.made?.length&&{made:settled(s).records,lat:s.lat}),
   continuum:continuum?{root:continuum.root,path:continuum.path}:null}
}
// What the map says about the surface that a ray found, and how it is known.
// Only what the district is built of (-4) can be on the map. The sky, what
// somebody has put there and what moves can not.
export async function whatIs(s,hit){
 const g=s?.type===6?mapOf(s):null
 if(!(g?.version>=2)||hit?.[0]!==-4||hit.actor||hit.flight||hit.patch)return null
 return run({kind:'what',scene:recipe(s),view:detailView(s),g,
   hit:{point:Array.from(hit.slice(2,5)),normal:Array.from(hit.slice(6,9)),type:hit[5],instance:hit.instance}})
}
// How much of the place around the camera is mapped, and how much is not.
export async function placeOf(s){
 const g=s?.type===6?mapOf(s):null
 return g?.version>=2?run({kind:'place',scene:{date:s.date,ahead:s.ahead},g}):null
}
export function mesh(s,g,view=detailView(s),crowd=true){
 let jobs=underway.get(g)
 if(!jobs)underway.set(g,jobs=new Map())
 const id=geometryID(s)+'|'+view.key
 if(jobs.has(id))return jobs.get(id)
 const motion=local||!crowd?undefined:trafficJob(s,g)
 const job={kind:'mesh',motion,scene:recipe(s),view,g}
 const task=run(job).catch(error=>{
   if(local)throw error
   // A failed transfer can still be resolved locally from the captured
   // map and request. Never reread the current camera or fetch a tile.
   console.warn('Preparing district locally',error)
   return district(job)
 }).then(city=>districtViews.retain(g,acceptTraffic(g,motion,city))).finally(()=>jobs.delete(id))
 jobs.set(id,task)
 return task
}
function waitForMesh(task,signal){
 return new Promise((resolve,reject)=>{
   const stop=()=>reject(signal.reason)
   signal.addEventListener('abort',stop,{once:true})
   task.then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop))
 })
}
export async function resolveDistrict(s,city,signal,ground=null){
 if(s.type!==6||!s.key)return city
 signal.throwIfAborted()
 let view=detailView(s)
 const id=geometryID(s),own=ground?.city?.key===s.key?ground:null
 const map=own?.map??mapOf(s)
 const match=c=>c?.geometryID===id&&c.view?.key===view.key&&(!map||districtMap(c)===map)
 if(match(city))return city
 if(match(own?.city))return own.city
 if(!map)throw Error('The requested map is no longer resident.')
 const next=()=>districtViews.get(map,id,view)??waitForMesh(mesh(s,map,view),signal)
 let result=await next()
 // Only a city knows in which rooms one can be. Whoever turns out to stand in
 // one gets the city around that room, as after a walk to the same place.
 for(let i=0;i<2&&detailView(s).key!==view.key;i++){signal.throwIfAborted();view=detailView(s);result=await next()}
 signal.throwIfAborted()
 if(own){own.city=result;own.base=id}
 return result
}
// A prefetch carries the last coherent parent key across a tile edge.
// Only districtViews owns its optional buffers. Eviction must free them
// even if the prepared destination was never visited.
export function peekMesh(s){
 const map=mapOf(s),w=prepared.get(map)
 return w?.id===geometryID(s)?districtViews.get(map,w.id,w.view)??null:null
}
export function takeMesh(s){
 const g=mapOf(s),w=prepared.get(g)
 if(!w||w.id!==geometryID(s))return null
 prepared.delete(g)
 return districtViews.get(g,w.id,w.view)??null
}
// crowd: whether its people are worked out as well. Whoever walks there brings them.
export async function warm(s,today=places.get(s.key),crowd=true){
 const id=geometryID(s),view=detailView(s)
 // The worker makes the map of another year for itself. It need not wait for the page,
 // which makes its own between its pictures.
 if(!local&&today?.version>=2&&yearOf(s.date)!==NOW)run({kind:'year',scene:recipe(s),g:today}).catch(()=>{})
 const g=await mapSoon(today,s)
 if(!districtViews.get(g,id,view))await mesh(s,g,view,crowd)
 prepared.set(g,{id,view})
 return s
}
const keyFor=g=>g.synthetic?'pin-generated-'+[g.seed,g.lat,g.lon,g.biome,...g.relief?.country?['land']:[]].join('-'):g.field?[g.field,g.seed,g.ox,g.oz].join('/'):'pin-'+g.lat.toFixed(6)+'-'+g.lon.toFixed(6)+(g.relief?'-dem':'')+(g.noMap?'-remote':'')
export async function fieldDestination(field,seed,date,hour,ox=0,oz=0,spot){
 const spec=fields.find(f=>f.id===field)
 if(!spec)throw Error('Unknown landscape')
 const g=await run({kind:'field',field,seed,ox,oz})
 const key=keyFor(g)
 attach(key,g)
 const s=frameField(street(key,spec.name,date,hour??spec.hour,null,false),field)
 s.seed=g.seed;s.ox=ox;s.oz=oz
 // The valley and grove share a map but look in different directions.
 // Prepare the first district for the view in which it will be used.
 if(field==='alpine'&&groveSpot(spot))grove(s,spot)
 return warm(s,g)
}
export const overlookDestination=(id,date,hour)=>{
 const place=overlooks.find(p=>p.id===id)
 return pinDestination(place.lat,place.lon,date,hour??place.hour,false,true,place)
}
export async function pinDestination(...args){
 return warm(await pinCamera(...args))
}
// A map comes from the worker in one piece, and then the first camera is sought in it. Each
// is short, but one after the other in the same task they hold up a picture or two.
export const breath=()=>local?undefined:globalThis.scheduler?.yield?.()??new Promise(done=>setTimeout(done))
// Before the first picture of a town: who is in it, and their clothes, in short steps. The
// picture would work out the same, in one.
export async function peopled(s){
 const city=peekMesh(s)
 if(!city||local)return
 await breath()
 const all=trafficAt(s,city,trafficState(s))
 await breath()
 for(const _ of dressing(s,city,all,geometrySide))await breath()
}
// Flight still needs to apply the world seed, saved edits and aerial
// eye. Let it finish the pose before asking the mesh worker for a tree.
export async function pinCamera(lat,lon,date,hour,snap,relief,place){
 const g=await (relief&&!place?resolvePin(lat,lon):run({kind:'map',lat,lon,relief}))
 await breath()
 const key=keyFor(g)
 attach(key,g)
 const s=street(key,place?.name||'Map pin',date,hour,place?.yaw,snap)
 s.relief=relief
 await breath()
 if(place&&relief&&!snap)s.overlook=place.id
 if(g.wild||place){
   s.pitch=place?.pitch??.025;s.lens=place?.lens??28;s.focus=place?450:48;s.rain=.03;s.weather=.05
   if(place)s.target[1]=g.wild?heightAt(s.ground,s.target[0],s.target[2])+4:Math.max(32,s.target[1])
   s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 }
 return place?s:outlook(s,g)
}
export async function terrainDestination(...args){
 return warm(await terrainCamera(...args))
}
export async function terrainCamera(home,seed,date,hour){
 const g=await resolveTerrain(home,seed),key=keyFor(g)
 attach(key,g)
 const s=street(key,'Generated '+home.biome,date,hour,0,false)
 Object.assign(s,{home,seed,pitch:.025,lens:28,focus:12,wind:.45,people:0,traffic:0,signs:0,ox:0,oz:0})
 s.target=[0,1.62+heightAt(s.ground,0,0),0]
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
function rebase(s,g,key,dx,dz,tell){
 if(!s.field&&!s.home)s.tileOrigin??=[s.lat,s.lon]
 attach(key,g)
 function shift(target,weight){
   const [x,y,z]=target,[old,next]=groundsAt(s.ground,x,y,z,g.ground,x-dx,z-dz)
   target[0]-=dx;target[2]-=dz;target[1]+=(next-old)*(weight?terrainWeight(old,y):1)
 }
 if(s.landing)shift(s.landing.target,true)
 shift(s.target,true)
 shiftEdits(s,o=>{
   const p=[o.x,o.y,o.z];shift(p,false)
   o.x=p[0];o.y=p[1];o.z=p[2]
 })
 // What somebody has driven stays on the map where it is (onward.js takes a car along).
 delete s.drives
 if(g.ground)s.ground=g.ground
 else delete s.ground
 Object.assign(s,{key,lat:g.lat,lon:g.lon,ox:g.ox,oz:g.oz})
 if(s.spot){delete s.spot;s.name='Mirror Lake'}
 if(!s.field){s.name=s.home?'Generated '+s.home.biome:key==='seattle'?'Seattle waterfront':spots.find(p=>p[1]===key)?.[0]||s.town?.name||'Map walk';delete s.preset;delete s.overlook;delete s.landmark}
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 delete s.transit
 delete s.cast
 if(s.sunMode!==6)sunlight(s)
 queue.delete(s)
 if(g.noRelief)tell('Map with generated relief')
 if(g.noMap)tell('Elevation with inferred ground cover')
 return true
}
// Assign cells by absolute east/north metres, never by the last
// installed mesh. The bundled Seattle walk fits the larger centre cell.
// Hysteresis belongs to prefetch and eviction, not to object identity.
const span=192
function region(s,margin=0,at=s.target){
 if(s.type!==6||!s.stream||s.inspect||s.field==='drop'||s.target[1]>=ceiling)return
 const origin=s.originCity||(s.key==='seattle'||s.continuum?.kind==='street'?'seattle':null)
 const radius=origin==='seattle'?252:196
 // Stay completely on the bundled waterfront until the walker leaves it.
 if(s.key==='seattle')margin=0
 const u=s.ox||0,v=s.oz||0,x=at[0]+u,z=at[2]+v
 function cell(q){
   const k=Math.abs(q)+margin-radius
   return k<0?0:Math.sign(q)*(1+Math.floor(k/span))*span
 }
 const ox=cell(x),oz=cell(z),dx=ox-u,dz=oz-v
 if(!dx&&!dz)return
 const ref={dx,dz,ox,oz}
 if(!ox&&!oz&&origin&&places.has(origin))return {...ref,local:origin}
 if(s.home)return {...ref,job:{kind:'synthetic',home:s.home,seed:s.seed,ox,oz,country:places.get(s.key)?.relief?.country}}
 if(s.field)return {...ref,job:{kind:'field',field:s.field,seed:s.seed,ox,oz}}
 const [lat,lon]=s.tileOrigin?shifted(...s.tileOrigin,ox,oz):shifted(s.lat,s.lon,dx,dz)
 return {...ref,job:{kind:'map',lat,lon,ox,oz,origin:s.tileOrigin??[s.lat,s.lon],relief:s.relief,coverSeed:places.get(s.key)?.coverSeed,colour:places.get(s.key)?.colour}}
}
// Wait for the same region as a completed live step, including on a
// non-sequential seek. Only interactive walking can extend a private
// survey over the network. Offline jobs reuse resident mapped tiles.
export function surveyRegions(){
 const cache=new Map()
 return async (s,ground,signal)=>{
   const plan=region(s)
   if(!plan)return null
   const {job,local,dx,dz}=plan
   const id=local??JSON.stringify(job)
   let resident=cache.get(id)
   if(!resident){
     let map=local?places.get(local):null
     if(job?.kind==='map'){
       map=[...places.values()].find(g=>lies(g,job))
       if(!map)return null
     }
     map??=await run(job)
     signal.throwIfAborted()
     resident={today:map,key:local??keyFor(map)}
   }
   cache.delete(id);cache.set(id,resident)
   if(cache.size>4)cache.delete(cache.keys().next().value)
   const scene=structuredClone(s)
   rebase(scene,resident.today,resident.key,dx,dz,()=>{})
   resident.map=mapOf(scene)
   const base=geometryID(scene),view=detailView(scene)
   if(resident.base!==base||resident.city?.view.key!==view.key){
     const city=districtViews.get(resident.map,base,view)??await mesh(scene,resident.map,view)
     signal.throwIfAborted()
     resident.city=city
     resident.base=base
   }
   return {scene,city:resident.city,ground:resident,projection:null}
 }
}
// A scripted move is committed only after resolving the destination.
// As in offline capture, a seek alone never requests a new private tile.
export async function visitRegion(s,signal=new AbortController().signal){
 if(!region(s))return s
 const result=await surveyRegions()(s,{side:1440},signal)
 signal.throwIfAborted()
 if(!result)return s
 const {scene,ground,city}=result
 districtViews.retain(ground.map,city)
 prepared.set(ground.map,{id:geometryID(scene),view:city.view})
 return scene
}
// Whoever walks, rides or drives on is asked for where they will be. Their speed comes
// from the last places that they passed, and the squares are those that lie ahead on that
// line, or close beside it: at a corner nobody knows yet which one comes first. On foot
// that is 64 m, at 15 m/s the next two squares.
const near=64,ahead=20,farthest=330,most=3
function headed(q,x,z,now){
 const dt=(now-q.t)/1000,moved=Math.hypot(x-q.x,z-q.z)
 if(!(dt>0)&&!moved)return
 // Whoever has been set down somewhere else has not come there on foot.
 if(!(dt<3)||moved>90*dt+2)q.vx=q.vz=0
 else if(dt>=.04){const k=1-Math.exp(-dt/1.2);q.vx+=k*((x-q.x)/dt-q.vx);q.vz+=k*((z-q.z)/dt-q.vz)}
 else return
 q.x=x;q.z=z;q.t=now
}
// The next squares, the first one first, and where on the way each of them begins.
function squares(s,q){
 const out=[],[x,y,z]=s.target,speed=Math.hypot(q.vx,q.vz)
 const add=(plan,at,far)=>{if(plan&&out.length<most&&!out.some(o=>o.ox===plan.ox&&o.oz===plan.oz))out.push({...plan,at,far})}
 add(region(s),[x,z],0)
 if(speed>.3){
   const u=q.vx/speed,v=q.vz/speed,reach=Math.min(farthest,Math.max(near,speed*ahead))
   for(let d=8;d<=reach;d+=8)for(const w of [0,1,-1]){
     const side=w*Math.min(30,6+.12*d),at=[x+u*d+v*side,z+v*d-u*side]
     add(region(s,0,[at[0],y,at[1]]),at,d)
   }
 }
 const beside=region(s,near)
 if(beside)add(beside,[x+Math.sign(beside.dx)*near,z+Math.sign(beside.dz)*near],near)
 return out
}
// The way there and back does not end in the same last digit.
const lies=(g,{lat,lon,ox,oz})=>Math.abs(g.lat-lat)<1e-7&&Math.abs(g.lon-lon)<1e-7&&(g.ox||0)===ox&&(g.oz||0)===oz
// A map that is still in memory is not made again.
function resident(plan,s){
 if(plan.local)return places.get(plan.local)
 const {job}=plan
 if(job.kind==='field')return places.get([job.field,job.seed,job.ox,job.oz].join('/'))
 if(job.kind==='map')for(const g of places.values())
   if(lies(g,job)&&!g.noMap&&!!(g.relief||g.noRelief)===!!job.relief)return g
}
// Who has to know that the origin has moved: fn(scene,{dx,dz,from,to}). Whatever was at x,z
// is at x-dx,z-dz now. The edits, the crowd and the camera have been moved by then.
const listeners=new Set()
export function onMove(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
// The scene as it will be over there, for the detail that one needs on arrival.
function arrival(s,g,plan){
 const {dx,dz,at,ox,oz}=plan,[,y]=s.target,[old,level]=groundsAt(s.ground,at[0],y,at[1],g.ground,at[0]-dx,at[1]-dz)
 return {...s,drives:undefined,key:plan.local??keyFor(g),ground:g.ground,ox,oz,target:[at[0]-dx,y+terrainWeight(old,y)*(level-old),at[1]-dz]}
}
// Makes the squares ahead ready, one after the other, and goes over to the one that the
// camera is in as soon as it is there: true if it did. Until then one stays on the map
// that one has, also without a network, and it is asked again after a while.
export function advance(s,tell=()=>{},task=run,now=performance.now()){
 let q=queue.get(s)
 const x=s.target[0]+(s.ox||0),z=s.target[2]+(s.oz||0)
 if(q?.key!==s.key)queue.set(s,q={key:s.key,x,z,t:now,vx:0,vz:0,entries:new Map(),first:null})
 headed(q,x,z,now)
 const plans=squares(s,q),goal=region(s)
 // Near a corner the squares ahead change with every turn of the head: what is made stays while it is near.
 for(const [id,e] of q.entries)if(!plans.some(p=>p.ox+'/'+p.oz===id)&&Math.hypot(e.ox-x,e.oz-z)>300)q.entries.delete(id)
 q.first=null
 let busy=false
 for(const [i,plan] of plans.entries()){
   const id=plan.ox+'/'+plan.oz
   let e=q.entries.get(id)
   if(!e)q.entries.set(id,e={ox:plan.ox,oz:plan.oz,loading:false,error:false,retry:0,g:null,view:null})
   q.first??=e
   if(i===0&&goal&&(e.view||plan.local)){
     const from=mapOf(s),{dx,dz}=plan,g=e.g??places.get(plan.local),key=plan.local??keyFor(g),last=s.key,{x,z,t,vx,vz,entries}=q
     rebase(s,g,key,dx,dz,tell)
     const city=peekMesh(s)
     if(city)handOver(s,from,mapOf(s),city,dx,dz,sample)
     entries.delete(id)
     queue.set(s,{key,x,z,t,vx,vz,entries,first:null})
     for(const fn of listeners)fn(s,{dx,dz,from:last,to:key})
     return true
   }
   if(e.loading){busy=true;continue}
   if(e.retry>now&&!(e.offline&&globalThis.navigator?.onLine))continue
   // One at a time: the same worker makes the detail of the square that one is in. Only
   // for a square that one is in already nobody waits.
   if(busy&&!(goal&&i===0))continue
   // The detail of the next square is made for the place where one gets there.
   if(e.g){
     if(i||e.view&&plan.far>Math.max(24,6*Math.hypot(q.vx,q.vz)))continue
     const next=arrival(s,e.g,plan),view=detailView(next).key
     if(e.view===view)continue
     prepare(e,async()=>{await warm(next,e.g,false);e.view=view})
   }else prepare(e,async current=>{
     const g=resident(plan,s)??await task(plan.job)
     if(!current())return
     if(g.noMap&&!places.get(s.key)?.noMap)throw Error('Street tiles unavailable')
     if(!i&&s.key===q.key){
       const next=arrival(s,g,plan)
       await warm(next,g,false)
       if(current())e.view=detailView(next).key
     }
     if(current())e.g=g
   })
   busy=true
 }
 return false
 function prepare(e,job){
   const began=performance.now(),current=()=>{const o=queue.get(s);return o?.key===s.key&&o.entries.get(e.ox+'/'+e.oz)===e}
   e.loading=true
   e.ready=job(current).then(()=>{e.error=e.offline=false;e.warned=false}).catch(()=>{
     // One word about it is enough, however long it lasts.
     e.retry=now+performance.now()-began+15000;e.offline=globalThis.navigator?.onLine===false
     if(current())e.error=true
   }).finally(()=>{e.loading=false})
 }
}
// What is being made for the square that comes next.
export const scheduled=s=>queue.get(s)?.first??undefined
