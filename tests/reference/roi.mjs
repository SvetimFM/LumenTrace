// Independent sample batches. Compare each channel in each region of
// the same scene-linear film before display transforms or compression.
export function quadrants(image,w,h,n){
 const out=Array(12).fill(0)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(x+y*w)*3,j=3*((x>=w/2?1:0)+(y>=h/2?2:0))
   for(let ch=0;ch<3;ch++)out[j+ch]+=4*image[i+ch]/(w*h*n)
 }
 return out
}
export function estimate(series,j){
 const n=series.length
 const mean=series.reduce((a,b)=>a+b[j],0)/n
 const se=Math.sqrt(series.reduce((a,b)=>a+(b[j]-mean)**2,0)/((n-1)*n))
 return {mean,se}
}
