// A local Gallery print is an immutable resource, separate from the
// serializable cloth recipe. The source and each mutable consumer have
// their own bytes. A device compares the resource handle before reading
// it, so a pose change never copies or uploads another 4 MiB image.
const bound=new WeakMap()
const luminance=(a,i)=>(.21*a[i]+.72*a[i+1]+.07*a[i+2])/255
class Print {
 constructor(source){
   const bytes=source instanceof Uint8ClampedArray?new Uint8ClampedArray(source):new Uint8Array(source)
   this.read=()=>bytes.slice()
   this.light=i=>luminance(bytes,i)
   Object.freeze(this)
 }
}
export const sealPrint=image=>!image||image instanceof Print?image:new Print(image)
export const imageRef=(owner,key='art')=>bound.get(owner)??owner?.[key]
export const imageBytes=image=>image instanceof Print?image.read():image
export const imageLight=(image,i)=>image instanceof Print?image.light(i):luminance(image,i)

export function bindPrint(owner,image,key='texture'){
 // Plain typed arrays are still valid on editable solvers and portraits.
 if(!(image instanceof Print)){owner[key]=image;return}
 bound.set(owner,image)
 Object.defineProperty(owner,key,{configurable:true,enumerable:false,
   get(){return image.read()},
   set(next){
     bound.delete(owner)
     delete owner[key]
     owner[key]=next
   }
 })
}
