// Making by hand: say what should stand there and it stands there. Tap what was made
// and move it, turn it, size it, colour it, copy it or take it away. Everything here
// writes records of scene.made (dist/made.js), like a sentence or a script does.
import * as made from './made.js?v=a24778a34563'
import {editMade,meant,arrange,colours} from './made-agent.js?v=a24778a34563'
import {tapped,pending,REST} from './made-static.js?v=a24778a34563'
import {frameBasis,lensCentre} from './spatial.js?v=a24778a34563'
import {filmScale} from './world.js?v=a24778a34563'
import {drawn,drawing,areaRecord,lineRecord,rowRecords} from './make-tools.js?v=a24778a34563'
const {max,min,hypot,round,floor,PI,cos,sin,abs}=Math

const css=`
#makeLayer{font:14px/1.3 system-ui,sans-serif;color:#f4f1ea}
#makeLayer svg.outline{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
#makeLayer svg.outline path{fill:none;stroke:#ffd76a;stroke-width:1.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}
#makeLayer .bar,#makeLayer .panel{pointer-events:auto;position:absolute;background:rgba(22,22,26,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.4)}
#makeLayer .bar{display:flex;gap:2px;padding:4px;transform:translate(-50%,-100%);align-items:center;width:max-content;max-width:calc(100% - 16px);flex-wrap:wrap;justify-content:center}
#makeLayer button{font:inherit;color:inherit;background:none;border:0;border-radius:10px;min-width:40px;min-height:40px;padding:0 9px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
#makeLayer button:hover,#makeLayer button:focus-visible{background:rgba(255,255,255,.14);outline:none}
#makeLayer button:focus-visible{box-shadow:0 0 0 2px #ffd76a}
#makeLayer .bar button[aria-pressed=true]{background:#ffab76;color:#23180f}
#makeLayer button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#makeLayer .bar .name{padding:0 10px 0 8px;font-weight:600;white-space:nowrap;max-width:14em;overflow:hidden;text-overflow:ellipsis}
#makeLayer .bar .name.said{max-width:30em;font-weight:500}
#makeLayer .bar .grip{cursor:grab;touch-action:none}
#makeLayer .swatches{display:flex;gap:4px;padding:4px 6px;flex-basis:100%;justify-content:center;flex-wrap:wrap}
#makeLayer .swatches button{min-width:30px;min-height:30px;width:30px;height:30px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.35)}
#makeLayer .panel{left:50%;bottom:14px;transform:translateX(-50%);width:min(560px,calc(100% - 20px));padding:10px}
#makeLayer .panel form{display:flex;gap:8px}
#makeLayer .panel input{flex:1;min-width:0;font:inherit;font-size:16px;color:inherit;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:10px 12px}
#makeLayer .panel input:focus{outline:2px solid #ffd76a;outline-offset:0}
#makeLayer .panel .go{background:#ffd76a;color:#1b1b1f;font-weight:600;padding:0 16px}
#makeLayer .chips{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
#makeLayer .chips button{flex:none;background:rgba(255,255,255,.09);min-height:36px;padding:0 12px;white-space:nowrap}
#makeLayer .chips button small{opacity:.6}
#makeLayer .hint{margin:8px 2px 0;opacity:.7;font-size:12.5px}
#makeLayer svg.outline path.plan{stroke:#fff;stroke-dasharray:6 4}
#makeLayer .stage{position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:crosshair;outline:none}
#makeLayer .draws{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
#makeLayer .draws button{flex:none;background:rgba(255,215,106,.14);min-height:36px;padding:0 12px;white-space:nowrap}
#makeLayer .draws button[aria-pressed=true]{background:#ffd76a;color:#1b1b1f}
#makeLayer .note{position:absolute;left:50%;top:12px;transform:translateX(-50%);pointer-events:none;background:rgba(22,22,26,.86);border-radius:10px;padding:8px 14px;max-width:calc(100% - 24px);text-align:center}
#makeLayer .note:empty{display:none}
#makeLayer .matters{display:flex;gap:4px;padding:4px 6px;flex-basis:100%;justify-content:center;flex-wrap:wrap}
#makeLayer .matters button{min-height:32px;min-width:0;padding:0 10px;background:rgba(255,255,255,.09);font-size:13px}
#makeLayer .bar .lift{cursor:ns-resize;touch-action:none}
@media (max-width:520px){#makeLayer .panel{bottom:86px}}
@media (prefers-reduced-motion:no-preference){#makeLayer .bar,#makeLayer .panel{transition:opacity .12s}}
`
const glyph={
 water:'<svg viewBox="0 0 24 24"><path d="M12 2C9 7 5 11 5 14a7 7 0 0 0 14 0c0-3-4-7-7-12Z M8.5 14a3.5 3.5 0 0 0 3.5 3.5"/></svg>',
 move:'<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
 left:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4.5h4.5"/></svg>',
 right:'<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-3-6.2M20 4v4.5h-4.5"/></svg>',
 smaller:'<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',
 larger:'<svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12"/></svg>',
 colour:'<svg viewBox="0 0 24 24"><path d="M12 3c-5 0-9 3.8-9 8.5 0 4 3 6.500 6.500 6.500 1.500 0 2-.8 2-1.700 0-1.800 1-2.300 2.500-2.300h2c2.800 0 5-2 5-4.500C21 6 17 3 12 3z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.500" r="1"/><circle cx="16" cy="10" r="1"/></svg>',
 copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
 remove:'<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
 make:'<svg viewBox="0 0 24 24"><path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/></svg>',
 lift:'<svg viewBox="0 0 24 24"><path d="M12 3v18M12 3L8 7M12 3l4 4M12 21l-4-4M12 21l4-4M5 12h14"/></svg>',
 matter:'<svg viewBox="0 0 24 24"><path d="M3 9h18M3 15h18M8 3v6M16 3v6M12 9v6M6 15v6M18 15v6M3 3h18v18H3z"/></svg>',
}
export const icon=glyph.make
const numbers={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,twenty:20,fifty:50,hundred:100,'a hundred':100,thousand:1000,'a thousand':1000}
// "ten chairs in a ring": how many, what, and how they stand.
export function wish(text){
 let rest=text.trim().toLowerCase().replace(/[.!]+$/,''),count=1,layout
 const lay=/\s+(?:in|as) (?:a |an )?(row|ring|circle|grid|square)$|\s+(scattered|around)$/.exec(rest)
 if(lay){rest=rest.slice(0,lay.index);const w=lay[1]??lay[2];layout=w==='circle'?'ring':w==='square'?'grid':w==='scattered'||w==='around'?'scatter':w}
 const m=/^(\d{1,4}|a hundred|a thousand|[a-z]+)\s+(.+)$/.exec(rest)
 if(m&&(numbers[m[1]]||/^\d+$/.test(m[1]))&&!(m[1]==='a'||m[1]==='an')){count=numbers[m[1]]??+m[1];rest=m[2]}
 else if(m&&(m[1]==='a'||m[1]==='an'))rest=m[2]
 return {what:rest,count:max(1,min(2000,count)),layout:layout??(count>12?'grid':'row')}
}
const tints=['#f2f0ea','#1c1c1e','#8a8a8a','#c8281e','#e07a22','#e8c532','#3c8c46','#3fb8b0','#2f5fc4','#7a3fa6','#e88aa8','#7a5234']
// What a wall, a floor or a thing can be of: a plain word and the name in dist/substance.js.
const matters=[['Brick','brick-red'],['Stone','limestone'],['Sandstone','sandstone'],['Granite','granite-grey'],['Concrete','concrete-cast'],['Plaster','plaster-smooth'],['Timber','timber-frame'],
 ['Oak','oak'],['Glass','glass-clear'],['Steel','steel-painted'],['Copper','copper'],['Marble','marble-white'],['Thatch','thatch'],['Lawn','lawn'],['As it was',null]]
const linear=text=>[1,3,5].map(i=>(parseInt(text.slice(i,i+2),16)/255)**2)

let shared=null
function studio(world){
 if(shared)return shared
 const layer=world.layer('makeLayer')
 layer.innerHTML='<style>'+css+'</style><svg class="outline" aria-hidden="true"><path/></svg>'
 const outline=layer.querySelector('path')
 let chosen=null,bar=null,panel=null,dragging=null,swatches=false,substances=false
 const note=Object.assign(document.createElement('div'),{className:'note'})
 note.setAttribute('role','status')
 layer.append(note)
 const scene=()=>world.scene()
 const record=()=>chosen!=null?made.at(scene(),chosen):null
 const size=()=>[layer.clientWidth||1,layer.clientHeight||1]
 // A point of the world on the picture, or null behind the lens.
 function onScreen(s,p){
   const [w,h]=size(),eye=lensCentre({...s,distance:s.distance??0}),v=p.map((k,i)=>k-eye[i])
   const [depth,x,y]=frameBasis(s).map(a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2])
   if(depth<.05)return null
   const f=filmScale(s,w,h)/depth
   return [w/2+x*f,h/2-y*f,depth]
 }
 // The ground under a point of the picture, at this height.
 function onGround(s,x,y,level){
   const [w,h]=size(),eye=lensCentre({...s,distance:s.distance??0}),[f,r,u]=frameBasis(s),k=filmScale(s,w,h)
   const d=f.map((v,j)=>v+((x-w/2)*r[j]+(h/2-y)*u[j])/k)
   if(d[1]>-1e-3)return null
   const t=(level-eye[1])/d[1]
   return t>0&&t<400?[eye[0]+d[0]*t,level,eye[2]+d[2]*t]:null
 }
 function corners(b){
   const out=[]
   for(const sy of [-1,1])for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const u=su*b.w,v=sv*b.l
     out.push([b.x+b.c*u+b.s*v,b.y+sy*b.h,b.z+b.c*v-b.s*u])
   }
   return out
 }
 function show(){
   const s=scene(),r=dragging?.ghost??record()
   if(!r){outline.setAttribute('d','');if(bar){bar.remove();bar=null};chosen=null;return}
   const b=made.boxOf(r,s.time),pts=corners(b).map(p=>onScreen(s,p))
   if(pts.some(p=>!p)){outline.setAttribute('d','');if(bar)bar.hidden=true;return}
   const line=list=>'M'+list.map(i=>pts[i][0].toFixed(1)+' '+pts[i][1].toFixed(1)).join('L')
   outline.setAttribute('d',line([0,1,2,3,0])+line([4,5,6,7,4])+[0,1,2,3].map(i=>line([i,i+4])).join(''))
   if(!bar)buildBar()
   const control=made.makerOf(r.what)?.control
   if(control){
     const b=bar.querySelector('[data-act="'+control.icon+'"]'),on=control.on(r)
     if(b&&b.getAttribute('aria-pressed')!==String(on)){
       b.setAttribute('aria-pressed',String(on))
       b.title=(on?'Turn off ':'Turn on ')+control.label.toLowerCase()
     }
   }
   const [w]=size(),top=min(...pts.map(p=>p[1])),mid=(min(...pts.map(p=>p[0]))+max(...pts.map(p=>p[0])))/2
   bar.hidden=false
   const half=bar.offsetWidth/2+8
   bar.style.left=max(half,min(w-half,mid))+'px';bar.style.top=max(bar.offsetHeight+6,top-10)+'px'
   // A kind may say more than its name: how old a tree is, how high.
   const said=made.makerOf(r.what)?.tells?.(r,s.date,s.lat),name=bar.querySelector('.name')
   name.textContent=said||labelOf(r);name.title=said||'';name.classList.toggle('said',!!said)
 }
 const labelOf=r=>made.offer(made.kindOf(r.what)).find(n=>n.name===made.nameOf(r.what))?.label??made.nameOf(r.what)
 const edit=(patch,note)=>{
   const id=chosen
   world.change(s=>{made.change(s,id,typeof patch==='function'?patch(made.at(s,id)):patch)})
   if(note)world.tell(note)
   show()
 }
 function buildBar(){
   bar=document.createElement('div')
   bar.className='bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','What you made')
   const button=(key,label,work)=>{
     const b=document.createElement('button')
     b.type='button';b.innerHTML=glyph[key];b.title=label;b.setAttribute('aria-label',label);b.dataset.act=key
     if(work)b.onclick=work
     bar.append(b)
     return b
   }
   bar.append(Object.assign(document.createElement('span'),{className:'name'}))
   // A switch operates the selected object in place. The same edit
   // journal drives a live intervention, playback and subsequent seeks.
   const control=made.makerOf(record()?.what)?.control
   if(control)button(control.icon,control.label,()=>{
     const id=chosen,r=record()
     if(!r)return
     world.act(s=>{made.change(s,id,control.patch(r,s))})
     show();world.redraw(true)
   })
   const grip=button('move','Drag to move')
   grip.classList.add('grip')
   grip.onpointerdown=e=>{
     const r=record()
     if(!r)return
     e.preventDefault();grip.setPointerCapture(e.pointerId)
     const box=layer.getBoundingClientRect(),from=onScreen(scene(),r.at)
     dragging={id:r.id,ghost:r,dx:from?from[0]-(e.clientX-box.left):0,dy:from?from[1]-(e.clientY-box.top):0}
   }
   grip.onpointermove=e=>{
     if(!dragging)return
     const box=layer.getBoundingClientRect(),r=record()
     const p=r&&onGround(scene(),e.clientX-box.left+dragging.dx,e.clientY-box.top+dragging.dy,r.at[1])
     if(p){dragging.ghost={...r,at:p};show()}
   }
   grip.onpointerup=grip.onpointercancel=e=>{
     if(!dragging)return
     const {ghost}=dragging,r=record()
     dragging=null
     if(r&&ghost!==r&&e.type==='pointerup'){
       const s=scene(),[x,,z]=ghost.at,others={...s,made:s.made.filter(o=>o.id!==r.id)}
       edit({at:[x,made.stand(others,world.city(),x,z),z]})
     }else show()
   }
   // The keys of a person who can not drag: a step of half a metre each.
   grip.onkeydown=e=>{
     const step={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key],r=record()
     if(!step||!r)return
     e.preventDefault();e.stopPropagation()
     const s=scene(),[f,right]=frameBasis(s),flat=hypot(f[0],f[2])||1,k=e.shiftKey?.05:.5
     const x=r.at[0]+k*(step[0]*right[0]+step[1]*f[0]/flat),z=r.at[2]+k*(step[0]*right[2]+step[1]*f[2]/flat)
     edit({at:[x,made.stand({...s,made:s.made.filter(o=>o.id!==r.id)},world.city(),x,z),z]})
   }
   button('left','Turn left',()=>edit(r=>({turn:[r.turn[0]-PI/12,r.turn[1],r.turn[2]]})))
   button('right','Turn right',()=>edit(r=>({turn:[r.turn[0]+PI/12,r.turn[1],r.turn[2]]})))
   // A kind may have its own smaller and larger: a tree grows younger and older.
   const own=made.makerOf(record()?.what)?.resize
   button('smaller',own?.smaller??'Smaller',()=>edit(r=>own?own.patch(r,-1,scene()):{size:scaled(r.size,1/1.25)}))
   button('larger',own?.larger??'Larger',()=>edit(r=>own?own.patch(r,1,scene()):{size:scaled(r.size,1.25)}))
   // What has a width, a height and a depth of its own grows by its roof.
   if(Array.isArray(record()?.size)){
     const lift=button('lift','Drag up or down: taller or lower')
     lift.classList.add('lift')
     let grab=null
     lift.onpointerdown=e=>{const r=record();if(!r)return;e.preventDefault();lift.setPointerCapture(e.pointerId);grab={y:e.clientY,h:r.size[1],r}}
     lift.onpointermove=e=>{
       if(!grab)return
       // As far as the hand goes on the picture, so far the roof goes in the world.
       const s=scene(),top=onScreen(s,[grab.r.at[0],grab.r.at[1]+grab.h,grab.r.at[2]]),foot=onScreen(s,grab.r.at)
       const perMetre=top&&foot?max(4,abs(foot[1]-top[1])/max(.1,grab.h)):30
       const h=max(.1,min(400,grab.h+(grab.y-e.clientY)/perMetre)),step=made.kindOf(grab.r.what)==='house'?.5:.1
       dragging={id:grab.r.id,ghost:{...grab.r,size:[grab.r.size[0],round(h/step)*step,grab.r.size[2]]}}
       show()
     }
     lift.onpointerup=lift.onpointercancel=e=>{
       if(!grab)return
       const ghost=dragging?.ghost
       grab=null;dragging=null
       if(ghost&&e.type==='pointerup')edit({size:ghost.size},(ghost.size[1]).toFixed(1)+' m high')
       else show()
     }
     lift.onkeydown=e=>{
       const step={ArrowUp:1,ArrowDown:-1}[e.key],r=record()
       if(!step||!r)return
       e.preventDefault();e.stopPropagation()
       const k=made.kindOf(r.what)==='house'?3:.25
       edit({size:[r.size[0],max(.1,r.size[1]+step*k),r.size[2]]},(max(.1,r.size[1]+step*k)).toFixed(1)+' m high')
     }
   }
   button('colour','Colour',()=>{swatches=!swatches;substances=false;row.hidden=!swatches;stuff.hidden=true;show()})
   button('matter','What it is made of',()=>{substances=!substances;swatches=false;stuff.hidden=!substances;row.hidden=true;show()})
   button('copy','Copy',()=>{
     const r=record()
     if(!r)return
     const b=made.boxOf(r),step=2*b.w+.3
     let id
     world.change(s=>{[id]=made.add(s,{...r,at:[r.at[0]+step*b.c,r.at[1],r.at[2]-step*b.s]})})
     chosen=id;show()
   })
   button('remove','Take away',()=>{
     const id=chosen
     chosen=null
     world.change(s=>{made.remove(s,id)})
     show()
   })
   const row=document.createElement('div')
   row.className='swatches';row.hidden=!swatches
   for(const t of tints){
     const b=document.createElement('button')
     b.type='button';b.style.background=t;b.title=b.ariaLabel=Object.keys(colours).find(k=>colours[k]===t)??t
     b.onclick=()=>edit({colour:linear(t)})
     row.append(b)
   }
   bar.append(row)
   const stuff=document.createElement('div')
   stuff.className='matters';stuff.hidden=!substances
   for(const [label,name] of matters){
     const b=document.createElement('button')
     b.type='button';b.textContent=label;b.dataset.matter=name??''
     b.onclick=()=>edit({matter:name??undefined,...(name&&{colour:undefined})},name?label:undefined)
     stuff.append(b)
   }
   bar.append(stuff)
   layer.append(bar)
 }
 const scaled=(size,k)=>Array.isArray(size)?size.map(v=>max(.02,min(400,v*k))):max(.02,min(200,size*k))
 function choose(id){chosen=id;swatches=substances=false;if(bar){bar.remove();bar=null};show()}
 // Drawing on the ground (dist/make-tools.js).
 // While somebody draws, the panel is out of the way of the ground.
 const kit={world,layer,onScreen,onGround,note:text=>{note.textContent=text},left:()=>{if(panel)panel.hidden=false}}
 let pen=null
 const say=text=>{note.textContent=text;clearTimeout(say.timer);say.timer=setTimeout(()=>{if(note.textContent===text)note.textContent=''},4200)}
 async function finish(tool,a,b,forward){
   const s=scene()
   let ids=[]
   if(tool==='row'){
     const r=record()
     if(!r)return
     world.change(s=>{ids=made.add(s,rowRecords(r,a,b))})
     say(ids.length+' copies')
     return
   }
   let first=drawn[tool].plan==='area'?areaRecord(tool,a,b,forward,await styleHere(s)):lineRecord(tool,a,b)
   await made.ready([first.what])
   if(!made.makerOf(first.what)){say('That can not be built here yet.');return}
   let people=[]
   if(tool==='house'){
     // Every house has its own people and its own face.
     first={...first,does:{seed:1+floor(Math.random()*1e6)}}
     const home=await import('./made-house.js?v=a24778a34563').catch(()=>null)
     people=home?.dwellers?.(made.tidy({id:(s.nextMade??1),...first}))??[]
   }
   world.change(s=>{ids=made.add(s,[first,...people])})
   choose(ids[0])
   if(tool==='house')say('Drag the arrow to make it taller. The wall button changes what it is made of.')
 }
 // The style of the place: the culture of where the camera stands, if the map knows.
 async function styleHere(s){
   try{
     const {cultureAt}=await import('./cultures.js?v=a24778a34563'),c=s.lat!=null?cultureAt(s.lat,s.lon):null
     await made.ready(['house:plain'])
     // The house maker names its styles after the cultures.
     const word=c?.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),known=made.offer('house').find(n=>n.id===word||n.name===word||n.name===c?.name)
     return known?{id:known.name}:null
   }catch{return null}
 }
 function draw(tool){
   if(tool==='row'&&!record()){say('Tap something you made first, then draw the row.');return}
   pen??=drawing(kit)
   pen.start(tool,{done:finish})
   if(panel)panel.hidden=true
 }

 // Put what the words mean on the ground ahead, or where a tap fell.
 async function place(text,point){
   const {what,count,layout}=wish(text)
   await made.ready()
   let first
   try{first=meant(what)}catch(error){world.tell(error.message.split('.')[0]+'.');return null}
   await made.ready([first.what])
   if(!point){
     const [w,h]=size(),hit=await world.room.pick?.(w/2,h*.64).catch(()=>null)
     if(hit&&hit[0]!==-2&&hit[1]<60&&hit[1]>.4)point=[hit[2],hit[3],hit[4]]
   }
   let ids=[]
   try{
     world.change(s=>{
       const before=s.nextMade??1
       editMade(s,{action:'make',what:first.what,count,layout,...(point&&{x:point[0],z:point[2]})})
       if(first.colour)for(const r of s.made)if(r.id>=before)made.change(s,r.id,{colour:first.colour})
       ids=s.made.filter(r=>r.id>=before).map(r=>r.id)
     })
   }catch(error){world.tell(error.message);return null}
   if(ids.length===1)choose(ids[0])
   else world.tell(ids.length+' made')
   if(made.draw.left)world.tell('Some are still being built in')
   return ids
 }
 // --- bring your own -----------------------------------------------------
 // A picture as numbers, for a panel or for the colours of a model. It is decoded
 // here and goes nowhere.
 async function picture(bytes,name){
   const mime=/png$/i.test(name)?'image/png':/webp$/i.test(name)?'image/webp':/gif$/i.test(name)?'image/gif':/jpe?g$/i.test(name)?'image/jpeg':name.includes('/')?name:''
   const image=await createImageBitmap(new Blob([bytes],mime?{type:mime}:{}))
   const k=min(1,256/max(image.width,image.height)),w=max(1,round(image.width*k)),h=max(1,round(image.height*k))
   const paper=globalThis.OffscreenCanvas?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h})
   const pen=paper.getContext('2d')
   pen.drawImage(image,0,0,w,h)
   image.close?.()
   return {rgba:pen.getImageData(0,0,w,h).data,width:w,height:h}
 }
 const models=/\.(glb|gltf|obj|stl|ply)$/i,pictures=/\.(png|jpe?g|webp|gif|avif)$/i
 async function bringFiles(files,point){
   const list=[...files]
   if(!list.length)return
   if(scene()?.type!==6){world.tell('Open a street first, then drop the file into it.');return}
   // What somebody took along from here before comes back as it was.
   const packed=list.find(f=>/\.json$/i.test(f.name))
   if(packed&&list.length===1){
     const {openFile}=await import('./take.js?v=a24778a34563'),got=openFile(await packed.text())
     if(got.error){say(got.error);return}
     await made.ready(got.made)
     let ids=[]
     world.change(s=>{ids=made.add(s,got.made.map(({id,...r})=>r))})
     say(ids.length+' things from '+packed.name)
     return
   }
   const main=list.filter(f=>models.test(f.name)).sort((a,b)=>+/\.obj$/i.test(b.name)-+/\.obj$/i.test(a.name))
   const wanted=main.length?main:list.filter(f=>pictures.test(f.name)||f.type.startsWith('image/'))
   if(!wanted.length){say('This is a file that Lumen can not build from. A GLB, glTF, OBJ, STL or PLY model works, and a picture.');return}
   const others=new Map()
   for(const f of list)if(!wanted.includes(f)||main.length>1&&/\.(bin|mtl)$/i.test(f.name))others.set(f.name,new Uint8Array(await f.arrayBuffer()))
   const {bring}=await import('./made-mesh.js?v=a24778a34563')
   for(const f of wanted.slice(0,8)){
     say('Reading '+f.name+' …')
     const got=await bring(f.name,new Uint8Array(await f.arrayBuffer()),others,picture).catch(error=>({error:'This file could not be read: '+(error.message||'it is not what its name says')+'.'}))
     if(got.error){say(got.error);continue}
     let id
     try{
       world.change(s=>{
         const before=s.nextMade??1
         editMade(s,{action:'make',what:got.what,...(point&&{x:point[0],z:point[2]})})
         id=s.made.find(r=>r.id>=before).id
         made.change(s,id,{does:{box:got.size,name:got.label}})
       })
     }catch(error){say(error.message);continue}
     choose(id)
     const high=got.size[1]>=1?got.size[1].toFixed(1)+' m':round(got.size[1]*100)+' cm'
     say(got.label+' · '+high+' high · '+(got.stays?'kept on this device only':'here until the page closes')+(got.remarks?.length?' · '+got.remarks[0]:''))
   }
 }
 function openPanel(){
   if(panel)return
   panel=document.createElement('div')
   panel.className='panel'
   panel.innerHTML='<form><input type="text" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="What do you want to make?" placeholder="Make anything: a chair, ten boxes in a ring, a red bus"><button class="go" type="submit">Make</button></form><div class="draws" role="toolbar" aria-label="Draw on the ground"></div><div class="draws carry" role="toolbar" aria-label="Bring and take along"></div><div class="chips" role="list"></div><p class="hint">Tap what you made to move, turn, size, colour or copy it. It stays in this place and in a link.</p>'
   const input=panel.querySelector('input'),chips=panel.querySelector('.chips')
   const starters=['Armchair','Table','Lamp','Person','Saloon','Bicycle','Box','Wall','Stairs','Arch','Words','Light bulb']
   const offer=()=>{
     const text=input.value.trim(),list=text?made.named(wish(text).what,10).map(n=>n.label):made.kinds().includes('tree')?[...starters,'Oak','Acorn']:starters
     chips.replaceChildren(...[...new Set(list)].map(label=>{
       const b=document.createElement('button')
       b.type='button';b.textContent=label
       b.onclick=()=>{const {count,layout}=wish(input.value||'x');place((count>1?count+' ':'')+label+(count>1?' in a '+layout:''))}
       return b
     }))
   }
   input.oninput=offer
   panel.querySelector('.draws').replaceChildren(...Object.entries(drawn).map(([tool,t])=>{
     const b=document.createElement('button')
     b.type='button';b.textContent=t.label;b.title=t.hint;b.dataset.tool=tool
     b.onclick=()=>draw(tool)
     return b
   }))
   // The keys of the camera stay with the camera while somebody types.
   input.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')input.blur()}
   panel.querySelector('form').onsubmit=e=>{
     e.preventDefault()
     if(input.value.trim())place(input.value).then(ids=>{if(ids){input.value='';offer()}})
   }
   const carry=panel.querySelector('.carry'),act=(label,title,work)=>{
     const b=document.createElement('button')
     b.type='button';b.textContent=label;b.title=title;b.onclick=work;b.dataset.carry=label
     carry.append(b)
     return b
   }
   const chooser=Object.assign(document.createElement('input'),{type:'file',multiple:true,hidden:true,accept:'.glb,.gltf,.obj,.stl,.ply,.bin,.mtl,.json,image/*'})
   chooser.onchange=()=>{bringFiles(chooser.files);chooser.value=''}
   panel.append(chooser)
   act('Bring a file','A 3D model (GLB, glTF, OBJ, STL, PLY) or a picture. It stays on this device.',()=>chooser.click())
   act('Take as link','A link that opens this place with everything you made',()=>take('link'))
   act('Take as 3D model','Everything you made here as a GLB file',()=>take('glb'))
   act('Take as file','Everything you made here as a file that Lumen opens again',()=>take('file'))
   layer.append(panel)
   made.ready().then(offer)
   if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
 }
 function closePanel(){pen?.stop();panel?.remove();panel=null}
 // --- take it along ------------------------------------------------------
 function save(name,parts,type){
   const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob(parts,{type})),download:name})
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 async function take(how){
   const s=scene()
   if(!s?.made?.length){say('Nothing is made here yet.');return}
   if(how==='link'){
     // A link holds some thousand numbers. More than that goes into a file.
     const {linkTo}=await import('./share.js?v=a24778a34563'),link=linkTo(s,location.href)
     if(!link){say('That is more than a link can carry. Take it as a file instead.');return}
     try{await navigator.clipboard.writeText(link);say('The link is copied. It opens this place with all '+s.made.length+' things.')}
     catch{history.replaceState(history.state,'',link);say('The address of this page is the link now. Copy it from there.')}
     return
   }
   const {madeGlb,madeFile}=await import('./take.js?v=a24778a34563'),name=(s.name||s.key||'lumen').toString().toLowerCase().replace(/[^a-z0-9]+/g,'-')
   if(how==='file'){
     const text=madeFile(s)
     if(text.error){say(text.error);return}
     save(name+'-made.json',[text],'application/json')
     say(s.made.length+' things in a file. Drop it into a street to open it.')
     return
   }
   const got=await madeGlb(s,chosen!=null?[chosen]:undefined)
   if(got.error){say(got.error);return}
   save(name+'.glb',[got.bytes],'model/gltf-binary')
   say((got.triangles??0).toLocaleString('en')+' triangles in '+name+'.glb'+(got.remarks?.length?' · '+got.remarks[0]:''))
 }
 world.on('tap',({hit,scene:s})=>{
   const id=tapped(hit,world.city()),r=id!=null?made.at(s,id):null
   if(r){choose(r.id);return true}
   if(chosen!=null){choose(null);return panel?true:false}
   return false
 })
 world.on('shown',()=>{if(chosen!=null&&!dragging)show()})
 world.on('scene',()=>choose(null))
 world.on('key',e=>{
   if(chosen==null||e.ctrlKey||e.metaKey||e.altKey)return false
   if(e.key==='Escape'){choose(null);return true}
   if(e.key==='Delete'||e.key==='Backspace'){bar?.querySelector('[data-act=remove]').click();return true}
   if(e.key==='['||e.key===']'){bar?.querySelector(e.key==='['?'[data-act=left]':'[data-act=right]').click();return true}
   if(e.key==='-'||e.key==='='||e.key==='+'){bar?.querySelector(e.key==='-'?'[data-act=smaller]':'[data-act=larger]').click();return true}
   return false
 })
 // A file that is dropped on the picture lands where it was dropped.
 addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')&&scene()?.type===6){e.preventDefault();e.dataTransfer.dropEffect='copy'}})
 addEventListener('drop',async e=>{
   if(!e.dataTransfer?.files?.length||scene()?.type!==6)return
   e.preventDefault()
   const box=layer.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top,files=[...e.dataTransfer.files]
   const inside=x>=0&&y>=0&&x<=box.width&&y<=box.height,hit=inside?await world.room.pick?.(x,y).catch(()=>null):null
   bringFiles(files,hit&&hit[0]!==-2&&hit[1]<200?[hit[2],hit[3],hit[4]]:null)
 })
 return shared={openPanel,closePanel,choose,place,draw,finish,bringFiles,take,chosen:()=>chosen}
}
// Always there: what was made can be tapped, whether the panel is open or not.
export function attach(world){
 studio(world)
 // When the hand has rested, the district is asked again: it builds in what stands still.
 let wait=0
 world.on('shown',()=>{
   const s=world.scene()
   if(!wait&&s?.type===6&&(s.made?.length||world.city()?.made?.size)&&pending(s))wait=setTimeout(()=>{wait=0;world.redraw()},REST+40)
 })
}
export function start(world){
 const s=world.scene()
 if(s?.type!==6){world.tell('Things are made in a street. Open a place first.');return ()=>{}}
 const room=studio(world)
 room.openPanel()
 return ()=>room.closePanel()
}
// For scripts and tests in the page.
export const hands=world=>studio(world)
