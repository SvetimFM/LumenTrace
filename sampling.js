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
// shift is the one farthest from where the last frames have looked, on the
// surfaces as they have moved since, judged at 12 places of the picture.
const judges=12,kept=12,choices=32
export class Shifts{
 constructor(){this.clear()}
 clear(){this.past=[];this.turn=0}
 // u: camera of this frame and the last (dist/temporal.js), for w x h points
 next(u,w,h,share){
   const {past}=this,turn=this.turn++
   if(u[1039]<.5||this.share!==share||this.w!==w||this.h!==h)past.length=0
   Object.assign(this,{share,w,h})
   if(past.length){
     const flow=this.flow(u,w,h)
     for(const at of past)for(let i=0;i<at.length;i++)at[i]+=flow[i]
   }
   let best=[0,0],least=Infinity
   for(let k=0;k<choices;k++){
     const x=(turn*.41+k*.7548776662466927)%1,y=(turn*.73+k*.5698402909980532)%1
     let cost=0
     for(let j=0;j<judges&&cost<least;j++){
       let sum=0,weight=1
       for(let i=past.length-1;i>=0;i--,weight*=.94){
         const at=past[i];let dx=x-at[2*j],dy=y-at[2*j+1]
         dx-=Math.round(dx);dy-=Math.round(dy)
         const near=1-1.1*(dx*dx+dy*dy)/(share*share)
         if(near>0)sum+=weight*near*near*near
       }
       cost+=sum*sum
     }
     if(cost<least){least=cost;best=[x,y]}
   }
   if(past.length>=kept)past.shift()
   past.push(Float64Array.from({length:2*judges},(_,i)=>best[i&1]))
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
     const x=((j%4+.5)/4-.5)*w,y=((Math.floor(j/4)+.5)/3-.5)*h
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
