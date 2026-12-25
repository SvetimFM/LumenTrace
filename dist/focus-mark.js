// The square in the finder that says what the lens is focused on. It
// belongs to the subject and goes with it. It shows after a tap, while the
// picture moves and as long as the focus control is open. A lens that is
// focused by hand has none.
const linger=900,held=1600
export function focusMark(el,{state,open,now=()=>performance.now()}){
 const label=el.querySelector('span')
 let locked=null,timer
 function draw(){
   clearTimeout(timer)
   const t=now(),{manual,moved}=state()
   if(locked&&t>=locked.until)locked=null
   const until=Math.max(moved+linger,locked?.until??0),shows=!manual&&(open()||t<until)
   // A macro has no focus point of its own. The mark stays where the finger
   // was until the picture moves.
   const at=shows&&(state(true).at??(locked&&moved<locked.since?locked.at:null))
   el.classList.toggle('off',!at)
   if(!at)return
   el.hidden=false
   // The style sheet knows the size of the gate. Moved like this the mark
   // needs no layout and no paint.
   el.style.translate=`calc(${at.x.toFixed(5)}*var(--gate-w)) calc(${at.y.toFixed(5)}*var(--gate-h))`
   el.classList.toggle('lock',!!locked)
   if(locked)label.textContent=locked.caption
   const next=locked?locked.until:open()?0:until
   if(next>t)timer=setTimeout(draw,next-t+5)
 }
 return {draw,
   lock(at,caption){locked={at,caption,since:now(),until:now()+held};draw()},
   hide(){locked=null;clearTimeout(timer);el.hidden=true;el.classList.add('off')}
 }
}
