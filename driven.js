// A vehicle that a visitor drives. It has no way on the map but a tape: where it was at
// each tick of the traffic. What is written there never changes, so that the solver, which
// works some ticks ahead, tells everybody else the same thing every time. They brake for
// this vehicle, wait until it is past and walk round it, like for any other.
//
// scene.drives is a list of tapes:
//   seed, kind   the vehicle that it was before somebody took the wheel
//   from, to     from which tick on it is driven, and from which one it is gone again
//   rows         x, z, angle, speed, steer and way for each tick from there on. After the
//                last one it stands where it is
//   horn         the ticks at which its horn was sounded
//   look, paint  the number that it had at first, and its colours: they stay the same when
//                the map changes and the car with it
//   live         the same at the moment of the picture, between two ticks
import {vehicles} from './vehicles.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
const {abs,min,max,sin,cos,atan,floor,hypot}=Math
export const HZ=8,WIDTH=6
// So many ticks are written ahead: what is on them is where the vehicle will be if
// nobody touches the pedals.
export const LEAD=3
export const newTape=(actor,time)=>({seed:actor.seed,kind:actor.kind,from:floor(time*HZ)+1,rows:[]})
export const tapeOf=(s,seed)=>s.drives?.find(t=>t.seed===seed)
export const active=(tape,time)=>time*HZ>tape.from-1e-6&&time*HZ<(tape.to??Infinity)-1e-6
export const wordsOf=tape=>[tape.seed,tape.kind,tape.from,tape.to??0].join()
// Up to which tick somebody may solve ahead. Whoever has got out is where they are for good.
export const known=s=>min(Infinity,...(s.drives??[]).filter(t=>t.open).map(t=>t.from+t.rows.length/WIDTH-1))
const names=['x','z','angle','speed','steer','way']
export function write(tape,pose){
 // A tenth of a millimetre is enough, and a tape stays short in a link or in memory.
 for(const n of names)tape.rows.push(Math.round(pose[n]*1e4)/1e4)
}
// Where it is at some time, and how it moves.
export function poseAt(tape,time){
 const {rows,live}=tape
 if(live?.time===time)return live
 const n=rows.length/WIDTH,t=max(0,min(n-1,time*HZ-tape.from)),i=min(n-1,floor(t)),j=min(n-1,i+1),f=t-i,out={time}
 names.forEach((k,m)=>{const a=rows[WIDTH*i+m];out[k]=a+f*(rows[WIDTH*j+m]-a)})
 const on=time*HZ-tape.from<n-1&&j>i
 out.vx=on?(rows[WIDTH*j]-rows[WIDTH*i])*HZ:0;out.vz=on?(rows[WIDTH*j+1]-rows[WIDTH*i+1])*HZ:0
 out.turn=on?(rows[WIDTH*j+2]-rows[WIDTH*i+2])*HZ:0
 if(!on)out.speed=0
 return out
}
// The horn is heard from the next tick on that nobody has worked out yet, for as long as
// people need to look up and jump.
export const LOUD=10
export const honk=tape=>{(tape.horn??=[]).push(tape.from+tape.rows.length/WIDTH);if(tape.horn.length>6)tape.horn.shift()}
export const loud=(tape,time)=>!!tape.horn?.some(n=>time*HZ>=n-1e-6&&time*HZ<n+LOUD)
// The rest of a tape that the solver needs from a tick on, for whoever works in another
// thread.
export const tail=(drives,tick)=>drives?.map(({seed,kind,from,to,rows,horn})=>{
 const skip=max(0,min(rows.length/WIDTH-1,tick-from-1))
 return {seed,kind,from:from+skip,to,rows:rows.slice(WIDTH*skip),...horn&&{horn}}
})
// Nobody is at the wheel any more: from now on it stands where the tape ends.
export function park(tape,time){
 const last=tape.rows.slice(-WIDTH),end=floor(time*HZ)+LEAD+1
 last[3]=0
 if(last.length===WIDTH)while(tape.from+tape.rows.length/WIDTH<=end)tape.rows.push(...last)
 delete tape.open;delete tape.live
}
// The ground that it fills.
export const outline=a=>{
 const row=vehicles[a.kind]
 return [{x:a.x,z:a.z,c:cos(a.angle),d:sin(a.angle),w:row.wide/2,l:row.long/2+.08}]
}
// Put somebody who is driven where the tape says.
export function lay(a,tape,time){
 const p=poseAt(tape,time)
 a.x=p.x;a.z=p.z;a.angle=p.angle;a.steer=p.steer;a.way=a.drawn=a.travel=p.way;a.vx=p.vx;a.vz=p.vz;a.speed=abs(p.speed)
 a.back=p.speed<-.1;a.brake=p.brake??false;a.folds=a.nods=null;a.lift=p.lift??0;a.climb=p.climb??0;a.tilt=p.tilt??0;a.signal=p.signal??0;a.bridge=0
 a.turn=p.turn??0;a.loud=loud(tape,time)
 if(tape.look!==undefined){a.look=tape.look;a.paint=tape.paint;a.paint2=tape.paint2}
 return a
}
// The ground that it goes over in the next two seconds if it goes on like this. Whoever
// drives keeps out of it, and on foot one has eyes of one's own.
export function ahead(a,seconds=2){
 const out=[],{w,l}=outline(a)[0],v=a.back?-a.speed:a.speed
 if(a.speed<.3)return out
 const pace=max(.25,.8*l/a.speed)
 let {x,z,angle}=a
 for(let t=0;t<seconds;t+=pace){
   const mid=angle+a.turn*pace/2
   x+=v*pace*sin(mid);z+=v*pace*cos(mid);angle+=a.turn*pace
   out.push({x,z,c:cos(angle),d:sin(angle),w,l})
 }
 return out
}
// How it stands on ground that is not level: each axle on its place.
export function stands(a,land,eye){
 const row=vehicles[a.kind],f=row.front??.35*row.long,r=f-(row.base??.7*row.long),d=sin(a.angle),c=cos(a.angle)
 const F=heightAt(land,a.x+f*d,a.z+f*c,eye),R=heightAt(land,a.x+r*d,a.z+r*c,eye)
 a.climb=atan((F-R)/(f-r));a.lift=F-f*sin(a.climb)
 return a
}
