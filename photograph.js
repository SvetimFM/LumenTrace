import {lightsOf,withLights} from './gain-map.js?v=e4181a4310c5'
// Export a strict allowlist. Never serialize scene objects, private map
// coordinates, lamp edits, image assets, browser data or arbitrary labels.
const encode=s=>new TextEncoder().encode(s)
const bytes=(...n)=>Uint8Array.of(...n)
const word=n=>bytes(n>>>24,n>>>16,n>>>8,n)
function record(info){
 const {id,parent,core,coreDistance,material,level,title,atom,note,science,fallback,model,probe,measured,mapped,inferred}=info
 return {id,parent,core,coreDistance,material,level,title,atom,note,science:!!science,fallback:!!fallback,
   ...(model&&{model}),...(probe&&{probe,measured,mapped,inferred})}
}
export function observationLog(){
 const models=[],samples=[],ids=new Map()
 return {
   add(index,info){
     if(!info)return
     const key=JSON.stringify(record(info))
     if(!ids.has(key)){
       ids.set(key,models.length)
       models.push(JSON.parse(key))
     }
     samples.push([index,ids.get(key),info.field])
   },
   description(){
     if(!samples.length)return ''
     const label=models.some(m=>m.model)?'Illustrative model below optical resolution. Nominal scales only.':
       models.some(m=>m.science)?'Simulated electron and scattering pictures. See measured and inferred.':'Simulated exposure.'
     return 'LumenTrace 2 · '+label+' '+JSON.stringify({models,columns:['frame','model','fieldMetres'],samples})
   }
 }
}
function crc(chunk){
 let c=-1
 for(const b of chunk){
   c^=b
   for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
 }
 return ~c
}
// Insert a UTF-8 comment or uncompressed iTXt, preserving all image
// and colour-profile bytes. The PNG chunk follows the required IHDR.
export function annotate(blob,info){
 if(!info)return blob
 const log=observationLog()
 log.add(0,info)
 const data=encode(log.description())
 const {type}=blob
 if(type==='image/jpeg'){
   const n=data.length+2
   if(n>65535)throw RangeError('Observation comment too large')
   return new Blob([blob.slice(0,2),bytes(255,254,n>>>8,n),data,blob.slice(2)],{type})
 }
 if(type==='image/png'){
   const label=encode('iTXtDescription'),chunk=new Uint8Array(label.length+5+data.length)
   chunk.set(label);chunk.set(data,label.length+5)
   return new Blob([blob.slice(0,33),word(chunk.length-4),chunk,word(crc(chunk)),blob.slice(33)],{type})
 }
 return blob
}
const encoded=(canvas,type,quality)=>new Promise((ok,no)=>canvas.toBlob(
 value=>value?ok(value):no(Error('Image encoding failed')),type,quality))
export async function printBlob(canvas,info,type='image/jpeg',quality=.97){
 const photo=annotate(await encoded(canvas,type,quality),info),lights=lightsOf.get(canvas)
 if(!lights||type!=='image/jpeg'||photo.type!==type)return photo
 const small=document.createElement('canvas');small.width=lights.w;small.height=lights.h
 small.getContext('2d',{alpha:false}).putImageData(new ImageData(lights.data,lights.w,lights.h),0,0)
 const [front,map]=await Promise.all([photo,await encoded(small,type,.85)].map(async b=>new Uint8Array(await b.arrayBuffer())))
 small.width=small.height=0
 return new Blob([withLights(front,map)],{type})
}
// Some browsers cap a canvas below a full sensor and then leave it blank
// without an error. Write the last pixel once per size and read it back.
const held=new Map()
export function canvasHolds(w,h){
 const key=w+'x'+h
 if(!held.has(key)){
   const c=document.createElement('canvas')
   let ok=false
   try{
     c.width=w;c.height=h
     const p=c.getContext('2d',{alpha:false,willReadFrequently:true})
     p.fillStyle='#fff';p.fillRect(w-1,h-1,1,1)
     ok=p.getImageData(w-1,h-1,1,1).data[0]===255
   }catch{}
   c.width=c.height=0
   held.set(key,ok)
 }
 return held.get(key)
}
export const dataURL=blob=>new Promise((ok,no)=>{
 const reader=new FileReader()
 reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)
})
export const printURL=async(canvas,info,quality)=>dataURL(await printBlob(canvas,info,'image/jpeg',quality))
