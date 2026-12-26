// The card of a tapped building, shop, tree or street: its name, and on demand
// every fact with how it is known. Names come from a public map. They are
// written as text, never as markup.
import {basisOf} from './gazetteer.js?v=1f299a82ae99'

const put=(parent,tag,text,props={})=>{
 const node=Object.assign(document.createElement(tag),props)
 if(text!=null)node.textContent=text
 parent.append(node)
 return node
}
export const wordsFor=said=>said[0].toUpperCase()+said.slice(1)
// `card` holds the name, a button for the facts and the box they go to.
export function placeCard({card,name,more,facts}){
 function open(on){
   facts.hidden=!on
   // A browser remembers how far the list before was scrolled.
   if(on)facts.scrollTop=0
   more.setAttribute('aria-expanded',on)
   more.textContent=on?'Less':'Details'
 }
 more.onclick=()=>open(facts.hidden)
 return {
   hide(){card.classList.remove('place');more.hidden=true;open(false);facts.replaceChildren()},
   show({title,en,lines,note}){
     name.textContent=en&&en!==title?title+' · '+en:title
     facts.replaceChildren()
     put(facts,'h2',name.textContent)
     const list=put(facts,'dl')
     for(const {what,value,known,colour} of lines){
       const row=put(list,'div');row.dataset.known=basisOf(known)[1]
       put(row,'dt',what)
       const said=put(row,'dd',value)
       if(colour)put(said,'i',null,{className:'chip'}).style.background=colour
       put(row,'dd',wordsFor(known),{className:'known',title:basisOf(known)[2]})
     }
     if(note)put(facts,'p',note)
     put(facts,'a','© OpenStreetMap contributors',{href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener'})
     open(false);more.hidden=false
     card.classList.add('place');card.hidden=false
   }
 }
}
