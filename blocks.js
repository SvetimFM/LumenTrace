// A footprint as a few upright boxes. They stand for a house that is too small
// in the picture for its true walls: an L is two boxes, a court is four. The
// same cuts as boxes() of optics/skyline.py, in the frame of the house.
import {loops,signed} from './facts.js?v=0e2865b371bb'
import {boundsOf} from './cells.js?v=0e2865b371bb'
const {abs,min,max,sqrt,round,cos,sin}=Math

function clip(r,axis,at,keep){
 const out=[]
 for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
   const a=keep*(r[j+axis]-at),b=keep*(r[i+axis]-at)
   if(a>=0!==b>=0){
     const t=a/(a-b),q=[r[j]+(r[i]-r[j])*t,r[j+1]+(r[i+1]-r[j+1])*t]
     q[axis]=at;out.push(...q)
   }
   if(b>=0)out.push(r[i],r[i+1])
 }
 return out.length>5?out:null
}
const full=([u,v,U,V])=>(U-u)*(V-v)
// Holes turn the other way, so their area counts against the outer ring.
const net=rings=>abs(rings.reduce((a,r)=>a+signed(r),0))
function split(rings,most,loss,out){
 const b=boundsOf(...rings),all=full(b),real=net(rings)
 if(real<3){out.error+=real;return}
 let best=null
 if(most>1&&all-real>max(loss,.06*all))for(const axis of [0,1]){
   const a=b[axis],l=b[axis+2]-a,stops=[...new Set(rings.flatMap(r=>r.filter((_,i)=>i%2===axis).map(v=>round(10*v)/10)))].filter(v=>v>a+.06*l&&v<a+.94*l).sort((p,q)=>p-q)
   for(let i=0;i<stops.length;i+=max(1,stops.length>>4)){
     const sides=[1,-1].map(k=>rings.map(r=>clip(r,axis,stops[i],k)).filter(Boolean)),sum=sides.reduce((s,q)=>s+(q.length?full(boundsOf(...q)):0),0)
     if(!best||sum<best.sum-1e-9)best={sum,sides}
   }
 }
 if(!best||best.sum>all-.25*loss){
   // One box with the area and the middle of what it stands for.
   const k=sqrt(max(.2,min(1,real/all)))
   out.push([(b[0]+b[2])/2,(b[1]+b[3])/2,(b[2]-b[0])/2*k,(b[3]-b[1])/2*k]);out.error+=all-real
   return
 }
 const [one,two]=best.sides,a=net(one),c=net(two),share=max(1,min(most-1,round(most*a/(a+c||1))))
 split(one,share,loss,out);split(two,most-share,loss,out)
}
// `plan` is the rectangle around the ring p. Returns plans like it, with what
// they still miss as `error`.
export function blocksOf(p,{a,area,w,l},most=4){
 const c=cos(a),s=sin(a),out=Object.assign([],{error:0})
 split(loops(p).map(r=>{const q=[];for(let i=0;i<r.length;i+=2)q.push(r[i]*c-r[i+1]*s,r[i]*s+r[i+1]*c);return q}),most,max(2,.03*area),out)
 if(!out.length)out.push([...middle(p,c,s),w,l])
 return Object.assign(out.map(([u,v,w,l])=>({x:c*u+s*v,z:c*v-s*u,w,l,a})),{error:out.error})
}
function middle(p,c,s){
 const q=[];for(let i=0;i<p.length;i+=2)q.push(p[i]*c-p[i+1]*s,p[i]*s+p[i+1]*c)
 const [u,v,U,V]=boundsOf(q)
 return [(u+U)/2,(v+V)/2]
}
