// The great gate of Itsukushima stands in the tide by its own weight: two trunks of camphor,
// four smaller posts of cedar, and a hollow lintel full of stones.
const red='painted-wood #cf4a28',deep='painted-wood #bb3f22',wood='painted-wood #b9502f',bark='thatch #55463a',black='painted-wood #2b2725',white='plaster-smooth #e8e1d2',weed='bark #4a4a34',barnacle='limestone #8f8a78',gold='gold #cfa045',stone='granite-grey #8a857a'
const {cos,PI,abs}=Math
export default {
 id:'itsukushima-torii',name:'Great Torii of Itsukushima',words:'miyajima torii itsukushima shrine floating gate otorii hiroshima',city:'Hatsukaichi',country:'Japan',
 at:[34.297298,132.318137],heading:311.2,year:1875,foot:{w:24.4,l:12.4},afloat:true,
 source:'Itsukushima Shrine and UNESCO 776 (16.6 m high, upper lintel 24.2 m, trunks 9.9 m around)',
 dims:[{what:'height',m:16.6,along:'y'},{what:'length of the upper lintel',m:24.2,along:'u'}],
 view:{eye:[-8,2.4,-40],look:[0,7.8,0],lens:40,hour:17,near:[4,1.7,-9]},
 build(k){
   const near=k.level>0
   // How far the lintels rise towards their ends.
   const lift=u=>1.25*abs(u/12.1)**2.4
   for(const s of [-1,1]){
     // A trunk keeps the bends that it grew with, and leans inwards.
     const p=[[s*5.75,-.6,0],[s*5.55,1.4,0],[s*5.62,4,.06],[s*5.35,7,-.05],[s*5.2,10,.02],[s*5.05,13.2,0]],r=[1.75,1.58,1.42,1.3,1.18,1.08]
     if(near){for(let i=1;i<6;i++)k.limb(p[i-1],p[i],r[i-1],red,{top:r[i]});k.ball(s*5.62,.5,.35,1.75,1.3,1.6,red);k.ball(s*6.2,2.1,-.2,1.05,1.3,1.1,deep)}
     else k.bar([s*5.65,0,0],[s*5.05,13.2,0],1.6,red,{top:1.08})
     k.cyl(s*5.65,0,0,near?1:.6,1.86,near?weed:black);if(near){k.cyl(s*5.65,0,0,.35,2.3,stone);for(let i=0;i<34;i++){const a=2*PI*k.random();k.ball(s*5.65+1.8*Math.sin(a),.35+1.3*k.random(),1.8*cos(a),.09,.12,.09,barnacle)}}
     // The posts before and behind, with a cap and two tie beams each.
     for(const t of [-1,1]){
       k.bar([s*5.75,-.4,t*4.9],[s*5.6,8.2,t*4.45],.62,red,{top:.52})
       if(near){k.cyl(s*5.75,t*4.88,0,.9,.72,weed);k.at(s*5.6,0,t*4.45,0,()=>{k.box(0,0,8.2,8.42,1.5,1.5,black);k.pyramid(0,0,8.42,.75,1.75,1.75,bark)})}
     }
     k.box(s*5.62,0,6.3,7.3,.55,10.9,red);k.box(s*5.7,0,2.35,3.25,.55,11.3,red)
     if(near){for(const t of [-1,1]){k.box(s*5.62,t*5.5,6.25,7.35,.62,.1,black);k.box(s*5.7,t*5.7,2.3,3.3,.62,.1,black);for(const y of [6.8,2.8])k.wedge(s*5.62,t*3.6,y+.5,y+.8,.4,.9,deep)}k.cyl(s*5.05,0,12.6,13.1,1.35,black)}
   }
   // The tie beam through both trunks, with wedges, and the tablet above it.
   k.box(0,0,9.75,11.05,17.8,.95,red)
   if(near){
     for(const s of [-1,1]){k.box(s*8.93,0,9.7,11.1,.12,1.05,black);for(const t of [-1,1])k.wedge(s*(5.2+t*1.45),0,11.05,11.45,.7,.9,deep,{turn:t*s*90})}
     k.box(0,0,11.05,13,1.5,.5,red);for(const t of [-1,1])k.at(0,12.1,t*.62,t>0?0:180,()=>{k.box(0,0,-1.15,1.15,1.75,.18,black,{tilt:8});k.box(0,.1,-.95,.95,1.35,.1,gold,{tilt:8});k.box(0,.16,-.8,.8,1.1,.08,black,{tilt:8});for(let i=0;i<4;i++)k.box((i%2?.08:-.06),.23,-.62+i*.36,-.38+i*.36,.42,.05,gold,{tilt:8})})
   }
   // Lower lintel, upper lintel and the roof of bark: they rise together to both ends.
   const n=near?14:2,cut=(y0,y1,w,a,A,look,x=0)=>{
     for(let i=0;i<n;i++){
       const u=(i/n*2-1),U=((i+1)/n*2-1),q=[u*a,U*a],p=[u*A,U*A]
       const f=(b,B,y)=>[b,y+lift(b),B]
       for(const t of [-1,1])k.quad(f(q[0],t*w/2,y0),f(q[1],t*w/2,y0),f(p[1],t*(w/2+x),y1),f(p[0],t*(w/2+x),y1),look)
       k.quad(f(q[0],-w/2,y0),f(q[1],-w/2,y0),f(q[1],w/2,y0),f(q[0],w/2,y0),look);k.quad(f(p[0],-w/2-x,y1),f(p[1],-w/2-x,y1),f(p[1],w/2+x,y1),f(p[0],w/2+x,y1),look)
     }
     for(const s of [-1,1])k.quad([s*a,y0+lift(a),-w/2],[s*a,y0+lift(a),w/2],[s*A,y1+lift(A),w/2+x],[s*A,y1+lift(A),-w/2-x],near&&look===red?white:look)
   }
   if(near){cut(13.05,13.85,1.3,10.4,10.7,red);cut(13.85,14.75,1.7,11.2,11.6,red)}else cut(13.05,14.75,1.6,10.6,11.6,red)
   if(near){
     cut(14.75,14.95,2.5,11.75,11.95,white,.15)
     // The roof: two slopes of cypress bark with a ridge along the top.
     const e=(i,y,v)=>{const u=(i/n*2-1)*12.1;return [u,y+lift(u)-.05,v]}
     for(let i=0;i<n;i++)for(const t of [-1,1]){k.quad(e(i,14.9,t*1.7),e(i+1,14.9,t*1.7),e(i+1,15.15,t*1.7),e(i,15.15,t*1.7),bark);k.quad(e(i,15.15,t*1.7),e(i+1,15.15,t*1.7),[e(i+1,15,0)[0],15.05+lift(12.1*((i+1)/n*2-1))*1.02,0],[e(i,15,0)[0],15.05+lift(12.1*(i/n*2-1))*1.02,0],bark)}
     for(let i=0;i<n;i++){const a=(i/n*2-1)*11.9,b=((i+1)/n*2-1)*11.9;k.beam([a,15.22+lift(a)*.86,0],[b,15.22+lift(b)*.86,0],.55,black,.5)}
     // The sun at one gable end and the moon at the other.
     for(const s of [-1,1]){k.disc(s*11.72,15.15,0,.36,.12,gold,{turn:90});if(s<0)k.disc(s*11.8,15.3,.12,.3,.12,white,{turn:90});k.box(s*11.95,0,15.95,16.6,.3,1.1,black)}
     for(let i=0;i<9;i++)for(const t of [-1,1])k.box((i-4)*2.35,t*1.02,13.5+lift((i-4)*2.35)*.98,13.72+lift((i-4)*2.35)*.98,.16,.5,deep)
   }else cut(14.75,15.35,2.6,11.9,12.1,bark)
 }
}
