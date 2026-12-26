import {printURL} from './photograph.js?v=1f299a82ae99'
import {filmAspect} from './gate.js?v=1f299a82ae99'
import {minimumZoom,attachedWing,specimenScene,specimenInfo,travelScale,selectSpecimen,pickSpecimen,onSpecimen} from './specimen.js?v=1f299a82ae99'
import {entryField,edgeOf,totalZoom,maxDepth,minimumField,stops,stopLabels,fieldOf,landmark,phase,describeDepth,unitLabel,restoreDepth,writeDepth,shiftDepth,materialOf,titleOf} from './matter-depth.js?v=1f299a82ae99'
import {runClock} from './clock.js?v=1f299a82ae99'
import {wingSource} from './wing-field.js?v=1f299a82ae99'
import {encodeWorld,decodeWorld} from './continuum.js?v=1f299a82ae99'
import {wingNotes,wingLayer,constrainWing,wingLimit,wingLabel,objective,apertures} from './wing.js?v=1f299a82ae99'
import {sceneReadout,windowFilm,drawingOffered} from './readout.js?v=1f299a82ae99'
import {probePanel,passWheel} from './probe-panel.js?v=1f299a82ae99'
export const samples=['Cell walls','Woven threads','Mineral strata','Thin film','Living water','Wing scales','Leaf pores','Pollen','Bee wing']
export {move,travelScale} from './specimen.js?v=1f299a82ae99'
export {layers,slideParams} from './specimen.js?v=1f299a82ae99'
export const zoomLabel=z=>{
 if(z<0)return z< -9?'2^'+Number(z.toFixed(3))+'×':+(2**z).toPrecision(3)+'×'
 const v=2**z
 if(z>=50)return '2^'+Number(z.toFixed(3))+'×'
 if(v>=1e4){
   const k=Math.floor(Math.log10(v)/3)
   return +(v/1000**k).toPrecision(4)+['','k','M','B','T'][k]+'×'
 }
 return (v<16?v.toFixed(2):+v.toPrecision(5))+'×'
}

// Links retain signed fixed-point centres. Never downcast a pan to a double,
// even for a slide that has been zoomed out after a deep exploration.
const maxZoom=16384,defaultSeed=8322
function origin(mode,seed=defaultSeed){
 return {mode,seed,x:0n,y:0n,bits:48,z:0,angle:135,time:0}
}
export function slideLink(m,base){
 const url=new URL('drop.html',base)
 url.searchParams.set('slide',m.mode)
 url.searchParams.set('seed',m.seed)
 writeDepth(m,url.searchParams)
 if(m.view==='model')url.searchParams.set('view','model')
 if(m.mode===8&&m.referenceAngle!=null)url.searchParams.set('keyAngle',m.referenceAngle)
 const lineage=encodeWorld(m.continuum)
 if(lineage)url.searchParams.set('lineage',lineage)
 const state=[m.mode===8?2:1,m.bits,m.z,m.angle,m.time??0,m.x.toString(16),m.y.toString(16)]
 if(m.mode===8)state.push(+!!m.pupal,m.na??'',m.offset??'',...(m.incident||[]))
 url.hash='scope='+state.join(',')
 return url.href
}
export function readSlide(href){
 try{
   const url=new URL(href),q=url.searchParams
   if(q.getAll('slide').length!==1||!(/^[0-8]$/).test(q.get('slide'))||q.getAll('seed').length>1)return null
   const seed=q.get('seed')??String(defaultSeed)
   if(!/^\d{1,10}$/.test(seed)||+seed>0xffffffff)return null
   const m=origin(+q.get('slide'),+seed)
   // The probe is the default. A drawing has to be asked for.
   if(q.has('view')){
     if(q.getAll('view').length!==1||!['probe','model'].includes(q.get('view')))return null
     if(q.get('view')==='model')m.view='model'
   }
   if(q.has('keyAngle')){
     const a=q.get('keyAngle')
     if(m.mode!==8||q.getAll('keyAngle').length!==1||a.length>32||
       !/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(a)||+a>360)return null
     m.referenceAngle=+a
   }
   if(q.has('lineage')){
     if(q.getAll('lineage').length!==1)return null
     m.continuum=decodeWorld(q.get('lineage'))
     if(!m.continuum)return null
   }
   if(!url.hash)return restoreDepth(m,q)?m:null
   const wing=m.mode===8&&url.hash.startsWith('#scope=2,')
   if((!wing&&!url.hash.startsWith('#scope=1,'))||url.hash.length>8500)return null
   const xs=url.hash.slice(9).split(',')
   if(wing){
     if(![9,13].includes(xs.length)||!['0','1'].includes(xs[6]))return null
     if(xs[6]==='1')m.pupal=true
     if(xs[7]!==''){
       if(!apertures.some(a=>String(a)===xs[7]))return null
       m.na=Number(xs[7])
     }
     if(xs[8]!==''){
       if(!/^-?\d{1,2}$/.test(xs[8])||Math.abs(+xs[8])>20)return null
       m.offset=+xs[8]
     }
     if(xs.length===13){
       const key=xs.slice(9)
       if(key.some(v=>v.length>32||!/^[-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v)))return null
       m.incident=key.map(Number)
       if(Math.abs(m.incident[0])>1||m.incident.slice(1).some(x=>x<0||x>100))return null
     }
     xs.length=6
   }
   if(xs.length!==6)return null
   const [bits,z,angle,time]=xs.slice(0,4).map((v,i)=>{
     const value=i===1&&attachedWing(m)&&q.has('aim')&&v.startsWith('-')?v.slice(1):v
     return v.length<=32&&/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(value)?Number(v):NaN
   })
   if(![bits,z,angle,time].every(Number.isFinite)||!Number.isInteger(bits)||bits>maxZoom+48||
      z< -32||z>maxZoom||bits<48+Math.max(0,Math.ceil(z))||angle<0||angle>360||time<0||time>1e8)return null
   const [x,y]=xs.slice(4).map(v=>{
     if(!/^-?[0-9a-f]+$/i.test(v)||v.length>Math.ceil(bits/4)+12)throw Error('Invalid centre')
     return v[0]==='-'?-BigInt('0x'+v.slice(1)):BigInt('0x'+v)
   })
   const restored={...m,bits,z,angle,time,x,y}
   if(m.mode===8){
     if(bits>48+wingLimit||z>wingLimit)return null
     // v16 links above 64× explicitly represented developing tissue.
     if(!wing&&z>=6)restored.pupal=true
     if(!q.has('aim')){
       constrainWing(restored)
       if(restored.x!==x||restored.y!==y)return null
     }
   }
   if(!restoreDepth(restored,q)||restored.pin&&!onSpecimen(restored,restored.pin))return null
   return restored
 }catch{return null}
}
const legends=[
 'Trace the ridges between neighboring cells and the raised centers inside them.',
 'Follow a thread across the weave. The fine ribs run along each strand.',
 'Turn the light across the bands to bring out the folds in the rock.',
 'Play the slide to watch color ripple across a shifting film.',
 'Play the current to follow drifting diatoms. Zoom in to see the pores in their silica shells.',
 'Look for scalloped edges, tiny crossbars and ridges on each overlapping scale.',
 'Play the slide to see pairs of guard cells open and close each pore.',
 'Side lighting reveals the three furrows and spines on each pollen grain.'
]
const glyphs={
 back:'M15 5l-7 7 7 7',
 share:'M12 14V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
 next:'M5 12h14m-6-6 6 6-6 6',
 prev:'M19 12H5m6-6-6 6 6 6',
 pick:'m7 10 5 5 5-5',
 home:'M4 12a8 8 0 1 0 2-5M4 4v5h5M12 9v6m-3-3h6',
 film:'M4 5h16v14H4zM8 5v14m8-14v14M4 9.7h4m8 0h4M4 14.3h4m8 0h4',
 light:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
 play:'M7 4l12 8-12 8Z',
 pause:'M8 5v14m8-14v14',
 explore:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m12.5-3.5-2 5-5 2 2-5Z',
 turn:'M4.6 10h8.8A1.6 1.6 0 0 1 15 11.6v5.3a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 16.9v-5.3A1.6 1.6 0 0 1 4.6 10M11.5 5.5h4a4.5 4.5 0 0 1 4.5 4.5v4m-2.7-2.6 2.7 2.8 2.7-2.8',
 shot:'M3 8h4l2-3h6l2 3h4v12H3zM8.5 13.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
 cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
 info:'M12 11v5m0-9v.3M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'

export function microscope(m,room,save,journey,swim,{underwater=false,linked=false,detector=null,onExplore=null,onReady,onShoot,onTurn=null,film,bind,mount,connected=true}={}){
 if(document.getElementById('matter'))return
 // Migrate old recursive zooms at the same address, bounded at the proton.
 if(!m.deep&&m.z>edgeOf(m)){
   const prior=m.z
   m.z=edgeOf(m);travelScale(m,prior-m.z)
 }
 const box=document.createElement('section')
 box.id='matter';box.tabIndex=-1
 box.setAttribute('aria-label','Microscope')
 box.innerHTML=`<div class="stage"><div class="gate">
   <div class="scopeField" role="application" aria-label="Procedural material study" tabindex="0"></div>
   <div class="scopeWait" role="status">Focusing…</div>
   <div class="scopeRuler" hidden aria-label="Simulated scale"><span></span><i></i></div>
 </div></div>
 <div class="scopeHead">
   <button id="exitLayer" aria-label="Return" title="Return">${icon('back')}<span>Return</span></button>
   <strong>Microscope</strong>
   <div class="scopeTools">
   <button class="scopeExplore" ${onExplore?'':'hidden'}>${icon('explore')}<span>Explore</span></button>
   <div class="scopeLinks">
     <button id="beyond" hidden></button>
     <button id="scopeFilm" aria-label="Scale film" title="Scale film (F)" ${film?'':'hidden'}>${icon('film')}<span>Film</span></button>
     <button class="scopeShare" aria-label="Share slide" title="Share slide">${icon('share')}<span>Share</span></button>
     <button class="scopeSwim" ${swim?'':'hidden'}>${icon('cube')}${underwater?'Back to 3D':'Swim in 3D'}</button>
   </div>
   </div>
 </div>
 <div class="scopeSpecimen">
   <div class="scopePicker">
     <span class="scopeIndex"></span>
     <label><select aria-label="Microstructure">${samples.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select>${icon('pick')}</label>
     <button class="scopeInfo" aria-label="Slide information" aria-expanded="true">${icon('info')}</button>
   </div>
   <div class="wingSteps" role="group" aria-label="Wing study" hidden>
     <button data-stop="0">Wing</button><button data-stop="4">Membrane</button><button data-stop="7">Pupal cells</button>
   </div>
   <div class="scopeBench" hidden>
     <label title="Numerical aperture of the simulated air objective">NA
       <select aria-label="Numerical aperture"><option value="">Full</option>${apertures.map(a=>'<option value="'+a+'">'+a.toFixed(2)+'</option>').join('')}</select>
     </label>
     <label>Focus <input type="range" min="-20" max="20" aria-label="Focus offset in micrometres"><span></span></label>
   </div>
   <div class="scopeCaption"><p></p><small>Simulated slide · Relative magnification</small></div>
 </div>
 <div class="scopeCopy" hidden><input aria-label="Slide link" readonly><button>Done</button></div>
 <div class="depthTrack">
   <div class="depthReadout"><strong></strong><span></span><button class="scopeCore" hidden>Track atom</button></div>
   <div class="depthRail" role="group" aria-label="Scales of matter">
    ${stops.map((id,i)=>'<button data-level="'+id+'" aria-label="'+stopLabels[i]+'">'+stopLabels[i]+'</button>').join('')}
   </div>
   <input type="range" min="0" step="any" aria-label="Scale of matter">
 </div>
 <div class="scopeBar">
   <div class="scopeLight">
     ${icon('light')}<input type="range" min="0" max="360" aria-label="Light direction">
     <span></span>
   </div>
   <div class="scopeScale">
     <button aria-label="Zoom out">−</button>
     <button class="scopeValue" aria-label="Set magnification" aria-expanded="false"><output></output>${icon('pick')}</button>
     <button aria-label="Zoom in">+</button>
     <button aria-label="Reset view" title="Reset view">${icon('home')}</button>
     <button class="scopeTurn" aria-label="Turn camera" title="Turn camera (C)" aria-keyshortcuts="C" ${onTurn?'':'hidden'}>${icon('turn')}</button>
     <form class="scopeFine" hidden>
       <label>Magnification <input type="text" inputmode="decimal" aria-label="Relative magnification" maxlength="32" required></label>
       <button type="submit">Set</button>
       <div>${[1,2,4,16,64,256].map(v=>'<button type="button" data-zoom="'+v+'">'+v+'×</button>').join('')}</div>
     </form>
   </div>
   <div class="scopeActions">
     <button id="flow" hidden aria-label="Play" aria-pressed="false"></button>
     <button id="exposeLayer">${icon('shot')}<span>Capture</span></button>
   </div>
 </div>
 <div class="scopeToast" role="status" hidden></div>`
 room.viewfinder.closest('#view').append(box)
 const $=s=>box.querySelector(s),c=$('.scopeField')
 const pick=$('select'),flow=$('#flow'),light=$('.scopeLight input'),capture=$('#exposeLayer'),fine=$('.scopeFine')
 const field=$('.scopeFine input'),value=$('.scopeValue'),toast=$('.scopeToast'),copy=$('.scopeCopy')
 const reset=$('[aria-label="Reset view"]'),minus=$('[aria-label="Zoom out"]'),plus=$('[aria-label="Zoom in"]')
 const bench=$('.scopeBench'),na=$('.scopeBench select'),offset=$('.scopeBench input'),ruler=$('.scopeRuler')
 const track=$('.depthTrack'),axis=track.querySelector('input'),rail=[...box.querySelectorAll('.depthRail button')]
 const sessions=new Map(),pts=new Map()
 const probe=probePanel(()=>{
   if(record)return
   if(m.view)delete m.view
   else m.view='model'
   changed()
 })
 track.prepend(probe.box)
 passWheel(track,()=>c)
 let lastWidth,lastHeight,record=false,alive=true,specimen,playing=false,stopClock,timer,settle,shutter
 const source=mount??(connected?wingSource(room,m):null)
 if(source)m.referenceAngle=source.angle
 let scene=specimenScene(m,detector,source)
 const restore=room.bindDisplay(room.viewfinder,present,s=>!!s.specimen)
 room.projection=source?{city:room.city}:null
 const release=bind({title:'Microscope',get scene(){return scene},update:(quick,post)=>draw(quick?1:2,post)})
 function present(event,n,total){
   if(!alive)return
   if(event==='error'){note('The lens was interrupted. Try moving the camera.',0);return}
   if(event==='present'){
     $('.scopeWait').hidden=true
     c.dataset.samples=room.output?.n||1
     // A picture that was finished in a hidden tab is only drawn on return.
     c.dataset.phase=room.quick?'motion':room.output?.n>=room.maxSamples?'settled':'refining'
     onReady?.()
   }
   if(event==='ready'||event==='render'){
     c.dataset.phase=event==='ready'?'settled':'refining'
     c.dataset.samples=n
     caption(event==='ready'?'Path traced':'Refining · '+n+'/'+total,room.packed?.[1324]===1)
   }
 }
 function note(text,delay=3000){
   toast.hidden=false;toast.textContent=text
   clearTimeout(timer)
   if(delay)timer=setTimeout(()=>toast.hidden=true,delay)
 }
 function setPlaying(active){
   playing=active
   stopClock?.()
   if(playing)stopClock=runClock({scene,active:()=>alive&&playing,rate:()=>1,
     paused:()=>record||room.exporting,step:seconds=>{m.time=seconds},paint:()=>draw(1)})
   const label=playing?'Pause':'Play'
   flow.setAttribute('aria-label',label)
   flow.setAttribute('aria-pressed',String(playing))
   flow.title=label
   flow.innerHTML=icon(playing?'pause':'play')+'<span>'+label+'</span>'
 }
 flow.onclick=()=>{
   if(record||flow.hidden)return
   setPlaying(!playing)
   draw(playing?1:2)
 }
 function recording(on){
   record=on
   for(const el of box.querySelectorAll('button,select,input'))el.disabled=on
   $('#exposeLayer span').textContent=on?'Exposing…':'Capture'
   if(!on)indicate()
 }
 function draw(level=1,post=false){
   if(!alive)return
   // A tool or a panel may just have mounted another body.
   room.gate?.fit()
   lastWidth=c.clientWidth;lastHeight=c.clientHeight
   scene.specimen=structuredClone(m);scene.time=m.time||0
   scene.specimen.aspect=filmAspect(scene,lastWidth,lastHeight)
   scene.seed=m.seed;scene.continuum=m.continuum
   room.update(scene,level===1,post)
 }
 async function photograph(){
   if(record||room.exporting)return
   pts.clear();setPlaying(false);clearTimeout(settle);recording(true)
   const snapshot=structuredClone(m)
   shutter=new AbortController()
   try{
     draw(2)
     const {url,raw,stats}=await onShoot(shutter.signal)
     const stored=await save(url,snapshot,raw,stats,scene)
     note(stored?'Saved to Gallery':'Saved for this session')
   }catch(e){if(alive)note('Could not save this exposure')}
   finally{shutter=null;if(alive)recording(false)}
 }
 function caption(status,field=false){
   if(m.deep){
     const {atom,name}=describeDepth(m)
     $('.scopeCaption small').textContent=[name,atom,...m.view==='model'?['Illustrative model']:[],status==='Path traced'?'Settled':status].join(' · ')
     return
   }
   $('.scopeCaption small').textContent=m.mode===8
     ?'Simulated wing · '+(field?'Scene radiance':m.incident?'Field key':'Bench lamp')+' · '+status
     :'Simulated slide · Illustrative scale · '+status
 }
 const floor=()=>source?minimumZoom(m,c.clientWidth||1200,c.clientHeight||820):0
 const limit=()=>maxDepth(m,c.clientWidth||1200,c.clientHeight||820)
 const go=z=>refresh(z-totalZoom(m))
 function visitLevel(key){
   if(record)return
   hideFine()
   if(key==='slide')go(0)
   else{
     const nm=landmark(m,key)
     const z=edgeOf(m)+Math.log2(entryField(m,c.clientWidth,c.clientHeight)/nm)
     go(z)
     if(m.deep){
       m.deep={...m.deep,nm}
       indicate()
     }
   }
   c.focus({preventScroll:true})
 }
 for(const b of rail)b.onclick=()=>visitLevel(b.dataset.level)
 axis.oninput=()=>go(Number(axis.value))
 function scaleUI(){
   const wing=m.mode===8,model=!!m.deep,drawn=model&&m.view==='model'
   const w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),nm=fieldOf(m,w,h)
   const {level,title,note,coreDistance}=specimenInfo(m,w/h)
   $('.scopeCore').hidden=!coreDistance
   const old=box.dataset.level
   box.dataset.level=level
   track.querySelector('strong').textContent=model?title:samples[m.mode]
   track.querySelector('.depthReadout span').textContent=(drawn?'Model · ':'')+unitLabel(nm)+' across'+(m.deep?.nm===minimumField?' · Limit':'')
   const formed=sceneReadout({...scene,specimen:m},windowFilm(room,w,h))
   probe.show(formed,drawingOffered({specimen:m},filmAspect(scene,w,h)))
   const lattice=rail[stops.indexOf('molecule')]
   lattice.textContent=/lattice|crystal/.test(titleOf(materialOf(m)))?'Lattice':'Molecule'
   lattice.setAttribute('aria-label',lattice.textContent)
   for(const b of rail)b.setAttribute('aria-pressed',String(b.dataset.level===level))
   axis.min=floor();axis.max=limit();axis.value=totalZoom(m)
   axis.style.setProperty('--read',100*(totalZoom(m)-floor())/(limit()-floor())+'%')
   axis.setAttribute('aria-valuetext',(model?title:samples[m.mode])+', '+unitLabel(nm)+' across')
   bench.hidden=$('.wingSteps').hidden=!wing||model
   ruler.hidden=false
   flow.hidden=!(source&&attachedWing(m))&&(model||![3,4,6].includes(m.mode))
   if(flow.hidden&&playing)setPlaying(false)
   $('.scopeSwim').hidden=!swim||wing||model
   if(model){
     $('.scopeCaption p').textContent=note
     c.setAttribute('aria-label',title+' · '+(drawn?'illustrative model':formed.probe)+' · '+unitLabel(nm)+' across')
   }else if(!wing){
     $('.scopeCaption p').textContent=legends[m.mode]
     c.setAttribute('aria-label','Procedural material study · '+samples[m.mode])
   }
   if(old!==level)caption('Preview')
   if(!wing||model){
     const pitch=nm/Math.max(w,h),goal=Math.min(w*.19,100)*pitch
     const base=10**Math.floor(Math.log10(goal))
     const length=base*([5,2,1].find(v=>v*base<=goal)||1)
     ruler.querySelector('i').style.width=length/pitch+'px'
     ruler.querySelector('span').textContent=unitLabel(length)
   }
 }
 function indicate(){
   scaleUI()
   if(m.mode===8&&!m.deep){
     const step=wingLayer(m.z,m.pupal)
     const label=wingLabel(m)
     pick.options[8].textContent=label
     $('.wingSteps button:nth-child(2)').textContent=m.pupal?'Adult':'Membrane'
     const {pitch,rayleigh,na:aperture}=objective(m,Math.max(1,c.clientWidth),Math.max(1,c.clientHeight))
     const base=10**Math.floor(Math.log10(100*pitch))
     const length=base*([5,2,1].find(k=>k*base<=100*pitch)||1)
     ruler.querySelector('i').style.width=length/pitch+'px'
     const distance=length>=1000?(length/1000)+' mm':+length.toPrecision(3)+' µm'
     ruler.querySelector('span').textContent=distance
     na.title='Simulated wing · NA '+aperture.toFixed(2)+' · Rayleigh separation '+rayleigh.toFixed(2)+' µm at 550 nm'
     na.value=String(m.na??'');offset.value=m.offset||0
     $('.scopeBench span').textContent=(m.offset>0?'+':'')+(m.offset||0)+' µm'
     $('.scopeCaption p').textContent=wingNotes[step]
     for(const [i,b] of [...$('.wingSteps').children].entries())b.setAttribute('aria-pressed',String(i===step))
     c.setAttribute('aria-label',step===2?'Developing pupal epithelium model · '+label:'Adult bee · '+label)
   }
   $('output').textContent=zoomLabel(totalZoom(m))
   minus.disabled=totalZoom(m)<=floor()+1e-10;plus.disabled=totalZoom(m)>=limit()-1e-9
   light.value=m.angle
   $('.scopeLight span').textContent=m.angle+'°'
   light.setAttribute('aria-valuetext',m.angle+' degrees')
   $('.scopeLight svg').style.transform='rotate('+m.angle+'deg)'
 }
 function refresh(dz=0,x=0,y=0,dx=0,dy=0){
   if(record||!alive)return
   if(!source&&linked&&totalZoom(m)===0&&dz<0)return close()
   if(dz>0&&totalZoom(m)>=limit()-1e-9&&!dx&&!dy)return
   if(dz||dx||dy)travelScale(m,dz,x,y,dx,dy,c.clientWidth,c.clientHeight)
   changed()
 }
 function changed(control){
   const current=m.pupal?'pupa':m.mode
   if(specimen!==current){
     // A pending exposure must never appear under another specimen's label.
     specimen=current
     delete c.dataset.samples;delete c.dataset.phase
     $('.scopeWait').hidden=false
   }
   indicate()
   if(c.dataset.phase)c.dataset.phase='pending'
   draw(1);clearTimeout(settle);settle=setTimeout(()=>{if(!playing&&!record)draw(2)},180)
 }
 const pos=e=>{
   const r=c.getBoundingClientRect(),d=Math.max(r.width,r.height,1)
   return [(e.clientX-r.left-r.width*.5)/d,(e.clientY-r.top-r.height*.5)/d]
 }
 const span=()=>{const [a,b]=pts.values();return Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const center=()=>{const [a,b=a]=pts.values();return [(a[0]+b[0])*.5,(a[1]+b[1])*.5]}
 $('.scopeCore').onclick=()=>{
   if(record||!m.deep)return
   try{
     if(selectSpecimen(m,-m.deep.x,-m.deep.y,c.clientWidth,c.clientHeight,true))changed()
   }catch(error){note(error.message,2400)}
 }
 let tap=null
 c.onpointerdown=e=>{
   if(pts.size>1||record)return
   tap=pts.size||e.button!==0?null:pos(e)
   c.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e));c.focus({preventScroll:true})
 }
 c.onpointermove=e=>{
   if(!pts.has(e.pointerId))return
   const a=center(),dist=pts.size===2?span():1
   pts.set(e.pointerId,pos(e));const b=center()
   if(tap&&Math.hypot(b[0]-tap[0],b[1]-tap[1])>.003)tap=null
   refresh(pts.size===2?Math.log2(span()/dist):0,b[0],b[1],b[0]-a[0],b[1]-a[1])
 }
 c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>{
   if(!pts.delete(e.pointerId))return
   if(tap&&!record&&e.type==='pointerup'&&selectSpecimen(m,...pos(e),c.clientWidth,c.clientHeight)){
     // The tapped height is the one in focus.
     delete m.offset
     note('Point tracked · in focus',1000)
     changed()
   }
   tap=null
 }
 c.onwheel=e=>{e.preventDefault();refresh(-e.deltaY*(e.deltaMode===2?1:e.deltaMode?.18:e.ctrlKey?.015:.008),...pos(e))}
 c.ondblclick=e=>refresh(1,...pos(e))
 minus.onclick=e=>refresh(e.shiftKey?-.1:-1)
 plus.onclick=e=>refresh(e.shiftKey?.1:1)
 reset.onclick=()=>{
   Object.assign(m,{x:0n,y:0n,bits:48,z:0})
   delete m.deep;delete m.gateAspect;delete m.anchor;delete m.pin;delete m.sample;delete m.pupal;delete m.offset;refresh()
 }
 // The iris and the focus shape every ray, so both expose a new film.
 na.onchange=()=>{
   if(na.value)m.na=Number(na.value)
   else delete m.na
   changed()
 }
 offset.oninput=()=>{m.offset=Number(offset.value);changed()}
 light.oninput=()=>{m.angle=+light.value;changed('light')}
 function hideFine(){fine.hidden=true;value.setAttribute('aria-expanded','false')}
 value.onclick=()=>{
   if(!fine.hidden){hideFine();return}
   value.setAttribute('aria-expanded','true')
   fine.hidden=false
   field.value=totalZoom(m)<15&&totalZoom(m)>=-9?String(+(2**totalZoom(m)).toFixed(6)):'2^'+totalZoom(m)
   field.setCustomValidity('');field.focus();field.select()
 }
 field.oninput=()=>field.setCustomValidity('')
 fine.onsubmit=e=>{
   e.preventDefault()
   const n=field.value.trim().replace(',','.')
   const z=n.startsWith('2^')&&n.length>2?Number(n.slice(2)):Math.log2(Number(n))
   if(!Number.isFinite(z)||z<floor()||z>limit()+.0005){
     field.setCustomValidity('Enter a value between '+zoomLabel(floor())+' and '+zoomLabel(limit())+'.');field.reportValidity();return
   }
   hideFine();go(n==='2^'+limit().toFixed(3)?limit():z);c.focus()
 }
 for(const b of fine.querySelectorAll('button[data-zoom]'))b.onclick=()=>{hideFine();go(Math.log2(+b.dataset.zoom))}
 for(const b of $('.wingSteps').children)b.onclick=()=>{
   const stop=+b.dataset.stop
   if(stop===0)reset.click()
   else if(stop===7){
     m.pupal=true
     refresh(m.z<6?7-m.z:0)
   }else{
     const dz=m.pupal?0:stop-m.z
     delete m.pupal
     refresh(dz)
   }
   c.focus()
 }
 function select(){
   bench.hidden=ruler.hidden=$('.wingSteps').hidden=m.mode!==8
   pick.options[8].textContent=samples[8]
   $('.scopeSwim').hidden=!swim||m.mode===8
   caption('Preview')
   c.setAttribute('aria-label','Procedural material study')
   pick.value=m.mode
   $('.scopeIndex').textContent=String(m.mode+1).padStart(2,'0')
   $('.scopeCaption p').textContent=legends[m.mode]
   flow.hidden=![3,4,6].includes(m.mode)
   setPlaying(false)
   if(journey){
     const b=$('#beyond'),dest=journey()
     b.hidden=!dest
     if(dest){b.textContent=dest.title;b.insertAdjacentHTML('beforeend',icon('next'));b.onclick=()=>{close();dest.enter()}}
   }
   refresh()
 }
 pick.onchange=()=>{
   // Each slide keeps its own place. Probe or Model is one choice for all.
   const {view}=m
   sessions.set(m.mode,{...m})
   for(const key of ['view','pupal','na','offset','referenceAngle','incident','continuum','material','deep','gateAspect','anchor','pin','sample'])delete m[key]
   Object.assign(m,sessions.get(+pick.value)||{...origin(+pick.value,m.seed),time:m.time||0})
   if(view)m.view=view
   else delete m.view
   select()
 }
 $('.scopeInfo').onclick=e=>{
   const cap=$('.scopeCaption')
   cap.hidden=!cap.hidden
   e.currentTarget.setAttribute('aria-expanded',String(!cap.hidden))
 }
 $('.scopeSwim').onclick=()=>{if(swim){close();swim({...m})}}
 $('#scopeFilm').onclick=()=>{if(film&&!record&&!room.exporting)film()}
 $('.scopeShare').onclick=async()=>{
   const url=slideLink(m,location.href)
   if(playing){setPlaying(false);draw(2)}
   try{await navigator.clipboard.writeText(url);note('Slide link copied')}
   catch{
     const link=$('.scopeCopy input')
     copy.hidden=false;link.value=url;link.focus();link.select()
   }
 }
 $('.scopeCopy button').onclick=()=>{copy.hidden=true;c.focus()}
 box.onpointerdown=e=>{
   if(e.target===c)toast.hidden=true
   if(!fine.hidden&&!fine.contains(e.target)&&!value.contains(e.target))hideFine()
   if(!copy.hidden&&!copy.contains(e.target))copy.hidden=true
 }
 $('.scopeTurn').onclick=()=>{if(!record&&!room.exporting)onTurn()}
 $('.scopeExplore').onclick=()=>{
   if(!record&&onExplore)onExplore(()=>new Promise(resolve=>{
     box.addEventListener('close',resolve,{once:true})
     close()
   }))
 }
 $('#exitLayer').onclick=()=>close()
 capture.onclick=photograph
 box.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'&&(!fine.hidden||!copy.hidden)){e.preventDefault();hideFine();copy.hidden=true;c.focus();return}
   if(record||['INPUT','SELECT'].includes(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key.toLowerCase()==='f'&&film&&!e.repeat){e.preventDefault();return $('#scopeFilm').click()}
   if(e.key.toLowerCase()==='x'&&!e.repeat)return $('.scopeExplore').click()
   if(e.key.toLowerCase()==='c'&&!e.repeat&&onTurn)return $('.scopeTurn').click()
   if(e.key==='Escape'||e.key.toLowerCase()==='j'){e.preventDefault();close();return}
   if(e.key==='End'){e.preventDefault();visitLevel('limit');return}
   if(e.key==='+'||e.key==='=')refresh(1)
   if(e.key==='-')refresh(-1)
   if(e.target!==c)return
   if(e.key===' '&&!e.repeat){e.preventDefault();photograph()}
   if(e.key.toLowerCase()==='p'&&!e.repeat&&!flow.hidden)flow.click()
   if(e.key==='Home')reset.click()
   const step=e.shiftKey?.02:.1
   if(e.key.startsWith('Arrow')){
     e.preventDefault()
     refresh(0,0,0,step*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),step*((e.key==='ArrowUp')-(e.key==='ArrowDown')))
   }
 }
 const resized=()=>{
   if(lastWidth===c.clientWidth&&lastHeight===c.clientHeight)return
   pts.clear();refresh()
 }
 const resize=new ResizeObserver(resized);resize.observe(c)
 function close(){
   if(!alive||record||room.exporting)return
   alive=false;stopClock?.();resize.disconnect();shutter?.abort()
   clearTimeout(timer);clearTimeout(settle)
   restore();box.remove();release()
   box.dispatchEvent(new Event('close'))
   room.viewfinder.focus({preventScroll:true})
   if(room.scene)room.update(room.scene)
 }
 // How far a place stands out of the slide, in metres. Sections are flat.
 async function relief(u,v){
   const {whole:q}=room.gate,side=Math.max(q.width,q.height)
   const hit=await room.pick(q.left+q.width/2+u*side,q.top+q.height/2+v*side)
   return hit?.[5]===11?hit[1]*fieldOf(m,q.width,q.height)*1e-9:0
 }
 box.camera={
   get scene(){return scene},canvas:room.viewfinder,photograph,
   pause(){setPlaying(false);clearTimeout(settle)},
   change(next){
     scene=next
     for(const k of Object.keys(m))delete m[k]
     Object.assign(m,structuredClone(next.specimen),{time:scene.time})
     indicate();draw(2)
   },
   async pick(gate,action){
     const {w,h}=gate,side=Math.max(w,h),x=(gate.x-w/2)/side,y=(gate.y-h/2)/side
     const lock=action==='track'||action==='macro'||action==='core'||action==='focus'
     // The objective stands a working distance above the point in focus.
     const over=action==='focus'?0:await relief(x,y)-await relief(...m.anchor||[0,0])
     const candidate=lock?m:structuredClone(m)
     const {u,v,selected}=pickSpecimen(candidate,{...gate,core:action==='core'})
     if(!selected)return {hit:{sky:true,uv:[u,v]}}
     const depth=+(scene.focus-over).toFixed(9)
     if(lock){
       if(action==='focus')delete m.offset
       if(action==='macro')travelScale(m,1,u,v,0,0,w,h)
       indicate();draw(2)
     }
     return {hit:{sky:false,depth,site:specimenInfo(candidate,w/h),uv:[u,v]}}
   },
   async archive({canvas,raw,stats,scene:s}){
     const result=await save(await printURL(canvas,stats.observation),s.specimen,raw,stats,s)
     return {stored:!!result}
   },
   close
 }
 select();c.focus()
 if(matchMedia('(max-height: 510px),(max-width: 700px) and (max-height: 700px)').matches||m.mode===8&&matchMedia('(max-width: 700px)').matches)$('.scopeInfo').click()
 if(!m.deep)note(matchMedia('(pointer: coarse)').matches?'Pinch to magnify · Drag to explore':'Scroll to magnify · Drag to explore',1800)
}
