// The Space Needle. Three pairs of steel legs that lean in to a waist at 114 m and out again
// to carry a saucer: the restaurant, a halo of thin blades, the open deck, a small lantern.
const white='steel-painted #e9e6dc|e6e2d8',core='steel-painted #c9c5b9',under='steel-painted #d8d4c9',glass='glass-tinted #46606e',thin='steel-painted #dedace'
// [height, distance of a leg from the axis, half the distance within a pair, depth of a leg]
const line=[[0,15,1.75,2.5],[6,13.55,1.72,2.4],[12,12.3,1.68,2.3],[20,10.8,1.62,2.15],[30,9.3,1.55,2],[42,7.9,1.45,1.9],[56,6.7,1.35,1.75],[72,5.7,1.25,1.65],[92,4.85,1.15,1.6],[113.7,4.35,1.05,1.6],[122,4.55,1.1,1.6],[130,5.3,1.3,1.6],[137,6.7,1.6,1.5],[143,8.9,2,1.3],[148.6,12.4,2.6,1]]
export default {
 id:'space-needle',name:'Space Needle',words:'needle seattle tower century 21 world fair',city:'Seattle',country:'USA',
 at:[47.620507,-122.349305],heading:0,year:1962,foot:{r:19},sea:41,
 source:'Seattle Landmarks Preservation Board, nomination of 1998 (605 feet, waist at 373 feet, legs on a circle of 102 feet); width of 138 feet in the encyclopedias; outlines and parts in OpenStreetMap',
 dims:[{what:'height',m:184.4,along:'y'},{what:'width of the halo',m:42.1,along:'u',from:150,to:158}],
 view:{eye:[-795,62,1001],look:[0,92,0],lens:85,hour:19.5,near:[3,1.7,22]},
 build(k){
   const near=k.level>0
   k.ring(3,0,()=>{
     for(let i=1;i<line.length;i++){
       const far=[3,6,9,12,14].indexOf(i)
       if(!near&&far<0)continue
       const [y,r,s,d]=line[near?i-1:[0,3,6,9,12][far]],[Y,R,S,D]=line[i]
       for(const m of [-1,1])k.beam([m*s,y,r],[m*S,Y,R],near?.95:1.1,white,(d+D)/2)
       // Plates tie the pair together.
       if(near)for(let j=0;j<2;j++){const t=(j+.5)/2,b=(p,q)=>p+(q-p)*t;k.box(0,b(r,R),b(y,Y)-.35,b(y,Y)+.35,2*b(s,S),.5,white)}
     }
     // Above the waist each leg opens like a hand under the saucer.
     if(near)for(const m of [-1,1])for(const [u,v] of [[4.6,11.9],[7.4,10.6]])k.beam([m*1.3,130,5.2],[m*u,148.8,v],.5,white,.9)
     if(near){k.box(0,15.1,-.5,.7,6.4,4.4,'concrete-cast #b4afa4');k.close(0,1,16,()=>{for(const m of [-1,1])for(const e of [-1,1])for(let i=0;i<4;i++)k.cyl(m*1.75+e*.62,14.2+i*.6,.7,.86,.07,'galvanized-steel')},40)}
   })
   // The core: stairs behind six posts, and three lifts that run outside of it.
   k.cyl(0,0,0,147,near?2.2:3,core)
   if(near){
     k.ring(6,2.75,()=>k.box(0,0,6,147,.55,.55,core));for(let i=0;i<34;i++)k.cyl(0,0,8+i*4.1,8.3+i*4.1,2.95,core)
     k.ring(3,3.5,i=>{for(const m of [-1,1])k.box(m*1.05,0,6,147,.18,.22,thin);const y=[38,96,71][i];k.box(0,.55,y,y+3.1,1.9,1.5,'steel-painted #c98a2e');k.box(0,1.32,y+1,y+2.5,1.6,.1,glass)},{from:60,to:420})
   }
   // The pavilion at the foot, all glass since 2018.
   k.cyl(0,0,0,5.2,near?17.4:18.6,glass);k.cyl(0,0,5.2,6,18.8,white)
   if(near){k.cyl(0,0,0,.35,18.9,'concrete-cast #b8b3a8');k.cyl(0,0,6,6.4,17.8,'roof-membrane #a9a69c');k.ring(48,17.5,()=>k.box(0,0,.3,5.2,.12,.24,thin));k.cyl(0,0,2.5,2.62,17.52,thin)
     k.box(0,17.6,.3,3.4,5.4,2.4,'glass-clear');k.box(0,17.3,3.4,3.9,6.2,3.2,white)}
   // The room at 30 m, a triangle with three wings, and a small one above it.
   k.ring(3,0,()=>{k.box(0,8.6,30.5,31.3,near?15.4:15,12.6,white);k.box(0,8.4,31.3,35.7,14.6,12,glass);k.box(0,8.6,35.7,36.6,15.4,12.6,white)
     if(near){for(let i=0;i<8;i++)k.box((i-3.5)*2.08,14.42,31.3,35.7,.14,.2,thin);for(const s of [-1,1])for(let i=0;i<4;i++)k.box(s*7.32,6+i*2.6,31.3,35.7,.2,.14,thin);k.box(0,6.6,60.9,64,5.2,2.4,white)}})
   // Under the saucer: a flare with ribs.
   k.cyl(0,0,141.5,149,3,under,{top:14.4});k.cyl(0,0,149,150,14.9,white);k.cyl(0,0,150,152.4,16.4,white,{top:16.65})
   if(near)k.ring(48,0,()=>k.beam([0,143.2,5.6],[0,149.2,14.9],.14,white,.7))
   // The restaurant, whose floor turns once in three quarters of an hour.
   k.cyl(0,0,152.4,154.7,15.3,glass);k.cyl(0,0,154.7,156.1,15.8,white,{top:13.6})
   if(near)k.ring(48,15.35,()=>k.box(0,0,152.4,154.8,.1,.22,thin))
   // The halo: two rings and blades between them, with the sky in the gaps.
   k.cyl(0,0,154.35,155,21.05,white,{hole:near?.965:.78})
   if(near){k.cyl(0,0,154.4,154.9,17.1,white,{hole:.94});k.ring(96,18.2,()=>k.box(0,0,154.45,154.85,.2,5.2,white));k.ring(24,18,()=>k.beam([0,152.2,-1.6],[0,154.5,2.9],.22,white,.5))}
   // The open deck with its wall of glass, and the roof like a flat hat.
   k.cyl(0,0,156.1,158.2,13.4,white);k.cyl(0,0,158.2,158.6,16.2,white);k.cyl(0,0,158.6,161.3,10.6,glass);k.cyl(0,0,161.3,162.1,13.7,white);k.cyl(0,0,162.1,164.5,13.6,white,{top:8.4})
   if(near){k.ring(48,16,()=>{k.box(0,0,158.6,161.4,.07,.09,thin);k.pane(1.04,-.02,158.7,161.3,2.02,.03)});k.ring(24,12.3,()=>k.box(0,0,158.6,161.4,.16,.3,white));k.ring(24,0,()=>k.beam([0,162.2,13.6],[0,164.6,8.4],.16,thin,.3))}
   k.cyl(0,0,164.5,167,7.6,glass);k.cyl(0,0,167,167.9,9.8,white);k.cyl(0,0,167.9,168.7,7.3,white,{top:4});k.cyl(0,0,168.7,170.4,1.85,white)
   if(near)k.ring(24,7.7,()=>k.box(0,0,164.4,167,.14,.2,white))
   // The mast: three legs that meet, then a needle.
   if(near)k.ring(3,0,()=>k.bar([0,168.6,3.4],[0,177,.35],.16,white))
   k.cyl(0,0,170.4,180,.42,white,{top:.2});k.cyl(0,0,180,184.4,.12,white)
 }
}
