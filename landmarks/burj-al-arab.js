// The Burj Al Arab, a sail before the wind on an island of its own. Two wings of rooms in a V,
// a mast at their meeting, and a skin of white cloth that closes the front.
const white='steel-painted #ebe9e2',cloth='linen #f0ede4|ece9e0',glass='glass-tinted #5f8597|67909f',blue='glass-tinted #3f7ea0',stone='limestone #d6c9ae',rock='concrete-cast #a49a88',gold='gold'
const mastV=-50,open=22.6,H=226
// How far the front edge of a wing is from the mast at a height.
const arm=y=>94*Math.sqrt(Math.max(.004,1-((y+18)/250)**2.3))
const tip=(s,y,d=0)=>{const a=open*Math.PI/180,r=arm(y)+d;return [s*(r*Math.sin(a)+1),y,mastV+r*Math.cos(a)]}
export default {
 id:'burj-al-arab',name:'Burj Al Arab',words:'burj al arab jumeirah hotel sail dubai',city:'Dubai',country:'United Arab Emirates',
 at:[25.141287,55.185216],heading:130,year:1999,foot:{r:78},sea:4,
 source:'WS Atkins and Council on Tall Buildings and Urban Habitat (321 m with the mast, 56 floors, island 280 m from the beach)',
 dims:[{what:'height',m:321,along:'y'},{what:'depth from the mast to the sail (OpenStreetMap)',m:108.6,along:'v',from:12,to:40}],
 view:{eye:[330,2,330],look:[0,140,0],lens:28,hour:17.5,near:[0,7,76]},
 build(k){
   const near=k.level>0,n=near?26:5
   for(let i=0;i<n;i++){
     const y=9+(H-9)*i/n,Y=9+(H-9)*(i+1)/n,L=arm(Y)
     if(L<5)continue
     for(const s of [-1,1])k.at(0,0,mastV,s*open,()=>{
       k.wall(0,L/2,y,Y,15,L,glass,{style:'curtain',rise:4,pitch:2.6,use:'hotel'})
       if(!near)return
       // Balconies: a white edge at every storey of two floors.
       k.box(0,L/2+.4,Y-1,Y,16.2,L+.8,white);k.box(s*7.7,L/2,y+3,y+3.4,.7,L,white)
     })
     // The cloth, in fields between bows of steel, that swells ahead.
     const m=near?8:3,bow=(j,h)=>{const t=2*j/m-1,p=tip(1,h);return [p[0]*t,h,p[2]+(15+5*Math.sin(Math.PI*Math.min(1,h/H)))*(1-t*t)]}
     for(let j=0;j<m;j++){k.quad(bow(j,y),bow(j+1,y),bow(j+1,Y),bow(j,Y),cloth);if(near&&i%2)k.bar(bow(j,Y),bow(j+1,Y),.28,white)}
   }
   for(const s of [-1,1]){
     // The bone of each side: a bent leg of steel from the island to the mast, tied by huge crosses.
     const q=near?18:4,p=(y,d)=>{const [u,h,v]=tip(s,Math.min(y,H-2),d);return [u+s*(8.4-y/H*3),h,v]}
     for(let i=0;i<q;i++){const y=H*i/q,Y=H*(i+1)/q;k.beam(p(y,6),p(Y,6),near?2.4:3.4,white,near?3:4);if(near)k.beam(p(y,1.6),p(Y,1.6),1,white,1)
       if(near)k.bar(p(y,1.6),p(Y,6),.35,white)}
     if(near)for(const [y,Y] of [[6,74],[74,136],[136,190]]){const b=h=>[s*9.6,h,mastV+4],f=h=>p(h,4);k.beam(b(y),f(Y),1.9,white,1.5);k.beam(f(y),b(Y),1.9,white,1.5);k.beam(b(Y),f(Y),1.2,white,1.2)}
   }
   // The mast at the back, and its needle.
   k.box(0,mastV-3,0,236,near?9:12,8,white)
   if(near)for(const s of [-1,1]){k.box(s*6.4,mastV-2,0,226,2.4,5,white);for(let y=12;y<226;y+=8.4)k.box(s*5,mastV-7.1,y,y+6.6,2.6,.4,blue)}
   k.beam([0,232,mastV-3],[0,282,mastV-1.5],near?4.4:5,white,3.4);k.cyl(0,mastV-1.5,280,305,1.3,white,{top:.7});k.cyl(0,mastV-1.5,305,321,.45,white,{top:.2})
   if(near){for(const s of [-1,1])k.beam([s*5,226,mastV+1],[s*.8,270,mastV-1],1.1,white,1.6);for(let i=0;i<6;i++)k.box(0,mastV-2.4,238+i*7,239+i*7,6.6-i*.6,4.6,white)}
   // The restaurant hangs out over the sea on both sides of the mast at 200 m.
   k.box(0,mastV-6,198,199.4,54,13,white);k.box(0,mastV-6,199.4,203.8,52,11.6,blue);k.box(0,mastV-6,203.8,205.4,54,13,white);if(near)for(const s of [-1,1]){k.cyl(s*27,mastV-6,198,205.4,6.4,white);k.cyl(s*27.3,mastV-6,199.5,203.7,6.5,blue);k.beam([s*8,186,mastV-4],[s*22,198,mastV-6],1.2,white,2)}
   // The disc for helicopters, on struts before the top of the sail.
   const y=212,v=tip(1,205)[2]+12
   k.cyl(0,v,y,y+1.2,12,white);k.cyl(0,v,y+1.2,y+1.3,11,'lawn #4d7a52');k.cyl(0,v,y-1,y,10,white)
   if(near){k.cyl(0,v,y+1.31,y+1.36,5.6,white,{hole:.9});for(const s of [-1,1]){k.box(s*1.6,v,y+1.31,y+1.38,.6,4.6,white);k.beam([s*7,y-1,v+3],[s*9,184,tip(1,184)[2]],.9,white,.9);k.beam([s*3,y-1,v-6],[s*7,205,tip(1,205)[2]-2],.8,white,.8)}k.box(0,v,y+1.31,y+1.38,3.2,.6,white);k.box(0,v-14,y,y+1,6,16,white)}
   // The island, its sloping stones, the way in under a canopy.
   k.cyl(0,0,-3,5,77,rock,{top:near?72:75});k.cyl(0,0,5,9,66,stone);if(near){k.cyl(0,0,8.6,9.4,67,white);k.ring(92,65.9,i=>k.box(0,0,5.4,8.4,2.6,.4,i%3?blue:stone));k.ring(72,75,i=>k.box(0,0,-1+i%2,1.8+i%2,3.8,3.4,rock,{turn:20,tilt:-25}));
     k.box(0,67,5,5.4,26,9,stone);k.box(0,69,9.6,10.3,18,10,white);for(const s of [-1,1])k.cyl(s*7.6,72.4,5,9.6,.5,gold);k.box(0,66.2,5.2,8.6,8,.4,'glass-clear');for(const s of [-1,1])k.box(s*4.2,66.3,5.2,8.8,.4,.6,gold)}
 }
}
