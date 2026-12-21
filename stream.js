import {districtViews,districtMap} from './district-views.js?v=5e3975753feb'
import {trafficJob,acceptTraffic} from './traffic-time.js?v=5e3975753feb'
import {shiftEdits} from './world-edits.js?v=5e3975753feb'
import {heightAt} from './ground.js?v=5e3975753feb'
import {terrainWeight,ceiling} from './earth-flight.js?v=5e3975753feb'
import {district} from './district.js?v=5e3975753feb'
import {places,attach,street,detailView,geometryID} from './streets.js?v=5e3975753feb'
import {shifted} from './relief.js?v=5e3975753feb'
import {sunlight,spots} from './mapdata.js?v=5e3975753feb'
import {overlooks} from './overlooks.js?v=5e3975753feb'
import {fields,frameField} from './field.js?v=5e3975753feb'

const pending=new Map(),prepared=new WeakMap(),queue=new WeakMap()
let worker,seq=0,local=typeof Worker==='undefined'
export const plantWorkersAvailable=()=>!local
export const requestPlant=recipe=>run({kind:'plant',recipe})
function run(job){
 if(!worker&&!local){
   try{
     worker=new Worker('./district-worker.js?v=5e3975753feb',{type:'module'})
     worker.onmessage=({data:{id,value,error}})=>{
       const entry=pending.get(id)
       if(!entry)return
       pending.delete(id)
       if(error)entry.reject(Error(error))
       else entry.resolve(value)
     }
     worker.onerror=()=>{
       local=true;worker.terminate();worker=null
       for(const entry of pending.values())entry.resolve(district(entry.job))
       pending.clear()
     }
   }catch{local=true}
 }
 if(local)return district(job)
 return new Promise((resolve,reject)=>{
   const id=++seq
   pending.set(id,{resolve,reject,job})
   try{worker.postMessage({id,job})}catch(e){pending.delete(id);reject(e)}
 })
}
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
 return shared(pins,lat+','+lon,{kind:'map',lat,lon,relief:true})
}
// A private Gallery replay may use an existing map, but must never
// disclose a stored location to a tile provider on a cache miss.
export function cachedPin(lat,lon){
 return pins.get(lat+','+lon)
}
export function resolveTerrain(home,seed){
 const key=[home.lat,home.lon,home.biome,seed].join(',')
 return shared(terrain,key,{kind:'synthetic',home,seed})
}
export {geometryID} from './streets.js?v=5e3975753feb'
// A mesh belongs to a map, season and optical view. A shutter, pick and
// preview can join the same worker job. Retain no completed jobs here.
const underway=new WeakMap()
export function mesh(s,g,view=detailView(s)){
 let jobs=underway.get(g)
 if(!jobs)underway.set(g,jobs=new Map())
 const id=geometryID(s)+'|'+view.key
 if(jobs.has(id))return jobs.get(id)
 const {key,seed,region,signs,zone,date,field,overlook,spot,worldSeed,setupId}=s
 const continuum=s.continuum?{root:s.continuum.root,path:s.continuum.path}:null
 const motion=local?undefined:trafficJob(s,g)
 const job={kind:'mesh',motion,scene:{type:6,key,seed,region,signs,zone,date,field,
   overlook,spot,worldSeed,setupId,continuum},view,g}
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
 const view=detailView(s),id=geometryID(s)
 const own=ground?.city?.key===s.key?ground:null
 const map=own?.map??places.get(s.key)
 const match=c=>c?.geometryID===id&&c.view?.key===view.key&&(!map||districtMap(c)===map)
 if(match(city))return city
 if(match(own?.city))return own.city
 if(!map)throw Error('The requested map is no longer resident.')
 const result=districtViews.get(map,id,view)??await waitForMesh(mesh(s,map,view),signal)
 signal.throwIfAborted()
 if(own){own.city=result;own.base=id}
 return result
}
// A prefetch carries the last coherent parent key across a tile edge.
// Only districtViews owns its optional buffers. Eviction must free them
// even if the prepared destination was never visited.
export function peekMesh(s){
 const map=places.get(s.key),w=prepared.get(map)
 return w?.id===geometryID(s)?districtViews.get(map,w.id,w.view)??null:null
}
export function takeMesh(s){
 const g=places.get(s.key),w=prepared.get(g)
 if(!w||w.id!==geometryID(s))return null
 prepared.delete(g)
 return districtViews.get(g,w.id,w.view)??null
}
export async function warm(s,g=places.get(s.key)){
 const id=geometryID(s),view=detailView(s)
 if(!districtViews.get(g,id,view))await mesh(s,g,view)
 prepared.set(g,{id,view})
 return s
}
const keyFor=g=>g.synthetic?'pin-generated-'+[g.seed,g.lat,g.lon,g.biome].join('-'):g.field?[g.field,g.seed,g.ox,g.oz].join('/'):'pin-'+g.lat.toFixed(6)+'-'+g.lon.toFixed(6)+(g.relief?'-dem':'')+(g.noMap?'-remote':'')
export async function fieldDestination(field,seed,date,hour,ox=0,oz=0){
 const spec=fields.find(f=>f.id===field)
 if(!spec)throw Error('Unknown landscape')
 const g=await run({kind:'field',field,seed,ox,oz})
 const key=keyFor(g)
 attach(key,g)
 const s=frameField(street(key,spec.name,date,hour??spec.hour,null,false),field)
 s.seed=g.seed;s.ox=ox;s.oz=oz
 return warm(s,g)
}
export const overlookDestination=(id,date,hour)=>{
 const place=overlooks.find(p=>p.id===id)
 return pinDestination(place.lat,place.lon,date,hour??place.hour,false,true,place)
}
export async function pinDestination(...args){
 return warm(await pinCamera(...args))
}
// Flight still needs to apply the world seed, saved edits and aerial
// eye. Let it finish the pose before asking the mesh worker for a tree.
export async function pinCamera(lat,lon,date,hour,snap,relief,place){
 const g=await (relief&&!place?resolvePin(lat,lon):run({kind:'map',lat,lon,relief}))
 const key=keyFor(g)
 attach(key,g)
 const s=street(key,place?.name||'Map pin',date,hour,place?.yaw,snap)
 s.relief=relief
 if(place&&relief&&!snap)s.overlook=place.id
 if(g.wild||place){
   s.pitch=place?.pitch??.025;s.lens=place?.lens??28;s.focus=place?450:48;s.rain=.03;s.weather=.05
   if(place)s.target[1]=g.wild?heightAt(s.ground,s.target[0],s.target[2])+4:Math.max(32,s.target[1])
   s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 }
 return s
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
   const [x,y,z]=target,old=heightAt(s.ground,x,z),delta=heightAt(g.ground,x-dx,z-dz)-old
   target[0]-=dx;target[2]-=dz;target[1]+=delta*(weight?terrainWeight(old,y):1)
 }
 if(s.landing)shift(s.landing.target,true)
 shift(s.target,true)
 shiftEdits(s,o=>{
   const p=[o.x,o.y,o.z];shift(p,false)
   o.x=p[0];o.y=p[1];o.z=p[2]
 })
 if(g.ground)s.ground=g.ground
 else delete s.ground
 Object.assign(s,{key,lat:g.lat,lon:g.lon,ox:g.ox,oz:g.oz})
 if(s.spot){delete s.spot;s.name='Mirror Lake'}
 if(!s.field){s.name=s.home?'Generated '+s.home.biome:key==='seattle'?'Seattle waterfront':spots.find(p=>p[1]===key)?.[0]||'Map walk';delete s.preset;delete s.overlook}
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 delete s.transit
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
function region(s,margin=0){
 if(s.type!==6||!s.stream||s.inspect||s.field==='drop'||s.target[1]>=ceiling)return
 const origin=s.originCity||(s.key==='seattle'||s.continuum?.kind==='street'?'seattle':null)
 const radius=origin==='seattle'?252:196
 // Stay completely on the bundled waterfront until the walker leaves it.
 if(s.key==='seattle')margin=0
 const u=s.ox||0,v=s.oz||0,x=s.target[0]+u,z=s.target[2]+v
 function cell(q){
   const k=Math.abs(q)+margin-radius
   return k<0?0:Math.sign(q)*(1+Math.floor(k/span))*span
 }
 const ox=cell(x),oz=cell(z),dx=ox-u,dz=oz-v
 if(!dx&&!dz)return
 const ref={dx,dz,ox,oz}
 if(!ox&&!oz&&origin&&places.has(origin))return {...ref,local:origin}
 if(s.home)return {...ref,job:{kind:'synthetic',home:s.home,seed:s.seed,ox,oz}}
 if(s.field)return {...ref,job:{kind:'field',field:s.field,seed:s.seed,ox,oz}}
 const [lat,lon]=s.tileOrigin?shifted(...s.tileOrigin,ox,oz):shifted(s.lat,s.lon,dx,dz)
 return {...ref,job:{kind:'map',lat,lon,ox,oz,relief:s.relief,coverSeed:places.get(s.key)?.coverSeed}}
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
       map=[...places.values()].find(g=>g.lat===job.lat&&g.lon===job.lon&&g.ox===job.ox&&g.oz===job.oz)
       if(!map)return null
     }
     map??=await run(job)
     signal.throwIfAborted()
     resident={map,key:local??keyFor(map)}
   }
   cache.delete(id);cache.set(id,resident)
   if(cache.size>4)cache.delete(cache.keys().next().value)
   const scene=structuredClone(s)
   rebase(scene,resident.map,resident.key,dx,dz,()=>{})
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
// Stream ahead of the current cell. A new destination retires any
// in-flight request without letting a stale result replace coverage.
export function advance(s,tell=()=>{},task=run){
 const goal=region(s),next=goal||region(s,64)
 const old=queue.get(s)
 if(!next){
   if(old)queue.delete(s)
   return false
 }
 const {dx,dz,job,local}=next
 if(local)return !!goal&&rebase(s,places.get(local),local,dx,dz,tell)
 if(old?.key===s.key&&old.dx===dx&&old.dz===dz){
   if(old.loading||old.retry>performance.now())return false
   if(old.g)return !!goal&&rebase(s,old.g,keyFor(old.g),dx,dz,tell)
 }
 const entry={key:s.key,dx,dz,loading:true}
 queue.set(s,entry)
 const current=()=>s.key===entry.key&&queue.get(s)===entry
 entry.ready=task(job).then(async g=>{
   if(!current())return
   if(g.noMap&&!places.get(s.key)?.noMap)throw Error('Street tiles unavailable')
   const [x,y,z]=s.target,old=heightAt(s.ground,x,z)
   const h=y+terrainWeight(old,y)*(heightAt(g.ground,x-dx,z-dz)-old)
   const next={...s,key:keyFor(g),ground:g.ground,target:[x-dx,h,z-dz]}
   await warm(next,g)
   if(current())entry.g=g
 }).catch(()=>{
   entry.retry=performance.now()+15000
   if(current())entry.error=true
 }).finally(()=>{entry.loading=false})
 return false
}
export const scheduled=s=>queue.get(s)
