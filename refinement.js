// The same request governs both backends. Sampling the whole frame keeps
// a bright reflection or thin wire outside the chosen point represented.
// Reordering strips must never change the film's per-pixel sample sequence.
export class Refinement{
 constructor({samples=64,noise=0,x,y,radius=.18}={}){
   if(!Number.isInteger(samples)||samples<1||samples>4096)throw RangeError('Choose 1–4096 passes')
   if(!(noise>=0&&noise<=1))throw RangeError('Invalid noise target')
   if(x!=null||y!=null){
     if(!(x>=0&&x<=1&&y>=0&&y<=1&&radius>0&&radius<=1))throw RangeError('Supply a normalized point and radius')
     this.region={x,y,radius}
   }
   this.limit=samples;this.noise=noise;this.n=0;this.status='queued'
 }
 priority(x,y,w,h){
   const r=this.region
   if(!r)return 1
   const d=Math.hypot(x-r.x*w,y-r.y*h)/(r.radius*Math.max(w,h))
   return d<=1?2:1
 }
 order(tasks,w,h){
   const cy=(this.region?.y??.5)*h
   const score=t=>{
     const y=t.y+t.rows*.5,j=Math.min(31,Math.floor(32*y/h))
     return (this.bands?.[j]||0)+1-Math.abs(y-cy)/h
   }
   tasks.sort((a,b)=>score(b)-score(a))
 }
 // A bounded, stratified grid uses the *same* pixels on successive
 // passes. Welford needs one extra scalar per probe for RGB deviation.
 measure(f){
   const {w,h,n,sum,pass}=f
   const stride=Math.max(1,Math.ceil(Math.sqrt(w*h/16384)))
   const width=Math.ceil(w/stride),height=Math.ceil(h/stride)
   if(!n){this.m2=new Float32Array(width*height);return}
   const bands=this.bands=new Float32Array(32),counts=new Uint32Array(32)
   let err=0,total=0,quiet=0,index=0
   for(let j=0;j<height;j++){
     const y=Math.floor((j+.5)*h/height),b=Math.floor(y*32/h)
     for(let k=0;k<width;k++){
       const x=Math.floor((k+.5)*w/width),a=3*(y*w+x)
       let d=0,mean=0
       for(let c=a;c<a+3;c++){
         d+=(pass[c]-sum[c]/n)**2
         mean+=((sum[c]+pass[c])/(n+1))**2
       }
       const m=this.m2[index]+=d*n/(n+1)
       index++
       const weight=this.priority(x+.5,y+.5,w,h)
       const se=weight*Math.sqrt(m/(n*(n+1)))/(.1+Math.sqrt(mean))
       bands[b]+=Math.min(2,se);counts[b]++
       err+=se*se;total++
       quiet+=+(se<=this.noise)
     }
   }
   for(let k=0;k<32;k++)if(counts[k])bands[k]/=counts[k]
   this.error=Math.sqrt(err/total)
   if(this.noise)this.quiet=quiet/total
 }
 progress(n){
   this.n=n
   if(n%4===0)this.streak=this.quiet>=.99?(this.streak||0)+1:0
   if(n>=this.limit||this.streak>=2)this.status='complete'
   else if(this.pause)this.status='paused'
   else this.status='rendering'
 }
 read(){
   return {status:this.status,samples:this.n,target:this.limit,noise:this.noise,
      region:this.region&&{...this.region},error:this.error,convergedFraction:this.quiet}
 }
}
