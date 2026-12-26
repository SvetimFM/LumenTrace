// Camera integration. Draft-only state lives in the object sheet. A placed
// structure is just an ordinary selectable object plus three bounded integers.
import {FIRST_STRUCTURE,structural,restoreStructure,structureRecipe} from './structure-geometry.js?v=0e2865b371bb'
import {cell,descend,here} from './continuum.js?v=0e2865b371bb'
import {sculpture} from './lettering.js?v=0e2865b371bb'
import {clamp,filmScale} from './world.js?v=0e2865b371bb'
import {halfSizes,propFloor} from './stage.js?v=0e2865b371bb'

const seedValues=Array.from({length:4096},(_,i)=>i+1)
const riseValues=Array.from({length:96},(_,i)=>i+65)
const moduleName=form=>['Bays','Pairs','Floors','Bays','Sections'][form-FIRST_STRUCTURE]
export function planForScene(s){
 const [x,y,z]=s.target
 const anchor=cell([x+(s.ox||0),y,z+(s.oz||0)],0)
 return 1+descend(here(s),'world',['structure',s.objects.length],anchor).seed%4096
}
export function structureParams(o){
 if(!structural(o.form))return []
 // A shape can also be selected from the live camera, without opening +.
 restoreStructure(o,structureRecipe(o))
 function make(key,label,values,format,hint){
   return {key,label,values,format,hint,object:true,applyValue(item,value){
     const bottom=item.y-halfSizes(item)[1]
     item[key]=value
     item.y=bottom+halfSizes(item)[1]
   }}
 }
 return [
   make('planSeed','Seed',seedValues,x=>x,'Change details while keeping the same module count and rise.'),
   {...make('modules',moduleName(o.form),[2,3,4,5,6,7],x=>x,o.form===11?'Repeat pairs of truss panels.':'Repeat a structural module.'),chips:true},
   make('rise','Rise',riseValues,x=>x+'%','Adjust vertical proportions while keeping the base in place.')
 ]
}

const atScale=form=>[2.6,3.6,3.4,2.7,2.35][form-FIRST_STRUCTURE]
export function commitStructure(s,o,draft,w,h){
 if(!structural(o.form))return
 restoreStructure(o,structureRecipe(draft))
 if(!draft.grounded)return
 o.r=atScale(o.form)
 const [a,b,d]=halfSizes(o),f=filmScale(s,w,h)
 // Ground mode uses a fixed module scale. Leave room for the nearest
 // corner in the viewfinder. Nearby architecture may still occlude it.
 const reach=clamp(d+Math.max(a*f/(.32*w),b*f/(.28*h)),4.8,145)
 const [x,,z]=s.target
 o.x=x+Math.sin(s.yaw)*reach
 o.z=z+Math.cos(s.yaw)*reach
 o.y=propFloor(s,o)
}

function addControls(s,draft,refresh){
 if(!document.getElementById('structureStyle')){
   const link=document.createElement('link')
   link.rel='stylesheet';link.id='structureStyle';link.href=new URL('./structures.css?v=0e2865b371bb',import.meta.url)
   document.head.append(link)
 }
 const row=document.createElement('section')
 row.id='structureControls'
 row.setAttribute('aria-label','Structure generator')
 row.innerHTML=`
   <div class="structureLine">
    <label>Seed <input aria-label="Structure seed" type="number" inputmode="numeric" id="structureSeed" min="1" max="4096" step="1"></label>
    <button id="structureNext" type="button" title="Generate another version">Remix</button>
    <div class="structureMode" role="group" aria-label="Placement">
     <button type="button" data-ground="0" title="Scale the model to fit in the frame">Model</button>
     <button type="button" data-ground="1" title="Build on the ground at architectural scale">Ground</button>
    </div>
   </div>
   <div class="structureSliders">
    <label><span id="moduleLabel">Bays</span><input type="range" min="2" max="7" id="moduleCount"><output for="moduleCount"></output></label>
    <label>Rise<input type="range" min="65" max="160" id="structureRise"><output for="structureRise"></output></label>
   </div>`
 document.querySelector('#propSheet .propForms').after(row)
 const seed=row.querySelector('#structureSeed')
 seed.oninput=()=>{
   if(seed.value&&seed.validity.valid){draft.planSeed=seed.valueAsNumber;refresh()}
 }
 seed.onblur=()=>{seed.value=draft.planSeed}
 seed.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();seed.blur()}}
 row.querySelector('#structureNext').onclick=()=>{
   // A full-period walk through the seed space, with no global RNG state.
   draft.planSeed=((draft.planSeed-1)*1664525+1013904223)%4096+1
   refresh()
 }
 for(const b of row.querySelectorAll('[data-ground]')){
   b.onclick=()=>{draft.grounded=b.dataset.ground==='1';refresh()}
 }
 for(const [id,key] of [['moduleCount','modules'],['structureRise','rise']]){
   const input=row.querySelector('#'+id)
   input.oninput=()=>{draft[key]=input.valueAsNumber;refresh()}
 }
 // Start on the world grid, not a transient renderer tile. Duplicate picks
 // in a new scene at the same camera position and seed get the same design.
 draft.planSeed=planForScene(s)
 draft.modules=4;draft.rise=100;draft.grounded=false
 return row
}

export function previewStructure(s,draft,refresh){
 let row=document.getElementById('structureControls')
 if(!structural(draft.form)){if(row)row.hidden=true;return}
 row??=addControls(s,draft,refresh)
 row.hidden=false
 const seed=row.querySelector('#structureSeed')
 if(document.activeElement!==seed)seed.value=draft.planSeed
 for(const b of row.querySelectorAll('[data-ground]')){
   b.setAttribute('aria-pressed',String(draft.grounded===(b.dataset.ground==='1')))
 }
 row.querySelector('#moduleLabel').textContent=moduleName(draft.form)
 for(const [id,v,unit] of [['moduleCount',draft.modules,''],['structureRise',draft.rise,'%']]){
   const input=row.querySelector('#'+id)
   input.value=v;input.nextElementSibling.value=v+unit
 }
 const {parts,half}=sculpture(draft),unit=s.field==='drop'?' u':' m'
 const dims=half.map(x=>(2*x*atScale(draft.form)).toFixed(1)).join(' × ')
 const detail=document.getElementById('propDetail')
 detail.textContent=draft.grounded?dims+unit:parts.length+' parts · fits the frame'
 detail.title=draft.grounded?'Width × height × depth':'Choose Ground for architectural scale'
}
