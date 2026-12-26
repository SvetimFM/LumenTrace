import {fields} from './field.js?v=1f299a82ae99'
import {spots} from './mapdata.js?v=1f299a82ae99'
import {worlds} from './world.js?v=1f299a82ae99'
import {freshSeed,validSeed,worldID} from './journey.js?v=1f299a82ae99'
import {overlooks} from './overlooks.js?v=1f299a82ae99'
import {samples} from './matter.js?v=1f299a82ae99'
import {famous} from './landmark-index.js?v=1f299a82ae99'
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
 ['bells','The second bell','june-lake','Mirror Lake · Installation'],
 ['eclipse','A private eclipse','june-canyon','Red Narrows · Installation'],
 ['pavilion','The Pavilion','pavilion','Your prints in orbit']
]
const cities=spots.map(([name,key],i)=>[key,name,'city'+i,regions[i]])
const lab=[10,7,9,8,0,1,2,3,4,5].map(i=>[i,i>=7?studies[i-7]:worlds[i],'scene'+i,
 ['Refraction','Neon bokeh','Softboxes','Mountains','Caustics','Color gels','','Garden','Light rigs','Beetle & dew','Woven light'][i]])
const rainGlass=[13,'Rain Glass','cards/rain-glass','Drops on a live view']
lab.unshift(rainGlass)
lab.push(['lab','Light table','scene2','Optics experiment'])
const slides=[8,4,7,5,6,0,3,1,2].map(i=>['slide'+i,samples[i],'slide'+i,[3,4,6].includes(i)?'Moving slide':'Slide'])
const cafe=['cafe','Pier Café','cards/cafe-window','Seattle · Window seat']
const featured=[sites[0],rainGlass,cafe,locations.find(x=>x[0]==='alpine'),slides[0],lab[1],sites.at(-1)]
export const shelves=[
 ['Discover',featured],
 ['Earth',[sites[0],cafe,...cities,['after-rain','After Rain','cards/after-rain','Shibuya'],...overlooks.map(p=>[p.id,p.name,p.id,'Terrain'])]],
 ['Micro',[drop,...slides]],['Studio',lab],
 ['Worlds',sites.filter(x=>x!==drop&&x!==sites[0])],
 ['Landmarks',famous.map(q=>[q.id,q.name,'cards/landmarks/'+q.id,q.city,q.country+' '+q.words]).sort((a,b)=>a[1].localeCompare(b[1],'en'))]
]
const catalog=[...new Map(shelves.flatMap(([,rows])=>rows.map(row=>[row[0],row]))).values()]
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function chooseWorld(s,dialog,visit,trail=[],start=0,layer='camera'){
 const current=layer==='orbit'?'earth':layer==='scope'?null:worldID(s)
 const linked=validSeed(s.worldSeed),def=linked?s.worldSeed:s.seed
 const label=layer==='orbit'?'Earth orbit':layer==='scope'?'Microscope':$('worldName').textContent
 dialog('Explore',`<div id="itinerary">
 <div class="finder"><input type="search" aria-label="Find a destination" placeholder="Search all destinations" id="findPlace">
 <button id="continueHere"></button></div>
 <div id="switchWorld" role="group" aria-label="Collections">${[0,1,5,4,2,3].map(i=>'<button data-shelf="'+i+'">'+shelves[i][0]+'</button>').join('')}</div>
 <section id="stops" hidden><h3>Retrace your steps</h3><div></div></section>
 <p id="worldNote" aria-live="polite"></p>
 <div id="landings"></div>
 <div class="journeyFoot"><button id="rollWorld" class="secondary">${icon('shuffle')} Surprise me</button>
 <button id="resumeTrip" class="secondary">Retrace last step</button></div>
 <details id="variations"><summary>World seed${linked?' · linked':''}</summary>
 <div class="seedControls">
 <label><input type="checkbox" id="seedLock" ${linked?'checked':''}> Link seed</label>
 <input type="number" aria-label="World seed" id="rootSeed" min="1" max="16000000" step="1" value="${def}" required>
 <button id="rollSeed" class="secondary" aria-label="Randomize world seed">${icon('shuffle')}</button>
 <button class="secondary" id="buildSeed">Generate</button></div>
 <p>Link a seed to use the same number across destinations. Choose a card to visit with this seed.</p></details>
 </div>`,true,true)
 const input=$('rootSeed'),lock=$('seedLock'),search=$('findPlace')
 $('continueHere').textContent='Resume · '+label
 $('continueHere').onclick=()=>$('dialog').close()
 let rows,group=start
 function show(i){
   group=i
   const q=fold(search.value.trim())
   rows=q?catalog.filter(row=>fold(row.join(' ')).includes(q)):shelves[i][1]
   $('itinerary').dataset.group=q?'search':i
   for(const b of $('switchWorld').children)b.setAttribute('aria-pressed',String(!q&&+b.dataset.shelf===i))
   $('stops').hidden=!!q||i!==0||!trail.length
   $('resumeTrip').hidden=!trail.length
   $('rollWorld').disabled=!rows.some(([id])=>id!==current)
   const target=rows.find(([id])=>id===current&&id!=='pavilion')||rows.find(([id])=>id!=='pavilion')
   $('buildSeed').hidden=!target
   if(target){
     $('buildSeed').textContent='Generate '+target[1]
     $('buildSeed').onclick=()=>{lock.checked=true;go(target[0],true)}
   }
   const note=$('worldNote')
   note.textContent=q?(rows.length?rows.length+' found':'No matches. Try Seattle, wing or portrait.'):[
    'Start anywhere', 'Orbit, streets & viewpoints', 'Living water & microscope slides',
    'Subjects, lighting & materials','Generated landscapes & architecture',
    'Famous buildings at their true place and size'][i]
   if(!q&&i===2&&layer==='camera'){
     const button=document.createElement('button')
     button.id='sampleHere';button.className='secondary';button.textContent='Sample current scene'
     button.onclick=()=>visit('sample');note.append(button)
   }
   const grid=$('landings')
   grid.innerHTML=rows.map(([id,title,cover,description],k)=>`<button data-place="${k}" data-destination="${id}" aria-pressed="${id===current}" class="placeCard">
    <img src="${cover}.jpg" alt="" loading="lazy"><span><small>${description}</small><strong>${title}</strong></span>${id===current?icon('check'):''}</button>`).join('')
   for(const b of grid.children)b.onclick=()=>go(rows[+b.dataset.place][0])
 }
 function go(id,fresh=false){
   if(lock.checked&&(!input.checkValidity()||!validSeed(+input.value))){
     $('variations').open=true;input.reportValidity();input.focus();return
   }
   if(id===current&&!fresh&&(!lock.checked||+input.value===(s.worldSeed||s.seed))){
     $('dialog').close();return
   }
   visit(id,lock.checked?+input.value:null)
 }
 for(const b of $('switchWorld').children)b.onclick=()=>{search.value='';show(+b.dataset.shelf)}
 search.oninput=()=>show(group)
 search.onkeydown=e=>{
   if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';show(group)}
   if(e.key==='Enter'&&rows.length===1)go(rows[0][0])
 }
 lock.onchange=()=>{$('variations').firstElementChild.textContent='World seed'+(lock.checked?' · linked':'')}
 input.oninput=()=>{lock.checked=true;lock.onchange()}
 $('rollSeed').onclick=()=>{input.value=freshSeed();input.oninput()}
 input.onkeydown=e=>{if(e.key==='Enter'&&!$('buildSeed').hidden)$('buildSeed').click()}
 $('resumeTrip').onclick=()=>visit('back')
 $('rollWorld').onclick=()=>{
   const items=rows.filter(([id])=>id!==current)
   if(items.length)go(items[Math.floor(Math.random()*items.length)][0])
 }
 for(let i=trail.length-1;i>=0;i--){
   const {scene:past}=trail[i],btn=document.createElement('button')
   btn.textContent=(past.type===6?past.name:lab.find(([k])=>k===past.type)?.[1]||'Studio')+' · '+past.lens+' mm'
   btn.className='secondary'
   btn.onclick=()=>visit('stop',i)
   $('stops').lastElementChild.append(btn)
 }
 show(start)
}
