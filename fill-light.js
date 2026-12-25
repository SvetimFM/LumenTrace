// Light that has met a surface before is soft: things that stand side by side
// and face the same way receive nearly the same. A still exposure sends one
// more ray for it from every pixel in every sample. A moving picture measures
// it once for all of them. A few hundred rays per frame say what they find
// where a surface looks, and this file keeps the mean for every kind of
// surface and the way it faces (fillFrom in viewfinder.wgsl).
export const gauges=256,fillTable=564,fillReading=32*gauges
const kinds=4,sides=6,size=4*sides*kinds
// What was found a second ago hardly counts any more.
const keep=.97
export class FillLight{
 constructor(){this.sum=new Float64Array(size);this.world=null}
 // The light of another place says nothing about this one. A place that is
 // only built again, with more or less detail, is still the same.
 at(world,again){
   if(this.world!==world&&!again)this.sum.fill(0)
   this.world=world
 }
 // Eight numbers per ray: the light that it found, the kind of surface that it
 // left or -1, the way that faces, and one that means nothing.
 add(found){
   const {sum}=this
   for(let i=0;i<size;i++)sum[i]*=keep
   for(let i=0;i+7<found.length;i+=8){
     const kind=found[i+3]
     if(!(kind>=0&&kind<kinds)||!Number.isFinite(found[i]+found[i+1]+found[i+2]))continue
     for(let axis=0;axis<3;axis++){
       const n=found[i+4+axis],w=n*n,k=4*(sides*Math.floor(kind)+2*axis+(n>0?0:1))
       for(let c=0;c<3;c++)sum[k+c]+=w*found[i+c]
       sum[k+3]+=w
     }
   }
 }
 // Per kind and side: the mean light times how sure it is, and that.
 write(params,at=fillTable){
   for(let k=0;k<size;k+=4){
     const n=this.sum[k+3],share=1/(n+8)
     for(let c=0;c<3;c++)params[at+k+c]=this.sum[k+c]*share
     params[at+k+3]=n*share
   }
 }
}
