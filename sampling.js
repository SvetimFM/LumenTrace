// Five Sobol dimensions. The 12 direction columns span 4,096 camera samples.
// WASM evaluates one point per strip. GPU batches share up to sixteen points.
export const directions=new Float32Array(60);
const params=[[0,[]],[0,[1]],[1,[1,3]],[1,[1,3,1]],[2,[1,1,1]]];
for(let [d,[a,m]] of params.entries()){
 const s=m.length;
 for(let j=0;j<12;j++){
   const k=j*5+d;
   if(!s||j<s)directions[k]=(m[j]||1)<<(15-j);
   else{
     const v=directions[k-s*5];
     let t=v^(v>>s);
     for(let p=1;p<s;p++)if(a&(1<<(s-1-p)))t^=directions[k-p*5];
     directions[k]=t
   }
 }
}
// filmPoint() computes x and y by recurrence in the strip kernel. The
// other three dimensions take exactly [1164,1200). The GPU's mutable
// 16 × 5 window at [1200,1280) must never replace any part of that table.
export const stripDirections=directions.filter((_,i)=>i%5>=2)

// A stratum is reused for many bands of a film. Cache the 12-bit sequence
// once (40 KiB), growing by one direction column at each doubling.
let sequence
export function points(u,first,count){
 if(!sequence){
   sequence=new Uint16Array(4096*5)
   for(let bit=0;bit<12;bit++){
     const base=5<<bit
     for(let k=0;k<base;k++)sequence[base+k]=sequence[k]^directions[bit*5+k%5]
   }
 }
 for(let i=first;i<first+count;i++){
   const dst=1200+5*(i&15),src=5*(i&4095)
   for(let d=0;d<5;d++)u[dst+d]=sequence[src+d]
 }
}

// A live frame can paint fewer points than the screen has pixels, all moved by
// one shift inside their cells (optics/persist.wgsl). Any fixed order of
// shifts runs in step with a pan of the right speed, and then half of every
// surface is never seen. How the picture moves is known, though. So the next
// shift minimizes overlap with recent samples after moving them along
// with their surfaces, judged at 24 places across the picture.
const judges=24,kept=12,choices=24,lags=12
// A fixed camera observes the same sample phase across the whole
// field. When every retained shift has that property, one place
// suffices. Spend part of the savings on a longer record instead.
function fixedCamera(u){
 if(u[1]!==6||u[1139]||u[1058]||u[1059]||u[1060]||u[1061]!==u[1112])return false
 for(let k=1040;k<1049;k++)if(u[k]!==u[k+9])return false
 return true
}
export class Shifts{
 constructor(){this.clear()}
 clear(){this.past=[];this.turn=0;this.rest=0}
 // u: camera of this frame and the last (dist/temporal.js), for w x h points
 next(u,w,h,share){
   const {past}=this
   if(u[1039]<.5||this.share!==share||this.w!==w||this.h!==h){past.length=0;this.turn=0}
   const turn=this.turn++
   Object.assign(this,{share,w,h})
   // The sparse street scales (30% through 61%) need the longer
   // sampling pattern. A turn, zoom or new view ends the run.
   const fixed=past.length>0&&share<.68&&fixedCamera(u)
   this.rest=fixed?this.rest+1:0
   const settled=fixed&&this.rest>=past.length
   if(!fixed&&past.length){
     // Only the recent shifts have to follow a moving camera.
     if(past.length>kept)past.splice(0,past.length-kept)
     const flow=this.flow(u,w,h)
     for(const at of past)for(let i=0;i<at.length;i++)at[i]+=flow[i]
   }

   // Overlap integral of two Gaussian samples on a repeating grid.
   // Integrating their product halves the exponent, and the two
   // axes separate. Tabulate once per scale, using symmetry.
   if(past.length&&this.lastScale!==share){
     this.lastScale=share
     const a=5.8*Math.LN2/(2*share*share)
     const g=this.pairs=new Float32Array(1024)
     for(let i=0;i<=512;i++){
       const f=i/1024
       let sum=0
       for(let j=-2;j<=2;j++)sum+=Math.exp(-a*(f+j)*(f+j))
       g[i]=g[-i&1023]=sum
     }
   }
   // Shifts at two different times can line up with a moving object.
   // If the same displacement occurs twice over equal time
   // spans a, separated by b frames, both pairs can sample the
   // same spot on an object travelling at that speed. Apply
   // a small extra overlap cost at that predicted shift. Swapping a
   // and b gives the same prediction, so count each pair once.
   const n=past.length
   let repeats=0
   if(settled){
     this.forecast??=new Float64Array(lags*(lags+1))
     for(let a=1;a<=lags&&a+a<=n;a++)for(let b=a;b<=lags&&a+b<=n;b++){
       const p=past[n-a],q=past[n-b],r=past[n-a-b]
       this.forecast[repeats++]=p[0]+q[0]-r[0]
       this.forecast[repeats++]=p[1]+q[1]-r[1]
     }
   }
   // With no prior image, look through the centre of every pixel.
   const g=this.pairs
   let best=[.5,.5],least=Infinity
   const sites=settled?1:judges
   const extra=settled?8:0
   let local=best
   for(let k=0;past.length&&k<choices+extra;k++){
     let x,y
     if(k<choices){
       x=(.5+turn*.41+k*.7548776662466927)%1
       y=(.5+turn*.73+k*.5698402909980532)%1
     }else{
       // Search around the best point along the two axes.
       // Wrap across the cell boundary like the Gaussian below.
       const i=k-choices
       if(i%4===0)local=best
       const step=(i&1?-1:1)/(16<<(i>>2))
       x=(1+local[0]+(i&2?0:step))%1
       y=(1+local[1]+(i&2?step:0))%1
     }
     let cost=0
     for(let j=0;j<sites&&cost<least;j++){
       let sum=0,weight=1
       for(let i=past.length-1;i>=0;i--,weight*=0.94){
         const at=past[i],dx=Math.round(1024*(x-at[2*j])),dy=Math.round(1024*(y-at[2*j+1]))
         sum+=weight*g[dx&1023]*g[dy&1023]
       }
       cost+=sum
     }
     if(settled){
       let risk=0
       for(let i=0;i<repeats;i+=2){
         const dx=Math.round(1024*(x-this.forecast[i])),dy=Math.round(1024*(y-this.forecast[i+1]))
         risk+=g[dx&1023]*g[dy&1023]
       }
       cost+=.035*risk
     }
     if(cost<least){least=cost;best=[x,y]}
   }
   const sample=past.length>=(settled?48:kept)?past.shift():new Float64Array(2*judges)
   for(let i=0;i<sample.length;i++)sample[i]=best[i&1]
   past.push(sample)
   return best.map(v=>v-.5)
 }
 // How far the picture has moved since the last frame, in cells.
 flow(u,w,h){
   const dot=(a,i)=>a[0]*u[i]+a[1]*u[i+1]+a[2]*u[i+2],out=new Float64Array(2*judges),side=Math.max(w,h)
   // Over the globe the lens can be shifted, all lengths have a unit of 512 m and the
   // ground curves away. From high above it is all there is to see.
   const air=u[1]===12,[sx,sy,tx,ty]=air?[u[1334]*w,-u[1335]*h,u[1160]*w,-u[1161]*h]:[0,0,0,0]
   const away=d=>{
     const n=Math.hypot(...d);if(!air)return u[35]/n
     const R=6371e3/512,up=u[1819]*1000/512,b=-d[1]/n*(R+up),c=up*(2*R+up),disc=b*b-c
     return b>0&&disc>0?c/(b+Math.sqrt(disc))/n:1e9
   }
   for(let j=0;j<judges;j++){
     // Distinct rows and columns sample the different speeds
     // near the edge of a wide lens, even along a pure pan.
     const x=((j+.5)/judges-.5)*w,y=((j*7%judges+.5)/judges-.5)*h
     // Through the window onto a tracked place (dist/surface-frame.js).
     if(u[1139]){
       out[2*j]=x-u[1140]*x-u[1141]*y-u[1144]*side;out[2*j+1]=y-u[1142]*x-u[1143]*y-u[1145]*side
       continue
     }
     const d=[0,1,2].map(k=>u[1040+k]*u[1061]+u[1043+k]*(x-sx)-u[1046+k]*(y-sy)),far=away(d)
     const v=d.map((c,k)=>c*far+u[1058+k]),z=Math.max(1e-6,dot(v,1049))
     out[2*j]=x-tx-dot(v,1052)*u[1112]/z;out[2*j+1]=y-ty+dot(v,1055)*u[1112]/z
   }
   return out
 }
}
