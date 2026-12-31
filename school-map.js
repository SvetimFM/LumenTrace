import {landing,across,spots} from './school-spots.js?v=a24778a34563'

// Changing the clock is a lookup, even on a slow tablet. Only an
// open, visible map asks a worker to fill in missing trajectories.
export function splashMap(host,exp,choose){
 const get=id=>host.querySelector('#'+id)
 const fold=get('landingStudy'),map=get('dropMap')
 const count=get('spotCount'),read=get('spotReading')
 const wider=get('wider'),narrower=get('narrower'),similar=get('similar')
 const controls=[],curves=[],sites=[],labels=[],displayed=[]
 let worker,done=0,tick=0,point,active=(spots-1)/2
 let near=!('IntersectionObserver' in window),failed=false
 function travel(i){
   controls[active].tabIndex=-1
   controls[i].tabIndex=0
   active=i
 }
 function step(event,i){
   const x=i%across
   const next={ArrowLeft:i-(x>0),ArrowRight:i+(x<across-1),
     ArrowUp:i-across,ArrowDown:i+across,Home:i-x,End:i+across-1-x}[event.key]
   if(next==null)return
   event.preventDefault()
   if(controls[next])controls[next].focus()
 }
 function prepare(){
   for(let i=0;i<spots;i++){
     const b=document.createElement('button')
     sites[i]=landing(exp,i)
     labels[i]='Row '+(Math.floor(i/across)+1)+', column '+(i%across+1)
     b.type='button'
     b.setAttribute('aria-label',labels[i])
     b.setAttribute('aria-pressed','false')
     b.tabIndex=i===active?0:-1
     b.onfocus=()=>travel(i)
     b.onkeydown=event=>step(event,i)
     b.onclick=()=>{travel(i);choose(sites[i])}
     controls.push(b)
     map.append(b)
   }
 }
 function paint(){
   if(!fold.open||!point)return
   if(!controls.length)prepare()
   let plus=0,minus=0,choice=''
   for(let i=0;i<controls.length;i++){
     const b=controls[i],site=sites[i]
     const selected=Math.abs(site[0]-point[0])+Math.abs(site[1]-point[1])<1e-6
     if(b.getAttribute('aria-pressed')!==String(selected))b.setAttribute('aria-pressed',selected)
     const d=curves[i]?.[tick]
     if(d==null)continue
     if(d>1)plus++
     if(d< -1)minus++
     const change=displayed[i]!==d
     if(!selected&&!change)continue
     const amount=Math.abs(d)<.005?'Same gap':Math.abs(d).toFixed(2)+' cm '+(d>0?'wider':'narrower')
     if(selected)choice='B · '+amount
     if(!change)continue
     displayed[i]=d
     const sign=d>1?'+':d< -1?'−':''
     if(sign){
       // Area grows with distance up to 30 cm. Keep the sign
       // legible even at the one-centimetre threshold.
       b.dataset.gap=sign
       b.style.setProperty('--diameter',Math.sqrt(.32+.49*Math.min(1,Math.abs(d)/30))*100+'%')
     }else b.removeAttribute('data-gap')
     const word=labels[i]+', '+amount
     b.title=word
     b.setAttribute('aria-label',word)
   }
   wider.textContent=plus
   narrower.textContent=minus
   similar.textContent=done-minus-plus
   count.textContent=failed?'Map interrupted':done<spots?done+' / '+spots:(tick/24).toFixed(2)+' s'
   read.textContent=failed?'Close and reopen to retry.':choice
 }
 function stop(){
   worker?.terminate()
   worker=null
 }
 function work(){
   if(!fold.open||!near||document.hidden){stop();return}
   if(worker||done===spots||failed)return
   if(!controls.length)prepare()
   const wait=sites.map((_,i)=>i).filter(i=>!curves[i])
   const distance=i=>Math.hypot(...sites[i].map((x,k)=>x-exp.centre[k]))
   wait.sort((i,j)=>distance(i)-distance(j))
   function failure(){
     failed=true
     stop()
     map.setAttribute('aria-busy','false')
     paint()
   }
   try{
     const task=new Worker(new URL('./school-worker.js?v=a24778a34563',import.meta.url),{type:'module'})
     worker=task
     task.onmessage=({data})=>{
       if(worker!==task)return
       if(data.failed){failure();return}
       curves[data.index]=data.delta
       if(++done===spots){
         stop()
         map.setAttribute('aria-busy','false')
       }
       paint()
     }
     task.onerror=()=>{if(worker===task)failure()}
     map.setAttribute('aria-busy','true')
     task.postMessage(wait)
   }catch{failure()}
 }
 fold.ontoggle=()=>{failed=false;paint();work()}
 if(!near)new IntersectionObserver(([entry])=>{
   near=entry.isIntersecting
   work()
 },{rootMargin:'150px'}).observe(fold)
 document.addEventListener('visibilitychange',work)
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',work)
 if(new URLSearchParams(location.search).get('landings')==='1')fold.open=true
 return (time,impact)=>{
   tick=time
   point=impact
   paint()
 }
}
