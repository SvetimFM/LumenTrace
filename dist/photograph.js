// Export a strict allowlist. Never serialize scene objects, private map
// coordinates, lamp edits, image assets, browser data or arbitrary labels.
const encode=s=>new TextEncoder().encode(s)
const bytes=(...n)=>Uint8Array.of(...n)
const word=n=>bytes(n>>>24,n>>>16,n>>>8,n)
function record(info){
 const {id,parent,core,coreDistance,material,level,title,atom,note,science,fallback}=info
 return {id,parent,core,coreDistance,material,level,title,atom,note,science:!!science,fallback:!!fallback}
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
     const label=models.some(m=>m.science)?'Illustrative model below optical resolution. Nominal scales only.':'Simulated exposure.'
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
export async function printBlob(canvas,info,type='image/jpeg',quality=.97){
 const blob=await new Promise((ok,no)=>canvas.toBlob(
   value=>value?ok(value):no(Error('Image encoding failed')),type,quality))
 return annotate(blob,info)
}
export const dataURL=blob=>new Promise((ok,no)=>{
 const reader=new FileReader()
 reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)
})
export const printURL=async(canvas,info,quality)=>dataURL(await printBlob(canvas,info,'image/jpeg',quality))
