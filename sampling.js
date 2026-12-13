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
export function points(u,first,count){
 for(let i=first;i<first+count;i++){
   const offset=1200+5*(i%16);
   u.fill(0,offset,offset+5);
   for(let v=i&4095,j=0;v;v>>=1,j+=5)if(v&1)for(let d=0;d<5;d++)u[offset+d]^=directions[j+d]
 }
}
