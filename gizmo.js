import {frameBasis,propFloor} from './stage.js?v=e4181a4310c5'
import {filmScale,clamp} from './world.js?v=e4181a4310c5'

const keys=['x','y','z'],colors=['#ff7065','#76ed99','#66baff']
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

// Project a world-space translation at the selected centre. Use the
// perspective derivative, including off-centre foreshortening. When looking
// along an axis, give its handle a separate diagonal track for depth.
export function handles(s,o,w,h){
 if(!o||!w||!h)return []
 const [f,r,u]=frameBasis(s),p=keys.map((k,i)=>o[k]-s.target[i])
 const z=s.distance+dot(f,p)
 if(z<.02)return []
 const F=filmScale(s,w,h),a=dot(r,p)/z,b=dot(u,p)/z
 const x=w/2+F*a,y=h/2-F*b
 if(x<0||x>w||y<0||y>h)return []
 const length=clamp(Math.min(w,h)*.19,54,84)
 const result=[]
 const axes=keys.map((key,i)=>{
   const dx=r[i]-a*f[i],dy=b*f[i]-u[i]
   return {key,i,angle:Math.atan2(dy,dx),scale:Math.hypot(dx,dy)}
 })
 for(const axis of axes.sort((a,b)=>b.scale-a.scale)){
   const {i,key,scale}=axis
   const start=scale<.16?Math.PI*.73:axis.angle
   // Prefer a visible endpoint. Keep the sign of the drag explicit if the
   // positive end would be clipped at the edge of the viewfinder.
   let best
   for(const sign of [1,-1])for(const offset of [0,1,-1,2,-2,3,-3,4,-4]){
     const angle=start+offset*.61+(sign<0?Math.PI:0)
     const dx=Math.cos(angle),dy=Math.sin(angle)
     const X=x+dx*length,Y=y+dy*length
     if(result.some(t=>Math.hypot(t.X-X,t.Y-Y)<31))continue
     const cost=Math.abs(offset)+(sign<0?1.5:0)+
       (X<16||X>w-16||Y<16||Y>h-16?10:0)
     if(!best||cost<best.cost)best={cost,x,y,X,Y,dx,dy,sign,key,color:colors[i],
       units:sign*z/(F*Math.max(.4,scale)),depth:z,forward:f[i]}
   }
   if(best)result.push(best)
 }
 return result
}
export function hitHandle(axes,p){
 let hit=null,nearest=15
 for(const t of axes){
   const dx=p.x-t.x,dy=p.y-t.y
   const along=clamp(dx*t.dx+dy*t.dy,27,Math.hypot(t.X-t.x,t.Y-t.y))
   const distance=Math.hypot(dx-along*t.dx,dy-along*t.dy)
   if(distance<nearest){nearest=distance;hit=t}
 }
 return hit
}
export function translate(s,o,base,t,dx,dy){
 const {key,units,depth,forward}=t
 const delta=(dx*t.dx+dy*t.dy)*units
 const bounds=s.type===6?(key==='y'?[propFloor(s,o),500]:[-500,500]):
   {x:[-1.6,1.6],y:[-.17,1.55],z:[-1.4,1.4]}[key]
 const safe=depth+delta*forward<.02?(.02-depth)/forward:delta
 o[key]=clamp(base[key]+safe,...bounds)
 if(s.type===6&&key!=='y')o.y=Math.max(base.y,propFloor(s,o))
}

export function gizmo(canvas){
 canvas.insertAdjacentHTML('afterend','<svg id="axes" aria-hidden="true"></svg>')
 const svg=document.getElementById('axes')
 let axes=[]
 return {
   hide(){axes=[];svg.style.display='none'},
   hit:p=>hitHandle(axes,p),
   draw(s,o,active){
     axes=handles(s,o,canvas.clientWidth,canvas.clientHeight)
     if(!axes.length)return this.hide()
     svg.style.display='block'
     svg.innerHTML=axes.map(({key,x,y,X,Y,sign,color})=>
       `<g data-axis="${key}" opacity="${!active||active===key?1:.55}">
         <path d="M${x} ${y} L${X} ${Y}" stroke="${color}" stroke-width="3"/>
         <circle cx="${X}" cy="${Y}" r="13" fill="${color}"/>
         <text x="${X}" y="${Y+4}" text-anchor="middle">${sign<0?'−':''}${key.toUpperCase()}</text>
       </g>`).join('')+`<circle cx="${axes[0].x}" cy="${axes[0].y}" r="5" fill="#fff"/>`
   }
 }
}
