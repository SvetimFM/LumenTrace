import {heightAt} from './ground.js?v=a7e1d00edb8c'
import {terrainWeight} from './earth-flight.js?v=a7e1d00edb8c'
import {district} from './district.js?v=a7e1d00edb8c'
import {places,attach,street,detailView} from './streets.js?v=a7e1d00edb8c'
import {shifted} from './relief.js?v=a7e1d00edb8c'
import {sunlight,spots} from './mapdata.js?v=a7e1d00edb8c'
import {overlooks} from './overlooks.js?v=a7e1d00edb8c'
import {fields,frameField} from './field.js?v=a7e1d00edb8c'

const pending=new Map(),prepared=new WeakMap(),queue=new WeakMap()
let worker,seq=0,local=typeof Worker==='undefined'
function run(job){
 if(!worker&&!local){
   try{
     worker=new Worker('./district-worker.js?v=a7e1d00edb8c',{type:'module'})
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
export function geometryID(s){return [s.key,s.signs,s.seed,s.region,s.date,s.key==='seattle'?s.continuum?.root:0].join('|')}
export function mesh(s,g,view=detailView(s)){
 const {key,seed,region,signs,zone,date}=s
 const continuum=s.key==='seattle'&&s.continuum?{root:s.continuum.root}:null
 return run({kind:'mesh',scene:{key,seed,region,signs,zone,date,continuum},view,g})
}
export function takeMesh(s){
 const g=places.get(s.key),w=prepared.get(g)
 if(!w||w.id!==geometryID(s))return null
 prepared.delete(g)
 return w.city
}
export async function warm(s,g=places.get(s.key)){
 const side=Math.min(3840,Math.max(960,Math.max(globalThis.innerWidth||1440,globalThis.innerHeight||0)*(globalThis.devicePixelRatio||1)))
 const id=geometryID(s),view=detailView(s,side),ready=prepared.get(g)
 if(ready?.id===id&&ready.city.view.key===view.key)return s
 const city=await mesh(s,g,view)
 prepared.set(g,{id,city})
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
 attach(key,g)
 function shift(target,weight){
   const [x,y,z]=target,old=heightAt(s.ground,x,z),delta=heightAt(g.ground,x-dx,z-dz)-old
   target[0]-=dx;target[2]-=dz;target[1]+=delta*(weight?terrainWeight(old,y):1)
 }
 if(s.landing)shift(s.landing.target,true)
 shift(s.target,true)
 for(const o of s.objects){
   const p=[o.x,o.y,o.z];shift(p,false)
   o.x=p[0];o.y=p[1];o.z=p[2]
 }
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
// Prefetch with about 10 seconds of runway at running speed. Install completed
// patches only on an active walk tick, never from an old request's callback.
export function advance(s,tell=()=>{},task=run){
 if(s.type!==6||!s.stream)return false
 const [x,,z]=s.target,d=Math.max(Math.abs(x),Math.abs(z))
 // Re-enter the canonical bundle after roaming beyond the waterfront.
 // A small overlap avoids oscillating between districts at the boundary.
 const origin=s.originCity||(s.continuum?.kind==='street'?'seattle':null)
 if(s.key.startsWith('pin-')&&origin&&places.has(origin)){
   const dx=-(s.ox||0),dz=-(s.oz||0)
   if(Math.max(Math.abs(x-dx),Math.abs(z-dz))<(origin==='seattle'?244:144))
     return rebase(s,places.get(origin),origin,dx,dz,tell)
 }
 // The entire waterfront trail fits the bundled district. Never fetch
 // remote tiles on this route. Keep a runway for longer walks past the bay.
 if(d<(s.key==='seattle'&&s.continuum?252:132))return false
 const old=queue.get(s)
 if(old?.key===s.key){
   if(old.loading||old.retry>performance.now())return false
   const {dx,dz,g}=old
   if(g&&(!dx||x*Math.sign(dx)>76)&&(!dz||z*Math.sign(dz)>76)&&Math.abs(x-dx)<=152&&Math.abs(z-dz)<=152){
     if(d<196)return false
     const key=keyFor(g)
     return rebase(s,g,key,dx,dz,tell)
   }
 }
 const step=v=>Math.abs(v)>=Math.min(110,d*.68)?Math.sign(v)*192:0
 const dx=step(x),dz=step(z),ox=(s.ox||0)+dx,oz=(s.oz||0)+dz
 const [lat,lon]=shifted(s.lat,s.lon,dx,dz),entry={key:s.key,dx,dz,loading:true}
 queue.set(s,entry)
 const job=s.home?{kind:'synthetic',home:s.home,seed:s.seed,ox,oz}:s.field?{kind:'field',field:s.field,seed:s.seed,ox,oz}:{kind:'map',lat,lon,ox,oz,relief:s.relief,coverSeed:places.get(s.key)?.coverSeed}
 entry.ready=task(job).then(async g=>{
   if(s.key!==entry.key)return
   // Keep a working street if a temporary vector outage returns only terrain.
   if(g.noMap&&!places.get(s.key)?.noMap)throw Error('Street tiles unavailable')
   const [x,y,z]=s.target,old=heightAt(s.ground,x,z)
   const h=y+terrainWeight(old,y)*(heightAt(g.ground,x-dx,z-dz)-old)
   const next={...s,key:keyFor(g),ground:g.ground,target:[x-dx,h,z-dz]}
   await warm(next,g)
   entry.g=g
 }).catch(()=>{
   entry.retry=performance.now()+15000
   if(s.key===entry.key&&queue.get(s)===entry)entry.error=true
 }).finally(()=>{entry.loading=false})
 return false
}
export const scheduled=s=>queue.get(s)
