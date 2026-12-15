// Nocturne's gesture mapping, photographic fabric and plucked-string instrument.
import {cloth,STRIDE,COLS,ROWS,HZ,COUNT} from './drape.js?v=dbc2a56769fd';
import {filmScale,clamp} from './world.js?v=dbc2a56769fd';
const {sin,cos,abs,round,min,max,hypot}=Math;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

export function frameSilk(s,w,h){
 if(s.type!==10||!(w>0&&h>0))return;
 // Leave the fabric, eclipse and reflection in frame on both tall and wide displays.
 const lensScale=filmScale(s,w,h)/s.lens;
 s.lens=clamp(round(min(w*.99,h*1.99)/lensScale),18,36);
 const scale=filmScale(s,w,h);
 s.distance=Math.max(5.65,4.74*scale/w,2.94*scale/h);
 s.focus=s.distance+.12;
 if(w<h){s.yaw=.044;s.target[1]=.87}
}
export function touchSilk(s,w,h,x,y){
 const ca=cos(s.yaw),sa=sin(s.yaw),cp=cos(s.pitch),sp=sin(s.pitch);
 const f=[sa*cp,-sp,ca*cp],r=[ca,0,-sa],u=[sa*sp,cp,ca*sp];
 const cam=s.target.map((v,i)=>v-s.distance*f[i]),scale=filmScale(s,w,h);
 const ray=f.map((v,i)=>v+((x-w*.5)*r[i]+(h*.5-y)*u[i])/scale);
 const sim=cloth(s),pts=sim.p;
 let best=-1,depth=0,error=Infinity;
 for(let j=0;j<COUNT;j++){
   if(!j||j===COLS)continue;
   const d=[pts[3*j]-cam[0],pts[3*j+1]-cam[1],pts[3*j+2]-cam[2]];
   const t=dot(d,f);if(t<=.03)continue;
   const dx=w/2+dot(d,r)*scale/t-x,dy=h/2-dot(d,u)*scale/t-y;
   const radius=clamp(.076*scale/t,17,48);
   const score=(dx*dx+dy*dy)/(radius*radius)+t*.042;
   if(score<error&&dx*dx+dy*dy<radius*radius){error=score;best=j;depth=t}
 }
 if(best<0){
   const t=-cam[1]/ray[1];
   if(t>0&&t<80){
     sim.splash(s,cam[0]+t*ray[0],cam[2]+t*ray[2],1.5);
     return {kind:'water',x:x/w,y:.75,sim}
   }
   sim.burst(1.35);return {kind:'air',x:x/w,y:.1,sim}
 }
 sim.pull(best);
 const start=sim.target.slice(),xuv=(best%STRIDE)/COLS,yuv=Math.floor(best/STRIDE)/ROWS;
 return {
   kind:'silk',x:xuv,y:yuv,sim,
   move(dx,dy){
     for(let i=0;i<3;i++)sim.target[i]=start[i]+(r[i]*dx-u[i]*dy)*depth/scale;
     sim.target[1]=max(.02,sim.target[1])
   },
   release(){
     const i=sim.grab;
     if(i===undefined)return 0;
     let energy=0;
     for(let k=0;k<3;k++){
       const v=sim.p[i+k]-sim.prev[i+k];
       const stretch=clamp(sim.target[k]-sim.p[i+k],-.7,.7);
       energy+=abs(v)*HZ+abs(stretch)*3;
       // Spread a small release impulse over the immediate neighbours.
       for(const off of [-3,0,3,-STRIDE*3,STRIDE*3]){
         const j=i+off+k;
         if(j<0||j>=sim.prev.length||abs((j/3|0)%STRIDE-(i/3|0)%STRIDE)>1)continue;
         sim.prev[j]-=clamp(.054*stretch+.42*v+(k===2?-.022:0),-.055,.055)
       }
     }
     sim.release();return min(1,energy*.18)
   }
 }
}

// Mobile-friendly local print. Store one small JPEG with the scene. Decode a
// transient RGBA texture only while the corresponding scene remains in use.
async function decode(url){
 const img=new Image();img.src=url;await img.decode();return img
}
function surface(){
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 return c.getContext('2d',{willReadFrequently:true})
}
export async function makePrint(src){
 const img=await decode(src),ctx=surface(),ratio=img.naturalWidth/img.naturalHeight/2.10;
 const w=1024*min(1,ratio),h=1024*min(1,1/ratio);
 ctx.fillStyle='#181326';ctx.fillRect(0,0,1024,1024);
 // Echo the edge of a tall source instead of cutting off part of the image.
 if(ratio<.98||ratio>1.02){
   ctx.save();ctx.filter='blur(28px)';ctx.globalAlpha=.58;
   const bw=1060*max(1,ratio),bh=1060*max(1,1/ratio);
   ctx.drawImage(img,512-bw/2,512-bh/2,bw,bh);ctx.restore()
 }
 ctx.drawImage(img,512-w/2,512-h/2,w,h);
 return ctx.canvas.toDataURL('image/jpeg',.93)
}
export async function loadPrint(s){
 const sim=cloth(s),src=s.photo;
 if(!src){sim.texture=sim.print=undefined;return}
 if(sim.print===src)return;
 sim.print=src;
 const img=await decode(src);
 if(s.photo!==src||sim.print!==src)return;
 const ctx=surface();ctx.drawImage(img,0,0,1024,1024);
 sim.texture=ctx.getImageData(0,0,1024,1024).data;
 return true
}

// Five pitches per octave. Bright pixels excite additional partials. The
// fundamental follows the cloth's material coordinate as a fold moves.
export function pitchAt(x,lower=false){
 const k=round(clamp(x,0,1)*14),midi=(lower?38:50)+12*Math.floor(k/5)+[0,3,5,7,10][k%5];
 return {hz:440*2**((midi-69)/12),name:['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][midi%12]+(Math.floor(midi/12)-1)}
}
export function instrument(show){
 let ctx,master,enabled=false,last=-1;
 function start(){
   ctx=new AudioContext();
   const output=ctx.createDynamicsCompressor(),echo=ctx.createDelay(2);
   const feedback=ctx.createGain(),tone=ctx.createBiquadFilter();
   echo.delayTime.value=.366;feedback.gain.value=.32;
   tone.type='lowpass';tone.frequency.value=1430;
   master=ctx.createGain();master.gain.value=.65;
   master.connect(output);master.connect(echo);echo.connect(tone);tone.connect(feedback);
   feedback.connect(echo);feedback.connect(output);output.connect(ctx.destination)
 }
 function play({x=.5,y=.5,kind='silk',sim}={},energy=.55,delay=0){
   if(!enabled||!ctx||document.hidden)return;
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   const now=ctx.currentTime;
   if(!delay&&now-last<.055)return;
   last=now;
   const t=now+delay,low=kind!=='silk',{hz,name}=pitchAt(x,low);
   const map=sim?.texture,i=4*(round(y*1022)*1024+round(x*1022));
   const l=map?(.21*map[i]+.72*map[i+1]+.07*map[i+2])/255:1-y;
   const brilliance=.13+.68*l+.19*energy;
   const pan=ctx.createStereoPanner();pan.pan.value=clamp(1.6*(x-.5),-.93,.93);pan.connect(master);
   const amp=.065+.096*energy;
   for(const [factor,level,duration] of [[1,1,2.8],[2.002,.18+.31*brilliance,1.6],[3.01,.25*brilliance,1.06],[5.02,.15*brilliance,.36]]){
     const o=ctx.createOscillator(),a=ctx.createGain();
     o.frequency.setValueAtTime(hz*factor*(1+.009*energy),t);
     o.frequency.exponentialRampToValueAtTime(hz*factor,t+.073);
     a.gain.setValueAtTime(.00001,t);
     a.gain.exponentialRampToValueAtTime(max(.0001,amp*level),t+.009);
     a.gain.exponentialRampToValueAtTime(.00001,t+duration);
     o.connect(a);a.connect(pan);o.start(t);o.stop(t+duration+.02)
   }
   if(!delay)show(name)
 }
 return {
  get on(){return enabled},
  async toggle(){
    if(!ctx)start();
    enabled=!enabled;
    if(enabled){await ctx.resume();master.gain.setTargetAtTime(.65,ctx.currentTime,.025);play({x:.38},.4);play({x:.61},.32,.18)}
    else{master.gain.setTargetAtTime(.00001,ctx.currentTime,.03);show('')}
  },
  play,
  gust(sim){for(let j=0;j<4;j++)play({sim,x:.12+j*.22,y:.53,kind:j?'silk':'air'},.55-j*.1,.103*j)}
 }
}
