// What the hands of a visitor want: keys, a thumb on the glass or a gamepad, as one answer.
//   pedal   -1 (back) to 1, brake 0 to 1, steer -1 (left) to 1, up -1 to 1 for whatever flies
//   used    'keys', 'thumb' or 'pad': the last one that did something
const {abs,max,min,sign,hypot}=Math
const clamp=(v,a=-1,b=1)=>max(a,min(b,v))
const ways={w:'go',arrowup:'go',s:'back',arrowdown:'back',a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'stop',e:'up',q:'down',shift:'more'}
// So many pixels are all of it.
export const REACH=62
export function helm(pane,{looks=()=>{},says=()=>{}}={}){
 const down=new Set(),out={pedal:0,brake:0,steer:0,up:0,more:false,used:''},off=[]
 const on=(target,type,work,how)=>{target.addEventListener(type,work,how);off.push(()=>target.removeEventListener(type,work,how))}
 const typing=e=>/^(input|textarea|select)$/i.test(e.target?.tagName)||e.target?.isContentEditable
 on(window,'keydown',e=>{
   const way=ways[e.key.toLowerCase()]
   if(!way||e.ctrlKey||e.metaKey||e.altKey||typing(e))return
   down.add(way);out.used='keys'
   if(way!=='more')e.preventDefault()
 },true)
 on(window,'keyup',e=>{const way=ways[e.key.toLowerCase()];if(way)down.delete(way)},true)
 const none=()=>{down.clear();thumb=null;looking=null}
 on(window,'blur',none)
 on(document,'visibilitychange',none)
 // The first finger has the wheel: it begins wherever it comes down. A second one and the
 // mouse look around.
 let thumb=null,looking=null,then=0
 on(pane,'pointerdown',e=>{
   pane.setPointerCapture?.(e.pointerId)
   if(e.pointerType==='touch'&&!thumb){thumb={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0};out.used='thumb';says(thumb);return}
   if(looking)return
   looking={id:e.pointerId,x:e.clientX,y:e.clientY}
   if(e.timeStamp-then<320)looks(null)
   then=e.timeStamp
 })
 on(pane,'pointermove',e=>{
   if(e.pointerId===thumb?.id){
     const x=e.clientX-thumb.x,y=e.clientY-thumb.y,l=hypot(x,y)
     // Who pulls further takes the middle along, so that the way back is short.
     if(l>REACH*1.25){const k=1-REACH*1.25/l;thumb.x+=x*k;thumb.y+=y*k}
     thumb.u=clamp((e.clientX-thumb.x)/REACH);thumb.v=clamp((thumb.y-e.clientY)/REACH);says(thumb)
   }else if(e.pointerId===looking?.id){looks(e.clientX-looking.x,e.clientY-looking.y);looking.x=e.clientX;looking.y=e.clientY}
 })
 const up=e=>{if(e.pointerId===thumb?.id){thumb=null;says(null)}else if(e.pointerId===looking?.id)looking=null}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])on(pane,type,up)
 // A little around the middle is nothing, and the rest is finer near it.
 const fine=(v,dead=.12)=>abs(v)<dead?0:sign(v)*((abs(v)-dead)/(1-dead))**1.5
 let held=[]
 function pad(){
   const p=[...navigator.getGamepads?.()??[]].find(p=>p?.connected&&p.mapping==='standard')
   if(!p)return null
   const b=i=>p.buttons[i]?.value??0,was=held
   held=p.buttons.map(q=>q.pressed)
   return {steer:fine(p.axes[0]??0),lift:-fine(p.axes[1]??0),x:fine(p.axes[2]??0),y:fine(p.axes[3]??0),go:b(7),slow:b(6),stop:b(0),pressed:i=>held[i]&&!was[i]}
 }
 // The answer of this moment. forward: how fast it rolls, for the pedal that brakes first
 // and goes back after that.
 function read(forward=0){
   const h=w=>down.has(w)?1:0,p=pad()
   out.pedal=h('go')-h('back');out.steer=h('right')-h('left');out.brake=h('stop');out.up=h('up')-h('down');out.more=!!h('more')
   if(thumb){out.steer=fine(thumb.u,.08);out.pedal=fine(thumb.v,.1);out.up=out.pedal}
   out.pressed=null
   if(p){
     if(p.steer||p.lift||p.go||p.slow||p.stop||held.some(Boolean))out.used='pad'
     if(out.used==='pad'){out.steer=p.steer;out.pedal=p.go-p.slow;out.brake=p.stop;out.up=p.lift;out.pressed=p.pressed;if(p.x||p.y)looks(-7*p.x,-5*p.y)}
   }
   if(out.pedal<0&&forward>.4){out.brake=max(out.brake,-out.pedal);out.pedal=0}
   return out
 }
 return {read,thumb:()=>thumb,end(){for(const f of off)f()}}
}
