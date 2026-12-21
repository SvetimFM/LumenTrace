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
