// Each half is a reference to the newest surviving Gallery shot. No new
// persistence or public link, even when a map was selected beforehand.
import {pins,pinAt,chartOffset} from './earth-navigation.js?v=1f299a82ae99'
import {orbitHeight,ceiling} from './earth-flight.js?v=1f299a82ae99'
import {path} from './earth-coast.js?v=1f299a82ae99'
import {unpack} from './facts.js?v=1f299a82ae99'

const prompts={
 seattle:'Follow the line of the piers. Find its echo in a railing.',
 tokyo:'Find the busiest junction. Wait for a gap in traffic.',
 nyc:'Trace a diagonal through the grid. Look up along the same line.',
 paris:'Pick a spoke of the Étoile. Frame its vanishing point.',
 london:'Trace the river bend. Find the water between two buildings.',
 venice:'Follow a canal. Let a reflection finish a façade.'
}

// Coordinates in the bundled extracts are metres from the chart origin.
// In Seattle the pier is already 267 m from that origin. Use the same
// square extent for both views so a slight pan can still keep the pier.
const inside=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=320

export function cityPairs(roll){
 const pairs=new Map(pins.map(({city})=>[city,{air:null,street:null}]))
 for(const item of roll){
   const s=item?.scene
   if(!s||!item.url||s.privatePin||item.daily||item.matter||s.field)continue
   if(item.orbit){
     const state=item.orbit.state
     if(!state||!Number.isFinite(state.progress))continue
     const metres=1000*orbitHeight(state.progress)
     if(!(metres>=ceiling-1e-6&&metres<=1000+1e-6))continue
     const pin=pinAt(state.lat,state.lon)
     if(!pin?.city)continue
     // Panning can leave the selected city behind. Check the actual eye.
     const {lat,lon}=state.eye||state
     const [x,z]=chartOffset(...pin.origin,lat,lon)
     if(!inside(1000*x,1000*z))continue
     const pair=pairs.get(pin.city)
     if(!pair.air||pair.air.id<item.id)pair.air=item
   }else if(s.type===6&&pairs.has(s.key)&&Array.isArray(s.target)){
     const [x,y,z]=s.target
     if(![x,y,z].every(Number.isFinite)||y<0||y>=10||!inside(x+(s.ox||0),z+(s.oz||0)))continue
     const pair=pairs.get(s.key)
     if(!pair.street||pair.street.id<item.id)pair.street=item
   }
 }
 return pairs
}

// Replace missing overhead exposures with a small plan of the actual
// streets. Only fetch the six packaged maps, never tiles or personal pins.
async function sketch(canvas,pin){
 try{
   const response=await fetch(new URL('./locations/'+pin.city+'.json?v=1f299a82ae99',import.meta.url))
   if(!response.ok||!canvas.isConnected)return
   const g=unpack(await response.json())
   if(!canvas.isConnected)return
   const c=canvas.getContext('2d')
   const [x,z]=chartOffset(...pin.origin,pin.lat,pin.lon)
   c.setTransform(.76,0,0,-.76,216-x*760,120+z*760)
   for(const [,ring] of g.water)path(c,ring,'#112438')
   for(const [,ring] of g.green)path(c,ring,'#2b504a')
   for(const [,ring] of g.buildings)path(c,ring,'#566374')
   for(const [w,line] of g.roads)path(c,line,'#c5ab89',Math.max(1,w*.44))
 }catch{/* The flyover control remains usable without a preview. */}
}

export function pairsUI({roll,dialog,fly,visit,review}){
 const pairs=cityPairs(roll())
 const complete=[...pairs.values()].filter(p=>p.air&&p.street).length
 const cards=pins.map(pin=>{
   const {city,name,place,i}=pin,pair=pairs.get(city)
   const view=(key,label,preview)=>{
     const shot=pair[key]
     const altitude=shot&&(key==='air'?Math.round(orbitHeight(shot.orbit.state.progress)*1000):+shot.scene.target[1].toFixed(1))
     const action=key==='air'?'Fly over':'Walk'
     return `<div class="pairFrame">
       <button data-view-pair="${key}" aria-label="${shot?'Review '+label+' photo of':action} ${name}">
       ${shot?'<img alt="">':preview}
       <span>${shot?altitude+' m':label}</span>
       </button>
       ${shot?`<button class="pairAgain" data-redo-pair="${key}" aria-label="${action} ${name} again">Retake</button>`:''}
     </div>`
   }
   return `<section data-city-pair="${city}">
     <h3>${name} <span>${place}</span><small>${pair.air&&pair.street?'Paired':pair.air||pair.street?'1 / 2':''}</small></h3>
     <div class="pairFrames">
       ${view('air','Fly over','<canvas width="432" height="240" aria-hidden="true"></canvas>')}
       ${view('street','Walk','<img alt="" src="city'+i+'.jpg">')}
     </div>
     <p>${prompts[city]}</p>
   </section>`
 }).join('')
 dialog('Above and below',`<div id="cityPairs">
   <div class="pairBrief"><p>Take two photographs of each district in either order. Fly over at 350–1,000 m and walk below 10 m. Your latest shots fill the pairs.</p>
   <strong>${complete} / 6 pairs</strong></div>
   <div class="pairGrid">${cards}</div>
   <a href="credits.txt" target="_blank" rel="noopener">Map data © OpenStreetMap contributors</a>
 </div>`,true,true)
 const sheet=document.getElementById('cityPairs')
 function run(callback,arg){
   document.getElementById('dialog').close()
   return callback(arg)
 }
 for(const pin of pins){
   const card=sheet.querySelector('[data-city-pair="'+pin.city+'"]')
   const canvas=card.querySelector('canvas')
   if(canvas)sketch(canvas,pin)
   for(const button of card.querySelectorAll('[data-view-pair]')){
     const key=button.dataset.viewPair,shot=pairs.get(pin.city)[key]
     const go=()=>run(key==='air'?fly:visit,pin.city)
     if(shot){
       button.querySelector('img').src=shot.url
       button.onclick=()=>run(review,shot)
       card.querySelector('[data-redo-pair="'+key+'"]').onclick=go
     }else button.onclick=go
   }
 }
}
