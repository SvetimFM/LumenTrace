// At conversation distance fit the shirt to the same body, clothing
// pattern and arm joints as the silhouettes used across the street.
// All lengths in metres. No simulation time or previous pose here.
import {bones,frames as F} from './people.js?v=a24778a34563'
import {hulls} from './hull.js?v=a24778a34563'
import {packColour,packNormal,skinFacet} from './skin-words.js?v=a24778a34563'
const {PI,abs,sin,cos,max,min,sqrt,acos,hypot,round}=Math
const TAU=2*PI
const sat=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>sat(x)**2*(3-2*sat(x))
const levels=[.996,.904,.814,.697,.554,.42,.262,.072,-.151,-.443,-.677,-.873]
const around=24,limb=18,rows=19,bands=levels.length+2
const colour=k=>[(k-1>>16&255)**2/65025,(k-1>>8&255)**2/65025,(k-1&255)**2/65025]
const tint=([r,g,b],v)=>packColour(v*r,v*g,v*b)
const sewn=new WeakMap()

// Open the shirt at the two shoulders, then share the very same ring
// of vertices with each sleeve. The wrist, neck and waist close into
// the body. Only the cloth coordinates split at the seams.
const cap=around*bands,base=j=>cap+2+j*((rows-1)*limb+1)
const length=base(2)
function patternPieces(){
 const cells=[],chart=[],slots=[],bandsOf=[]
 const cloth=(i,j,cols,r,span)=>2048+round(span*(i/cols-.5)*8192)+4096*(2048+round(.4*(j/(r-1)-.5)*8192))
 const face=(slot,t,a,b,c,u,v,w)=>{slots.push(slot);bandsOf.push(t);cells.push(a,b,c);chart.push(u,v,w)}
 const yokes=[18,6].map(i=>{
   const ring=[]
   for(let j=0;j<limb;j++){
     const n=j>9?j-limb:j,t=abs(n)
     const row=2+min(5,max(0,t-2)),col=i+(n>0?1:-1)*min(t,2,9-t)
     ring.push(row*around+col)
   }
   return ring
 })
 for(let piece=0;piece<3;piece++){
   const side=piece-1,n=piece?limb:around,m=piece?rows:bands
   const uv=(i,j)=>cloth(i,j,n,m,piece?.426:.464)
   const vertex=(j,i)=>!piece?j*n+i%n:j?base(side)+(j-1)*n+i%n:yokes[side][i%n]
   const tip=piece?base(side+1)-1:cap+1
   for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
     if(!piece&&j>2&&j<=7&&(i>=4&&i<8||i>=16&&i<20))continue
     if(piece&&!j)continue
     const slot=piece?(j<=9?2:4)+side:+(j>=levels.length)
     const u=i+1,A=uv(i,j-1),B=uv(u,j-1),C=uv(u,j),D=uv(i,j)
     const a=vertex(j-1,i),b=vertex(j-1,u),c=vertex(j,u),d=vertex(j,i)
     if(!j)face(slot,j,cap,c,d,uv(i+.5,-1),C,D)
     else if(j===m)face(slot,j,tip,a,b,uv(i+.5,m),A,B)
     else{
       face(slot,j,a,b,c,A,B,C)
       face(slot,j,a,c,d,A,C,D)
     }
   }
 }
 return {cells:Uint16Array.from(cells),chart:Uint32Array.from(chart),slots:Uint8Array.from(slots),bandsOf:Uint8Array.from(bandsOf),yokes}
}
const {cells,chart,slots,bandsOf,yokes}=patternPieces()
export const shirtLimit=slots.length
const points=new Float64Array(3*length),shades=new Float64Array(3*length)
const codes=new Uint32Array(length),tones=new Uint16Array(length),skinTones=new Uint16Array(length)
const circle=n=>({cx:Array.from({length:n},(_,i)=>cos(i*TAU/n)),sx:Array.from({length:n},(_,i)=>sin(i*TAU/n))})
const body=circle(around),arm=circle(limb)
function lid(i,start,n){
 let x=0,y=0,z=0
 for(let j=start;j<start+n;j++){
   x+=points[3*j];y+=points[3*j+1];z+=points[3*j+2]
 }
 points[3*i]=x/n;points[3*i+1]=y/n;points[3*i+2]=z/n;tones[i]=tones[start]
}
function place(at){
 const {x,y,z,c,d}=at,P=points
 for(let i=0;i<P.length;i+=3){
   const u=P[i],v=P[i+2]
   P[i]=x+c*u+d*v;P[i+1]+=y;P[i+2]=z+c*v-d*u
 }
 shades.fill(0)
 for(let i=0;i<cells.length;i+=3){
   const a=3*cells[i],b=3*cells[i+1],e=3*cells[i+2]
   const x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2]
   const u=P[e]-P[a],v=P[e+1]-P[a+1],w=P[e+2]-P[a+2]
   const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u,s=1/(sqrt(X*X+Y*Y+Z*Z)||1)
   for(let k=0;k<3;k++){
     const j=3*cells[i+k]
     shades[j]+=s*X;shades[j+1]+=s*Y;shades[j+2]+=s*Z
   }
 }
 for(let i=0,k=0;i<length;i++,k+=3)codes[i]=packNormal(shades[k],shades[k+1],shades[k+2])
}
function pattern(kit){
 const {q,look,bone,portrait}=kit,skip=new Uint8Array(kit.n)
 const chest=bones.indexOf('chest'),hem=bones.indexOf('hem'),upper=bones.indexOf('upperL'),fore=bones.indexOf('foreL')
 const shell=look.over??look.top
 const [tone,id]=shell.cover,[armTone,armId]=shell.arms??shell.cover
 const length=shell.sleeve??1
 if(length<.21||tone<1||armTone<1||id<200||armId<200)return null
 const joints=new Uint16Array(bones.length)
 for(const i of portrait.pieces){
   const b=bone[i],t=q[i*16+3]
   if(b===hem?t===25&&!joints[hem]:b===chest?(t===25&&!joints[chest]||t===9&&q[i*16+4]>kit.s.shoulders)
        :(b===fore||b===fore+1||b===upper||b===upper+1)&&(t===24||t===22)){
     if(!joints[b])joints[b]=i+1
     skip[i]=1
   }
 }
 if(!joints[hem]||!joints[chest]||!joints[upper]||!joints[fore])return null
 const fit=16*(joints[chest]-1)
 const cuts=hulls.find(h=>h.id===q[fit+11]).cuts
 const step=kit.b.stature/1.75
 const U=new Float64Array(3*cap)
 // Follow the original hull exactly at the hem, under the placket
 // and at the collar. Round the front to either side of the buttons.
 const depth=q[fit+6],width=q[fit+4],thick=shell.sleeves??.012
 for(const [j,y] of levels.entries()){
   const height=q[fit+1]+y*q[fit+5]
   let wide=1,front=1,back=1
   for(const [a,b,c,k] of cuts){
     if(a&&!c)wide=min(wide,(k-b*y)/a)
     if(c&&!a){
       if(c>0)front=min(front,(k-b*y)/c)
       else back=min(back,(k-b*y)/-c)
     }
   }
   const seat=smooth((y+1)*3),shoulder=smooth((y-.14)*2.6)*smooth((1-y)*3.7)
   for(let i=0;i<around;i++){
     const u=body.sx[i],v=-body.cx[i],k=3*(j*around+i)
     let r=1/max(abs(u),abs(v))
     for(const [a,b,c,K] of cuts)if(a*abs(u)+c*v>0)r=min(r,(K-b*y)/(a*abs(u)+c*v))
     const out=seat*smooth((1-y)*6)
     U[k]=width*mix(u*r,u*wide*(1+.066*v*v),out)+u*abs(u)*(.009*step+.25*thick)*shoulder
     // Cloth drawn inward under the arm enters the side seam below the opening.
     if(j===8||j===9)U[k]*=1-(j===8?.105:.039)*u*u*u*u
     U[k+1]=height+step*.006*shoulder*u*u
     U[k+2]=q[fit+2]+depth*mix(v*r,v*(v>0?front:back)*(1+.14*u*u),out)
   }
 }
 // Recut the armholes as ovals. The shoulder seam runs from
 // the top of the yoke to the crease below the upper arm.
 for(let side=0;side<2;side++)for(let i=0;i<limb;i++){
   const m=side?1:-1,o=3*yokes[side][i],c=arm.cx[i],s=arm.sx[i]
   U[o]=m*width*(.88-.105*c-.041*s*s)
   const bottom=q[fit+1]+q[fit+5]*levels[8]+.029*step
   U[o+1]=kit.s.shoulder+(.086*c-.009)*step+
     max(0,bottom-kit.s.shoulder+.095*step)*max(0,-c)
   U[o+2]=q[fit+2]+m*depth*(.532-.178*c)*s
 }
 const lower=16*(joints[hem]-1),skirt=hulls.find(h=>h.id===q[lower+11]).cuts
 for(let j=0;j<2;j++)for(let i=0;i<around;i++){
   const k=3*((levels.length+j)*around+i),u=body.sx[i],v=-body.cx[i],Y=j?-1:-.35
   let r=1/max(abs(u),abs(v))
   for(const [a,b,c,K] of skirt)if(a*abs(u)+c*v>0)r=min(r,(K-b*Y)/(a*abs(u)+c*v))
   U[k]=q[lower+4]*r*u
   U[k+1]=q[lower+1]+q[lower+5]*Y
   U[k+2]=q[lower+2]+q[lower+6]*r*v
 }
 const torso={tone:colour(tone),last:levels.length,id:id-200}
 const end=length<.48?3:length<.69?10:length<.94?13:18
 const coat={tone:colour(armTone),last:end,id:armId-200,length}
 return {U,step,joints:[chest,hem,upper,upper+1,fore,fore+1].map(i=>joints[i]),fore,upper,chest,hem,torso,coat,thick,skip,skin:colour(look.skin)}
}
export function suit(kit){
 if(!sewn.has(kit))sewn.set(kit,pattern(kit))
 return sewn.get(kit)
}

function chestOf(suit,kit){
 const {U,step,chest,upper,fore,torso}=suit,h=8*chest,C=F[h+3],S=F[h+4],sa=F[h+5],ca=F[h+6]
 const seed=TAU*kit.look.seed
 for(let j=0,k=0;j<levels.length;j++){
   const s=levels[j],belt=smooth((s+1)*4)*smooth((1-s)*5)
   for(let i=0;i<around;i++,k+=3){
     const u=body.sx[i],v=-body.cx[i],a=TAU*i/around
     const b=h+8*((u>0?1:0)+upper-chest),f=b+8*(fore-upper)
     const pull=sat(((F[f]-F[b])*S+(F[f+2]-F[b+2])*C)/kit.s.upper)
     const side=abs(u),load=side*pull*smooth(s+.6)
     // Tension towards a lifted upper arm, and gravity towards the hem.
     const drape=sin(a*7+seed+s*.55)+.62*cos(a*4-s*2.4)
     const fold=cos(s*(8+3*pull)-a*3+seed)*load
     const loose=step*belt*(.0037*drape+.0062*fold)
     const x=U[k]+u*loose,y=U[k+1]+.009*step*load,z=U[k+2]+v*loose*sat(side*2.1)+.012*step*load
     const l=y*sa+z*ca
     points[k]=F[h]+x*C+l*S;points[k+1]=F[h+1]+y*ca-z*sa;points[k+2]=F[h+2]-x*S+l*C
     tones[k/3]=tint(torso.tone,1+belt*(.033*drape+.057*fold)-.08*load-.10*(j===0))
   }
 }

 // Sew through the waistband onto the moving pelvis.
 const l=8*suit.hem
 for(let i=levels.length*around;i<cap;i++){
   const k=3*i,x=U[k],y=U[k+1],z=U[k+2],v=y*F[l+5]+z*F[l+6]
   points[k]=F[l]+x*F[l+3]+v*F[l+4]
   points[k+1]=F[l+1]+y*F[l+6]-z*F[l+5]
   points[k+2]=F[l+2]-x*F[l+4]+v*F[l+3]
   tones[i]=tint(torso.tone,i>=cap-around?.88:.975)
 }
 lid(cap,0,around);lid(cap+1,cap-around,around)
}
// In a bend, the seam along the inside has less ground to cover than
// the seam round the elbow. Sweep the meridians individually. Fillet
// radii depend on the distance to the inside of the bend, preserving
// the point of the elbow and keeping the inner folds in order.
const down=[.35,.35,.61,.82,1]
const after=[.238,.442,.598,.731,.779,.811,.972,.987]
const spokes=new Float64Array(6*limb)
function sleeve(q,kit,j){
 const {upper,fore,chest,coat,step:k,thick,skin}=q
 const {s,b}=kit,from=8*(upper+j),elbow=8*(fore+j),end=8*(bones.indexOf('handL')+j)
 const x=F[elbow],y=F[elbow+1],z=F[elbow+2]
 let X=x-F[from],Y=y-F[from+1],Z=z-F[from+2]
 let A=F[end]-x,B=F[end+1]-y,C=F[end+2]-z
 const u=hypot(X,Y,Z),l=hypot(A,B,C)
 X/=u;Y/=u;Z/=u;A/=l;B/=l;C/=l
 const dot=max(-1,min(1,X*A+Y*B+Z*C)),angle=acos(dot),bend=sqrt(max(0,1-dot*dot))
 const h=8*chest
 let D=A-X*dot,E=B-Y*dot,G=C-Z*dot
 if(bend<1e-5){
   const f=X*F[h+4]+Z*F[h+3]
   D=F[h+4]-f*X;E=-f*Y;G=F[h+3]-f*Z
   if(abs(f)>.98){D=-X*Y;E=1-Y*Y;G=-Z*Y}
 }
 const norm=hypot(D,E,G)
 D/=norm;E/=norm;G/=norm
 const L=Y*G-Z*E,M=Z*D-X*G,N=X*E-Y*D
 // Start the seam at the side of the body. Project onto the section
 // before parallel transport, to avoid spinning when an arm straightens.
 const m=j?1:-1
 const z0=F[h+5],y0=F[h+6],u0=F[h+3],v0=F[h+4]
 const H=max(.005,1+m*(X*u0-Z*v0))
 const t=(Y*y0+(X*v0+Z*u0)*z0)/H
 const px=z0*v0-t*(m*u0+X),py=y0-t*Y,pz=z0*u0-t*(Z-m*v0)
 let P=D*px+E*py+G*pz,Q=L*px+M*py+N*pz
 if(P*P+Q*Q<.03){P=D*F[h+4]+G*F[h+3];Q=L*F[h+4]+N*F[h+3]}
 const size=hypot(P,Q)
 P/=size;Q/=size
 const seam=kit.look.seed*TAU+j,load=sat(angle/1.9),tangent=dot<-.99?16:bend/(1+dot)
 const wrist=b.wrist/TAU,last=wrist+.8*thick+.003
 const shoulder=max(b.biceps/TAU*.91+.8*thick,b.deltoids*.5-s.shoulders+.5*thick)
 const joint=.043*k+(coat.last<5?0:thick)
 // The cap changes its axis from across the body to along the
 // upper arm. Rotate the seam by the same fraction before sweeping.
 const ax=.54*m*u0+.84*X,ay=.84*Y,az=-.54*m*v0+.84*Z,length=hypot(ax,ay,az)
 const dx=ax/length,dy=ay/length,dz=az/length
 const h2=max(.00001,1+m*(dx*u0-dz*v0)),a2=(dy*y0+(dx*v0+dz*u0)*z0)/h2
 const ux=z0*v0-a2*(m*u0+dx),uy=y0-a2*dy,uz=z0*u0-a2*(dz-m*v0)
 const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux
 for(let i=0;i<limb;i++){
   const c=P*arm.cx[i]-Q*arm.sx[i],p=P*arm.sx[i]+Q*arm.cx[i],offset=6*i,theta=i*TAU/limb
   const inner=max(0,c),cut=min(.41*min(u,l),joint*(1.2*inner+.294)*tangent+.008*k)
   const arc=(angle<.00001?0:cut/tangent)
   spokes[offset]=c;spokes[offset+1]=p;spokes[offset+2]=cut;spokes[offset+3]=arc
   spokes[offset+4]=theta;spokes[offset+5]=inner
 }
 for(let r=1,k0=3*base(j);r<rows;r++){
   const f=sat((r-5)/5),a=f*angle,sa=sin(a),ca=cos(a)
   for(let i=0;i<limb;i++,k0+=3){
     const o=i*6,c=spokes[o],p=spokes[o+1],cut=spokes[o+2],arc=spokes[o+3],theta=spokes[o+4],inner=spokes[o+5]
     let along,cross,radius,crease=0,shade=1
     if(r<=5){
       const t=down[r-1]
       along=mix(-u,-cut,t);cross=0
       const fluting=sin(3*theta+seam+4*t)+.6*cos(5*theta-.5*seam-t*2)
       crease=.026*fluting+.047*cos(6*t+4*theta)*t+.073*inner*load*t*t*sin(20*t-2*theta)
       radius=mix(shoulder,joint,smooth((t-.21)/.8))
       if(r===1)shade=.966
       if(coat.last===3&&r>2){
         // Sleeve opening and its narrow return on the upper arm.
         // The cloth gathers on the inside of the bend.
         const span=u-cut,edge=min(.81*span,coat.length*(u+l)*(1-.69*cut/u))
         const upper=b.biceps/TAU*.89
         along=-u+edge+(r===4?.011*k:r===5?span-edge:0)
         if(r===3){radius=upper+.83*thick+.004*k;shade=.92}
         else{radius=r===4?upper*.912:joint;crease*=.18}
       }
     }else if(r<=10){
       radius=joint
       crease=.036*cos(4*theta+seam-2*f)+.076*inner*load*sin(f*12-theta)
       if(angle<.00001){along=mix(-cut,cut,f);cross=0}
       else{along=-cut+arc*sa;cross=arc*(1-ca)}
       shade-=inner*load*.18
     }else{
       const t=after[r-11]
       const distance=mix(cut,l,t)
       along=distance*dot;cross=distance*bend
       const cuff=r>=16,fold=sin(17*t+2*theta+seam)
       radius=mix(joint,last,smooth(t/.83))+.006*k*sin(PI*sat(t/.73))
       crease=cuff?.009*cos(4*theta):.041*sin(4*theta+1.9*t)+.065*fold+.068*load*inner*cos(22*t-theta)
       if(r===14)radius+=.004*k
       if(r===15){radius-=.002*k;shade=.76}
       if(r===16){radius+=.002*k;shade=.97}
       if(r===17){radius=last+.001;shade=1.015}
       if(r===18){radius=wrist*.934;shade=.76}
     }
     if(coat.last<18&&r>=max(10,coat.last)){
       // The rolled edge is its own fold. Bare forearms taper to
       // the carpal joint and are fullest near the elbow.
       if(r===coat.last){radius+=.004*k;shade=.92}
       else{
         const f=r<=10?0:after[r-11]
         const bulge=max(0,b.lowarm/TAU*.92-.04*k)
         radius=mix(.042*k,wrist,smooth(f)) + bulge*sin(PI*sat(f/.73))
         crease*=.084;shade=r===coat.last+1?.76:.99
       }
     }
     radius*=1+crease
     if(r<=5)radius*=1-.078*smooth((5-r)/3)
     let reach=c*radius
     if(angle>.01&&r>=4&&r<=11)reach=min(reach,.84*arc)
     along-=sa*reach;cross+=ca*reach
     const over=p*radius
     const ax=along*X+cross*D+over*L,ay=along*Y+cross*E+over*M,az=along*Z+cross*G+over*N
     points[k0]=x+ax;points[k0+1]=y+ay;points[k0+2]=z+az
     if(r===2){
       const g=arm.cx[i]*radius,p=arm.sx[i]*radius
       const dt=.35*(u-cut)*.941,crown=.016*k
       points[k0]=F[from]+dt*X+crown*m*u0+g*ux+p*vx
       points[k0+1]=F[from+1]+dt*Y+g*uy+p*vy
       points[k0+2]=F[from+2]+dt*Z-crown*m*v0+g*uz+p*vz
     }
     tones[k0/3]=tint(coat.tone,shade+crease*.86-.013*(i===0))
     if(r>=coat.last)skinTones[k0/3]=tint(skin,r===coat.last?.77:shade+.35*crease)
   }
 }
}
const ring=new Float64Array(limb*3)
function settle(j){
 const b=3*base(j),n=3*limb
 for(let t=0;t<5;t++){
   const r=[0,1,2,1,0][t],blend=[.62,.756,.61,.61,.44][t]
   for(let i=0;i<limb;i++){
     const a=b+n*r+3*i,before=r?a-n:3*yokes[j][i],after=a+n
     const p=i?a-3:a+n-3,q=i+1===limb?a-n+3:a+3
     for(let k=0;k<3;k++){
       const along=.5*(points[before+k]+points[after+k]),around=.5*(points[p+k]+points[q+k])
       ring[3*i+k]=mix(points[a+k],mix(along,around,.345),blend)
     }
   }
   points.set(ring,b+n*r)
 }
}
function press(suit,kit,j){
 const h=8*suit.chest,co=F[h+3],si=F[h+4],sa=F[h+5],ca=F[h+6]
 const k=suit.step,m=j?1:-1,n=3*limb,b=3*base(j)
 // In the moving section of the chest, compress the folds facing
 // the ribcage. Keep the order of the folds under pressure.
 const skin=16*(suit.joints[0]-1),w=kit.q[skin+4]+.01*k,z=kit.q[skin+2],d=kit.q[skin+6]+.008*k
 const hem=16*(suit.joints[1]-1)
 for(let t=1;t<=17;t++){
   const from=b+n*t
   for(let r=from;r<from+n;r+=3){
     const X=points[r]-F[h],Y=points[r+1]-F[h+1],Z=points[r+2]-F[h+2]
     const u=X*co-Z*si,v=(Z*co+X*si)*ca-Y*sa
     const waist=smooth((.17*k-Y)/(.16*k))
     const W=mix(w,max(w,kit.q[hem+4]+.015*k),waist),D=mix(d,max(d,kit.q[hem+6]+.021*k),waist)
     const a=u/W,c=v-mix(z,kit.q[hem+2],waist),b=c/D
     const range=sqrt(a*a+b*b)
     if(range>1.49||range<.0001)continue
     const gap=range-1.074
     const dist=.5*(sqrt(gap*gap+.04)-gap)*smooth((1.49-range)/.42)/range
     points[r]+=(u*co+c*si*ca)*dist;points[r+1]-=sa*c*dist;points[r+2]+=(c*co*ca-u*si)*dist
   }
 }
 for(let i=0;i<limb;i++){
   const a=3*yokes[j][i],p=b+3*i,c=p+n
   const shade=arm.cx[i],rise=.014*k*(shade+1),out=(.007-.007*min(0,shade))*k
   points[p]=mix(points[a],points[c],.54)+m*out*co+rise*si*sa
   points[p+1]=mix(points[a+1],points[c+1],.54)+rise*ca
   points[p+2]=mix(points[a+2],points[c+2],.54)-m*out*si+rise*co*sa
 }
}
function drape(kit,at,pattern){
 chestOf(pattern,kit)
 sleeve(pattern,kit,0)
 sleeve(pattern,kit,1)
 press(pattern,kit,0);press(pattern,kit,1)
 settle(0);settle(1)
 for(let j=0;j<2;j++){
   const end=base(j+1)-1
   lid(end,end-limb,limb)
   skinTones[end]=skinTones[end-limb]
 }
 place(at)
}
export function shirt(out,n,kit,at,note,pattern){
 drape(kit,at,pattern)
 const {torso,coat}=pattern
 for(let i=0,k=0;i<shirtLimit;i++,k+=3){
   const slot=slots[i],id=slot<2?torso.id:bandsOf[i]>coat.last?97:coat.id
   note?.(n,fabricStart+i,chart[k],chart[k+1],chart[k+2])
   skinFacet(out,16*n++,points,codes,id===97?skinTones:tones,cells[k],cells[k+1],cells[k+2],id)
 }
 return n
}

// Woven coordinates survive the stretching of the shirt. Solid joints
// and the cart occupy the lower numbers in a pedestrian's address.
export const fabricStart=4096
export const onShirt=id=>Number.isInteger(id)&&id>=fabricStart&&id<fabricStart+shirtLimit

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const r=hypot(...a)||1;return a.map(x=>x/r)}
export function shirtFrame(kit,at,id){
 if(!onShirt(id))return
 if(!kit.whole)void kit.levels[4]
 const fit=suit(kit)
 if(!fit)return
 drape(kit,at,fit)
 const k=3*(id-fabricStart)
 // Match exactly the three float corners seen by the lens. The axes
 // used for shading are orthogonal. The material coordinates are not.
 const p=i=>{
   const b=3*cells[k+i]
   return [Math.fround(points[b]),Math.fround(points[b+1]),Math.fround(points[b+2])]
 }
 const uv=i=>[(chart[k+i]%4096-2048)/8192,((chart[k+i]>>12)-2048)/8192]
 const origin=p(0),u=sub(p(1),origin),v=sub(p(2),origin)
 const a=uv(0),b=uv(1),c=uv(2),x=b[0]-a[0],y=b[1]-a[1],X=c[0]-a[0],Y=c[1]-a[1]
 const det=x*Y-y*X,N=cross(u,v),square=dot(N,N)
 if(square<1e-19||det===0)return
 const z=unit(N),e=unit(u.map((w,i)=>(w*Y-v[i]*y)/det))
 const basis=[e,cross(z,e),z]
 const address=offset=>{
   const s=dot(cross(offset,v),N)/square,t=dot(cross(u,offset),N)/square
   return [a[0]+x*s+X*t,a[1]+y*s+Y*t,0]
 }
 const position=([U,V])=>{
   const f=U-a[0],g=V-a[1],s=(f*Y-g*X)/det,t=(g*x-f*y)/det
   return origin.map((w,i)=>w+u[i]*s+v[i]*t)
 }
 return {origin,basis,address,position}
}
