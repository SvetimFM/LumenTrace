// Belem Tower: a small keep and a low bastion at the mouth of the Tagus, cut like
// jewellery: ropes, crosses on shields, ribbed domes on every corner.
const stone='limestone #ded2b8|d2c5aa|e6dcc5|c8baa0',light='limestone #ebe2cd',shade='limestone #b9ab90',wet='limestone #8f866f',deep='limestone #2b2824',{sin,cos,PI}=Math
export default {
 id:'belem-tower',name:'Belém Tower',words:'torre de belem tower lisbon lisboa tagus tejo manueline saint vincent',city:'Lisbon',country:'Portugal',
 at:[38.691683,-9.21591],heading:189.5,year:1519,sea:2,spare:16,afloat:true,deep:true,foot:{p:[[-12.6,-10],[12.6,-10],[12.6,12],[5,20.6],[-5,20.6],[-12.6,12]]},
 source:'UNESCO, Monastery of the Hieronymites and Tower of Belém in Lisbon; Wikipedia, Belém Tower (30 m high, tower 12 m wide); outline from OpenStreetMap; heights of the storeys estimated',
 dims:[{what:'height over the water',m:30,along:'y',from:0},{what:'width of the bastion with its turrets',m:25.2,along:'u',from:8,to:9},{what:'width of the tower',m:12,along:'u',from:19,to:20}],
 view:{eye:[-33,3,46],look:[-1,13,0],lens:30,hour:17,near:[-15,3,34]},
 build(k){
   const near=k.level>0
   // A sentry box on a corner: a stone cup, windows, a ribbed dome with a knob.
   const pepper=(u,y,v,r,h)=>{if(!near){k.cyl(u,v,y-1,y+h,r,stone);k.cone(u,v,y+h,y+h+r*1.6,r,light);return}
     k.cyl(u,v,y-1.9*r,y,.1,stone,{top:r*1.12});k.cyl(u,v,y,y+h,r,stone);k.cyl(u,v,y-.12,y+.12,r*1.18,light);k.cyl(u,v,y+h-.14,y+h+.1,r*1.14,light);k.dome(u,v,y+h+.05,r*1.02,r*1.05,light);k.ball(u,y+h+r*1.25,v,r*.2,r*.26,r*.2,light)
     k.at(u,0,v,0,()=>k.ring(6,0,()=>{k.box(0,r,y+h*.42,y+h*.8,r*.34,.1,deep);k.at(0,0,0,30,()=>{for(let i=0;i<3;i++){const a=i*.45,b=a+.45;k.bar([0,y+h+.05+r*1.07*sin(a),r*1.05*cos(a)],[0,y+h+.05+r*1.07*sin(b),r*1.05*cos(b)],.07,shade)}})}))}
   // Battlements that are shields with the cross of the Order of Christ.
   const shields=(l,v,y,s=1.5)=>{if(!near){k.box(0,v,y,y+s,l,.4,light);return}const n=Math.round(l/(s*1.14));k.box(0,v,y-.1,y+.16,l,.5,light);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*l/n;k.box(u,v,y,y+s*.82,s*.84,.34,light);k.gable(u,v,y+s*.82,s*.24,s*.84,.34,light);k.box(u,v+.2,y+s*.16,y+s*.86,s*.16,.1,shade);k.box(u,v+.2,y+s*.43,y+s*.59,s*.62,.1,shade)}}
   // Twisted rope of stone.
   const rope=(l,v,y,r=.16)=>{k.bar([-l/2,y,v],[l/2,y,v],r,light);if(near&&k.level>1)for(let i=0;i<l/.5;i++)k.bar([-l/2+i*.5,y-r,v+r*.7],[-l/2+i*.5+.3,y+r,v+r*.7],.05,shade)}
   const hole=(u,v,y,h,w)=>{k.box(u,v,y,y+h-w/2,w,.1,deep);k.disc(u,y+h-w/2,v,w/2,.1,deep);k.disc(u,y+h-w/2,v+.05,w*.62,.18,light,{hole:.82});for(const s of [-1,1])k.box(u+s*w*.56,v+.05,y,y+h-w/2,w*.12,.18,light);k.box(u,v+.08,y-.2,y,w*1.5,.3,light)}
   // ---- the bastion: six sides, a row of gun ports just over the water
   const plan=[[-11.8,-6],[-11.8,11],[-4.4,19.4],[4.4,19.4],[11.8,11],[11.8,-6]],top=8
   k.prism(plan.map(([u,v])=>[u*1.035,v>0?v*1.03:v-.4]),-5,1.5,wet);k.prism(plan,1.4,top,stone,{roof:shade})
   for(let i=1;i<plan.length;i++){const [a,b]=plan[i-1],[c,d]=plan[i],l=Math.hypot(c-a,d-b),t=Math.atan2(-(d-b),c-a)*180/PI
     k.at((a+c)/2,0,(b+d)/2,t,()=>{shields(l-1.6,-.1,top+.2);if(!near)return
       rope(l,.1,top-.2,.2);rope(l,.1,6.2,.13);const n=l>14?4:l>10?3:2;for(let j=0;j<n;j++){const u=(j-(n-1)/2)*l/n*.94;k.box(u,.02,2.2,3.5,1.5,.12,deep);k.disc(u,3.5,.02,.75,.12,deep);k.disc(u,3.5,.08,.96,.2,light,{hole:.8});k.box(u,-.02,2,2.2,2.2,.4,light)}})}
   for(const [u,v] of [[-11.5,-5.4],[-11.5,11],[-4.4,19.1],[4.4,19.1],[11.5,11],[11.5,-5.4]])pepper(u,top-.6,v,1.05,2.5)
   if(near){k.box(0,7,top,top+.05,6,7,deep);for(const [a,b,c,d] of [[-3.2,3.4,3.2,3.4],[3.2,3.4,3.2,10.6],[3.2,10.6,-3.2,10.6],[-3.2,10.6,-3.2,3.4]])k.balustrade([a,b],[c,d],top,light,{high:1.1,every:.5})
     // Our Lady of Safe Homecoming under her canopy, two pillars with globes.
     k.box(0,2.6,top,top+1.6,1.6,1,stone);k.figure(0,top+1.6,2.7,2.1,light);k.box(0,2.1,top+1.6,top+4.6,1.5,.3,stone);k.pyramid(0,2.4,top+4.5,1.7,1.7,1.2,light);for(const s of [-1,1]){k.cyl(s*2.6,3.4,top,top+2.6,.17,light);k.ball(s*2.6,top+3,3.4,.36,.36,.36,light)}}
   // ---- the tower: 12 m wide, four storeys, a gallery for guns, a smaller top
   const V=-4.4,W=12,H=22.4
   k.box(0,V,-5,1.5,W+1.2,W+1.2,wet);k.box(0,V,1.4,H,near?W-.1:W,near?W-.1:W,stone);k.box(0,V,H,27,8.4,8.4,stone)
   k.at(0,0,V,0,()=>{for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     shields(W-.6,W/2+.5,H,1.6);shields(7.2,4.1,27,1.3);if(!near)return
     // Corbels under the gallery of the guns.
     k.box(0,W/2+.4,H-.5,H,W+1.4,1,light);for(let i=0;i<11;i++){k.box((i-5)*1.12,W/2+.3,H-1.3,H-.5,.42,.7,stone);k.box((i-5)*1.12,W/2+.16,H-1.9,H-1.3,.36,.4,stone)}
     rope(W,W/2+.04,9.6,.17);rope(W,W/2+.04,15.4,.15);rope(W,W/2+.04,1.7,.2)
     for(const s of [-1,1])k.cyl(s*(W/2-.2),W/2-.2,1.5,H-2,.3,light)
     for(const u of [-2.2,0,2.2])hole(u,4.24,23.6,2.1,.85)
     if(t){hole(-2.6,W/2,16.4,2.2,1);hole(2.6,W/2,16.4,2.2,1)
       // A small balcony with its own roof on the three other sides.
       k.box(0,W/2+.6,10.6,11.8,3.6,1.3,light);k.box(0,W/2+.5,10,10.6,2.6,1,stone);for(const u of [-1.6,0,1.6])k.cyl(u,W/2+1.1,11.8,13.7,.11,light);k.box(0,W/2+.6,13.7,14.2,3.7,1.4,light);k.wedge(0,W/2+.6,14.2,15,3.7,1.4,stone);k.box(0,W/2+.05,11.8,13.7,3,.1,deep)
       if(t===2){k.box(0,W/2+.1,2.6,5.4,1.7,.12,deep);k.disc(0,5.4,W/2+.1,.85,.12,deep);k.disc(0,5.4,W/2+.16,1.3,.2,light,{hole:.7})}
       hole(-3.4,W/2,5.4,1.8,.7);hole(3.4,W/2,5.4,1.8,.7)}
     else{
       // The loggia over the river: seven arches, a rail of pierced stone, a sloping roof.
       k.box(0,W/2+.9,10.4,10.8,10.4,2,light);for(let i=0;i<9;i++)k.box((i-4)*1.2,W/2+.7,9.7,10.4,.4,1.3,stone);k.box(0,W/2+.05,10.8,13.9,9.4,.1,deep)
       k.box(0,W/2+1.75,10.8,11.9,10.2,.18,light);for(let i=0;i<14;i++)k.disc((i-6.5)*.72,11.35,W/2+1.86,.26,.06,deep)
       for(let i=0;i<7;i++)k.arch((i-3)*1.42,W/2+1.86,11.9,13.1,14.3,1.42,1.14,.26,light,{n:3});for(let i=0;i<8;i++)k.cyl((i-3.5)*1.42,W/2+1.75,11.9,13.2,.14,light)
       for(const s of [-1,1])k.box(s*5.05,W/2+.9,10.8,14.3,.2,1.9,stone);k.wedge(0,W/2+1,14.3,15.3,10.5,2.2,stone)
       // The arms of King Manuel between two globes of rings.
       k.box(0,W/2+.1,16.4,19.4,2,.24,light);k.box(0,W/2+.2,16.8,18.4,1.2,.2,shade);k.gable(0,W/2+.1,19.4,.9,2,.24,light);for(const s of [-1,1]){k.disc(s*2.6,17.8,W/2+.12,.9,.2,light,{hole:.8});k.beam([s*2.6-.6,17.2,W/2+.14],[s*2.6+.6,18.4,W/2+.14],.18,light,.2);k.ball(s*2.6,17.8,W/2+.1,.5,.5,.2,light)}
       hole(-4.7,W/2,16.6,1.9,.7);hole(4.7,W/2,16.6,1.9,.7)}
   })
     for(const a of [-1,1])for(const b of [-1,1]){pepper(a*6,H-.2,b*6,1.05,2.6);pepper(a*4.15,26.2,b*4.15,.72,1.75)}})
   k.cyl(0,V,27,30,.05,shade)
   // The bridge to the shore.
   k.box(0,-15.6,1.2,2,2.2,11,stone);if(near){for(const s of [-1,1])k.balustrade([s*1,-20.8],[s*1,-10.4],2,light,{high:1,every:.6});for(const v of [-19,-14.6])k.box(0,v,-5,1.2,1.8,1,wet)}
 }
}
