// The hand: take hold of a thing, carry it, let it fall, throw it. Everything that lies
// about and can be lifted follows the pointer, near as well as far. With the panel open a
// tap throws what was chosen to where it was tapped. Without it,
// holding still on something lifts it. What moves is moved by dist/falling.js.
import * as made from './made.js?v=21db25e10399'
import {falling,heard,look,isLoose,weightOf,thrown,taken} from './falling.js?v=21db25e10399'
import {looseAt} from './loosen.js?v=21db25e10399'
import {frameBasis,lensCentre} from './spatial.js?v=21db25e10399'
import {filmScale} from './world.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {floorAt} from './pavement.js?v=21db25e10399'
import {substances} from './substance.js?v=21db25e10399'
const {max,min,hypot,sqrt,abs,PI,cos,sin,atan2}=Math
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),size=a=>hypot(...a)

const css=`
#handsLayer{font:14px/1.3 system-ui,sans-serif;color:#f4f1ea}
#handsLayer svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#handsLayer .drop{fill:none;stroke:#fff;stroke-width:1.5;stroke-dasharray:3 5;stroke-linecap:round;opacity:.85;filter:drop-shadow(0 0 2px rgba(0,0,0,.7))}
#handsLayer .ring{fill:rgba(255,255,255,.16);stroke:#fff;stroke-width:1.5;filter:drop-shadow(0 0 2px rgba(0,0,0,.7))}
#handsLayer .word{position:absolute;left:0;top:0;white-space:nowrap;padding:3px 8px;border-radius:7px;background:rgba(22,22,26,.8);font-size:12.5px;pointer-events:none}
#handsLayer .word:empty{display:none}
#handsLayer .panel{pointer-events:auto;position:absolute;left:50%;bottom:14px;transform:translateX(-50%);box-sizing:border-box;max-width:calc(100% - 20px);display:flex;gap:6px;padding:6px;background:rgba(22,22,26,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.4)}
#handsLayer .chips{min-width:0;display:flex;align-items:center;gap:5px;overflow-x:auto;scrollbar-width:none;border-radius:9px;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 26px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 26px),transparent);padding-right:22px}
#handsLayer .chips i{flex:none;font-style:normal;font-size:12.5px;opacity:.65;padding:0 2px 0 10px;margin-left:5px;border-left:1px solid rgba(255,255,255,.25)}
#handsLayer button{flex:none;font:inherit;color:inherit;background:rgba(255,255,255,.09);border:0;border-radius:10px;min-height:44px;padding:0 12px;white-space:nowrap;cursor:pointer}
#handsLayer .tidy[hidden]{display:none}
#handsLayer button:hover{background:rgba(255,255,255,.17)}
#handsLayer button:focus-visible{outline:2px solid #ffd76a;outline-offset:-2px}
#handsLayer button[aria-pressed=true]{background:#ffd76a;color:#1b1b1f;font-weight:600}
#handsLayer .hint{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);margin:0;width:max-content;max-width:100%;box-sizing:border-box;padding:5px 11px;border-radius:9px;background:rgba(22,22,26,.8);font-size:12.5px;text-align:center;transition:opacity .4s;pointer-events:none}
#handsLayer .hint.gone{opacity:0}
/* What is heard is written above the row. */
:has(#handsLayer .panel) .heard{bottom:80px}
:has(#handsLayer .hint:not(.gone)) .heard{bottom:116px}
@media (prefers-reduced-motion:reduce){#handsLayer .hint{transition:none}}
@media (max-width:520px){#handsLayer .panel{bottom:86px;width:calc(100% - 20px)}:has(#handsLayer .panel) .heard{bottom:152px}:has(#handsLayer .hint:not(.gone)) .heard{bottom:206px}}
`
// What can be thrown, and how fast it leaves the hand in metres a second.
const things=[['toy:basketball','Basketball',9],['thing:football','Football',12],['toy:bowling','Bowling ball',7],['toy:beach','Beach ball',8],['toy:tennis','Tennis ball',15],['toy:duck','Duck',8],['toy:tumbler','Glass',8],['toy:plate','Plate',8],['toy:crate','Crate',7],['thing:chair','Chair',6],['thing:suitcase','Suitcase',6]]
// What stands ready to be knocked over: [what, to the side, up, ahead, turn].
const range=n=>[...Array(n).keys()]
const setups={
 Tower:()=>[4,3,2,1].flatMap((n,row)=>range(n).map(i=>['toy:crate',(i-(n-1)/2)*.53,.5*row,0,0])),
 Dominoes:()=>range(24).map(i=>{const t=i/23*2.6-1.3;return ['toy:domino',2.6*sin(t),0,2.6*(1-cos(t)),t+PI/2]}),
 Cart:()=>[['toy:cart',0,0,0,0],['toy:duck',.09,.5,.12,.5],['toy:duck',-.1,.5,-.1,-.6],['toy:beach',0,.76,.02,0]],
 Pins:()=>[0,1,2,3].flatMap(row=>range(row+1).map(i=>['toy:pin',(i-row/2)*.3048,0,.264*row,0])),
}
const hues=[[.75,.08,.06],[.08,.25,.6],[.9,.6,.05],[.1,.4,.16],[.85,.35,.06]]

let shared=null
function hand(world){
 if(shared)return shared
 const layer=world.layer('handsLayer')
 layer.innerHTML='<style>'+css+'</style><svg aria-hidden="true"><path class="drop"/><ellipse class="ring" rx="0" ry="0"/></svg><span class="word"></span>'
 const line=layer.querySelector('.drop'),ring=layer.querySelector('.ring'),word=layer.querySelector('.word')
 let active=false,chosen=0,panel=null,hint=null,broom=null,armed=null,held=null,stopAfter=false,count=0
 const scene=()=>world.scene(),city=()=>world.city()
 const street=()=>{const s=scene();return s?.type===6&&!s.inspect&&!s.landing?.flight&&city()}
 const sides=()=>[layer.clientWidth||1,layer.clientHeight||1]
 const eyeOf=s=>lensCentre({...s,distance:s.distance??0})
 function ray(x,y){
   const s=scene(),[w,h]=sides(),[f,r,u]=frameBasis(s),k=filmScale(s,w,h),d=f.map((v,i)=>v+((x-w/2)*r[i]+(h/2-y)*u[i])/k),l=size(d)
   return {o:eyeOf(s),d:d.map(v=>v/l),f,r,u}
 }
 function onScreen(p){
   const s=scene(),[w,h]=sides(),v=sub(p,eyeOf(s)),[z,x,y]=frameBasis(s).map(a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2])
   if(z<.05)return null
   const k=filmScale(s,w,h)/z
   return [w/2+x*k,h/2-y*k,k]
 }
 // A change while the clock runs. A frozen world runs for as long as something moves.
 function act(edit){
   let quiet=false
   if(!world.playing()){world.play(true);stopAfter=true;quiet=true}
   world.act(edit,quiet)
 }
 const bed=(x,z,below=9)=>{const h=heightAt(scene().ground,x,z),f=city()?.floor;return h+(f?floorAt(f,x,z,below-h):0)}

 // --- throwing ------------------------------------------------------------
 // The way of a throw that arrives at a point, and when it does.
 function aim(from,to,speed){
   const d=sub(to,from),t=max(.22,min(1.5,size(d)/speed))
   return [d[0]/t,d[1]/t+4.903*t,d[2]/t]
 }
 async function toss(x,y,what=things[chosen][0]){
   if(!street())return false
   hint?.classList.add('gone')
   await made.ready([what])
   const {o,d,f,r,u}=ray(x,y),there=look(scene(),city(),o,d,40),[,,speed]=things.find(t=>t[0]===what)??[0,0,8]
   const from=add(add(add(o,f,.7),r,.22),u,-.28),to=there?.at??add(o,d,18),v=aim(from,to,speed),n=count++
   // It must not begin inside a wall behind which the hand is.
   const wall=look(scene(),city(),o,sub(from,o).map(v=>v/size(sub(from,o))),size(sub(from,o))+.3)
   const start=wall?add(o,f,.25):from
   act(s=>{
     falling.moving&&falling.begin(s)
     const colour=what==='toy:tennis'||what==='toy:duck'||n%4===0?undefined:what==='toy:beach'?hues[n%5]:undefined
     const [id]=made.add(s,{what,at:start,turn:[atan2(v[0],v[2])+.4*sin(7*n),0,0],colour})
     const k=min(6,speed/2);thrown(s,id,v,what.startsWith('toy:duck')?[2*sin(n),1,2*cos(n)]:[k*.5*r[0],k*.2,k*.5*r[2]])
   })
   return true
 }
 async function setup(name){
   if(!street())return
   await made.ready(['toy'])
   const s=scene(),[w,h]=sides(),{o,d,f,r}=ray(w/2,h*.62),there=look(s,city(),o,d,14),flat=hypot(f[0],f[2])||1
   const go=[f[0]/flat,f[2]/flat],near=there?max(2.5,min(9,there.t*.92)):6,[X,Z]=made.spare(s,o[0]+near*go[0],o[2]+near*go[1],1.2)
   world.change(s=>{
     for(const [what,side,up,ahead,turn] of setups[name]()){
       const x=X+side*go[1]+ahead*go[0],z=Z-side*go[0]+ahead*go[1]
       made.add(s,{what,at:[x,bed(x,z,bed(X,Z)+.4)+up,z],turn:[atan2(go[0],go[1])+turn,0,0]})
     }
   })
   if(name==='Pins')choose(2)
   world.tell(name==='Dominoes'?'Push the first one':name==='Cart'?'Take it by the handle and let it run':'Now throw something at it')
 }
 // Everything that was thrown, set up or broken goes, and the street has its chairs back.
 function tidy(){
   if(!leftovers(scene()).length)return false
   held=armed=null;falling.clear()
   world.change(tidied);show()
   world.tell('Tidied up')
   return true
 }
 function choose(i){chosen=i;for(const b of panel?.querySelectorAll('[data-thing]')??[])b.setAttribute('aria-pressed',String(+b.dataset.thing===i))}

 // --- what a sentence asks for (docs/ask.md) -----------------------------------
 const plain=what=>what.replace(/^(a|an) /,'')
 async function wish(text){
   const t=' '+text.toLowerCase().replace(/[^a-z0-9 -]/g,' ')+' '
   if(!street())return 'Things fall and fly in a street. Open a place first.'
   if(/ tidy /.test(t))return tidy()?'Tidied up':'Nothing lies about.'
   const row=!/ set /.test(t)?null:/ (towers?|stack|crates) /.test(t)?'Tower':/ domino(es)? /.test(t)?'Dominoes':/ (pins?|skittles) /.test(t)?'Pins':/ cart /.test(t)?'Cart':null
   if(row){await setup(row);return true}
   if(/ set /.test(t))return 'I can set up a tower, dominoes, pins or a cart.'
   const asked=readWish(t),{act:doing,count}=asked;let {what}=asked
   await made.ready(['toy','thing','shape'])
   if(what==='ball')what='basketball'
   const own=things.find(([,label])=>plain(label).toLowerCase()===what)
   const kind=own?{what:own[0],label:own[1]}:what?made.named(what).find(n=>isLoose({what:n.what})):doing==='drop'||doing==='break'?{what:'toy:tumbler',label:'Glass'}:{what:things[chosen][0],label:things[chosen][1]}
   if(!kind)return 'I have no '+what+' that can be thrown.'
   await made.ready([kind.what])
   const [w,h]=sides(),name=(count>1?count+' × ':'')+kind.label
   for(let i=0;i<count;i++){
     const aside=(i-(count-1)/2)*min(.09,.5/count)
     if(doing==='throw')await toss(w*(.5+aside),h*.55,kind.what)
     else drop(kind.what,aside*12,/ (sky|above|high|roof) /.test(t)?14:2,doing==='break'?-4:0)
     if(i<count-1)await new Promise(r=>setTimeout(r,160))
   }
   return name+(doing==='throw'?' thrown':' dropped')
 }
 // Lets something fall a few steps ahead of whoever looks.
 function drop(what,side,up,down){
   const s=scene(),{o,f}=ray(sides()[0]/2,sides()[1]/2),flat=hypot(f[0],f[2])||1,go=[f[0]/flat,f[2]/flat],[X,Z]=made.spare(s,o[0]+3.2*go[0]+side*go[1],o[2]+3.2*go[1]-side*go[0],.4),y=bed(X,Z,o[1])
   act(s=>{falling.moving&&falling.begin(s);const [id]=made.add(s,{what,at:[X,y+up,Z],turn:[atan2(go[0],go[1])+1.3*count,0,0]});thrown(s,id,[0,down,0],[.6*sin(5*count),0,.6*cos(5*count++)])})
 }

 // --- holding ------------------------------------------------------------------
 const within=(e,far=active?12:7,all=active)=>{
   if(!street()||!all&&!scene().made?.length)return null
   const {o,d}=ray(e.x,e.y),hit=look(scene(),city(),o,d,far)
   if(hit?.id!=null)return isLoose(hit.record)?hit:null
   // What belongs to the street comes along only while the hands are out: otherwise whoever
   // looks around would tear the chairs from under the people.
   const own=all&&hit?.solid!==undefined?looseAt(city(),scene(),hit.solid):null
   return own?.key?{...hit,own}:null
 }
 // Where the hand is: on the ray of the pointer, as far away as the thing was, and never
 // behind or below what is seen there.
 function reach(e){
   const {o,d}=ray(e.x,e.y),stop=look(scene(),city(),o,d,held.far+held.wide+.2,held.id)
   const t=max(.45,min(held.far,(stop?stop.t:1e9)-held.wide))
   return add(add(o,d,t),[0,1,0],held.up??0)
 }
 function grab(e){
   const {hit}=armed
   if(hit.own){
     if(!hit.own.movable){world.tell(hit.own.why??'It does not move');return}
     world.act(s=>{hit.id=taken(s,city(),hit.own)})
   }
   const s=scene(),r=made.at(s,hit.id);if(!r)return
   if(!world.playing()){world.play(true);stopAfter=true;held={quiet:true}}else held={quiet:!!hit.own}
   const b=made.boxOf(r,s.time),m=[...(made.frameAt(r)??[cos(r.turn[0]),0,-sin(r.turn[0]),0,1,0,sin(r.turn[0]),0,cos(r.turn[0])])],mass=weightOf(r)
   const grip=falling.grab(s,city(),r.id,hit.at,{hertz:4.5,damping:.9,most:min(160,1300/mass),turn:mass<80?m:null,firm:10})
   if(!grip){held=null;return}
   hint?.classList.add('gone')
   Object.assign(held,{id:r.id,far:max(.7,hit.t),wide:min(.5,.6*min(b.w,b.h,b.l)+.02),grip,mass,m,turn:0,way:[],fingers:new Map([[e.id,[e.x,e.y]]]),at:e})
   carry(e)
 }
 function carry(e){
   const p=reach(e),now=performance.now()
   held.at=e;held.grip.to=p
   held.way.push([now,p,e.x,e.y]);while(held.way.length>2&&now-held.way[0][0]>110)held.way.shift()
   show()
 }
 function turnBy(a){
   const c=cos(a),s=sin(a),m=held.m
   for(let k=0;k<9;k+=3){const x=m[k],z=m[k+2];m[k]=c*x+s*z;m[k+2]=c*z-s*x}
   if(held.grip.turn)held.grip.turn=m
 }
 function let_go(e,lost){
   const h=held,b=falling.open();held=null;show()
   if(!b)return
   const [t0,p0,,y0]=h.way[0],[t1,p1,,y1]=h.way.at(-1),dt=max(.03,(t1-t0)/1000),fresh=performance.now()-t1<90
   let v=[0,0,0]
   if(!lost&&fresh&&h.way.length>1){
     v=sub(p1,p0).map(v=>v/dt)
     // A flick up the picture throws away from whoever stands here.
     const {f}=ray(e.x,e.y),k=filmScale(scene(),...sides()),up=(y0-y1)/dt/k*h.far
     if(up>1.2)v=add(v,[f[0],0,f[2]],.9*up)
     const most=min(17,45/sqrt(h.mass+.5)),l=size(v);if(l>most)v=v.map(x=>x*most/l)
   }
   if(size(v)<.4)v=b.v.map(x=>.3*x)
   b.v=v
   if(size(v)>3&&!h.grip.turned)b.w=[.25*v[2],0,-.25*v[0]]
   world.act(s=>{falling.begin(s)},h.quiet)
 }
 // Whoever looks around keeps the picture. Whoever holds still on something near lifts it.
 const still=380,arm=4.5
 let lifted=0
 function wait(e){
   // Who draws and breaks what is taken comes with the first press, not with the page.
   const here=made.ready(['loose','shard'])
   setTimeout(async()=>{
     await here
     if(held||armed||active)return
     const hit=within(e,arm,true)
     if(!hit?.own?.movable||!e.take())return
     armed={hit,x:e.x,y:e.y,id:e.id};grab(e);armed=null;word.textContent=''
     // It comes up a little, so that it is seen to be in the hand.
     if(held){held.up=.07;carry(e);lifted++;navigator.vibrate?.(12)}
   },still)
   return false
 }
 world.on('press',e=>{
   if(held){if(held.fingers.size>1)return true;held.fingers.set(e.id,[e.x,e.y]);held.pinch=null;return true}
   if(e.busy||e.e.button||e.e.shiftKey||!street())return false
   const hit=within(e);if(!hit&&!active)return wait(e)
   if(!hit||hit.own&&!hit.own.movable)return false
   armed={hit,x:e.x,y:e.y,id:e.id,at:performance.now()}
   return true
 })
 world.on('drag',e=>{
   if(armed&&armed.id===e.id){if(hypot(e.x-armed.x,e.y-armed.y)<4)return true;grab(e);armed=null;return true}
   if(!held?.fingers.has(e.id))return true
   held.fingers.set(e.id,[e.x,e.y])
   if(held.fingers.size===2){
     // Two fingers: turning them turns it, spreading them brings it nearer.
     const [[a,b],[c,d]]=held.fingers.values(),angle=atan2(d-b,c-a),gap=hypot(c-a,d-b)
     if(held.pinch){let da=angle-held.pinch[0];da-=2*PI*Math.round(da/(2*PI));turnBy(da);held.far=max(.7,min(14,held.far*held.pinch[1]/max(20,gap)))}
     held.pinch=[angle,max(20,gap)]
     carry({...e,x:(a+c)/2,y:(b+d)/2});return true
   }
   carry(e);return true
 })
 world.on('release',e=>{
   if(armed&&armed.id===e.id){
     // Only a tap: somebody else may want to know what was tapped.
     const {hit}=armed,s=scene();armed=null
     if(hit.own){if(!e.lost&&active)toss(e.x,e.y);return true}
     if(!e.lost)world.emit('tap',{x:e.x,y:e.y,hit:Object.assign([-1,hit.t,...hit.at,7,0,0,0,0],{made:hit.id}),scene:s})
     return true
   }
   if(held?.fingers.delete(e.id)){held.pinch=null;if(!held.fingers.size||e.lost)let_go(e,e.lost)}
   return true
 })
 world.on('wheel',e=>{
   if(!held)return false
   const v=e.e.deltaY||e.e.deltaX
   if(e.e.shiftKey)turnBy(v*.004);else held.far=max(.7,min(14,held.far*Math.exp(-v*.0012)))
   carry(held.at);return true
 })
 let last=0
 world.on('hover',({x,y,e})=>{
   const now=performance.now();if(now-last<(active?60:120))return
   last=now
   const hit=within({x,y})??(!active&&lifted<3?within({x,y},arm,true):null),on=!!hit&&hit.own?.movable!==false
   if(on!==hand.over){hand.over=on;e.target.style.cursor=on?'grab':active&&street()?'crosshair':''}
   const text=hit?.own&&(on||active)?hit.own.label+(on?active?'':' · hold to lift':' · '+hit.own.why.toLowerCase()):''
   if(text!==word.textContent)word.textContent=text
   if(text)word.style.transform=`translate(${Math.round(x+14)}px,${Math.round(y+16)}px)`
 })
 world.on('key',e=>{
   if(held){
     if(e.key==='['||e.key===']'){turnBy(e.key==='['?-PI/12:PI/12);return true}
     if(e.key==='Escape'){let_go(held.at,true);return true}
   }
   if(active&&e.key==='Enter'){const [w,h]=sides();toss(w/2,h/2);return true}
   return false
 })
 world.on('tap',({x,y,hit})=>{
   if(!active||!street())return false
   if(hit?.made!=null&&!isLoose(made.at(scene(),hit.made)??{what:''}))return false
   toss(x,y);return true
 })

 // --- the line to where it would fall ------------------------------------------
 function show(){
   const r=held&&made.at(scene(),held.id);let d='',e=null
   if(r){
     const b=made.boxOf(r,scene().time),from=[b.x,b.y-b.h,b.z],below=look(scene(),city(),[b.x,b.y,b.z],[0,-1,0],40,r.id)
     if(below&&below.at[1]<from[1]-.03){
       const p=onScreen(from),q=onScreen(below.at),R=max(.05,min(.8,(b.w+b.l)/2)),a=ray(...(q??[0,0])).d
       if(p&&q){d=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;e=[q[0],q[1],R*q[2],R*q[2]*max(.06,abs(a[1]))]}
     }
   }
   line.setAttribute('d',d)
   ;['cx','cy','rx','ry'].forEach((k,i)=>ring.setAttribute(k,(e?.[i]??0).toFixed(1)))
 }
 // Asked with every picture, answered only when the list is another one.
 function sweep(){const s=scene();if(broom&&broom.old!==(s.made??0)){broom.old=s.made??0;broom.hidden=!leftovers(s).length}}
 world.on('step',s=>{
   sweep()
   if(s.type!==6)return
   if(!falling.follow(s,city())&&!held&&stopAfter){stopAfter=false;queueMicrotask(()=>world.playing()&&world.play(false))}
   // It broke in the hand.
   if(held&&!made.at(s,held.id)){held=null;show()}
   if(held){held.grip.to=reach(held.at);show()}
 })
 world.on('scene',()=>{held=armed=null;falling.clear();show();sweep()})
 // Everybody may hear of a blow: how hard, where, and what struck what.
 heard({hit:(h,s,broken)=>{
   if(h.impulse<.004)return
   const broke=!!(broken?.has(h.a)||broken?.has(h.b)),own=h.b&&(broken?.has(h.b)||!broken?.has(h.a)&&h.b.mass<h.a.mass),[body,p,q]=own?[h.b,h.q,h.p]:[h.a,h.p,h.q],b=body.box
   world.emit('hit',{x:h.x,y:h.y,z:h.z,n:[h.nx,h.ny,h.nz],impulse:h.impulse,speed:h.speed,a:h.p.does??0,b:h.q.does??0,ids:[h.a.tag,h.b?.tag??null],ball:h.p.ball?.name??h.q.ball?.name??null,
     // The same for the ear: the smaller of the two rings, on the other.
     at:[h.x,h.y,h.z],energy:.5*h.impulse*h.speed,substance:substances[p.does]?.name,on:substances[q.does]?.name,size:Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]),mass:body.mass,breaks:broke,seed:body.tag??1})
 }})

 function open(){
   if(panel)return
   active=true
   panel=document.createElement('div');panel.className='panel';panel.setAttribute('role','group');panel.setAttribute('aria-label','Throw')
   const row=()=>{const d=document.createElement('div');d.className='chips';panel.append(d);return d},one=row()
   things.forEach(([,label],i)=>{
     const b=Object.assign(document.createElement('button'),{type:'button',textContent:label});b.dataset.thing=i;b.setAttribute('aria-pressed',String(i===chosen))
     b.onclick=()=>{choose(i);made.ready([things[i][0]])};one.append(b)
   })
   one.append(Object.assign(document.createElement('i'),{textContent:'Set up'}))
   for(const name in setups){const b=Object.assign(document.createElement('button'),{type:'button',textContent:name==='Cart'?'A cart':name});b.dataset.setup=name;b.onclick=()=>setup(name);one.append(b)}
   // A wheel over the row moves along it.
   one.addEventListener('wheel',e=>{if(!e.deltaX&&one.scrollWidth>one.clientWidth){one.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false})
   panel.append(broom=Object.assign(document.createElement('button'),{type:'button',className:'tidy',textContent:'Tidy up',onclick:tidy}))
   sweep()
   panel.append(hint=Object.assign(document.createElement('p'),{className:'hint',textContent:'Tap where it should fly. Drag a thing to pick it up, flick to throw it.'}))
   layer.append(panel)
   made.ready(['toy','thing','shape','loose','shard'])
 }
 function close(){active=false;panel?.remove();panel=hint=broom=null;hand.over=null;word.textContent=''}
 return shared={open,close,toss,setup,tidy,wish,choose,falling,get held(){return held}}
}
// Always there: what lies about can be picked up whether the panel is open or not.
export function attach(world){hand(world)}
export function start(world){
 if(world.scene()?.type!==6){world.tell('Things are thrown in a street. Open a place first.');return ()=>{}}
 const h=hand(world);h.open();return ()=>h.close()
}
export const hands=world=>hand(world)
// What a sentence wants from the hands: {act, count, what}, what in plain words or ''.
// What lies about because of the hands: toys, pieces, what was taken from the street, and
// whatever fell. What somebody has built and nobody touched stays.
export const leftovers=s=>(s.made??[]).filter(r=>/^(toy|shard|loose):/.test(r.what)||r.does?.fall)
export function tidied(s){
 made.remove(s,leftovers(s).map(r=>r.id))
 if(s.loosened)s.loosened=[]
}
const counted={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,some:3,few:3,dozen:12}
export function readWish(text){
 const words=text.toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean),act=words.some(w=>/^(break|smash|shatter)$/.test(w))?'break':words.includes('drop')?'drop':'throw'
 let count=1;const left=[]
 for(const w of words){
   // Where it should go is not its name.
   if(/^(at|from|into|onto|on|to|down|over|across|in|off|against)$/.test(w)&&left.length)break
   if(/^(throw|toss|kick|drop|break|smash|shatter|the|of|me|please|down|it|that|this|something|thing|things)$/.test(w))continue
   const n=counted[w]??(/^\d+$/.test(w)?+w:0);if(n){count=n;continue}
   left.push(w)
 }
 const what=left.join(' ')
 return {act,count:max(1,min(12,count)),what:count>1?what.replace(/(glass|ss|sh|ch|x)es$/,'$1').replace(/([^s])s$/,'$1'):what}
}
export const say=(world,{text})=>hand(world).wish(text)
