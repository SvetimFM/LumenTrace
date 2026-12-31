// What the world can do beyond the camera: sound, weather, riding, building, asking.
// Every feature is a module of its own, loaded when it is first wanted. It meets the
// camera only here: dist/camera.js knows this file and none of the features, and a
// feature knows the world that this file hands to it and nothing of the controller.
//
// A feature is one line of the shelf and a module with one of these.
//   attach(world)   Called once, after the first picture. For what is always there.
//   start(world,given,end)  Called when somebody turns it on. Returns what turns it off
//                   again. given is what set(id,true,given) was given. end() is for a feature
//                   that is over by itself (a journey, a race): its tile goes out.
//
// The world:
//   scene()                 the scene as it is now. Do not keep it: an edit replaces it
//   city()                  the resident district (buildCity in dist/streets.js) or null
//   room                    film, backend and room.pick(x,y) of the finder
//   playing(), play(on)     the clock of the world
//   seek(time,quick,install) pause the street and read its journal at time
//                           optional install(scene) exchanges histories before reading, with undo
//   visit(s)                enter a prepared scene, keeping the previous one in undo
//   change(edit,goesOn)     edit(copy of the scene), with undo, journal, tab and links.
//                           goesOn: part of the change before, undone together with it
//   close(id)               turns a feature off, as its button does
//   act(edit,quiet)         the same while the clock runs on: edit(the scene itself). quiet: no step of undo
//   emit(event,…)           says something to every other feature
//   redraw(quick,controls)  after a change outside change(). controls also refreshes the dials
//   call(tool,input)        the tools of dist/webmcp.js, without "lumen_"
//   tell(text)              a short notice over the picture
//   sheet(title,html,wide)  the dialog. Its element is returned
//   layer(id)               an element that lies exactly over the picture
//   turn(id,on)             turns a feature on or off, as its button does
//   on(event,work)          hears an event until the returned function is called
//   leave(id)               turns a feature off, for one that is over by itself
//   emit(event,...said)     tells the other features something, turn(id,on) turns one on or off
//
// Events: step(scene,seconds,passed) the clock has moved on, shown() a picture has come up,
// scene(scene,before) another place, key(event) and tap({x,y,hit,scene}). Whoever returns
// true from key or tap keeps it, and nobody after them hears of it.
// focusHeld(scene) returns true while a feature drives the lens. Otherwise
// autofocus can pull off its subject and look like a manual override.
// press({x,y,w,h,id,busy,e}) comes before the camera has heard of a finger. Whoever returns
// true has that finger until release({…,lost}): the camera never sees it, and drag follows it.
// Whoever left it can still ask for it with take(), as long as it rests where it came down.
// hover is a mouse that presses nothing, wheel a turn of the wheel.
// What features tell each other, all in metres of the district and SI units:
//   hit({at,from,energy,substance,on,seed})  something met something else (joules), said by
//                                          whoever lets things fall (dist/hands.js)
//   thunder({at,length,delay})               a flash, seconds until it flashes, its channel's length
//   foot({at,ground})                        somebody sets a foot down (step is the clock)
// flocks(): what the animals put there for the sound, their voices and where they sit.
// {id:'sound',name:'Sound',icon:'sound',key:'u',load:()=>import('./sound.js?v=a24778a34563')}
// Every feature has its place under its own remark, so that two of them never meet in one line.
const wheel='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="2.4"/><path d="M3.2 10.4c5-2 12.6-2 17.6 0M10.6 14.2 8.3 20.3M13.4 14.2l2.3 6.1"/></svg>'
const onStreets=s=>s?.type===6&&!!s.key&&!s.field&&!s.inspect
// Nobody has watched a film in the finished page yet. Until then: ?film in the address.
const early=/[?&]film\b/.test(globalThis.location?.search??'')
export const shelf=[
 {id:'scenes',name:'Live scenes',about:'Try a change and watch what follows',words:['live scenes','experiments'],
  icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7"><path d="M2 12h4l2-8 5 16 3-12 2 4h4"/></svg>',
  offered:w=>!w.scene()?.riding&&!w.globe?.(),load:()=>import('./live-scenes.js?v=a24778a34563')},
 // ask: type or say what should be
 {id:'ask',name:'Ask',key:'/',always:true,offered:()=>!globalThis.document?.documentElement?.classList?.contains('calm'),icon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',load:()=>import('./ask.js?v=a24778a34563')},
 // make: the list of everything that is made, building, import
 {id:'make',name:'Make',icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.500"/></svg>',key:'y',always:true,offered:w=>w.scene()?.type===6,load:()=>import('./make.js?v=a24778a34563')},
 // hands: grab, throw, topple, break
 {id:'hands',name:'Throw',words:['throw','toss','kick','drop','smash','break','shatter','set up','tidy','tidy up'],icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="6" r="3"/><path d="M3 20c1-6 4-10 9-12M8 21c.6-3 2-5.500 4-7.500"/></svg>',key:'1',always:true,offered:w=>w.scene()?.type===6,load:()=>import('./hands.js?v=a24778a34563')},
 // ride: drive, sail, fly, ride along
 {id:'ride',name:'Get in',icon:wheel,key:'8',words:['get in','get out','drive','ride','sail','fly','fly a','ride a','ride the','take a taxi','take me to','walk me to','show me the way to'],always:true,offered:world=>onStreets(world.scene()),load:()=>import('./riding.js?v=a24778a34563')},
 // sound: what the world sounds like
 {id:'sound',name:'Sound',icon:'sound',key:'u',always:true,words:['hear','listen','how loud','noisy'],load:()=>import('./sound.js?v=a24778a34563')},
 // weather: the weather, and the one outside right now
 {id:'weather',name:'Weather',key:'3',words:['thunder','lightning','weather right now','the weather right now','weather now','the weather now','real weather','the real weather','weather outside','the weather outside','born','after the rain','cm of snow'],offered:w=>(s=>s?.type===6&&!s.overlook&&(!s.field||['quay','estuary'].includes(s.field)))(w.scene()),load:()=>import('./weather-panel.js?v=a24778a34563'),icon:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 15.5a4 4 0 0 1-.5-7.97 5.5 5.5 0 0 1 10.7 1.07A3.5 3.5 0 0 1 17 15.5ZM8.5 18.5l-.8 2M12.5 18.5l-.8 2M16.5 18.5l-.8 2"/></svg>'},
 {id:'thunder',always:true,hidden:true,load:()=>import('./lightning.js?v=a24778a34563')},
 // sky: what stands in the sky
 {id:'sky',name:'Sky',words:['rainbow','northern lights','aurora','shooting star','shooting stars','meteors','milky way','stars','full moon','blue hour','halo','ring around the sun','clouds','clear sky','overcast','jupiter','venus','mars','saturn','mercury'],always:true,offered:w=>(s=>s?.type===6&&!s.overlook&&!s.field)(w.scene()),load:()=>import('./sky.js?v=a24778a34563'),icon:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10ZM17 3.5v4M15 5.5h4M20.5 9v.01"/></svg>'},
 // people: who somebody is, follow and talk
 {id:'people',name:'Meet somebody',icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z"/></svg>',key:'2',always:true,words:['talk','greet','say hello'],load:()=>import('./somebody.js?v=a24778a34563')},
 // animals: birds, cats, fish
 {id:'animals',always:true,hidden:true,load:()=>import('./fauna.js?v=a24778a34563')},
 // inside: through every door and up to the roof
 {id:'indoors',name:'Go inside',key:'9',words:['step inside','enter','upstairs','a flat','flat','apartment','take the lift','rooftop','next house','step outside'],icon:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="M5 21V4.5L14 3v18M14 5h5v16M3 21h18M11 12v1"/></svg>',offered:w=>(s=>s?.type===6&&!s.field&&!s.inspect&&!s.overlook)(w.scene()),load:()=>import('./indoors.js?v=a24778a34563')},
 {id:'metro',name:'Down to the metro',key:'0',icon:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5h5v5h4v5h4v5h5M14 4v6M11 7.5l3 3 3-3"/></svg>',words:['metro','the metro','down to the metro','down to the subway','down to the platform','down to the ticket hall','subway','underground','take the metro','platform','ticket hall','next station'],offered:w=>w.scene()?.type===6&&!!w.city()?.downs?.length,load:()=>import('./metro.js?v=a24778a34563')},
 {id:'lift',always:true,hidden:true,name:'Lift',load:()=>import('./lift.js?v=a24778a34563')},
 // landmarks: famous buildings
 // anywhere: find any place by its name
 // cosmos: the Moon, the planets and beyond
 {id:'cosmos',name:'Space',icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="3.4" transform="rotate(-24 12 12)"/></svg>',key:'5',hidden:true,offered:()=>!!globalThis.lumenCosmosTry,load:()=>import('./cosmos.js?v=a24778a34563')},
 // micro: what things are made of
 {id:'micro',name:'Made of',icon:'layers',key:'7',always:true,words:['closer','deeper','magnify','microscope','cells','atoms'],load:()=>import('./descent.js?v=a24778a34563')},
 // eyes: other ways to see
 {id:'eyes',name:'Ways to see',key:'i',words:['heat','heat view','thermal','thermal camera','temperatures','infrared','ultraviolet','x-ray','x-rays','xray','x ray','night vision','night goggles','like a bee','like a dog','like a bat','like an eagle','wifi','wi-fi','radio waves','polarised','polarized','polarised light','speed of light','normal eyes','my own eyes'],always:true,offered:w=>w.scene()?.type<11,load:()=>import('./eyes.js?v=a24778a34563'),
  icon:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2.5 13.5C5 9.2 8.2 7 12 7s7 2.2 9.5 6.5M12 3V1.5M5.5 5 4.5 3.8M18.5 5l1-1.2"/><circle cx="12" cy="14.5" r="3.6"/></svg>'},
 // film: a director for the camera
 {id:'film',name:'Film',about:'A film of this place',icon:'film',key:'6',words:['movie','director','film of this place','film this place'],offered:w=>early&&w.scene()?.type===6&&!w.scene().inspect,load:()=>import('./film.js?v=a24778a34563')},
 {id:'finds',name:'Photos',about:'The best pictures here',icon:'gallery',words:['best picture','best pictures','best photo','photos'],offered:w=>early&&w.scene()?.type===6&&!w.scene().inspect,load:()=>import('./finds.js?v=a24778a34563')},
 ...early?[{id:'opening',always:true,load:()=>import('./opening.js?v=a24778a34563')}]:[],
 // time: other years and seasons
 {id:'time',name:'Any year',icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4.5v3.8h3.8M12 7.6V12l3 2"/></svg>',key:'4',offered:w=>{const s=w.scene();return s?.type===6&&!s.inspect&&!s.field&&!s.home},words:['compare','then and now','side by side','play a century'],load:()=>import('./any-year.js?v=a24778a34563')},
 // front: the first minute
 {id:'front',always:true,load:()=>import('./front.js?v=a24778a34563')},
]
// In which order the tiles stand: first what one does, then the hour and the sky, then other ways to look.
export const order='scenes make ride people indoors time hands weather sky eyes sound micro film finds cosmos ask'.split(' ')
// These keys belong to the camera and to walking.
export const taken=' abcdefghjklmnopqrstvwxz?'
const rank=f=>{const i=order.indexOf(f.id);return i<0?order.length:i}
export function shelve(world,{list=shelf,show=()=>{}}={}){
 const ears=new Map(),on=new Map(),loaded=new Map()
 world.on=(event,work)=>{
   const list=ears.get(event)??[]
   ears.set(event,list);list.push(work)
   return ()=>{const i=list.indexOf(work);if(i>=0)list.splice(i,1)}
 }
 world.leave=id=>set(id,false)
 // One feature that fails takes neither the camera nor the others with it.
 function emit(event,...said){
   for(const work of [...ears.get(event)??[]])try{if(work(...said)===true)return true}
   catch(error){console.error('Feature, '+event,error)}
   return false
 }
 world.emit=emit;world.turn=(id,want)=>set(id,want)
 const open=f=>{
   if(!loaded.has(f.id))loaded.set(f.id,f.load().catch(error=>{loaded.delete(f.id);throw error}))
   return loaded.get(f.id)
 }
 async function set(id,want=!on.has(id),given){
   const f=list.find(f=>f.id===id)
   if(!f||want===on.has(id))return on.has(id)
   if(!want){const off=on.get(id);on.delete(id);(await off)?.();show();return false}
   try{
     const started=open(f).then(m=>m.start(world,given,()=>on.get(id)&&set(id,false)))
     on.set(id,started);show()
     const off=await started
     if(on.get(id)===started)on.set(id,off)
   }catch(error){
     on.delete(id);show()
     console.error(f.name,error);world.tell?.(f.name+' is unavailable · '+error.message)
   }
   return on.has(id)
 }
 // A feature may turn itself off, or on when a scene comes with it.
 world.turn=(id,want)=>set(id,want)
 // What a sentence needs of the shelf (dist/ask.js): its lines, a switch, and the module of
 // a feature, which may say of itself what it understands (docs/ask.md).
 world.shelf=()=>list
 world.feature=(id,want)=>set(id,want)
 world.module=id=>{const f=list.find(f=>f.id===id);return f?open(f).catch(()=>null):null}
 world.on('key',e=>{
   const f=list.find(f=>f.key===e.key.toLowerCase())
   if(!f||e.repeat||e.ctrlKey||e.metaKey||e.altKey||f.offered&&!f.offered(world))return false
   e.preventDefault();set(f.id);return true
 })
 world.emit=emit
 let there=false
 // After the first picture, one after another, so that none of them delays it.
 world.on('shown',()=>{
   if(there)return
   there=true;show()
   ;(async()=>{for(const f of list)if(f.always)try{(await open(f)).attach(world)}catch(error){console.error(f.name,error)}})()
 })
 // What is offered depends on the place.
 world.on('scene',()=>{show()})
 return {emit,set,list,module:world.module,active:id=>on.has(id),offered:()=>list.filter(f=>f.name&&!f.hidden&&(!f.offered||f.offered(world))).sort((a,b)=>rank(a)-rank(b))}
}
// Fingers on the picture reach the features first. el: what the camera listens to.
export function gestures(el,emit){
 const mine=new Set(),others=new Map(),gate=el.parentNode
 const said=e=>{const b=el.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top,w:b.width,h:b.height,id:e.pointerId,busy:others.size>0,e}}
 // The camera hears that the finger is gone, and it belongs to the feature from then on.
 const take=e=>{
   const rests=others.get(e.pointerId)
   if(!rests||rests.moved||others.size>1)return false
   others.delete(e.pointerId)
   el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:e.pointerId,pointerType:e.pointerType,bubbles:true}))
   mine.add(e.pointerId);el.setPointerCapture?.(e.pointerId)
   return true
 }
 const keep=e=>{e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
 const hear=(type,work)=>gate.addEventListener(type,e=>{if(e.target===el)work(e)},{capture:true,passive:false})
 hear('pointerdown',e=>{
   if(!emit('press',{...said(e),take:()=>take(e)})){others.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false});return}
   mine.add(e.pointerId);el.setPointerCapture?.(e.pointerId);keep(e)
 })
 hear('pointermove',e=>{
   if(mine.has(e.pointerId)){emit('drag',said(e));keep(e)}
   else if(others.has(e.pointerId)){const o=others.get(e.pointerId);o.moved||=Math.hypot(e.clientX-o.x,e.clientY-o.y)>5}
   else if(!others.size&&e.pointerType==='mouse')emit('hover',said(e))
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])hear(type,e=>{
   others.delete(e.pointerId)
   if(mine.delete(e.pointerId)){emit('release',{...said(e),lost:type!=='pointerup'});keep(e)}
 })
 hear('wheel',e=>{if(emit('wheel',said(e)))keep(e)})
}
// The tiles that turn features on, in a small menu that belongs to its button.
export function shelfMenu(button,menu,shelves){
 const show=()=>{
   const list=shelves().offered()
   button.hidden=!list.length
   if(!list.length)menu.hidden=true
   button.setAttribute('aria-expanded',String(!menu.hidden))
   const tiles=()=>list.map(f=>{
     const b=document.createElement('button')
     b.type='button';b.dataset.feature=f.id;b.setAttribute('aria-pressed',String(shelves().active(f.id)))
     b.innerHTML=f.icon.startsWith('<')?f.icon:icon(f.icon)
     b.append(Object.assign(document.createElement('span'),{textContent:f.name}))
     if(f.key){const k=document.createElement('kbd');k.textContent=f.key.toUpperCase();b.append(k)}
     b.title=(f.about??f.name)+(f.key?' ('+f.key.toUpperCase()+')':'')
     b.onclick=()=>shelves().set(f.id)
     return b
   })
   menu.replaceChildren(...tiles())
   // The same tiles stand in the quiet row of the calm view (dist/front.js), without a menu to open.
   document.getElementById('frontShelf')?.replaceChildren(...tiles())
 }
 button.onclick=()=>{menu.hidden=!menu.hidden;show()}
 return show
}
