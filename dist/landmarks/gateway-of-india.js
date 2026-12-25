// The Gateway of India: a broad arch of golden basalt between ribbed turrets, with a lower
// hall on each side, on the edge of the harbour.
const stone='sandstone #bf9d66|b8955f|c6a570',plain='sandstone #bf9d66',pale='sandstone #cdb07c',shade='sandstone #94743f',dark='sandstone #40311d',grille='sandstone #a98750',foot='granite-sett #9a8d78'
const {PI}=Math
export default {
 id:'gateway-of-india',name:'Gateway of India',words:'gateway of india mumbai bombay apollo bunder arch harbour',city:'Mumbai',country:'India',
 at:[18.921963,72.834561],heading:142,year:1924,foot:{w:43.7,l:19.8},sea:4,
 source:'Wikipedia, Gateway of India (26 m high, central dome 15 m across); OpenStreetMap (43.7 x 19.8 m, direction); heights of the halls and widths of the arches are assumed',
 dims:[{what:'height with the turrets',m:26,along:'y'},{what:'length (map)',m:43.7,along:'u',from:0,to:.7},{what:'depth (map)',m:19.8,along:'v',from:0,to:.7}],
 view:{eye:[-30,1.7,58],look:[0,10,0],lens:30,hour:9,near:[4,1.7,17]},
 build(k){
   const near=k.level>0,W=20.6,D=18.4,F=D/2
   k.box(0,0,0,.7,43.7,19.8,near?foot:plain);if(near)k.box(0,0,.7,1.1,43,19.2,pale)
   // ---- the middle: a high arch on both sides of a hall under a dome
   for(const q of [0,180])k.at(0,0,0,q,()=>{
     k.arch(0,F,.7,8.6,19.8,W,near?10.4:10.4,near?2.6:9.2,near?stone:plain,{kind:'pointed',rise:6.6,n:near?8:3})
     if(!near)return
     k.outline(0,F+.05,1.1,8.6,10.8,.24,pale,{kind:'pointed',rise:6.9,n:8});k.outline(0,F-.9,1.1,8.6,10,.3,shade,{kind:'pointed',rise:6.3,n:6})
     // The frame around the arch, bands above it, roses in the corners.
     for(const s of [-1,1]){k.box(s*6.1,F+.08,1.1,17,.5,.26,pale);k.disc(s*4.3,14.9,F+.06,.75,.2,pale,{hole:.4});k.disc(s*4.3,14.9,F+.06,.25,.22,pale)
       // Between the frame and the turret: a door below, a grille in the middle, a niche above.
       const u=s*8.05
       k.filled(u,F+.04,1.1,4,1.8,dark,{kind:'pointed',n:4});k.outline(u,F+.08,1.1,4,2,.1,pale,{kind:'pointed',n:4})
       k.filled(u,F+.04,7.4,10,1.8,grille,{kind:'pointed',n:4});k.outline(u,F+.08,7.4,10,2,.1,pale,{kind:'pointed',n:4});for(let i=0;i<4;i++){k.box(u-.6+i*.4,F+.09,7.5,10.4,.07,.08,pale);k.box(u,F+.09,7.9+i*.65,7.98+i*.65,1.7,.08,pale)}
       k.filled(u,F+.04,13,14.6,1.6,dark,{kind:'pointed',n:4});k.outline(u,F+.08,13,14.6,1.8,.1,pale,{kind:'pointed',n:4});for(const y of [6.2,12])k.box(u,F+.2,y,y+.35,3.1,.7,pale)}
     k.box(0,F+.08,16.6,17.1,12.7,.26,pale)
     // Eaves on brackets, and a parapet with small teeth.
     k.box(0,F+.45,17.8,18.05,W-1,1.5,pale);for(let i=0;i<15;i++)k.box((i-7)*1.28,F+.35,17.1,17.8,.24,.8,shade)
     k.box(0,F+.05,19.4,19.9,W,.4,pale);k.merlons([-W/2+1.4,F-.2],[W/2-1.4,F-.2],19.8,pale,{wide:.75,gap:.4,high:1.15,deep:.45})
   })
   if(near){for(const s of [-1,1])k.box(s*(W/2-1.1),0,.7,19.8,2.2,D-1,stone);k.box(0,0,17.6,19.8,W-.4,D-2,stone);k.cyl(0,0,19.8,21.4,7.7,pale);k.cyl(0,0,21.4,21.7,7.9,stone);k.dome(0,0,21.6,7.5,2.9,stone)}
   else k.dome(0,0,19.8,7.5,4.6,plain)
   // ---- four turrets, ribbed below and with a crown of arches and a small dome above
   for(const s of [-1,1])for(const t of [-1,1])k.at(s*(W/2+.1),0,t*(F-1),0,()=>{
     if(!near){k.cyl(0,0,.7,23.6,1.5,plain);k.cone(0,0,23.6,26,1.4,plain);return}
     k.cyl(0,0,.7,2.2,1.85,pale);k.cyl(0,0,2.2,19.4,1.3,stone);k.ring(12,1.25,i=>k.cyl(0,0,2.2,18.6,.3,i%2?stone:pale))
     for(const y of [6.2,12,17.6])k.cyl(0,0,y,y+.45,1.75,pale);k.cyl(0,0,18.6,19.8,1.5,shade,{top:2});k.cyl(0,0,19.8,20.1,2.05,pale)
     k.cyl(0,0,20.1,23,.85,dark);k.ring(8,1.25,()=>{k.cyl(0,0,20.1,22.5,.17,pale)});k.cyl(0,0,22.4,23,1.4,stone);k.cyl(0,0,23,23.2,2,pale,{top:1.6});k.onion(0,0,23.2,1.25,1.8,stone,{neck:.9,n:5});k.cone(0,0,24.8,26,.16,pale)
   })
   // ---- the halls to both sides
   for(const s of [-1,1])k.at(s*15.75,0,0,0,()=>{
     const w=10.8,f=8.6
     if(!near){k.box(0,0,.7,13.6,w,2*f,plain);for(const t of [-1,1])k.filled(0,t*(f+.02),.7,6,5,dark,{kind:'pointed',rise:3.4,n:2});return}
     k.box(0,0,11.4,13,w,2*f-.4,stone);k.box(0,0,.7,11.4,w-3.2,2*f-3,dark)
     for(const q of [0,180])k.at(0,0,0,q,()=>{
       k.arch(0,f,.7,5.6,13,w,5.2,1.5,stone,{kind:'pointed',rise:3.3,n:6});k.outline(0,f+.05,1.1,5.6,5.5,.17,pale,{kind:'pointed',rise:3.5,n:6})
       // A screen of stone in the head of the arch.
       k.box(0,f-1,5.5,5.8,5.2,.3,pale);for(let i=0;i<7;i++)k.box((i-3)*.7,f-1,5.8,8.8-Math.abs(i-3)*.75,.1,.16,grille);for(let i=0;i<4;i++)k.box(0,f-1,6.3+i*.6,6.4+i*.6,4.6-i*1.05,.16,grille)
       for(const t of [-1,1]){k.box(t*3.3,f+.08,1.1,10,.35,.22,pale);k.filled(t*4.35,f+.05,1.1,3.6,1.1,dark,{kind:'pointed',n:3});k.filled(t*4.35,f+.05,6.2,7.8,1.1,grille,{kind:'pointed',n:3});k.outline(t*4.35,f+.09,6.2,7.8,1.2,.07,pale,{kind:'pointed',n:3});k.box(t*4.35,f+.12,5.2,5.45,1.9,.4,pale)}
     })
     // The end wall: three arches.
     k.at(0,0,0,s*90,()=>{for(let i=-1;i<2;i++){const u=i*5.1;k.arch(u,w/2,.7,5.2,13,i?5.1:5.1,3.3,1.5,stone,{kind:'pointed',rise:2.3,n:4});k.outline(u,w/2+.05,1.1,5.2,3.5,.13,pale,{kind:'pointed',rise:2.45,n:4})}
       k.box(0,w/2+.35,10.9,11.1,2*f+1,1.2,pale);k.merlons([-f,w/2-.25],[f,w/2-.25],13,pale,{wide:.7,gap:.4,high:.95,deep:.4})})
     for(const t of [-1,1]){k.box(0,t*(f+.35),10.9,11.1,w,1.2,pale);for(let i=0;i<8;i++)k.box((i-3.5)*1.36,t*(f+.25),10.3,10.9,.2,.7,shade);k.box(0,t*(f+.02),12.6,13,w,.3,pale);k.merlons([-w/2,t*(f-.2)],[w/2,t*(f-.2)],13,pale,{wide:.7,gap:.4,high:.95,deep:.4})
       k.cyl(s*(w/2-.1),t*(f-.1),.7,13.6,.75,stone);k.onion(s*(w/2-.1),t*(f-.1),13.6,.8,1.5,pale,{n:4});for(const y of [1.1,5.3,10.5])k.cyl(s*(w/2-.1),t*(f-.1),y,y+.35,.92,pale)}
     k.dome(0,0,12.9,3.4,1.7,pale)
   })
 }
}
