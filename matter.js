import {lotSeed} from './architecture.js?v=71b3b94dfedf'
export const samples=['Cell walls','Woven threads','Mineral strata','Thin film']
export function surface(scene,hit){
 const [id,,x,y,z,t,nx,ny,nz]=hit
 let mode=scene.type===10||t===14||t===15?1:scene.type===7||scene.type===8||t===9?0:scene.type===6&&![1,4,10,11].includes(t)?2:3
 if(id>=0&&scene.objects[id]?.material==='Gold')mode=2
 const seed=lotSeed(scene.seed,Math.round(x*100),Math.round(z*100),Math.round(y*100))
 return {mode,seed,x:0n,y:0n,bits:48,z:0,angle:Math.round(Math.atan2(nz||0,nx||1)*180/Math.PI+180)%360}
}
// At a deep zoom, retain the exact high bits and convert only a local
// neighbourhood to floats. The camera can cross the usual 2^53 wall.
const fixed=(n,e)=>BigInt(Math.round(n*2**(33+e-Math.floor(e))))<<BigInt(Math.floor(e)-33)
export function move(m,dz,u=0,v=0,dx=0,dy=0){
 const z=Math.max(0,m.z+dz),bits=Math.max(m.bits,Math.ceil(z)+48)
 const shift=BigInt(bits-m.bits)
 for(const [k,p,d] of [['x',u,dx],['y',v,dy]]){
   m[k]=(m[k]<<shift)+fixed(p-d,bits-m.z)-fixed(p,bits-z)
 }
 m.z=z;m.bits=bits
}
export function layers(m){
 const u=new Float32Array(19),band=Math.floor(m.z/2),t=m.z/2-band,fade=t*t*(3-2*t)
 for(let i=0;i<3;i++){
   const n=band+i,e=n*2,local=k=>{
     const b=BigInt(m.bits-e)
     return Number(BigInt.asIntN(Number(b)+6,m[k])>>(b-32n))/2**32
   }
   u.set([local('x')*7,local('y')*7,7*2**(e-m.z),[.78*(1-fade),.22+.56*fade,.22*fade][i],lotSeed(m.seed,n,0)/4294967296],5*i)
 }
 const a=m.angle*Math.PI/180
 u.set([m.mode,Math.cos(a),Math.sin(a),m.seed/4294967296],15)
 return u
}
export const zoomLabel=z=>z<15?(2**z).toFixed(z<4?2:0)+'×':'2^'+z.toFixed(2)+'×'
export function microscope(m,module,save,journey){
 const box=document.createElement('dialog')
 box.id='matter'
 box.innerHTML=`<canvas aria-label="Procedural material study" tabindex="0"></canvas>
 <header><div><strong>Under the lens</strong><small>Artistic reconstruction · relative zoom</small></div><button id="beyond" hidden></button><button class="secondary" id="exitLayer">Return</button></header>
 <div class="microDock">
 <div><select aria-label="Microstructure">${samples.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select><label>Light <input type="range" min="0" max="360" aria-label="Light direction" value="${m.angle}"></label></div>
 <div><button aria-label="Zoom out">−</button><output></output><button aria-label="Zoom in">+</button><button class="primary" id="exposeLayer">Capture</button></div>
 </div><div class="microNote">Scroll or pinch to magnify · Drag to explore</div>`
 document.body.append(box);box.showModal()
 const $=s=>box.querySelector(s),c=$('canvas'),worker=new Worker('./matter-worker.js?v=71b3b94dfedf',{type:'module'}),ctx=c.getContext('2d')
 $('select').value=m.mode
 let gpu=false,busy=false,next=0,timer,first=true,record=false,alive=true,job
 const label=$('.microNote')
 const note=text=>{label.hidden=false;label.textContent=text;clearTimeout(timer);timer=setTimeout(()=>label.hidden=true,2800)}
 note(label.textContent)
 function draw(level=1){
   if(!alive)return
   next=Math.max(level,next)
   if(busy)return
   busy=true
   requestAnimationFrame(()=>{
     if(!alive)return
     const quality=next;next=0
     const side=quality===3?1920:quality===2?(gpu?1600:880):(gpu?940:344),factor=side/Math.max(c.clientWidth,c.clientHeight,1)
     const w=Math.max(1,Math.round(c.clientWidth*factor)),h=Math.max(1,Math.round(c.clientHeight*factor))
     job={w,h,quality}
     worker.postMessage({w,h,data:layers(m),module:first?module:null});first=false
   })
 }
 worker.onmessage=async({data})=>{
   if(data.error){note('Could not render this surface');busy=record=false;return}
   const {w,h,quality}=job
   gpu=!!data.bitmap;c.width=w;c.height=h
   if(gpu){ctx.drawImage(data.bitmap,0,0);data.bitmap.close()}
   else ctx.putImageData(new ImageData(data.pixels,w,h),0,0)
   if(quality===3){
     const stored=await save(c.toDataURL('image/jpeg',.955),structuredClone(m))
     note(stored?'Saved to Gallery':'Saved for this session')
     record=false;$('#exposeLayer').textContent='Capture'
   }
   busy=false;if(next)draw(next)
 }
 let settle
 function refresh(dz=0,x=0,y=0,dx=0,dy=0){
   if(record)return
   move(m,dz,x,y,dx,dy);$('output').textContent=zoomLabel(m.z)
   draw(1);clearTimeout(settle);settle=setTimeout(()=>draw(2),165)
 }
 const pts=new Map()
 const pos=e=>{
   const r=c.getBoundingClientRect(),d=Math.max(r.width,r.height)
   return [(e.clientX-r.left-r.width*.5)/d,(e.clientY-r.top-r.height*.5)/d]
 }
 const span=()=>{const [a,b]=pts.values();return Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const center=()=>{const [a,b=a]=pts.values();return [(a[0]+b[0])*.5,(a[1]+b[1])*.5]}
 c.onpointerdown=e=>{if(pts.size>1)return;c.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e))}
 c.onpointermove=e=>{
   if(!pts.has(e.pointerId))return
   const a=center(),dist=pts.size===2?span():1
   pts.set(e.pointerId,pos(e));const b=center()
   refresh(pts.size===2?Math.log2(span()/dist):0,b[0],b[1],b[0]-a[0],b[1]-a[1])
 }
 c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>pts.delete(e.pointerId)
 c.onwheel=e=>{e.preventDefault();refresh(Math.max(-1,Math.min(1,-e.deltaY*(e.deltaMode?.06:.003))),...pos(e))}
 c.ondblclick=e=>refresh(1,...pos(e))
 $('[aria-label="Zoom in"]').onclick=()=>refresh(1)
 $('[aria-label="Zoom out"]').onclick=()=>refresh(-1)
 $('select').onchange=e=>{if(!record){m.mode=+e.target.value;destination();refresh()}}
 $('input').oninput=e=>{if(!record){m.angle=+e.target.value;refresh()}}
 const destination=()=>{
   if(!journey)return
   const b=$('#beyond'),dest=journey()
   b.hidden=false;b.textContent=dest.title+' ↗'
   b.onclick=()=>{if(!record){box.close();dest.enter()}}
 }
 destination()
 $('#exitLayer').onclick=()=>box.close()
 $('#exposeLayer').onclick=()=>{if(record)return;record=true;clearTimeout(settle);$('#exposeLayer').textContent='Exposing…';draw(3)}
 box.onkeydown=e=>{e.stopPropagation();if(e.key==='+'||e.key==='=')refresh(1);if(e.key==='-')refresh(-1)}
 const resize=new ResizeObserver(()=>refresh());resize.observe(c)
 box.onclose=()=>{alive=false;resize.disconnect();worker.terminate();clearTimeout(timer);clearTimeout(settle);box.remove()}
 refresh();c.focus()
}
