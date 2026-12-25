// The Hungarian Parliament on the bank of the Danube: a Gothic palace that is the
// same to the left and to the right, because it was made for two houses, with a
// dome of 96 m over the crown of Saint Stephen between them.
const stone='limestone #e6dfcf|ddd5c3|ece6d8|d6cdb9',light='limestone #f0ebdf',shade='limestone #b8ae9b',deep='limestone #2b2826',glass='glass-tinted #30363c',roof='pantile #7c4337|733d32|864a3d',rib='limestone #d9cdb8',gold='gold #cf9f3c'
const {sin,cos,PI,sqrt,abs}=Math
export default {
 id:'hungarian-parliament',name:'Hungarian Parliament Building',words:'orszaghaz budapest parliament danube hungary',city:'Budapest',country:'Hungary',
 at:[47.507072,19.045923],heading:276.4,year:1904,sea:104,spare:26,foot:{p:[[-134,34],[-96,34],[-94,26],[-30,26],[-28,52],[28,52],[30,26],[94,26],[96,34],[134,34],[134,-30],[96,-30],[30,-34],[26,-56],[-26,-56],[-30,-34],[-96,-30],[-134,-30]]},
 source:'Hungarian National Assembly; Wikipedia, Hungarian Parliament Building (96 m high, 268 m long, 123 m wide)',
 dims:[{what:'height of the dome',m:96,along:'y'},{what:'length',m:268,along:'u',from:4,to:12},{what:'width',m:118.4,along:'v',from:.4,to:1.4}],
 view:{eye:[-150,2,250],look:[-6,28,0],lens:32,hour:17.5,near:[-18,2,78]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=glass)=>{k.box(u,v,y,Y,w,.12,look);k.gable(u,v,Y,w*.9,w,.12,look)}
   const pin=(u,v,y,h,w)=>{if(!near){k.pyramid(u,v,y,h,w*1.3,w*1.3,light);return}k.box(u,v,y,y+h*.4,w,w,stone);k.pyramid(u,v,y+h*.4,h*.6,w*1.25,w*1.25,light)}
   // A wall in n bays: open arches below, two rows of windows, pinnacles.
   const front=(l,n,h,o={})=>{
     if(!near)return
     const b=l/n
     k.box(0,.2,6.6,7.2,l,.5,light);k.box(0,.25,h-1.4,h,l,.6,light);k.box(0,.14,h*.6,h*.6+.5,l,.3,light)
     for(let i=0;i<=n;i++){const u=(i-n/2)*b;k.box(u,.4,0,h+.2,.9,1,stone);pin(u,.4,h+.2,5.4,.85)}
     for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b,w=(b-.9)*.62;slit(u,.05,1.2,4.6,w,o.arcade?deep:glass);slit(u,.05,8.6,h*.6-3,w);if(k.level>1)k.box(u,.14,8.6,h*.6-1.6,.16,.12,light);slit(u,.05,h*.6+1.6,h-4.4,w);k.box(u,.14,h*.6+1.6,h-3.4,.16,.12,light);k.gable(u,.25,h,1.8,b*.6,.3,light)}
   }
   const block=(u,v,W,L,h,r,turn=0)=>{k.box(u,v,0,h,W,L,stone);k.gable(u,v,h-.3,r,(turn?L:W)-1,(turn?W:L)-1,roof,{turn})}
   // A slim tower with a helmet and four small ones around it.
   const tower=(u,v,w,h,H)=>{k.box(u,v,0,h,w,w,stone);k.pyramid(u,v,h,H-h,w*.94,w*.94,roof);if(!near)return
     k.box(u,v,h-1,h,w*1.16,w*1.16,light);for(const a of [-1,1])for(const b of [-1,1])pin(u+a*w*.48,v+b*w*.48,h-.4,(H-h)*.5,w*.19)
     for(let t=0;t<4;t++)k.at(u,0,v,90*t,()=>{slit(0,w/2+.04,h-7.4,h-3,w*.42);k.box(0,w/2+.12,h-7.4,h-2,.14,.1,light)});k.cyl(u,v,H-.6,H+1.4,.09,gold)}
   k.mirror(()=>{
     // ---- one wing: the long range on the river, the chamber, the end with four towers
     block(63,18,70,16,24,8.4,90);k.at(63,0,26,0,()=>front(66,13,24,{arcade:1}))
     block(63,-21,70,15,24,7.4,90);k.at(63,0,-28.6,180,()=>front(66,13,24))
     block(115,2,37.6,62,26,9,0);k.box(115,2,25,34,20,26,stone);k.gable(115,2,34,9,20,26,roof)
     k.at(115,0,33.1,0,()=>front(26,5,26));k.at(115,0,-29.1,180,()=>front(26,5,26));k.at(133.9,0,2,90,()=>front(50,10,26))
     for(const [u,v] of [[98.6,31],[131.4,31],[98.6,-27],[131.4,-27]])tower(u,v,5.2,37,56)
     // The chamber: a high roof between four turrets, a wheel of glass in its gable.
     k.box(56,-2,0,34,27,27,stone);k.gable(56,-2,33.8,14.6,27,27,roof);if(near)for(const a of [-1,1])for(const b of [-1,1])tower(56+a*13.4,-2+b*13.4,3.4,38,52)
     if(near)for(const t of [0,180])k.at(56,0,-2,t,()=>{k.gable(0,13.5,33.8,15.4,27.6,.8,stone);k.disc(0,38.4,13.95,3,.14,glass);k.disc(0,38.4,14,3.1,.24,light,{hole:.86});for(const s of [-1,1])k.beam([s*13.9,33.9,14],[0,49.4,14],.5,light,.7);for(const u of [-8,0,8])slit(u,13.56,25.6,30.4,3.4);pin(0,13.5,49,6,.9)})
     if(near){k.at(69.55,0,-2,90,()=>{for(const u of [-8,0,8])slit(u,.04,25.6,30.4,3.4)});for(const u of [84,34])k.box(u,-2,0,20,3,34,stone);for(let i=0;i<4;i++)k.box(38+i*17,18,30,34,1.4,2.2,stone)}
     // The middle: two towers beside the dome.
     tower(25.4,27,6,40,64);tower(23,-30,5,36,54)
     block(14,33,23,20,28,8.4)
   })
   // ---- the middle steps ahead to the river: a high gable between, terraces, stairs
   k.box(0,40,0,30,30,19,stone);k.gable(0,40,29.8,11,26,19,roof);k.at(0,0,49.6,0,()=>{
     front(30,6,28,{arcade:1});k.gable(0,-.4,28,14,17,1,stone);if(near){k.disc(0,33.4,.16,2.5,.14,glass);k.disc(0,33.4,.24,2.7,.2,light,{hole:.84});for(const s of [-1,1])k.beam([s*8.6,28,.2],[0,42.2,.2],.5,light,.7);pin(0,-.4,41.6,6,1)}
     for(const s of [-1,1]){k.box(s*15.4,-1,0,33,3,4,stone);pin(s*15.4,-1,33,11,2.6)}})
   k.box(0,55.6,0,near?5.4:5.6,54,6.6,stone);if(near){k.at(0,0,58.9,0,()=>{for(let i=0;i<13;i++)slit((i-6)*4,.02,1,3.2,1.9,deep);k.balustrade([-27,0],[27,0],5.4,light,{high:1.1,every:.6})})
     for(const s of [-1,1]){k.box(s*62,31,0,5.4,70,9,stone);k.at(s*62,0,35.5,0,()=>{for(let i=0;i<17;i++)slit((i-8)*4,.02,1,3.2,1.9,deep);k.balustrade([-34.6,0],[34.6,0],5.4,light,{high:1.1,every:1})})}}
   else for(const s of [-1,1])k.box(s*62,31,0,5.4,70,9,stone)
   // The way in from the square, with two lions.
   block(0,-40,40,24,26,9,90);k.at(0,0,-52.1,180,()=>{front(38,8,26);if(near){for(const u of [-5,0,5])slit(u,.2,0,6,3,deep);for(const s of [-1,1]){k.box(s*13,4,0,1.6,2.2,4.6,light);k.ball(s*13,2.3,4,.55,.6,1.5,'bronze #4e5a48');k.ball(s*13,3,5.3,.5,.55,.5,'bronze #4e5a48')}}})
   k.steps(0,-55.8,0,24,7,near?10:3,near?.2:.6,near?.5:1.8,light,{side:true})
   k.box(0,0,0,30,44,66,stone);k.gable(0,20,29.6,9,20,26,roof);k.gable(0,-20,29.6,9,20,26,roof)
   // ---- the dome: sixteen sides, a ring of piers with arches, ribs of stone on the tiles
   k.cyl(0,0,28,39,18.6,stone);k.cyl(0,0,38.4,39.6,19.2,light);k.cone(0,0,39.4,45,18.6,roof,{top:0});k.cyl(0,0,38,56,11.6,stone);k.cyl(0,0,55,56.6,12.5,light)
   const R=11.4,c=9,Q=R+c,rise=20.4,line=n=>Array.from({length:n+1},(_,i)=>{const y=rise*i/n*(1.1-.1*i/n);return [56.4+y,Math.max(1.3,sqrt(Q*Q-y*y*.92)-c)]})
   k.revolve(0,0,line(near?8:4),roof);const T=56.4+rise
   k.cyl(0,0,T-.6,T+.8,2.5,light);k.cyl(0,0,T+.8,T+6,near?1.1:1.8,near?shade:stone);k.cyl(0,0,T+5.6,T+6.6,2.2,light);k.cone(0,0,T+6.6,95,1.7,stone);k.cyl(0,0,94,96,.12,gold);k.ball(0,95.2,0,.34,.34,.34,gold)
   if(near){
     const l=line(8)
     k.ring(16,0,()=>{for(let i=0;i<8;i++)k.beam([0,l[i][0],l[i][1]+.05],[0,l[i+1][0],l[i+1][1]+.05],.62-.03*i,rib,.5)
       k.box(0,18.8,24,42,1.3,2,stone);pin(0,19,42,10.4,1.25);k.beam([0,42.5,18.4],[0,50.4,12.2],.6,stone,1);k.box(0,12,39,57,1,1.2,stone);pin(0,12.2,57,7.6,.95)})
     k.ring(16,18.6,()=>{slit(0,.05,31.4,35.4,2.6);k.gable(0,.2,39.2,3,4.6,.5,light)},{from:11.25,to:371.25})
     k.ring(16,11.6,()=>{slit(0,-.1,45,51.6,2.2);k.box(0,0,45,52.6,.18,.16,light);k.gable(0,0,55.6,3.4,3.6,.5,light)},{from:11.25,to:371.25})
     k.ring(8,1.9,()=>{k.cyl(0,0,T+.8,T+5.8,.2,light);k.cone(0,.2,T+6.4,T+9.4,.26,light)})
   }
   for(let i=0;near&&i<12;i++)k.lamp((i-5.5)*20,6,36,.22)
 }
}
