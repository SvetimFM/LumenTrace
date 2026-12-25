// Tokyo Skytree. Its plan is a triangle on the ground and a circle from 300 m up: a net of
// white tubes around a shaft of concrete, two decks like cups, and a mast.
const white='steel-painted #dfe6e8|d9e1e4',pale='steel-painted #cdd6d9',shaft='concrete-cast #b4babb',glass='glass-tinted #4a6474'
const mix=(a,b,t)=>a+(b-a)*t
// How far the net is from the axis at a height, towards a corner (c 1) or the middle of a side (c 0).
const reach=(y,c)=>{const t=Math.min(1,y/300),s=1-(1-t)**1.55;return y>300?mix(14.6,14.2,(y-300)/40):mix(c?37.2:18.9,14.6,s)}
const spot=(y,a)=>{
 // The angle within a third, -60 to 60 about a corner. Low down the outline is the straight side.
 const q=((a%120)+180)%120-60,t=Math.min(1,y/300),R=reach(y,1),r=reach(y,0),line=Math.min(R,r/Math.cos((60-Math.abs(q))*Math.PI/180)),d=mix(line,mix(r,R,Math.cos(q*Math.PI/60)/2+.5),t*t),g=a*Math.PI/180
 return [d*Math.sin(g),y,d*Math.cos(g)]
}
export default {
 id:'tokyo-skytree',name:'Tokyo Skytree',words:'skytree sky tree sumida oshiage tower',city:'Tokyo',country:'Japan',
 at:[35.710063,139.8107],heading:180,year:2012,foot:{r:39},sea:2,
 source:'Tobu Tower Skytree and Nikken Sekkei (634 m, a triangle of about 68 m a side at the foot, a circle from about 300 m, decks at 350 and 450 m)',
 dims:[{what:'height',m:634,along:'y'},{what:'side of the triangle at the foot',m:68,along:'u',from:0,to:1.5}],
 view:{eye:[-60,1.7,640],look:[0,310,0],lens:24,hour:9,near:[0,1.7,26]},
 build(k){
   const near=k.level>0,n=near?18:3,rows=[0]
   if(near)for(let y=8;y<338;y+=y<60?13:15.4)rows.push(y);else rows.push(60,140,230)
   rows.push(338)
   // A corner looks ahead at angle 0, so the side that people arrive at is behind: turn by 180.
   const p=(j,i)=>spot(rows[j],180+(i%n)*360/n)
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
     const corner=i%(n/3)===0,r=corner?mix(1.15,.7,j/rows.length):.42,a=p(j-1,i),A=p(j,i),b=p(j-1,i+1),B=p(j,i+1)
     if(!near){k.bar(a,A,2.2,white);k.bar(a,B,.9,white);k.bar(b,A,.9,white);continue}
     // The sides are open to the squares under the tower.
     const door=j<2&&!corner&&(i+1)%(n/3)!==0
     if(corner||j>1)k.bar(a,A,r,white)
     k.bar(A,B,.32,white)
     if(!door){k.bar(a,B,.36,white);k.bar(b,A,.36,white)}
   }
   // Every corner is a tripod of its own: two more tubes behind the first, tied to it.
   if(near)k.ring(3,0,(_,a)=>{
     for(let j=1;j<14;j++){
       const w=y=>3.6*(1-y/260),d=y=>reach(y,1)-7.2*(1-y/260),y=rows[j-1],Y=rows[j]
       for(const s of [-1,1]){k.bar([s*w(y),y,d(y)],[s*w(Y),Y,d(Y)],.5,white);k.bar([s*w(y),y,d(y)],[0,Y,reach(Y,1)],.24,white)}
       k.bar([-w(Y),Y,d(Y)],[w(Y),Y,d(Y)],.24,white)
     }
   },{from:180,to:540})
   k.ring(3,0,()=>k.box(0,33.4,0,1.2,near?7.5:11,near?7.5:11,'granite-grey #9a9c9a'),{from:180,to:540})
   // The shaft of concrete, a pagoda's middle post, with the lifts around it.
   k.cyl(0,0,0,375,near?5:9,shaft);if(near)k.ring(6,6.6,()=>k.box(0,0,0,445,1.5,1.5,pale))
   k.cyl(0,0,0,7,12,glass);k.cyl(0,0,7,8,13.5,pale)
   // The lower deck: three storeys of glass that lean out, 340 to 350 m.
   k.revolve(0,0,[[331,14.2],[338.5,17]],pale);k.revolve(0,0,[[338.5,17],[340,18.6]],white)
   for(const [y,r,Y,R] of [[340,18.3,344.2,19.8],[345,20,349.2,21.4],[350,21.6,355.4,23.2]]){k.cyl(0,0,y,Y,r,glass,{top:R});k.cyl(0,0,Y,Y+.8,R+.45,white);if(near)k.ring(36,0,()=>k.beam([0,y,r+.05],[0,Y,R+.05],.16,white,.3))}
   k.cyl(0,0,356.2,359,22.4,white,{top:20.5});k.cyl(0,0,359,361,17.5,pale)
   if(near)k.ring(24,21.6,i=>{k.box(0,0,356.2,362,.25,.25,white);if(i%3===0)k.disc(0,363,.4,1.3,.7,'steel-painted #eef1f1')})
   if(near)k.cyl(0,0,361.7,362,21.8,white,{hole:.975})
   // The upper tube, laced, to the gallery of 445 to 450 m with its ramp around it.
   const tube=(y0,y1,r0,r1,m,h,b)=>{
     for(let j=0;j<h;j++)for(let i=0;i<m;i++){
       const at=(jj,ii)=>{const t=jj/h,q=ii*2*Math.PI/m,r=mix(r0,r1,t);return [r*Math.sin(q),mix(y0,y1,t),r*Math.cos(q)]},a=at(j,i),A=at(j+1,i),B=at(j+1,i+1),c=at(j,i+1)
       k.bar(a,A,b,white);if(near){k.bar(A,B,b*.6,white);k.bar(a,B,b*.6,white);k.bar(c,A,b*.6,white)}
     }
   }
   if(near)tube(359,441,11.2,9.6,12,6,.42);else k.cyl(0,0,359,441,10.6,pale,{top:9.4})
   k.cyl(0,0,437,444.5,9.8,pale,{top:14.2});k.cyl(0,0,444.5,445,14.8,white)
   for(const [y,r] of [[445,14.2],[450.4,13.7]]){k.cyl(0,0,y,y+4.6,r,glass,{top:r+.5});k.cyl(0,0,y+4.6,y+5.4,r+.9,white);if(near)k.ring(30,r+.35,()=>k.box(0,0,y,y+4.6,.14,.4,white))}
   if(near)for(let i=0;i<30;i++){const q=i*12*Math.PI/180,Q=(i+1)*12*Math.PI/180,y=445.5+i*.17;k.bar([16.4*Math.sin(q),y,16.4*Math.cos(q)],[16.4*Math.sin(Q),y+.17,16.4*Math.cos(Q)],1.5,'glass-tinted #6c8896')}
   k.cyl(0,0,455.8,458,12.6,pale);if(near)tube(458,496,7.6,6.6,9,4,.34);k.cyl(0,0,458,497,near?4:7,pale)
   for(const y of [463,474,485])k.cyl(0,0,y,y+1.1,8.6,white)
   if(near)k.ring(9,8.4,i=>{for(const y of [464.1,475.1])k.box(0,0,y,y+3.6,1.5,.5,'steel-painted #eef1f1')})
   k.cyl(0,0,496,498,8.2,white)
   // The mast of 137 m, in drums that grow thinner.
   for(const [y,Y,r] of [[498,546,3.3],[546,582,2.6],[582,612,1.9],[612,630,1.35],[630,634,.25]]){k.cyl(0,0,y,Y,r,pale);k.cyl(0,0,y,y+.9,r+.8,white);if(near&&Y-y>10)for(let h=y+4;h<Y-2;h+=4.8)k.ring(4,r,()=>k.box(0,.1,h,h+3.9,r*.95,.4,'steel-painted #eceff0'),{from:45,to:405})}
 }
}
