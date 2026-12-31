// Only authored data belongs in an edit. Transient acceleration structures,
// view parameters, typed arrays and rendered poses have different lifetimes.
// A same-time pointer drag replaces one change, keeping undo inexpensive.
import {tidy,madeKey} from './made.js?v=a24778a34563'
const fields=['experiment','objects','lights','sunMode','az','alt','backdrop','rig','neon','fill','signs','power','wildlife','people','traffic',
  'forecast','weatherStrength','past','snow','warmer','record','clouds','finish','skyMode','glow','waves','seatShifts','footStops','greeting','water','liquid','disp','ripple','ripples','poolDepth',
  'glassMM','fluid','density','tilt','wetting','sheet','lightField','dabs','nextMade','loosened']
const equal=(a,b)=>a===b||a&&b&&typeof a==='object'&&JSON.stringify(a)===JSON.stringify(b)
// What somebody has made (dist/made.js) is journalled record by record, under the key
// 'made' and its id: thousands of them stand in a place, and an edit touches one.
const MADE='made '
const madeOf=(s,key)=>{const id=+key.slice(MADE.length);return s.made?.find(r=>r.id===id)??null}
function madeChanges(before=[],now=[],changes){
 let i=0,j=0
 while(i<before.length||j<now.length){
   const a=before[i],b=now[j]
   if(a&&b&&a.id===b.id){if(!equal(a,b))changes[MADE+b.id]=b;i++;j++}
   else if(a&&(!b||a.id<b.id)){changes[MADE+a.id]=null;i++}
   else{changes[MADE+b.id]=b;j++}
 }
}
function replayMade(s,resolved){
 let list=null
 for(const key in resolved){
   if(!key.startsWith(MADE))continue
   const id=+key.slice(MADE.length),want=resolved[key],at=(list??s.made??[]).findIndex(r=>r.id===id),have=at<0?null:(list??s.made)[at]
   if(equal(have,want))continue
   list??=[...s.made??[]]
   if(!want)list.splice(at,1)
   else if(at>=0)list[at]=tidy(want)
   else list.push(tidy(want))
 }
 if(list?.length)s.made=list.sort((a,b)=>a.id-b.id)
 else if(list)delete s.made
}
export function edited(before,s){
 if(!before||before.type!==s.type||before.seed!==s.seed)return s
 const changes={}
 for(const key of fields)if(!equal(before[key],s[key]))changes[key]=s[key]
 if(before.made!==s.made)madeChanges(before.made,s.made,changes)
 // Dynamical inputs on flowers and silk already live on their tick tape.
 for(const key of ['wind','rain','weather'])if(!(key==='wind'&&(s.type===7||s.type===10))&&!equal(before[key],s[key]))changes[key]=s[key]
 return scheduleEdit(s,s.time,changes,before)
}
export function scheduleEdit(s,time,delta,before=s){
 if(!Object.keys(delta).length)return s
 const changes=structuredClone(delta)
 if(s!==before&&s.journal&&s.journal===before.journal)s.journal=structuredClone(s.journal)
 const journal=s.journal??={initial:{},events:[]}
 for(const key in changes)if(!Object.hasOwn(journal.initial,key))
   journal.initial[key]=structuredClone(key.startsWith(MADE)?madeOf(before,key):before[key])
 let index=journal.events.findIndex(a=>a.time>=time)
 if(index===-1)index=journal.events.length
 if(journal.events[index]?.time===time)Object.assign(journal.events[index].changes,changes)
 else journal.events.splice(index,0,{time,changes})
 return s
}
function readJournal(s,time,clear){
 const {initial,events}=s.journal
 const resolved=clear?{...clear,...initial}:{...initial}
 for(const e of events){
   if(e.time>time)break
   Object.assign(resolved,e.changes)
 }
 for(const key in resolved)if(!key.startsWith(MADE)&&!equal(s[key],resolved[key]))s[key]=structuredClone(resolved[key])
 replayMade(s,resolved)
}
// Two trials of the same scene can change different fields, or reuse
// an id for two different toys. Revert keys unique to the outgoing
// journal in the same pass as the incoming changes. Do not merge
// either timeline or copy a current pose, camera or solver cache.
export function swapJournal(s,next){
 const old=s.journal
 s.journal=next
 readJournal(s,s.time,old?.initial)
 return old
}
export function replayEdits(s,time){
 if(s.journal)readJournal(s,time)
 if(s.paneSite){
   if(s.epoch!=null)s.paneSite.time=time
   replayEdits(s.paneSite,s.paneSite.time)
 }
 if(s.surround){
   s.surround.ground.time=time
   replayEdits(s.surround.ground,time)
 }
 return s
}
// The world revision and the history filter must agree on authored
// content, including nested light sources, instance identities and input
// tapes. A previous edit can affect a shadow even when the current poses
// agree. Exclude the camera, clock, solver buffers and generated detail.
function inputs(s){
 if(!s)return null
 return [s.type,s.field||s.key,s.setupId,s.seed,s.worldSeed,s.date,s.hour,
   s.style,s.sunR,s.weather,s.rain,s.wind,s.rings,s.gravity,s.pin,
   ...fields.map(k=>s[k]),madeKey(s),s.journal,s.forces,s.walker,s.plantings??s.planting,s.eyes,s.eyesPalette,s.eyesSpan,s.eyesTime,s.eyesFrom,
   s.surround?.patch?.id,inputs(s.surround?.ground),inputs(s.paneSite)]
}
export const worldInputs=s=>JSON.stringify(inputs(s))
// Store only small local recipes after leaving an edited area. The
// viewport, map tiles, simulated vertex buffers and ray BVHs can expire.
const authored=s=>!!(s.journal||s.made?.length||s.rainSetup||s.juneSetup||s.forces?.events.length||s.photo||
 s.plantings||s.paneSite?.journal||s.surround?.ground?.journal||s.dabs?.length)
export function visitStore(limit=12){
 const recent=new Map(),edits=new Map()
 const key=w=>JSON.stringify([w.root,w.path])
 return {
   remember(snapshot,w){
     const id=key(w),s=snapshot.scene
     recent.delete(id);recent.set(id,snapshot)
     if(recent.size>limit)recent.delete(recent.keys().next().value)
     if(authored(s)){
       const {transit,memory,...data}=s
       if(memory?.legacy)data.memory=memory
       else if(s.type===10)data.rings=[]
       edits.set(id,{...snapshot,scene:data,geo:null})
     }else edits.delete(id)
   },
   get(w){return w&&(recent.get(key(w))||edits.get(key(w)))},
   *values(){
     for(const [id,snapshot] of edits)if(!recent.has(id))yield snapshot
     yield* recent.values()
   }
 }
}

// Transfer authored state between tangent frames. Rebase every event as
// well as the visible instant. A future seek must use the new origin too.
// Only these local values belong in an orbital Gallery recipe.
const districtKeys=['objects','nextEntity','made','nextMade','loosened','journal','plantings','planting','rainSetup','juneSetup','ox','oz','waves','ripples','seatShifts','footStops','greeting',
 'fill','neon','traffic','people','signs','wildlife','power','forecast','weatherStrength','past','snow','warmer','record','eyes','eyesPalette','eyesSpan','eyesTime','eyesFrom','clouds']
export function districtEdits(s){
 return structuredClone(Object.fromEntries(districtKeys.filter(k=>s[k]!=null).map(k=>[k,s[k]])))
}
export function installEdits(s,prior){
 if(!prior)return s
 const {ox=0,oz=0,...data}=districtEdits(prior)
 const dx=ox-(s.ox||0),dz=oz-(s.oz||0)
 if(dx||dz)shiftEdits(data,item=>{item.x+=dx;item.z+=dz})
 return replayEdits(Object.assign(s,data),s.time)
}

export function shiftEdits(s,transform){
 const moved=new Set()
 // A made record is never changed in place: the frame moves a copy of it.
 const carry=r=>{
   if(!r)return r
   const o={x:r.at[0],y:r.at[1],z:r.at[2]}
   transform(o)
   const does=r.does?.path?{...r.does,path:r.does.path.map(([x,y,z])=>{const p={x,y,z};transform(p);return [p.x,p.y,p.z]})}:r.does
   if(does?.fall?.p){const [x,y,z]=does.fall.p,p={x,y,z};transform(p);return tidy({...r,at:[o.x,o.y,o.z],does:{...does,fall:{...does.fall,p:[p.x,p.y,p.z]}}})}
   return tidy({...r,at:[o.x,o.y,o.z],does})
 }
 function shift(row){
   for(const item of row?.objects||[]){
     if(moved.has(item))continue
     moved.add(item)
     transform(item)
   }
   if(row?.made)row.made=row.made.map(carry)
   for(const key in row)if(key.startsWith(MADE))row[key]=carry(row[key])
 }
 shift(s)
 if(s.journal){
   shift(s.journal.initial)
   for(const {changes} of s.journal.events)shift(changes)
 }
}

// A tab reload can recover edits and the current tracked pose without
// adding either to the URL, the Gallery or another tab's scene. Keep
// only reproducible public places. No map provider, gallery print,
// imported lens, private pin or solver acceleration data in this record.
function privateAsset(value){
 if(!value||typeof value!=='object'||ArrayBuffer.isView(value))return false
 if(value.privatePin||value.photo||value.profile||value.optic>=6||
    typeof Blob!=='undefined'&&value instanceof Blob)return true
 return Object.values(value).some(privateAsset)
}
function localRecipe(s){
 if(!s||s.home||s.tileOrigin||s.field==='pavilion'||s.orbitProjection||
    s.key?.startsWith('pin-')||s.type===10&&s.memory?.legacy)return null
 const {transit,ground,memory,paneSite,surround,...data}=s
 if(paneSite){
   data.paneSite=localRecipe(paneSite)
   if(!data.paneSite)return null
 }
 if(surround){
   const parent=localRecipe(surround.ground)
   if(!parent)return null
   data.surround={patch:surround.patch,ground:parent}
 }
 if(s.type===10)data.rings=[]
 return privateAsset(data)?null:data
}
export function tabRecord(current,visits){
 const active=current&&(authored(current)||current.inspect)?localRecipe(current):null
 const edits=[]
 for(const {scene:s} of visits.values())if(authored(s)){
   const saved=localRecipe(s)
   if(saved)edits.push(saved)
 }
 return active||edits.length?{version:1,active,edits}:null
}

// Session storage is scoped to a tab. Consume once, including on an
// ordinary navigation, so opening an old setup link cannot import edits.
// Preserve exact IEEE values and signed addresses. Only the small solver
// checkpoints need a typed-array tag. Mesh and optical data are excluded.
const tabSlot='lumen/observation'
export function saveTab(storage,entry,record){
 storage.removeItem(tabSlot)
 if(!record)return
 storage.setItem(tabSlot,JSON.stringify({entry,record},(key,value)=>{
   // The initial value of an edited optional setting can be absent.
   if(value===undefined)return {$absent:1}
   if(typeof value==='bigint')return {$integer:String(value)}
   if(value instanceof Float32Array)return {$float:Array.from(value)}
   return value
 }))
}
export function readTab(storage,entry){
 const raw=storage.getItem(tabSlot)
 if(!raw)return
 storage.removeItem(tabSlot)
 if(!entry)return
 const absent=Symbol()
 const data=JSON.parse(raw,(key,v)=>{
   if(v&&typeof v==='object'){
     if(v.$absent===1)return absent
     if(typeof v.$integer==='string')return BigInt(v.$integer)
     if(Array.isArray(v.$float))return Float32Array.from(v.$float)
     for(const k of Object.keys(v))if(v[k]===absent)v[k]=undefined
   }
   return v
 })
 if(data?.entry===entry&&data.record?.version===1)return data.record
}
