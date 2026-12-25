// The field in which somebody types where they want to be. The names come from the packed
// list (dist/find.js), so that nothing is sent while somebody types. Streets and houses
// are not in it: they are asked for once, when somebody chooses that row.
import {find,lookup} from './find.js?v=21db25e10399'
import {spots} from './cities.js?v=21db25e10399'
// The built-in city that a found town is, by its number, so that nobody loads a thinner one
// in its place. Paris in Texas is not one.
const cityName={nyc:'New York'}
export const builtIn=p=>p.kind!=='town'&&p.kind!=='quarter'?-1:spots.findIndex(([,key,lat,lon])=>p.name.toLowerCase().startsWith((cityName[key]??key).toLowerCase())&&Math.hypot(p.lat-lat,(p.lon-lon)*Math.cos(lat*Math.PI/180))<.2)
const text=(tag,said,name)=>Object.assign(document.createElement(tag),{textContent:said,className:name??''})
export const whereabouts=p=>[!/^(?:town|point|street|address)$/.test(p.kind)&&p.kind,p.region!==p.name&&p.region,p.country!==p.name&&p.country].filter(Boolean).join(', ')
export const boxHTML=`<div class="findBox">
 <input id="findPlace" aria-label="Find a town, a mountain or an address" type="search" role="combobox" aria-expanded="false" aria-controls="findList" aria-autocomplete="list" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" maxlength="200" placeholder="Any town, mountain or address">
 <ul id="findList" role="listbox" aria-label="Places" hidden></ul>
 <p id="findIdeas" aria-label="Some towns to begin with"></p></div>`
// For whoever has no town in mind. Others stand there every day.
const ideas=['Lisbon, Portugal','Kyoto, Japan','Siena, Italy','Cusco, Peru','Bergen, Norway','Jaipur, India','Valparaíso, Chile','Dubrovnik, Croatia','Fes, Morocco','Edinburgh, Scotland','Oaxaca, Mexico','Luang Prabang, Laos','Gent, Belgium','Havana, Cuba','Zanzibar, Tanzania','Hobart, Australia','Tallinn, Estonia','Québec, Canada','Istanbul, Turkey','Cape Town, South Africa']
export const ideasOf=(day,n=5)=>Array.from({length:n},(_,i)=>ideas[(day*n+i)%ideas.length])
// near(): {lat, lon} where the person is, choose(place): what to do with the one they take.
export function findBox(root,{near,choose}){
 const field=root.querySelector('#findPlace'),list=root.querySelector('#findList')
 let rows=[],active=-1,asked=0,timer,going=null
 const point=i=>{
   active=i
   for(const [k,li] of [...list.children].entries())li.setAttribute('aria-selected',String(k===i))
   if(i>=0){field.setAttribute('aria-activedescendant','find'+i);list.children[i].scrollIntoView({block:'nearest'})}
   else field.removeAttribute('aria-activedescendant')
 }
 const close=()=>{asked++;clearTimeout(timer);list.hidden=true;list.replaceChildren();rows=[];field.setAttribute('aria-expanded','false');point(-1)}
 function show(places,note,street){
   rows=[...places.map(place=>({place})),...street?[{street}]:[]]
   list.replaceChildren(...rows.map((r,i)=>{
     const li=document.createElement('li')
     li.id='find'+i;li.role='option'
     if(r.place){
       li.append(text('strong',r.place.name),text('span',whereabouts(r.place)))
     }else{
       li.className='ask';li.innerHTML=icon('pin')
       li.append(text('strong','Search streets and addresses'),text('span','asks OpenStreetMap for “'+r.street+'”'))
     }
     // The field keeps the focus, so that the keys go on working.
     li.onpointerdown=e=>e.preventDefault()
     li.onclick=()=>take(i)
     return li
   }))
   if(note){const li=text('li',note,'note');li.role='status';list.append(li)}
   list.hidden=!list.children.length;field.setAttribute('aria-expanded',String(!list.hidden))
   point(rows[0]?.place?0:-1)
 }
 async function search(){
   const said=field.value.trim(),mine=++asked
   going?.abort();going=null
   if(!said)return close()
   try{
     const places=await find(said,{near:near(),limit:5})
     if(mine===asked)show(places,places.length?'':'No town or sight of that name.',said.length>2&&places[0]?.kind!=='point'?said:'')
   }catch(error){if(mine===asked)show([],error.message,said)}
 }
 async function ask(said){
   const mine=++asked
   going?.abort();going=new AbortController
   show([],'Asking OpenStreetMap…')
   try{
     const places=await lookup(said,{near:near(),signal:going.signal})
     if(mine===asked)show(places,places.length?'© OpenStreetMap contributors':'OpenStreetMap does not know “'+said+'” either.')
   }catch(error){if(mine===asked)show([],error.message)}
 }
 function take(i){
   const r=rows[i]
   if(!r)return
   if(r.street)return ask(r.street)
   field.value=r.place.name;close();choose(r.place)
 }
 // The list is read while somebody still looks around, so the first letter has its answer.
 find('a').catch(()=>{})
 root.querySelector('#findIdeas').append(...ideasOf(Math.floor(Date.now()/864e5)).map(said=>{
   const button=text('button',said.split(',')[0])
   button.type='button'
   button.onclick=async()=>{
     try{const [place]=await find(said,{limit:1});field.value=place.name;close();choose(place)}
     catch(error){show([],error.message)}
   }
   return button
 }))
 field.oninput=()=>{clearTimeout(timer);timer=setTimeout(search,70)}
 field.onfocus=()=>{field.select();if(field.value&&list.hidden)search()}
 field.onblur=()=>setTimeout(()=>{if(document.activeElement!==field)close()},120)
 field.onkeydown=async e=>{
   if(e.isComposing)return
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault()
     if(list.hidden)search();else if(rows.length)point((active+(e.key==='ArrowDown'?1:rows.length-(active<0?0:1)))%rows.length)
   }else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close()}
   else if(e.key==='Enter'){
     e.preventDefault();clearTimeout(timer)
     // Whoever types fast and presses Enter means what stands in the field now.
     const picked=active>0?active:-1
     if(picked<0)await search()
     take(picked<0?0:picked)
   }
 }
 return {close}
}
