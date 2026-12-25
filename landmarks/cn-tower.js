// The CN Tower. A shaft of concrete with three arms that shrink as they rise, a pod like a
// ring of seven storeys at 340 m, a small one at 447 m, and a mast of steel.
const cement=['concrete-cast #b7b1a5','concrete-cast #b1ab9f'],white='composite-panel #e3e3df',glass='glass-tinted #333e46',steel='steel-painted #d9dad7',red='steel-painted #b23a30',seam='concrete-cast #99948a'
// How far an arm reaches, half its width at the end, half its width at the core, at a height.
const arm=y=>{const t=Math.min(1,y/335);return [29.6-17.7*(1-(1-t)**1.9)-2.6*t,3.2-1.1*t,5.6-1.7*t]}
const plan=y=>{const [R,e,c]=arm(y),out=[];for(let i=0;i<3;i++){const a=i*2*Math.PI/3,s=Math.sin(a),q=Math.cos(a),p=(u,v)=>[u*q+v*s,y,v*q-u*s];out.push(p(-c,c*.62+2.6),p(-e,R),p(e,R),p(c,c*.62+2.6))}return out}
export default {
 id:'cn-tower',name:'CN Tower',words:'cn tower toronto canada national',city:'Toronto',country:'Canada',
 at:[43.642588,-79.387087],heading:165,year:1976,foot:{r:30},sea:76,
 source:'CN Tower, facts at a glance (553.33 m, LookOut at 346 m, SkyPod at 447 m); Council on Tall Buildings and Urban Habitat',
 dims:[{what:'height',m:553.33,along:'y'},{what:'width of the arms at the foot (OpenStreetMap)',m:53.3,along:'u',from:6,to:9}],
 view:{eye:[-120,1.7,520],look:[0,265,0],lens:22,hour:10,near:[0,1.7,33]},
 build(k){
   const near=k.level>0,ys=near?Array.from({length:23},(_,i)=>i*15.2):[0,90,190,334]
   for(let i=1;i<ys.length;i++)k.loft([plan(ys[i-1]),plan(ys[i])],cement[near?i%2:0])
   // Joints of the slipform, windows of the lifts, grooves up the ends of the arms.
   if(near)for(let t=0;t<3;t++)k.at(0,0,0,120*t,()=>{
     for(let i=1;i<ys.length;i++){const [r,e]=arm(ys[i-1]),[R,E]=arm(ys[i]);for(const s of [-1,1])k.beam([s*e*.45,ys[i-1],r+.05],[s*E*.45,ys[i],R+.05],.5,seam,.2)}
     k.at(0,0,0,60,()=>{k.box(0,5.9,0,334,3.4,3,'concrete-cast #a49e92');k.box(0,7.5,6,332,2.4,.5,glass);for(let y=12;y<330;y+=10.6)k.box(0,7.8,y,y+.5,2.7,.2,seam);k.box(0,7.8,6,332,.3,.3,steel)})
   })
   k.cyl(0,0,320,337,near?7:8.4,cement[0])
   // The pod: a white ring for the aerials below, then floors that lean out to a wide roof.
   k.cyl(0,0,331,335.2,10.5,near?'concrete-cast #a19c91':white,{top:15.4})
   if(near){k.ring(12,0,()=>k.beam([0,327,8.4],[0,335.4,15.6],1,cement[0],1.4))
     for(let i=0;i<24;i++){const a=i*15*Math.PI/180,A=(i+1)*15*Math.PI/180;k.bar([16.4*Math.sin(a),337.8,16.4*Math.cos(a)],[16.4*Math.sin(A),337.8,16.4*Math.cos(A)],2.6,white)}}
   else k.cyl(0,0,335.2,340.6,18.8,white)
   for(const [y,Y,r,R,look] of [[340.4,341.2,17.6,17.6,white],[341.2,343.6,16.9,17.1,glass],[343.6,345,17.9,18.1,steel],[345,348.2,17.3,17.7,glass],[348.2,350,18.6,18.6,steel],[350,353.2,17.2,17,glass],[353.2,354.6,17.8,17.4,white],[354.6,359,13.6,12.8,white],[359,363.4,10.4,9.8,'concrete-cast #a9a499'],[363.4,364.4,11.4,11.4,steel]]){k.cyl(0,0,y,Y,r,look,{top:R});if(near&&look===glass)k.ring(48,Math.max(r,R),()=>k.box(0,0,y,Y,.14,.3,steel))}
   if(near){k.cyl(0,0,349.9,351.3,19,steel,{hole:.985});k.ring(36,17.4,()=>k.box(0,0,354.6,356,.1,.1,steel));k.ring(12,12,i=>k.box(0,0,359,361.6,2,1.2,i%2?white:'composite-panel #c6c6c1'))}
   // The upper shaft, a hexagon, and the SkyPod.
   k.cyl(0,0,363,440,near?4.9:5.6,cement[1],{top:4});if(near)k.ring(3,4,()=>k.box(0,.3,364,441,2.6,2,cement[0]))
   k.cyl(0,0,438,444,4.6,steel,{top:7.6});k.cyl(0,0,444,446,7.7,white);k.cyl(0,0,446,448.8,7.2,glass,{top:7.5});k.cyl(0,0,448.8,450.4,7.7,white);k.cyl(0,0,450.4,454,5.4,steel,{top:3.6})
   if(near)k.ring(24,7.4,()=>k.box(0,0,446,448.8,.12,.2,steel))
   // The mast in 5 stages, put up by a helicopter.
   for(const [y,Y,r] of [[454,482,2],[482,505,1.6],[505,526,1.2],[526,543,.8],[543,553.33,.32]]){k.cyl(0,0,y,Y,r,steel);if(near){k.cyl(0,0,y,y+.8,r+.6,white);k.cyl(0,0,Y-3.4,Y-.6,r+.05,red);if(r>1)for(let h=y+2;h<Y-5;h+=4.6)k.ring(3,r,()=>k.box(0,.12,h,h+3.8,r*.8,.35,white))}}
   if(!near)return
   // The foot: a low house of glass between the arms, a stair of concrete.
   k.cyl(0,0,0,5.2,17,glass);k.cyl(0,0,5.2,6.1,18.4,white);k.ring(36,17,()=>k.box(0,0,0,5.2,.2,.3,steel))
   k.at(0,0,0,60,()=>{k.box(0,17.6,0,3.2,6,1.6,'glass-clear');k.box(0,18.6,3.2,3.8,8,4,white)})
   k.close(0,3,34,()=>{for(let i=0;i<7;i++)for(const s of [-1,1])for(let j=0;j<2;j++)k.disc(s*(1+j*1.2),1+i*1.5,arm(1+i*1.5)[0]+.02,.045,.04,seam)})
 }
}
