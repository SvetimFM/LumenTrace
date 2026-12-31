// People hear a crash: heads go up and turn to it, whoever stands close draws back, and
// after a few seconds everybody minds their own way again. What they do follows from the
// blow and the clock alone, so a film shows the same.
const {max,min,sqrt,atan2,abs,hypot,exp}=Math
const lot=(seed,k)=>{const v=Math.sin(seed*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}
const soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
let blows=[]
// How far away somebody still turns: a football 4 m, a crate 15 m, breaking glass farther than its weight.
export const heardAt=(impulse,broke)=>min(26,2+2.1*sqrt(max(0,impulse))+(broke?9:0))
export function bang(x,y,z,time,impulse,broke=false){
 const far=heardAt(impulse,broke)
 if(far<3.2)return
 // One crash is many blows: the first one counts, and a harder one makes it louder.
 const same=blows.find(b=>abs(b.time-time)<.7&&hypot(b.x-x,b.z-z)<2.5)
 if(same){if(time>=same.time)same.far=max(same.far,far);return}
 blows.push({x,y,z,time,far});if(blows.length>24)blows.shift()
}
// Whatever is played again from here on is heard again.
export const unheard=time=>{if(blows.length)blows=blows.filter(b=>b.time<time)}
export const blowsNow=()=>blows
// How much somebody at x, z attends to a blow at this moment, and where it was.
const none={much:0,draw:0,x:0,y:0,z:0},it={...none}
export function startled(seed,x,z,time,sources,floor){
 it.much=it.draw=0
 // Onsets recovered from the journal never enter the mutable crash
 // list. Rendering a shutter sample ahead of the playhead is harmless.
 for(let i=0;i<blows.length+(sources?.length??0);i++){
   const cue=i<blows.length?null:sources[i-blows.length]
   const b=cue?cue.source:blows[i],at=cue?cue.began:b.time
   const t=time-at;if(t<0||t>6)continue
   const far=cue?2+4*cue.loud:b.far,d=hypot(b.x-x,b.z-z)
   if(d>far||cue&&(cue.loud<.1||abs(b.y-(typeof floor==='function'?floor(x,z):floor))>1.6))continue
   // Nobody hears it before the sound is there, nobody turns within a fifth of a second,
   // and not everybody cares.
   const late=d/343+.18+.25*lot(seed,at),near=1-d/far,long=1+2.6*near+1.2*lot(seed,at+3)
   if(lot(seed,at+7)>.35+1.4*near)continue
   const much=soft((t-late)/.32)*soft((late+long+.7-t)/.7)
   if(much<=it.much)continue
   it.much=much;it.x=b.x;it.y=cue?min(b.y+1.4,b.top??b.y+.6):b.y;it.z=b.z
   it.draw=d<5?soft((t-late+.06)/.12)*exp(-2.2*max(0,t-late))*(1-d/5):0
 }
 return it
}
// Turns a pose to it. c, d: cosine and sine of where the body is heading; floor: under it, or what tells it.
export function start(p,k,seed,x,z,c,d,floor,time,sources,seated=false){
 if(!blows.length&&!sources?.length)return
 const w=startled(seed,x,z,time,sources,floor);if(!w.much&&!w.draw)return
 const dx=w.x-x,dz=w.z-z,u=dx*c-dz*d,v=dx*d+dz*c,yaw=max(-1.25,min(1.25,atan2(u,v))),l=max(.4,hypot(u,v)),eye=(typeof floor==='function'?floor(x,z):floor)+1.62*k
 p.headYaw+=w.much*(.72*yaw-p.headYaw);if(!seated)p.chestYaw+=w.much*.24*yaw
 p.headLean+=w.much*max(-.25,min(.42,.55*atan2(eye-w.y,l)))
 // The eyes go with the head, and the brows go up.
 if(p.gaze){p.gaze[0]*=1-w.much;p.gaze[1]*=1-w.much;p.brow=max(p.brow||0,.8*w.much);if(p.open)p.open*=1-w.draw}
 if(w.draw&&!seated){p.slump+=.045*k*w.draw;p.lean-=.09*w.draw*(v>0?1:-1);p.chestLean-=.1*w.draw*(v>0?1:-1)}
}
