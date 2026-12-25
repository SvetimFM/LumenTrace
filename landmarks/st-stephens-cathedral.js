// St Stephen's in Vienna: a steep roof of glazed tiles in zigzags, one tower that was
// finished in 1433 and tapers from the ground to its tip, one that never was, and the
// two old towers of the pagans at the west front.
const stone='limestone #b7ab97|a99d89|c2b7a4|9c907d',light='limestone #c9bfad',shade='limestone #857a69',deep='limestone #272420',glass='glass-tinted #2c333b',copper='copper-patina #86a99a',gold='gold #d2a243',tile='ceramic-tile #8a8f86',white='ceramic-tile #e4dfcf',green='ceramic-tile #4d7a56',black='ceramic-tile #35373a',yellow='ceramic-tile #d1a548'
const {sin,cos,PI,abs}=Math
export default {
 id:'st-stephens-cathedral',name:"St Stephen's Cathedral",words:'stephansdom st stephens cathedral vienna wien steffl gothic roof tiles',city:'Vienna',country:'Austria',
 at:[48.208462,16.373192],heading:305.1,year:1433,sea:171,foot:{p:[[-20,54],[20,54],[20,4],[35,2],[35,-18],[20,-20],[18,-54],[-18,-54],[-20,-20],[-35,-18],[-35,2],[-20,4]]},
 source:'Dompfarre St. Stephan; Wikipedia, St. Stephen\'s Cathedral, Vienna (south tower 136.4 m, north tower 68.3 m, 107 m long, 70 m wide over the towers, western towers 65.6 m, 230 000 roof tiles); outline from OpenStreetMap',
 dims:[{what:'height of the southern tower',m:136.4,along:'y'},{what:'length',m:107,along:'v',from:4,to:12},{what:'width over the two towers',m:70,along:'u',from:14,to:20}],
 view:{eye:[-92,1.7,96],look:[-8,54,-4],lens:22,hour:15.5,near:[-10,1.7,88]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=glass,h=w)=>{k.box(u,v,y,Y,w,.12,look);k.gable(u,v,Y,h,w,.12,look)}
   const bay=(u,v,y,Y,w,n=3)=>{slit(u,v,y,Y,w);for(let i=1;i<n;i++)k.box(u-w/2+w*i/n,v+.1,y,Y+w*.3,.2,.16,light);k.disc(u,Y+w*.2,v+.1,w*.22,.14,light,{hole:.7})}
   const pin=(u,v,y,h,w)=>{if(!near){k.pyramid(u,v,y,h,w*1.2,w*1.2,stone);return}k.box(u,v,y,y+h*.4,w,w,stone);k.pyramid(u,v,y+h*.4,h*.6,w*1.24,w*1.24,light)}
   // ---- the hall: one roof over three naves, a lower one over the choir
   const E=25,R=62,W=19.4 // eaves, ridge, half the width
   k.box(0,16,0,E,near?37.6:39,74,stone);k.gable(0,16.4,E,R-E,W*2,73,tile);k.box(0,-34,0,23,33,29,stone);k.gable(0,-31,23,26,34.4,30,tile)
   for(const u of [-11,0,11])k.at(u,0,-45,180,()=>{const d=u?0:3.6;k.cyl(0,-2,0,23,5.6,stone);k.box(0,-2+d/2,0,23,11,d+.1,stone);k.cyl(0,-2+d,0,23,5.5,stone);if(u)k.cone(0,-2,23,33,5.9,tile);else k.cone(0,1,23,45,6.4,tile)
     if(near)for(const a of [-60,0,60])k.at(0,0,-2+d,a,()=>{bay(0,5.46,6,17,2.6,2);k.at(0,0,0,30,()=>{k.box(0,5.8,0,22,1.2,1.6,stone);pin(0,5.8,22,5.4,1)})})})
   if(near){
     // Zigzags of glazed tiles, laid in bands along both slopes.
     const at=(s,v,t)=>[s*(W*(1-t)+.12),E+(R-E)*t+.1,v],n=22,l=72/n
     for(const s of [-1,1])for(const [t,h,c] of [[.03,.05,black],[.12,.075,white],[.215,.07,green],[.305,.075,yellow],[.4,.075,white],[.495,.07,black],[.585,.075,white],[.68,.07,green]])for(let i=0;i<n;i++){const a=-19.4+i*l,p=i%2?.085:0,q=.085-p;k.quad(at(s,a,t+p),at(s,a+l,t+q),at(s,a+l,t+q+h),at(s,a,t+p+h),c)}
     for(const s of [-1,1])for(const [t,c] of [[.88,yellow],[.94,black]])k.quad(at(s,-19.4,t),at(s,52.6,t),at(s,52.6,t+.025),at(s,-19.4,t+.025),c)
     // On the choir: the eagle on the south, plain lozenges on the north.
     const on=(s,v,t)=>[s*(17.2*(1-t)+.12),23+26*t+.1,v];for(const s of [-1,1])for(let i=0;i<7;i++)for(let j=0;j<3;j++){const v=-43+i*3.8+(j%2)*1.9,t=.2+j*.24;k.quad(on(s,v-1.3,t),on(s,v,t-.09),on(s,v+1.3,t),on(s,v,t+.09),j%2?white:black)}
     k.box(0,16.4,R-.2,R+.5,.5,73,copper)
   }
   // ---- the long sides: tall windows, a buttress and a gable for each bay
   for(const s of [-1,1])k.at(0,0,0,s*90,()=>{const x=v=>-s*v;if(!near)return
     for(let i=0;i<5;i++){const v=6.6+i*9;if(i<5&&v<46){k.at(x(v),0,18.9,0,()=>{bay(0,0,6.6,17.4,4.6,4);
       // Four gables high before the roof, full of stone lace.
       k.gable(0,-.3,E-1,15.6,8.4,.7,stone);for(const e of [-1,1])k.beam([e*4.4,E-1.2,.2],[0,E+15,.2],.45,light,.6);k.disc(0,E+4,.12,1.8,.16,shade);k.disc(0,E+4,.2,1.9,.2,light,{hole:.8});for(const u of [-2.2,-1.1,0,1.1,2.2])k.box(u,.1,E+6-abs(u)*1.4,E+10.6-abs(u)*3,.3,.2,light);pin(0,-.2,E+14,4.6,.8)})}}
     for(let i=0;i<=5;i++){const v=2.1+i*9;k.box(x(v),20,0,E,1.5,3,stone);k.box(x(v),20.6,0,13,1.8,3.2,stone);pin(x(v),20.2,E,9,1.5)}
     k.box(x(26),19,E-1.4,E-.4,50,.7,light);k.box(x(26),19.1,4.4,5,50,.6,light);k.balustrade([x(1),19],[x(51),19],E-.4,light,{high:1.3,every:1})
     for(let i=0;i<3;i++){bay(x(-24-i*8.6),16.6,6,17,3.8,3);k.box(x(-20-i*8.6),17.4,0,22,1.4,2.6,stone);pin(x(-20-i*8.6),17.6,22,7,1.3)}
   })
   // ---- the western front: the giants' door between the towers of the pagans
   k.at(0,0,50.6,0,()=>{
     k.box(0,-1,0,33,near?37.6:39,4,stone);k.gable(0,-1.6,33,24,22,2.6,stone)
     for(const s of [-1,1])k.at(s*8.4,0,-.4,0,()=>{k.box(0,0,0,30,6.4,6.4,stone);k.cyl(0,0,29,52,near?3:3.2,stone);k.cone(0,0,51.6,65.6,3.3,near?light:stone);if(near){for(const y of [30,37,44,51.4])k.cyl(0,0,y,y+.6,3.4,light);k.ring(8,0,i=>{for(const y of [32,39,46]){k.box(0,2.98,y,y+3,.9,.14,deep);k.disc(0,y+3,2.98,.45,.14,deep)}k.gable(0,2.9,51.6,3,2.2,.6,light)});k.ball(0,65.4,0,.3,.4,.3,light)}})
     if(!near)return
     k.box(0,1.6,0,13.6,12.6,3.4,stone);k.box(0,1.7,13.4,14.4,13.4,3.8,light);slit(0,3.35,0,8.4,6,shade,3.8);for(let i=0;i<4;i++){k.disc(0,6.6,3.36+i*.02,2.9-i*.36,.1,i%2?light:shade);k.box(0,3.36+i*.02,0,6.6,(2.9-i*.36)*2,.1,i%2?light:shade)}k.box(0,3.5,0,5.6,3.4,.1,'oak #4a3827');k.figure(0,6.2,3.6,2,light)
     bay(0,1.06,18,27,6.6,5);k.box(0,1.1,16,17,17,.6,light);k.box(0,1.1,32,33,37,.7,light)
     for(const s of [-1,1]){k.at(s*14.6,0,1,0,()=>{bay(0,.05,9,20,4.4,4);k.disc(0,27.4,.05,1.9,.14,glass);k.disc(0,27.4,.12,2,.2,light,{hole:.84});k.box(0,.2,6.4,7,8,.5,light)});k.box(s*19.2,.6,0,33,1.6,3,stone);pin(s*19.2,.6,33,8,1.5)}
   })
   // ---- the southern tower, 136.4 m: every storey a little less wide than the last
   const tower=(high)=>{
     const lift=[[0,17,16.4],[17,34,15],[34,50,13.4]]
     for(const [y,Y,w] of lift)k.box(0,0,y,Y,near?w-1.4:w,near?w-1.4:w,stone)
     if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       for(const [y,Y,w] of lift){const v=w/2-.7;for(const u of [-w*.21,w*.21])bay(u,v+.05,y+4,Y-5.5,w*.24,2);k.box(0,v+.3,Y-1,Y,w+.3,.9,light);for(let i=0;i<4;i++)k.gable((i-1.5)*w*.23,v+.35,Y,2.2,w*.2,.3,light);k.box(0,v+.4,y,Y,1.1,1.1,stone);pin(0,v+.6,Y-1,6,.9)}
       for(const [y,Y,w] of lift){k.at(0,0,0,45,()=>{k.box(0,w*.66,y,Y,2.4,3,stone);pin(0,w*.7,Y-.6,10.4,1.6);for(const e of [-1,1])k.box(e*.8,w*.66+1.5,y+1,Y-2,.26,.3,light)})}})
   }
   k.at(-25.6,0,-8,0,()=>{
     tower();k.box(8,0,0,24,8,15,stone)
     if(!near){k.cyl(0,0,50,72,6.2,stone);k.cone(0,0,72,131,5.6,stone);k.cyl(0,0,128,136.4,.4,gold);for(const a of [-1,1])for(const b of [-1,1])k.pyramid(a*5.4,b*5.4,50,20,2.6,2.6,stone);return}
     k.cyl(0,0,50,72,4.9,stone);k.cone(0,0,72,132,4.6,stone)
     // Eight sides with high windows, a crown of gables, needles before the corners.
     k.ring(8,5,()=>{slit(0,-.3,53,66,2.5,deep,3);k.box(0,-.2,53,67,.2,.2,light);for(const e of [-1,1])k.beam([e*1.9,65.4,.3],[0,76,.1],.32,light,.4);pin(0,.1,75.4,3.4,.5)})
     k.ring(8,5.9,()=>{k.box(0,0,50,70,.95,1.5,stone);pin(0,.1,69.6,13,1.1);k.beam([0,71,-.4],[0,79,-1.8],.3,stone,.5)},{from:22.5,to:382.5})
     for(let t=0;t<4;t++)k.at(0,0,0,45+90*t,()=>{k.box(0,8.6,48,58,1.8,1.8,stone);pin(0,8.6,58,15,1.7);k.beam([0,57,8],[0,64,5.8],.4,stone,.7)})
     // The helmet: ribs with buds, three collars of small gables, a double eagle on top.
     const r=y=>4.9*(1-(y-72)/60)+.12
     k.ring(8,0,()=>{for(let i=0;i<5;i++)k.beam([0,72+i*11.8,r(72+i*11.8)],[0,83.8+i*11.8,r(83.8+i*11.8)],.42,light,.42);for(let i=0;i<12;i++){const y=78+i*4.3;k.ball(0,y,r(y)+.34,.2,.32,.36,light)}},{from:22.5,to:382.5})
     for(const y of [84,97,110])k.ring(8,0,()=>{k.gable(0,r(y)*.94,y-1.4,3.2,r(y)*.7,.4,light);k.box(0,r(y)*.93,y-4.6,y-1.4,r(y)*.28,.16,deep)})
     k.cyl(0,0,130.6,131.4,1,light);k.ball(0,132.6,0,.55,.5,.55,gold);k.box(0,0,133,136.4,.16,.16,gold);k.box(0,0,135,135.3,1.5,.16,gold);k.ball(0,133.9,0,.9,.55,.2,gold)
   })
   // ---- the northern tower, given up in 1511, with a cap of copper from 1578
   k.at(25.6,0,-8,0,()=>{tower();k.box(-8,0,0,24,8,15,stone);k.cyl(0,0,50,57,near?3.8:4.2,stone);k.cyl(0,0,56.6,57.4,4.4,light);k.revolve(0,0,near?[[57.4,4.2],[59,4.1],[60.8,3.2],[62,1.7],[62.6,1.3],[64.4,1.3],[65,1.7],[66,1],[67.4,.2]]:[[57.4,4.2],[60.8,3.2],[62.6,1.3],[67.4,.2]],copper);k.cyl(0,0,67,68.3,.1,gold)
     if(near){k.ring(8,3.8,()=>{k.box(0,.02,51.6,54.8,1.1,.14,deep);k.disc(0,54.8,.02,.55,.14,deep)});for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>k.balustrade([-6,6],[6,6],50,light,{high:1.3,every:.7}))}})
   k.box(0,0,0,.7,near?41:39,108.6,shade)
 }
}
