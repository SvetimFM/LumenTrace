// The ear's end of the world's sound: numbers go in, two channels come out. It runs in the
// audio thread of the page (sound-worklet.js) and in node, where a test hears the same samples.
//
// Everything is in pascal until the last step, so a loud thing is loud because of what it is.
// There are three kinds of voices, and what decides how they sound (distance, air, walls, the
// head) is in their numbers already, for each ear and each octave (hearing.js).
//   voices   go on: eight bands of noise, a few tones, or a loop. Their numbers glide
//   shots    begin at a time and die away: a step, a bell, a drop, a note
//   drops    so many a second that nobody counts them
// A bank of noise is shared by all: one long loop for each octave, with a level of exactly 1.
// A voice reads it from places of its own and scales each band. So the spectrum that
// comes out is the one that was asked for, for sixteen multiplications a sample.
import {centres,lengths,noiseLoops,dice} from './sound-noise.js?v=21db25e10399'
const {PI,sin,cos,exp,abs,sqrt,min,max,floor,round,pow,random}=Math
const N=128,TAU=2*PI

const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return (h^h>>>13)>>>0}

// A voice that goes on. l, r: what it has now, L, R: where it goes to.
class Voice{
 constructor(){this.l=new Float64Array(8);this.r=new Float64Array(8);this.L=new Float64Array(8);this.R=new Float64Array(8);this.off=new Int32Array(8);this.tones=[];this.id=null}
}
function two(x,y,v,a,b,g,h,dg,dh,w,c,d,k,m,dk,dm){
 for(let i=0;i<N;i++){x[i]+=v[a+i]*g+w[c+i]*k;y[i]+=v[b+i]*h+w[d+i]*m;g+=dg;h+=dh;k+=dk;m+=dm}
}
const banks={}
// What a line loses is split in four by three soft filters, and these overlap and turn the phase. So
// the four are those that come nearest to what the room does in all eight octaves (least squares in a
// few steps; a part of a thousandth counts the more the longer it rings). With three, a room whose
// bass dies before its middle, like a small shop, rang a third too long.
const CUTS=[230,600,3000],WEIGHT=[.5,10,1,1,8,1,1,.3],SPOTS=[.8,1,1.25]
// Several places in every octave, or one end of it would ring much longer than its middle.
const share=centres.flatMap(f=>SPOTS.map(k=>f*k)).map(f=>{
 const low=[[0,0],...CUTS.map(c=>{const re=1/(1+(f/c)**2);return [re,-re*f/c]}),[1,0]]
 return [0,1].map(part=>[0,1,2,3].map(i=>low[i+1][part]-low[i][part]))
})
const sum4=(a,G)=>a[0]*G[0]+a[1]*G[1]+a[2]*G[2]+a[3]*G[3]
function losses(n,rt,rate){
 // Between the octaves the time goes on a straight line, as in a real room: it does not jump.
 const at=o=>{const i=max(0,min(6,floor(o))),u=max(0,min(1,o-i));return pow(10,-3*n/(rate*max(.05,rt[i]+(rt[i+1]-rt[i])*u)))},of=[0,1,2,3]
 const want=centres.flatMap((_,b)=>SPOTS.map(k=>at(b+Math.log2(k))))
 let G=[at(1),at(2),at(4),at(7)]
 for(let step=0;step<8;step++){
   const M=of.map(()=>[0,0,0,0,0])
   for(let k=0;k<share.length;k++){
     const b=k/SPOTS.length|0,[p,q]=share[k],re=sum4(p,G),im=sum4(q,G),is=max(1e-6,sqrt(re*re+im*im)),w=WEIGHT[b]/(1.0001-want[k])**2,a=of.map(i=>(p[i]*re+q[i]*im)/is)
     for(const i of of){for(const j of of)M[i][j]+=w*a[i]*a[j]*(i===j?1.0001:1);M[i][4]+=w*a[i]*(want[k]-is)}
   }
   for(const i of of)for(const k of of)if(k!==i){const c=M[k][i]/M[i][i];for(let j=i;j<5;j++)M[k][j]-=c*M[i][j]}
   G=G.map((g,i)=>max(0,min(.9998,g+M[i][4]/M[i][i])))
 }
 return G
}
// Three times, for low, middle and high notes, are as good as eight.
const octaves=t=>t.length===8?t:[t[0],t[0],sqrt(t[0]*t[1]),t[1],t[1],sqrt(t[1]*t[2]),t[2],t[2]*.8]
const ROOMS=[1123,1307,1523,1741,1973,2239,2521,2843]

export class Engine{
 constructor(rate=48000){
   this.rate=rate;this.bank=banks[rate]??=noiseLoops(rate)
   this.voices=new Map();this.spare=[];this.shots=[];this.loops={}
   this.clock=0;this.frames=0;this.pace=1;this.gain=0;this.wish=0;this.open=0;this.door=0;this.kept=1
   this.a=new Float32Array(N);this.b=new Float32Array(N);this.wet=new Float32Array(N);this.wetter=new Float32Array(N);this.x=new Float64Array(N);this.y=new Float64Array(N)
   this.drops=[];this.beads=Array.from({length:48},()=>({on:0,c:0,s:0,w:0,v:0,l:0,r:0}));this.chance=dice(5)
   this.level=0;this.peak=0;this.least=1.3e-5
   this.lines=ROOMS.map(()=>new Float32Array(8192));this.at=0;this.feed=0;this.other=null;this.low=new Float64Array(8);this.mid=new Float64Array(8);this.high=new Float64Array(8);this.size=1
   this.taps=ROOMS.slice();this.losses=ROOMS.map(()=>[0,0,0,0]);this.echo=0;this.ring=0;this.echoTo=0
   this.setRoom({rt:[1,1,.6],size:1,level:0})
 }
 get time(){return this.frames/this.rate}
 // A picture of what is heard now. over: seconds until the next one comes.
 // cut: another moment or place, so what was heard is faded out first.
 frame(f){
   if(f.loops)Object.assign(this.loops,f.loops)
   if(f.cut&&this.open>.001){this.next=f;this.door=0;return}
   this.take(f)
 }
 take(f){
   const {voices,rate}=this,now=this.frames,steps=max(1,round((f.over??.05)*rate/N))
   if(f.cut){for(const v of voices.values())this.spare.push(v);voices.clear();this.shots.length=0;for(const l of this.lines)l.fill(0);this.low.fill(0);this.mid.fill(0);this.high.fill(0)}
   this.door=f.on===false?0:1
   if(f.gain!==undefined)this.wish=f.gain
   if(!this.gain||f.cut)this.gain=this.wish
   this.pace=f.pace??1
   // What is weaker than this nobody hears beside the rest (hearing.js), so it costs nothing either.
   this.least=f.least??1.3e-5
   if(f.room)this.setRoom(f.room)
   if(f.drops)this.drops=f.drops
   for(const v of voices.values())v.gone=true
   for(const q of f.voices??[]){
     let v=voices.get(q.id)
     if(!v){
       v=this.spare.pop()??new Voice()
       v.id=q.id;v.l.fill(0);v.r.fill(0);v.tones.length=0;v.late=round((q.late??0)*rate);v.send=0;v.lp=v.rp=v.la=v.ra=0;v.place=(hash(q.seed??1,99)%997)/997
       for(let b=0;b<8;b++)v.off[b]=hash(q.seed??1,b)%lengths[b]
       voices.set(q.id,v)
     }
     v.gone=false;v.steps=steps;v.wide=!!q.wide;v.wanted=q.wide?0:round((q.late??0)*rate);v.lag=round((q.delay??0)*rate)
     for(let b=0;b<8;b++){v.L[b]=q.l?.[b]??0;v.R[b]=q.r?.[b]??0}
     v.sent=q.send??0;v.lateBy=q.late??0
     const n=q.tones?.length??0
     for(let i=0;i<max(n,v.tones.length);i++){
       const t=v.tones[i]??=({phase:hash(q.seed??1,40+i)/4294967296*TAU,hz:q.tones[i][0],l:0,r:0}),w=q.tones?.[i]
       if(w){if(!t.l&&!t.r)t.hz=w[0];t.HZ=w[0];t.L=w[1];t.R=w[2]}else t.L=t.R=0
     }
     v.loop=q.loop?{name:q.loop.name,rate:q.loop.rate??1,L:q.loop.l,R:q.loop.r,cl:q.loop.cutLeft??1,cr:q.loop.cutRight??1}:null
   }
   for(const v of voices.values())if(v.gone){v.steps=min(steps,round(.06*rate/N));v.L.fill(0);v.R.fill(0);v.sent=0;for(const t of v.tones)t.L=t.R=0;if(v.loop)v.loop.L=v.loop.R=0}
   for(const s of f.shots??[]){
     if(this.shots.length>=64)break
     if(max(...s.l??[0],...s.r??[0],...(s.tones??[]).map(t=>max(t[2],t[3])))*max(1,s.send??0)<this.least)continue
     const attack=max(8,(s.attack??.002)*rate),taus=typeof s.decay==='object'?s.decay:null
     const q={from:round((s.at??this.time)*rate),n:0,attack,hold:(s.hold??0)*rate,l:Float64Array.from(s.l??[0,0,0,0,0,0,0,0]),r:Float64Array.from(s.r??[0,0,0,0,0,0,0,0]),
       fade:Float64Array.from({length:8},(_,b)=>exp(-16/((taus?taus[b]:s.decay??.05)*rate))),env:1,late:round((s.late??0)*rate),send:s.send??0,seed:s.seed??1,noise:!!s.l,
       tones:(s.tones??[]).map(([f0,f1,l,r,tau,glide=0])=>({phase:0,w:TAU*f0/rate,W:TAU*f1/rate,glide:max(1,glide*rate),l,r,fade:exp(-16/((tau??.05)*rate)),turn:TAU*f0*(s.late??0)})),
       note:s.note?s.note*rate:0,close:(s.close??0)*rate,off:Array.from({length:8},(_,b)=>hash(s.seed??1,b+20)%lengths[b])}
     q.slow=(!q.note||q.note>2200)&&min(...(q.noise?q.fade:[1]),...q.note?[1]:q.tones.map(t=>t.fade))>.9&&q.tones.every(t=>t.w===t.W||t.glide>1900)
     q.from=max(q.from,now)
     this.shots.push(q)
   }
 }
 // rt: how long it rings at low, middle and high frequencies. size: 1 for a hall of 12 m
 // between two reflections. level: how loud the ringing is, for a send of 1.
 setRoom({rt=[1,1,.6],size=1,level=0}){
   let k=min(2.8,max(.09,size))
   // Another room: what still rings in the old one fades first. One that is much like it keeps its
   // lines, or every step down a street would cut its echo off.
   if(k/this.size<1.3&&this.size/k<1.3)k=this.size
   else if(this.echo>1e-4){this.other={rt,size,level};this.echoTo=0;return}
   this.other=null
   if(k!==this.size){this.size=k;this.feed=0;this.taps=ROOMS.map(n=>max(97,round(n*k*this.rate/48000)|1));for(const l of this.lines)l.fill(0)}
   // The same room as before needs no new numbers.
   const key=k+' '+[...rt]
   if(key===this.key){this.echoTo=level;return}
   this.key=key
   let power=0
   const all=octaves(rt)
   this.losses=this.taps.map(n=>{const g=pow(10,-6*n/(this.rate*max(.05,all[4])));power+=g/(1-g);return losses(n,all,this.rate)})
   // Noise with a mean square of 1 rings with a mean square of 1 in each ear.
   this.ring=1/sqrt(max(1e-9,power*.5));this.echoTo=level
 }
 noise(v,left,right,l,r,L,R,ramp){
   // From l, r to L, R in this block.
   const {bank,x,y,clock,pace}=this,even=pace===1,least=max(1e-7,this.least*.1),still=v.wide||v.wanted===undefined||v.wanted===v.late
   let one=-1,p1=0,q1=0,any=false
   for(let b=0;b<8;b++){
     let g=l[b],h=r[b]
     if(g<least&&h<least&&L[b]<least&&R[b]<least)continue
     any=true
     const w=bank[b],n=lengths[b],dg=(L[b]-g)*ramp,dh=(R[b]-h)*ramp
     let p=(clock+v.off[b]-(v.lag??0))%n;if(p<0)p+=n
     let q=(p+(v.wide?floor(n*.43):-v.late))%n;if(q<0)q+=n
     if(even){
       p=floor(p);q=floor(q)
       if(still){
         // Two octaves in one go: that is where most of the time goes.
         if(one<0){one=b;p1=p;q1=q;continue}
         two(x,y,bank[one],p1,q1,l[one],r[one],(L[one]-l[one])*ramp,(R[one]-r[one])*ramp,w,p,q,g,h,dg,dh);one=-1
       }else{
         // The source has moved: the way to the ear is a sample shorter or longer.
         let o=q+v.late-v.wanted;o=(o%n+n)%n
         for(let i=0;i<N;i++){const u=i/N;x[i]+=w[p+i]*g;y[i]+=(w[q+i]*(1-u)+w[o+i]*u)*h;g+=dg;h+=dh}
       }
     }else for(let i=0;i<N;i++){
       const a=floor(p),c=floor(q),u=p-a,t=q-c
       x[i]+=(w[a]*(1-u)+w[a+1]*u)*g;y[i]+=(w[c]*(1-t)+w[c+1]*t)*h
       g+=dg;h+=dh;p+=pace;q+=pace;if(p>=n)p-=n;if(q>=n)q-=n
     }
   }
   if(one>=0){const w=bank[one];let g=l[one],h=r[one];const dg=(L[one]-g)*ramp,dh=(R[one]-h)*ramp;for(let i=0;i<N;i++){x[i]+=w[p1+i]*g;y[i]+=w[q1+i]*h;g+=dg;h+=dh}}
   return any
 }
 give(send){
   const {a,b,wet,wetter,x,y}=this
   if(send)for(let i=0;i<N;i++){const u=x[i],v=y[i];a[i]+=u;b[i]+=v;wet[i]+=send*u;wetter[i]+=send*v;x[i]=0;y[i]=0}
   else for(let i=0;i<N;i++){a[i]+=x[i];b[i]+=y[i];x[i]=0;y[i]=0}
 }
 going(v){
   const {x,y,rate,pace}=this,part=v.steps>0?1/v.steps:1,ramp=part/N,{l,r,L,R}=v
   let any=this.noise(v,x,y,l,r,L,R,ramp)
   for(let b=0;b<8;b++){l[b]+=(L[b]-l[b])*part;r[b]+=(R[b]-r[b])*part}
   v.late=v.wanted
   for(const t of v.tones){
     if(t.l<1e-8&&t.r<1e-8&&t.L<1e-8&&t.R<1e-8){t.l=t.r=0;continue}
     any=true
     const hz=t.hz+(t.HZ-t.hz)*part,w=TAU*hz*pace/rate,C=cos(w),S=sin(w),turn=TAU*hz*v.lateBy,ct=cos(turn),st=sin(turn)
     let c=cos(t.phase),s=sin(t.phase),g=t.l*1.41421356,h=t.r*1.41421356
     const dg=(t.L-t.l)*ramp*1.41421356,dh=(t.R-t.r)*ramp*1.41421356
     if(w<2.6)for(let i=0;i<N;i++){x[i]+=s*g;y[i]+=(s*ct-c*st)*h;const k=c*C-s*S;s=s*C+c*S;c=k;g+=dg;h+=dh}
     t.phase=(t.phase+w*N)%TAU;t.hz=hz;t.l+=(t.L-t.l)*part;t.r+=(t.R-t.r)*part
   }
   const {loop}=v,data=loop&&this.loops[loop.name]
   if(data){
     any=true
     const n=data.length-1,step=loop.rate*pace,dl=(loop.L-v.la)*ramp,dr=(loop.R-v.ra)*ramp
     let p=v.place*n,g=v.la,h=v.ra,u=v.lp,q=v.rp
     for(let i=0;i<N;i++){
       const k=floor(p),f=p-k,s=data[k]*(1-f)+data[k+1]*f
       u+=loop.cl*(s-u);q+=loop.cr*(s-q);x[i]+=u*g;y[i]+=q*h;g+=dl;h+=dr
       p+=step;if(p>=n)p-=n
     }
     v.place=p/n;v.lp=u;v.rp=q;v.la+=(loop.L-v.la)*part;v.ra+=(loop.R-v.ra)*part
   }
   v.send+=(v.sent-v.send)*part
   if(v.steps>0)v.steps--
   if(any)this.give(v.send)
 }
 // A shot in pieces of 16 samples, or of 64 where it changes slowly: the voices of a street have
 // thirty tones to a syllable, and these were half of what the sound costs. True as long as it is heard.
 shot(q){
   const {x,y,bank,frames,clock}=this
   let start=q.from-frames
   if(start>=N)return true
   start=max(0,start)
   const least=max(1e-7,this.least*.1)
   let loud=0,m=0
   for(let i=start;i<N;i+=m){
     const n=q.n,slow=N-i>=64&&q.slow&&(q.attack>640||n>=q.attack)
     m=min(slow?64:16,N-i)
     const rise=u=>u<q.attack?.5-.5*cos(PI*u/q.attack):1
     let e0=rise(n),e1=rise(n+m)
     if(q.note){const left=q.note-n,off=q.close||max(8,.3*q.note);const f=u=>u>=off?1:u<=0?0:.5-.5*cos(PI*u/off);e0*=f(left);e1*=f(left-m)}
     const falls=n>=q.attack+q.hold
     if(q.noise)for(let b=0;b<8;b++){
       const g=q.l[b],h=q.r[b]
       if(g<least&&h<least)continue
       const f=q.fade[b],k=falls?slow?f*f*f*f:f:1,w=bank[b],len=lengths[b]
       const p=(q.off[b]+n)%len;let o=(p-q.late)%len;if(o<0)o+=len
       let u=g*e0,v=h*e0;const du=(g*k*e1-u)/m,dv=(h*k*e1-v)/m
       for(let j=0;j<m;j++){x[i+j]+=w[p+j]*u;y[i+j]+=w[o+j]*v;u+=du;v+=dv}
       q.l[b]=g*k;q.r[b]=h*k;loud=max(loud,g,h)
     }
     for(const t of q.tones){
       if(t.l<least&&t.r<least)continue
       const u=min(1,n/t.glide),w=t.w*pow(t.W/t.w,u)*this.pace,C=cos(w),S=sin(w),k=falls&&!q.note?slow?t.fade**4:t.fade:1,ct=cos(t.turn),st=sin(t.turn)
       let c=cos(t.phase),s=sin(t.phase),g=t.l*e0*1.41421356,h=t.r*e0*1.41421356
       const dg=(t.l*k*e1*1.41421356-g)/m,dh=(t.r*k*e1*1.41421356-h)/m
       if(w<2.6)for(let j=0;j<m;j++){x[i+j]+=s*g;y[i+j]+=(s*ct-c*st)*h;const z=c*C-s*S;s=s*C+c*S;c=z;g+=dg;h+=dh}
       t.phase=(t.phase+w*m)%TAU;t.l*=k;t.r*=k;loud=max(loud,t.l,t.r)
     }
     q.n+=m
   }
   this.give(q.send)
   return q.note?q.n<q.note:loud>this.least*.3
 }
 // Drops: each a short tone of its own at a place of its own. rate: a second. hz: from, to.
 // p: the pressure of a middle one. tau: how long it rings.
 rain(){
   const {x,y,beads,chance,rate,pace}=this
   for(const d of this.drops){
     let n=d.rate*pace*N/rate;n=floor(n)+(chance()<n%1?1:0)
     while(n-->0){
       const q=beads.find(q=>!q.on);if(!q)break
       const hz=d.hz[0]*pow(d.hz[1]/d.hz[0],chance())*pace,side=chance(),loud=d.p*-Math.log(1-.98*chance()),w=TAU*hz/rate
       q.on=floor(5*d.tau*rate);const phase=chance()*.6;q.c=cos(phase);q.s=sin(phase);const k=exp(-1/(d.tau*(.6+.8*chance())*rate));q.w=cos(w)*k;q.v=sin(w)*k
       q.l=loud*(1-.72*side);q.r=loud*(.28+.72*side);q.wait=floor(chance()*N)
     }
   }
   let any=false
   for(const q of beads)if(q.on){
     any=true
     let {c,s}=q
     for(let i=q.wait;i<N;i++){x[i]+=s*q.l;y[i]+=s*q.r;const k=c*q.w-s*q.v;s=s*q.w+c*q.v;c=k}
     q.c=c;q.s=s;q.on=max(0,q.on-N+q.wait);q.wait=0
   }
   if(any)this.give(0)
 }
 // Eight long ways that lead into one another. What each loses is what the sound loses in
 // the room on a way of that length, so it rings as long as Sabine says.
 room(){
   const {lines,taps,losses,wet,wetter,a,b,low,mid,high}=this,from=this.echo,to=this.echoTo
   if(from<1e-6&&to<1e-6){wet.fill(0);wetter.fill(0);return}
   const [kl,km,kh]=CUTS.map(c=>1-exp(-TAU*c/this.rate)),g=this.ring*from,dg=(this.ring*to-g)/N*.1
   let out=g,{at,feed}=this
   const z=this.z??=new Float64Array(8)
   for(let i=0;i<N;i++){
     let all=0
     for(let j=0;j<8;j++){
       const v=lines[j][at-taps[j]&8191],G=losses[j],p=low[j]+=kl*(v-low[j]),m=mid[j]+=km*(v-mid[j]),q=high[j]+=kh*(v-high[j])
       const o=p*G[0]+(m-p)*G[1]+(q-m)*G[2]+(v-q)*G[3]
       z[j]=o;all+=o
     }
     all*=.25
     // Empty lines fill softly.
     if(feed<1)feed=min(1,feed+7e-4)
     const soft=feed<1?feed*feed*(3-2*feed):1,w=wet[i]*soft,o=wetter[i]*soft
     // Each ear has lines of its own: added up before, what comes from the side would put itself out.
     for(let j=0;j<8;j+=4){lines[j][at]=z[j]-all+w;lines[j+1][at]=z[j+1]-all+o;lines[j+2][at]=z[j+2]-all-w;lines[j+3][at]=z[j+3]-all-o}
     a[i]+=(z[0]-z[2]+z[4]-z[6])*out;b[i]+=(z[1]-z[3]+z[5]-z[7])*out
     out+=dg;at=at+1&8191;wet[i]=wetter[i]=0
   }
   this.at=at;this.feed=feed;this.echo=abs(to-from)<1e-4?to:from+(to-from)*.1
   if(this.other&&this.echo<=1e-4){this.echo=0;this.setRoom(this.other)}
 }
 // Fills 128 samples of both channels.
 process(left,right){
   const {a,b}=this
   a.fill(0);b.fill(0)
   if(this.open>1e-4||this.door||this.gain){
     for(const [id,v] of this.voices){this.going(v);if(v.gone&&v.steps<=0){this.voices.delete(id);v.loop=null;this.spare.push(v)}}
     let kept=0
     for(const q of this.shots)if(this.shot(q))this.shots[kept++]=q
     this.shots.length=kept
     if(this.drops.length||this.beads.some(q=>q.on))this.rain()
     this.room()
   }
   // The level in pascal, before anything is done for the listener's equipment.
   let e=0;for(let i=0;i<N;i++)e+=a[i]*a[i]+b[i]*b[i]
   this.level+=(e/(2*N)-this.level)*.02
   // From pascal to the numbers of the sound card. The gain is that of an ear that gets used to
   // a place. If something is too loud all the same, it is held back before it clips.
   const G0=this.gain,G1=G0+(this.wish-G0)*min(1,N/(this.rate*.7)),O0=this.open,O1=this.door>O0?min(1,O0+N/(this.rate*.12)):max(0,O0-N/(this.rate*.03))
   let top=0
   for(let i=0;i<N;i++)top=max(top,abs(a[i]),abs(b[i]))
   top*=max(G0,G1)
   // It lets go by 6 dB a second, like an ear after a shock. Faster than a church fades, and the echo
   // of a blow would swell.
   const k0=this.kept,k1=min(1,.6/max(top,1e-9),k0*pow(2,N/this.rate))
   for(let i=0;i<N;i++){
     const u=i/N,g=(G0+(G1-G0)*u)*(O0+(O1-O0)*u)*(k1<k0?i<48?k0+(k1-k0)*i/48:k1:k0+(k1-k0)*u)
     let x=a[i]*g,y=b[i]*g
     // Bends from .8 on and never reaches 1.
     if(x>.8)x=.8+.18*(1-exp((.8-x)*5));else if(x<-.8)x=-.8-.18*(1-exp((.8+x)*5))
     if(y>.8)y=.8+.18*(1-exp((.8-y)*5));else if(y<-.8)y=-.8-.18*(1-exp((.8+y)*5))
     left[i]=x;right[i]=y
   }
   this.gain=G1;this.open=O1;this.kept=k1;this.peak=max(this.peak*.98,top)
   this.frames+=N;this.clock+=N*this.pace
   if(this.next&&O1<=0){const f=this.next;this.next=null;this.take({...f,cut:true})}
   return O1>0||this.door>0
 }
}
