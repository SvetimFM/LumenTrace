// The Oriental Pearl Tower. Large and small pearls that fall on a plate of jade: three shafts
// of concrete, two great balls between them, small ones on them, and a mast.
const cement='concrete-cast #b9b3aa',pearl='glass-tinted #a34a5c|b0566a|97425a',dark='glass-tinted #5b2b38',rib='steel-painted #d9c9c8',grey='steel-painted #b9bcbd',grass='lawn #567a3f',white='composite-panel #e2e0da'
export default {
 id:'oriental-pearl-tower',name:'Oriental Pearl Tower',words:'oriental pearl dongfang mingzhu pudong lujiazui',city:'Shanghai',country:'China',
 at:[31.241946,121.495260],heading:256,year:1994,foot:{r:48},sea:4,
 source:'Shanghai Oriental Pearl Group and Jiang Huancheng, East China Architectural Design Institute (468 m; spheres of 50, 45 and 14 m at 68 to 118, 250 to 295 and 334 to 350 m; shafts of 9 m)',
 dims:[{what:'height',m:468,along:'y'},{what:'diameter of the lower sphere',m:50,along:'u',from:92.5,to:93.5},{what:'diameter of the upper sphere',m:45,along:'u',from:272,to:273}],
 view:{eye:[60,1.7,480],look:[0,225,0],lens:24,hour:18.5,near:[0,1.7,50]},
 build(k){
   const near=k.level>0
   const ball=(y,r,rows,n)=>{
     k.ball(0,y,0,r,r,r,near&&r>10?dark:pearl);if(!near)return
     // Panes in diamonds over the darker glass behind.
     if(r>10){const at=(i,j)=>{const b=(-80+160*j/rows)*Math.PI/180,a=(i+(j%2)/2)*2*Math.PI/n,R=r+.12;return [R*Math.cos(b)*Math.sin(a),y+R*Math.sin(b),R*Math.cos(b)*Math.cos(a)]}
       for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const e=j%2,a=at(i,j),b=at(i+1,j),c=at(i+e,j+1);if(Math.abs(j-rows/2+.5)>1)k.tri(a,b,c,pearl);k.bar(a,c,.09,rib);k.bar(at(i+1-0,j),c,.09,rib)}}
     for(const h of r>10?[-.12,.12]:[0])k.cyl(0,0,y+h*r-.4,y+h*r+.4,r*Math.sqrt(1-h*h)+.55,rib)
   }
   // Three shafts of 9 m, tied by rings, and three that lean in from outside.
   for(let i=0;i<3;i++)k.at(0,0,0,120*i,()=>{
     k.cyl(0,7.6,0,287,4.5,cement);k.bar([0,0,42],[0,72,13],3.5,cement);k.ball(0,2.6,43.5,4.6,3,4.6,cement)
     if(near){for(let y=8;y<250;y+=8)if(y<64||y>120)k.cyl(0,7.6,y,y+.16,4.54,'concrete-cast #a29b91')}
   })
   // Five little balls hang between the shafts, rooms of a hotel.
   for(let i=0;i<5;i++){const y=135.5+i*24.5;k.ball(0,y,0,6.6,6.6,6.6,near?pearl:pearl);k.cyl(0,0,y-9.4,y-8.4,13.2,cement);if(near)k.cyl(0,0,y-.5,y+.5,6.9,rib)}
   if(near)for(const y of [30,48,122,248])k.cyl(0,0,y,y+2,13,cement)
   ball(93,25,14,30);ball(272.5,22.5,13,28)
   k.cyl(0,0,113,119,14.5,white,{top:12.5});k.cyl(0,0,64,70,13,white,{top:15});k.cyl(0,0,246,252,12.6,white,{top:13.4});k.cyl(0,0,293,297,11.6,white,{top:9})
   // One shaft goes on to the smallest ball, the capsule.
   k.cyl(0,0,285,335,4.4,cement,{top:3.6});k.ball(0,342,0,7,7.8,7,pearl);if(near){for(const h of [-1.6,1.6])k.cyl(0,0,341.7+h,342.3+h,7.1,rib);k.cyl(0,0,333,335.4,4.4,white,{top:5.4});for(let y=300;y<332;y+=6)k.cyl(0,0,y,y+.8,4.9,grey)}
   for(const [y,Y,r] of [[348,372,2.3],[372,396,1.8],[396,420,1.35],[420,442,.95],[442,458,.6],[458,468,.22]]){k.cyl(0,0,y,Y,r,grey);if(near){k.cyl(0,0,y,y+.9,r+.7,white);if(r>.9)for(let h=y+2;h<Y-3;h+=5)k.ring(4,r,()=>k.box(0,.1,h,h+4,r*.8,.4,white))}}
   // The plate: a hill of grass with a hall in it, and round houses of glass at its foot.
   k.cyl(0,0,-.5,3,47,near?'granite-grey #a49c92':cement);k.cyl(0,0,3,9,40,grass,{top:26});k.cyl(0,0,9,16,19,near?'glass-tinted #57636a':white);k.cyl(0,0,16,17.4,21.5,white)
   if(near){k.ring(48,19.1,()=>k.box(0,0,9,16,.2,.3,rib));k.ring(3,0,()=>{k.ball(0,5.5,36,8.5,8.5,8.5,pearl);k.cyl(0,36,5.1,5.9,8.8,rib)},{from:60,to:420});k.box(0,45,3,3.2,12,6,'granite-grey #8f8880');for(let i=0;i<6;i++)k.box(0,47+i*.45,0,2.7-i*.45,12,.5,'granite-grey #aaa298')}
 }
}
