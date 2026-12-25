// A model or a picture that somebody brings along: the kind `mesh` of scene.made.
// The file is read here in the browser (dist/bring.js) and kept on this device only.
// Nothing of it is sent anywhere. A record names it by a word made of its bytes, so a
// link carries the record and its size, and not the model: whoever opens the link
// elsewhere sees a plain box of the same size and is told why.
import {register,nameOf} from './made.js?v=e4181a4310c5'
import {substanceId} from './substance.js?v=e4181a4310c5'
const {max,min,round,sqrt}=Math
// In memory: name → {label,levels:[near,middle,far] as Float32Array of 16 words a triangle,size,triangles}
const held=new Map(),missing=new Set()
const base='lumen-made-v1',shelf='meshes'
function open(){
 return new Promise((resolve,reject)=>{
   if(!globalThis.indexedDB){reject(Error('This browser keeps no files.'));return}
   const ask=indexedDB.open(base,1)
   ask.onupgradeneeded=()=>ask.result.createObjectStore(shelf)
   ask.onsuccess=()=>resolve(ask.result)
   ask.onerror=()=>reject(ask.error)
 })
}
const done=ask=>new Promise((resolve,reject)=>{ask.onsuccess=()=>resolve(ask.result);ask.onerror=()=>reject(ask.error)})
async function load(name){
 const db=await open()
 try{return await done(db.transaction(shelf).objectStore(shelf).get(name))}finally{db.close()}
}
async function store(name,entry){
 const db=await open()
 try{await done(db.transaction(shelf,'readwrite').objectStore(shelf).put(entry,name))}finally{db.close()}
}
// Everything that is kept here, for the list of the hand: [{name,label,size,triangles}].
export async function kept(){
 try{
   const db=await open()
   try{
     const store=db.transaction(shelf).objectStore(shelf),names=await done(store.getAllKeys()),all=await done(store.getAll())
     return all.map((e,i)=>({name:names[i],label:e.label,size:e.size,triangles:e.triangles}))
   }finally{db.close()}
 }catch{return []}
}
export async function forget(name){
 held.delete(name)
 try{const db=await open();try{await done(db.transaction(shelf,'readwrite').objectStore(shelf).delete(name))}finally{db.close()}}catch{}
}
// A short word for these bytes: the same file is the same model, wherever it is dropped.
async function wordFor(bytes){
 if(globalThis.crypto?.subtle){
   const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
   return Array.from(sum.subarray(0,9),v=>v.toString(36).padStart(2,'0')).join('')
 }
 let a=2166136261,b=5381
 for(const v of bytes){a=Math.imul(a^v,16777619);b=Math.imul(b,33)^v}
 return (a>>>0).toString(36)+(b>>>0).toString(36)
}
// Read a file that was dropped and keep it. others: files that came with it (a .bin,
// an .mtl). picture: for a picture, a function that gives {rgba,width,height} of bytes.
// Gives {what,size,label,remarks,triangles,why} or {error}.
export async function bring(file,bytes,others,picture){
 const {read,guess,sized,levels,facets,board,tint}=await import('./bring.js?v=e4181a4310c5')
 let mesh,why=''
 const image=/\.(png|jpe?g|webp|gif|avif)$/i.test(file)||isPicture(bytes)
 if(image){
   const p=await picture?.(bytes,file).catch(()=>null)
   if(!p)return {error:'This picture could not be opened. A PNG, a JPEG or a WebP works.'}
   mesh=board(p.rgba,p.width,p.height)
   if(mesh.error)return mesh
   why='A picture has no size of its own: it is a panel of one metre height. Make it larger with the size buttons.'
 }else{
   const got=read(file,bytes,others)
   if(got.error)return got
   mesh=got.mesh
   // The colours of a picture inside the model come through the page.
   // The same picture is decoded once, also when many parts wear it.
   const seen=new Map()
   for(let i=0;i<(mesh.parts?.length??0);i++){
     const t=mesh.parts[i].texture
     if(!t?.bytes||!picture)continue
     if(!seen.has(t.bytes))seen.set(t.bytes,await picture(t.bytes,t.mime??'').catch(()=>null))
     const p=seen.get(t.bytes)
     // A crate of twelve triangles would lose the picture on it: it may get more.
     if(p)mesh=tint(mesh,i,p.rgba,p.width,p.height,max(0,3000-mesh.triangles))
   }
   const size=guess(mesh)
   why=size.why
   mesh=sized(mesh,size.scale)
 }
 const three=levels(mesh),name=await wordFor(bytes)
 const packed=three.map(m=>{
   const out=new Float32Array(16*m.triangles)
   let n=0
   facets(m,q=>{out.set(q,16*n++)})
   return out.subarray(0,16*n)
 })
 const size=[0,1,2].map(i=>+(mesh.hi[i]-mesh.lo[i]).toFixed(3))
 const entry={label:file.replace(/\.[^.]+$/,'').slice(0,40),levels:packed,size,triangles:mesh.triangles,remarks:mesh.remarks??[]}
 held.set(name,entry);missing.delete(name)
 let stays=true
 try{await store(name,entry)}catch{stays=false}
 return {what:'mesh:'+name,size,label:entry.label,triangles:mesh.triangles,remarks:entry.remarks,why,stays}
}
const isPicture=b=>b[0]===0x89&&b[1]===0x50||b[0]===0xff&&b[1]===0xd8||b[0]===0x52&&b[8]===0x57||b[0]===0x47&&b[1]===0x49
const code=v=>round(255*sqrt(min(1,max(0,v))))
const mesh={kind:'mesh',
 // Triangles are for the district's tree. Among the moving parts a model is its box.
 still:true,
 names:()=>[...held].map(([name,e])=>({name,label:e.label,words:['model','file',e.label.toLowerCase()],size:e.size,group:'Brought along'})),
 has:name=>held.has(name)||missing.has(name),
 // The models of these names come from the shelf of this device, if they are there.
 fetch:names=>Promise.all(names.map(async name=>{
   if(held.has(name))return
   const entry=await load(name).catch(()=>null)
   if(entry)held.set(name,entry)
   else missing.add(name)
 })),
 build(r,{level=2}={}){
   const e=held.get(nameOf(r.what))
   if(!e){
     // The model stayed on another device. Its size came with the record.
     const [w,h,d]=r.does?.box??[1,1,1]
     return [[0,h/2,0,7,w/2,h/2,d/2,1,0,.5,0,0,0,0,0,1]]
   }
   const words=e.levels[2-level]??e.levels[0],out=[],theme=r.matter&&substanceId(r.matter)!==undefined?200+substanceId(r.matter):null
   const tint=r.colour?1+65536*code(r.colour[0])+256*code(r.colour[1])+code(r.colour[2]):null
   for(let i=0;i<words.length;i+=16){
     const q=words.subarray(i,i+16)
     if(tint!==null||theme!==null){
       const copy=Array.from(q)
       // A flat triangle has one colour in the word 9. A smooth one keeps its own.
       if(tint!==null&&copy[3]!==26)copy[9]=tint
       if(theme!==null)copy[10]=theme
       out.push(copy)
     }else out.push(q)
   }
   return out
 },
 box(r){
   const e=held.get(nameOf(r.what)),[w,h,d]=e?.size??r.does?.box??[1,1,1]
   return {lo:[-w/2,0,-d/2],hi:[w/2,h,d/2]}
 },
 moves:()=>false,
}
const all=[mesh]
register(all)
export default all
