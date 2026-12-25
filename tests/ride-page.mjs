// Through the page as a hand goes: the sheet, a seat, a place to be taken to, the wheel and
// out again. The page here is only as much of one as the buttons need.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
// --- a page -----------------------------------------------------------------------
class Node{
 constructor(tag){Object.assign(this,{tag,kids:[],style:{},dataset:{},set:{},className:'',hidden:false,own:'',clientWidth:1200,clientHeight:800,offsetWidth:200,offsetHeight:90})
   const has=()=>this.className.split(' ').filter(Boolean),put=l=>{this.className=[...new Set(l)].join(' ')}
   this.classList={add:c=>put([...has(),c]),remove:c=>put(has().filter(x=>x!==c)),contains:c=>has().includes(c),toggle:(c,on=!has().includes(c))=>put(on?[...has(),c]:has().filter(x=>x!==c))}}
 set textContent(t){this.own=t;this.kids=[]}
 get textContent(){return this.own+this.kids.map(k=>k.textContent??k).join('')}
 set innerHTML(t){this.kids=[]}
 get firstChild(){return this.kids[0]}
 put(at,l){for(const k of l){k?.remove?.();if(k instanceof Node)k.parentNode=this}this.kids.splice(at,0,...l)}
 append(...l){this.put(this.kids.length,l)}
 prepend(...l){this.put(0,l)}
 insertBefore(k,next){k.remove();this.put(this.kids.indexOf(next),[k])}
 after(...l){this.parentNode.put(this.parentNode.kids.indexOf(this)+1,l)}
 remove(){const p=this.parentNode;if(p)p.kids.splice(p.kids.indexOf(this),1);this.parentNode=null}
 setAttribute(k,v){this.set[k]=v}
 removeAttribute(k){delete this.set[k]}
 addEventListener(){}
 removeEventListener(){}
 focus(){}
 getBoundingClientRect(){return {left:0,top:0,width:1200,height:800}}
 all(){return this.kids.filter(k=>k instanceof Node).flatMap(k=>[k,...k.all()])}
 // Only what the module asks for: tag, .class, #id, and what a class is not.
 querySelectorAll(q){const [,tag,id,on,off]=q.match(/^(\w*)(?:#(\w+))?(?:\.(\w+))?(?::not\(\.(\w+)\))?$/);return this.all().filter(k=>(!tag||k.tag===tag)&&(!id||k.id===id)&&(!on||k.classList.contains(on))&&!(off&&k.classList.contains(off)))}
 querySelector(q){return this.querySelectorAll(q)[0]??null}
 // A click brings its event along, as in every browser.
 click(){assert(!this.hidden,this.textContent+' cannot be seen');this.onclick?.({type:'click',target:this,preventDefault(){}})}
}
const page=new Node('html'),body=new Node('body'),head=new Node('head')
page.append(head,body)
globalThis.document=Object.assign(page,{body,head,createElement:t=>new Node(t)})
globalThis.window=globalThis
globalThis.addEventListener=globalThis.removeEventListener=()=>{}
// Reduced motion: no veil to wait for.
globalThis.matchMedia=q=>({matches:/reduce/.test(q),addEventListener(){}})
head.append(Object.assign(new Node('link'),{id:'rideStyle'}))
const {attach:map,street,buildCity}=await import('../dist/streets.js'),{attach,start}=await import('../dist/riding.js'),{tapeOf}=await import('../dist/driven.js')
map('paris',JSON.parse(read(new URL('../dist/locations/paris.json',import.meta.url))))
const s=Object.assign(street('paris','paris','2026-06-14',18.5),{time:8}),city=buildCity(s),layer=new Node('div'),heard={},told=[]
body.append(layer)
const world={scene:()=>s,city:()=>city,room:{city},layer:()=>layer,playing:()=>true,play(){},redraw(){},tell:t=>told.push(t),
 on:(what,f)=>{(heard[what]??=new Set()).add(f);return ()=>heard[what].delete(f)}}
const quiet=()=>new Promise(done=>setTimeout(done,75)),run=seconds=>{for(let i=0;i<seconds*15;i++){s.time+=1/15;for(const f of [...heard.step])f(s,1/15,1/15)}}
const one=q=>layer.querySelector(q)??assert.fail('there is no '+q),says=()=>one('.rideBar').textContent
const sit=async()=>{await start(world,undefined,()=>{});const b=one('.rideSheet').querySelectorAll('button').find(b=>/^(Taxi|Small car|City car)/.test(b.textContent));assert(b,'no car to get into');b.click();await quiet()}
// Near the ground a craft lands first and a car brakes, and somebody waits for that.
const out=async()=>{one('.rideOut').click();await quiet();for(let i=0;i<24&&s.riding;i++){run(.5);await quiet()}}
attach(world)
// 1. A seat, and the car goes on by itself.
await sit()
assert(s.riding?.actor,'nobody sits anywhere')
const from=[...s.target];run(2);assert(Math.hypot(s.target[0]-from[0],s.target[2]-from[2])>1,'it stands')
// 2. "Take me to": places to choose from, an answer where one looks, and off it goes.
one('.rideTo').click()
const menu=one('.rideMenu'),places=menu.querySelectorAll('button')
assert(places.length>=4,'no places to choose from')
menu.querySelector('input').value='Xyzzy';menu.onsubmit({preventDefault(){}})
assert.match(menu.querySelector('p').textContent,/no place of that name/);assert(!menu.querySelector('p').hidden)
const name=places[0].querySelector('span').textContent
places[0].click();await quiet()
assert(!layer.querySelector('.rideMenu'),'the list stays: '+menu.querySelector('p').textContent)
run(6)
assert(says().includes('To '+name),'nobody takes one to '+name+': '+says())
assert(tapeOf(s,s.riding.actor[0])?.open,'nobody drives')
// 3. Out: on one's feet, the car stands, nothing is left on the picture.
await out()
assert(!s.riding,'still inside');assert(!body.classList.contains('riding'))
assert(!layer.querySelector('.rideBar'),'the bar stays')
assert(!s.drives.some(t=>t.open),'a car drives without anybody')
// 4. The wheel.
await sit();one('.rideWheel').click();await quiet();run(1)
assert(tapeOf(s,s.riding.actor[0])?.open,'nobody is at the wheel');assert.match(says(),/Horn/)
await out();assert(!s.riding)
// 5. On foot, with somebody who knows the way.
const sheet=async()=>{await start(world,undefined,()=>{});return one('.rideSheet').querySelectorAll('button')}
;(await sheet()).find(b=>b.dataset.foot==='').click()
const near=one('.rideMenu').querySelectorAll('button')[0],there=near.querySelector('span').textContent,stood=[...s.target]
near.click();await quiet()
assert(!layer.querySelector('.rideMenu'),'the list stays: '+layer.querySelector('.rideMenu')?.querySelector('p').textContent)
run(6);assert(Math.hypot(s.target[0]-stood[0],s.target[2]-stood[2])>3,'nobody walks');assert(says().includes(there),says())
await out();assert(!s.riding,'still on the way')
// 6. Everything that flies: up, for a while, and out of it on the ground.
const crafts=(await sheet()).filter(b=>b.dataset.craft).map(b=>b.dataset.craft)
assert(crafts.length>=6)
for(const id of crafts){
 (await sheet()).find(b=>b.dataset.craft===id).click();await quiet()
 assert(s.riding,id+' does not start');run(4)
 assert([...s.target,s.yaw,s.pitch,s.lens].every(Number.isFinite),id+' is nowhere')
 if(process.env.SAY)console.log(id,s.target.map(v=>v.toFixed(1)).join(' '),says(),'|',told.at(-1))
 await out()
 assert(!s.riding,id+' cannot be left');assert(!layer.querySelector('.rideBar'),id+' leaves its bar')
}
console.log(`ride-page: a seat, to ${name}, out, the wheel, on foot to ${there}, ${crafts.length} ways to fly`)
process.exit(0)
