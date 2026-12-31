// A named, open shelter reached by gangways over water has a deck
// under it. Build the same rectangle for walking, boat clearance and
// drawing. A high roof on a bridge and an isolated boathouse stay open.
import {finish,letters} from './parts.js?v=a24778a34563'
import {inscription,signLabel} from './lettering.js?v=a24778a34563'
import {substanceId as id} from './substance.js?v=a24778a34563'

const {abs,min,max,cos,sin,PI}=Math
export function landingStages(lots,ways,wet,land){
 const list=[]
 if(!ways.length)return list
 for(const {plan,f,h,base} of lots){
   if(!f.open||f.use!=='roof'||!f.name||base>.3||h<3||h>4.8||f.roof!=='flat')continue
   const {x,z,area,error}=plan,w=max(plan.w,plan.l),l=min(plan.w,plan.l)
   if(w<3||w>16||l<1.3||l>5||error>.1*area||!wet(x,z)||land(x,z))continue
   let a=plan.a+(plan.l>plan.w?PI/2:0)
   const c=cos(a),d=sin(a)
   let shore=0,count=0
   for(const {p} of ways)for(let i=0;i<p.length;i+=2){
     const X=p[i]-x,Z=p[i+1]-z
     if(abs(X*c-Z*d)>w+.5||abs(X*d+Z*c)>l+.5)continue
     // Which way the shore end of this gangway lies.
     for(let j=0;j<p.length;j+=2)shore+=(p[j]-x)*d+(p[j+1]-z)*c
     count++
     break
   }
   if(!count)continue
   // Prefer the mapped quay if it is beside the stage.
   for(let r=l+.4;r<l+14;r+=.5){
     const u=x+d*r,v=z+c*r,X=x-d*r,Z=z-c*r
     const right=land(u,v)||!wet(u,v),left=land(X,Z)||!wet(X,Z)
     if(right!==left){shore=right?1:-1;break}
   }
   if(shore>0)a+=PI
   const label=signLabel(f.name),half=l-.05,span=w-.05
   // The ways cross the deck and meet at the boarding point.
   // Centre the opening in the rail there, with room on both sides.
   let gate=0,nearest=.36
   const C=cos(a),S=sin(a)
   for(const {p} of ways)for(let i=0;i<p.length;i+=2){
     const dx=p[i]-x,dz=p[i+1]-z,u=dx*C-dz*S,d=abs(dx*S+dz*C-half)
     if(d<nearest&&abs(u)<span*.45){gate=u;nearest=d}
   }
   const dock={x,z,w:span,l:half,a,h,label,c:C,s:S,gate}
   list.push({dock,half,p:[x-dock.c*span,z+dock.s*span,x+dock.c*span,z-dock.s*span],f:{}})
 }
 return list
}
export function onLanding(stages,x,z){
 for(const {dock:q} of stages){
   const u=x-q.x,v=z-q.z
   if(abs(u*q.c-v*q.s)<q.w+.1&&abs(u*q.s+v*q.c)<q.l+.1)return true
 }
 return false
}

// A route can run right up to the gate. Its planks need only reach
// the deck. Stop a diagonal board before a corner sticks out into the
// canal. Measure its projected half width perpendicular to the edge.
export function trimGangway(e,half,stages){
 for(const {dock:q} of stages){
   const u=e.dx*q.c-e.dz*q.s,v=e.dx*q.s+e.dz*q.c
   if(abs(v)<.1)continue
   const x=e.x+(v>0?e.l*e.dx:0)-q.x,z=e.z+(v>0?e.l*e.dz:0)-q.z
   if(abs(x*q.c-z*q.s-q.gate)>.45||abs(x*q.s+z*q.c-q.l)>.36)continue
   const cut=max(0,(x*q.s+z*q.c-q.l+half*abs(u)+.06)/abs(v))
   if(cut>0&&cut<e.l-.25){
     if(v<0){e.x+=e.dx*cut;e.z+=e.dz*cut}
     e.l-=cut
   }
 }
}

// A watertight pontoon up to the deck, rubber rubbing strakes and a
// continuous yellow fascia. Leave the whole shore side clear of the
// gangways. The boat side has a gap instead of a rail across the gate.
export function equipLanding(A,box,{x,z,w,l,a,h,label,c,s,gate=0},top,near,room,low=0,view){
 if(room<5)return 0
 const start=A.length,free=n=>A.length-start+n<=room
 const paint=colour=>finish(id('steel-painted'),colour)
 const metal=paint(0xebe8dc),navy=paint(0x243440),blue=paint(0x30567a)
 const band=paint(0xf3b719),black=finish(id('rubber'),0x202328)
 const part=(u,y,v,W,H,L,cover,form=7)=>{
   box(A,x+c*u+s*v,y,z-s*u+c*v,form,W,H,L,a,...cover)
 }
 const foot=min(low-.15,top-.48),deck=top-.1
 part(0,(foot+deck)/2,0,w-.05,(deck-foot)/2,l-.05,metal)
 part(0,top-.14,l,.095+w,.081,.095,black)
 part(0,h-.18,l+.077,w+.08,.18,.046,band)
 part(0,h+.018,0,w+.131,.019,l+.137,metal)
 part(0,h-.396,l+.064,w+.084,.036,.065,navy)
 if(near>100||!free(20))return A.length-start
 const gap=min(1.68,w*.38,w-.62-abs(gate))
 for(const k of [-1,1]){
   const length=w-gap-.3-k*gate
   part(k*(w+.056),h-.185,0,.059,.185,l+.126,band)
   part(k*(w+.047),h-.407,0,.073,.037,l+.13,navy)
   part(k*(w-.34),top+.53,l-.15,.054,.53,.055,navy)
   part(gate+k*gap,top+.52,l-.15,.046,.52,.046,navy,22)
   for(const y of [.45,1])part(gate+k*(gap+.5*length),top+y,l-.15,length*.5,.032,.035,metal)
   part(k*(w-.34),top+.96,0,.033,.032,l-.11,metal)
   part(k*(w-.34),top+.43,0,.025,.026,l-.11,metal)
   part(k*(w-.27),top-.085,l+.078,.092,.23,.092,black,22)
   part(k*(w-.8),h+.068,0,.075,.034,l+.06,navy)
 }
 // The far end of a 12 m pontoon can never be seen together with
 // the near end. Spend the letter strokes first on the larger face.
 const along=view?(view.x-x)*c-(view.z-z)*s:0,across=view?(view.x-x)*s+(view.z-z)*c:l+1
 const end=abs(along)>w,face=across>l
 const short=()=>{
   const k=along<0?-1:1,u=k*(w+.13)
   letters(A,box,label,{x:x+c*u,y:h-.185,z:z-s*u,yaw:a+k*PI/2,w:l-.19,h:.137,l:.01},navy)
 }
 const long=()=>letters(A,box,label,{x:x+s*(l+.138),y:h-.18,z:z+c*(l+.138),yaw:a,w:w*.72,h:.132,l:.01},navy)
 if(near<64&&label){
   const n=inscription(label).parts.length
   const first=end&&(!face||(abs(along)-w)*l>(across-l)*w)?short:long
   if((end||face)&&free(n))first()
   if(end&&face&&near<44&&free(n+20))(first===long?short:long)()
 }
 if(top-low>.7&&free(4)){
   // A dark, lower coat follows the waterline around the pontoon.
   const line=low+.22
   part(0,(foot+line)/2,0,w-.031,(line-foot)/2,l-.031,navy)
   part(0,line+.048,0,w-.038,.049,l-.038,blue)
   for(const k of [-1,1])part(k*w,top-.152,0,.072,.07,l,black)
 }
 if(near<=48&&free(14))for(const k of [-1,1]){
   // Blue guide piles, iron collars at the gate.
   const u=k*(w-.30),v=l-.30
   part(u,(h+low)*.5,v,.15,(h-low)*.5+.22,.15,blue,22)
   part(u,h+.24,v,.161,.042,.161,metal,22)
   for(const y of [top+.1,top+.27,h-.52])part(u,y,v,.162,.061,.162,navy,22)
   part(k*(w-.37),h-.475,0,.042,.112,l-.13,metal)
   part(gate+k*gap,top+.99,l-.15,.055,.062,.055,band,22)
 }
 if(near<=36&&free(15)){
   part(gate,top+.008,l-.12,gap,.009,.064,band)
   for(const k of [-1,1]){
     for(let j=1;j<=3;j++){
       const u=gate+k*(gap+j*(w-gap-.3-k*gate)/4)
       part(u,top+.5,l-.15,.019,.5,.019,metal)
     }
     for(const v of [-1,0,1])part(k*(w-.34),top+.485,v*l*.52,.033,.485,.032,metal)
     part(k*(w-.34),top+1,0,.05,.049,l-.125,blue)
   }
 }
 if(near<=34&&top-low>.7&&free(12))for(const k of [-1,1]){
   const y=(low+top)*.5
   for(const m of [-1,1]){
     const v=m*l*.67
     part(k*(w+.015),y,v,.112,(top-low)*.34,.122,black,22)
     part(k*(w+.015),y+.21,v,.122,.067,.132,navy,22)
     part(k*(w-.019),y+.049,v*.54,.052,(top-low)*.27,.031,paint(0xc6cbc8))
   }
 }
 return A.length-start
}
