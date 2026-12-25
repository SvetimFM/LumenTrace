import {phenology} from './canopy.js?v=e4181a4310c5'
import {timeLabel,sunlight} from './mapdata.js?v=e4181a4310c5'
import {sunAt} from './stage.js?v=e4181a4310c5'
import {NOW} from './stood.js?v=e4181a4310c5'
export const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const $=id=>document.getElementById(id)
export const calendarLabel=date=>months[+date.slice(5,7)-1]+' '+Number(date.slice(8,10))
// The year as well, when it is not this one.
export const dayLabel=date=>calendarLabel(date)+(+date.slice(0,4)===NOW?'':', '+Number(date.slice(0,4)))
// What the trees do on this day.
export function seasonOn(date,lat,lon){
 if(Math.abs(lat)<20)return 'Evergreen canopy'
 const a=phenology(date,[lat,lon],0),b=phenology(date,[lat,lon],3)
 return b.bloom>.25?'Cherry blossom':a.leaf<.06?'Bare branches':a.fall>.25?'Autumn color':a.bud<.95?'Spring leaf-out':'Green canopy'
}
export function dayOfYear(date){
 const base=date.slice(0,4)+'-01-01'
 return (Date.parse(date)-Date.parse(base))/86400000
}
export function dateFor(year,n){
 return new Date(Date.UTC(year,0,1+n)).toISOString().slice(0,10)
}
export function solarChart(s){
 // Sample at quarter-hour intervals in the location's actual time zone.
 const sp={...s},path=[]
 for(let i=0;i<=96;i++){
   sp.hour=i*.25;sunlight(sp)
   path.push(+(sp.alt*180/Math.PI).toFixed(2))
 }
 return path
}
export function seasonPanel(scene,dialog,apply){
 const earth=!['orbit','pavilion'].includes(scene.field)
 const trial={...scene},start=scene.hour
 dialog(earth?'Season & sunlight':'Station lighting',`
 <section id="season">
 <div class="annual"><span id="localDay"></span><strong id="timeDisplay"></strong></div>
 <div id="solar" aria-label="Sun altitude through the day"></div>
 <label class="sunRail">Local time<input id="solarTime" type="range" min="0" max="1439" value="${Math.round(start*60)}"></label>
 <div class="timeStops">${['Sunrise','Solar noon','Golden hour','Blue hour','Night'].map((v,i)=>'<button data-hour="'+(i+1)+'">'+v+'</button>').join('')}</div>
 <div class="annual"><label for="dateEdit">Date</label><input id="dateEdit" type="date" min="1850-01-01" max="2199-12-31" value="${scene.date}"></div>
 <input id="annualRail" type="range" aria-label="Day of year" min="0">
 <div id="monthStrip">${months.map((m,i)=>'<button data-month="'+i+'">'+m+'</button>').join('')}</div>
 ${earth?`<div id="leafNote"></div><p>Tree growth and color follow species, latitude and day of year. Local weather is simulated.</p>`:'<p>Lighting uses the station’s reference latitude and clock.</p>'}
 <div class="yearActions">${earth?'<button class="secondary" id="yearPlay">Play year</button>':''}<button class="primary" id="calendarApply">Set date & light</button></div><p role="status" id="seasonError" hidden></p></section>`,false,true)
 let graph='',year
 const input=$('dateEdit'),day=$('annualRail'),clock=$('solarTime')
 function refresh(replot=false){
   if(replot){
     year=+trial.date.slice(0,4)
     day.max=dayOfYear(year+'-12-31');day.value=dayOfYear(trial.date)
     input.value=trial.date
     for(const b of $('monthStrip').children)b.setAttribute('aria-pressed',String(+b.dataset.month===+trial.date.slice(5,7)-1))
     graph=solarChart(trial).map((v,i)=>(i?'L':'M')+i*5+' '+(82-.81*v).toFixed(2)).join(' ')
     if(earth){
       const a=phenology(trial.date,[trial.lat,trial.lon],0),stage=seasonOn(trial.date,trial.lat,trial.lon)
       $('leafNote').textContent=Math.abs(trial.lat)<20?'Low latitude · '+stage:stage+' · Maple leaf cover '+Math.round(a.leaf*100)+'%'
     }
   }
   sunAt(trial,trial.sunMode===6?0:trial.sunMode)
   const alt=trial.alt*180/Math.PI,x=trial.hour*20,y=82-.81*alt
   $('localDay').textContent=calendarLabel(trial.date)+', '+year+' · '+Math.round(alt)+'° sun'
   $('timeDisplay').textContent=timeLabel(trial.hour)
   clock.value=Math.round(trial.hour*60)
   $('solar').innerHTML=`<svg aria-hidden="true" viewBox="0 0 480 165"><defs><linearGradient id="skyTint" x2="0" y2="1"><stop stop-color="#f3ae63" stop-opacity=".45"/><stop offset=".5" stop-color="#e78e66" stop-opacity=".1"/><stop offset=".85" stop-color="#7b83e8" stop-opacity=".24"/></linearGradient></defs>
   <path d="${graph}V165H0Z" fill="url(#skyTint)"/><path stroke="#ffffff30" stroke-dasharray="3 4" d="M0 82H480M120 0V165M240 0V165M360 0V165"/>
   <path d="${graph}" stroke="#efb488" stroke-width="2" fill="none"/>
   <path d="M${x} 0V165" stroke="white" opacity=".6"/>
   <circle cx="${x}" cy="${y}" r="14" fill="#ffc47933"/><circle cx="${x}" cy="${y}" r="6" fill="#ffdfa4"/></svg>`
   for(const b of document.querySelectorAll('[data-hour]'))b.setAttribute('aria-pressed',String(+b.dataset.hour===trial.sunMode))
 }
 day.oninput=()=>{trial.date=dateFor(year,+day.value);refresh(true)}
 input.onchange=()=>{if(input.value&&input.validity.valid){trial.date=input.value;refresh(true)}}
 for(const b of $('monthStrip').children)b.onclick=()=>{trial.date=new Date(Date.UTC(year,+b.dataset.month,15)).toISOString().slice(0,10);refresh(true)}
 for(const b of document.querySelectorAll('[data-hour]'))b.onclick=()=>{trial.sunMode=+b.dataset.hour;refresh()}
 clock.oninput=()=>{trial.hour=+clock.value/60;trial.sunMode=0;refresh()}
 function submitYear(play){return async e=>{
   if(!input.value||!input.reportValidity())return
   const button=e.currentTarget,err=$('seasonError')
   const title=button.textContent
   for(const b of button.parentNode.children)b.disabled=true
   button.textContent='Updating light…'
   try{await apply({...trial},button,play)}catch{
     err.hidden=false;err.textContent='The scene could not be rebuilt. Try a different date.'
   }finally{for(const b of button.parentNode.children)b.disabled=false;button.textContent=title}
 }}
 $('calendarApply').onclick=submitYear(false)
 if(earth)$('yearPlay').onclick=submitYear(true)
 refresh(true)
}

// Take every frame from the same tripod on the same local calendar day.
// Always compute from the anchor so a short February cannot drift into March.
export function monthFrame(s,step){
 const [year,month,day]=s.date.split('-').map(Number)
 const index=(month-1+step)%12
 const last=new Date(Date.UTC(year,index+1,0)).getUTCDate()
 const date=new Date(Date.UTC(year,index,Math.min(day,last))).toISOString().slice(0,10)
 const frame={...s,date}
 if(s.sunMode!==6)sunAt(frame,s.sunMode||0)
 return frame
}
// One speculative mesh at a time, with no frame queue. Visitors can stop
// on any date. A canceled worker reply must never move the camera.
export function playYear(anchor,prepare,show,failed){
 const bar=document.createElement('button'),cancel=new AbortController()
 const {signal}=cancel
 bar.id='annualStop'
 bar.title='Stop on the current date'
 $('view').append(bar)
 let timer,seen=false
 const stop=()=>{cancel.abort();clearTimeout(timer);bar.remove()}
 for(const event of ['pointerdown','keydown','wheel']){
   window.addEventListener(event,e=>{if(e.target!==bar)stop()},{capture:true,passive:true,signal})
 }
 bar.onclick=stop
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal})
 function display(i){
   bar.textContent='Ⅱ   Stop year  ·  '+(i+1)+' / 12'
   bar.style.setProperty('--progress',100*(i+1)/12+'%')
   seen=false
   const next=monthFrame(anchor,i+1)
   const ready=prepare(next).then(()=>true,()=>false)
   const advance=async()=>{
     if(signal.aborted)return
     if(!seen){timer=setTimeout(advance,125);return}
     const ok=await ready
     if(signal.aborted)return
     if(!ok){stop();failed();return}
     if(i===11)stop()
     else display(i+1)
     show(next)
   }
   timer=setTimeout(advance,1250)
 }
 display(0)
 return {present:()=>{seen=true},signal}
}
