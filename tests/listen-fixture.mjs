// Measuring instruments for sound, with nothing of dist/ in them: a Fourier transform, a
// sound level meter with the curve A out of the table of the standard, octaves, the time that
// a room rings. What the page plays is judged by these.
const {PI,cos,exp,sin,log10,log2,sqrt,max,min,floor,abs,pow}=Math
export function fft(re,im){
 const n=re.length
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let l=2;l<=n;l<<=1){
   const c=cos(2*PI/l),s=-sin(2*PI/l),h=l>>1
   for(let i=0;i<n;i+=l){
     let u=1,v=0
     for(let k=i;k<i+h;k++){
       const x=re[k+h]*u-im[k+h]*v,y=re[k+h]*v+im[k+h]*u
       re[k+h]=re[k]-x;im[k+h]=im[k]-y;re[k]+=x;im[k]+=y
       const t=u*c-v*s;v=u*s+v*c;u=t
     }
   }
 }
}
// IEC 61672-1, table 3: thirds of an octave from 20 Hz to 20 kHz.
const third=[-50.5,-44.7,-39.4,-34.6,-30.2,-26.2,-22.5,-19.1,-16.1,-13.4,-10.9,-8.6,-6.6,-4.8,-3.2,-1.9,-.8,0,.6,1,1.2,1.3,1.2,1,.5,-.1,-1.1,-2.5,-4.3,-6.6,-9.3]
export const tableA=f=>{const u=max(0,min(29.999,10*log10(f/1000)+17)),i=floor(u);return third[i]+(third[i+1]-third[i])*(u-i)}
// The mean power spectrum in windows of n samples.
export function spectrum(x,rate,n=4096){
 const p=new Float64Array(n/2);let count=0
 for(let at=0;at+n<=x.length;at+=n/2){
   const re=new Float64Array(n),im=new Float64Array(n)
   for(let i=0;i<n;i++)re[i]=x[at+i]*(.5-.5*cos(2*PI*i/n))
   fft(re,im);count++
   for(let k=1;k<n/2;k++)p[k]+=(re[k]*re[k]+im[k]*im[k])*2/(n*n*.375)
 }
 return {p:p.map(v=>v/max(1,count)),hz:rate/n}
}
const dB=v=>10*log10(max(v,1e-20)/4e-10)
export function octaves(x,rate){
 const {p,hz}=spectrum(x,rate),out=Array(8).fill(0)
 for(let k=1;k<p.length;k++){const b=Math.round(log2(k*hz/62.5));if(b>=0&&b<8)out[b]+=p[k]}
 return out.map(dB)
}
export function meter(x,rate){
 const {p,hz}=spectrum(x,rate);let e=0
 for(let k=1;k<p.length;k++)e+=p[k]*pow(10,tableA(k*hz)/10)
 return dB(e)
}
// Schroeder's integral: from 5 to 25 dB below the beginning, times three.
export function ringing(x,rate,from=0){
 let sum=0;const e=new Float64Array(x.length)
 for(let i=x.length-1;i>=from;i--)e[i]=sum+=x[i]*x[i]
 const at=d=>{for(let i=from;i<x.length;i++)if(e[i]<e[from]*pow(10,-d/10))return i;return x.length}
 return 3*(at(25)-at(5))/rate
}
// What ringing(band()) reads from a room that rings exactly for rt, eight octaves and straight lines
// between them, from `late` seconds after the blow on. The filter lets some of the octave next door
// by, and where that one rings longer even a perfect room reads too long. Worked out, not played:
// every frequency dies at its own pace, and the filter weighs them.
export function exact(rt,b,late=.025){
 const parts=Array.from({length:241},(_,i)=>{
   const o=b-2+i/60,f=62.5*2**o,q=min(6.999,max(0,o)),k=floor(q),t=rt[k]+(rt[k+1]-rt[k])*(q-k)
   return [[.8,.93,1.08,1.25].reduce((g,s)=>{const c=62.5*2**b*s;return g/(1+9*(f/c-c/f)**2)},1)*t,13.8155/t]
 }),left=t=>parts.reduce((sum,[g,k])=>sum+g*exp(-k*(t+late)),0),all=left(0)
 const at=d=>{let a=0,z=20;for(let i=0;i<40;i++){const m=(a+z)/2;if(left(m)>all*pow(10,-d/10))a=m;else z=m}return a}
 return 3*(at(25)-at(5))
}
// Only the octave around f of a signal: the next one is 50 dB weaker.
export function band(x,rate,f){
 let y=Float64Array.from(x)
 for(const shift of [.8,.93,1.08,1.25]){
   const w=2*PI*f*shift/rate,a=sin(w)/6,n=1/(1+a),a1=-2*cos(w)*n,a2=(1-a)*n
   let x1=0,x2=0,y1=0,y2=0
   for(let i=0;i<y.length;i++){const v=y[i],o=a*n*(v-x2)-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=o;y[i]=o}
 }
 return y
}
// Clicks: how much louder the top octave gets within a millisecond than it is around it. A
// jump in a signal is a line through all frequencies.
export function clicks(x,rate){
 const y=new Float64Array(x.length)
 for(let i=3;i<x.length;i++)y[i]=x[i]-3*x[i-1]+3*x[i-2]-x[i-3]
 const n=floor(rate*.001),e=[]
 for(let i=0;i+n<=y.length;i+=n){let s=0;for(let k=0;k<n;k++)s+=y[i+k]**2;e.push(sqrt(s/n))}
 let worst=0
 for(let i=12;i<e.length-12;i++){
   const near=[...e.slice(i-12,i-1),...e.slice(i+2,i+13)].sort((a,b)=>a-b)
   worst=max(worst,e[i]/max(1e-6,near[near.length-3]))
 }
 return worst
}
// Seconds of an engine, in pascal: without the gain that the page adds for the listener.
export function record(engine,seconds,each){
 const n=Math.round(seconds*engine.rate/128),L=new Float32Array(n*128),R=new Float32Array(n*128)
 for(let i=0;i<n;i++){each?.(i,engine);engine.process(L.subarray(i*128,i*128+128),R.subarray(i*128,i*128+128))}
 return [L,R]
}
