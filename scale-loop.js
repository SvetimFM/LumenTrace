// A photographic match cut, explicitly outside the scientific zoom axis.
// Align a luminous site with the globe. Both pictures are native exposures.
export function orbitalMatch(matter,earth){
 const sample=document.createElement('canvas')
 sample.width=96;sample.height=64
 const ctx=sample.getContext('2d',{alpha:false})
 ctx.drawImage(matter,0,0,96,64)
 const light=ctx.getImageData(0,0,96,64).data
 let score=-1,cx=.5,cy=.5
 for(let y=8;y<56;y++)for(let x=12;x<84;x++){
   const i=4*(96*y+x)
   const lum=.3*light[i]+.6*light[i+1]+.1*light[i+2]
   const candidate=lum-25*Math.hypot(x/96-.5,y/64-.5)
   if(candidate>score){score=candidate;cx=(x+.5)/96;cy=(y+.5)/64}
 }
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
 return (out,t)=>{
   const {width:w,height:h}=out.canvas
   const p=ease(t),zoom=1+8*p*p
   out.save()
   if(t<1){
     const offsetX=.5+(cx-.5)*ease(t*2),offsetY=.5+(cy-.5)*ease(t*2)
     out.drawImage(matter,w*(.5-offsetX*zoom),h*(.5-offsetY*zoom),w*zoom,h*zoom)
   }
   if(t>.23){
     const s=.68+.32*p
     out.globalAlpha=ease((t-.23)/.59)
     out.fillStyle='#000'
     out.fillRect(0,0,w,h)
     out.globalCompositeOperation='lighter'
     out.drawImage(earth,w*(1-s)*.5,h*(1-s)*.5,w*s,h*s)
   }
   if(t>0&&t<1){
     const r=Math.min(w,h)*(.075+.43*p)
     const glow=out.createRadialGradient(w/2,h/2,0,w/2,h/2,r)
     glow.addColorStop(0,'#fff5d8');glow.addColorStop(.37,'#ffad75');glow.addColorStop(1,'#e75f2600')
     out.globalAlpha=.54*Math.sin(Math.PI*t)**3
     out.globalCompositeOperation='screen'
     out.fillStyle=glow;out.fillRect(0,0,w,h)
   }
   out.restore()
 }
}

// A temporary cover keeps the selected specimen on screen until the first
// globe rays are ready. It consumes no pointer input and never enters export.
export function enterOrbit(box,still){
 if(!still||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const cover=document.createElement('canvas')
 cover.width=still.width;cover.height=still.height
 cover.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8'
 const ctx=cover.getContext('2d',{alpha:false})
 ctx.drawImage(still,0,0)
 box.append(cover)
 const cleanup=()=>cover.remove()
 const timeout=setTimeout(cleanup,4500)
 return planet=>{
   if(!cover.isConnected)return
   clearTimeout(timeout)
   const draw=orbitalMatch(still,planet)
   let start
   function step(now){
     if(!cover.isConnected)return
     start??=now
     const t=(now-start)/870
     if(t>=1)return cleanup()
     draw(ctx,t)
     requestAnimationFrame(step)
   }
   requestAnimationFrame(step)
 }
}
