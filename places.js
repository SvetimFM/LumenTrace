import {complete} from './facts.js?v=a24778a34563'
export const places=new Map();
export function attach(key,data){
 // Gaps of a mapped record are filled here once, before anyone reads it.
 complete(data)
 // The bundled map gives the water outline without elevations. Match its
 // canal datum to the Rialto's 1.25 m quay. A measured shore keeps its levels.
 if(key==='venice'&&!data.relief&&!data.ground&&data.canalLevel==null&&
     data.water?.some(([kind,,y])=>kind==='canal'&&y==null)){
   data.canalLevel=-1.25
   // A side basin labelled as a pond can share an open edge with a
   // canal. Otherwise a ledge at street height seals the mouth. Keep
   // isolated pools and water outside the district at their own levels.
   const edges=new Set()
   const bank=(p,visit)=>{
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
       if(visit(p[j]+','+p[j+1],p[i]+','+p[i+1]))return true
     return false
   }
   for(const [kind,p,y] of data.water)if(kind==='canal'&&y==null)
     bank(p,(a,b)=>{edges.add(a+'|'+b)})
   data.water=data.water.map(q=>{
     const [kind,p,y]=q
     if(y!=null)return q
     if(kind==='canal'||kind==='pond'&&bank(p,(a,b)=>edges.has(b+'|'+a)||edges.has(a+'|'+b)))
       return [kind,p,data.canalLevel,...q.slice(3)]
     return q
   })
 }
 places.delete(key);places.set(key,data)
 // Bundled starts stay local. Undo entries and saved photos retain their own references.
 if(places.size>18)for(const k of places.keys())if(k.startsWith('pin-')||k.includes('/')){places.delete(k);break}
 return data
}
