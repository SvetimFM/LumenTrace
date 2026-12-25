// Sacré-Cœur on the hill of Montmartre: white stone that rain keeps clean, one tall
// dome like an egg between four small ones, a porch with two riders of bronze, and
// the square tower of the bells behind the choir.
const stone='travertine #ebe6da|e4decf|f0ebe1|ddd6c6',white='travertine #f0ebe1',shade='travertine #c6bfae',deep='limestone #29272a',seam='travertine #cfc8b8',green='copper-patina #6f9c86',grass='lawn'
const X=11.6,{sin,cos,PI}=Math // how far the small domes stand from the middle
export default {
 id:'sacre-coeur',name:'Basilica of Sacré-Cœur',words:'sacre coeur sacred heart basilique montmartre paris basilica',city:'Paris',country:'France',
 at:[48.886796,2.343018],heading:175.6,year:1914,sea:128,foot:{p:[[-14,47],[14,47],[13,36],[17.5,17],[17.5,-17],[14,-30],[9,-46],[-9,-46],[-14,-30],[-17.5,-17],[-17.5,17],[-13,36]]},
 source:'Basilique du Sacré-Coeur de Montmartre; Wikipedia, Sacré-Coeur, Paris (85 m long, 35 m wide, dome 83 m, bell tower 84 m high)',
 dims:[{what:'height of the bell tower',m:84,along:'y'},{what:'length of the church',m:85,along:'v',from:3,to:9},{what:'width of the church',m:35,along:'u',from:15,to:19}],
 view:{eye:[-34,-3,112],look:[-1,37,0],lens:30,hour:16,near:[-8,1.7,56]},
 build(k){
   const near=k.level>0
   const win=(u,v,y,Y,w,look=deep)=>{k.box(u,v,y,Y,w,.1,look);k.disc(u,Y,v,w/2,.1,look)}
   // An arch over a window, of few pieces.
   const hood=(u,v,Y,w,r,look=white,n=5)=>{const p=i=>[u-w/2*cos(PI*i/n),Y+w/2*sin(PI*i/n),v];for(let i=0;i<n;i++)k.beam(p(i),p(i+1),r,look,r)}
   // An egg over a drum: courses like scales, a lantern with columns, a ball, a cross.
   const egg=(r,y,h,n,L)=>{
     k.dome(0,0,y,r,h,stone)
     if(near)for(let i=1;i<n;i++){const t=i/n*1.32;k.cyl(0,0,y+h*sin(t)-.05*r/9,y+h*sin(t)+.07*r/9,r*cos(t)+.07,seam)}
     const a=y+h-.35*r/9,q=r*.2
     if(!near){k.cyl(0,0,a-.4,a+.68*L,q,stone);k.dome(0,0,a+.68*L,q,L*.24,stone);return}
     k.cyl(0,0,a-.4,a+.1*L,q*1.35,white);k.cyl(0,0,a,a+.62*L,near?q*.62:q,near?shade:stone);k.cyl(0,0,a+.58*L,a+.68*L,q*1.18,white);k.dome(0,0,a+.68*L,q*.98,L*.24,stone)
     if(near)k.ring(8,q*.86,()=>k.cyl(0,0,a+.1*L,a+.58*L,q*.17,white))
     k.cyl(0,0,a+.88*L,a+L,.13,'bronze');return a+L
   }
   // ---- the body
   k.box(0,24,1.5,23.5,24,26,stone);k.box(0,0,0,23.5,near?34:35,34,stone);k.box(0,0,23.5,31.5,24.5,34.4,stone);k.box(0,0,23.5,31.5,34.4,24.5,stone)
   k.gable(0,20,29.6,5.2,24.4,29,shade);k.box(0,22,23.5,29.7,24,24,stone)
   k.box(0,-21,0,27,25,16,stone);k.cyl(0,-29,0,24,12.4,stone);k.cyl(0,-29,24,28.5,12.6,shade,{top:3});k.cyl(0,-29,0,10,15.4,stone);k.cyl(0,-29,10,12.2,15.6,shade,{top:12})
   if(!near)k.box(0,0,31,34,24,24,stone)
   // ---- the great dome
   k.box(0,0,31,33.6,23.6,23.6,stone);k.cyl(0,0,33.4,36.4,11.2,stone,{top:10.2})
   k.cyl(0,0,36,53.4,9.3,stone);k.cyl(0,0,52.6,53.6,9.9,white);if(near)k.cyl(0,0,45.6,46.6,10.1,white)
   k.cyl(0,0,36.2,36.8,10.4,white)
   egg(9.35,53.4,19.4,15,8.6);k.box(0,0,80.8,83,.16,.16,'bronze');k.box(0,0,82,82.2,1,.16,'bronze')
   if(near){
     k.ring(20,9.3,i=>{win(0,.02,38,42.8,1.75);hood(0,.12,42.8,2.05,.24);k.cyl(1.46,.22,37.4,42.8,.24,white,{top:.2});k.box(1.46,.2,42.8,43.3,.7,.6,white)})
     k.ring(40,9.6,i=>{k.cyl(0,.1,47,50.8,.17,white);k.box(0,0,50.8,51.3,.45,.6,white);win(.75,-.27,47.3,50.6,.85);k.box(0,.32,45.1,45.7,.45,.5,white);k.box(.75,.12,52.1,52.7,.42,.5,white)})
     k.cyl(0,0,51.3,52.2,9.72,stone)
   }
   // ---- four small domes on towers of eight sides
   for(const s of [-1,1])for(const t of [-1,1])k.at(s*X,0,t*X,t>0?0:180,()=>{
     k.cyl(0,0,near?30:23,38.4,near?4.5:4.7,stone);if(near){k.cyl(0,0,23,30.4,5.35,stone,{top:4.9});k.cyl(0,0,30.2,30.9,5,white);k.cyl(0,0,37.8,38.6,4.95,white)}
     egg(4.5,38.5,7.6,8,6.4)
     if(near)k.ring(8,4.42,i=>{for(const e of [-.68,.68]){win(e,.12,31.8,35,.78);hood(e,.18,35,.98,.16,white,3)}k.cyl(0,.3,31.4,35,.14,white);k.box(0,.05,36.6,37,3.2,.3,white)
       k.at(1.87,0,-.35,22.5,()=>k.cyl(0,.1,30.6,37.8,.34,white))})
   })
   // ---- the four sides of the square: tall windows in threes, a half wheel over them
   for(const side of [90,270]){
     k.at(0,0,0,side,()=>{
       for(const [y,Y,o] of near?[[0,1.6,.4],[17,17.7,.32],[23.1,24,.5]]:[[23.1,24,.5]])k.box(0,17.05+o/2-.05,y,Y,34.6,o,white)
       k.box(0,17.2,31,31.9,25,.8,white)
       if(!near)return
       for(const u of [-17,-11.8,-5.4,5.4,11.8,17])k.box(u,17.15,0,23.4,1.5,.6,stone)
       for(const m of [-1,0,1]){win(m*3.1,17.03,6,m?12:14.4,1.2);hood(m*3.1,17.12,m?12:14.4,1.6,.24)}
       for(const u of [-14.4,14.4,-8.6,8.6]){win(u,17.03,6.5,11.6,1.1);hood(u,17.1,11.6,1.5,.22);win(u,17.03,18.9,20.6,.9)}
       for(let i=0;i<30;i++)k.box((i-14.5)*1.16,17.35,22.5,23.1,.45,.55,white)
       k.disc(0,25.4,17.2,4.2,.16,shade);k.disc(0,25.4,17.3,2.5,.12,deep);for(let i=0;i<9;i++){const a=PI*i/8;k.disc(2.25*cos(a),25.4+2.25*sin(a),17.3,.55,.12,deep)}
       hood(0,17.35,25.4,8.8,.7,white,10);k.box(0,17.3,23.9,25.1,9.5,.5,stone)
       for(const s of [-1,1]){k.box(s*11.6,17,23.5,33,1.9,1.9,stone);k.pyramid(s*11.6,17,33,2.6,2.1,2.1,white);k.cyl(s*16.4,16.4,23.5,28.2,1.15,stone);k.dome(s*16.4,16.4,28.2,1.2,2.4,white);k.cyl(s*16.4,16.4,30.4,31.4,.2,white)}
     })
   }
   // ---- the front: Christ in a niche at its top, two turrets
   k.at(0,0,37,0,()=>{
     k.gable(0,-1,29.3,6.4,22.6,2.2,stone);k.box(0,-1,1.5,29.6,24,2,stone)
     k.box(0,-.4,27,36.4,6.4,2.6,stone);k.gable(0,-.4,36.2,2.8,7.2,3,white);k.cyl(0,-.4,38.8,40.2,.3,white,{top:.12})
     for(const s of [-1,1]){k.cyl(s*11.3,-1,1.5,34,2.05,stone);k.dome(s*11.3,-1,34.3,2.05,3.6,stone);if(near){k.cyl(s*11.3,-1,29.4,30.1,2.4,white);k.cyl(s*11.3,-1,33.6,34.3,2.3,white);k.cyl(s*11.3,-1,37.6,39,.26,white,{top:.1})}}
     if(!near)return
     for(const s of [-1,1])for(let i=0;i<5;i++)k.at(s*11.3,0,-1,(i-2)*45,()=>{win(0,1.98,30.6,32.6,.5);k.box(0,2.02,8+i,10+i,.24,.08,deep);k.box(0,2.02,20+i,21.6+i,.24,.08,deep)})
     win(0,.93,28.4,33.4,2.7,shade);hood(0,1,33.4,3.2,.4,white,7);k.figure(0,28.5,1.15,5,white,{left:[-.3,.62,.2],right:[.2,.74,.25]})
     // Three windows behind the terrace, arches on columns.
     for(const m of [-1,0,1]){win(m*6.4,.06,15.6,m?20.6:22,2.7,shade);win(m*6.4,.12,15.6,m?20.4:21.8,1.7);hood(m*6.4,.16,m?20.6:22,3.1,.36,white,6);for(const e of [-1.75,1.75])k.cyl(m*6.4+e,.3,15,m?20.6:22,.24,white)}
     k.box(0,.15,26.3,27.1,21,.6,white);for(let i=0;i<20;i++)k.box((i-9.5)*1.05,.25,25.8,26.3,.42,.5,white)
     for(const s of [-1,1])k.beam([s*11,29.2,.3],[s*3.1,33.7,.3],.6,white,.6)
   })
   // The sides of the nave behind its front.
   if(near)for(const s of [-1,1])k.at(s*12,0,26.5,s*90,()=>{for(const u of [-5.4,0,5.4]){win(u,.06,5,10,1.3);hood(u,.12,10,1.7,.24);for(const e of [-.75,.75]){win(u+e,.06,17.4,20.4,.8);hood(u+e,.12,20.4,1.1,.18,white,3)}}for(const u of [-8.2,-2.7,2.7,8.2])k.box(u,.2,0,22.6,1.1,.6,stone);k.box(0,.25,22.6,23.6,20,.7,white);k.box(0,.15,14.6,15.3,20,.4,white)})
   // ---- the porch: three arches, a terrace over them, the riders
   const P=41,w=5
   k.box(0,37,1.5,2.1,24,9.2,stone)
   if(near){
     for(const u of [-1,0,1])k.arch(u*6.9,P,2,8,12.6,6.9,w,1.9,stone,{n:5,trim:white,out:.32})
     for(const s of [-1,1]){k.box(s*11.5,P-1,1.5,13.4,2.5,2.9,stone);k.box(s*11.5,38,2,12.6,2.2,2.2,stone);k.at(s*12.4,0,39.6,s*90,()=>k.arch(0,.2,2,7.6,12.6,4.6,3.2,1.6,stone,{n:4,trim:white,out:.26}))
       for(const e of [-1,1])for(const j of [-.32,.32])k.cyl(s*3.45+e*.62,P-.4+j*1.7,2,7.5,.24,white)
       k.box(s*3.45,P-.8,7.4,8.1,2.2,2.2,white)}
     k.box(0,38.1,2,12.6,20,.6,shade);for(const u of [-1,0,1])win(u*6.9,38.5,2.1,7,2.8,'bronze #4b4335')
     for(let i=0;i<24;i++)k.box((i-11.5)*1.04,P+.15,12.1,12.7,.42,.6,white)
   }else for(const s of [-1,0,1,2])k.box(s*6.9-3.45,P-1,1.5,12.6,2.2,2,stone)
   k.box(0,38,12.6,13.6,25.6,7.6,white);k.box(0,P+.2,13.6,14.4,25.2,.5,stone)
   for(const s of [-1,1]){k.box(s*10.6,38.8,13.4,15.4,3,5.2,stone);k.at(s*10.6,15.4,38.8,0,()=>{
     k.ball(0,2,0,.62,.68,1.35,green);if(!near){k.ball(0,3.6,0,.5,1.4,.5,green);return}
     for(const e of [-1,1]){k.limb([e*.33,1.8,1],[e*.35,.9,e>0?1.5:.95],.2,green,{top:.12});k.limb([e*.35,.9,e>0?1.5:.95],[e*.35,e>0?.55:0,e>0?1.15:1],.12,green);k.limb([e*.33,1.9,-.95],[e*.35,.95,-1.25],.26,green,{top:.13});k.limb([e*.35,.95,-1.25],[e*.35,0,-1],.12,green)
       k.limb([e*.45,2.7,.1],[e*.66,1.6,.4],.2,green);k.limb([e*.66,1.6,.4],[e*.62,1,.1],.14,green)}
     k.limb([0,2.2,1],[0,3.3,1.6],.4,green,{top:.24});k.limb([0,3.3,1.55],[0,2.95,2.2],.22,green,{top:.14});k.limb([0,2.2,-1.3],[0,1,-1.75],.16,green)
     k.limb([0,2.6,-.1],[0,3.6,-.05],.3,green,{top:.33});k.ball(0,4.12,0,.2,.26,.22,green);k.limb([-.3,3.6,0],[-.75,s>0?4.4:3.5,.3],.12,green);k.limb([.3,3.6,0],[.35,3,.55],.12,green)
     if(s>0)k.bar([-.75,4.3,.3],[-1,5.9,.5],.045,green);else{k.bar([-.8,2.4,.35],[-.75,4,.32],.045,green);k.box(-.75,.32,3.6,3.7,.4,.06,green)}
   })}
   k.steps(0,43.6,0,21,5.6,near?10:4,near?.2:.5,near?.4:1,stone,{side:true})
   for(const s of [-1,1])k.box(s*11.4,43.4,0,1.6,1.7,5.6,stone)
   // ---- the choir, its chapels and the tower of the bells, 84 m high
   if(near){
     k.at(0,0,-29,180,()=>{k.ring(9,15.4,i=>{win(0,.05,3,6.4,1.5);hood(0,.12,6.4,1.9,.26);k.box(2.7,-.1,0,10,.9,.7,stone);k.box(0,-.02,9.3,10.1,5.2,.6,white)},{from:-84,to:84});k.ring(9,12.4,i=>{win(0,.05,14.6,19.6,1.5);hood(0,.12,19.6,1.9,.26);k.box(2.15,-.06,12,23.4,.6,.6,white);k.box(0,-.02,23,24,4.4,.6,white)},{from:-84,to:84})})
     for(const s of [-1,1])k.at(s*12.4,0,-21,s*90,()=>{for(const u of [-4,0,4]){win(u,.12,14,19.5,1.5);hood(u,.18,19.5,1.9,.24)}k.box(0,.1,25.8,27,15,.7,white)})
   }
   k.at(0,0,-39.4,0,()=>{
     k.box(0,0,0,58,8.6,near?8.6:11,stone);k.box(0,0,0,12,11,10,stone);k.box(0,0,40.6,41.6,9.6,9.6,white);k.box(0,0,57,58.4,10.2,10.2,white)
     k.box(0,0,58.4,64,7.4,7.4,stone);k.box(0,0,63.6,64.4,8.2,8.2,white)
     k.revolve(0,0,[[64.4,4.1],[67.5,3.9],[70.4,3.1],[72.6,1.9],[73.8,1.2]],stone);k.cyl(0,0,73.8,78.6,near?.62:1,near?shade:stone);k.cyl(0,0,78.4,79,1.3,white);k.dome(0,0,79,1.1,2.6,stone);k.box(0,0,81.2,84,.18,.18,'bronze');k.box(0,0,82.7,82.95,1.1,.18,'bronze')
     if(near)for(const s of [-1,1])for(const t of [-1,1]){k.box(s*4.1,t*4.1,0,59.6,1.5,1.5,stone);k.pyramid(s*4.1,t*4.1,59.6,3.4,1.7,1.7,white)}
     if(!near)return
     k.ring(8,1.02,()=>k.cyl(0,0,73.8,78.5,.17,white))
     for(let t=0;t<4;t++)k.at(0,0,0,t*90,()=>{
       for(const m of [-1,0,1]){k.box(m*2.1,4.32,43,54,1.35,.12,deep);k.disc(m*2.1,54,4.32,.675,.12,deep);hood(m*2.1,4.42,54,1.7,.24)
         for(const e of [-.5,.5])k.cyl(m*2.1+e*2.1,4.5,42.4,54,.2,white)
         win(m*1.9,3.74,59.6,62,.8);win(m*2.1,4.34,30,36,.9,m?shade:deep)}
       k.box(0,4.45,47.6,48.1,6.4,.3,white);for(let i=0;i<9;i++)k.box((i-4)*1.05,4.75,56.5,57,.42,.5,white)
       for(const y of [16,27])k.box(0,4.4,y,y+.6,8.8,.4,white);k.box(0,4.35,18.6,24.5,.7,.1,deep)
     })
   })
 }
}
