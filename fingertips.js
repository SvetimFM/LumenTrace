// Close hands. A single surface from the forearm to the five fingertips.
// Work along the hand (y), across towards the thumb (x) and out of the
// palm (p). A grip changes the shape in this frame. The pose solver then
// carries the frame with the rest of the body.
import {packColour,packNormal,skinFacet} from './skin-words.js?v=a24778a34563'
import {bones,frames,gripOf} from './people.js?v=a24778a34563'
const {abs,max,min,sin,cos,PI,sqrt,hypot,round}=Math
const TAU=2*PI
const sat=x=>min(1,max(0,x))
const blend=(a,b,t)=>a+(b-a)*t
const ramp=x=>sat(x)**2*(3-2*sat(x))
const colour=k=>[(k-1>>16&255)**2/65025,(k-1>>8&255)**2/65025,(k-1&255)**2/65025]
const address=(u,v)=>2048+round(u*8192)+4096*(2048+round(v*8192))
let palm=-1
const last=new WeakMap()

// The corners along a seam may name either edge of the same chart.
// The position and normal remain common to all incident triangles.
function build(kit,j,hold){
 const {b,look,hand}=kit
 const cup=hold===4,flat=hold===2,m=j?-1:1
 const w=.5*b.palm,h=cup?.183:b.hand,k=min(b.stature/1.75,w/.042)
 const [r,g,l]=colour(look.skin)
 function pigment(inner=0,blush=0,light=1,nail=0){
   return packColour(
     light*(r*(1+.18*inner+.125*blush)+.046*inner+.069*nail),
     light*(g*(1+.26*inner-.072*blush)+.026*inner+.041*nail),
     light*(l*(1+.26*inner-.025*blush)+.021*inner+.037*nail))
 }
 const points=[],tones=[],cells=[],anchors=[]
 let joint=1+hand.indexOf(8*j+1)
 function pt(x,y,p,tone){
   if(cup){
     const a=y-.087,b=p-.052,L=hypot(a,b)
     const fit=.0336+.0065*sat((x+.043)/.11)
     if(L<fit){y=.087+a*fit/L;p=.052+b*fit/L}
   }
   const index=tones.length
   points.push(m*(flat?x:p),-y,flat?-p:x)
   tones.push(tone)
   return index
 }
 // Every band has a local two-dimensional description. The joints are
 // the same as on the coarser hand, independent of drawing order.
 const face=(a,b,c,u,v,U,V,x,z)=>{
   cells.push(a,b,c)
   anchors.push(joint,address(u,v),address(U,V),address(x,z))
 }
 function join(A,B,r,s,span,omit=false,inside=false){
   const n=A.length
   for(let i=0;i<n;i++){
     if(inside&&i>=2&&i<half)continue
     if(omit&&(i<2||i>=n-2))continue
     const z=(i+1)%n,u=(i/n-.5)*span,v=((i+1)/n-.5)*span
     face(A[i],B[i],B[z],u,r,u,s,v,s)
     face(A[i],B[z],A[z],u,r,v,s,v,r)
   }
 }
 function close(A,tip,r,s,span,base=false){
   for(let i=0;i<A.length;i++){
     const u=(i/A.length-.5)*span,v=((i+1)/A.length-.5)*span,q=(i+1)%A.length
     if(base)face(A[i],A[q],tip,u,r,v,r,(u+v)/2,s)
     else face(A[q],A[i],tip,v,r,u,r,(u+v)/2,s)
   }
 }
 // A cup has a measured rim and taper. Approach the wall tangentially,
 // then flex the joints around its circumference.
 function bend(x,y,p,tone){
   if(cup){
     const f=ramp((y-.031)/.050),rad=.0465+.0016*k+.053*x
     const a=(y-.087)/rad
     return pt(x,blend(y,.087+(rad-p)*sin(a),f),blend(p,.052-(rad-p)*cos(a),f),tone)
   }
   return pt(x,y,p,tone)
 }
 // The wrist opens into the two palm pads. On the dorsum the four
 // metacarpals rise separately on the way to the knuckles.
 const bands=[
   [-.117,.665,.0205],[-.01,.707,.019],[.086,.748,.0179],
   [.19,.835,.019],[.324,.936,.0177],[.412,1,.016],
   [.493,.999,.0138],[.537,.974,.0106]
 ]
 const N=26,half=N/2,span=.212
 const body=[],crease=!cup
 const section=(i,t)=>blend(cos(PI*i/half),i===0?1:i===half?-1:(.5-i/half)*2.16,ramp(t/.49))
 function padAt(u,at,wide,deep,back,fold=0){
   const edge=ramp((at-.23)/.30),pad=1-.63*u*u
   const e=blend(sqrt(max(0,1-u*u)),abs(u)>=1?0:(.99-.23*abs(u)),edge)
   const arch=(.19*max(u,0)+.10*u*u)*ramp(at/.25)
   const valley=(1-cos(8*PI*(.5*u+.625)))*.5
   const knots=ramp((at-.31)/.18)
   const x=w*(wide*u-.034*(1-edge)),y=h*(at-.068*edge*max(0,-u)**2-.014*edge*u*u)
   let p=k*deep*(arch+(back?-1:1)*e*(1+(!back?.22*abs(u)*pad-.08*pad:.03)
     -.17*knots*valley))
   if(!back)p+=.0042*k*max(0,u)*e*(1-abs(at-.22)*3)
   const blush=knots*(1-.72*valley)*e+.095*fold
   const shade=1-(at===.412?.075:0)*e*(back?.16:1)-.065*knots*valley
   return bend(x,y,p-.00059*k*fold,pigment(back?0:.9*e,blush,shade*(1-.26*fold)))
 }
 for(const [a,[at,wide,deep]] of bands.entries()){
   const row=[]
   for(let i=0;i<N;i++){
     if(crease&&a>2&&a<6&&i>2&&i<half){row.push(-1);continue}
     const back=i>half
     row.push(padAt(section(back?N-i:i,at),at,wide,deep,back))
   }
   if(a)join(body[a-1],row,.19*bands[a-1][0],.19*at,span,a===3||a===4,crease&&a>2&&a<=6)
   else close(row,pt(0,-.132*h,0,pigment()),-.117*.19,-.133*.19,span,true)
   body.push(row)
 }
 // Recut the inside of the hand from the wrist to the knuckles.
 // Two transverse folds curl toward the index finger. The third
 // follows the pad at the root of the thumb. The same seam vertices
 // belong to the thumb and the back of the hand.
 if(crease){
   const drift=.009*sin(TAU*look.seed+j*.43)
   const columns=[]
   for(let i=2;i<=half;i++){
     const col=[]
     // Keep one chart column as the palm opens and closes. Follow
     // its tissue, including at the seam with the base of the thumb.
     const add=(id,t)=>col.push([id,span*(i/N-.5),.19*t])
     const include=a=>add(body[a][i],bands[a][0])
     include(2)
     if(i===2||i===half){
       include(3);include(4);include(5)
     }else{
       const v=section(i,.34)
       const A=.276+.057*v+.017*v*v+drift*(1-v*v)
       const B=.398+.034*v-.009*cos(4*v)+drift*v
       const spread=flat?1:.87
       const s=.01*spread
       const steps=[.146,.202,A-s,A,A+s,.5*(A+B),B-s,B,B+s,.466]
       for(let r=0;r<steps.length;r++){
         const t=steps[r]
         let index=2
         while(t>bands[index][0])index++
         const [ta,wa,da]=bands[index-1],[tb,wb,db]=bands[index]
         const f=(t-ta)/(tb-ta)
         const centre=.088+.34*((t-.154)/.18)**2
         const weight=ramp((t-.086)/.063)*ramp((.409-t)/.093)
         const a=section(2,t),b=section(half,t)
         const axis=min(a-.19,centre)
         const goal=i<5?blend(a,axis+.068,(i-2)*.5):i===5?axis:blend(axis-.068,b,(i-6)/(half-6))
         const u=blend(section(i,t),goal,weight)
         const hollow=i===5?.89*weight*ramp((.341-t)/.047):0
         const low=r===3?ramp((v+.79)/.4)*ramp((.72-v)/.32):0
         const high=r===7?ramp((v+1)/.37)*ramp((.54-v)/.37):0
         const fold=max(hollow,low,high)/spread
         add(padAt(u,t,blend(wa,wb,f),blend(da,db,f),false,fold),t)
       }
     }
     include(6)
     columns.push(col)
   }
   const stitch=([a,u,v],[b,x,y],[c,r,s])=>face(a,b,c,u,v,x,y,r,s)
   for(let i=1;i<columns.length;i++){
     const A=columns[i-1],B=columns[i]
     let a=0,b=0
     if(A.length===B.length){
       for(let r=1;r<A.length;r++){
         stitch(A[r-1],A[r],B[r])
         stitch(A[r-1],B[r],B[r-1])
       }
       continue
     }
     while(a<A.length-1||b<B.length-1){
       const p=A[a],q=B[b]
       if(b===B.length-1||a<A.length-1&&A[a+1][2]<=B[b+1][2])stitch(p,A[++a],q)
       else stitch(p,B[++b],q)
     }
   }
 }
 // Three webs shared by adjacent fingers. Each side starts on the same
 // edge as the palm. The interdigital points belong to both digits.
 const rim=body.at(-1),roots=[]
 const xOf=i=>w*(.729-.486*i),yOf=i=>h*(.55+[0,.01,-.01,-.061][i])
 for(let i=0;i<4;i++){
   const f=3*i+1
   let a=0
   if(i){
     a=roots[i-1][4]
     face(rim[f-1],a,rim[f],.212*((f-1)/N-.5),.537*.19,.212*((f-.5)/N-.5),.55*.19,.212*(f/N-.5),.537*.19)
     face(rim[N-f],a,rim[N-f+1],.212*(.5-f/N),.537*.19,.212*(.5-(f-.5)/N),.55*.19,.212*(.5-(f-1)/N),.537*.19)
   }
   const z=i===3?rim[half]:bend(.5*(xOf(i)+xOf(i+1)),.5*(yOf(i)+yOf(i+1))+.017*h,.002*k,pigment(.35,.2,.77))
   roots.push([i?a:rim[0],rim[f],rim[f+1],rim[f+2],z,rim[N-f-2],rim[N-f-1],rim[N-f]])
 }
 // A widening at each knuckle, a flexion line across the palm side and
 // the flatter nail bed on the last phalanx.
 const digits=[[.101,1.03],[.334,.91],[.432,.989],[.493,.884],[.646,.833],[.711,.899],[.772,.817],[.896,.777],[.964,.585]]
 for(let i=0;i<4;i++){
   joint=1+hand.indexOf(8*j+3+i)
   let last=roots[i],prev=0
   const length=h*[.418,.447,.428,.353][i]
   const base=min(.238*w,.0105*k)*[.992,1,.946,.846][i]
   const splay=(cup?.012:flat?.090:.039)*[1,.27,-.28,-1.25][i]
   const curl=cup?0:flat?.026+.012*i:.13+.091*i
   const at=t=>{
     const a=curl*t*(.3+1.55*t)
     const x=xOf(i)+length*splay*t
     const y=yOf(i)+length*t*(1-.15*a*a)
     const p=k*[.003,.001,.001,.003][i]+length*t*.49*a
     return [x,y,p,a]
   }
   for(const [t,width] of digits){
     const [x,y,p,a]=at(t),row=[]
     for(let n=0;n<8;n++){
       const v=sin(n*PI/4),u=cos(n*PI/4),inner=max(v,0),back=max(-v,0)
       const nail=t>.74&&t<.944&&back>.62?1:0
       const joint=t===.432||t===.711,fold=t===.493||t===.772
       const radius=base*width,dp=radius*(v*(.94+.14*inner)-.026+.064*nail*back)
       const tone=pigment(inner,.16+.66*joint+.46*(t>.85),1-.145*fold*inner-.04*fold*back,nail)
       row.push(bend(x+radius*u,y-dp*sin(a),p+dp*cos(a),tone))
     }
     join(last,row,prev,t*.09,.063);last=row;prev=t*.09
   }
   const [x,y,p]=at(1)
   close(last,bend(x,y,p,pigment(.44,.56)),prev,.09,.063)
 }
 // An opening in the thenar pad, continuous with the base of the thumb.
 // Parallel transport the section from the outward normal at the root.
 joint=1+hand.indexOf(8*j+7)
 const A=body[2],B=body[3],C=body[4]
 let R=[C[N-2],B[N-2],A[N-2],A[N-1],A[0],A[1],A[2],B[2],C[2],C[1],C[0],C[N-1]]
 const thumb=(cup?[
    [.964,.208,.014,1.25],[1.011,.209,.024,1.17],
    [1.036,.214,.035,1.07],[1.043,.192,.047,1.12],
    [1.036,.201,.059,.93],[1.022,.222,.072,.995],
    [.993,.254,.083,.91],[.968,.276,.088,.63],[.94,.299,.091,0]
 ]:[
    [.976,.224,.007,1.31],[1.128,.262,.010,1.22],
    [1.242,.310,.012,1.15],[1.316,.359,.013,1.18],
    [1.41,.432,.016,.956],[1.462,.478,.017,1.05],
    [1.491,.537,.018,.923],[1.49,.575,.019,.873],
    [1.485,.597,.020,.607],[1.476,.611,.020,0]
 ]).map(([x,y,p,r])=>[x*w,y*h,p*k,r*k*.0113])
 thumb.unshift([w*.71,h*.207,.004*k,0])
 for(let i=1;i<thumb.length;i++){
   const [x,y,p,r]=thumb[i],v=.116*(i-1)/(thumb.length-1),V=.116*i/(thumb.length-1)
   if(!r){close(R,pt(x,y,p,pigment(.5,.66)),v,V,.093);break}
   const row=[],a=thumb[i-1],b=thumb[i+1]
   let X=b[0]-a[0],Y=b[1]-a[1],P=b[2]-a[2]
   const d=hypot(X,Y,P)
   X/=d;Y/=d;P/=d
   for(let n=0;n<12;n++){
     const angle=(n+2)*PI/6,u=cos(angle),z=-sin(angle)
     const D=u*Y+z*P
     const nail=i>thumb.length-4&&z<-.47?1:0
     const tone=pigment(.68*max(0,z),.44,i===4||i===6?.96:1,nail)
     row.push(pt(x-r*D,y+r*(u-Y*D/(1+X)),p+r*(z-P*D/(1+X)),tone))
   }
   join(R,row,v,V,.093);R=row
 }
 const normals=new Float64Array(points.length)
 for(let i=0;i<cells.length;i+=3){
   if(j){const b=cells[i+1];cells[i+1]=cells[i+2];cells[i+2]=b
      const p=4*(i/3)+2,q=anchors[p];anchors[p]=anchors[p+1];anchors[p+1]=q}
   const a=3*cells[i],b=3*cells[i+1],c=3*cells[i+2]
   const x=points[b]-points[a],y=points[b+1]-points[a+1],z=points[b+2]-points[a+2]
   const u=points[c]-points[a],v=points[c+1]-points[a+1],w=points[c+2]-points[a+2]
   const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u,s=1/(sqrt(X*X+Y*Y+Z*Z)||1)
   for(let t=0;t<3;t++){
     const k=3*cells[i+t]
     normals[k]+=X*s;normals[k+1]+=Y*s;normals[k+2]+=Z*s
   }
 }
 return {points:new Float64Array(points),normals,cells:new Uint16Array(cells),tones:new Uint16Array(tones),anchors:new Uint32Array(anchors)}
}

const xyz=new Float64Array(3*700),codes=new Uint32Array(700)
export const handsLimit=2712
export function showHands(kit){
 if(palm<0)palm=bones.indexOf('handL')
 if(kit.look.extra.gloves)return 0
 let bits=0
 for(let j=0;j<2;j++)if([0,2,4].includes(gripOf(j)))bits|=1<<(palm+j)
 return bits
}
export function hands(out,n,kit,at,note,bits){
 let cache=last.get(kit)
 if(!cache)last.set(kit,cache=[])
 for(let j=0;j<2;j++){
   if(!(bits>>(palm+j)&1))continue
   const hold=gripOf(j)
   const {points,normals,tones,cells,anchors}=cache[6*j+hold]??=build(kit,j,hold)
   const h=8*(palm+j),{c,d}=at
   const C=frames[h+3]*c-frames[h+4]*d,S=frames[h+4]*c+frames[h+3]*d,U=frames[h+5],V=frames[h+6]
   const X=at.x+frames[h]*c+frames[h+2]*d,Y=at.y+frames[h+1],Z=at.z+frames[h+2]*c-frames[h]*d
   for(let i=0,k=0;i<tones.length;i++,k+=3){
     const x=points[k],y=points[k+1],z=points[k+2],v=y*U+z*V
     xyz[k]=X+x*C+v*S;xyz[k+1]=Y+y*V-z*U;xyz[k+2]=Z-x*S+v*C
     const a=normals[k],b=normals[k+1],f=normals[k+2],w=b*U+f*V
     codes[i]=packNormal(a*C+w*S,b*V-f*U,w*C-a*S)
   }
   for(let i=0,j=0;i<cells.length;i+=3,j+=4){
     note?.(n,anchors[j],anchors[j+1],anchors[j+2],anchors[j+3])
     skinFacet(out,16*n++,xyz,codes,tones,cells[i],cells[i+1],cells[i+2],97)
   }
 }
 return n
}
