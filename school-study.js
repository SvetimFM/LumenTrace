import {alarmLog,schoolWindow,schoolPoint,signalCounts} from './school-signals.js?v=a24778a34563'
import {splashMap} from './school-map.js?v=a24778a34563'
import {newPose,turnOf,turnBone,carry} from './skin.js?v=a24778a34563'
import {stroke,flex} from './swim-pose.js?v=a24778a34563'
import {swimmerOf} from './swimmers.js?v=a24778a34563'
import {chasePair,duration,readSchool,impactTime} from './school-pair.js?v=a24778a34563'

const {min,max,sin,PI,round,abs}=Math
const M=newPose(2),R=new Float64Array(9)
const amber='#ffae70',silver='#b9f1df'
function circle(c,x,y,r,colour){
 c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
}
// Project a section of the same articulated body that the lens
// sees. Positions are in metres in the horizontal plane.
export function animal(c,{state:p,body},unit,head=false){
 const q=swimmerOf(body.name),L=body.L,hunt=!!body.prey
 const drive=stroke(p[12],q.fluke,q.stiff),phase=2*PI*p[10]
 turnOf(R,p[6],p[7],p[8])
 turnBone(M,0,-1,R,[0,0,0],[p[0],p[1],p[2]])
 function point(x,y,v){
   flex(M,1,0,R,L,v,drive,phase)
   const a=carry([],M,1,[x*L,y*L,v*L])
   return [a[0],a[2]]
 }
 c.lineJoin='round';c.lineCap='round'
 for(const fin of q.fins){
   if(!hunt&&fin.flat)continue
   for(const sign of fin.once?[1]:[1,-1]){
     c.beginPath()
     for(const [x,y,z] of fin.line)c.lineTo(...point(sign*x,y,z))
     c.lineWidth=hunt?.006:unit*.90
     c.strokeStyle=hunt?'#d98557':'#86d3c6'
     c.stroke()
   }
 }
 const left=[],right=[]
 for(const [z,y,r,aspect] of q.body){
   left.push(point(-r*aspect,y,z));right.push(point(r*aspect,y,z))
 }
 c.beginPath()
 for(const where of left.concat(right.reverse()))c.lineTo(...where)
 c.closePath()
 c.lineWidth=unit*(hunt?.72:.64)
 c.strokeStyle=hunt?'#ffe0a3':silver
 c.fillStyle=hunt?amber:silver
 c.fill();c.stroke()
 if(head)circle(c,...point(0,0,.365),min(.008,max(.006,1.8*unit)),'#ffecad')
 if(hunt){
   const mid=point(0,.07,.09)
   c.beginPath();c.moveTo(...point(0,.03,-.33));c.lineTo(...mid);c.lineTo(...point(0,.04,.39))
   c.strokeStyle='#be633a';c.lineWidth=.005;c.stroke()
   for(const side of [-1,1])circle(c,...point(side*.038,.03,.386),.0055,'#492a21')
 }
}
function wave(c,waves,point,time,unit){
 const age=time-impactTime
 const [x,z]=point
 if(age>0&&age<4){
   // Display the support of the same radial wave packet that
   // the pressure step sees. Brightness shows the disturbance.
   const radius=waves.group*age
   const lo=max(0,radius-.5),hi=radius+.5
   const width=hi-lo
   const light=c.createRadialGradient(x,z,lo,x,z,hi)
   for(let i=0;i<=96;i++){
     const r=lo+width*i/96,amplitude=waves.amplitude(r,age)
     const k=.20+.34*(.5+.5*sin(waves.k*r-waves.omega*age))
     light.addColorStop(i/96,'rgba(106,221,249,'+k*amplitude+')')
   }
   c.fillStyle=light;c.beginPath();c.arc(x,z,hi,0,2*PI);c.fill()
 }
 c.beginPath();c.arc(x,z,7*unit,0,2*PI)
 c.lineWidth=1.6*unit;c.strokeStyle='#6cd9ff';c.stroke()
 circle(c,x,z,1.7*unit,'#c0efff')
}
// A line connects present positions. Its direction comes from the
// previous tick's sender. A small arrow survives at phone widths.
function warnings(c,school,signals,unit){
 c.lineCap='round'
 c.lineJoin='round'
 const r=min(.034,max(.023,5*unit))
 c.lineWidth=1.35*unit
 for(const {id,source,from} of signals.values()){
   const [x,,z]=school.get(id).state
   c.beginPath()
   if(source==='neighbour'){
     const [u,,v]=school.get(from).state
     const dx=x-u,dz=z-v,h=Math.hypot(dx,dz)
     if(h<3.5*unit)continue
     const a=dx/h,b=dz/h
     const w=min(3.2*unit,h*.26)
     const X=x-1.24*w*a,Z=z-1.24*w*b
     c.moveTo(u+.74*w*a,v+.74*w*b);c.lineTo(X,Z)
     c.lineTo(X-w*(a-.67*b),Z-w*(b+.67*a));c.moveTo(X,Z)
     c.lineTo(X-w*(a+.67*b),Z-w*(b-.67*a))
     c.strokeStyle='#ffbce7'
   }else if(source==='wave'){
     c.arc(x,z,r,0,2*PI)
     c.strokeStyle='#6fdcff'
   }else if(source==='hunter'){
     c.moveTo(x,z+r);c.lineTo(x+r,z);c.lineTo(x,z-r);c.lineTo(x-r,z);c.closePath()
     c.strokeStyle='#ffbd6b'
   }else continue
   c.stroke()
 }
}
function panel(node,exp){
 const water=node.querySelector('canvas')
 const c=water.getContext('2d',{alpha:false})
 const size=node.querySelector('.gap'),aligned=node.querySelector('.alignment')
 const dot=water.ownerDocument.createElement('canvas')
 let span=0,previous,scale=1
 const track=[]
 function rescale(){
   const w=water.getBoundingClientRect().width
   if(!w)return
   const r=min(2.5,max(1,devicePixelRatio))
   const n=round(w*r)
   if(n===span)return
   span=water.width=water.height=dot.width=dot.height=n
   scale=r
   const p=dot.getContext('2d')
   const shade=p.createRadialGradient(n*.5,n*.44,0,n*.5,n*.52,n*.73)
   shade.addColorStop(0,'#1d4c4c');shade.addColorStop(1,'#0b222c')
   p.fillStyle=shade;p.fillRect(0,0,n,n)
   for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++)circle(p,n*(.5+.25*x/exp.side),n*(.5+.25*y/exp.side),.85*r,'#97c8bd47')
 }
 return (run,t,impact,{cx,cz,side},signals)=>{
   rescale()
   if(!span)return
   if(run!==previous){track.length=0;previous=run}
   const n=span,r=scale,unit=side*r/n
   const school=run(t),{alignment,clear,hunter,mouth,nearest:at}=readSchool(school)
   size.textContent=round(clear*100)+' cm'
   aligned.textContent=round(alignment*100)+'%'
   c.setTransform(1,0,0,1,0,0)
   const d=n*side/exp.side
   const left=n*(.5+(cx-exp.centre[0])/exp.side)-d/2
   const top=n*(.5-(cz-exp.centre[1])/exp.side)-d/2
   c.drawImage(dot,max(0,left),max(0,top),d,d,0,0,n,n)
   const bar=.25*n/side
   c.fillStyle='#b3d6d1'
   c.fillRect(14*r,n-14*r,bar,1.15*r)
   for(const x of [0,bar-r])c.fillRect(x+14*r,n-18*r,r,5*r)
   c.font=(10.5*r)+'px Inter,system-ui';c.fillText('25 cm',14*r,n-22*r)
   c.translate(.5*span,.5*span);c.scale(span/side,-span/side);c.translate(-cx,-cz)
   if(impact)wave(c,exp.waves,impact,t,unit)
   // History is sampled at a fixed cadence, independent of paint rate.
   c.beginPath()
   for(let i=max(0,Math.ceil((t-.71)*24));i<t*24;i++){
     if(!track[i]){
       const q=run(i/24).get(hunter.body.id).state
       track[i]=[q[0],q[2]]
     }
     c.lineTo(...track[i])
   }
   c.lineTo(hunter.state[0],hunter.state[2])
   c.strokeStyle='#ffb57091';c.lineWidth=1.2*unit;c.stroke()
   c.beginPath();c.moveTo(mouth[0],mouth[2]);c.lineTo(at[0],at[2])
   c.strokeStyle='#fff1cb96';c.setLineDash([2*unit,3*unit]);c.stroke();c.setLineDash([])
   if(signals)warnings(c,school,signals,unit)
   for(const fish of [...school.values()].sort((a,b)=>a.state[1]-b.state[1]))animal(c,fish,unit)
 }
}
export async function study(host){
 const exp=await chasePair(alarmLog)
 let edit=exp.splash(),tick=18,request=0,started=0,view
 const fold=host.querySelector('#alarmStudy')
 const stats=[...fold.querySelectorAll('tbody tr')].map(row=>row.querySelectorAll('td'))
 const centre=host.querySelector('#centreDrop'),step=host.querySelector('#nextTick')
 const show=[...host.querySelectorAll('.shoalSide')].map(node=>panel(node,exp))
 const play=host.querySelector('#swim'),reset=host.querySelector('#place')
 const clock=host.querySelector('#swimTime'),now=host.querySelector('#swimRead')
 const pool=host.querySelector('#splash'),status=host.querySelector('#splashNote')
 const lens=host.querySelector('#inCamera')
 const drawMap=splashMap(host,exp,point=>cast(point,false,tick))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function render(){
   const t=tick/24
   const runs=[exp.calm,edit.at]
   view=schoolWindow(exp,fold.open&&runs.map(run=>run(t)),edit.point)
   for(const [i,run] of runs.entries()){
     const row=fold.open&&run.signals[tick]
     show[i](run,t,i?edit.point:null,view,row)
     if(row)signalCounts(row).forEach((n,j)=>{stats[j][i].textContent=n})
   }
   step.disabled=tick===duration*24
   drawMap(tick,edit.point)
   clock.value=tick
   lens.href='./?live=shoal&preview=raster&chase='+[tick,...edit.point].join(',')
   now.textContent=t.toFixed(2)+' s'
   clock.setAttribute('aria-valuetext',t.toFixed(2)+' seconds')
 }
 function stop(){
   if(request)cancelAnimationFrame(request)
   request=0;play.textContent=tick===duration*24?'Replay':'Play'
 }
 function frame(ms){
   const n=min(duration*24,max(0,Math.floor(.024*(ms-started))))
   if(n!==tick){tick=n;render()}
   if(tick===duration*24){stop();return}
   request=requestAnimationFrame(frame)
 }
 function start(){
   if(tick===duration*24){tick=0;render()}
   started=performance.now()-1000*tick/24
   request=requestAnimationFrame(frame);play.textContent='Pause'
 }
 function cast(point,run,pose=18){
   const next=exp.splash(point)
   if(!next){status.textContent='Choose open water inside the pool.';return}
   edit=next
   reset.disabled=!point
   stop()
   tick=run&&!reduced.matches?0:pose
   play.textContent=tick===duration*24?'Replay':'Play'
   render()
   if(run&&!tick)start()
   const [x,z]=edit.point.map((v,i)=>round((v-exp.centre[i])*100))
   status.textContent=point&&!x&&!z?'Splash centred.':point?'Splash moved '+abs(x)+' cm '+(x<0?'left':'right')+' and '+abs(z)+' cm '+(z<0?'down':'up')+' from centre.':'Splash returned to its starting point.'
 }
 pool.onclick=e=>{
   if(!e.detail){cast(exp.centre,true);return}
   const b=pool.querySelector('canvas').getBoundingClientRect()
   cast(schoolPoint(view,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height),true)
 }
 pool.onkeydown=e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,-1],ArrowUp:[0,1]}[e.key]
   if(!delta)return
   e.preventDefault()
   const limit=.47*exp.side
   cast(edit.point.map((x,i)=>exp.centre[i]+max(-limit,min(limit,x-exp.centre[i]+.1*delta[i]))),false)
 }
 const firstWave=impactTime*24+1
 centre.onclick=()=>cast(exp.centre,false,firstWave)
 step.onclick=()=>{tick=min(tick+1,duration*24);stop();render()}
 fold.ontoggle=render
 reset.onclick=()=>cast(null,false)
 play.onclick=()=>request?stop():start()
 clock.oninput=()=>{tick=+clock.value;stop();render()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe(host)
 if('ResizeObserver' in window)new ResizeObserver(render).observe(host)
 else window.addEventListener('resize',render)
 if(new URLSearchParams(location.search).get('signals')==='1'){
   fold.open=true
   cast(exp.centre,false,firstWave)
 }else render()
 for(const e of [pool,play,clock,centre])e.disabled=false
 host.removeAttribute('aria-busy')
}
