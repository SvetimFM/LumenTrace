// Neuschwanstein: a king's stage set in pale limestone on a rib of rock. The palace
// stands at the western end, the red gatehouse at the eastern, and between them a
// court with the house of the knights, the bower and two towers of very unlike height.
const stone='limestone #e9e4d8|e2dccf|efebe1',light='limestone #f3efe6',shade='limestone #c9c2b3',red='brick-red #b5684a|a95f43|bd7253',slate='slate-roof #6b7883|63707b|74818b',copper='copper-patina #7f9d90',glass='glass-tinted #2c333b',deep='limestone #2a2724',rock='limestone #a7a496',rockb='limestone #969486',gold='gold #cf9f3c'
const {sin,cos,PI}=Math
export default {
 id:'neuschwanstein',name:'Neuschwanstein Castle',words:'schloss neuschwanstein castle bavaria fussen schwangau ludwig fairy tale',city:'Schwangau',country:'Germany',
 at:[47.557554,10.74953],heading:69.9,year:1886,sea:965,deep:true,foot:{p:[[-22,-78],[22,-78],[30,-40],[26,20],[20,78],[-20,78],[-26,20],[-30,-40]]},
 source:'Bayerische Schlösserverwaltung; Wikipedia, Neuschwanstein Castle (northern tower 65 m, about 150 m long, gatehouse, palace, square tower 45 m); outline from OpenStreetMap; heights of the houses estimated from photographs',
 dims:[{what:'height of the northern tower',m:65,along:'y',from:0},{what:'length from the western balcony to the gatehouse',m:150,along:'v',from:6,to:12},{what:'height of the square tower',m:45,along:'y',from:0,to:45}],
 view:{eye:[104,34,-46],look:[0,22,-8],lens:30,hour:15.5,near:[3,1.7,48]},
 build(k){
   const near=k.level>0
   // A round-arched window, in pairs or threes under one hood.
   const win=(u,v,y,h,w,n=1)=>{for(let i=0;i<n;i++){const x=u+(i-(n-1)/2)*w*1.28;k.box(x,v,y,y+h-w/2,w,.1,glass);k.disc(x,y+h-w/2,v,w/2,.1,glass)}if(n>1)k.box(u,v+.08,y+h+.25,y+h+.6,w*1.28*n+.5,.3,light);k.box(u,v+.08,y-.35,y-.05,w*1.28*n+.3,.34,light)}
   const teeth=(l,v,y,s=.8,look=light)=>{const n=Math.round(l/(s*2.1));for(let i=0;i<n;i++)k.box((i-(n-1)/2)*l/n,v,y,y+s*1.2,s,.5,look)}
   const corbel=(l,v,y,look=light)=>{k.box(0,v+.12,y,y+.7,l,.5,look);const n=Math.round(l/1.5);if(k.level>1||l<14)for(let i=0;i<n;i++)k.box((i-(n-1)/2)*l/n,v+.06,y-.8,y,.4,.34,look)}
   // A round tower: shaft, corbels that spread, a storey with windows, a steep hat.
   const round=(u,v,y0,h,r,H,o={})=>{const q=r*(o.out||1.18);k.cyl(u,v,y0,h,r,o.look||stone);k.cone(u,v,h,H,q*1.06,slate);if(!near)return
     const b=h-(o.head||4);k.cyl(u,v,b-1.1,b,r,light,{top:q});k.cyl(u,v,b,h,q,stone);k.cyl(u,v,h-.3,h+.2,q*1.08,light);k.cyl(u,v,H-.5,H+1.3,.07,gold)
     k.at(u,0,v,0,()=>{k.ring(o.n||8,q,()=>{k.box(0,0,b+1,h-1.2,q*.32,.12,deep);k.disc(0,h-1.2,0,q*.16,.12,deep)});if(o.slits)for(let i=0;i<o.slits;i++)k.at(0,0,0,i*70+20,()=>k.box(0,r,y0+6+(b-y0-8)*i/o.slits,y0+8+(b-y0-8)*i/o.slits,.5,.12,deep))})}
   // ---- the rock, and walls that grow out of it
   const n=near?14:6,ring=(y,a,b,q)=>Array.from({length:n},(_,i)=>{const t=2*PI*i/n,w=1+q*sin(i*2.4+y);return [a*sin(t)*w,y,b*cos(t)*w]})
   k.at(0,0,-4,0,()=>k.loft([ring(-46,54,98,.08),...near?[ring(-26,42,90,.1),ring(-10,32,83,.07)]:[],ring(-1,25,76,.03)],rock,{cap:true}))
   if(near)for(const [u,v,y,h,w] of [[25,-62,-34,30,11],[27,-34,-36,30,12],[26,-4,-34,30,13],[22,30,-30,24,12],[20,58,-26,20,11],[-26,-52,-34,30,12],[-25,-10,-34,28,13],[-22,34,-30,24,12],[4,-82,-36,30,14]])k.cone(u,v,y,y+h,w,rockb)
   k.box(1,-46,-14,2,24,60,shade);k.box(0,8,-9,1,42,52,shade);k.box(0,52,-6,.4,30,44,shade)
   // ---- the palace: five storeys, a steep roof, a gable at either end
   k.at(1,0,-46,0,()=>{
     const W=20,L=56,H=33
     k.box(0,0,0,H,W,L,stone);k.gable(0,0,H,14.6,W+.8,L-1,slate)
     for(const t of [0,180])k.at(0,0,0,t,()=>{k.gable(0,L/2-.6,H-.1,15.6,W,1.4,stone);if(!near)return
       for(const s of [-1,1])k.beam([s*10.2,H,L/2-.4],[0,H+15.9,L/2-.4],.5,light,1.3)
       for(const [y,h,w,m] of t?[[3,3,1.1,3],[17,4,1.3,3],[26,4.6,1.4,3]]:[[2,3.2,1.1,3],[8,3,1,3],[14,3.2,1,3],[27,3.6,1,3]])for(const u of t&&y>10?[0]:[-5.6,0,5.6])win(u,L/2+.05,y,h,w,u?2:m)
       win(0,L/2+.12,H+3,3.2,.9,3);k.box(0,L/2-.4,H+15.4,H+16.4,.8,.8,light);k.ball(0,H+17.3,L/2-.4,.45,1.1,.8,t?shade:copper)
       corbel(20,L/2,20)
       if(t){ // The two balconies of the throne hall, one over the other.
         for(const [y,h] of [[14.6,5.6],[21.6,5.2]]){k.box(0,L/2+1.7,y,y+.5,13,3.4,light);for(let i=0;i<6;i++){k.cyl((i-2.5)*2.3,L/2+3,y+.5,y+h-1,.2,light);if(i<5)k.box((i-2)*2.3,L/2+3.1,y+.5,y+1.4,2,.14,light)}k.box(0,L/2+3,y+h-1,y+h,12.6,.8,stone);k.box(0,L/2+.1,y+.5,y+h-1,11,.14,deep)}
         k.wedge(0,L/2+1.7,26.8,28.6,13,3.6,copper,{turn:0});k.box(0,L/2+1.6,-2,14.6,12,3,stone);for(const u of [-3.6,0,3.6])win(u,L/2+3.15,7,3.4,1.2,2)
       }else{for(const s of [-1,1])k.box(s*5.6,L/2+.06,20.8,25.8,3.6,.1,'plaster-smooth #cdb48c');k.figure(0,21,L/2+.3,3.6,'plaster-smooth #b98d5c')}})
     // Long sides: five rows of windows, a bay with its own small roof, stone hoods.
     for(const s of [-1,1])k.at(0,0,0,s*90,()=>{
       if(near){for(const [j,[y,h,w,m]] of [[2,2.6,1,2],[8,2.8,1,2],[14,3,1,2],[20,3.4,1.1,2],[26.6,4.2,1.15,3]].entries())for(let i=0;i<8;i++)if(!(s>0&&(i===2||i===5)&&j>1))win((i-3.5)*6.7,W/2+.05,y,h,w,m);corbel(L,W/2,H-.6);k.box(0,W/2+.1,25,25.4,L,.3,light);k.box(0,W/2+.1,6.4,6.9,L,.3,light)
         for(let i=0;i<5;i++)k.at((i-2)*10,0,5.6,0,()=>{k.box(0,0,H,H+4.2,1.8,3,stone);k.gable(0,.1,H+4.2,2,2.2,3.4,slate);k.box(0,1.54,H+1.8,H+3.8,.8,.1,glass)})
         for(const u of [-17,17]){k.box(u,2,H+8,H+17,1.2,1.8,stone);k.box(u,2,H+16.6,H+17.2,1.6,2.2,light)}}
       if(s>0)for(const u of [-10.05,10.05]){k.box(u,W/2+1,12,31,4.6,2.6,stone);k.pyramid(u,W/2+.9,31,6,5.2,3.4,slate);if(near){k.box(u,W/2+.6,10.8,12,3.6,2,light);for(const y of [14,20,26])win(u,W/2+2.35,y,3.6,1,3)}}
     })
     // Slim turrets on the corners of both gables.
     for(const s of [-1,1]){round(s*9.8,-27.6,20,38.5,1.7,49,{head:4.4,n:8});round(s*9.6,27.4,s>0?0:24,s>0?39:37,s>0?2:1.5,s>0?50.5:47,{head:4,n:8,slits:s>0?5:0})}
   })
   // ---- the northern stair tower, 65 m
   k.at(-13,0,-19,0,()=>{
     k.cyl(0,0,-6,47,3.6,stone);k.cone(0,0,57,64,2.7,slate);k.cyl(0,0,63.6,65,.1,gold)
     k.cyl(0,0,45,47.4,3.6,light,{top:5});k.cyl(0,0,47.4,48.6,5,light);k.cyl(0,0,48.6,57,near?2.4:3,stone)
     if(!near)return
     k.ring(16,4.8,()=>k.box(0,0,48.6,49.8,.9,.4,light));k.cyl(0,0,56.4,57.2,2.9,light);k.ring(8,2.38,()=>{k.box(0,.05,51,54.6,.8,.12,deep);k.disc(0,54.6,.05,.4,.12,deep)})
     k.ring(16,3.7,()=>k.box(0,0,43,45,.4,.6,light));for(const y of [18,33])k.cyl(0,0,y,y+.6,3.85,light);for(let i=0;i<9;i++)k.at(0,0,0,i*50,()=>k.box(0,3.6,4+i*4.4,6.4+i*4.4,.7,.14,deep))
     k.at(0,0,0,60,()=>{k.cyl(0,4,27,40,1.3,stone);k.cone(0,4,40,46,1.6,slate);k.cyl(0,4,24.6,27,.3,light,{top:1.3})})
   })
   // ---- the house of the knights to the north, the bower to the south
   const house=(u,v,W,L,H,r,rows,m)=>{k.box(u,v,-4,H,W,L,stone);k.gable(u,v,H,r,W+.6,L+.4,slate);if(near)for(const s of [-1,1])k.at(u,0,v,s*90,()=>{for(const [y,h] of rows)for(let i=0;i<m;i++)win((i-(m-1)/2)*L/m,W/2+.05,y,h,.95,2);corbel(L,W/2,H-.7);for(let i=0;i<m-1;i+=2)k.at((i-(m-2)/2)*L/m,0,W/2-1.6,0,()=>{k.box(0,0,H,H+2.6,1.5,2,stone);k.gable(0,.1,H+2.6,1.5,1.9,2.4,slate);k.box(0,1.04,H+.8,H+2.4,.7,.1,glass)})})}
   house(-15,2,9.4,34,18,7,[[1.6,2.8],[7.4,2.8],[13,3]],6);house(14.4,-4,10,24,17,8,[[1.6,2.8],[6.8,2.8],[12,3]],4)
   k.at(14.4,0,8,0,()=>{k.gable(0,-.4,17,8.6,10,1.2,stone);if(near){for(const y of [2,7,12])win(0,.15,y,3,1,3);win(0,.3,19,2.4,.8,2);for(const s of [-1,1])k.beam([s*5.2,17,-.3],[0,25.8,-.3],.4,light,1.1)}})
   round(19.6,8.4,-6,20,1.8,29,{head:3.6,slits:2});round(19.6,-15,-6,19,1.6,27,{head:3.4,slits:2})
   // ---- the square tower, 45 m, with a round watch-room on its platform
   k.at(-14,0,23,0,()=>{
     k.box(0,0,-6,33,8.4,8.4,stone);k.cyl(0,0,33,41,near?2.6:3,stone);k.cone(0,0,41,45,near?3:3.2,slate)
     if(!near){k.box(0,0,30.6,34.6,9.8,9.8,stone);return}
     k.box(0,0,31,33.6,9.8,9.8,stone);k.cyl(0,0,40.6,41.2,3,light)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{corbel(9.8,4.4,30.6);teeth(9.8,4.7,33.6,.75);for(const y of [6,13])win(0,4.25,y,2.8,.9,2);win(0,4.25,23,4,1.1,3);k.box(0,4.3,20.4,21,8.6,.3,light);k.box(0,2.6,36,39,.8,.12,deep)})
     for(const a of [-1,1])for(const b of [-1,1]){k.cyl(a*4.7,b*4.7,29,31.6,.3,light,{top:1.1});k.cyl(a*4.7,b*4.7,31.6,35.6,1.1,stone);k.cone(a*4.7,b*4.7,35.6,38,1.25,slate)}
   })
   // The gallery that joins the towers to the gatehouse, the wall opposite.
   k.box(-14,44,-5,8,6.4,36,stone);k.gable(-14,44,8,3.4,7,36,slate);k.box(14,41,-5,4.6,1.6,44,stone);k.box(0,34,0,5,28,1.4,stone)
   if(near){k.at(-10.8,0,44,90,()=>{for(let i=0;i<8;i++)win((i-3.5)*4.3,.05,4.4,2.6,1.1,2);for(let i=0;i<4;i++){k.box((i-1.5)*8,.05,0,2.4,2.2,.1,deep);k.disc((i-1.5)*8,2.4,.05,1.1,.1,deep)}});k.at(-17.2,0,44,270,()=>{for(let i=0;i<8;i++)win((i-3.5)*4.3,.05,4,2.6,1,2)})
     k.at(14.6,0,41,90,()=>teeth(44,.2,4.6,.8));k.at(0,0,34.7,0,()=>{teeth(28,0,5,.8);k.box(0,.05,0,2.6,2.6,.1,deep);k.disc(0,2.6,.05,1.3,.1,deep)})
     k.steps(4,33.2,0,9,4,10,.3,.36,light,{side:true});k.box(0,45,0,.16,24,40,'gravel')}
   // ---- the gatehouse in red brick between two round towers of pale stone
   k.at(0,0,67.6,0,()=>{
     k.box(0,0,-4,14,17,11,red);k.gable(0,0,14,6.4,17,10,slate,{turn:90})
     for(const s of [-1,1])k.at(s*10,0,2,0,()=>{k.cyl(0,0,-8,17,3.7,stone);k.cyl(0,0,16,17.4,3.7,light,{top:4.4});k.cyl(0,0,17.4,19,4.4,stone);k.cyl(0,0,19,near?22:23,near?2.3:3,red);k.cone(0,0,near?22:23,near?26.4:26,near?2.7:3.4,slate)
       if(near){k.ring(12,4.2,()=>k.box(0,0,19,20.1,1.1,.5,light));for(const y of [3,9,13])k.ring(4,3.7,()=>k.box(0,0,y,y+2.2,.7,.14,deep));k.cyl(0,0,7.4,7.9,3.9,light)}})
     for(const t of [0,180])k.at(0,0,0,t,()=>{
       // A gable that climbs in steps.
       for(let i=0;i<(near?6:3);i++){const q=near?1:2;k.box(0,5.1,14+i*1.35*q,14+(i+1)*1.35*q,13.4-i*2.2*q,1,red);if(near)for(const s of [-1,1])k.box(s*(6.1-i*1.1),5.1,14+(i+1)*1.35,14.3+(i+1)*1.35,1.3,1.2,light)}
       if(!near)return
       k.box(0,5.3,0,6.4,6.4,.9,light);k.box(0,5.62,0,3.6,4,.4,deep);k.disc(0,3.6,5.62,2,.4,deep);k.box(0,5.4,7.4,7.9,17,.5,light);k.box(0,5.4,13.4,14,17,.6,light)
       for(const u of [-5.6,0,5.6])win(u,5.56,9,3,1,2);win(0,5.66,15.4,2.8,.9,3);k.box(0,5.7,18.8,20.4,1.4,.12,'porcelain #c9d3dc')})
   })
   // Steps of the ground outside the gate, firs below the walls.
   k.box(0,74.4,-4,0,9,1.4,shade)
   if(near)for(let i=0;i<40;i++){const a=2*PI*i/40+k.random()*.1,s=1.02+k.random()*.2,u=36*sin(a)*s,v=-4+84*cos(a)*s,h=11+k.random()*9;k.cone(u,v,-32+k.random()*4,-30+h,2.6+k.random(),'leaf #46563d|3d4d37|51613f')}
 }
}
