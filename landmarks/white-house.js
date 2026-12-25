// The White House, from its north: the porch where cars drive up. Its other side
// looks over the lawn with a round bay, two flights of stairs and Truman's balcony.
const white='painted-wood #f0ede4|ebe7dd|f4f1e9',trim='painted-wood #f7f5ee',deep='glass-tinted #2d343b',roof='lead #a5a8a6',lawn='lawn',road='granite-grey #8f8c86',iron='cast-iron #2b2c2e'
const G=3.5,{sin,cos,PI}=Math // the lawn of the north lies a storey higher than that of the south
export default {
 id:'white-house',name:'White House',words:'white house washington president residence pennsylvania avenue oval office',city:'Washington',country:'United States',
 at:[38.897643,-77.036552],heading:0,year:1800,sea:17,foot:{p:[[-26,20],[26,20],[26,-13.2],[6,-18],[-6,-18],[-26,-13.2]]},
 source:'White House Historical Association; Wikipedia, White House (168 ft long, 85 ft 6 in wide without its porches, 70 ft high on the south and 60 ft 4 in on the north)',
 dims:[{what:'height of the south side',m:21.3,along:'y'},{what:'length',m:51.2,along:'u',from:8,to:9}],
 view:{eye:[-26,5.2,68],look:[-1,10.5,0],lens:30,hour:10,near:[-5,5.2,31]},
 build(k){
   const near=k.level>0,N=13.03,W=25.6,E=17.9 // the walls, the cornice
   // ---- the house of three storeys and one below the lawn
   k.box(0,0,0,E,2*W,2*N,white);k.box(0,0,E-.9,E,2*W+1.1,2*N+1.1,trim);k.box(0,0,E,E+.5,2*W-1,2*N-1,roof)
   k.box(0,0,E+.4,E+2.2,42,17,white);k.box(0,0,E+2.1,E+2.5,42.6,17.6,roof)
   for(const [u,v] of [[-16,4],[16,4],[-16,-4],[16,-4]])k.box(u,v,E+2,21.3,3.1,1.6,white)
   // ---- the lawn of the north with its drive
   k.box(0,24.5,0,G-.05,64,23,lawn);k.wedge(0,46,0,G-.05,64,20,lawn);for(const s of [-1,1]){k.wedge(s*41,20,0,G-.05,32,18,lawn,{turn:s*90});k.tri([s*32,G-.05,36],[s*50,0,36],[s*32,0,56],lawn)};for(const s of [-1,1])k.box(s*29,6,0,G-.05,6,14,lawn)
   if(near)for(let i=0;i<11;i++){const a=(-75+15*i)*PI/180;k.box(24*sin(a),16+12*cos(a),G-.06,G+.02,7,6.4,road,{turn:a*180/PI})}
   const rail=(a,b,y)=>k.balustrade(a,b,y,trim,{high:1.15,every:.5})
   if(near){rail([-W-.3,N+.3],[W+.3,N+.3],E);rail([-W-.3,-N-.3],[-5.6,-N-.3],E);rail([5.6,-N-.3],[W+.3,-N-.3],E);for(const s of [-1,1])rail([s*(W+.3),-N],[s*(W+.3),N],E)}
   else k.box(0,0,E,E+1.15,2*W+.6,2*N+.6,trim)
   // A window with its frame; over it a triangle, a bow or a straight ledge.
   const win=(u,v,y,Y,w,top)=>{
     k.box(u,v+.02,y-.12,Y+.12,w+.5,.12,trim);k.box(u,v+.07,y,Y,w,.08,deep);k.box(u,v+.12,(y+Y)/2-.04,(y+Y)/2+.04,w,.06,trim);for(const e of [-w/6,w/6])k.box(u+e,v+.12,y,Y,.05,.05,trim)
     k.box(u,v+.14,y-.34,y-.12,w+.7,.36,trim)
     if(top){k.box(u,v+.18,Y+.22,Y+.45,w+1,.46,trim);if(top===1)k.gable(u,v+.18,Y+.45,.62,w+1.1,.5,trim);if(top===2)k.disc(u,Y+.45,v+.18,(w+1)/2,.44,trim,{high:.5});for(const e of [-1,1])k.box(u+e*(w/2+.3),v+.14,Y-.1,Y+.24,.22,.3,trim)}
   }
   const wall=(n,l,skip)=>{for(let i=0;i<n;i++){const u=(i-(n-1)/2)*l;if(skip(i))continue;win(u,0,G+1.9,G+5.6,1.35,i%2?1:2);win(u,0,G+8.2,G+10.8,1.35,3);k.box(u,.02,1,2.6,1.3,.1,deep)}}
   if(near){
     for(const t of [0,180])k.at(0,0,t?-N:N,t,()=>{
       for(let i=0;i<14;i++)if(i<5||i>8)k.box((i-6.5)*3.92,.18,G+.6,E-1,.72,.36,trim)
       wall(11,4.55,i=>t?i>3&&i<7:i>3&&i<7);k.box(0,.12,G+.1,G+.6,2*W+.3,.4,trim)
       for(let i=0;i<60;i++)k.box((i-29.5)*.86,.42,E-1.2,E-.9,.4,.4,trim)
     })
     for(const s of [-1,1])k.at(s*W,0,0,s*90,()=>{for(let i=0;i<7;i++)k.box((i-3)*4.1,.18,G+.6,E-1,.72,.36,trim);wall(6,4.1,i=>i===2||i===3);for(const u of [-1,1])k.box(u,.1,G+8.2,G+10.6,1.1,.1,deep);k.disc(0,G+10.6,.06,2.3,.1,trim);k.disc(0,G+10.6,.12,1.95,.1,deep);k.box(0,.08,G+1.8,G+5.6,3.6,.1,deep);k.box(0,.14,G+1.8,G+5.6,.3,.1,trim)})
   }
   // ---- the north porch: four columns in front, two and two behind, a lantern
   const top=E-2.2
   k.box(0,N+4.6,G-.3,G+.6,20.6,9.4,'marble-white #dcd8cd');k.box(0,N+4.5,top,E-.5,19.6,9.2,trim);k.box(0,N+4.7,E-.6,E,21,10,trim);k.gable(0,N+4.6,E,3,21.2,10,trim)
   const post=(u,v,y,Y)=>near?k.column(u,v,y,Y,.62,trim,{order:'ionic',flutes:18}):k.box(u,v,y,Y,1.2,1.2,trim)
   for(const u of [-8.8,-3.2,3.2,8.8])post(u,N+8.2,G+.6,top);for(const s of [-1,1])post(s*8.8,N+4,G+.6,top)
   if(near){
     k.gable(0,N+9.62,E+.35,2.1,17,.1,'painted-wood #dcd9d0');for(const s of [-1,1])k.beam([s*10.4,E+.1,N+9.7],[0,E+3.05,N+9.7],.34,trim,.5);for(let i=0;i<22;i++)k.box((i-10.5)*.92,N+9.45,E-.95,E-.6,.4,.4,trim)
     // The door under its fan of glass, with the lamp that hangs before it.
     k.box(0,N+.1,G+.6,G+5.4,4.6,.24,trim);k.box(0,N+.2,G+.6,G+4,1.7,.16,'oak #3f2e22');for(const s of [-1,1])k.box(s*1.5,N+.2,G+1,G+4,.6,.16,deep);k.disc(0,G+4.3,N+.2,1.75,.16,deep);k.disc(0,G+4.3,N+.26,1.85,.2,trim,{hole:.88})
     for(const s of [-1,1]){win(s*4.55,N,G+1.9,G+5.6,1.35,2)}for(const u of [-4.55,0,4.55])win(u,N,G+8.2,G+10.8,1.35,3)
     k.bar([0,top,N+5],[0,G+8.6,N+5],.05,iron);k.box(0,N+5,G+6.6,G+8.4,1,1,iron);k.lamp(0,G+7.5,N+5,.62)
     k.steps(0,N+10.4,G-.05,0+19,2.2,4,.16,.45,'marble-white #dcd8cd',{side:true});for(const s of [-1,1]){k.cyl(s*10.8,N+9,G,G+2.6,.09,iron);k.lamp(s*10.8,G+2.9,N+9,.24)}
   }
   // ---- the south: a bay like a bow, six tall columns, a balcony, two stairs
   k.at(0,0,-N,180,()=>{
     k.cyl(0,-1.6,0,E,near?5.2:6.4,white);k.cyl(0,-1.6,E-2.2,E-.5,7.2,trim);k.cyl(0,-1.6,E-.6,E,7.8,trim);k.cyl(0,-1.6,0,G+.5,near?7.4:7,white)
     if(!near)return
     k.at(0,0,-1.6,0,()=>{
       k.cyl(0,0,G+.2,G+.6,7.7,trim);k.cyl(0,0,G+7.3,G+7.65,7.1,trim)
       k.ring(6,6.75,()=>k.column(0,0,G+.6,E-2.2,.52,trim,{order:'ionic',flutes:16}),{from:-75,to:75})
       k.ring(5,5.2,i=>{k.box(0,.04,G+.6,G+5.4,1.7,.12,trim);k.box(0,.1,G+.6,G+5,1.3,.1,deep);k.box(0,.04,G+8,G+11.2,1.6,.12,trim);k.box(0,.1,G+8.1,G+11,1.2,.1,deep)},{from:-60,to:60})
       k.ring(5,7.36,i=>k.arch(0,.1,0,1.6,3.6,2.4,1.5,.3,white,{n:3}),{from:-60,to:60});k.ring(5,7.4,()=>{k.box(0,.02,0,1.7,1.4,.1,deep);k.disc(0,1.7,.02,.7,.1,deep)},{from:-60,to:60})
       for(const y of [G+.6,G+7.65])k.ring(44,7.35,()=>k.bar([0,y,0],[0,y+.95,0],.03,iron),{from:-86,to:86});for(const y of [G+1.55,G+8.6])k.ring(24,7.35,()=>k.box(0,0,y,y+.06,1,.07,iron),{from:-86,to:86})
       k.ring(13,7.45,()=>k.box(0,0,E,E+1.15,.3,.3,trim),{from:-90,to:90});k.cyl(0,0,E+1,E+1.15,7.6,trim,{hole:.95})
     })
     // Two stairs curve up to the first floor.
     for(const s of [-1,1])for(let i=0;i<14;i++){const t=i/13,a=(82-34*t)*PI/180,r=10.4-1.3*t*0;k.box(s*r*sin(a)*(1.12-.12*t),-1.6+r*cos(a)*(.9+.05*t),0,.3+(G+.2)*t,1.1,2.1,white,{turn:s*(a*180/PI)});k.box(s*(r+1)*sin(a)*(1.12-.12*t),-1.6+(r+1)*cos(a)*(.9+.05*t),.3+(G+.2)*t,1.3+(G+.2)*t,.8,.1,iron,{turn:s*(a*180/PI)})}
   })
   // The flag.
   k.bar([0,E+2.4,0],[0,21.3,0],.08,trim)
   if(near){k.steps(0,-N-9.4,0,9,2.4,3,.15,.4,'marble-white #dcd8cd')
     // Two trees that every picture of its south has: magnolias by Jackson.
     for(const s of [-1,1])for(let i=0;i<5;i++)k.ball(s*(13+i%2*2.4),2.4+i*1.1,-N-3.4-(i%3)*.7,2.2-i*.18,1.7,2-i*.15,'lawn #3e5a35')}
 }
}
