// Tokyo Tower. Four laced legs that curve together, a deck like a box at a third of the
// height and a round one above it. Painted by law in seven bands of orange and white.
const red='steel-painted #d2401f',white='steel-painted #ece8e0',glass='glass-tinted #31404a',grey='concrete-cast #b9b4aa'
const band=y=>y<88?red:y<131?white:y<164?red:y<197?white:y<250?red:y<292?white:red
// [height, half the width outside, width of a leg]
const line=[[2,42.6,5.6],[11,38.9,5.4],[20.5,35.2,5.2],[30,31.8,5],[39.5,28.6,4.8],[49,25.8,4.6],[58.5,23.2,4.4],[68,20.9,4.2],[78,18.7,4],[88,16.8,3.8],[99,15,3.6],[110,13.4,3.4],[121,12,3.2]]
const mast=[[131,9.8],[139,9.2],[147.5,8.6],[156,8],[164,7.45],[172.5,6.9],[181,6.4],[189,5.95],[197,5.5],[205.5,5.05],[214,4.6],[221,4.3]]
export default {
 id:'tokyo-tower',name:'Tokyo Tower',words:'tokyo tower japan radio tower minato',city:'Tokyo',country:'Japan',
 at:[35.658590,139.745446],heading:123.6,year:1958,foot:{w:90,l:90},sea:18,
 source:'Nippon Denpato, facts of the tower (333 m, decks 125 m and 223.55 m above the ground, 88 m between the feet); outlines and parts in OpenStreetMap',
 dims:[{what:'height',m:333,along:'y'},{what:'width of the feet',m:88,along:'u',from:0,to:1.8}],
 view:{eye:[70,1.7,285],look:[0,150,0],lens:26,hour:9,near:[41,1.7,50]},
 build(k){
   const near=k.level>0
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     for(let i=1;i<line.length;i++){
       if(!near&&i%4)continue
       const [y,o,w]=line[near?i-1:i-4],[Y,O,W]=line[i],c=band(y),g=o-w,G=O-W,open=y<39
       if(!near){k.beam([o-w/2,y,o-w/2],[O-W/2,Y,O-W/2],i>4?3:4,c);if(i>4){k.bar([-o,y,o],[O,Y,O],.7,c);k.bar([o,y,o],[-O,Y,O],.7,c)}continue}
       const a=[[o,y,o],[g,y,o],[g,y,g],[o,y,g]],A=[[O,Y,O],[G,Y,O],[G,Y,G],[O,Y,G]],r=y<60?.42:.34
       for(let j=0;j<4;j++){
         const m=(j+1)%4,hid=y>60&&(j===1||j===2)
         k.beam(a[j],A[j],j?2*r:2.5*r,c)
         if(hid)continue
         k.bar(A[j],A[m],.2,c);k.bar(a[j],A[m],.2,c);k.bar(a[m],A[j],.2,c)
       }
       if(open)continue
       // Above the arch every side is laced from leg to leg.
       k.beam([-G,Y,O-.3],[G,Y,O-.3],.6,c,.5);k.bar([-g,y,o-.3],[0,Y,O-.3],.24,c);k.bar([g,y,o-.3],[0,Y,O-.3],.24,c)
       const h=(y+Y)/2,q=(g+G)/2,p=(o+O)/2-.3
       k.bar([-q,h,p],[q,h,p],.15,c);k.bar([-q/2,h,p],[-q*.55,Y,O-.3],.13,c);k.bar([q/2,h,p],[q*.55,Y,O-.3],.13,c);k.bar([0,h,p],[0,Y,O-.3],.13,c)
     }
     // The girder at 40 m and the flat arch below it.
     if(near){
       const n=14,at=i=>{const s=2*i/n-1,y=38.4-15*Math.abs(s)**2.6,o=42.6-(y-2)*.375;return [s*(o-5.1),y,o-.4]}
       k.beam([-24,42.6,27.3],[24,42.6,27.3],.6,red,.6)
       for(let i=0;i<n;i++){const p=at(i),q=at(i+1),up=v=>[v[0],39.5,28.2];k.bar(p,q,.4,red);if(Math.abs(p[0])<27)k.bar(p,up(p),.17,red);if(Math.abs(q[0])<27&&Math.abs(p[0])<27)k.bar(i%2?p:q,up(i%2?q:p),.17,red)}
     }
     for(let i=1;i<mast.length;i++){
       if(!near&&i%4!==3)continue
       const [y,o]=mast[near?i-1:i-3],[Y,O]=mast[i],c=band(y)
       k.beam([o,y,o],[O,Y,O],near?.75:1.1,c);if(!near){k.bar([-o,y,o],[O,Y,O],.45,c);k.bar([o,y,o],[-O,Y,O],.45,c);continue}
       k.beam([-O,Y,O],[O,Y,O],.4,c);k.bar([-o,y,o],[O,Y,O],.22,c);k.bar([o,y,o],[-O,Y,O],.22,c)
       const h=(y+Y)/2,p=(o+O)/2;k.bar([-p,h,p],[p,h,p],.16,c);k.bar([0,h,p],[0,Y,O],.14,c);k.bar([0,y,o],[0,h,p],.14,c)
     }
     // Each foot stands on a block of concrete.
     k.box(40.4,40.4,0,1.9,7.2,7.2,grey);if(near)k.box(40.2,40.2,1.9,2.5,6.2,6.2,'concrete-cast #a5a097')
     if(near)k.close(40,2,44,()=>{for(let i=0;i<7;i++)for(const s of [0,1])k.cyl(s?43.4:37.6+i*.93,s?37.6+i*.93:43.4,1.9,2.75,.09,'galvanized-steel')},40)
   })
   // The lifts and stairs in the middle.
   k.box(0,0,17,131,7,7,near?'steel-painted #b9b2a6':white);k.box(0,0,131,223,3.4,3.4,'steel-painted #c5beb2')
   if(near)for(const s of [-1,1])for(const m of [-1,1])for(let y=20;y<218;y+=9)k.box(s*(y>125?1.8:3.6),m*(y>125?1.8:3.6),y,y+8.2,.45,.45,band(y))
   // The main deck: two storeys with windows all round, its corners cut off.
   const deck=(r,c)=>[[r,-r+c],[r,r-c],[r-c,r],[-r+c,r],[-r,r-c],[-r,-r+c],[-r+c,-r],[r-c,-r]]
   if(near){
     k.loft([deck(10.5,3).map(([u,v])=>[u,117.6,v]),deck(14.2,4.2).map(([u,v])=>[u,120,v])],white);k.prism(deck(14.7,4.4),120,121.1,white)
     for(const y of [121.1,125.5]){k.prism(deck(14.35,4.3),y,y+2.9,glass);k.prism(deck(14.75,4.4),y+2.9,y+4.4,white)}
     k.prism(deck(13.4,4),129.9,131.2,white);k.box(0,0,131.2,133.4,16,16,grey)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(const y of [121.1,125.5])for(let i=0;i<9;i++)k.box((i-4)*2.5,14.5,y,y+2.9,.16,.3,white);k.beam([-10,131.7,14.4],[10,131.7,14.4],.12,white);for(let i=0;i<6;i++)k.beam([(i-2.5)*4,115.2,11.6],[(i-2.5)*4,120,14.4],.4,white)})
   }else{k.box(0,0,119.6,130,29.4,29.4,white);k.box(0,0,122,124,29.6,29.6,glass)}
   // The top deck, 223.55 m up, and the drums of the aerials over it.
   k.cyl(0,0,218.6,221.4,4.6,white,{top:6.2});k.cyl(0,0,221.4,222.6,6.4,white);k.cyl(0,0,222.6,225.4,6.1,glass);k.cyl(0,0,225.4,226.6,6.4,white);k.cyl(0,0,226.6,228,5.6,white)
   k.cyl(0,0,230,241,5.4,white);k.cyl(0,0,262,273,3.7,white,{hole:.86})
   if(near){k.ring(16,6.15,()=>k.box(0,0,222.6,225.4,.14,.3,white));for(let i=0;i<4;i++)k.cyl(0,0,231.6+i*2.6,231.9+i*2.6,5.5,'steel-painted #c9c4ba');k.ring(8,5.7,()=>k.box(0,0,228,242,.3,.3,red));k.cyl(0,0,241,242,5.9,red);k.cyl(0,0,228.6,230,5.9,red)}
   // The mast.
   const legs=(y0,y1,a,b,n,r)=>{for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let i=0;i<n;i++){const y=y0+(y1-y0)*i/n,Y=y0+(y1-y0)*(i+1)/n,o=a+(b-a)*i/n,O=a+(b-a)*(i+1)/n,c=band(y);k.beam([o,y,o],[O,Y,O],2*r,c);k.bar([-o,y,o],[O,Y,O],r*.55,c);k.bar([-O,Y,O],[O,Y,O],r*.55,c);k.bar([o,y,o],[-O,Y,O],r*.55,c)}})}
   if(near){legs(241,264,2.2,1.6,6,.22);legs(264,301,1.6,1.15,9,.18);k.ring(4,3.6,()=>k.box(0,0,260.6,274.6,.2,.2,red),{from:45,to:405})}
   else{k.cyl(0,0,241,250,1.8,red);k.cyl(0,0,250,292,1.5,white);k.cyl(0,0,292,301,1.2,red)}
   k.cyl(0,0,301,318,.72,red);k.cyl(0,0,318,333,.36,red,{top:.2})
   if(near)for(let i=0;i<8;i++){k.ring(4,.9,()=>k.box(0,0,302.4+i*2,303.7+i*2,.9,.2,red))}
   if(near)for(const y of [301,318])k.cyl(0,0,y,y+.4,1.3,red)
   // FootTown, the house of five storeys between the legs. Its size is assumed.
   k.wall(0,0,4.4,17,56,44,'composite-panel #d9d5cb',{style:'ribbon',rise:4,pitch:4,use:'shop'});k.box(0,0,0,4.4,55,43,near?'glass-tinted #39454b':'composite-panel #d9d5cb');k.box(0,0,17,18,56.6,44.6,grey)
   if(near){
     k.box(0,23.6,4.2,4.9,30,4,red);k.word(0,5.6,22.2,16,1.3,.2,'TOKYO TOWER',red)
     for(let i=0;i<=16;i++)k.box((i-8)*3.4,21.6,0,4.4,.22,.3,white);for(let i=0;i<6;i++)k.cyl((i-2.5)*5.4,24.9,0,4.2,.16,white)
     k.box(0,0,18,21.5,18,14,'composite-panel #c9c4b8')
   }
 }
}
