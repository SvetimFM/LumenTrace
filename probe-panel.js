// One line about what formed the picture, on every screen that shows one:
// the viewfinder, the microscope and the globe. It opens into the table of
// readout.js, which says how each value is known. The Model switch sits
// beside it wherever a coloured drawing of the same place exists.
// It lies over the picture and must not hold up the zoom: whatever covers the
// picture hands the wheel on to it. Only the open table scrolls for itself.
import {readings} from './viewfinder.js?v=1f299a82ae99'
export function passWheel(cover,picture){
 cover.addEventListener('wheel',e=>{
   if(e.target.closest('.probeTable'))return
   e.preventDefault()
   picture()?.dispatchEvent(new WheelEvent('wheel',e))
 },{passive:false})
}
export function probePanel(onModel){
 const box=document.createElement('div')
 box.className='probePanel'
 box.innerHTML=`<div class="probeTable" role="region" aria-label="How this picture is made" hidden><dl></dl></div>
  <button type="button" class="probeLine" aria-expanded="false" title="How this picture is made"></button>
  <button type="button" class="probeModel" aria-pressed="false" title="Show a coloured drawing in place of the picture that the probe forms" hidden>Model</button>`
 const [table,line,model]=box.children,list=table.firstElementChild
 let last,rows=[]
 function fill(){
   list.replaceChildren(...rows.flatMap(([name,value,basis])=>{
     const term=document.createElement('dt'),text=document.createElement('dd')
     term.textContent=name;text.textContent=value
     if(basis&&!/^(Measured|Mapped|Inferred)$/.test(name)){
       const tag=document.createElement('small')
       tag.textContent=basis;tag.className=basis
       text.append(' ',tag)
     }
     return [term,text]
   }))
 }
 function open(on){
   table.hidden=!on
   line.setAttribute('aria-expanded',String(on))
   if(on)fill()
 }
 line.onclick=()=>open(table.hidden)
 model.onclick=()=>onModel?.()
 return {box,close:()=>open(false),
   show(readout,offered=false){
     rows=readout.rows
     const drawing=readout.key==='model'
     model.hidden=!offered||!onModel
     model.setAttribute('aria-pressed',String(drawing))
     box.dataset.probe=readout.key
     if(last===readout.line)return
     // While the view zooms these words change with every picture.
     readings(line,last=readout.line)
     if(!table.hidden)fill()
   }}
}
