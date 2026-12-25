import {lotSeed} from './architecture.js?v=e4181a4310c5'
import {anyWeather} from './weather.js?v=e4181a4310c5'
export const dailyHome='https://lumen-raylab-7pa.sorason.chatgpt.site/?daily=1'
export const dateKey=(now=Date.now())=>new Date(now).toISOString().slice(0,10)
const prompts=[
 ['Negative space','Let the emptiest part of the frame carry the photograph.'],
 ['A second horizon','Find a reflection or a line that divides the world in two.'],
 ['The small hours','Make something very small feel important.'],
 ['Colour temperature','Look for a warm subject in cold light, or the reverse.'],
 ['Almost abstract','Get close enough that the place becomes a pattern.'],
 ['In layers','Find a foreground, a middle distance and a reason to look beyond.'],
 ['An interruption','Find one thing that breaks a rhythm.'],
 ['A sliver of light','Build the frame around the brightest edge.']
]
export function brief(day){
 const n=Math.floor(Date.parse(day+'T00:00Z')/86400000),seed=lotSeed(n,73,42)%14999999+1
 const [title,tip]=prompts[lotSeed(n,21,3)%prompts.length]
 const index=(n*7+Math.floor(n/11)*5)%11
 const field=['estuary','quay','orbit','canyon','alpine'][index-6]
 const hour=field==='orbit'?17.9:[7.75,9.25,14.5,16.25,18,20.75][lotSeed(n,4,17)%6]
 return {day,title,tip,field,city:field?null:index,seed,hour,rain:field&&['orbit','canyon','alpine'].includes(field)?0:(seed%10)/10,weather:(seed%31)/100}
}
const api='./api/daily'
const get=id=>document.getElementById(id)
const headers=day=>({'x-lumen-day':day,'content-type':'application/octet-stream'})
const validID=s=>/^[a-f0-9-]{36}$/.test(s)
async function request(url,options={}){
 const res=await fetch(url,{...options,signal:AbortSignal.timeout(options.method?28000:4600)})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('The public contact sheet is offline.')
 const data=await res.json()
 if(!res.ok)throw Error(data.message||'Unable to reach the contact sheet.')
 return data
}
async function encode(url){
 const img=new Image();img.src=url;await img.decode()
 async function copy(edge,limit){
   const c=document.createElement('canvas'),scale=Math.min(1,edge/Math.max(img.width,img.height))
   c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale)
   const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height)
   for(let q=.92;q>.22;q-=.1){
     const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',q))
     if(blob&&blob.size<=limit)return blob
   }
   throw Error('Use a smaller photograph.')
 }
 const a=await copy(1440,675840),b=await copy(360,71680),head=new DataView(new ArrayBuffer(4))
 head.setUint32(0,a.size)
 return new Blob([head.buffer,a,b])
}
export function dailyCamera(dialog,notify,roll){
 const url=new URL(location.href),hosted=location.hostname!=='svetimfm.github.io'
 const link=get('dailyLink')
 link.href=hosted?new URL('./?daily=1',url):dailyHome
 if(url.searchParams.get('daily')!=='1')return null
 document.body.classList.add('daily')
 const pending=hosted?request(api).catch(()=>null):Promise.resolve(null)
 let meta,rule,place,offset=0,sending=false
 const mayPost=()=>meta&&meta.day===rule.day&&!meta.entry
 const sheetLink=id=>'?daily=1&frame='+id
 async function copyLink(id){
   const href=new URL(sheetLink(id),url).href
   try{await navigator.clipboard.writeText(href);get('copyFrame').textContent='Copied'}catch{get('copyFrame').replaceWith(Object.assign(document.createElement('input'),{value:href,readOnly:true}))}
 }
 function openFrame(id){
   if(!validID(id))return
   const own=meta?.entry?.id===id
   dialog('Daily exposure','<img class="photo" alt="Shared exposure" src="'+api+'?id='+id+'"><p id="missingFrame" hidden>This exposure was removed or is unavailable.</p><div class="galleryActions"><button id="toSheet" class="secondary">Today’s sheet</button><button id="copyFrame" class="primary">Copy photo link</button>'+(own?'<button class="secondary" id="withdraw">Withdraw</button>':'')+'</div>',true)
   get('dialog').querySelector('.photo').onerror=()=>{if(get('missingFrame'))get('missingFrame').hidden=false}
   get('toSheet').onclick=()=>sheet()
   get('copyFrame').onclick=()=>copyLink(id)
   if(own)get('withdraw').onclick=async e=>{
     if(!e.target.dataset.confirm){e.target.dataset.confirm=1;e.target.textContent='Remove permanently · no replacement?';return}
     try{
       await request(api+'?id='+id,{method:'DELETE',headers:headers(rule.day)})
       await sheet()
     }catch(error){e.target.textContent=error.message}
   }
 }
 function review(item){
   if(!mayPost())return sheet()
   const signin=meta.signIn
   const action=signin?'<a class="primary" id="giveConsent">Sign in to review</a>':'<button class="primary" id="finalize">Publish my one exposure</button>'
   dialog('Your selection','<img class="photo" alt="Selected exposure" src="'+item.url+'"><p>Publish one photograph and four camera settings on today’s public contact sheet. Your account name stays private. You can withdraw today, but cannot replace your submission. A shared link remains viewable after today.</p><p id="posting" role="status"></p><div class="galleryActions"><button class="secondary" id="cancelReview">Keep shooting</button>'+action+'</div>',true)
   get('cancelReview').onclick=()=>get('dialog').close()
   if(signin){
     const a=get('giveConsent')
     a.href=signin
     a.onclick=()=>{try{sessionStorage.lumenReview=item.id}catch{}}
     return
   }
   get('finalize').onclick=async e=>{
     if(sending)return
     const el=e.target,status=get('posting')
     el.disabled=sending=true;status.textContent='Preparing photograph…'
     try{
       const body=await encode(item.url),s=item.scene
       const settings=[s.lens,s.stop,s.shutter,s.iso].join(',')
       status.textContent='Publishing…'
       const result=await request(api+'?settings='+settings,{method:'POST',body,headers:headers(rule.day)})
       meta.entry={id:result.id};openFrame(result.id)
     }catch(error){status.textContent=error.message}
     finally{el.disabled=sending=false}
   }
 }
 let task=0
 async function sheet(start=0){
   const ticket=++task
   offset=start
   dialog('Daily frame','<div class="dailyBrief"><small id="dayLabel"></small><h3>'+rule.title+'</h3><p>'+rule.tip+'</p><p>One place, one moment. Choose your position, lens and film. Shoot freely, then publish one frame before midnight UTC.</p><button class="primary" id="backDaily">Return to camera</button> <a class="secondary" href="./">Free shoot</a></div><div id="dailyRoll"></div><h3>Public contact sheet</h3><div id="entries">Loading…</div>',true)
   get('dayLabel').textContent=rule.day+' · '+place
   get('backDaily').onclick=()=>get('dialog').close()
   const current=()=>ticket===task&&get('entries')
   meta=hosted?await request(api+'?offset='+offset).catch(()=>null):null
   if(!current())return
   if(!meta){get('entries').textContent='Public sheet unavailable. Your shots stay in Gallery. Retry when online.';return}
   if(meta.day!==rule.day){get('entries').innerHTML='<a class="primary" href="?daily=1">Start today’s challenge</a>';return}
   const own=meta.entry
   const shots=roll().filter(r=>r.daily===rule.day)
   if(own){
     get('dailyRoll').innerHTML=own.removed?'<p>Exposure withdrawn. Your slot resets at midnight UTC.</p>':'<p>Submitted · <button class="secondary" id="myDaily">View my exposure</button></p>'
     if(!own.removed)get('myDaily').onclick=()=>openFrame(own.id)
   }else if(shots.length){
     get('dailyRoll').innerHTML='<h3>Select a local take</h3><div class="tiles">'+shots.map((r,i)=>'<button data-review="'+i+'"><img alt="Review take '+(i+1)+'" src="'+r.url+'"></button>').join('')+'</div>'
     for(const b of document.querySelectorAll('[data-review]'))b.onclick=()=>review(shots[b.dataset.review])
   }
   const tiles=meta.frames.filter(r=>validID(r.id)).map(({id,settings})=>{
     const [f,a,t,iso]=JSON.parse(settings).map(Number)
     return '<button data-frame="'+id+'"><img loading="lazy" alt="Open photograph" src="'+api+'?id='+id+'&small=1"><small>'+f+' mm · ƒ/'+a+' · '+(t<.15?'1/'+Math.round(1/t):t)+' s · ISO '+iso+'</small></button>'
   }).join('')
   get('entries').innerHTML=(tiles?'<div class="tiles">'+tiles+'</div>':'<p>No public photographs yet today.</p>')+(start?'<button class="secondary" id="prevSheet">Previous</button>':'')+(meta.more?'<button class="secondary" id="nextSheet">Next</button>':'')
   for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>openFrame(b.dataset.frame)
   if(start)get('prevSheet').onclick=()=>sheet(start-24)
   if(meta.more)get('nextSheet').onclick=()=>sheet(start+24)
 }
 return {
   async start(destination,fieldDestination,timeLabel){
     meta=await pending;rule=brief(meta?.day||dateKey())
     const s=await (rule.field?fieldDestination(rule.field,rule.seed,rule.day,rule.hour):destination(rule.city,rule.day,rule.hour))
     Object.assign(s,anyWeather(s,rule.rain),{weather:rule.weather,stream:false,time:rule.seed%61})
     place=s.name+' · '+timeLabel(s.hour)
     get('assignment').textContent='Daily · '+s.name;get('assignment').onclick=get('sheetBtn').onclick=()=>sheet()
     get('assignment').title=rule.title+' · '+rule.tip
     return s
   },
   day:()=>rule?.day,
   ready(){
     const id=url.searchParams.get('frame')
     if(validID(id||''))openFrame(id)
     else notify(rule.title+' · '+rule.tip,7200)
   },
   restore(){
     if(url.searchParams.get('review')){
       let selected
       try{selected=+sessionStorage.lumenReview;delete sessionStorage.lumenReview}catch{}
       const item=roll().find(r=>r.id===selected&&r.daily===rule.day)
       if(item&&mayPost())review(item);else sheet()
       history.replaceState(null,'','?daily=1')
     }
   },
   review
 }
}
