// The largest built-in installation has 16 parts. Keep this allowance
// separate from the user's 24 props, including when objects are reordered.
// A duplicate is always a new user prop.
export const userProps=24,installedParts=16,maxDistrictProps=userProps+installedParts
export function propCapacity({objects}){
 let parts=0
 for(const o of objects)if(o.letterPart||o.rainPart)parts++
 return Math.min(maxDistrictProps,userProps+parts)
}
// Array indices are editor handles, never surface addresses. Legacy objects
// start in their original order. Assign numbers before the first removal.
// Reserve authored identities before allocating any replacements. In
// particular a pasted instance must not take the next original's tag.
export function entityTags({objects,nextEntity}){
 const wanted=objects.map((o,i)=>o.entity??i)
 let next=Math.max(nextEntity??0,...wanted.map(n=>n+1))
 const used=new Set()
 const tags=wanted.map(n=>{
   if(used.has(n))return next++
   used.add(n)
   return n
 })
 return [next,...tags]
}
export function identify(scene){
 const [next,...tags]=entityTags(scene)
 for(const [i,o] of scene.objects.entries())o.entity=tags[i]
 scene.nextEntity=next
}
export function removeEntity(s,index){
 if(s.inspect||index<s.objects.length-1)identify(s)
 else s.nextEntity??=s.objects.length
 const [gone]=s.objects.splice(index,1)
 if(gone&&gone.entity!=null&&s.inspect?.site?.object===gone.entity)delete s.inspect
}
export function appendEntity(s,item){
 if(s.inspect)identify(s)
 s.nextEntity??=s.objects.reduce((n,o,i)=>Math.max(n,(o.entity??i)+1),0)
 item.entity=s.nextEntity++
 s.objects.push(item)
}
