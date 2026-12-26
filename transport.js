import {lightShare,isModel} from './probe.js?v=1f299a82ae99'
// Below its last share of light a picture needs no optical parent. A drawing
// hands over at 450 nm. Both devices make this test on the same f32 packet.
const drawn=field=>field>0&&Math.fround(field*1e9)<=450
export const beamOnly=params=>params[1372]>0&&params[1373]<=0
export const sectionOnly=params=>params[1372]>0?beamOnly(params):drawn(params[1280])
// Light and beam expose one film in the hand-over between them.
export const mixedBeam=params=>params[1372]>0&&params[1373]>0&&params[1373]<1
// The Model switch covers the first surface with a drawing.
export const drawing=params=>params[1280]>0&&params[1372]<=0&&params[1324]!==12
// Decide before loading a district, with exactly the same two f32
// roundings used by the packet. The hit and its material chart still
// resolve at the requested time. A refracting pane or mounted objective
// needs its parent transform even when the last layer is opaque.
export function opaqueDistrict(s){
 const d=s?.inspect
 if(s?.type!==6||s.orbitProjection||!d?.site||!d.base?.field||d.base.through)return false
 const field=Math.fround(d.field)
 return field>0&&(isModel(s)?drawn(field):lightShare(field)<=0)
}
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

// Painted points per pixel of the screen, along either side.
export const shares=[1,.85,.72,.61,.52,.44,.36,.3].map(Math.fround)
// What is not painted costs the same at every share: at least this much of
// what painting every pixel takes.
const effort=share=>.15+share*share
// A planned frame (optics/recall.py) has a fixed part, which finds the
// surfaces and carries the memory, and a part that grows with its rays. Where
// the GPU reports both, solve for the rays that fill the time. A view whose
// fixed part alone is too slow paints fewer points in each frame and gathers
// them over more frames (optics/persist.wgsl).
export class RayBudget extends FilmBudget {
  constructor({share=1,...options}){
    super(options)
    this.fixed=this.each=null
    this.share=shares.find(s=>s<=share+1e-6)??shares.at(-1)
    this.seen=this.late=this.other=0;this.patience=120
  }
  paint(share){
    if(this.fixed!==null)this.fixed*=effort(share)/effort(this.share)
    this.share=share;this.seen=this.late=0
  }
  // held: how long the frame takes anyway, for example on the processor.
  // share: how much that frame painted, which can still be an older choice.
  measure({rays,traceMs,frameMs,share=this.share},held=0){
    if(!(rays>=0&&traceMs>0&&frameMs>=traceMs&&Number.isFinite(frameMs)))return
    const blend=(old,now)=>old===null?now:old+.2*(now-old)
    // Before the kernel of the rays is compiled a frame only paints.
    if(rays)this.each=blend(this.each,traceMs/rays)
    // Whole points only: 72 % of 2052 pixels are 71.98 %.
    const own=Math.abs(share-this.share)<.02,refused=this.other>6
    // A frame or two at an older share say nothing about this one. A view that
    // never paints what it is asked to, because only rays know its surfaces,
    // has a cost of its own. Then the rays alone have to fit the time.
    this.other=own?0:this.other+1
    if(own&&refused)this.fixed=null
    if(own||refused)this.fixed=blend(this.fixed,frameMs-traceMs)
    if(this.fixed===null)return
    const time=Math.max(this.ms,.9*held)
    if(own)this.repaint(time)
    if(!rays)return
    // An idle GPU lowers its clock, and every ray then seems expensive. Keep
    // a floor under the time for rays, and approach the goal in steps.
    const goal=Math.max(.25*time,time-this.fixed)/this.each/this.pixels
    if(goal>.94&&goal<1.09)return
    this.pixels=Math.round(Math.min(this.max,Math.max(this.min,this.pixels*Math.max(.6,Math.min(1.15,goal)))))
  }
  repaint(time){
    if(++this.seen<(this.fixed>1.4*time?4:12))return
    const at=shares.indexOf(this.share),after=s=>this.fixed*effort(s)/effort(this.share)
    // Paint less only when frames would miss their tick, which keeps the
    // clock of the GPU high: a low clock must not be taken for a slow view.
    if(this.fixed>.95*time&&at<shares.length-1)
      this.paint(shares.find((s,i)=>i>at&&after(s)<=.7*time)??shares.at(-1))
    // The gap to the line above is wider than any error of the estimate, so
    // that a step up never has to be taken back.
    else if(at>0&&after(shares[at-1])<.8*time)this.paint(shares[at-1])
  }
  // Without a GPU clock there is one number for all. Paint less when the
  // fewest rays are still too many, and try more points again after a while.
  record(rays,ms){
    super.record(rays,ms)
    const at=shares.indexOf(this.share),late=ms>1.4*this.ms
    this.seen=late?0:this.seen+1
    this.late=late&&this.pixels===this.min?this.late+1:0
    if(this.late>=6&&at<shares.length-1){
      if(this.tried)this.patience=Math.min(3600,2*this.patience)
      this.tried=false;this.paint(shares[at+1])
    }else if(at>0&&this.seen>=this.patience&&this.pixels>=2*this.min){
      this.tried=true;this.paint(shares[at-1])
    }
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
