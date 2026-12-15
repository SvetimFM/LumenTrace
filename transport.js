// Work in film area. A change in viewport shape must not silently double
// the ray count. Keep integer grids inside the allocation even at 1px.
export class FilmBudget {
  constructor({pixels,min=1,max=3840*2160,ms=16.67}){
    if(![pixels,min,max,ms].every(Number.isFinite)||min<1||max<min||ms<=0)throw RangeError('Invalid film budget')
    this.min=min;this.max=max;this.ms=ms
    this.pixels=Math.max(min,Math.min(max,pixels))
  }
  grid(width,height){
    if(!Number.isFinite(width+height)||width<=0||height<=0)throw RangeError('Invalid viewport')
    const area=Math.floor(this.pixels),scale=Math.min(1,Math.sqrt(area/(width*height)))
    const w=Math.min(area,Math.max(1,Math.floor(width*scale)))
    return [w,Math.min(Math.floor(area/w),Math.max(1,Math.floor(height*scale)))]
  }
  record(actualPixels,elapsedMs){
    if(!(actualPixels>0&&elapsedMs>0&&Number.isFinite(elapsedMs+actualPixels)))return
    // Bound the cost of an isolated compile/heap growth, then converge
    // quickly after zooming from empty sky into a detailed district.
    const rate=this.ms/elapsedMs
    if(rate>=.9&&rate<=1.1)return
    const next=actualPixels*Math.max(.45,Math.min(1.32,rate))
    this.pixels=Math.min(this.max,Math.max(this.min,Math.round(next)))
  }
}

// One sequence for progressive presentations and tiled exports. A backend
// can batch contiguous samples but cannot restart the sequence at a tile.
export function* passes(total,batch=1){
  if(!Number.isSafeInteger(total)||total<1)throw RangeError('Invalid sample count')
  for(let sample=0;sample<total;){
    const size=typeof batch==='function'?batch():batch
    if(!Number.isSafeInteger(size)||size<1)throw RangeError('Invalid batch size')
    const count=Math.min(size,total-sample)
    yield {sample,count,total,first:sample===0,last:sample+count===total}
    sample+=count
  }
}

export const dimensions=(ar,side)=>[Math.max(1,Math.round(ar>1?side:side*ar)),Math.max(1,Math.round(ar>1?side/ar:side))];
