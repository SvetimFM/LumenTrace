const runs=[
 ['Street level, 28 mm Ideal zoom.',[1007.48,1029.18],[472.08,424.96],[614.45,702.01]],
 ['Elevated, 85 mm Ideal zoom with very close focus. The pupil requires a broader cone.',[645.13,466.33],[656.28,538.58],[863.68,698.04]],
 ['Elevated, 135 mm Ideal zoom focused at 295 m. The narrow field allows more pruning.',[731.78,363.09],[564.71,216.02],[360.46,245.81]],
 ['Elevated, 250 mm multi-element telephoto. Only traversal order changes.',[771.28,567.46],[446.07,410.52],[799.04,496.31]]
];
const names=['Shibuya','Times Square','Rialto'],buttons=[...document.querySelectorAll('#lensTests button')];
function show(i){
 const [caption,...pairs]=runs[i],max=Math.max(...pairs.flat());
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 document.getElementById('chart').innerHTML=pairs.map(([a,b],j)=>'<strong>'+names[j]+'<em>'+Math.round(100*Math.abs(1-b/a))+(b<=a?'% less time':'% more time')+'</em></strong>'+[a,b].map((v,k)=>'<div class="bar '+(k?'new':'')+'"><i style="width:calc((100% - 80px) * '+(v/max)+')"></i><span>'+v.toFixed(2)+' ms</span></div>').join('')).join('');
 document.getElementById('caption').textContent=caption
}
buttons.forEach((b,i)=>b.onclick=()=>show(i));show(2)

const get=id=>document.getElementById(id)
const slider=get('split'),pair=get('pair')
function reveal(){
 pair.style.setProperty('--split',slider.value+'%')
 slider.setAttribute('aria-valuetext',slider.value+'% '+get('leftLabel').textContent+', '+
   (100-slider.value)+'% '+get('rightLabel').textContent)
}
slider.oninput=reveal
reveal()

const inspect=get('inspectFrame')
// Pooled means at 30 pixels per degree, after processing the complete
// image. See docs/evidence/display-error.json for regions and precision.
// Label, magnification, source rectangle, MetalFX and Lumen.
const details={
 race:{
   whole:["Full frame",1,[0,0,980,653],0.144,0.133],
   bill:["Bill",11,[244,252,270,263],0.290,0.319],
   eye:["Eye",11,[260,238,278,253],0.225,0.189],
   near:["Yellow duck",2,[538,246,860,554],0.124,0.119],
   shallows:["Lake bed",1.8,[18,384,531,643],0.110,0.097]
 },
 rain:{
   whole:["Full frame",1,[0,0,980,653],0.123,0.109],
   people:["People",1.85,[4,315,480,640],0.140,0.129],
   street:["Street",2.2,[580,475,975,649],0.151,0.142],
   signs:["Signs",1.64,[405,12,924,398],0.139,0.120]
 }
}
const detail=get('detail'),box=get('region')
function examine(){
 const choice=metal&&detail.value!=='whole'
 const zoom=inspect.getAttribute('aria-pressed')==='true'
 const walk=subject==='walk'
 pair.style.setProperty('--zoom',zoom?2:1)
 pair.style.setProperty('--focus',walk?'50% 50%':subject==='trout'?'57% 69%':subject==='race'?(metal?'48% 47%':'92% 68%'):'100% 46%')
 box.hidden=!choice
 get('errors').hidden=!metal
 inspect.textContent=choice?'Zoom '+details[subject][detail.value][1]+'×':'Zoom 2×'
 if(!metal)return
 const [,z,[l,t,r,b],fx,lumen]=details[subject][detail.value]
 get('errorsAt').textContent='FLIP · '+(r-l)+' × '+(b-t)+' px'
 get('flip').textContent='MetalFX '+fx.toFixed(3)+'  /  Lumen '+lumen.toFixed(3)
 if(!choice)return
 // Centre the region where possible without sampling past an edge.
 const place=(mid,extent)=>Math.max(0,Math.min(z-1,mid*z/extent-.5))
 const x=place((l+r)/2,980),y=place((t+b)/2,653)
 pair.style.setProperty('--focus',100*x/(z-1)+'% '+100*y/(z-1)+'%')
 pair.style.setProperty('--zoom',z)
 box.style.inset=[z*t/653-y,1-z*r/980+x,1-z*b/653+y,z*l/980-x]
   .map(value=>100*value+'%').join(' ')
}
detail.onchange=()=>{
 press(inspect,detail.value!=='whole')
 examine()
}
inspect.onclick=()=>{
 press(inspect,inspect.getAttribute('aria-pressed')!=='true')
 detail.value='whole'
 examine()
}

const views=[...document.querySelectorAll('[data-view]')]
const frames=[...document.querySelectorAll('[data-photo]')]
const studies=[...document.querySelectorAll('[data-study]')]
const query=new URLSearchParams(location.search)
let metal=query.get('study')==='metal',subject=views.find(v=>v.dataset.view===query.get('view'))?.dataset.view||'rain',reference=false
const press=(button,chosen)=>button.setAttribute('aria-pressed',String(chosen))
function compare(){
 if(metal&&subject==='walk')subject='rain'
 if(metal&&subject==='trout')subject='race'
 get('compare').classList.toggle('metal',metal)
 for(const button of studies)press(button,button.dataset.study===(metal?'metal':'live'))
 for(const view of views)view.hidden=metal&&!Object.hasOwn(details,view.dataset.view)
 const walk=subject==='walk',lake=subject==='race',trout=subject==='trout'
 const name=trout?'Trout at close focus':lake?'Duck race':walk?'Traced walk':'Shibuya crossing'
 const left=trout?['Earlier','Disc area']:metal?['MetalFX','16 samples']:walk?['Single frame','16 samples']:['Earlier','Still reference']
 const right=metal?'Lumen':walk?'Temporal':'Current'
 for(const b of views)press(b,b.dataset.view===subject)
 for(const [index,b] of frames.entries()){
   press(b,reference===!!index)
   b.textContent=left[index]
 }
 const label=left[+reference]
 get('leftLabel').textContent=label
 get('rightLabel').textContent=right
 const folder='motion/'
 const put=(id,path,title)=>{
   const image=get(id),src=folder+path
   if(image.getAttribute('src')!==src)image.src=src
   image.alt=name+', '+title
 }
 if(metal&&detail.dataset.scene!==subject){
   detail.dataset.scene=subject
   detail.replaceChildren(...Object.entries(details[subject]).map(([key,[title]])=>new Option(title,key)))
   if(query.get('detail')&&Object.hasOwn(details[subject],query.get('detail'))){
     detail.value=query.get('detail')
     press(inspect,detail.value!=='whole')
   }
   query.delete('detail')
 }
 examine()
 pair.style.aspectRatio=trout?'1024/754':walk?'16/9':'980/653'
 if(metal){
   put('motionFrame',subject+'-m4-lumen.png',right)
   put('comparison',subject+(reference?'-m4-area.png':'-m4-fx.png'),label)
   get('scaleNote').textContent='Both methods start with 353 × 235 samples on an M4 Mac mini.'
 }else if(trout){
   put('motionFrame','trout-live.png',right)
   put('comparison',reference?'trout-area.png':'trout-earlier.png',label)
 }else{
   put('motionFrame',walk?'temporal.webp':subject+'-live.png',right)
   put('comparison',walk?(reference?'reference.webp':'single.webp'):
     subject+(reference?'-held.png':'-earlier.png'),label)
 }
 get('metalNote').hidden=!metal
 get('rasterNote').hidden=walk||metal||trout
 get('lensNote').hidden=!trout
 get('traceNote').hidden=get('walkNotes').hidden=!walk
 get('openLive').href='./?live='+subject+'&preview=raster'
 get('openLive').textContent=lake?'Play the duck race ↗':'Play the crossing ↗'
 reveal()
}
for(const b of studies)b.onclick=()=>{
 const selected=b.dataset.study==='metal'
 if(metal!==selected){metal=selected;reference=false;resetDetail();compare()}
}
function resetDetail(){
 if(detail.value&&detail.value!=='whole'){detail.value='whole';press(inspect,false)}
}
for(const b of views)b.onclick=()=>{if(b.dataset.view!==subject)resetDetail();subject=b.dataset.view;compare()}
for(const b of frames)b.onclick=()=>{reference=b.dataset.photo==='reference';compare()}

compare()

// The simulator and its assets are optional on the research page.
// Load them only when the experiment approaches the viewport.
const school=document.querySelector('#schoolStudy')
if(school){
 const load=async()=>{
   try{
     const {study}=await import('./school-study.js?v=a24778a34563')
     await study(school)
   }catch(error){
     console.warn('School comparison unavailable',error)
     school.removeAttribute('aria-busy')
     school.dataset.error=''
     school.querySelector('#splashNote').textContent='The comparison could not start. Reload this page to try again.'
   }
 }
 if(location.hash==='#school')load()
 else if('IntersectionObserver' in window){
   const near=new IntersectionObserver(([entry])=>{
     if(entry.isIntersecting){near.disconnect();load()}
   },{rootMargin:'240px'})
   near.observe(school)
 }else load()
}

// Start the interactive trials only on demand. Follow a link from
// this page as well as a direct link into the app.
function experiment(id,start,warning){
 const panel=document.getElementById(id)
 if(!panel)return
 let loading=false
 async function show(){
   if(!panel.open||loading)return
   loading=true
   try{await start(panel)}
   catch(error){
     console.warn('Experiment unavailable',id,error)
     warning(panel)
   }
 }
 const visit=()=>{
   if(location.hash!=='#'+id)return
   panel.open=true
   panel.scrollIntoView()
 }
 panel.addEventListener('toggle',show)
 window.addEventListener('hashchange',visit)
 visit()
 show()
}
experiment('alignment',async panel=>{
 const {alignment}=await import('./school-alignment.js?v=a24778a34563')
 await alignment(panel)
},panel=>{
 panel.querySelector('#orderStudy').removeAttribute('aria-busy')
 panel.querySelector('#orderNote').textContent='The trial could not start. Reload this page to try again.'
})
experiment('recency',async panel=>{
 const {recency}=await import('./pose-age.js?v=a24778a34563')
 recency(panel)
},panel=>{
 panel.querySelector('.agePlot').hidden=true
 panel.querySelector('.ageHeader').textContent='Time with a pose older than 50 ms'
})
experiment('pupil',async panel=>{
 const {pupilStudy}=await import('./pupil-study.js?v=a24778a34563')
 pupilStudy(panel)
},panel=>{
 panel.querySelector('figure').textContent='The lens diagram could not load. Reload this page to try again.'
})
