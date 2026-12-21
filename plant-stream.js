import {opaqueDistrict} from './transport.js?v=5e3975753feb'
// Load immutable botanical topology on the same worker as the district.
// A cancellation releases its interest in a recipe. An overlapping pick,
// film or camera move may still be waiting for that exact geometry.
import {loadedPlant,installPlant,plantKey} from './subjects.js?v=5e3975753feb'
import {hasWorker} from './seasons.js?v=5e3975753feb'
import {habitatFrame} from './roam.js?v=5e3975753feb'
import {paneContext} from './window-frame.js?v=5e3975753feb'
import {plantingEye,plantingsFor} from './light-field.js?v=5e3975753feb'
import {plantWorkersAvailable,requestPlant} from './stream.js?v=5e3975753feb'

const pending=new Map()
function plan(scene,city,aspect,side){
 const available=[],missing=[]
 if(opaqueDistrict(scene))return {available,missing}
 if(scene?.orbitProjection)scene=plantingEye(scene)
 if(scene?.type===13&&scene.lightField>=3&&plantWorkersAvailable()){
   const context=paneContext(scene,side)
   scene=context.scene;city=context.city
 }
 if(plantWorkersAvailable())for(const patch of plantingsFor(scene,city,aspect)){
   const {kind,root,seed,path}=habitatFrame(scene,patch)
   const recipe={type:7,seed,continuum:{kind,root,seed,path},wildlife:+hasWorker(scene,patch)}
   const key=plantKey(recipe)
   if(loadedPlant(key))available.push(patch)
   else missing.push({key,recipe})
 }
 return {available,missing}
}
let building
async function dispatch(){
 if(building)return
 while(pending.size){
   const task=building=pending.values().next().value
   try{
     const base=await requestPlant(task.recipe)
     if(task.waiters.size)installPlant(task.key,base)
     for(const w of task.waiters)w.resolve()
   }catch(error){
     for(const w of task.waiters)w.reject(error)
   }finally{
     pending.delete(task.key)
     for(const w of task.waiters)w.signal.removeEventListener('abort',w.cancel)
     building=null
   }
 }
}
function load({key,recipe},signal){
 signal.throwIfAborted()
 if(loadedPlant(key))return
 let task=pending.get(key)
 if(!task){
   task={key,recipe,waiters:new Set()}
   pending.set(key,task)
 }
 return new Promise((resolve,reject)=>{
   const waiter={resolve,reject,signal,cancel(){
     task.waiters.delete(waiter)
     if(!task.waiters.size&&task!==building)pending.delete(key)
     reject(signal.reason)
   }}
   task.waiters.add(waiter)
   signal.addEventListener('abort',waiter.cancel,{once:true})
   dispatch()
 })
}
// Submit only the next missing bed. Never queue an entire superseded
// frustum behind a map request. Reuse an in-flight recipe by address.
async function fill(missing,signal){
 for(const request of missing)await load(request,signal)
 signal.throwIfAborted()
}
export async function preparePlants(scene,city,aspect,signal,side){
 await fill(plan(scene,city,aspect,side).missing,signal)
}

export class PlantStream{
 constructor(update){this.update=update}
 stop(){
   this.active?.controller.abort()
   this.active=null
 }
 preview(scene,city,aspect,side){
   const {available,missing}=plan(scene,city,aspect,side)
   if(!missing.length){this.stop();return null}
   const key=missing.map(m=>m.key).join('|')
   if(this.active?.key!==key){
     this.stop()
     const current=this.active={key,controller:new AbortController()}
     current.task=fill(missing,current.controller.signal).then(()=>{
       if(this.active!==current)return
       this.active=null
       this.update()
     },error=>{
       if(this.active!==current)return
       this.active=null
       this.update(error)
     })
   }
   return available
 }
}
