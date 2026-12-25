// Notre-Dame de Paris as it stands again since 2024. A calm square front in
// three storeys by three bays under two towers, a long lead roof with the oak
// spire over the crossing, and flying buttresses all the way around the choir.
import {archLine} from '../landmark-kit.js?v=21db25e10399'
const stone='limestone #dccfb2|d6c8a9|e1d5ba|d1c3a5',white='limestone #e1d5ba',shade='limestone #bfb193',deep='limestone #231f1a',glass='glass-tinted #262b38',lead='lead #8c9396',seam='lead #757d81',door='oak #6b4a33',patina='copper-patina #7f9c8c'
const C=-5,E=-40 // the crossing, the middle of the apse
export default {
 id:'notre-dame-de-paris',name:'Notre-Dame de Paris',words:'notre dame cathedral our lady of paris quasimodo',city:'Paris',country:'France',
 at:[48.853023,2.349931],heading:296.6,year:1345,sea:35,foot:{p:[[-22.5,64.5],[22.5,64.5],[22.5,4],[25,4],[25,-14],[22.5,-14],[22.5,-46],[14,-60],[0,-64.5],[-14,-60],[-22.5,-46],[-22.5,-14],[-25,-14],[-25,4],[-22.5,4]]},
 source:'Rebatir Notre-Dame de Paris, key figures; Wikipedia and Structurae, Notre-Dame de Paris (128 m long, 48 m wide, towers 69 m, spire 96 m)',
 dims:[{what:'height of the spire',m:96,along:'y'},{what:'length',m:128,along:'v'},{what:'width of the transept',m:48,along:'u',from:12,to:30},{what:'height of the vessel with its roof',m:43,along:'y',from:0,to:43.4}],
 view:{eye:[12,1.7,165],look:[20.2,49.3,-.2],lens:29,hour:17.5,near:[4,1.7,70]},
 build(k){
   const near=k.level>0
   const win=(u,v,y,Y,w,look,n=1)=>{if(n>1)k.filled(u,v,y,Y,w,look,{kind:'pointed',n});else{k.box(u,v,y,Y+.02,w,.06,look);k.gable(u,v,Y,w*.87,w,.06,look)}}
   // An arch as a moulding only, without its posts.
   const hood=(u,v,Y,w,r,look,n=3,rise=w*.87)=>{const l=archLine('pointed',w,rise,n);for(const s of [-1,1])for(let j=1;j<l.length;j++)k.beam([u+s*l[j-1][0],Y+l[j-1][1],v],[u+s*l[j][0],Y+l[j][1],v],2*r,look)}
   // ---- the vessel, its aisles and the chapels between the buttresses
   k.box(0,4,0,34,14.6,92,stone);k.box(0,4,0,near?20:21,28,92,stone);k.box(0,20,0,10.4,40,61,stone);k.box(0,-27,0,10.4,40,30,stone)
   k.box(0,C,0,34,48,14,stone);k.cyl(0,E,0,10.4,near?22.4:24,stone);k.cyl(0,E,0,20,14.4,stone);k.cyl(0,E,20,34,7.3,stone)
   for(const s of [-1,1])for(const [v,l] of [[26,48],[-26,28]])k.beam([s*20,10.4,v],[s*13.6,12.8,v],l,lead,.3)
   k.cyl(0,E,10.4,12.6,21,lead,{top:14});for(const s of [-1,1])k.beam([s*14.2,20,4],[s*7,22.6,4],91,lead,.3)
   k.gable(0,5,33.8,9.4,15.4,90,lead);k.gable(0,C,33.8,9.2,15,47,lead,{turn:90});k.cyl(0,E,33.8,43.2,7.7,lead,{top:.1})
   // ---- the spire of 1859, built again: an open base of two storeys, then a needle of oak and lead
   k.at(0,0,C,0,()=>{
     k.cyl(0,0,41,46,2.6,lead);k.cyl(0,0,46,55.4,near?1.3:2.1,near?seam:lead);k.cyl(0,0,55.2,56.4,2.5,lead);k.cone(0,0,56.4,93,1.75,lead)
     k.cyl(0,0,92,94.6,.1,'gold');k.box(0,0,94.4,96,.1,.1,'gold');k.box(0,0,95,95.15,.9,.1,'gold')
     if(!near)return
     k.ring(8,2.15,()=>{for(const [y,Y] of [[46,49.8],[50.6,54.6]]){k.box(0,0,y,Y,.26,.3,lead);k.beam([0,Y-.9,.05],[.8,Y+.1,-.25],.16,lead);k.beam([0,Y-.9,.05],[-.8,Y+.1,-.25],.16,lead)}k.pyramid(0,.1,56.2,4.6,.5,.5,lead);k.pyramid(.8,-.25,56.2,2.2,.9,.4,lead)})
     k.cyl(0,0,49.8,50.6,2.5,lead)
     k.ring(8,0,()=>{for(let i=0;i<5;i++){const y=59+i*6,r=1.75*(93-y)/36.6;k.ball(0,y,r+.12,.11,.26,.24,lead)}})
     k.ball(0,93.4,0,.35,.4,.35,'gold')
     // Twelve apostles and four beasts of copper stand on the ridges at its foot.
     for(let t=0;t<4;t++)k.at(0,0,0,45+90*t,()=>{for(let i=0;i<4;i++){const y=36.4+(3-i)*2.1,v=9.4-i*2;k.cyl(0,v,y,y+2,.42,patina,{top:.26});k.ball(0,y+2.35,v,.2,.3,.22,patina)}})
   })
   // ---- the body of the front
   k.box(0,57,0,43.6,43.4,12.6,stone);k.box(0,63.2,0,.5,43.6,1.6,shade)
   if(!near){
     for(const s of [-1,1]){k.box(s*13.1,57,43.6,69,16.4,12.6,stone);for(const u of [-3.4,3.4])k.box(s*13.1+u,63.35,48,63,3,.1,deep);win(s*14.4,63.4,0,7.5,7.6,shade,1)}
     win(0,63.4,0,7.5,9,shade,1);k.disc(0,28.4,63.4,4.9,.2,glass);k.box(0,63.35,16.4,20.6,41,.1,shade);k.box(0,63.35,36,42,41,.1,deep)
     for(const s of [-1,1])for(let i=0;i<6;i++){const v=44-i*7;k.box(s*21,i<4?v:v-26,0,24,2.4,2.4,stone);k.beam([s*20,20,i<4?v:v-26],[s*7.4,30,i<4?v:v-26],1,stone)}
     return
   }
   // ---- front: four buttresses divide it in three
   for(const s of [-1,1])for(const [u,w] of [[20.6,2.8],[7.1,2.5]]){
     k.box(s*u,63.7,0,16,w,1.9,stone);k.box(s*u,63.6,16,33.6,w-.2,1.6,stone);k.box(s*u,63.5,33.6,43.6,w-.4,1.3,stone)
     k.gable(s*u,64.1,24.5,2.2,w,1.2,white);win(s*u,64.68,8.4,11,1.4,shade);k.figure(s*u,8.6,64.75,2.5,white)
   }
   const cornice=(y,o,l=43.6)=>{k.box(0,64.05,y,y+.45,l,o,white);for(const s of [-1,1])k.box(s*21.7,57.4,y,y+.45,o*.8,13,white)}
   cornice(15.5,1.6);cornice(20.9,1.9);cornice(33.6,1.5);cornice(43.2,1.9)
   // Three portals: rings of angels within each other, a judgement in the field, saints at the sides.
   for(const [u,w,Y] of [[0,9.2,6.6],[-14.1,8,6],[14.1,8,6]]){
     win(u,63.36,0,Y,w+1.2,shade,3)
     for(let i=0;i<5;i++){const q=w*(1.1-i*.125);hood(u,64.1-i*.3,Y,q,.27,i%2?stone:white,5);for(const s of [-1,1]){k.cyl(u+s*q/2,64.05-i*.3,2.4,Y,.13,white)
       if(i<4){k.box(u+s*(q/2+.2),64.2-i*.32,0,2.3,.75,.5,stone);const x=u+s*(q/2-.18),z=64.4-i*.32;k.cyl(x,z,2.7,4.9,.3,white,{top:.22,deep:.8});k.ball(x,5.2,z,.2,.28,.2,white);k.box(x,z,5.55,5.95,.62,.5,stone)}}}
     // Small angels ride up along the rings.
     for(const i of [0,2]){const q=w*(1.05-i*.125),l=archLine('pointed',q,q*.87,6);for(const s of [-1,1])for(let j=0;j<6;j++)k.ball(u+s*(l[j][0]+l[j+1][0])/2,Y+(l[j][1]+l[j+1][1])/2,64.3-i*.3,.17,.3,.15,white)}
     const f=w*.62;win(u,63.44,Y-1.4,Y,f,white,3)
     for(let r=0;r<2;r++){const m=r?5:9;k.box(u,63.6,Y-1.3+r*1.6,Y-1.15+r*1.6,f*(r?.95:1),.25,stone);for(let i=0;i<m;i++){const x=u+(i-(m-1)/2)*f*.095;k.cyl(x,63.58,Y-1.15+r*1.6,Y-.1+r*1.6,.17,stone,{top:.1});k.ball(x,Y+.05+r*1.6,63.6,.12,.15,.12,stone)}}
     k.figure(u,Y+2,63.55,2,white,{left:[-.3,.75,.1],right:[.3,.75,.1]})
     for(const s of [-1,1]){k.box(u+s*f*.25,63.5,0,Y-1.4,f*.44,.14,door);for(const y of [.9,2.3,3.7])k.box(u+s*f*.25,63.6,y,y+.12,f*.42,.05,'cast-iron');k.box(u+s*f*.53,63.5,0,Y-1.4,.3,.4,white)}
     k.box(u,63.6,0,Y-1.4,.4,.5,white);k.figure(u,1.6,63.95,2.3,white)
     if(u<0||u>0)k.gable(u,63.9,Y+w*.9,1.2,3,.4,white)
   }
   // The gallery of the kings of Judah: 28 between columns, a rail over them.
   k.box(0,63.38,16,20.9,41,.1,deep);k.box(0,64,20.3,20.95,43,1.2,stone)
   for(let i=0;i<28;i++){const u=(i-13.5)*1.46;k.cyl(u,63.95,16.2,18.9,.38,white,{top:.3,deep:.8});k.ball(u,19.35,63.98,.21,.29,.22,white);k.box(u+.73,64.1,16,20,.16,.2,white);k.disc(u,20.1,64.2,.62,.12,white,{hole:.8})}
   k.balustrade([-21.5,64.5],[21.5,64.5],21.3,white,{high:1.15,every:.42})
   // The rose of 9.6 m, and pairs of windows under a wide arch at its sides.
   k.rose(0,28.1,63.5,4.8,white,{spokes:12});k.disc(0,28.1,63.6,5.6,.5,stone,{hole:.86});for(let i=0;i<12;i++){const a=(i+.5)*Math.PI/6;k.bar([2.9*Math.cos(a),28.1+2.9*Math.sin(a),63.6],[4.6*Math.cos(a),28.1+4.6*Math.sin(a),63.6],.07,white)}
   k.figure(0,22.9,64.6,3,white);for(const s of [-1,1]){k.figure(s*1.7,22.9,64.6,2.6,white);k.ball(s*1.75,24.9,64.4,.3,.8,.2,white)}
   for(const s of [-1,1]){const u=s*13.85
     hood(u,63.75,27,9.6,.3,white,5,5.4);k.box(u-4.8,63.6,22.5,27,.6,.5,white);k.box(u+4.8,63.6,22.5,27,.6,.5,white)
     for(const m of [-2.2,2.2]){win(u+m,63.42,23,27.2,2.5,glass,2);hood(u+m,63.6,27.2,2.8,.2,white,2);for(const e of [-1.6,1.6])k.cyl(u+m+e,63.6,22.6,27.2,.16,white);k.box(u+m,63.5,23,29,.14,.1,white)}
     k.rose(u,30.4,63.4,1.25,white,{spokes:6});for(const m of [-5.4,5.4])k.disc(u+m*.98,31.9,63.45,.7,.15,shade,{hole:.4})
   }
   // The tall open gallery that ties the towers together.
   k.box(0,63.1,34,43,43,.6,deep);k.box(0,63.6,41.6,43.3,43,1.2,stone)
   for(let i=0;i<26;i++){const u=(i-12.5)*1.62;if(Math.abs(Math.abs(u)-7.1)<1.1)continue;k.cyl(u,64,34.1,39.6,.15,white);k.box(u,64,39.4,39.75,.42,.42,white);hood(u+.81,64,39.75,1.5,.12,white,1);k.disc(u+.81,41.2,64.05,.32,.16,shade,{hole:.4})}
   k.box(0,64.3,34,34.4,43,.5,white);k.balustrade([-21.6,64.4],[21.6,64.4],43.6,white,{high:1.2,every:.42});k.balustrade([-21.4,51.2],[21.4,51.2],43.6,white,{high:1.2,every:.7})
   // ---- the towers
   for(const s of [-1,1])k.at(s*13.1,0,57,0,()=>{
     k.box(0,0,43.6,68,12.6,10.4,stone);k.box(0,0,66.2,66.8,15.4,12.6,white);k.box(0,0,66.8,67.7,14.8,12,stone);k.box(0,0,67.7,68,15.4,12.6,white)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       const v=t%2?6.3:5.2,l=t%2?10.4:12.6
       for(const m of [-1,1]){
         const u=m*l*.215
         win(u,v+.06,47,60,l*.2,deep,2);hood(u,v+.2,60,l*.23,.2,white,2);hood(u,v+.35,60,l*.31,.2,white,2);for(const e of [-.135,.135])k.cyl(u+e*l,v+.25,46.5,60,.2,white)
         for(let i=0;i<5;i++)k.beam([u-l*.09,48.6+i*2.5,v+.2],[u+l*.09,48.6+i*2.5,v+.2],.5,seam,.12)
       }
       k.cyl(0,v+.25,46.5,60,.22,white);k.box(0,v+.2,46,46.5,l,.6,white);k.balustrade([-l/2-.8,v+1],[l/2+.8,v+1],68,white,{high:1,every:.6})
       for(let i=0;i<7;i++)k.ball((i-3)*l/6,66,v+.75,.3,.3,.2,white)
     })
     // Corner buttresses with crockets on their edges, and the chimeras on the rail.
     for(const a of [-1,1])for(const b of [-1,1]){k.box(a*6.7,b*5.5,43.6,66.4,2.6,2.4,stone);for(let i=0;i<5;i++)k.ball(a*7.9,47+i*4,b*6.6,.22,.3,.22,white);k.ball(a*7.8,45.6,b*6.6,.35,.75,.45,shade)}
     k.cyl(-s*6.9,-5.2,60,70,1.3,stone);k.cone(-s*6.9,-5.2,70,72.4,1.4,stone)
   })
   // ---- the sides: chapels, galleries, high windows, flying buttresses
   const bay=(u,v,turn,choir)=>k.at(u,0,v,turn,()=>{
     // Drawn at the wall of the vessel, 7.3 m from the axis.
     win(0,.08,24,29,3.4,glass);k.box(0,.16,24,31,.16,.1,white);hood(0,.15,29,3.7,.14,white,2);k.disc(0,30.2,.16,.85,.14,white,{hole:.75})
     win(0,6.75,14.6,17,2.6,glass);k.gable(0,6.6,18.6,2.2,3.6,.5,white)
     win(0,12.78,3,6.4,3.4,glass);k.box(0,12.86,3,8.6,.14,.1,white);k.gable(0,12.7,8.6,3.4,4.6,.5,white)
     k.box(0,.2,33.6,34.6,6,.6,white);k.box(0,6.9,19.9,20.5,6,.5,white);k.box(0,12.9,10.3,11,6,.5,white)
   })
   const flyer=(u,v,turn,long)=>k.at(u,0,v,turn,()=>{
     k.box(0,13.4,0,14,1.5,3.6,stone);k.box(0,13,14,long?25:23,1.4,2.8,stone);k.gable(0,13,long?25:23,1.5,1.5,3,white);k.pyramid(0,14,long?25:23,6.5,1.1,1.1,white)
     k.beam([0,long?22.6:21.4,12.6],[0,31.4,.1],.8,stone,.75);k.beam([0,long?21:19.8,12.2],[0,29.4,2.6],.7,white,.5);if(!long)k.beam([0,13.4,12.4],[0,18,6.6],.8,stone,.7);k.box(0,.15,20,33,1.1,.5,stone)
     k.box(0,14.95,10.4,11,1.9,.9,white)
   })
   for(const s of [-1,1]){
     for(let i=0;i<7;i++){const v=47-i*6.35;bay(s*7.3,v-3.2,90*s);flyer(s*7.3,v,90*s,false)}
     for(let i=0;i<4;i++){const v=-15.6-i*6.2;bay(s*7.3,v-3.1,90*s);flyer(s*7.3,v,90*s,true)}
     // The pinnacles before the ends of the transept, its portal, its rose of 13 m.
     k.at(s*23.5,0,C,90*s,()=>{
       for(const m of [-1,1]){k.box(m*7.4,-.8,0,33,2.4,2.4,stone);k.cyl(m*7.4,-.8,33,38,1.1,white);k.cone(m*7.4,-.8,38,45,1.3,white)}
       k.rose(0,25.2,.45,6.3,white,{spokes:16});k.disc(0,25.2,.5,6.9,.4,white,{hole:.92})
       for(let i=0;i<9;i++)win((i-4)*1.42,.48,14.6,17,1.1,glass);k.box(0,.35,13.6,14.1,14,.5,white);k.box(0,.3,33.4,34.2,14.6,.8,white)
       k.gable(0,-.4,34,9.6,14.4,1.1,stone);k.disc(0,37.6,.25,1.7,.2,glass);k.disc(0,37.6,.3,1.9,.2,white,{hole:.8});for(const m of [-1,1])k.beam([m*7.3,34,.2],[0,43.4,.2],.45,white,.5)
       win(0,.3,0,4.6,5,shade,2);for(const q of [5.4,4.5,3.6])hood(0,.45,4.6,q,.18,white,2);k.box(0,.42,0,4,2.8,.1,door);k.gable(0,.35,8,4.6,7,.4,white);for(const m of [-5,5]){win(m,.3,1.5,4.6,1.8,shade);k.gable(m,.35,6,3,2.6,.35,white)}
     })
   }
   k.at(0,0,E,180,()=>{k.ring(7,7.1,(i,a)=>bay(0,0,0),{from:-77,to:77});k.ring(6,7.2,()=>flyer(0,0,0,true),{from:-64,to:64});k.ring(7,22.3,()=>{win(0,.1,3,6.4,3,glass);k.gable(0,.1,8.6,3.4,4.4,.5,white)},{from:-77,to:77})})
   k.cyl(0,E-15,0,10.6,8.95,stone);k.cyl(0,E-15,10.6,12.6,8.95,lead,{top:4})
   // Seams of the lead sheets, the crest of the roof.
   for(const s of [-1,1])for(let i=0;i<15;i++)k.beam([s*7.7,33.9,48-i*6],[s*.05,43.25,48-i*6],.09,seam,.09)
   for(let i=0;i<24;i++){const v=49-i*3.6;if(Math.abs(v-C)>4)k.box(0,v,43,43.75,.08,.5,seam)}
   k.close(4,1.7,65,()=>{for(let y=.6;y<15;y+=.5)for(const s of [-1,1])for(const u of [20.6,7.1])k.box(s*u,63.7,y,y+.025,2.83,1.93,shade)},40)
 }
}
