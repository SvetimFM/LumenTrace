// Both optics tables fill the same east/south polygons at cell centres.
// X and Y convert metres to grid coordinates. The destination may carry
// packed light-table colours or physical refractive indices.
export function planFill(words,W,H,X,Y){
 return function fill(points,ink){
   const edges=[]
   let lo=H,hi=0
   for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
     const x=X(points[i]),y=Y(points[i+1]),u=X(points[j]),v=Y(points[j+1])
     if(v===y)continue
     edges.push([x,y,(u-x)/(v-y),Math.min(y,v),Math.max(y,v)])
     lo=Math.min(lo,y,v);hi=Math.max(hi,y,v)
   }
   const intersections=[]
   for(let y=Math.max(0,Math.ceil(lo-.5));y<Math.min(H,hi-.5);y++){
     const v=y+.5
     intersections.length=0
     for(const [x,a,dx,l,r] of edges)if(v>=l&&v<r)intersections.push(x+(v-a)*dx)
     intersections.sort((a,b)=>a-b)
     for(let i=1;i<intersections.length;i+=2){
       const a=Math.max(0,Math.round(intersections[i-1])),b=Math.min(W,Math.round(intersections[i]))
       if(b>a)words.fill(ink,y*W+a,y*W+b)
     }
   }
 }
}
