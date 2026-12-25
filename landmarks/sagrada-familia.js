// The Sagrada Família with the tower of Jesus, as Barcelona has it since 2026.
// Ahead is the front of the Nativity, Gaudí's own, grown over with leaves of stone;
// behind is the bony front of the Passion; the front of the Glory is still missing.
const old='sandstone #b39a76|a68d69|bfa783|9b8260',young='sandstone #d0bf9f|c7b593|d9caac',pale='limestone #ddd2bd|d5c9b2|e6dcc9',shade='sandstone #8d7758',deep='limestone #2b2520',glass='glass-tinted #33424e',white='porcelain #f2efe6',gold='gold #d8a93f',red='ceramic-tile #b5402f',green='ceramic-tile #4f7a4b'
const C=-12,{sin,cos,PI}=Math // where the arms of the church cross
export default {
 id:'sagrada-familia',name:'Sagrada Família',words:'sagrada familia gaudi basilica temple expiatori barcelona',city:'Barcelona',country:'Spain',
 at:[41.403569,2.174342],heading:45,year:2026,sea:44,foot:{p:[[-54,-20],[-44,-38],[8,-40],[10,-24],[53,-24],[53,24],[10,24],[8,40],[-44,38],[-54,20]]},
 source:'Junta Constructora del Temple Expiatori de la Sagrada Família; Wikipedia, Sagrada Família (Jesus 172.5 m, Mary 138 m, Evangelists 135 m, bell towers 98 to 120 m; cross 17 m high and 13.5 m wide)',
 dims:[{what:'height of the tower of Jesus',m:172.5,along:'y'},{what:'width of its cross',m:13.5,along:'u',from:163,to:166},{what:'length',m:107.9,along:'u',from:3,to:8}],
 view:{eye:[74,1.7,152],look:[-4,72,0],lens:22,hour:10.5,near:[-9,1.7,58]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=deep)=>{k.box(u,v,y,Y,w,.14,look);k.gable(u,v,Y,w*1.1,w,.14,look)}
   // A tower like a spindle: wide for long, then quickly narrow. t: 0 at its foot, 1 at its top.
   const slim=t=>1-.18*t-.5*t**3
   const spindle=(y,Y,r,look,n)=>k.revolve(0,0,Array.from({length:n+1},(_,i)=>[y+(Y-y)*i/n,r*slim(i/n)]),look)
   // One of the bell towers: long slots with slanting stones, a mitre of mosaic.
   const bell=(u,v,h,r,look,turn)=>k.at(u,0,v,turn,()=>{
     const top=h*.84;spindle(0,top,r,look,near?9:2)
     if(!near){k.cone(0,0,top,h,r*.42,red);return}
     k.ring(8,0,i=>{for(let j=0;j<10;j++){const t=.3+j*.066;const y=t*top,q=r*slim(t);k.box(0,q-.08,y+(i%2)*top*.02,y+(i%2)*top*.02+top*.046,q*.2,.3,deep,{tilt:-3});if(k.level>1)k.box(0,q+.1,y+top*.014,y+top*.02,q*.4,.5,look,{tilt:24})}})
     k.ring(8,0,()=>{for(let j=0;j<3;j++){const a=.26+j*.24,b=a+.24;k.beam([0,a*top,r*slim(a)+.05],[0,b*top,r*slim(b)+.05],.34,look,.4)}},{from:22.5,to:382.5})
     // The pinnacle: a stem with knots, a shield with a cross, white balls around it.
     const q=r*.33;k.cyl(0,0,top,top+(h-top)*.55,q*1.05,gold,{top:q*.6});k.cyl(0,0,top+(h-top)*.18,top+(h-top)*.24,q*1.35,red);k.cyl(0,0,top+(h-top)*.36,top+(h-top)*.42,q*1.15,green)
     const m=top+(h-top)*.72;k.disc(0,m,0,q*1.5,q*.7,red,{high:1.25});k.disc(0,m,0,q*1.05,q*.9,gold,{high:1.25});k.box(0,0,m-q*1.4,m+q*1.4,q*.3,q,white);k.box(0,0,m-q*.15,m+q*.15,q*2,q,white)
     for(let i=0;i<10;i++){const a=i*PI/5;k.ball(q*1.7*sin(a),m+q*2*cos(a),0,q*.3,q*.3,q*.3,white)}
     k.ball(0,h-q*.45,0,q*.5,q*.45,q*.5,white)
   })
   // ---- the body: nave to the right, apse to the left, transept from front to front
   k.box(24,0,0,45,58,30,young);k.box(24,0,0,30,58,44,young);k.gable(24,0,45,12,28,58,'limestone #b9ab90',{turn:90})
   k.box(C,0,0,48,30,58,young);k.gable(C,0,48,11,28,56,'limestone #b9ab90')
   k.cyl(C-16,0,0,34,25,old);k.cyl(C-15,0,30,50,17,young,{top:14})
   k.box(-1,0,0,8,107,46,young);for(const s of [-1,1]){k.box(-43,s*27,0,20,20,20,young);if(near){for(const [u,v,t] of [[-43,s*37,s>0?0:180],[-53,s*27,270]])k.at(u,0,v,t,()=>{for(const m of [-6,0,6]){slit(m,.05,5,13,2.2,glass);k.gable(m,.05,17,4,4.6,.6,young)}k.box(0,.1,16.4,17.2,20,.6,pale)})}
     k.revolve(-43,s*27,near?[[20,9.6],[30,8],[38,4.6],[43,1.2]]:[[20,9.6],[43,1.2]],young)}
   // ---- the middle: four Evangelists around Jesus, Mary over the apse
   const great=(u,v,y,Y,r,n,rows,w)=>k.at(u,0,v,0,()=>{
     k.revolve(0,0,Array.from({length:n+1},(_,i)=>{const t=i/n;return [y+(Y-y)*t,r*(1-.3*t-.36*t**2.4)]}),pale)
     if(!near)return
     k.ring(w,0,i=>{for(let j=0;j<rows;j++){const t=(j+.12+(i%2)*.42)/rows*.93,T=t+.84/rows,q=r*(1-.3*t-.36*t**2.4),a=y+(Y-y)*t,h=(Y-y)*(T-t);k.box(0,q-.1,a,a+h*.72,q*.15,.36,'glass-tinted #46525a');if(k.level>1)k.gable(0,q-.14,a+h*.72,h*.24,q*.27,.3,glass);k.box(0,q+.04,a-h*.1,a-.02,q*.3,.5,pale)}})
     k.ring(w,0,()=>{for(let j=0;j<3;j++){const g=t=>[0,y+(Y-y)*t,r*(1-.3*t-.36*t**2.4)+.1];k.beam(g(j/3),g((j+1)/3),.5,pale,.5)}},{from:180/w,to:360+180/w})
   })
   great(C,0,44,153,10.4,near?10:3,8,12)
   for(const s of [-1,1])for(const t of [-1,1]){
     const u=C+s*13.4,v=t*13.4;great(u,v,40,122,6,near?8:2,5,8)
     // The angel, the lion, the bull and the eagle, wings up.
     k.at(u,0,v,t>0?0:180,()=>{k.cyl(0,0,121.6,125,2.2,white,{top:1.3});k.ball(0,127,0,1.5,2.5,1.5,white);if(near){k.ball(0,130,.5,.8,1,.9,white);for(const e of [-1,1]){k.ball(e*2,129.4,-.3,.6,4,1.3,white,{tilt:0});k.ball(e*1.4,126.6,.4,.7,1.8,.8,white)}k.cone(0,0,130.6,135,.4,white)}else k.cone(0,0,128,135,1.6,white)})
   }
   great(C-29,0,40,127,7.6,near?8:2,6,10)
   k.at(C-29,0,0,0,()=>{k.cyl(0,0,126.6,131,2.4,white,{top:.5});if(near){for(let i=0;i<6;i++){const a=i*PI/6;k.bar([3.7*cos(a),134.2+3.7*sin(a),0],[-3.7*cos(a),134.2-3.7*sin(a),0],.34,'porcelain #fbf7e8')}k.ring(3,1.6,()=>k.limb([0,127,0],[0,132.5,.2],.16,gold));k.glow(0,134.2,0,1.3)}else k.ball(0,134.2,0,3.2,3.8,1.2,white)})
   // The cross of four arms, white and hollow, over Jesus.
   k.at(C,0,0,0,()=>{k.cyl(0,0,152.6,156.6,3.6,pale,{top:2.4});k.cyl(0,0,156,172.5,1.7,white,{top:2.1});for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{k.bar([0,164.6,1],[0,164.6,6.75],1.5,white,{top:2.05});if(near){k.disc(0,164.6,6.78,1.5,.1,glass);for(let j=0;j<4;j++){k.box(0,1.98,157.6+j*1.3,158.5+j*1.3,1,.2,glass);k.box(0,2.02,167.6+j*1.1,168.4+j*1.1,1.1,.2,glass)}}});if(near)k.cyl(0,0,172.45,172.5,1.5,glass)})
   // ---- the Nativity: 1892 to 1930
   const F=33
   for(const [u,h] of [[-13.2,98],[-4.7,107],[4.7,107],[13.2,98]]){bell(C+u,F-1,h,4.35,old,0);bell(C+u*1.02,-F+1,h+(h>100?5:9),4.35,young,180)}
   k.at(C,0,F,0,()=>{
     k.box(0,-1,0,30,37,5,old)
     // Hope, Love, Faith: three caves under gables that drip.
     for(const [u,w,h,g] of [[0,9.4,13,27],[-12.6,6.6,9,15],[12.6,6.6,9,15]]){
       k.gable(u,2.4,h,g,w+4.6,6.6,old);k.box(u-w/2-1.2,2.4,0,h,2.4,6.6,old);k.box(u+w/2+1.2,2.4,0,h,2.4,6.6,old)
       if(!near){k.box(u,2.6,0,h,w,6.4,shade);continue}
       for(let i=0;i<4;i++){const q=w*(1-i*.15);k.box(u,5.75-i*.02+i*.03,0,h*.92,q,.1,i===3?deep:i%2?shade:old);k.gable(u,5.76+i*.03,h*.92,q*1.35,q,.1,i===3?deep:i%2?shade:old)}
       k.box(u,6,0,h*.52,w*.4,.2,'bronze #4c5a3f');k.cyl(u,6.4,0,h*.62,.4,old,{top:.3})
       // Leaves, birds, people, clouds: balls of stone along the edges.
       for(let i=0;i<64;i++){const s=i%2?1:-1,t=k.random(),o=k.random(),x=(w/2+2.2)*(1-t)*(.5+.5*o),r=.32+k.random()*.62;k.ball(u+s*x,h+g*t*.93-o*.2,5.75+k.random()*.7,r,r*(.8+k.random()*.7),r*.8,k.random()<.25?shade:old)}
       for(let i=0;i<16;i++){const s=i%2?1:-1,t=k.random();k.cone(u+s*(w/2+2.2)*(1-t)*.96,6,h+g*t*.9,h+g*t*.9+.01+1+k.random()*2,.3,old);{const x=u+s*w*(.12+.3*k.random()),y=h*(.55+k.random()*.75);k.cyl(x,6.2,y,y+1.4,.3,old,{top:.2});k.ball(x,y+1.6,6.2,.17,.2,.17,old)}}
     }
     // The tree of life, a cypress with white doves.
     k.cyl(0,2,38,41,1.7,old);k.cone(0,2,40.4,52.5,2.7,green);if(near){for(let i=0;i<14;i++){const t=k.random()*.8,a=k.random()*2*PI;k.ball(2.6*(1-t)*sin(a),41.4+t*10,2+2.6*(1-t)*cos(a),.36,.22,.5,white)}k.box(0,2,52,55,.4,.4,red);k.box(0,2,53.6,54,2,.4,red)
       for(const u of [-9,9])k.beam([u*.48,55,-1],[-u*.48,55.6,-1],1.3,old,1);k.box(0,-1,33,50,7,3,shade);for(const e of [-1,1])for(let i=0;i<3;i++)slit(e*4.6*(i?1:.45),2.6+.8-(i?2.8:0),32+i*4,35+i*4,1.2)
       for(let i=0;i<8;i++)k.at((i-3.5)*5,0,2.4,0,()=>{k.cone(0,0,29.5,35+k.random()*3,.8,old)})}
   })
   // ---- the Passion: bare walls, slanting columns like bones
   k.at(C,0,-F,180,()=>{
     k.box(0,-1,0,30,37,5,young);k.gable(0,3,21,8.4,41,8.6,young);k.gable(0,1,35,8,36,3,young)
     if(!near){k.box(0,3,0,20,34,.6,shade);return}
     for(const s of [-1,1])for(const [u,U] of [[17.6,13.6],[10.4,8.6],[3.6,3.2]]){k.bar([s*u,0,9.6],[s*U,22+(18-U)*.34,4.6],.95,young,{top:.6});k.cyl(s*u,9.6,0,.8,1.5,young)}
     for(const [u,w,h] of [[0,7,11],[-12,5,8],[12,5,8]]){k.box(u,1.6,0,h,w,.2,deep);k.gable(u,1.6,h,w*.5,w,.2,deep);k.box(u,1.75,0,h*.8,w*.72,.2,'bronze #5c5340')}
     for(let i=0;i<14;i++){const u=(i-6.5)*2.5;k.bar([u,29.6-Math.abs(u)*.1,2.6],[u*.94,42-Math.abs(u)*.42,2.2],.42,young,{top:.3})}
     k.beam([-18,34.6,2.6],[0,43.4,2.6],1.4,young,1.4);k.beam([18,34.6,2.6],[0,43.4,2.6],1.4,young,1.4)
     for(const [u,y] of [[0,17.6],[-5,14],[5,14],[-9,10],[9,10],[-3,12.6],[3,12.8]])for(const e of [-.7,.7])k.figure(u+e,y,2.2,2.7,young)
     k.box(0,2.2,15.4,22.4,.3,.3,'steel-painted #54483c');k.box(0,2.2,20.4,20.7,3.6,.3,'steel-painted #54483c')
   })
   if(!near)return
   // ---- walls of the nave: tall windows, gables, fruit of Murano glass on top
   for(const s of [-1,1])k.at(0,0,s*22,s>0?0:180,()=>{
     for(let i=0;i<6;i++){const u=s*(10.8+i*7.6)
       slit(u,.08,9,16.6,3.4,glass);k.disc(u,22.4,.1,1.7,.2,glass);k.disc(u,22.4,.2,2,.2,pale,{hole:.86});k.box(u,.15,9,20,.24,.2,pale)
       k.gable(u,0,30,8,6.2,1.6,young);k.disc(u,32.6,.86,1.1,.12,deep);k.cyl(u,0,37.6,39.4,.3,pale);const fruit=[red,'ceramic-tile #d98b2f',green,'ceramic-tile #7d5a8c'][i%4];k.ball(u,40.6,0,1.1,1.4,1.1,fruit);for(const e of [-.9,.9])k.ball(u+e,39.4,.3,.7,.8,.7,fruit)
       slit(u,-6.92,33,40,3.2,glass);k.box(u,-6.85,33,42,.2,.2,pale);k.gable(u,-7.4,44.4,7,6.6,1.4,pale);k.cone(u+3.8,-7,44,56,.9,pale);k.ball(u+3.8,56.4,-7,.55,.7,.55,i%2?gold:red)
       k.box(u+3.8,.4,0,30,1.2,1.4,young);k.cone(u+3.8,.4,30,36,.8,young)}
     for(const e of [-1,1]){const u=s*C+e*18.6;k.box(u,8,0,26,5,6,young);k.cone(u,8,26,38,2,young);slit(u,11.05,8,18,2)}
   })
   k.at(52.9,0,0,90,()=>{for(const u of [-15,-7.5,0,7.5,15])slit(u,.2,10,u?24:32,3.6,glass);k.box(0,.15,8,9,44,.5,pale)})
   // ---- the apse: seven chapels, spires with leaves and buds
   k.at(C-16,0,0,270,()=>k.ring(9,25,i=>{slit(0,.06,7,18,3,glass);k.box(0,.1,7,18,.2,.2,old);k.gable(0,-.4,30,9,6.6,1.6,old);k.cone(0,-.4,38,48,.7,old);k.box(4.3,.2,0,33,1.7,2,old);k.cone(4.3,.2,33,44,1,old);k.ball(4.3,44.4,.2,.6,.9,.6,green);k.disc(0,25,.1,1.6,.2,deep)},{from:-96,to:96}))
   for(const s of [-1,1])k.at(-43,0,s*27,s>0?0:180,()=>k.ring(12,9.2,()=>{k.cone(0,-.5,20,26,.9,young);k.box(0,-1.2,23,26.6,1,.7,glass,{tilt:-10})}))
 }
}
