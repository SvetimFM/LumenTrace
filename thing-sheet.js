// The things beside the shapes: the sheet that offers the rows of the
// catalogue, and what the dial changes of one that stands in the scene.
import {THING_FORM,isThing,catalogue,groups,search,takes,isLamp,realRadius,sizeText,thingLook,rowOfThing} from './catalogue.js?v=0e2865b371bb'
import {halfSizes} from './stage.js?v=0e2865b371bb'
import {sketch} from './thing-sketch.js?v=0e2865b371bb'
import {substances} from './substance.js?v=0e2865b371bb'
const names={Table:'On the table'},groupName=g=>names[g]??g
const css=c=>'#'+c.toString(16).padStart(6,'0')
export const basisText=row=>row.source?'Size as published: '+row.source:'Usual size, not published'

// A thing in the hand has a substance and a colour where its row leaves the
// choice, and its real size unless somebody wants a model of it.
const colours=[0xf3efe6,0xd9cfba,0xb9a58a,0x8a6a48,0x4a3222,0x1d1b1a,0x5c6066,0x9aa3a8,0xb3261e,0xd4602a,0xe0a52c,0xd8c84a,0x6d8f3a,0x2f6a52,0x2f8f95,0x3a6ea5,0x27406b,0x6a4a86,0xb35a7c,0xe3b7a8]
const scales=[.1,.125,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5,3,4]
export function thingParams(o){
 if(!isThing(o))return null
 const can=takes(o.thing),real=realRadius(o.thing),list=[]
 // The foot stays where it is.
 const make=(key,label,values,format,hint,options)=>({key,label,values,format,hint,object:true,...options})
 if(can.substance)list.push(make('substance','Substance',[-1,...substances.map(s=>s.id)],x=>x<0?'Original':substances[x].label,'What it is made of. Original takes the choice back.',{applyValue(o,v){if(v<0)delete o.substance;else o.substance=v}}))
 if(can.colour)list.push(make('colour','Colour',[-1,...colours],x=>x<0?'Original':css(x),'Its paint, glaze or stain.',{chips:true,swatch:x=>x<0?'conic-gradient(#b3261e,#e0a52c,#2f6a52,#3a6ea5,#b3261e)':css(x),applyValue(o,v){if(v<0)delete o.colour;else o.colour=v}}))
 if(isLamp(o.thing))list.push(make('energy','Power',Array.from({length:61},(_,i)=>i/10),x=>x?Math.round(x*100)+'%':'Off','The lamp has the light of its bulb at 100%.'))
 const fits=scales.filter(k=>k*real>=.01&&k*real<=4)
 list.push(make('r','Size',fits.map(k=>k*real),x=>Math.abs(x/real-1)<.02?'Real':'× '+ +(x/real).toFixed(2),sizeText(o.thing)+'. '+basisText(rowOfThing(o)),{applyValue(o,v){const foot=o.y-halfSizes(o)[1];o.r=v;o.y=foot+halfSizes(o)[1]}}))
 return list
}

const draw=(canvas,o,level)=>sketch(canvas,thingLook(o,level))
let last={group:'Seats',thing:'chair',open:true}
export const startWithThings=()=>last.open
function addPanel(draft,refresh){
 if(!document.getElementById('thingStyle')){
   const link=document.createElement('link')
   link.rel='stylesheet';link.id='thingStyle';link.href=new URL('./thing-sheet.css?v=0e2865b371bb',import.meta.url)
   document.head.append(link)
 }
 const sheet=document.getElementById('propSheet'),rows=catalogue(),panel=document.createElement('section')
 const used=groups.filter(g=>rows.some(row=>row.group===g)),families=[...new Set(substances.map(s=>s.group))]
 panel.id='thingPanel';panel.setAttribute('aria-label','Things')
 panel.innerHTML=`
   <input type="search" id="thingSearch" autocomplete="off" spellcheck="false" placeholder="Search ${rows.length} things" aria-label="Search things">
   <div class="thingGroups" role="group" aria-label="Kind of thing">${used.map(g=>'<button type="button" data-group="'+g+'">'+groupName(g)+'</button>').join('')}</div>
   <div class="thingList" role="group" aria-label="Thing">${rows.map(row=>'<button type="button" data-thing="'+row.name+'"><canvas aria-hidden="true" width="150" height="112"></canvas><b>'+row.title+'</b><small>'+sizeText(row.name)+'</small></button>').join('')}</div>
   <p class="thingNone" hidden>Nothing has that name.</p>
   <div class="thingChoice">
    <label>Substance<select id="thingSubstance"><option value="">Original</option>${families.map(f=>'<optgroup label="'+f+'">'+substances.filter(s=>s.group===f).map(s=>'<option value="'+s.id+'">'+s.label+'</option>').join('')+'</optgroup>').join('')}</select></label>
    <label>Colour<input type="color" id="thingColour"><button type="button" id="thingPlain">Original</button></label>
   </div>`
 const tabs=document.createElement('div')
 tabs.className='thingTabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','What to add')
 tabs.innerHTML='<button type="button" data-things="1">Things</button><button type="button" data-things="0">Shapes and lights</button>'
 sheet.querySelector('.propStage').before(tabs)
 sheet.querySelector('.propForms').before(panel)
 const field=panel.querySelector('#thingSearch'),cards=[...panel.querySelectorAll('[data-thing]')]
 // A card is drawn when it comes into view.
 const seen=new IntersectionObserver(list=>{
   for(const {isIntersecting,target} of list)if(isIntersecting){seen.unobserve(target);draw(target.firstChild,{thing:target.dataset.thing,form:THING_FORM,energy:1},2)}
 },{root:panel.querySelector('.thingList'),rootMargin:'120px'})
 for(const card of cards)seen.observe(card)
 const show=()=>{
   const text=field.value.trim(),found=new Set((text?search(text):rows.filter(row=>row.group===last.group)).map(row=>row.name))
   for(const card of cards)card.hidden=!found.has(card.dataset.thing)
   for(const b of panel.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',String(!text&&b.dataset.group===last.group))
   panel.querySelector('.thingNone').hidden=!!found.size
   return found
 }
 const choose=name=>{
   if(name!==draft.thing){delete draft.colour;delete draft.substance}
   last.thing=draft.thing=name;draft.form=THING_FORM;draft.energy=isLamp(name)?1:0;refresh()
 }
 panel.open=on=>{
   last.open=on
   if(on)choose(last.thing);else{draft.form=0;draft.energy=2.5;refresh()}
 }
 for(const b of tabs.children)b.onclick=()=>{if((b.dataset.things==='1')!==isThing(draft))panel.open(b.dataset.things==='1')}
 for(const card of cards)card.onclick=()=>choose(card.dataset.thing)
 for(const b of panel.querySelectorAll('[data-group]'))b.onclick=()=>{last.group=b.dataset.group;field.value='';choose([...show()][0])}
 field.oninput=()=>{const found=show();if(field.value.trim()&&found.size&&!found.has(draft.thing))choose([...found][0])}
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.getElementById('placeProp').click()}}
 panel.querySelector('#thingSubstance').onchange=e=>{if(e.target.value==='')delete draft.substance;else draft.substance=+e.target.value;refresh()}
 panel.querySelector('#thingColour').oninput=e=>{draft.colour=parseInt(e.target.value.slice(1),16);refresh()}
 panel.querySelector('#thingPlain').onclick=()=>{delete draft.colour;refresh()}
 last.group=rows.find(row=>row.name===last.thing).group
 show()
 return panel
}
// Called whenever the draft changes. True while it is a thing.
export function previewThing(draft,refresh){
 const sheet=document.getElementById('propSheet'),panel=document.getElementById('thingPanel')??addPanel(draft,refresh),on=isThing(draft)
 sheet.classList.toggle('things',on);panel.hidden=!on
 for(const b of sheet.querySelectorAll('.thingTabs button'))b.setAttribute('aria-pressed',String(on===(b.dataset.things==='1')))
 if(!on)return false
 const row=rowOfThing(draft),can=takes(draft.thing),canvas=document.getElementById('propPreview'),colour=panel.querySelector('#thingColour')
 for(const card of panel.querySelectorAll('[data-thing]'))card.setAttribute('aria-pressed',String(card.dataset.thing===draft.thing))
 panel.querySelector('#thingSubstance').value=draft.substance??''
 panel.querySelector('#thingSubstance').parentElement.hidden=!can.substance
 colour.value=css(draft.colour??0xc8bfae);colour.parentElement.hidden=!can.colour
 panel.querySelector('#thingPlain').disabled=draft.colour==null
 canvas.style.filter=''
 draw(canvas,draft,2)
 const detail=document.getElementById('propDetail')
 detail.textContent=sizeText(draft.thing);detail.title=basisText(row)
 document.getElementById('placeProp').textContent='Place '+row.title.toLowerCase()
 return true
}
