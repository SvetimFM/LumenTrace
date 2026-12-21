// The WASM viewfinder presents 8-bit pixels. Classify contour crossings in
// display light, reading immutable rows so results are independent of order.
// Images from the optical shutter never pass through this filter.
const {min,max,abs}=Math
const sat=x=>x<0?0:x>1?1:x
const lum=(a,i)=>(a[i]+2*a[i+1]+a[i+2])*.25

export function edgeAA(data,w,h,strength=1,rows){
 if(!(strength>0)||w<3||h<3)return rows
 const stride=4*w
 if(!rows||rows.length<stride*3)rows=new Uint8ClampedArray(stride*3)
 rows.set(data.subarray(0,2*stride))
 for(let y=1;y<h-1;y++){
   const up=(y-1)%3*stride,mid=y%3*stride,down=(y+1)%3*stride
   rows.set(data.subarray((y+1)*stride,(y+2)*stride),down)
   for(let x=4;x<stride-4;x+=4){
     const p=mid+x
     const l=lum(rows,p-4),r=lum(rows,p+4)
     if(abs(l-r)<20)continue
     const u=lum(rows,up+x),d=lum(rows,down+x)
     if(abs(u-d)<20)continue
     const c=lum(rows,p)
     const dl=l-c,dr=r-c,du=u-c,dd=d-c
     const left=abs(dl)>abs(dr),above=abs(du)>abs(dd)
     const a=left?dl:dr,b=above?du:dd
     if(a*b<=0)continue
     // A genuine step has a dark and a light side on both axes. Reject
     // one-pixel lines, checkerboards, fine texture and smooth gradients.
     const edge=min(abs(a)-abs(left?dr:dl),abs(b)-abs(above?dd:du))
     if(edge<20)continue
     const change=.5*(a+b)
     const dx=left?-4:4,dy=above?up:down
     const far=(lum(rows,dy+x+dx)-c)/change
     const s=(lum(rows,dy+x-dx)-c)/change,t=(lum(rows,(above?down:up)+x+dx)-c)/change
     // Both shoulders on the opposite side of the contour indicate a
     // square corner. A missing far quadrant indicates an isolated stroke.
     const line=sat((far-.35)*2)*sat((.65-min(s,t))*2)
     const confidence=sat((edge-20)/36)*sat((1-abs(a-b)/abs(change))*1.5)
     const weight=strength*line*confidence*(.17+.135*sat(max(s,t)))
     if(weight<=0)continue
     const dest=y*stride+x
     for(let k=0;k<3;k++){
       const v=rows[p+k]
       data[dest+k]=v+weight*(.5*(rows[p+dx+k]+rows[dy+x+k])-v)
     }
   }
 }
 return rows
}

// The motion kernel traces even checkerboard sites. Once all strips arrive,
// interpolate the missing sites along the lower-contrast axis. Working on the
// assembled linear film avoids seams between workers and preserves every ray.
function difference(rgb,a,b){
 return abs(rgb[a]-rgb[b])+2*abs(rgb[a+1]-rgb[b+1])+abs(rgb[a+2]-rgb[b+2])
}
export function resolveChecker(rgb,w,h){
 const pitch=w*3
 for(let y=1;y<h-1;y++){
   for(let x=1-y%2;x<w;x+=2){
     const p=y*pitch+x*3,u=p-pitch,d=p+pitch
     if(!x||x===w-1){
       for(let c=0;c<3;c++)rgb[p+c]=.5*(rgb[u+c]+rgb[d+c])
       continue
     }
     const l=p-3,r=p+3
     const dx=difference(rgb,l,r),dy=difference(rgb,u,d)
     const a=dx*dx,b=dy*dy
     const horizontal=a+b>0 ? .5*b/(a+b) : .25
     const vertical=.5-horizontal
     for(let c=0;c<3;c++)
       rgb[p+c]=horizontal*(rgb[l+c]+rgb[r+c])+vertical*(rgb[u+c]+rgb[d+c])
   }
 }
}

// Decode the same 24-bit RGB return as the temporal resolve. The worker
// sends one record per sampled pixel: material, distance and indirect light.
// Run after assembly so a worker boundary is never a filter boundary.
const returned=Float32Array.from({length:255},(_,i)=>.125*i/(255-i))
const kernel=Float32Array.from({length:9},(_,i)=>1/(1+.16*i))
export function resolveBounces(rgb,tags,w,h){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=3*(y*w+x),tag=tags[i]
   if(!tag)continue
   const z=tags[i+1],tolerance=.006*z+.000003
   let red=0,green=0,blue=0,total=0
   for(let row=Math.max(y-2,0);row<=Math.min(y+2,h-1);row++){
     const dy=row-y
     for(let col=Math.max(x-2,0);col<=Math.min(x+2,w-1);col++){
       const k=3*(row*w+col)
       if(tag!==tags[k]||Math.abs(tags[k+1]-z)>tolerance)continue
       const word=tags[k+2],dx=col-x
       const weight=kernel[dx*dx+dy*dy]
       red+=weight*returned[word&255]
       green+=weight*returned[word>>8&255]
       blue+=weight*returned[word>>16]
       total+=weight
     }
   }
   const word=tags[i+2]
   rgb[i]=Math.max(0,rgb[i]-returned[word&255])+red/total
   rgb[i+1]=Math.max(0,rgb[i+1]-returned[word>>8&255])+green/total
   rgb[i+2]=Math.max(0,rgb[i+2]-returned[word>>16])+blue/total
 }
}
