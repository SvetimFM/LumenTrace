// Finalize an unpublished threaded hierarchy. An intermediate box nearly
// as large as its parent rejects few rays. Promote its children, preserving
// DFS order (including coincident hits), chart indices and primitive order.
// The caller places the payload after the short tree. Never compact a BVH
// that will be refitted using its original binary topology.
export function compactBounds(a,ratio,omit){
 if(!a[0]||a[0]<3&&!omit)return 0
 let count=0,dropped=0
 function copy(j,parentArea){
   const end=a[j+3],leaf=a[j+7],before=dropped
   if(leaf&&omit?.(leaf)){
     dropped++
     return 4+8*end
   }
   let area=0
   if(!leaf){
     const x=a[j+4]-a[j],y=a[j+5]-a[j+1],z=a[j+6]-a[j+2]
     area=x*y+y*z+z*x
   }
   const keep=leaf||area<ratio*parentArea
   const dst=4+count*8
   if(keep){
     if(dst!==j)for(let i=0;i<8;i++)a[dst+i]=a[j+i]
     count++
   }
   if(!leaf)for(let i=j+8;i<4+8*end;)i=copy(i,keep?area:parentArea)
   if(keep&&dropped!==before){
     // Refit only ancestors of retired leaves. An empty branch vanishes
     // along with its descendants. Other subtrees retain their threads.
     const stop=4+8*count
     if(dst+8===stop){count--;return 4+8*end}
     for(let c=0;c<3;c++){
       let l=a[dst+8+c],h=a[dst+12+c]
       for(let k=4+a[dst+11]*8;k<stop;k=4+a[k+3]*8){
         l=Math.min(l,a[k+c]);h=Math.max(h,a[k+4+c])
       }
       a[dst+c]=l;a[dst+4+c]=h
     }
   }
   if(keep)a[dst+3]=count
   return 4+8*end
 }
 copy(4,Infinity)
 const trim=(a[0]-count)*8
 if(!trim)return 0
 a[0]=count
 for(let k=11;k<4+8*count;k+=8)if(a[k])a[k]-=trim
 a[1]-=trim
 return trim
}
