import {gateRatio,filmAspect,wholeFrame,formatLabel} from './gate.js?v=1f299a82ae99'
// Hold the camera. The gate's size and position are plain CSS, see
// viewfinder.css. This only names the mounted sensor and how the body is
// held, and tells the controls how much of the window the picture leaves.

// The narrowest margins that take the full control columns, a compact
// column, or just the tools. A compact column sets one control to a line, so
// it needs height. A phone on its side has none, and sets several to a line.
// A wide frame on an upright phone leaves bands instead.
const column=200,low=170,compact=94,tall=430,tools=43,band=120
export function marginFor(x,y,h){
 return x>=(h<tall?low:column)?'side':x>=compact&&h>=tall?'slim':y>=band?'stack':x>=tools?'rail':'none'
}
// A reading that runs while the camera moves. A node that comes or goes makes
// the browser match every :has() of the page again. Other words do not.
export function say(el,text){
 const node=el.firstChild
 if(!node)el.textContent=text
 else if(node.data!==text)node.data=text
}
// A label of several readings. A narrow column sets each on its own line.
export function readings(el,text){
 const parts=text.split(/(\s+·\s+)/)
 if(el.children.length!==parts.length)el.replaceChildren(...parts.map((_,i)=>document.createElement(i%2?'i':'b')))
 parts.forEach((part,i)=>say(el.children[i],part))
}
// In the calm view (dist/front.js) the world has the whole window. The sensor shows its frame when one photographs.
const calm=()=>{const root=document.documentElement.classList;return root.contains('calm')&&!root.contains('framing')}
export function viewfinder(view,picture,camera,fill){
 const gate=picture.parentElement,caption=view.querySelector('#formatSize')
 let tall=innerHeight>innerWidth,upright=tall,key,seen,size
 const held=()=>camera().upright??tall
 function fit(){
   const s=camera(),up=held(),[a,b]=gateRatio(s,up)
   // A turned body cannot fill the window. It shows its whole frame.
   const open=(fill()||calm())&&up===tall?up?'tall':'wide':''
   const next=[a,b,open].join()
   if(next===key)return
   key=next;upright=up
   view.style.setProperty('--gate-a',a)
   view.style.setProperty('--gate-b',b)
   if(open)view.dataset.fill=open
   else delete view.dataset.fill
   caption.textContent=formatLabel(s,up)
   measure()
 }
 // Runs after layout and before paint, so the controls never lag a resize.
 function measure(){
   const {offsetLeft:x,offsetTop:y,offsetWidth:w,offsetHeight:h}=gate
   const next=[x,y,w,h].join()
   if(next===seen||!w)return
   size={w:picture.clientWidth,h:picture.clientHeight}
   seen=next
   for(const [k,v] of Object.entries({x,y,w,h}))view.style.setProperty('--gate-'+k,v+'px')
   const margin=view.dataset.fill?'none':marginFor(x,y,h)
   view.dataset.margin=margin
   view.toggleAttribute('data-beside',margin==='side'||margin==='slim')
   view.toggleAttribute('data-tight',margin==='side'&&x<245)
 }
 new ResizeObserver(measure).observe(gate)
 addEventListener('resize',()=>{tall=innerHeight>innerWidth;fit();measure()})
 // Opening the full view or changing the frame moves the window's furniture.
 // Carry the picture from the old place to the new one instead of cutting.
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 let motion=[]
 function glide(change=()=>{}){
   const from=gate.getBoundingClientRect(),shape=key
   for(const m of motion.splice(0))m.cancel()
   change();fit()
   const to=gate.getBoundingClientRect()
   if(still.matches||!from.width||!to.width||!gate.animate)return
   const same=Math.abs(from.width*to.height-from.height*to.width)<=4*(to.width+to.height)
   // Another shape shows another part of the world. Let it open softly.
   const start=same?{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'}:
     {opacity:0}
   if(same&&shape===key&&Math.abs(from.left-to.left)+Math.abs(from.top-to.top)+Math.abs(from.width-to.width)<1)return
   motion=[...view.querySelectorAll('.gate')].map(el=>el.animate([start,{transform:'none',opacity:1}],
     {duration:same?260:180,easing:'cubic-bezier(.3,.7,.2,1)'}))
 }
 fit();measure()
 return {
   fit,glide,
   get upright(){return upright},
   get aspect(){return filmAspect(camera(),picture.clientWidth,picture.clientHeight)},
   // The recorded frame around the visible one, in the finder's pixels.
   get whole(){return wholeFrame(camera(),picture.clientWidth,picture.clientHeight)},
   // The same for the autofocus, which asks before every picture and between
   // two changes of the page. Reading the layout there would lay it out twice.
   get frame(){
     const {w,h}=size??{w:picture.clientWidth,h:picture.clientHeight}
     return {w,h,whole:wholeFrame(camera(),w,h)}
   },
   // Follow the window again once the body is held the way it is.
   turn(){
     const next=!held()
     return next===tall?undefined:next
   }
 }
}
