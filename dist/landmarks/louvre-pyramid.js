// The Louvre Pyramid. 603 panes in the form of a diamond and 70 triangles, on a net of thin
// tubes, between basins of black granite. Its door is in the west, small pyramids stand on the other sides.
const pane='glass-tinted #a9b8b6|a3b3b2|b0bdba',frame='aluminium #9fa5a5',net='stainless-steel #b9bebe',granite='granite-grey #4d4e50',edge='granite-grey #6b6a68',water='glass-tinted #2f3a3f'
export default {
 id:'louvre-pyramid',name:'Louvre Pyramid',words:'pyramide du louvre paris museum pei',city:'Paris',country:'France',
 at:[48.861012,2.335852],heading:290.6,year:1989,foot:{w:36.4,l:36.4},sea:34,
 source:'Musee du Louvre and Pei Cobb Freed & Partners (21.64 m high, 35.42 m a side, slope of 50.7 degrees, 673 panes)',
 dims:[{what:'height',m:21.64,along:'y'},{what:'width',m:35.42,along:'u',from:.31,to:2},{what:'depth',m:35.42,along:'v',from:.31,to:2}],
 view:{eye:[-14,1.7,48],look:[0,8.5,0],lens:28,hour:19,near:[0,1.7,21.5]},
 build(k){
   const near=k.level>0,H=21.64,h=17.71
   if(!near){k.pyramid(0,0,0,H,2*h,2*h,'glass-tinted #8fa09f');for(const s of [-1,1])for(const t of [-1,1])k.bar([s*h,0,t*h],[0,H,0],.2,frame);k.box(0,h+.4,0,3.4,6,1.2,net);return}
   const n=18
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     // A point of a face: i steps from the left edge in row j.
     const p=(i,j,out=0)=>{const w=h*(1-j/n);return [-w+i*2*h/n,H*j/n+out*.63,w+out*.77]}
     for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){
       const door=t===0&&j<3&&i>=7-j&&i<=10
       if(!door)k.tri(p(i,j),p(i+1,j),p(i,j+1),pane)
       if(i<n-j-1&&!(t===0&&j<3&&i>=7-j&&i<10))k.tri(p(i+1,j),p(i+1,j+1),p(i,j+1),pane)
     }
     // Glazing bars run both ways along the slope: each pane is a diamond.
     for(let i=0;i<n;i++){
       k.bar(p(i,0,.05),p(i,n-i,.05),.045,frame)
       k.bar(p(i+1,0,.05),p(0,i+1,.05),.045,frame)
     }
     // The net behind the glass: a second layer of tubes and posts between.
     for(let i=1;i<n;i+=2){k.bar(p(i,0,-1.1),p(i,n-i,-1.1),.035,net);k.bar(p(i+1,0,-1.1),p(0,i+1,-1.1),.035,net)}
     for(let j=1;j<n;j+=2)for(let i=1;i<n-j;i+=2)k.bar(p(i,j),p(i,j,-1.1),.025,net)
     k.bar([-h,.25,h],[0,H,0],.13,frame)
     k.box(0,h+.12,0,.3,2*h+.5,.36,edge)
     // Basins with a rim of granite. The one before the door is missing.
     if(t)for(const s of [-1,1]){k.box(s*9.6,h+.34,0,.305,15,.12,granite)}
   })
   k.box(0,0,-.3,.06,2*h+1,2*h+1,'limestone #c8bca4')
   // The door: a frame of steel through the glass, doors that turn, a flat roof.
   k.box(0,h-1.9,3.05,3.3,7.4,4.2,net);for(const s of [-1,1]){k.box(s*3.6,h-1.9,0,3.05,.14,4.1,'glass-clear');k.box(s*3.6,h+.1,0,3.1,.16,.16,net);k.cyl(s*1.7,h-1.2,.05,2.7,1.15,'glass-clear',{hole:.96});k.cyl(s*1.7,h-1.2,2.7,3,1.2,net);k.box(s*1.7,h-1.2,.05,2.7,2.1,.05,'glass-clear');k.cyl(s*1.7,h-1.2,.05,2.7,.05,net)}
   k.box(0,h-.2,2.7,3.05,7.2,.2,net);k.box(0,h-.2,0,2.7,.12,.12,net)
   for(let i=0;i<7;i++)k.box((i-3)*1.05,h-3.9,.05,1.05,.04,.04,net);k.box(0,h-3.9,1.05,1.1,6.6,.07,net)
   // The tip.
   k.pyramid(0,0,H-.62,.62,1,1,'glass-tinted #b9c4c1')
   k.close(0,2,17,()=>{for(let i=0;i<n;i++){const u=-h+(i+.5)*2*h/n;if(Math.abs(u)>4)k.disc(u,.6,h-.2,.05,.1,'stainless-steel #cfd3d3')}for(let i=0;i<8;i++)k.box((i-3.5)*4.4,h+.31,0,.345,.02,.02,granite)})
 }
}
