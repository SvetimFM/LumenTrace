import {alignmentPool,coordination,seconds} from './school-order.js?v=a24778a34563'
import {animal} from './school-study.js?v=a24778a34563'
import {currentAt} from './runoff.js?v=a24778a34563'
import {waterChart} from './water.js?v=a24778a34563'

const {min,max,round,floor,hypot}=Math
const side=1.15,hz=24,last=seconds*hz
const notes={
 usual:'Each fish seeks company, matches velocity and steers away from predicted collisions.',
 noMatch:'Fish still seek company and anticipate collisions. They no longer try to match velocity.',
 noPrediction:'Fish still seek company and match velocity. They avoid neighbours at their present positions.',
 positions:'Fish seek company and avoid crowding using only the present positions of their neighbours.',
 physical:'No fish tries to join or follow another. The current, individual swimming and physical interactions can still turn them.'
}
function panel(node,channel){
 const canvas=node.querySelector('canvas')
 const [order,circling]=node.querySelectorAll('dd')
 const c=canvas.getContext('2d',{alpha:false})
 let shade
 return (frames,tick,i)=>{
   const group=frames[tick][i],v=coordination(group)
   order.textContent=round(100*v.order)+'%'
   circling.textContent=round(100*v.rotation)+'%'
   const r=min(2.5,max(1,devicePixelRatio)),n=round(canvas.getBoundingClientRect().width*r)
   if(!n)return
   if(!shade||canvas.width!==n){
     canvas.width=canvas.height=n
     shade=c.createRadialGradient(n*.5,n*.44,0,n*.5,n*.52,n*.73)
     shade.addColorStop(0,'#1d4c4c');shade.addColorStop(1,'#0b222c')
   }
   c.setTransform(1,0,0,1,0,0);c.fillStyle=shade;c.fillRect(0,0,n,n)
   c.save()
   c.translate(n/2,n/2);c.scale(n/side,-n/side);c.translate(-v.x,-v.z)
   const unit=side*r/n
   // Marks stay on the bed as the observer follows the school.
   c.lineWidth=unit;c.lineJoin='round';c.lineCap='round'
   c.strokeStyle='#9be3f253';c.fillStyle='#97c8bd58'
   c.beginPath()
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
     const x=(round(v.x*5)+a)/5,z=(round(v.z*5)+b)/5
     const w=channel&&currentAt(channel,x,z,.12)
     const h=w&&hypot(w.vx,w.vz)
     if(h>1e-4){
       const d=min(.023,4.2*unit)/h,u=d*w.vx,t=d*w.vz
       c.moveTo(x-u*.5+t*.67,z-t*.5-u*.67)
       c.lineTo(x+u*.5,z+t*.5)
       c.lineTo(x-u*.5-t*.67,z-t*.5+u*.67)
     }else c.fillRect(x-unit,z-unit,unit*2,unit*2)
   }
   c.stroke()
   // Fixed duration, independent of the frame rate or seek order.
   const start=max(0,tick-12)
   c.lineWidth=1.25*unit
   for(let j=start;j<tick;j++){
     c.strokeStyle='rgba(255,178,105,'+(.78-.057*(tick-1-j))+')'
     c.beginPath()
     for(const [id,fish] of frames[j][i]){
       const p=fish.state,q=frames[j+1][i].get(id).state
       c.moveTo(p[0],p[2]);c.lineTo(q[0],q[2])
     }
     c.stroke()
   }
   for(const fish of [...group.values()].sort((a,b)=>a.state[1]-b.state[1]))animal(c,fish,unit,true)
   c.restore()
   c.fillStyle='#c0dfda'
   const d=n*.1/side
   c.fillRect(10*r,n-11*r,d,1.2*r)
   for(const x of [0,d-r])c.fillRect(x+10*r,n-14*r,r,4*r)
   c.font=(10*r)+'px system-ui';c.fillText('10 cm',10*r,n-18*r)
 }
}

export async function alignment(fold){
 const exp=await alignmentPool(),flow=waterChart(exp.source)?.current
 const get=name=>fold.querySelector('#order'+name)
 const host=get('Study'),rule=get('Rule'),seed=get('Seed'),play=get('Play')
 const turn=get('Turn'),time=get('Time'),read=get('Read'),reset=get('Start'),note=get('Note')
 const draw=[...host.querySelectorAll('.orderSide')].map((n,i)=>panel(n,i?null:flow))
 let at,frames,tick=+time.value,playing=false,began=0,raf=0
 function schedule(){
   if(!raf&&fold.open&&(!playing||!document.hidden))raf=requestAnimationFrame(frame)
 }
 function cancel(){
   if(raf)cancelAnimationFrame(raf)
   raf=0;playing=false
   play.textContent=tick===last?'Replay':'Play'
 }
 function frame(ms){
   raf=0
   if(!fold.open||(playing&&document.hidden)){cancel();return}
   if(playing)tick=min(last,max(tick,floor((ms-began)*hz/1000)))
   // A long seek can take several paints on a phone. Keep only the
   // selected pair, yield to controls, and honour a newer seek.
   const until=performance.now()+6
   while(frames.length<=tick){
     frames.push(at(frames.length))
     if(frames.length<=tick&&performance.now()>=until){
       host.setAttribute('aria-busy','true');schedule();return
     }
   }
   draw.forEach((show,i)=>show(frames,tick,i))
   time.value=tick
   const s=(tick/hz).toFixed(2)
   time.setAttribute('aria-valuetext',s+' seconds')
   read.textContent=s+' s'
   host.removeAttribute('aria-busy')
   if(playing&&tick<last)schedule()
   else cancel()
 }
 function seek(t,replace=false){
   tick=t;cancel()
   if(replace){
     frames=[];at=exp.release(+seed.value,rule.value)
     note.textContent=notes[rule.value]
   }
   host.setAttribute('aria-busy','true')
   schedule()
 }
 seed.onchange=rule.onchange=()=>seek(tick,true)
 time.oninput=()=>seek(+time.value)
 reset.onclick=()=>seek(0)
 function circle(){
   rule.value='noMatch';seed.value='1'
   seek(130,true)
 }
 turn.onclick=circle
 play.onclick=()=>{
   if(playing){cancel();schedule();return}
   if(tick===last)tick=0
   playing=true;began=performance.now()-1000*tick/hz
   play.textContent='Pause';schedule()
 }
 fold.addEventListener('toggle',()=>fold.open?schedule():cancel())
 document.addEventListener('visibilitychange',()=>document.hidden?cancel():schedule())
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
   if(!e.isIntersecting&&playing)cancel()
 }).observe(host)
 if('ResizeObserver' in window)new ResizeObserver(schedule).observe(host)
 else window.addEventListener('resize',schedule)
 time.max=last
 for(const e of [seed,rule,play,time,reset,turn])e.disabled=false
 if(new URLSearchParams(location.search).get('circle')==='1')circle()
 else seek(tick,true)
}
