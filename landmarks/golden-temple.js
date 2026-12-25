// The Golden Temple: a gilded cube with a low fluted dome on a marble platform in the middle
// of its pool, a causeway with lanterns, and the gate at the end of it.
const gold='gold #dba637|d49d2e|e2b044',leaf='gold #d8a233',bright='gold #edc261',deep='gold #a87424',marble='marble-white #e6e1d5|dfd9cb',white='marble-white #ece8dd',inlay='marble-white #c9b48c',dark='glass-tinted #2a221a',floor='marble-white #d6cfc0',lead='marble-dark #6a665f'
const {PI,sin,cos}=Math
export default {
 id:'golden-temple',name:'Golden Temple',words:'harmandir sahib darbar sahib sri golden temple amritsar sikh gurdwara',city:'Amritsar',country:'India',
 at:[31.619967,74.876542],heading:303.4,year:1604,afloat:true,sea:232,
 foot:{p:[[-10.3,-10.3],[10.3,-10.3],[10.3,10.3],[3.6,10.3],[3.6,71.8],[8,71.8],[8,80],[-8,80],[-8,71.8],[-3.6,71.8],[-3.6,10.3],[-10.3,10.3]]},
 source:'Shiromani Gurdwara Parbandhak Committee (platform 67 feet and temple 40.5 feet square, first roof at 26 feet 9 inches with a parapet of 4 feet, causeway 202 by 21 feet); OpenStreetMap (place and direction); height of the dome and the size of the gate are assumed',
 dims:[{what:'height over the water with the finial, assumed',m:18.9,along:'y'},{what:'width of the platform',m:20.42,along:'u',from:.2,to:.6}],
 view:{eye:[-30,2.4,-22],look:[0,7,3],lens:35,hour:17.4,near:[-3,2.2,24]},
 build(k){
   const near=k.level>0,g=near?gold:leaf,m=near?marble:'marble-white #e6e1d5'
   // ---- platform and causeway in the water
   k.box(0,0,-2,.9,20.42,20.42,near?floor:'marble-white #d6cfc0');k.box(0,41,-2,.9,6.4,61.6,near?floor:'marble-white #d6cfc0')
   if(near){k.box(0,0,.62,.92,20.1,20.1,white);k.box(0,41,.7,.92,6.1,61.6,white);k.box(0,41,.92,.95,2,61,inlay)
     for(const s of [-1,1]){k.balustrade([s*3.05,10.4],[s*3.05,71.6],.9,white,{high:.95,every:.8});k.balustrade([s*10,-9.8],[s*10,9.8],.9,white,{high:.95,every:.8});k.balustrade([s*3.2,10],[s*9.9,10],.9,white,{high:.95,every:.8})
       k.balustrade([-9.9,-10],[9.9,-10],.9,white,{high:.95,every:.8})
       // Lanterns along the way.
       for(let i=0;i<9;i++){const v=13.6+i*7;k.box(s*3.05,v,.9,2,.42,.42,white);k.cyl(s*3.05,v,2,3.2,.07,leaf);k.cyl(s*3.05,v,3.2,3.75,.2,bright,{top:.27});k.lamp(s*3.05,3.5,v,.17);k.cone(s*3.05,v,3.75,4.2,.32,leaf)}}}
   // A small ribbed cupola on a ring of petals.
   const cupola=(u,v,y,r,ribs=8)=>{if(!near){k.cone(u,v,y,y+2.5*r,r,leaf);return}
     k.cyl(u,v,y,y+.16*r,1.18*r,bright);k.onion(u,v,y+.16*r,r,1.45*r,leaf,{neck:.86,n:6});k.cyl(u,v,y+1.5*r,y+1.64*r,.3*r,bright);k.cone(u,v,y+1.6*r,y+2.3*r,.1*r,bright)
     if(ribs)k.at(u,0,v,0,()=>k.ring(ribs,.97*r,()=>k.bar([0,y+.3*r,-.03*r],[0,y+1.08*r,-.24*r],.05*r,deep)))}
   // A kiosk of eight posts under such a cupola.
   const kiosk=(u,v,y,r,h)=>{if(!near){k.cone(u,v,y,y+h+2.4*r,1.2*r,leaf);return}
     k.cyl(u,v,y,y+.35,r*1.08,leaf);k.at(u,0,v,0,()=>k.ring(8,r*.9,()=>k.cyl(0,0,y+.3,y+h,.08*r+.03,bright)));k.cyl(u,v,y+h-.3,y+h,r*.95,leaf);k.cyl(u,v,y+h,y+h+.12,r*1.4,bright,{top:r*1.1});cupola(u,v,y+h+.1,r)}
   // ---- the temple: marble with inlay below, gilded copper above
   const W=12.34,H=W/2
   k.box(0,0,.9,4.6,W-.3,W-.3,m);k.box(0,0,4.6,9.37,W-.3,W-.3,g)
   // The steps of God behind: half of an eight-sided bay towards the water.
   const bay=(r,y0,y1,look)=>{const p=[[-r,-H+.2],[-r*.98,-H-1.4],[-r*.45,-H-3],[r*.45,-H-3],[r*.98,-H-1.4],[r,-H+.2]];near?k.prism(p,y0,y1,look):k.box(0,-H-1.2,y0,y1,1.7*r,2.8,look)}
   bay(3.6,.9,4.6,near?white:'marble-white #e6e1d5');bay(3.6,4.6,8.6,leaf);if(near){bay(3.95,4.45,4.7,bright);bay(4,8.5,8.8,bright)}
   if(near)for(let i=0;i<3;i++){const u=(i-1)*2.1,v=-H-(i===1?3.03:2.5);if(i!==1)continue;for(const [y0,y1] of [[1.3,3],[5.3,7]]){k.filled(u,v,y0,y1,1.5,dark,{kind:'ogee',rise:.7,n:3});k.outline(u,v-.03,y0,y1,1.6,.07,bright,{kind:'ogee',rise:.75,n:3})}}
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     const F=H-.15
     for(const s of [-1,1])for(const [y0,y1,l] of [[.9,4.45,white],[4.9,9.37,leaf]])k.box(s*(F-.55),F,y0,y1,1.4,.3,l)
     // ---- ground floor: a door in the middle, two panels of inlaid flowers
     if(q!==2){k.box(0,F+.05,.9,4.4,4.2,.35,leaf);k.filled(0,F+.26,.9,2.9,2,dark,{kind:'ogee',rise:.8,n:4});k.outline(0,F+.3,.9,2.9,2.2,.09,bright,{kind:'ogee',rise:.9,n:4})
       for(const s of [-1,1]){k.box(s*1.6,F+.26,1.1,4,.5,.08,bright);k.box(s*3.35,F+.03,1.2,4.1,1.8,.1,inlay);k.box(s*3.35,F+.07,1.35,3.95,1.5,.1,white);k.filled(s*3.35,F+.14,1.6,2.9,.85,dark,{kind:'ogee',rise:.5,n:3});for(let j=0;j<3;j++)k.ball(s*(F-.55),1.7+j*.9,F+.16,.3,.3,.04,j%2?inlay:lead)}}
     // ---- eaves between the floors, and the floor of gold with five windows and an oriel
     k.box(0,F+.35,4.42,4.56,W+1.1,1.1,bright);k.box(0,F+.2,4.56,4.95,W+.3,.7,leaf);for(let i=0;i<14;i++)k.box((i-6.5)*.86,F+.3,4.18,4.42,.13,.7,deep)
     for(const u of q===2?[-4.05,4.05]:[-4.05,-2.5,0,2.5,4.05]){const o=u?0:.75,w=u?.95:1.7
       if(!u){k.box(0,F+.4,4.95,7.6,2.7,.95,leaf);k.box(0,F+.5,7.6,7.75,3.3,1.5,bright);k.at(0,0,F+.45,0,()=>{k.ball(0,7.75,0,1.35,.75,.62,leaf);k.cone(0,0,8.4,9.1,.08,bright)})}
       k.filled(u,F+.13+o,5.35,6.55,w,dark,{kind:'ogee',rise:.5,n:3});k.outline(u,F+.17+o,5.3,6.55,w+.1,.06,bright,{kind:'ogee',rise:.55,n:3});k.box(u,F+.2+o,5.1,5.3,w+.4,.24,bright)}
     k.box(0,F+.05,7.85,8,W-.2,.2,bright);k.box(0,F+.3,8.12,8.26,W+.9,1,bright);k.box(0,F+.05,9.2,9.4,W,.35,bright)
     for(let i=0;i<11;i++)k.box((i-5)*1.02,F+.12,8.4,9.1,.75,.1,i%2?bright:deep)
     // ---- a row of small cupolas on the parapet
     for(let i=0;i<7;i++)cupola((i-3)*1.22,F-.05,9.4,.36,0)
   })
   for(const s of [-1,1])for(const t of [-1,1])kiosk(s*(H-1),t*(H-1),9.37,1.05,1.75)
   // ---- the pavilion on the roof with its bent eaves, and the dome like a lotus turned over
   k.box(0,0,9.2,12.5,6.9,6.9,g)
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     for(let i=0;i<5;i++){const u=(i-2)*1.3;k.filled(u,3.47,9.9,11,.8,dark,{kind:'ogee',rise:.45,n:2});k.box(u+.65,3.5,9.4,11.9,.14,.12,bright)}
     const e=[[-4.2,12],[-2.2,12.35],[0,12.6],[2.2,12.35],[4.2,12]];for(let i=1;i<5;i++)k.quad([e[i-1][0],e[i-1][1],4.2],[e[i][0],e[i][1],4.2],[e[i][0]*.8,e[i][1]+.45,3.3],[e[i-1][0]*.8,e[i-1][1]+.45,3.3],bright)
     for(const s of [-1,1])cupola(s*3.1,3.1,12.5,.42,0)})
   k.cyl(0,0,12.5,13.1,3.35,near?bright:leaf)
   if(near){
     k.onion(0,0,13.1,3.3,4.2,leaf,{neck:.9,n:10});k.ring(24,0,()=>k.path([[0,13.3,3.12],[0,14.3,3.36],[0,15.1,3.06],[0,15.9,2.3],[0,16.6,1.35]],.09,deep))
     k.ring(16,2.0,()=>k.ball(0,16.05,.1,.42,.12,.62,bright,{tilt:48}));k.ring(20,3.32,()=>k.ball(0,13.2,0,.45,.32,.16,bright))
     k.cyl(0,0,16.7,17.1,.7,bright,{top:.35});k.ball(0,17.35,0,.32,.3,.32,leaf);k.cyl(0,0,17.5,18.9,.07,bright);k.cyl(0,0,18.1,18.3,.45,bright,{top:.1})
   }else{k.cyl(0,0,13.1,15.2,3.3,leaf);k.cone(0,0,15.2,18.9,3,leaf)}
   // ---- the gate on the bank
   k.box(0,76,-2,.9,16,8.4,near?floor:'marble-white #d6cfc0')
   if(near)for(const s of [-1,1]){k.box(s*4.9,76,.9,9.6,6.2,7,marble);for(const v of [72.45,79.55])for(const y of [1.4,5.8])k.at(0,0,76,v<76?180:0,()=>{k.filled(s*4.9,3.53,y,y+2,1.5,dark,{kind:'ogee',rise:.7,n:3});k.outline(s*4.9,3.55,y,y+2,1.7,.09,inlay,{kind:'ogee',rise:.8,n:3})})}
   if(near){k.box(0,76,5,9.6,3.8,7,marble);k.box(0,76,4.6,5,4,7.3,leaf);for(const s of [-1,1])k.at(0,0,76,s>0?0:180,()=>{k.box(0,3.4,5.2,8.6,3.2,.5,leaf);k.filled(0,3.68,5.6,7.2,1.6,dark,{kind:'ogee',rise:.7,n:3});k.box(0,3.6,8.6,8.8,3.9,1,bright)});k.box(0,76,4.7,5.05,16.8,8.2,white);k.box(0,76,9.6,9.85,17,8.4,white);k.box(0,76,9.85,10.7,15.6,6.8,marble);for(const s of [-1,1])for(const t of [-1,1])kiosk(s*7,76+t*2.7,10.7,.85,1.4);for(let i=0;i<9;i++)for(const t of [-1,1])cupola((i-4)*1.3,76+t*3.1,10.7,.42,0);k.box(0,76,10.7,12.2,5,3.6,marble);cupola(0,76,12.2,1.7)}
   else{k.box(0,76,.9,10.7,16,7,'marble-white #e6e1d5');k.cone(0,76,10.7,16,2,leaf)}
 }
}
