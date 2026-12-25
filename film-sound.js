// What a film sounds like: the place itself, heard from where the camera is, and music that
// is written for its cuts. Both are computed from the same data as the picture, so the
// finder and the file have the same sound.
import {compose,mix} from './score.js?v=e4181a4310c5'
import {poseOf,shotAt} from './director.js?v=e4181a4310c5'
import {places,trafficAt} from './streets.js?v=e4181a4310c5'
import {mapOf} from './years.js?v=e4181a4310c5'
const {min,max,round,ceil}=Math,RATE=48000

export const cutsOf=film=>film.shots.slice(1).map(q=>q.at)
export const music=film=>compose({seconds:film.seconds,cuts:cutsOf(film),seed:film.seed,mood:film.mood})
// How fast the world goes at a moment of the film.
export function paceAt(film,t,h=1/48){
 const shot=shotAt(film,t),a=max(shot.at,t-h),b=min(shot.at+shot.long,t+h)
 return (poseOf(film,b,{shot}).time-poseOf(film,a,{shot}).time)/(b-a)
}
// The sound of the street along the way of the camera. Where hours pass in seconds the
// street steps back and the music goes on alone, as nobody can hear a day in ten seconds.
export async function street(film,base,city,{breathe=async()=>{},step=.05}={}){
 const [{Listener},{Engine}]=await Promise.all([import('./sound-all.js?v=e4181a4310c5'),import('./sound-engine.js?v=e4181a4310c5')])
 const n=ceil(film.seconds*RATE/128),out=[new Float32Array(n*128),new Float32Array(n*128)],every=round(step*RATE/128)
 const hearing=new Listener(),engine=new Engine(RATE),map=mapOf(base)
 // A camera has no feet. The ears of the page hear the steps of whoever walks with them.
 hearing.own=()=>{}
 let shot=null,level=1
 for(let i=0;i<n;i++){
   const t=i*128/RATE
   if(i%every===0){
     const q=shotAt(film,t),s={...base,...poseOf(film,t),rate:max(.05,paceAt(film,t))},cut=q!==shot
     if(cut){hearing.forget();shot=q}
     const {frame}=hearing.hear(s,{city:{...city,population:trafficAt(s,city)},map,now:engine.time,over:every*128/RATE})
     engine.frame({...frame,on:true,cut})
     if(i%(8*every)===0)await breathe()
   }
   const a=out[0].subarray(i*128,i*128+128),b=out[1].subarray(i*128,i*128+128)
   engine.process(a,b)
   const wish=min(1,max(.12,1.6-.6*paceAt(film,t)))
   for(let k=0;k<128;k++){level+=(wish-level)*.0001;a[k]*=level;b[k]*=level}
 }
 // It goes out with the picture.
 const end=round(film.seconds*RATE),fade=round(1.2*RATE)
 for(const x of out)for(let i=0;i<fade;i++)x[end-1-i]*=(i/fade)**2
 return {sampleRate:RATE,channels:out.map(x=>x.subarray(0,end))}
}
// Everything that the file has.
export async function soundOf(film,base,city,{breathe}={}){
 const parts=[{channels:music(film).channels,gain:.9,under:true}]
 if(places.has(base.key))try{parts.push({channels:(await street(film,base,city,{breathe})).channels,gain:.8})}
 catch(error){if(error.name==='AbortError')throw error;console.warn('The street is silent in this film',error)}
 return mix({parts,seconds:film.seconds,loudness:-16})
}
// Music for the finder. It begins with a touch, as browsers want it, and can be entered anywhere.
export function player(){
 const Audio=globalThis.AudioContext??globalThis.webkitAudioContext
 if(!Audio)return null
 const ctx=new Audio(),gain=ctx.createGain()
 gain.connect(ctx.destination);ctx.resume().catch(()=>{})
 let source=null,buffer=null,began=0
 const quiet=()=>{
   if(!source)return
   const old=source;source=null
   gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.12)
   old.stop(ctx.currentTime+.6)
 }
 return {
   load(film){
     const {channels}=music(film)
     buffer=ctx.createBuffer(2,channels[0].length,RATE)
     channels.forEach((x,i)=>buffer.copyToChannel(x,i))
   },
   from(t){
     if(source){try{source.stop()}catch{}}
     if(!buffer||t>=buffer.duration)return
     source=ctx.createBufferSource();source.buffer=buffer;source.connect(gain)
     gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(.8,ctx.currentTime+(t>0?.3:.03))
     source.start(0,t);began=ctx.currentTime-t
   },
   // The moment of the film that is heard now, or null in silence.
   now:()=>source&&ctx.state==='running'?ctx.currentTime-began-(ctx.outputLatency||0):null,
   quiet,
   close(){quiet();setTimeout(()=>ctx.close(),700)}
 }
}
