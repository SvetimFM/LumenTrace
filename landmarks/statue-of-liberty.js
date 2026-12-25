// Liberty Enlightening the World, on Hunt's pedestal inside the star of Fort Wood.
// Her heights are counted from her heel, 46.94 m above the ground.
const skin='copper-patina #83ab98',deep='copper-patina #6d9583',dim='copper-patina #4d6f63',fire='gold #e2b04a'
const stone='granite-red #b9a68f|b5a18a|bdab95',trim='granite-red #c5b49d',hall='granite-red #54493f',old='granite-grey #97897a|8f8172|9d9081'
const heel=46.94,rad=Math.PI/180,{sin,cos,exp,min,max}=Math
const fort=[[35,-35.1],[18.3,-34.2],[12.5,-47.6],[4.3,-39.3],[-1.6,-39.5],[-9.4,-48.1],[-16.2,-34.7],[-33,-34.5],[-32.6,-18.2],[-45.3,-12.6],[-34.7,-1.1],[-46.6,9.9],[-32.9,17.2],[-33.2,37],[-17.5,33.6],[.7,52.3],[19.2,33.4],[35.5,36.4],[35.5,17],[49.2,10.3],[37.8,-.6],[49.2,-12.7],[35.3,-18.8]]
// Her robe: [height, half width, half depth, middle to the right, middle ahead, depth of the folds]
const robe=[[0,4.75,4.7,0,-.5,.085],[3,4.55,4.5,0,-.45,.085],[8,4.5,4.35,.1,-.3,.07],[13,4.55,4.1,.1,-.1,.05],[17.5,4.3,3.7,0,0,.035],[21,4.25,3.35,0,.1,.03],[24,4.3,3.05,0,.05,.025],[25.8,3.7,2.6,0,0,.02],[26.9,2.5,1.9,0,.05,.01],[27.7,1.4,1.3,0,.2,0]]
const at=y=>{let i=1;while(i<robe.length-1&&robe[i][0]<y)i++;const a=robe[i-1],b=robe[i],t=min(1,max(0,(y-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t)}
// A place on the robe at an angle from ahead, out metres before it.
const on=(q,y,out=0,fold=0)=>{
 const [,a,b,u,v,f]=at(y),knee=.75*exp(-(((q-22)/26)**2)-((y-11.5)/5)**2),k=1+fold*f
 return [u+(a*k+out+knee)*sin(q*rad),y,v+(b*k+out+knee)*cos(q*rad)]
}
export default {
 id:'statue-of-liberty',name:'Statue of Liberty',words:'liberty enlightening the world lady liberty liberty island bedloe fort wood new york',city:'New York',country:'United States',
 at:[40.689253,-74.044532],heading:146.9,year:1886,foot:{p:fort},
 source:'National Park Service, Statue of Liberty statistics (ground to torch 92.99 m, heel to top of head 33.86 m, right arm 12.8 m, tablet 7.19 x 4.14 x 0.61 m); pedestal 62 ft square at its foot, 39.4 ft at its top',
 dims:[{what:'height',m:92.99,along:'y'},{what:'width of the pedestal at its foot',m:18.9,along:'u',from:20.3,to:20.9,in:{u:[-9,9]}},{what:'width of the pedestal at its top',m:12,along:'u',from:44,to:45.8}],
 view:{eye:[34,1.7,118],look:[0,50,0],lens:32,hour:10,near:[4,1.7,60]},sea:3,
 build(k){
   const near=k.level>0
   // ---- the fort: eleven points of granite, ten metres high
   if(near){
     k.prism(fort,0,9.4,old,{roof:'lawn'})
     fort.forEach(([a,b],i)=>{
       const [c,d]=fort[(i+1)%fort.length],l=Math.hypot(c-a,d-b),turn=Math.atan2(-(d-b),c-a)/rad
       k.box((a+c)/2,(b+d)/2,8.7,9.1,l+.5,.7,trim,{turn});k.box((a+c)/2,(b+d)/2,9.1,10.3,l,.9,old,{turn});k.box((a+c)/2,(b+d)/2,0,1.1,l+.3,.6,old,{turn})
       for(let j=0;j<3;j++)k.box((a+c)/2,(b+d)/2,2.6+j*2.1,2.66+j*2.1,l+.06,.08,hall,{turn})
     })
     k.arch(0,-39.7,0,3,5.2,8,3.6,.9,trim);k.filled(0,-40.3,0,3,3.6,'bronze #4c3a28')
   }else{k.box(0,0,0,10,69,70,old);k.box(0,3,0,10,64,64,old,{turn:45});k.box(1,2,0,10,30,99,old);k.box(1,-1,0,10,96,22,old)}
   k.box(0,0,9.4,12.2,40.2,39.7,stone);k.box(0,0,12.2,14,38.6,38.1,stone)
   if(near)k.steps(0,0,14,29,29,8,.5,.55,trim)
   else k.box(0,0,14,18,25.5,25.3,stone)
   // ---- the pedestal: courses that draw in from 18.9 m to 12
   const course=(y0,y1,w0,w1,n)=>{for(let i=0;i<n;i++){const t=n<2?0:i/(n-1);k.box(0,0,y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n,w0+(w1-w0)*t+(i%2?-.12:0),w0+(w1-w0)*t+(i%2?-.12:0),stone)}}
   k.box(0,0,18,19.8,20.4,20.4,trim)
   if(!near){k.box(0,0,19.8,28,18.9,18.9,stone);k.box(0,0,28,30.6,18.6,18.6,trim);k.box(0,0,30.6,41,15,15,stone);k.box(0,0,41,43,17.3,17.3,trim);k.box(0,0,43,heel,12,12,stone)}
   else{
     course(19.8,28,18.9,17.3,9)
     k.box(0,0,28,28.5,18.3,18.3,trim);k.box(0,0,28.5,30.4,17.3,17.3,stone);k.box(0,0,30.4,31.1,18.5,18.5,trim)
     // Around the loggia the corners stand, and a core behind its columns.
     for(let i=0;i<10;i++){const y=31.1+i*.99,w=16.2-i*.09-(i%2?.1:0);for(const s of [-1,1])for(const t of [-1,1])k.box(s*(w/2-1.8),t*(w/2-1.8),y,y+.99,3.6,3.6,stone)}
     k.box(0,0,31.1,41,10.6,10.6,hall);k.box(0,0,39.6,41,15.2,15.2,stone)
     k.box(0,0,41,41.5,16.1,16.1,trim);k.box(0,0,41.5,42.1,17.3,17.3,trim)
     k.box(0,0,42.1,45.9,12,12,stone);k.box(0,0,45.9,46.4,12.7,12.7,trim);k.box(0,0,46.4,heel,11.6,11.6,trim)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       // The door under its gable, ten shields, four square columns and the balcony.
       k.box(0,9.2,19.8,24.4,4.6,1,trim);k.box(0,9.75,19.8,23.4,2.5,.1,'bronze #3d3024');k.gable(0,9.3,24.4,1.2,5.6,1.2,trim)
       for(const s of [-1,1])k.box(s*1.75,9.8,19.8,24,.6,.4,trim)
       for(let i=0;i<10;i++)k.disc((i-4.5)*1.65,29.45,8.66,.68,.3,trim)
       for(let i=0;i<4;i++){const u=(i-1.5)*2.35;k.box(u,7.05,31.1,38.7,1.05,1.05,trim);k.box(u,7.05,38.7,39.2,1.5,1.4,trim);k.box(u,7.05,31.1,31.6,1.4,1.3,trim)}
       k.box(0,7.1,39.2,40,9.6,1.5,trim);k.balustrade([-4.4,7.75],[4.4,7.75],31.1,trim,{high:1.1})
       k.balustrade([-8.4,8.35],[8.4,8.35],42.1,trim,{high:1.15});for(const s of [-1,1])k.box(s*8.3,8.3,42.1,43.5,.7,.7,trim)
       k.box(0,6.04,42.1,44.3,1.3,.1,hall)
       k.close(0,30,20,()=>{for(let i=0;i<9;i++)k.box((i-4)*2,9.5-i*0,20.75,20.79,1.96,.02,hall)},40)
     })
   }
   // ---- her
   k.at(0,heel,0,0,()=>{
     if(!near){
       for(const [a,b] of [[0,3],[3,6],[6,8],[8,9]]){const p=robe[a],q=robe[b];k.cyl(q[3],(p[4]+q[4])/2,p[0],q[0],p[1],skin,{top:q[1],deep:p[2]/p[1]})}
     }else{
       // Folds are pleats of the skin itself, each side of one a flat of its own.
       const n=46,ring=(y,out=0)=>Array.from({length:n},(_,i)=>on(i*360/n,y,out,(i%2?1:-1)*(.62+.38*sin(i*2.3))+.5*sin(i*.9)))
       k.loft([0,3,7,11.5,15.5].map(y=>ring(y)),skin)
       // The mantle lies over it, from her left shoulder to her right knee.
       const low=q=>9.8-4.2*sin((q+20)*rad)*.55+(q>150&&q<330?-2.5*sin((q-150)/180*Math.PI):0)+(q%31>15?.5:0)
       k.loft([0,.16,.36,.58,.78,.9,.96,1].map(t=>Array.from({length:n},(_,i)=>{const q=i*360/n,a=low(q);return on(q,a+(27.7-a)*t,.42*(1-t*t),(i%2?1:-1)*(1-t)*.8+.8*sin(i*.7+t*5))})),skin)
       for(let j=0;j<9;j++){
         const p=t=>{const q=-62+j*3+t*(128-j*4),y=24.9-j*1.5-t*(3.2+j*.72)-3.2*sin(t*Math.PI)*(.3+.06*j);return on(q,y,.3)}
         for(let i=0;i<7;i++)k.limb(p(i/7),p((i+1)/7),i<1||i>5?.2:.33,j%2?skin:deep)
       }
       // Her feet in sandals, the right one behind with its heel up, and the broken chain.
       k.box(0,-.2,-.02,.5,10.6,10.2,deep)
       k.ball(-1.5,.75,4.5,.85,.62,1.9,skin);k.ball(2.4,.75,3.9,.8,.6,1.4,skin);k.box(-1.5,4.7,.4,.62,1.9,4,deep)
       for(let i=0;i<5;i++)k.disc(2.2-i*.72,.75,5.1+.12*(i%2),.42,.16,dim,{hole:.55,turn:i%2?70:15})
     }
     // The right arm: 12.8 m from the shoulder to the hand on the torch.
     const a=[3.5,25,-.1],b=[4.75,31.2,-.35],c=[4.95,37.2,.35]
     k.limb(a,b,1.62,skin,{top:1.18});k.limb(b,c,1.14,skin,{top:.72})
     if(near){
       // The sleeve has slid down to the shoulder.
       for(let i=0;i<7;i++){const t=.1+i*.085,p=a.map((v,j)=>v+(b[j]-v)*t),r=2.1-i*.1;k.ball(...p,r,.5,r*.95,i%2?skin:deep,{tilt:i%2?16:-10})}
       for(let i=0;i<4;i++)k.limb([4.3+i*.25,26.6-i*.4,-1.3+i*.7],[4.55+i*.05,19.5+i*.9,-1.7+i*.75],.48,skin,{top:.22})
       k.ball(4.98,38.1,.4,.72,.95,.8,skin);for(let i=0;i<4;i++)k.limb([4.5,37.75+i*.4,1.05],[5.55,37.7+i*.4,.95],.23,skin)
       k.limb([4.35,38,.2],[4.55,38.9,1],.25,skin)
     }
     // The torch: handle, gallery and the flame under gold leaf.
     const u=5.02,v=.5
     k.cyl(u,v,35.7,39.7,.24,skin,{top:.62});k.cyl(u,v,39.6,40.35,.75,skin,{top:1.85});k.cyl(u,v,40.35,40.6,2,skin)
     if(near){
       k.ball(u,35.7,v,.42,.42,.42,skin);k.cyl(u,v,41.45,41.62,2,skin,{hole:.9})
       k.at(u,0,v,0,()=>k.ring(16,1.88,()=>k.cyl(0,0,40.6,41.5,.075,skin)))
       k.revolve(u,v,[[40.6,.95],[41.6,1.05],[42,1.35],[42.25,1.3]],skin)
       const lick=[[41.9,.95,0],[42.6,1.5,.1],[43.4,1.5,-.05],[44.3,1.05,-.22],[45.2,.55,-.1],[46.05,.03,.18]]
       k.loft(lick.map(([y,r,s],j)=>Array.from({length:10},(_,i)=>{const q=(i*36+j*17)*rad,f=r*(i%2?1.08:.8);return [u+s+f*sin(q),y,v+f*cos(q)]})),fire)
     }else{k.ball(u,42.9,v,1.45,1.6,1.45,fire);k.cone(u,v,43.2,46.05,1.35,fire)}
     // The left arm and the tablet of the law, July 4 1776.
     k.limb([-3.6,24.9,0],[-4.9,19.4,-.7],1.5,skin,{top:1.25});k.limb([-4.9,19.3,-.7],[-4.7,18.1,3.1],1.2,skin,{top:.7})
     k.at(-5.05,21.3,2.35,-32,()=>{
       k.box(0,0,-3.595,3.595,4.14,.61,deep,{tilt:-14})
       if(near){k.at(0,0,0,0,()=>{for(const [t,y] of [['JULY',1],['IV',.1],['MDCCLXXVI',-.8]])k.word(0,y,.33-y*.25+.04,3.2,.62,.12,t,skin)})}
     })
     if(near){
       k.ball(-4.75,17.7,3.7,.75,.5,1,skin);for(let i=0;i<4;i++)k.limb([-5.35+i*.36,17.75,3.6],[-5.45+i*.36,18.3,4.75-i*.1],.2,skin)
       // What hangs from her forearm, down to the knee.
       for(let i=0;i<9;i++){const w=-2.2+i*.55;k.limb([-5.1-.25*(i%2),19,w],[-5-.2*sin(i*2),10.8+.75*Math.abs(i-4),w*.85-.2],.52,i%2?deep:skin,{top:.3})}
     }
     // Head: 5.26 m from the chin to the crown.
     k.limb([0,26.6,.1],[0,29.6,.45],1.28,skin,{top:1.12})
     k.ball(0,31.2,.6,1.52,2.62,1.8,skin);k.ball(0,32,-.2,1.75,1.86,2,near?deep:skin)
     if(near){
       k.ball(0,29.75,1.35,.95,1.02,.95,skin);k.ball(0,30.9,1.35,1.28,1.5,1.02,skin)
       k.limb([0,31.75,2.3],[0,30.75,2.72],.17,skin,{top:.27});k.ball(0,30.62,2.55,.36,.18,.24,skin)
       for(const s of [-1,1]){
         k.limb([s*.2,31.9,2.27],[s*1,31.85,1.85],.17,skin);k.ball(s*.56,31.5,2.06,.33,.15,.2,dim);k.ball(s*.72,30.75,1.75,.45,.5,.5,skin)
         // Waves of hair from the parting to the knot behind.
         for(let i=0;i<6;i++){const q=(50+i*24)*rad;k.ball(s*1.75*sin(q),31.5-.15*i,-.1+2.05*cos(q),.5,.95-.06*i,.55,i%2?skin:deep)}
         for(let i=0;i<4;i++)k.limb([s*(1.45-.1*i),29.9-i*.8,-.7-.1*i],[s*(1.3-.1*i),29.1-i*.8,-.8-.1*i],.34-.04*i,deep)
       }
       k.ball(0,30.05,2.35,.42,.11,.2,dim);k.ball(0,29.86,2.3,.4,.12,.22,skin);k.ball(0,29.1,1.95,.5,.4,.42,skin)
       k.ball(0,31,-2.3,1.05,1.1,.9,skin);k.ball(0,31,-2.5,.6,1.2,.9,deep)
     }
     // The diadem lies aslant on her head, and seven rays leave it.
     const rim=(q,r,h)=>[r*sin(q*rad),32.15+r*cos(q*rad)*cos(38*rad)-h*sin(38*rad),.05+r*cos(q*rad)*sin(38*rad)+h*cos(38*rad)]
     const m=near?14:0
     for(let i=0;i<m;i++){
       const q=-105+i*15,p=q+15
       k.quad(rim(q,2.02,-.15),rim(p,2.02,-.15),rim(p,2.3,1.05),rim(q,2.3,1.05),skin);k.quad(rim(q,1.7,1),rim(p,1.7,1),rim(p,2.3,1.05),rim(q,2.3,1.05),deep);k.quad(rim(q,2.02,-.15),rim(p,2.02,-.15),rim(p,1.5,-.2),rim(q,1.5,-.2),deep)
       for(const o of [4,11])if(q+o<100&&q+o>-100)k.bar(rim(q+o,2.13,.1),rim(q+o,2.28,.8),.14,dim)
     }
     if(!near)k.disc(0,33.2,.7,2.1,1,skin)
     for(let i=0;i<7;i++){const q=(i-3)*25.5,l=i%6?2.74:2.5;near?k.beam(rim(q,2.1,.35),rim(q,2.15+l,.35),.36,skin,.2):k.bar(rim(q,2.1,.35),rim(q,2.15+l,.35),.2,skin)
       if(near)k.bar(rim(q,2.1,.35),rim(q,2.15+l,.35),.24,skin,{top:.05})}
   })
 }
}
