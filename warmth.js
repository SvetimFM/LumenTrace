// The first visit to a kind of world waits until the driver has compiled its kernel, and
// a cold driver needs many seconds for one. So a picture that has come to rest uses the
// time: it has the kernels of the other worlds compiled, one after the other, the most
// likely one first. The driver keeps them, so it is done once on a machine.
import {sparing} from './device.js?v=e4181a4310c5'
export const pauseBefore=4000
// By what a visitor can open from where: the plants and the portrait, the window in the
// rain, the glass and the light tubes. The Earth and its streets come first for the rest.
export const likely=['habitat','subject','rain-district','studio']
// A phone has neither the memory nor the battery for a guess.
export const affords=(profile,nav=globalThis.navigator)=>profile.tier==='desktop'&&!(profile.memory&&profile.memory<8)&&!sparing(nav)
export class Warmth{
 // idle: whether nobody looks around and nothing is drawn.
 constructor(profile,idle,nav){this.on=affords(profile,nav);this.idle=idle;this.asked=new Set();this.timer=null}
 // A picture is finished. own: the kernel that drew it.
 rest(device,own){
  if(own)this.asked.add(own)
  if(!this.on||!device?.prewarm||this.busy)return
  clearTimeout(this.timer)
  this.timer=setTimeout(()=>this.next(device),pauseBefore)
  this.timer.unref?.()
 }
 async next(device){
  if(this.busy||device.lost||!this.idle(device))return
  if(this.device!==device){
   // Another device knows nothing of what the last one had.
   if(this.device)this.asked.clear()
   this.device=device
  }
  const file=likely.find(f=>!this.asked.has(f))
  if(!file)return
  this.asked.add(file);this.busy=true
  try{await device.prewarm(file)}finally{this.busy=false}
  this.rest(device)
 }
 stop(){clearTimeout(this.timer)}
}
