// The Eiffel Tower. Four legs of four box girders each, straight from floor to floor,
// that run together above the second floor. All of it is laced iron, mostly air.
const iron='steel-painted #6f5a43',dark='steel-painted #54453a',wine='steel-painted #5a3a30'
// [height, half the width outside, half the gap between two legs]
const line=[[4,62.4,37],[17.5,55.4,33.2],[31,48.8,29.2],[44.5,42.6,25],[57.6,35.3,20.4],[72,30.4,17],[87,26.2,13.9],[101.5,22.6,11.1],[115.7,19.6,8.9],[131,16.2,6.2],[147,13.8,4],[163,12,2.2],[180,10.5,.9],[196,9.3,0]]
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export default {
 id:'eiffel-tower',name:'Eiffel Tower',words:'tour eiffel paris tower',city:'Paris',country:'France',
 at:[48.858263,2.294502],heading:314.2,year:1889,foot:{w:134,l:134},sea:33,
 source:'SETE, key figures of the tower (330 m with its aerials, floors at 57, 115 and 276 m, 124.9 m between the feet); G. Eiffel, La tour de trois cents mètres, 1900 (sheets)',
 dims:[{what:'height',m:330,along:'y'},{what:'width of the feet',m:124.9,along:'u',from:3,to:5},{what:'width of the first floor',m:70.7,along:'u',from:58.5,to:61},{what:'width of the second floor',m:41,along:'u',from:115,to:116}],
 view:{eye:[-26,1.7,-455],look:[0,150,0],lens:24,hour:20.7},
 build(k){
   const near=k.level>0
   // One leg stands to the right and ahead, the others are the same turned.
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     for(let i=1;i<line.length;i++){
       const [y,o,g]=line[i-1],[Y,O,G]=line[i]
       if(!near&&i%4&&i<line.length-1)continue
       const [y0,o0,g0]=near?[y,o,g]:line[Math.max(0,i-4)]
       const a=[[o0,y0,o0],[g0,y0,o0],[g0,y0,g0],[o0,y0,g0]],A=[[O,Y,O],[G,Y,O],[G,Y,G],[O,Y,G]],r=i<9?.52:.42
       if(!near){for(const j of G<.1?[0]:[0,1,3])k.bar(a[j],A[j],.95,iron);if(i<9)k.bar(a[1],A[3],.6,iron);continue}
       for(let j=0;j<4;j++){
         const m=(j+1)%4,inside=j===1||j===2
         k.beam(a[j],A[j],2*r,iron)
         if(G<.1&&inside)continue
         k.bar(A[j],A[m],.3,iron)
         // Every field is one large cross with smaller ones in its quarters.
         k.bar(a[j],A[m],.3,iron);k.bar(a[m],A[j],.3,iron)
         const L=mix(a[j],A[j],.5),R=mix(a[m],A[m],.5),low=mix(a[j],a[m],.5),high=mix(A[j],A[m],.5)
         k.bar(L,R,.16,iron)
         if(!inside)for(const [p,q] of [[L,high],[high,R],[R,low],[low,L]])k.bar(p,q,.13,iron)
       }
     }
     // From 196 m up it is one mast of four edges.
     const up=y=>{const t=(y-196)/80;return 9.3-3.9*t-.6*t*(1-t)*2},n=near?10:2
     for(let i=0;i<n;i++){
       const y=196+80*i/n,Y=196+80*(i+1)/n,o=up(y),O=up(Y),b=.42-.012*i
       k.beam([o,y,o],[O,Y,O],2*b,iron)
       if(near){
         k.bar([-O,Y,O],[O,Y,O],.2,iron);k.bar([0,y,o],[0,Y,O],.22,iron)
         for(const s of [-1,1]){k.bar([0,y,o],[s*O,Y,O],.2,iron);k.bar([s*o,y,o],[0,Y,O],.2,iron)}
       }else k.bar([-o,y,o],[O,Y,O],.4,iron)
     }
     // The great arch under the first floor: decoration, it bears nothing.
     const lean=y=>62.4-(62.4-35.3)*(Math.max(4,y)-4)/53.6+.4,m=near?22:4
     const spot=(r,q)=>{const y=4+r*Math.sin(q)*1.02;return [r*Math.cos(q),y,lean(y)]}
     for(let i=0;i<m;i++){
       const p=Math.PI*(.03+.94*i/m),q=Math.PI*(.03+.94*(i+1)/m)
       k.bar(spot(37.2,p),spot(37.2,q),near?.5:.8,iron)
       if(near){k.bar(spot(41,p),spot(41,q),.34,iron);k.bar(spot(37.2,p),spot(41,q),.17,iron);k.bar(spot(41,p),spot(37.2,q),.17,iron)
         k.bar(spot(37.2,q),spot(41,q),.14,iron)}
     }
     if(!near){k.box(49.7,49.7,0,4,25.6,25.6,'limestone #cbbfa8');return}
     // Between the arch and the floor a screen of iron, and the names of 72 engineers.
     k.box(0,35.1,53.4,57,70.4,.35,iron)
     if(near){
       k.lattice([-37,49.4,37.4],[37,49.4,37.4],[-35.3,53.4,35.3],[35.3,53.4,35.3],16,.16,iron)
       k.bar([-37.6,49.4,37.6],[37.6,49.4,37.6],.3,iron)
       for(let i=0;i<18;i++)k.box((i-8.5)*3.85,35.32,54.4,56,3.3,.12,dark)
       // The gallery of the first floor, with its arcade.
       for(let i=0;i<24;i++)k.box((i-11.5)*2.98,35.5,57.6,61.4,.22,.22,iron)
       k.box(0,35.4,61.4,61.9,71.4,.8,iron);k.box(0,35.5,58.6,58.75,70.8,.12,iron)
     }
     // The first floor is a ring around an opening, with its two pavilions of glass.
     k.box(0,24.4,57,57.9,70.6,21.8,iron)
     k.box(0,27,58,62.4,26,8,t%2?wine:'glass-tinted #46565c');k.box(0,27,62.4,62.9,27.5,9.4,dark)
     // The second floor.
     k.box(0,20.2,115.7,118.4,40.9,.25,iron)
     if(near){k.box(0,17.5,113.4,115,39,.3,iron);for(let i=0;i<14;i++)k.box((i-6.5)*2.9,20.3,118.4,121,.16,.16,iron);k.box(0,20.2,121,121.35,41,.6,iron)}
     k.close(0,30,60,()=>{for(let i=0;i<40;i++)k.box((i-19.5)*1.75,35.7,57.9,59,.05,.05,dark)},60)
     // The feet stand on masonry.
     k.box(49.7,49.7,0,4,25.6,25.6,'limestone #cbbfa8')
     k.box(49.7,49.7,0,1.6,28,28,'limestone #bdb19b');k.box(49.7,62.6,1.6,3.6,8,.3,'limestone #a99d88')
   })
   k.box(0,0,115,115.9,40.9,40.9,iron);k.box(0,0,118.2,122.6,19,19,wine);k.box(0,0,122.6,123.1,20.4,20.4,iron)
   if(near){k.box(0,0,195,197,19,19,iron);for(const s of [-1,1]){k.beam([s*1.9,123,0],[s*1.3,276,0],.4,iron);k.beam([0,123,s*1.9],[0,276,s*1.3],.4,iron)}k.box(0,0,123,276,1.5,1.5,dark)}
   // The third floor, Eiffel's rooms, the lantern and the aerials.
   k.box(0,0,273.4,275.6,14.6,14.6,iron);k.box(0,0,275.6,279.2,18.4,18.4,iron);k.box(0,0,279.2,283,15.4,15.4,'glass-tinted #4a4034');k.box(0,0,283,283.7,16.8,16.8,iron)
   if(!near)k.box(0,0,53.4,58,70.6,70.6,iron)
   if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let i=0;i<9;i++)k.box((i-4)*1.95,8.2,283.7,286.6,.12,.12,iron);k.box(0,8.2,286.6,286.8,16.6,.2,iron);k.beam([5,287,5],[1.6,297,1.6],.4,iron)})
   k.box(0,0,283.7,288,9,9,iron);k.cyl(0,0,288,292,3.4,iron);k.dome(0,0,292,3.4,3.2,iron);k.cyl(0,0,294,301,1.7,iron,{top:1.4});k.dome(0,0,301,1.6,1.5,iron)
   k.cyl(0,0,301,312,1,'steel-painted #b9b4aa');k.cyl(0,0,312,324,.62,'steel-painted #c9c6bf');k.cyl(0,0,324,330,.22,'steel-painted #8c8a86')
   if(near)for(let i=0;i<5;i++)k.ring(4,1.2,()=>k.box(0,0,302.4+i*2,303.8+i*2,1.1,.3,'steel-painted #d6d2c8'))
 }
}
