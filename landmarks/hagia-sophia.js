// Hagia Sophia: a dome of 31 m on four piers, two half domes that lean against it to the west and
// the east, and buttress towers as high as its springing on the sides. The front is the narthex.
const wall='lime-render #cf9d80|c99679|d2a386',rose='lime-render #c48b70',band='lime-render #dcb89c',stone='limestone #c9b697|bfab8c|d0bea1',brick='brick-red #a3654d|9a5c46',lead='lead #868d92',ridge='lead #737a80',glass='glass-tinted #2b2c2e',gold='gold #d2a64c',white='limestone #ded3c0|d6cab5'
const {sin,cos,PI}=Math
export default {
 id:'hagia-sophia',name:'Hagia Sophia',words:'ayasofya aya sofya sancta sophia church of the holy wisdom mosque istanbul constantinople',city:'Istanbul',country:'Turkey',
 at:[41.008525,28.98002],heading:303.7,year:537,foot:{p:[[-31,60],[42,60],[42,52],[37,48],[37,-40],[43,-46],[37,-54],[-37,-54],[-46,-44],[-37,-34],[-37,45]]},sea:38,
 source:'R. L. Van Nice, Saint Sophia in Istanbul, 1965 (dome 31 m wide, 55.6 m above the floor); Encyclopaedia Britannica (minarets about 60 m)',
 dims:[{what:'height of the minarets',m:60,along:'y'},{what:'width with the aisles',m:73,along:'u',from:2,to:14,in:{u:[-34,34]}}],
 view:{eye:[-128,2.5,52],look:[0,25,2],lens:27,hour:16,near:[4,1.7,63]},
 build(k){
   const near=k.level>0
   // Aisles with galleries above them, under low lead roofs.
   for(const s of [-1,1]){
     k.box(s*27.2,0,0,21.5,18,74,wall);k.box(s*27.2,0,21.5,22.3,18.8,75,band)
     k.wedge(s*27,0,22.3,25.5,74,18.4,lead,{turn:s*90})
     if(near){
       k.box(s*36.3,0,0,3.4,.4,73,stone)
       k.at(s*36.2,0,0,s*90,()=>{for(let i=0;i<13;i++){const u=(i-6)*5.4;for(const [y,h,w] of [[4.6,3.4,2.1],[13.6,3.6,2.4]]){k.filled(u,.04,y,y+h,w,glass,{n:3});k.outline(u,.1,y,y+h,w+.2,.16,band,{n:3})}}k.box(0,.06,11,11.5,73,.3,band)})
     }
   }
   k.box(0,-4,0,25,38,72,wall)
   // The base of the dome with its four great arches. To the sides walls full of windows fill them.
   k.box(0,0,20,40.6,33,37.6,rose)
   k.box(0,0,40.6,41.6,39.2,39.2,lead)
   for(const s of [-1,1])k.at(s*19.2,0,0,s*90,()=>{
     k.arch(0,0,22,25,40.6,37.6,30.6,2.8,wall,{kind:'round',rise:14.4,n:near?12:2})
     if(!near)return
     k.outline(0,.05,24,25,30.8,.35,band,{rise:14.5,n:12})
     k.box(0,-2.6,22,40,30.8,.4,brick)
     for(let i=0;i<7;i++){k.filled((i-3)*3.5,-2.36,26,28.2,1.7,glass,{n:3});k.outline((i-3)*3.5,-2.3,26,28.2,1.9,.14,band,{n:3})}
     for(let i=0;i<5;i++){k.filled((i-2)*3.7,-2.36,32,34.4+(i===2?1:0),2,glass,{n:3});k.outline((i-2)*3.7,-2.3,32,34.4+(i===2?1:0),2.2,.14,band,{n:3})}
     k.wedge(0,-.9,22,24.4,30,3,lead)
   })
   // Two towers on each side take up the thrust: they are what one sees first after the dome.
   for(const s of [-1,1])for(const t of [-1,1]){
     k.box(s*23.6,t*15.8,0,37.4,9,7,wall);k.box(s*31.5,t*15.8,0,31,8,7,wall)
     if(near){
       k.box(s*23.6,t*15.8,37.4,37.9,9.5,7.5,band);k.gable(s*23.6,t*15.8,37.9,2.2,7.4,9.5,lead,{turn:90});k.box(s*31.8,t*15.8,31,31.5,8,7.5,band);k.wedge(s*31.8,t*15.8,31.5,33.6,7.4,8.2,lead,{turn:s*90})
       k.box(s*36.8,t*15.8,0,17,3.4,7.6,stone);k.wedge(s*36.8,t*15.8,17,21,7.6,3.4,stone,{turn:s*90})
       for(const y of [12,24])k.filled(s*35.55,t*15.8,y,y+1.6,.01,glass,{n:1})
       k.at(s*35.5,0,t*15.8,s*90,()=>{for(const y of [23.6,27.4])k.filled(0,.05,y,y+1.7,1.3,glass,{n:3})})
       k.box(s*23.6,t*15.8,38,41.8,3,3,white);k.dome(s*23.6,t*15.8,41.8,1.75,1.5,lead)
     }
   }
   // ---- the dome: forty windows in a ring of small buttresses, forty ribs of lead
   k.cyl(0,0,41.6,46.2,16.4,near?wall:rose)
   k.dome(0,0,46.2,16.9,9.4,lead)
   if(near){
     k.ring(40,17.3,()=>{k.box(0,0,41.6,45.4,.95,2.2,wall);k.wedge(0,.05,45.4,46.5,1.15,2.3,lead)},{from:4.5,to:364.5})
     k.ring(40,16.45,()=>k.box(0,0,42.6,44.9,1.2,.1,glass))
     k.cyl(0,0,45.9,46.4,17.4,lead)
     k.ring(40,0,()=>{let p=null;for(let i=0;i<=3;i++){const a=i/3*1.42,q=[0,46.2+9.46*sin(a),16.98*cos(a)];if(p)k.bar(p,q,.13,ridge);p=q}},{from:4.5,to:364.5})
   }
   k.cyl(0,0,55.3,56,.8,lead,{top:.3});if(near){k.ball(0,56.6,0,.5,.6,.5,gold);k.cyl(0,0,57,58.6,.12,gold);k.disc(0,59.2,0,.7,.16,gold,{hole:.75})}
   // ---- the half domes and the small ones beside them
   for(const t of [-1,1]){
     k.cyl(0,t*17.5,22,28.6,16.6,wall);k.ball(0,28.6,t*17.5,16.9,12,17,lead)
     if(near){
       k.at(0,0,t*17.5,t>0?0:180,()=>{
         k.ring(9,16.7,i=>{k.filled(0,0,25.4,27.2,1.7,glass,{n:3});k.outline(0,.06,25.4,27.2,1.9,.14,band,{n:3})},{from:-64,to:64})
         k.ring(13,0,()=>{let p=null;for(let i=0;i<=3;i++){const a=i/3*1.3,q=[0,28.6+12.05*sin(a),17.05*cos(a)];if(p)k.bar(p,q,.12,ridge);p=q}},{from:-84,to:84})
       })
       k.cyl(0,t*17.5,28.3,28.8,17.3,lead)
     }
     for(const s of [-1,1]){k.cyl(s*14.2,t*26,16,22,8,wall);k.ball(s*14.2,22,t*26,8.2,6.6,8.2,lead);if(near)k.at(s*14.2,0,t*26,t>0?s*35:180-s*35,()=>k.ring(3,8.05,()=>k.filled(0,0,18.4,20.1,1.4,glass,{n:3}),{from:-38,to:38}))}
   }
   // The apse has three sides and three rows of windows.
   k.cyl(0,-38,0,21,8.6,wall);k.cyl(0,-38,21,23.6,8.8,lead,{top:2});for(const s of [-1,1])k.box(s*16,-41,0,15,10,10,wall)
   if(near)k.at(0,0,-38,180,()=>k.ring(5,8.65,()=>{for(const y of [6,13])k.filled(0,0,y,y+3,2,glass,{n:3})},{from:-56,to:56}))
   // ---- the front: two narthexes and the buttresses before them
   k.box(0,36,0,20,60,12,wall);k.box(0,36,20,20.7,61,12.8,band);k.wedge(0,36,20.7,23,61,12.8,lead)
   k.box(0,48.4,0,10.6,58,12.8,wall);k.wedge(0,48.4,10.6,13,59,13.4,lead)
   k.filled(0,34.6,20,25,10,rose,{n:near?6:2,deep:3});if(near){k.filled(0,36.2,20.6,25,8.6,glass,{n:6,deep:.1});for(const s of [-1,1])k.box(s*1.45,36.3,20.6,28,.35,.3,band);k.box(0,36.3,24.8,25.1,8.6,.3,band)}
   if(near){
     for(let i=0;i<9;i++){const u=(i-4)*6.4;k.filled(u,42.05,14.4,17,2.5,glass,{n:3});k.outline(u,42.12,14.4,17,2.8,.16,band,{n:3})}
     k.box(0,54.86,0,1.6,58,.25,stone);k.box(0,54.86,9.6,10.6,58.6,.4,band)
     for(let i=0;i<7;i++){const u=(i-3)*7.6;k.filled(u,54.86,0,i===3?4.6:3.6,i===3?3.4:2.4,'bronze #5a432c',{n:4});k.outline(u,54.95,0,i===3?4.6:3.6,i===3?3.7:2.7,.26,white,{n:4});if(i!==3)k.filled(u,54.85,6.4,7.4,1.6,glass,{n:3})}
     for(const u of [-11.4,-3.8,3.8,11.4]){k.box(u,57,0,9,2.2,4.4,stone);k.wedge(u,57,9,12.4,2.3,4.4,lead);k.box(u,42.6,13,19.5,2,1.6,stone)}
   }
   // ---- four minarets, no two pairs alike: the one of brick stands to the south-east
   const minaret=(u,v,r,look,flat)=>k.at(u,0,v,0,()=>{
     if(!near){k.cyl(0,0,0,38.6,r*1.1,look);k.cyl(0,0,38.6,49,r*.8,look);k.cone(0,0,49,60,r*.94,lead);return}
     k.box(0,0,0,flat,2.9*r,2.9*r,look);k.cyl(0,0,flat,flat+4,r*1.45,look,{top:r});k.cyl(0,0,flat+4,38.4,r,look,{top:r*.94})
     k.cyl(0,0,36.6,38.6,r*.95,white,{top:r*1.6});k.cyl(0,0,38.6,39.7,r*1.62,white,{hole:.88});k.cyl(0,0,38.4,48.6,r*.8,look,{top:r*.76});k.cyl(0,0,48.6,49.1,r*.98,white)
     k.cone(0,0,49.1,58.2,r*.94,lead);if(near){k.cyl(0,0,58,60,.09,gold);k.ball(0,58.5,0,.3,.35,.3,gold);k.ring(12,r*.985,()=>k.bar([0,flat+4,0],[0,36.4,-r*.05],.13,look));k.filled(0,r*.8,38.7,40.4,.7,glass,{n:2})}else k.cyl(0,0,58,60,.2,gold)
   })
   minaret(-25,56,2.75,white,15);minaret(34.5,56,2.75,white,15);minaret(-41,-44,2.7,brick,19);minaret(38,-48,2.15,white,17)
 }
}
