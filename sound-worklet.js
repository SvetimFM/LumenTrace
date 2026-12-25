// The audio thread of the page. All it does is in sound-engine.js.
import {Engine} from './sound-engine.js?v=e4181a4310c5'
registerProcessor('world-sound',class extends AudioWorkletProcessor{
 constructor(){
   super()
   this.engine=new Engine(sampleRate);this.engine.frames=currentFrame;this.n=0
   this.port.onmessage=({data})=>{if(data==='end')this.over=true;else this.engine.frame(data)}
   this.port.postMessage({ready:true})
 }
 process(_,[out]){
   const [left,right=left]=out
   // The first block belongs to the clock of the context.
   if(this.engine.frames!==currentFrame)this.engine.frames=currentFrame
   this.engine.process(left,right)
   if(!(this.n=this.n+1&63))this.port.postMessage({level:this.engine.level,peak:this.engine.peak,kept:this.engine.kept,voices:this.engine.voices.size,shots:this.engine.shots.length})
   return !this.over
 }
})
