// The Potala: white walls that lean and grow out of the rock, the Red Palace with its golden
// roofs in the middle, and stairs in two long turns before it. The hill itself is not drawn:
// y=0 is its height at the middle of the palace, and the walls go deep enough to meet it.
const white='lime-render #e9e4d8|e4dfd2|eee9de',plain='lime-render #e7e2d6',red='plaster-smooth #7e2d26|78291f|85332a',redfar='plaster-smooth #7e2d26',bush='plaster-smooth #5c241f',trim='lime-render #f3efe5',ochre='plaster-smooth #d39b3d',black='painted-wood #1f1a18',cloth='plaster-smooth #efece4',gold='gold #d8a336',goldfar='gold #cf9a30',stone='granite-grey #a39d91',maroon='painted-wood #6a221c'
const {max,min,round,hypot,atan2,PI}=Math
export default {
 id:'potala-palace',name:'Potala Palace',words:'potala palace lhasa tibet dalai lama red palace white palace',city:'Lhasa',country:'China',
 at:[29.658028,91.117468],heading:169.8,year:1694,foot:{p:[[190,46],[60,100],[-60,100],[-190,30],[-180,4],[-60,-26],[30,-50],[90,-40],[180,8]]},sea:3716,deep:true,
 source:'CCTV, The Potala Palace (117 m high, 360 m from west to east, 13 storeys); outline from OpenStreetMap; heights of the ground from public elevation tiles; the heights and widths of the single buildings are estimated from pictures',
 dims:[{what:'height from the square to the golden roofs',m:117,along:'y',from:-66,to:60},{what:'width from west to east',m:360,along:'u'}],
 view:{eye:[40,-62,262],look:[4,-10,0],lens:33,hour:10,near:[2,-40,112]},
 build(k){
   const near=k.level>0
   // A building whose walls lean: v is its front at the foot of the visible wall, b how far it goes back.
   const lean=.085
   const block=(u,v,w,b,y0,y1,{look=white,far=plain,rows=0,cols=0,first=y0+6,band=2.2,size=1,frame=true,deep=0,side=0}={})=>{
     if(!near){k.box(u,v-b/2-(y1-y0)*lean/2,y0-deep,y1,w,b,far);if(band>1.5&&w>30)k.box(u,v-b/2-(y1-y0)*lean/2,y1-band,y1+.05,w+.6,b+.6,bush);return}
     const ring=y=>{const o=(y-y0)*lean;return [[u+w/2-o,y,v-o],[u-w/2+o,y,v-o],[u-w/2+o,y,v-b+o],[u+w/2-o,y,v-b+o]]}
     const n=max(1,round((y1-y0)/16)),ys=Array.from({length:n+1},(_,i)=>y0-deep+(y1-y0+deep)*i/n);k.loft(ys.map(ring),look,{cap:true})
     const o=(y1-y0)*lean,W=w-2*o,B=b-2*o,m=v-b/2
     // The dark band of twigs below the edge of the roof, with golden signs on it.
     k.box(u,m,y1-band,y1+.6,W+.5+band*lean*2,B+.5+band*lean*2,bush);k.box(u,m,y1+.5,y1+.85,W+1.3,B+1.3,trim);k.box(u,m,y1-band-.35,y1-band,W+1+band*lean*2,B+1+band*lean*2,trim)
     const rise=rows>1?(y1-band-2.6*size-first)/(rows-1):0
     for(let r=0;r<rows;r++){const y=first+rise*r,front=v-(y-y0)*lean,a=w-2*(y-y0)*lean,s=size*(r>=rows-2?1.2:1)
       for(let c=0;c<cols;c++){const x=u+(c-(cols-1)/2)*a/(cols+.15);window(x,front,y,s,frame)}
       if(side)for(const t of [-1,1])k.at(u+t*(a/2),0,m,90*t,()=>{for(let c=0;c<side;c++)window((c-(side-1)/2)*B/side,0,y,s,false)})}
   }
   // Windows wider at their foot, in black frames, with a white cloth above.
   const window=(u,v,y,s,frame)=>{k.box(u,v+.02,y,y+2*s,1.55*s,.34,black);if(frame)k.box(u,v+.3,y+1.95*s,y+2.5*s,2*s,.75,cloth)}
   // A golden roof: hipped below, a gable above, with a spire.
   const crown=(u,v,y,w,l,h)=>k.at(u,y,v,0,()=>{
     if(!near){k.pyramid(0,0,0,h,w,l,goldfar);return}
     k.box(0,0,-2.4,.2,w*.72,l*.66,maroon);const a=w/2,b=l/2,c=w*.3,d=l*.2,m=h*.42
     k.loft([[[a,.35,b],[-a,.35,b],[-a,.35,-b],[a,.35,-b]],[[a*.8,m*.42,b*.72],[-a*.8,m*.42,b*.72],[-a*.8,m*.42,-b*.72],[a*.8,m*.42,-b*.72]],[[c,m,d],[-c,m,d],[-c,m,-d],[c,m,-d]]],gold)
     k.box(0,0,.05,.35,w-.2,l-.2,goldfar)
     for(const s of [-1,1]){k.quad([c+.4,m,s*d],[-c-.4,m,s*d],[-c-.4,h*.82,0],[c+.4,h*.82,0],gold);k.tri([s*c,m,d],[s*c,m,-d],[s*c,h*.8,0],maroon);for(const t of [-1,1]){k.bar([s*a,.4,t*b],[s*c,m+.05,t*d],.16,goldfar);k.limb([s*a,.4,t*b],[s*(a+.5),1.3,t*(b+.4)],.14,gold)}}
     k.bar([-c-.5,h*.82,0],[c+.5,h*.82,0],.2,goldfar);for(const x of [-c,0,c]){k.ball(x,h*.87,0,.3,.34,.3,gold);k.cone(x,0,h*.87,x?h*.95:h,.17,gold)}
   })
   // ---- the Red Palace on its white foot
   block(16,49,82,60,-27,4,{rows:3,cols:9,first:-14,band:.6,size:.55,frame:false,deep:12})
   block(16,43,68,56,2,43,{look:red,far:redfar,rows:6,cols:9,first:8,band:3.4,size:1.25,side:5})
   // The middle bay of the Red Palace: galleries one above the other behind long curtains.
   if(near){for(let i=0;i<5;i++){const y=13+i*5.1;k.box(16,43-(y-2)*lean+.3,y,y+3.6,15,.9,maroon);k.box(16,43-(y-2)*lean+.8,y+2.5,y+3.7,15.6,.6,i>3?ochre:cloth);for(let j=0;j<6;j++)k.box(16+(j-2.5)*2.6,43-(y-2)*lean+.75,y+.2,y+2.4,1.3,.2,j%2?black:ochre)}
     for(const s of [-1,1])for(const x of [10,17,24])k.disc(16+s*x,41.6,43-39.6*lean+.5,.8,.25,gold)}
   crown(2,23,45,16,12,6.6);crown(20,28,44.4,13,11,6);crown(36,20,44.6,15,12,6.4);crown(20,8,45,15,11,7);if(near){crown(4,4,44.4,10,9,5.4);for(const [u,v] of [[-9,36],[41,36],[-9,-2],[41,-2]]){k.cyl(u,v,43.6,47.4,.8,gold,{top:.95});k.ball(u,47.6,v,.8,.5,.8,gold)}}
   // ---- the White Palace to the east, higher in its rear part, with the rooms of the sun on top
   block(-46,49,58,48,-30,29,{rows:8,cols:9,first:-12,band:2.6,size:1.05,deep:10,side:4})
   block(-48,33,46,34,26,38,{rows:2,cols:7,first:29,band:2.2,size:1.15})
   if(near){k.box(-46,49-49*lean+.4,14.4,18,14,1,maroon);k.box(-46,49-49*lean+.9,17.4,18.6,14.6,.6,cloth);crown(-52,18,40,9,8,4.4);for(const x of [-24,-10,10,24])k.disc(-46+x*.8,27.8,49-58*lean+.6,.7,.25,gold)}
   // An ochre house between the two palaces.
   block(-18,47,14,20,-20,22,{look:ochre,far:ochre,rows:5,cols:2,first:-6,band:2,size:1})
   // ---- the eastern court and the houses that step down to the round bastion
   block(-93,46,38,40,-38,13,{rows:6,cols:6,first:-20,band:2.4,size:1,deep:8,side:3})
   block(-124,28,30,32,-42,1,{rows:5,cols:5,first:-26,band:2,size:.95,deep:8})
   block(-150,22,28,26,-47,-13,{rows:3,cols:4,first:-32,band:1.8,size:.95,deep:8})
   // ---- the west: houses of the monks, long and lower, and a round tower at the end
   block(76,46,42,48,-26,31,{rows:7,cols:7,first:-10,band:2.4,size:1,deep:10,side:4})
   block(108,51,34,46,-24,22,{rows:6,cols:5,first:-10,band:2.2,size:1,deep:12})
   block(136,53,30,42,-22,12,{rows:4,cols:5,first:-9,band:2,size:.95,deep:12})
   block(157,46,22,34,-18,5,{rows:3,cols:3,first:-8,band:1.8,size:.9,deep:14})
   const tower=(u,v,r,y0,y1)=>{k.cyl(u,v,y0,y1,r*1.16,near?plain:plain,{top:r});k.cyl(u,v,y1-1.9,y1+.3,r+.3,bush);if(near){k.cyl(u,v,y1+.25,y1+.6,r+.6,trim);k.at(u,0,v,0,()=>k.ring(7,r*1.04,()=>window(0,.1,y1-8,.9,true),{from:-80,to:80}));k.cyl(u,v,y1+.5,y1+3.2,r*.55,white);k.cyl(u,v,y1+2.4,y1+3.5,r*.6,bush)}}
   tower(168.8,30,9.6,-30,1);tower(-168.6,16,9.8,-55,-22)
   block(20,-14,52,30,-6,30,{rows:3,cols:0,band:2.4,deep:30})
   // ---- the stairs: walls that climb in long slopes, two turns to the east and two to the west
   const ramp=(a,b,w,n=near?9:2,low=13)=>{
     const l=hypot(b[0]-a[0],b[2]-a[2]),turn=atan2(-(b[2]-a[2]),b[0]-a[0])*180/PI
     for(let i=0;i<n;i++){const t=(i+.5)/n,y=a[1]+(b[1]-a[1])*(i+1)/n;k.box(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t,y-low,y,l/n+.05,w,near?stone:plain,{turn})
       if(near)for(let j=0;j<3;j++)k.box(a[0]+(b[0]-a[0])*(t+(j-1)/3/n),a[2]+(b[2]-a[2])*(t+(j-1)/3/n),y-.9*(2-j)*.6,y+.18,l/n/3,w*.7,stone,{turn})}
     if(near)k.at(a[0],0,a[2],turn,()=>{for(const s of [-1,1]){const v=s*w/2,A=a[1]+1.4,B=b[1]+1.4;k.quad([0,A-low,v],[l,B-low,v],[l,B,v],[0,A,v],white);k.quad([0,A-low,v-s*.9],[l,B-low,v-s*.9],[l,B,v-s*.9],[0,A,v-s*.9],white);k.beam([0,A,v-s*.45],[l,B,v-s*.45],1.3,bush,.7)}})
   }
   ramp([4,-63,130],[4,-52,102],9,near?9:2,5);ramp([4,-52,98],[62,-36,84],8);ramp([62,-36,80],[28,-22,62],8);ramp([28,-23,60],[72,-12,58],7)
   ramp([4,-52,98],[-52,-37,82],8);ramp([-52,-37,80],[-12,-24,62],8);ramp([-12,-24,60],[-66,-13,56],7)
   for(const [u,v,y] of [[4,98,-52],[62,82,-36],[-52,81,-37],[28,61,-22.5],[-12,61,-24]])k.box(u,v,y-14,y+.1,10,9,near?white:plain)
 }
}
