// When the GPU sets the pace, packing another pose a whole frame
// early adds a frame of input latency. Keep one reservation. Hold
// only part of the remaining time and yield to an early completion.
export class FrameLead {
 constructor(){
   this.n=0
   this.gpu=[]
   this.cpu=[]
 }
 observe(now,service,cpu){
   if(!(service>0&&service<60&&cpu>=0&&cpu<60)||now-this.last>80){
     this.n=0
     this.last=now
     return
   }
   this.last=now
   const i=this.n++%8
   this.gpu[i]=service
   this.cpu[i]=cpu
 }
 wait(now){
   const age=now-this.last
   if(this.n<8||!(age>=0&&age<=4))return 0
   // Protect fast intervals and slow preparations. Ignore a single
   // batched fence or outlying CPU cost. Budget 4 ms for timer jitter.
   const low=this.gpu.slice().sort((a,b)=>a-b)[1]
   const high=this.cpu.slice().sort((a,b)=>a-b)[6]
   const ms=Math.floor(Math.min(16,.65*low,low-high-4)-age)
   return ms>=4?ms:0
 }
}
