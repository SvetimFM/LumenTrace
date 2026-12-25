// Eight octaves of noise as loops, 63 Hz to 8 kHz, each with a mean square of 1: chance in every
// frequency of the octave and nothing beside it, brought into time by a Fourier transform, two
// octaves with each. The end of a loop fades into its beginning.
const {PI,sin,cos,sqrt,abs,min,max,floor,log,log2}=Math
export const centres=[63,125,250,500,1000,2000,4000,8000]
// Lengths without a common measure: the mixture of all eight does not come again for hours.
export const lengths=[128983,127031,122949,118901,114889,110813,106781,102763]
// So many samples of the beginning follow after the end, for whoever reads across it.
export const PAD=512
const SIZE=131072,FADE=2048,TAU=2*PI
export const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
function transform(re,im,C,S){
 for(let i=1,j=0;i<SIZE;i++){
   let b=SIZE>>1
   for(;j&b;b>>=1)j^=b
   j^=b
   if(i<j){const t=re[i],u=im[i];re[i]=re[j];im[i]=im[j];re[j]=t;im[j]=u}
 }
 for(let l=1;l<SIZE;l*=2){
   const q=SIZE/(2*l)
   for(let i=0;i<SIZE;i+=2*l)for(let k=i,t=0;k<i+l;k++,t+=q){
     const c=C[t],s=S[t],a=re[k+l]*c-im[k+l]*s,b=re[k+l]*s+im[k+l]*c
     re[k+l]=re[k]-a;im[k+l]=im[k]-b;re[k]+=a;im[k]+=b
   }
 }
}
export function noiseLoops(rate){
 const out=[],C=new Float64Array(SIZE/2),S=new Float64Array(SIZE/2)
 for(let i=0;i<SIZE/2;i++){C[i]=cos(TAU*i/SIZE);S[i]=sin(TAU*i/SIZE)}
 for(let band=0;band<8;band+=2){
   const re=new Float64Array(SIZE),im=new Float64Array(SIZE),r=dice(band*7919+13)
   for(const second of [0,1]){
     const f=centres[band+second],top=min(f*1.5,.46*rate)
     for(let k=max(1,floor(f*.66*SIZE/rate));k*rate/SIZE<top;k++){
       // Two neighbours share a twelfth of an octave on either side of their border.
       const x=(1.08-abs(2*log2(k*rate/SIZE/f)))/.16
       if(x<=0)continue
       const g=(x>=1?1:sin(x*PI/2))*sqrt(-log(1-.9999*r())),turn=TAU*r(),a=g*cos(turn),b=g*sin(turn)
       // The first octave is the real part of the result, the second the imaginary one.
       if(second){re[k]-=b;im[k]+=a;re[SIZE-k]+=b;im[SIZE-k]+=a}
       else{re[k]+=a;im[k]+=b;re[SIZE-k]+=a;im[SIZE-k]-=b}
     }
   }
   transform(re,im,C,S)
   for(const [i,x] of [re,im].entries()){
     const n=lengths[band+i],loop=new Float32Array(n+PAD)
     // What would come after the end goes out while the beginning comes in.
     for(let k=0;k<n;k++)loop[k]=x[k]
     for(let k=0;k<FADE;k++){const u=k/FADE*PI/2;loop[k]=x[k]*sin(u)+x[(n+k)%SIZE]*cos(u)}
     let e=0
     for(let k=0;k<n;k++)e+=loop[k]*loop[k]
     const g=1/sqrt(e/n)
     for(let k=0;k<n;k++)loop[k]*=g
     for(let k=0;k<PAD;k++)loop[n+k]=loop[k]
     out.push(loop)
   }
 }
 return out
}
