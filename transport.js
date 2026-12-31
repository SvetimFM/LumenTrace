import {lightShare,isModel} from './probe.js?v=a24778a34563'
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
    this.held=new Float32Array(12);this.slot=0
    this.recent=new Float64Array(8);this.write=0
  }
  paint(share){
    if(this.rasterRoom&&share<this.share){
      // A step that had to be undone within a few seconds was
      // underestimated. Remember the failed level even if we step
      // back by two or three grids, then return from below.
      const from=this.previous
      if(from&&from.share<this.share&&this.slot-from.at<=72){
        this.rejected??=[]
        this.rejected[shares.indexOf(this.share)]={cost:this.fixed,until:this.slot+360}
      }
    }
    // Use the measured cost on both sides of a change. A preceding
    // high grid can be informative even when dropping to a smaller one.
    if(this.rasterRoom){
      this.previous=this.seen>=4&&this.fixed>0?{cost:this.fixed,share:this.share,at:this.slot}:null
    }
    if(this.fixed!==null)this.fixed*=effort(share)/effort(this.share)
    this.share=share;this.seen=this.late=0;this.recent.fill(0)
  }
  // held: how long the frame takes anyway, for example on the processor.
  // share: how much that frame painted, which can still be an older choice.
  measure({rays,traceMs,frameMs,share=this.share},held=0){
    if(!(rays>=0&&traceMs>=0&&(!rays||traceMs>0)&&frameMs>0&&frameMs>=traceMs&&Number.isFinite(frameMs)))return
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
    if(own||refused){
      let cost=frameMs-(rays?traceMs:0)
      if(own&&!rays){
        // Limit an overrun to the slowest recent measurement
        // at this grid. One stalled presentation can otherwise take
        // away two detail levels. Keep the raw value in the window
        // so a sustained increase is counted on its second frame.
        const peak=Math.max(...this.recent)
        this.recent[this.write++%this.recent.length]=cost
        if(peak)cost=Math.min(Math.max(this.ms,peak),cost)
      }else this.recent.fill(0)
      this.fixed=blend(this.fixed,cost)
    }
    if(this.fixed===null)return
    // A sustained CPU cost can leave more room for the GPU. One late
    // callback or scene upload cannot. Upsizing on just those frames
    // destroys the history targets exactly when they are most needed.
    this.held[this.slot++%this.held.length]=Number.isFinite(held)?held:0
    const time=Math.max(this.ms,.9*Math.min(...this.held))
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
    else if(at>0&&after(shares[at-1])<.8*time&&this.permits(at-1))this.paint(shares[at-1])
  }
  permits(i){
    const last=this.rasterRoom&&this.rejected?.[i]
    // A larger allowance can now fit even the measured cost.
    return !last||this.slot>=last.until||last.cost<.8*this.ms
  }
  // In a raster view, shadow maps and geometry can take most of the
  // frame even at low density. Estimate the cost per unit of sampled
  // area from two successive grids. Keep half the original estimate
  // because the camera may have moved. The ordinary rule still
  // reduces work on overrun.
  tryFiner(){
    const at=shares.indexOf(this.share)
    if(at<=0||this.other||!this.fixed||this.seen<36)return
    const next=shares[at-1],last=this.previous
    if(!this.permits(at-1))return
    let slope=this.fixed/effort(this.share)
    if(last&&last.share!==this.share&&this.slot-last.at<360){
      const measured=(this.fixed-last.cost)/(this.share**2-last.share**2)
      slope=.5*(slope+Math.min(slope,Math.max(0,measured)))
    }
    const cost=this.fixed+slope*(next**2-this.share**2)
    // Keep half the original gap between rising at 80% and falling
    // at 95%.
    if(cost<.875*this.ms)this.paint(next)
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

// RayBudget sizes the moving samples. Film history, the final lens and
// presentation still have a cost at every output pixel. On a high-DPI
// screen it can be cheaper *and* sharper to spend that time on new samples.
// Change this second grid only under sustained pressure, one step at a
// time. Refinements, native views and photos never consult this controller.
export class StreetBudget {
  constructor(area,touch,fast,rasterOnly=false){
    this.touch=touch
    this.rasterOnly=rasterOnly
    this.headroom=0
    this.missed=0
    this.max=area
    this.min=Math.min(area,touch?640000:800000)
    this.area=Math.min(area,touch?1200000:3200000)
    this.fast=fast
    this.raster=fast
    this.high=this.low=this.late=this.spare=0
    this.fraction=touch&&!fast?.96:.8
    this.scale=1
    this.count=this.total=this.falling=this.rising=0
  }
  // Spacing between reflection samples, in surface pixels. Start a
  // touch device at an intermediate step. After a slow window give
  // the time back immediately, then try the middle step before the
  // full reflection and the optional high-density presentation.
  get reflection(){
    if(this.scale<1||this.headroom<=-3)return 2
    if(this.headroom<0||this.touch&&this.headroom===0)return 1.5
    return 1
  }
  // Two slow windows reduce the moving budget. Release the
  // extra coverage layers at the same time. The ordinary surface
  // grid and its history continue while the frame rate recovers.
  get surfaceDetail(){return this.scale>=1}
  // The display can have room for a larger print even when lighting
  // another grid of surfaces would miss the frame. Leave the temporal
  // image and its history in place. This limit only covers the last
  // pass, the one that builds pixels for a high-density screen.
  presentation(width,height,aspect=width/height){
    if(this.headroom<1||this.scale<1)return null
    const area=Math.min(this.max,this.touch?1536*1024:2160*1440)
    if(area<=1.12**2*width*height)return null
    // Size the canvas from the camera's aspect. A rounded history
    // dimension must not make a row appear and disappear on screen.
    if(this.screenAspect!==aspect){
      let lo=1,hi=3840
      while(lo<hi){
        const side=(lo+hi+1)>>1
        const [w,h]=dimensions(aspect,side)
        if(w*h<=area)lo=side
        else hi=side-1
      }
      this.screenAspect=aspect
      this.screen=dimensions(aspect,lo)
    }
    return this.screen
  }
  allowance(target){
    return this.fraction*this.scale*1000/target
  }
  // Timestamp queries end before the browser presents the frame. Count
  // the time from submission or the previous completion, whichever is
  // later. A pause for input is free. An occasional stalled fence is
  // clipped so that it cannot cost a whole street its detail.
  pace(budget,target,service){
    if(!(service>0&&Number.isFinite(service)))return
    const mobile=this.rasterOnly&&this.touch&&target===30
    const room=mobile||this.rasterOnly&&!this.touch&&target>30&&target<=40
    if(budget)this.rasterRoom=budget.rasterRoom=room
    const limit=1000/Math.min(28,.9*target)
    this.total+=Math.min(service/limit,2)
    if(service>1000/24)this.missed++
    if(++this.count<24)return
    const mean=this.total/this.count,missed=this.missed
    this.count=this.total=this.missed=0
    // Raster has no secondary paths to reserve time for.
    // Spend some of the margin above 30 Hz on more surface samples.
    // A touch device already targets 30 Hz. Stay under 31 ms and
    // withdraw the extra work after two slow or uneven windows.
    const cap=mobile?1.16:room?Math.min(1.32,target/30):1
    // Use the same service clock for the optional final enlargement.
    // Start after a quiet window. A slow one costs at least four
    // quiet windows before another trial, to avoid resizing repeatedly.
    // Speed and Detail may also have a budget for secondary light.
    // Do not spend the requested frame interval on enlargement.
    const quiet=this.rasterOnly ? .8 : Math.min(.8,.98*1000/(target*limit))
    const full=this.rasterOnly ? .92 : Math.min(.92,1.12*1000/(target*limit))
    if(mean>full||missed>=3)this.headroom=-3
    else if(mean<quiet&&missed<=1)this.headroom=Math.min(1,this.headroom+1)
    // A completion fence can tell whether there is room on the
    // display even when it cannot separate ray time from lighting.
    if(!budget)return
    const extra=this.scale>1
    const over=mean>1||extra&&(mean>(mobile ? .88 : .925)||missed>=3)
    this.falling=over?this.falling+1:0
    const spare=this.scale<1?mean<.84:mean<(room ? .8 : .765)&&missed<=(mobile?2:1)
    this.rising=spare&&!over?this.rising+1:0
    if(this.falling>=2||this.rising>=3){
      if(this.falling)this.scale=Math.max(extra?1:.68,this.scale*.85)
      else this.scale=Math.min(this.scale<1?1:cap,this.scale*1.10)
      budget.ms=this.allowance(target)
      // Wait for two increases of the allowance. Only take a single
      // step per 72 queue completions.
      if(room&&this.rising&&this.scale>1.1)budget.tryFiner?.()
      this.falling=this.rising=0
    }
  }
  record(budget,reading){
    if(!reading||this.last===reading.submitted||!(reading.frameMs>0))return
    this.last=reading.submitted
    const {frameMs,traceMs,rays,share}=reading,ms=budget.ms
    const fixed=frameMs-(rays?traceMs:0)
    const steady=Math.abs(share-budget.share)<.02
    const blocked=budget.other>6
    if(!steady&&!blocked)return
    // Before shrinking a crowded street further, trade the secondary
    // light paths for direct illumination, shadows and mirrored views.
    // Do not count frames that are still waiting for the path kernel.
    if(!this.fast&&steady){
      const least=fixed+budget.min*(budget.each??0)
      this.late=!this.raster&&rays&&share<.55&&least>ms*.98?this.late+1:0
      this.spare=this.raster&&!rays&&share>.58&&least<ms*.8?this.spare+1:0
      if(this.late>=6||this.spare>=48){
        this.raster=!this.raster
        this.high=this.low=this.late=this.spare=0
        return
      }
    }
    // A driver may not support retaining surfaces at a smaller share.
    // In that case even a request for fewer points still paints all of them.
    // The raster time includes the full-size history and the lens.
    // A sparse surface grid can still support a native display.
    const limit=this.rasterRoom&&!blocked&&!rays&&this.scale>=1?ms:.83*ms
    this.high=(blocked||share<.45)&&fixed>limit?this.high+1:0
    this.low=steady&&share>.83&&fixed<ms*.64?this.low+1:0
    if(this.high>=10&&this.area>this.min){
      this.area=Math.max(this.min,Math.round(this.area*.7));this.high=this.low=0
    }else if(this.low>=90&&this.area<this.max){
      this.area=Math.min(this.max,Math.round(this.area*1.3));this.high=this.low=0
    }
  }
}

// Between a full RGBA film and strips, compact single-sample
// instants into a three-word sum. Include two completion flags
// per mapping and a 4 MiB scratch film for one dispatch.
export const transferPixels=262144
export const stripPixels=196608
export const stackBytes=n=>12*n+8*Math.ceil(n/transferPixels)
export function shutterStack(w,h,cap,split){
 const area=w*h
 if(!split||area<=cap||area>5*cap)return null
 const budget=16*(cap-transferPixels)
 const full=stackBytes(area)
 if(full<=budget)return {rows:h,bytes:full,capacity:full}
 // Leave room to transfer a strip of the remaining rows. A
 // storage binding may start only at a multiple of 256 bytes.
 const tail=stackBytes(stripPixels),limit=Math.floor((budget-tail)/256)*256
 if(limit<=0)return null
 const slots=Math.floor(limit/12)
 const rows=Math.floor((limit-8*Math.ceil(slots/transferPixels))/(12*w))
 if(rows*w<=transferPixels||rows<shutterRows(w,h,cap,split))return null
 const bytes=stackBytes(rows*w)
 const offset=Math.ceil(bytes/256)*256
 return {rows,bytes,tail,offset,capacity:offset+tail}
}

// For repeatable fixed-camera studio exposures, finish a range of
// sensor rows at all times before preparing the next one. Size a
// range for the ordinary film and spread the remainder evenly.
// Indicate zero when the original one-pass schedule is preferable.
export function shutterSpan(w,h,cap,count){
 const area=w*h
 if(count<3||area<=cap||area>5*cap||cap<1048576||w>cap)return 0
 if(stackBytes(area)<=16*(cap-transferPixels))return 0
 const parts=Math.ceil(h/Math.floor(cap/w))
 return Math.ceil(h/parts)
}

// A device without the compact sum can still keep ordinary rows.
export function shutterRows(w,h,cap,split){
 if(w*h<=cap)return h
 // For a very large negative less than a fifth would stay on the
 // GPU. Keep the small allocation beside that much host memory.
 if(!split||w*h>5*cap)return 0
 return Math.max(0,Math.floor((cap-stripPixels)/w))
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
