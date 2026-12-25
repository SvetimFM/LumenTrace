// The way down into a thing: which level the picture shows, what comes next,
// and a glide that leads there. The levels are those of dist/ladder.js.
import {stepAt,sizeLabel,ladderOf,rowOf} from './micro.js?v=21db25e10399'
import {setField} from './inspection.js?v=21db25e10399'
import {substances} from './substance.js?v=21db25e10399'
import {frameBasis,lensCentre} from './spatial.js?v=21db25e10399'
import {filmScale} from './world.js?v=21db25e10399'

// A glide goes at a constant speed, in octaves for each second.
const pace=1.5
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const basis={measured:'Measured',modelled:'Worked out',drawn:'Drawn'}
// The width of film at which a level fills it well.
export const lookAt=step=>step.look??5*Math.max(...[].concat(step.size[0]))
// How far a glide has come after so many seconds. It starts and ends softly.
export function glideAt(from,to,seconds){
 const way=Math.log2(to/from),whole=Math.max(.6,Math.abs(way)/pace),x=Math.min(1,seconds/whole)
 const soft=Math.min(.5,.5/whole),v=1/(1-soft)
 const at=x<soft?v*x*x/(2*soft):x>1-soft?1-v*(1-x)**2/(2*soft):v*(x-soft/2)
 return {field:x===1?to:from*2**(way*at),done:x===1}
}
let gliding=0,fresh=false,waiting=false,patience=0
const stop=()=>{cancelAnimationFrame(gliding);gliding=0}
// The first close-up may have to wait for its program, some minutes on a new
// graphics card. Then the panel says so.
function expect(world){
 clearTimeout(patience)
 patience=setTimeout(()=>{waiting=true;draw(world)},4000)
}
function arrive(world){
 clearTimeout(patience);fresh=true;waiting=false;draw(world)
}
// Goes on only with pictures that somebody has seen, so none of the way is lost
// while the camera gets ready, and a slow machine takes its time.
export const glideStep=(spent,passed)=>spent+Math.min(.15,passed)
function glide(world,field){
 stop()
 const s=world.scene()
 if(!s.inspect?.base?.field)return
 const from=s.inspect.field,site=s.inspect.site
 // One step back in the journal takes the whole glide back.
 world.change(c=>{setField(c,quiet.matches?field:from);return c})
 expect(world)
 if(quiet.matches)return
 let before=performance.now(),spent=0,last=from
 fresh=false;world.redraw(true)
 const run=now=>{
   const c=world.scene()
   // Whoever takes the wheel has it.
   if(!c.inspect||c.inspect.site.id!==site.id||Math.abs(c.inspect.field/last-1)>1e-6)return stop()
   gliding=requestAnimationFrame(run)
   if(!fresh)return
   fresh=false;spent=glideStep(spent,Math.max(0,now-before)/1000);before=now
   const {field:next,done}=glideAt(from,field,spent)
   setField(c,next);last=c.inspect.field;world.redraw(!done);expect(world)
   if(done)stop()
 }
 gliding=requestAnimationFrame(run)
}
const style=`
#descent{pointer-events:none;z-index:4}
#descent aside{position:absolute;right:18px;top:50%;transform:translateY(-50%);width:248px;padding:13px 15px 12px;border-radius:14px;border:1px solid #ffffff26;background:#10131bcc;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#eef0f5;font-size:13px;line-height:1.42;pointer-events:auto;text-align:left}
#descent aside[hidden]{display:none}
#descent h3{margin:0;font-size:12px;font-weight:500;color:#b9bfcc}
#descent ol{list-style:none;margin:8px 0 10px;padding:0}
#descent li button{display:grid;grid-template-columns:14px 1fr;gap:9px;align-items:baseline;width:100%;padding:4px 0;border:0;background:none;color:#c3c8d3;font:inherit;text-align:left;border-radius:7px;min-height:28px}
#descent li button:before{content:'';width:7px;height:7px;border-radius:50%;background:#ffffff45;justify-self:center;align-self:center}
#descent li button:hover{color:#fff}
#descent li [aria-current]{color:#fff;font-weight:600}
#descent li [aria-current]:before{background:#ffb98e;box-shadow:0 0 0 4px #ffb98e33}
#descent p{margin:0 0 8px;color:#dfe2ea}
#descent small{display:block;color:#a9afbd;font-size:11.5px;line-height:1.4}
#descent small b{color:#ffcfae;font-weight:550}
#descent .next{margin-top:10px;width:100%;min-height:36px;border-radius:9px;border:1px solid #ffb98e55;background:#ffb98e1f;color:#ffd3b6;font:inherit;font-weight:550}
#descent .next:hover{background:#ffb98e36}
#descent button:focus-visible{outline:2px solid #ffb98e;outline-offset:2px}
#descent .visits{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#descent .visits button{display:block;white-space:normal;line-height:1.3;min-height:44px;padding:6px 9px;border-radius:9px;border:1px solid #ffffff1f;background:#ffffff0d;color:#eef0f5;font:inherit;font-weight:550;text-align:left}
#descent .visits button:hover{background:#ffffff1f}
#descent .visits small{font-weight:400;white-space:normal}
@media(max-width:720px),(max-height:620px){
 #descent aside:has(.visits){display:block}
 #descent .visits{display:flex;overflow-x:auto}
 #descent .visits button{flex:none}
 #descent aside{right:8px;left:8px;top:8px;transform:none;width:auto;display:grid;grid-template-columns:1fr auto;gap:0 12px;padding:9px 11px;font-size:12.5px}
 #descent h3,#descent ol{display:none}
 #descent small{grid-column:1}
 #descent p{margin-bottom:3px}
 #descent .next{grid-column:2;grid-row:1/3;margin:0;width:auto;padding:0 13px;min-height:44px;align-self:center}
}`
const escape=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';')
// The nicest ways down, for a place where none of them is in sight. The catalogue
// has a stand for a substance, and this puts one there, or changes what is on it.
export const visits=[['skin','Skin','to its DNA'],['leaf','A leaf','to the green in it'],['snow','Snow','to a skin like water'],
 ['bread','Bread','to its starch'],['paper','Paper','to cellulose'],['cork','Cork','the first cells ever seen'],
 ['brass','Brass','to twin crystals'],['asphalt-new','Asphalt','to the bees in tar']]
const stand='sample.sphere'
async function visit(world,substance){
 const held=world.scene().objects?.findIndex(o=>o.thing===stand)??-1
 await world.call('edit',held<0?{action:'add',shape:'Thing',thing:stand,substance}:{action:'update',id:held,shape:'Thing',thing:stand,substance})
 const s=world.scene(),o=held<0?s.objects.at(-1):s.objects[held]
 if(o?.thing!==stand)throw Error('There is no room for a sample here')
 // Where the picture shows the ball: it is the upper part of the stand.
 const {clientWidth:w,clientHeight:h}=world.layer('descent'),[z,x,y]=frameBasis(s),eye=lensCentre(s)
 const arm=[o.x-eye[0],o.y+.35*o.r-eye[1],o.z-eye[2]],along=n=>arm.reduce((t,v,i)=>t+v*n[i],0),f=filmScale(s,w,h)/along(z)
 const at={x:.5+along(x)*f/w,y:.5-along(y)*f/h}
 if(!(along(z)>0&&at.x>0&&at.x<1&&at.y>0&&at.y<1))throw Error('The sample stands outside the picture')
 await into(world,at)
}
// Hold on to a place of the picture and go down there.
async function into(world,at){
 await world.call('pick',{...at,action:'track'})
 const ladder=ladderOf(world.scene().inspect?.site)
 draw(world)
 if(ladder)glide(world,lookAt(ladder[0]))
 else if(world.scene().inspect)world.tell('Nobody has written down yet what this is made of')
}
let panel,shown,asked=false
function draw(world){
 const s=world.scene(),d=s.inspect,ladder=d?.base&&d.view!=='model'?ladderOf(d.site):null
 if(!ladder&&(d||!asked)){if(panel)panel.hidden=true;shown='';return}
 if(!panel){
   document.head.append(Object.assign(document.createElement('style'),{textContent:style}))
   panel=document.createElement('aside');panel.setAttribute('aria-label','What it is made of')
   world.layer('descent').append(panel)
   panel.onclick=e=>{
     const {to,visit:place}=e.target.closest('button')?.dataset??{}
     if(to)glide(world,+to)
     else if(place)visit(world,place).catch(error=>world.tell(error.message))
   }
 }
 panel.hidden=false
 if(!ladder){
   if(shown==='visits')return
   shown='visits'
   panel.innerHTML=`<p><b>Tap anything</b> to see what it is made of. Or begin with one of these.</p><div class="visits">${visits.map(([id,name,where])=>`<button type="button" data-visit="${id}">${name}<small>${where}</small></button>`).join('')}</div>`
   return
 }
 const now=d.field<=.05?stepAt(d.site,d.field):null,at=ladder.indexOf(now)
 // Between two pictures of a zoom the words seldom change.
 const key=d.site.id+'/'+at+'/'+(d.field<=2.5e-9)+waiting
 if(key===shown)return
 shown=key
 const row=rowOf(d.site),name=substances.find(m=>m.name===row)?.label??(row==='screen'?'Screen':d.name),next=ladder[at+1]
 const atoms=!now&&d.field<=2.5e-9,last=!next&&now
 panel.innerHTML=`<h3>${escape(String(name))}</h3><ol>${ladder.map((l,i)=>`<li><button type="button" data-to="${lookAt(l)}"${i===at?' aria-current="step"':''}>${escape(l.name)}</button></li>`).join('')}</ol>`+
   (waiting?'<p role="status"><b>The microscope is getting ready.</b> The first time this can take a few minutes.</p><small></small>':now?`<p><b>${escape(now.name)}.</b> ${escape(now.note)}</p><small><b>${sizeLabel(now)}</b> ${escape(now.size[1])}. ${basis[now.basis]}.</small>`
     :`<p>${atoms?'These are its atoms. Smaller things are inside them.':'Go closer. It does not end at the surface.'}</p><small></small>`)+
   (atoms?'':`<button type="button" class="next" data-to="${last?1e-9:lookAt(next??ladder[0])}">${last?'To the atoms':'Closer'}</button>`)
}
// What a sentence asks of the way down: a level by its name, the next one, the
// atoms, one of the visits, or whatever is in the middle of the picture. null when
// it is about something else.
export function wished(text,ladder,field){
 const said=' '+text.toLowerCase().replace(/[^a-z]+/g,' ')+' ',has=(...w)=>w.some(x=>said.includes(' '+x+' '))
 if(ladder){
   const known=l=>said.includes(' '+l.name.toLowerCase().replace(/^(a|an|the) /,'').replace(/[^a-z]+/g,' ')+' ')
   const named=ladder.find(known)
   if(named)return {to:lookAt(named),name:named.name}
   if(has('atoms','atom'))return {to:1e-9,name:'The atoms'}
   if(has('closer','deeper','magnify')){
     const next=ladder.find(l=>lookAt(l)<.8*field)
     return next?{to:lookAt(next),name:next.name}:{to:1e-9,name:'The atoms'}
   }
 }
 if(!has('microscope','magnify','atoms','cells'))return null
 const place=visits.find(([id,name])=>has(id,name.toLowerCase().replace(/^an? /,'')))
 return place?{visit:place[0],name:place[1]}:{middle:true}
}
export async function say(world,{text=''}){
 const d=world.scene().inspect,wish=wished(text,d?.base&&d.view!=='model'?ladderOf(d.site):null,d?.field)
 if(!wish)return
 if(wish.to){glide(world,wish.to);return 'On the way: '+wish.name+'.'}
 if(wish.visit)await visit(world,wish.visit)
 else if(!d)await into(world,{x:.5,y:.5})
 else return
 return wish.name?wish.name+', from close by.':'Closer to what is in the middle.'
}
// Always there, and only to be seen once somebody has come close to a thing.
export async function attach(world){
 await import('./ladder.js?v=21db25e10399')
 world.on('shown',()=>arrive(world));draw(world)
 // A link may have opened right at a surface.
 if(ladderOf(world.scene().inspect?.site))world.redraw()
}
// Turned on by hand, the next tap leads down.
export async function start(world){
 await import('./ladder.js?v=21db25e10399')
 const s=world.scene()
 if(s.inspect?.base&&ladderOf(s.inspect.site)){draw(world);const l=ladderOf(s.inspect.site);glide(world,lookAt(l[0]))}
 else{asked=true;draw(world)}
 const off=world.on('tap',({x,y,scene})=>{
   if(scene.inspect)return false
   const {clientWidth:w,clientHeight:h}=world.layer('descent')
   into(world,{x:x/w,y:y/h}).catch(error=>world.tell(error.message))
   return true
 })
 return ()=>{asked=false;off();stop();draw(world)}
}
