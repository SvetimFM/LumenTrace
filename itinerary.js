import {fields} from './field.js?v=dbc2a56769fd'
import {spots} from './mapdata.js?v=dbc2a56769fd'
import {worlds} from './world.js?v=dbc2a56769fd'
import {freshSeed,validSeed,worldID} from './journey.js?v=dbc2a56769fd'
import {overlooks} from './overlooks.js?v=dbc2a56769fd'
import {samples} from './matter.js?v=dbc2a56769fd'
const $=id=>document.getElementById(id)
const studies=['Flowers','Portrait','Macro','Nocturne']
const regions=['Tokyo','Seattle','New York','Paris','London','Venice']
const fieldNotes={estuary:'Bridges & canals',orbit:'Lunar observatory',quay:'Urban night',alpine:'Alpine shore',canyon:'Desert valley',drop:'Microscopic world · 3D'}
const locations=fields.map(f=>[f.id,f.name,f.id,fieldNotes[f.id]])
const drop=locations.find(f=>f[0]==='drop')
const sites=[
 ['earth','Earth','cards/earth','Orbit and explore'],drop,...locations.filter(f=>f!==drop),
 ['grove','Maple grove','grove','Through the seasons'],
 ['blossom','Cherry blossom','blossom','Spring at the lake'],
 ['pavilion','The Pavilion','pavilion','Your prints in orbit']
]
const cities=spots.map(([name,key],i)=>[key,name,'city'+i,regions[i]])
const lab=[10,7,9,8,0,1,2,3,4,5].map(i=>[i,i>=7?studies[i-7]:worlds[i],'scene'+i,
 ['Refraction','Neon bokeh','Softboxes','Mountains','Caustics','Color gels','','Garden','Light rigs','Beetle & dew','Woven light'][i]])
const slides=[8,4,7,5,6,0,3,1,2].map(i=>['slide'+i,samples[i],'slide'+i,[3,4,6].includes(i)?'Moving slide':'Slide'])
export const shelves=[['Worlds',sites],['Earth',[sites[0],...cities,['after-rain','After Rain','cards/after-rain','Shibuya'],...overlooks.map(p=>[p.id,p.name,p.id,'Terrain'])]],['Micro',[drop,...slides]],['Studio',lab]]
export function chooseWorld(s,dialog,visit,trail=[],start=0){
 const current=worldID(s)
 const linked=validSeed(s.worldSeed),def=linked?s.worldSeed:s.seed
 dialog('Explore Lumen',`<div id="itinerary">
 <div id="switchWorld">${shelves.map(([title],i)=>'<button data-shelf="'+i+'">'+title+'</button>').join('')}</div>
 <div class="seedControls">
   <label><input type="checkbox" id="seedLock" ${linked?'checked':''}> Link seed</label>
   <input type="number" aria-label="World seed" id="rootSeed" min="1" max="16000000" step="1" value="${def}" required>
   <button id="rollSeed" class="secondary" aria-label="Randomize world seed">${icon('shuffle')}</button>
   <button class="secondary" id="buildSeed">Generate</button>
 </div>
 <p id="worldNote"></p>
 <div id="landings"></div>
 <div class="journeyFoot"><button id="rollWorld" class="secondary">${icon('shuffle')} Surprise me</button>
 <button id="resumeTrip" class="secondary">${trail.length?'Retrace last step':'Enter the Pavilion'}</button></div>
 <section id="stops" hidden><h3>Recent views</h3><div></div></section>
 </div>`,true,true)
 const input=$('rootSeed'),lock=$('seedLock')
 let group=start
 const buildTarget=()=>shelves[group][1].find(([id])=>id===current&&id!=='pavilion')||shelves[group][1][0]
 function notes(){
   $('worldNote').textContent=group===1?'Mapped geography with generated façades and street life.':group===2?'Swim through Living Drop in 3D or magnify a slide. Select a surface in the viewfinder to take your own sample.':group===3?'Pick a subject to open the studio. Change the lens, light and shutter to explore its motion.':lock.checked?'Your world seed travels with you. Each destination interprets it differently.':'Open a world or use a seed to generate a variation.'
 }
 function show(i){
   group=i
   $('itinerary').dataset.group=i
   $('buildSeed').textContent='Generate '+buildTarget()[1]
   notes()
   for(const b of $('switchWorld').children)b.setAttribute('aria-pressed',String(+b.dataset.shelf===i))
   const grid=$('landings'),items=shelves[i][1]
   grid.innerHTML=items.map(([id,title,cover,description],k)=>`<button data-place="${k}" aria-pressed="${id===current}" class="placeCard${id==='drop'?' dropCover':''}">
    <img src="${cover}.jpg" alt=""><span><small>${description}</small><strong>${title}</strong>${id==='drop'?'<em>'+(current===id?'Current view':'Swim in 3D')+'</em>':''}</span>${id===current?icon('check'):''}</button>`).join('')
   for(const b of grid.children)b.onclick=()=>go(items[+b.dataset.place][0])
   if(group===2){
     const button=document.createElement('button')
     button.id='sampleHere';button.className='secondary';button.textContent='Sample current scene'
     button.onclick=()=>visit('sample');$('worldNote').append(button)
   }
 }
 function go(id,fresh=false){
   if(lock.checked&&(!input.reportValidity()||!validSeed(+input.value)))return
   if(id===current&&!fresh&&(!lock.checked||+input.value===(s.worldSeed||s.seed))){
     visit('resume');return
   }
   visit(id,lock.checked?+input.value:null)
 }
 for(const b of $('switchWorld').children)b.onclick=()=>show(+b.dataset.shelf)
 lock.onchange=()=>show(group)
 input.oninput=()=>{lock.checked=true;if(group!==2)notes()}
 $('rollSeed').onclick=()=>{input.value=freshSeed();input.oninput()}
 $('buildSeed').onclick=()=>{lock.checked=true;go(buildTarget()[0],true)}
 input.onkeydown=e=>{if(e.key==='Enter')$('buildSeed').click()}
 $('resumeTrip').onclick=()=>trail.length?visit('back'):go('pavilion')
 $('rollWorld').onclick=()=>{
   const items=shelves[group][1].filter(([id])=>id!==current)
   go(items[Math.floor(Math.random()*items.length)][0])
 }
 if(trail.length){
   $('stops').hidden=false
   for(let i=trail.length-1;i>=0;i--){
     const {scene:past}=trail[i],btn=document.createElement('button')
     btn.textContent=(past.type===6?past.name:lab.find(([k])=>k===past.type)?.[1]||'Studio')+' · '+past.lens+' mm'
     btn.className='secondary'
     btn.onclick=()=>visit('stop',i)
     $('stops').lastElementChild.append(btn)
   }
 }
 show(start)
}
