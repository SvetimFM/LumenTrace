// Westminster Abbey: the two towers that Hawksmoor finished in 1745, a high French
// nave between flying buttresses, the great wheel in the northern arm, and at the
// eastern end the lady chapel of Henry VII, all folds and little domes.
const stone='limestone #d5cab3|cbbfa6|ddd3be|c1b59c',light='limestone #e2d9c5',shade='limestone #a99d86',deep='limestone #262320',glass='glass-tinted #2b323a',lead='lead #8d9494',gold='gold #cf9f3c',oak='oak #3d2e22'
const X=-13,{sin,cos,PI,abs}=Math // the crossing
export default {
 id:'westminster-abbey',name:'Westminster Abbey',words:'westminster abbey london coronation kings queens collegiate church saint peter',city:'London',country:'United Kingdom',
 at:[51.499402,-.127388],heading:275.2,year:1745,sea:5,foot:{p:[[-16,78],[16,78],[16,-2],[32,-2],[32,-26],[20,-28],[20,-50],[13,-54],[12,-77],[-12,-77],[-13,-54],[-20,-50],[-46,-36],[-46,-14],[-32,-2],[-58,2],[-58,48],[-16,48]]},
 source:'Dean and Chapter of Westminster; Wikipedia, Westminster Abbey (towers 68.6 m, about 156 m long, nave 31 m high inside, begun in 1245)',
 dims:[{what:'height of the western towers',m:68.6,along:'y'},{what:'length',m:156,along:'v',from:2,to:10}],
 view:{eye:[48,1.7,158],look:[3,32,20],lens:24,hour:16,near:[7,1.7,104]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=glass,h=w*.95)=>{k.box(u,v,y,Y,w,.1,look);k.gable(u,v,Y,h,w,.1,look)}
   const bay=(u,v,y,Y,w,n=2)=>{slit(u,v,y,Y,w);for(let i=1;i<n;i++)k.box(u-w/2+w*i/n,v+.1,y,Y+w*.35,w*.045+.04,.14,light);k.disc(u,Y+w*.18,v+.1,w*.24,.14,light,{hole:.72});for(const s of [-1,1])k.beam([u+s*w*.56,Y-.1,v+.15],[u,Y+w*1.05,v+.15],.24,light,.3)}
   const pin=(u,v,y,h,w)=>{if(!near){k.pyramid(u,v,y,h,w*1.2,w*1.2,stone);return}k.box(u,v,y,y+h*.4,w,w,stone);k.pyramid(u,v,y+h*.4,h*.6,w*1.2,w*1.2,light)}
   // A wheel window under a pointed arch.
   const wheel=(y,v,r)=>{k.disc(0,y,v,r,.14,glass);k.disc(0,y,v+.1,r*1.06,.3,light,{hole:.88});k.disc(0,y,v+.12,r*.3,.2,light,{hole:.6});for(let i=0;i<16;i++){const a=i*PI/8;k.bar([r*.3*sin(a),y+r*.3*cos(a),v+.14],[r*.96*sin(a),y+r*.96*cos(a),v+.14],.09,light)}}
   // ---- the high church and its aisles
   k.box(0,16,0,33,13.4,96,stone);k.box(0,16,0,16.4,near?23.4:27,96,stone);k.gable(0,15,33,9.6,13.8,near?98:100,lead)
   k.box(0,X,0,33,near?60:64,13.4,stone);k.box(0,X,0,16.4,near?60:62,23.4,stone);k.gable(0,X,33,9.6,13.8,near?59:62,lead,{turn:90})
   k.box(0,-34,0,33,13.4,18,stone);k.cyl(0,-43,0,33,6.7,stone);k.cone(0,-43,33,42.4,6.9,lead);k.cyl(0,-40,0,16.4,near?15:16,stone);k.box(0,-31,0,16.4,near?29:32,18,stone)
   k.box(0,X,33,near?40:42,12.6,12.6,stone);k.pyramid(0,X,near?40:42,3.4,13,13,lead);if(near)for(const a of [-1,1])for(const b of [-1,1])pin(a*6,X+b*6,39,5,.9)
   // ---- the two towers
   for(const s of [-1,1])k.at(s*11.2,0,71,0,()=>{
     k.box(0,0,0,59.6,near?9:10.4,near?9:10.4,stone)
     for(const a of [-1,1])for(const b of [-1,1]){if(near){k.box(a*4.7,b*4.7,0,30,2.6,2.6,stone);k.box(a*4.5,b*4.5,30,60.4,1.9,1.9,stone);pin(a*4.5,b*4.5,60.4,8.2,1.6)}else k.pyramid(a*4.4,b*4.4,59.6,9,2.2,2.2,stone)}
     if(!near)return
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       for(const y of [16.4,30,40.6,58.4])k.box(0,4.7,y,y+.9,10.6,.8,light)
       bay(0,4.55,18.6,26,3.8,3);bay(0,4.55,46,54.6,3.6,2);k.box(0,4.65,45.4,46,5,.3,light);for(let i=0;i<5;i++)k.box(0,4.62,46.6+i*1.7,46.9+i*1.7,3.4,.16,light)
       // Hawksmoor's round eye with a broken pediment over it.
       k.disc(0,35.6,4.6,1.9,.2,t===0&&s>0?'porcelain #e8e2d2':shade);k.disc(0,35.6,4.7,2.1,.3,light,{hole:.86});k.box(0,4.7,32,32.7,5.4,.6,light);for(const e of [-1,1]){k.beam([e*3,38.2,4.8],[e*.7,39.9,4.8],.5,light,.7);k.box(e*2.7,4.65,32.6,38.2,.6,.4,light)}
       for(let i=0;i<5;i++)k.box((i-2)*1.5,4.6,59.4,61.2,.8,.5,light);for(const u of [-3,3])k.box(u,4.56,42,57,.24,.2,light)
     })
   })
   // ---- the western front: a porch, the window of seven lights
   k.at(0,0,75.2,0,()=>{
     k.box(0,-2.6,0,33,13,4,stone);k.gable(0,-2.6,33,10.4,13.2,2,stone)
     if(!near)return
     bay(0,-.55,15,26.6,7.8,7);for(let i=0;i<3;i++)k.box(0,-.4,17.6+i*3.4,17.9+i*3.4,7.6,.16,light);k.box(0,-.4,12.6,13.8,12,.7,light);for(let i=0;i<10;i++){k.box((i-4.5)*1.1,-.35,10.2,12.4,.7,.2,shade);k.figure((i-4.5)*1.1,10.2,-.1,1.9,light)}
     k.box(0,.6,0,9.4,8.4,3,stone);k.box(0,.8,9.2,9.9,9,3.2,light);slit(0,2.15,0,5,4.2,shade);slit(0,2.24,0,4.4,3,oak);k.box(0,2.35,0,5,.2,.1,light);for(const s of [-1,1]){pin(s*4,1.6,9.4,4.4,.9);k.box(s*3.2,2.3,2,8,.8,.2,light)}
     k.gable(0,-1.5,34.4,7,8.6,.1,shade);pin(0,-2.4,43,4,.7)
     for(const s of [-1,1]){k.box(s*11.2,4,0,8,3.4,.6,stone);slit(s*11.2,4.36,1.4,4.6,1.7)}
   })
   // ---- the buttresses, three arches one over the other
   const pier=(reach,h=22)=>{k.box(0,0,0,h,1.5,3.2,stone);pin(0,.4,h,8.4,1.5);if(near)for(const [y,Y] of [[h-7,h+1],[h-1.5,h+7.4]])k.beam([0,y,-1],[0,Y,-reach],.6,stone,.9)}
   k.mirror(()=>{
     const run=(from,to,n)=>{const l=(to-from)/n;for(let i=0;i<=n;i++)k.at(14,0,from+i*l,90,()=>pier(7.3));if(near)for(let i=0;i<n;i++)k.at(0,0,from+(i+.5)*l,90,()=>{bay(0,11.75,3.6,9,2.9);k.disc(0,13.8,11.8,1.3,.16,glass);k.disc(0,13.8,11.86,1.4,.2,light,{hole:.84});bay(0,6.75,20.6,27.6,3);k.box(0,11.9,16,17.2,l,.5,light);k.box(0,6.9,32.4,33.8,l,.5,light);for(let j=0;j<4;j++)k.box((j-1.5)*l/4,6.9,33.8,34.6,l/8,.4,light)})}
     run(2,62,near?10:4)
     if(near)run(-41,-26,2)
   })
   // ---- the arms: the great wheel to the north, the wheel over the cloister to the south
   for(const s of [-1,1])k.at(0,0,X,s*90,()=>{
     k.gable(0,29.6,33,10.6,14,1.6,stone);for(const u of [-7.2,7.2]){k.cyl(u,30.4,0,38,1.7,stone);k.cone(u,30.4,38,45.4,1.9,light)}for(const u of [-11.6,11.6]){k.box(u,30.4,0,20,1.7,3.6,stone);pin(u,30.6,20,8.4,1.6)}
     if(!near)return
     wheel(25.4,30.06,5.2);k.box(0,30.1,17.8,18.6,13,.5,light);for(let i=0;i<6;i++)slit((i-2.5)*2,30.05,13.6,16.2,1.2);wheel(37.2,30.45,1.5)
     for(const [u,w,h] of [[0,4.6,6.4],[-9.4,3,5],[9.4,3,5]]){k.box(u,30.9,0,h+1,w+1.8,1.8,stone);k.gable(u,30.9,h+1,w*1.25,w+1.8,1.8,stone);slit(u,31.84,0,h,w,shade);slit(u,31.92,0,h-.8,w*.7,oak);pin(u,30.9,h+w*1.2,2.6,.5)}
     for(const u of [-7.2,7.2])for(let i=0;i<8;i++)k.box(u,32.12,3+i*4.4,6+i*4.4,.8,.1,shade)
   })
   for(const t of [90,270])for(const e of [-1,1])for(let i=0;near&&i<3;i++)k.at((t===90?1:-1)*(15.4+i*5),0,X+e*11.7,e>0?0:180,()=>{bay(0,.05,4,9,2.6);k.at(0,0,-5,0,()=>bay(0,.05,20.6,27.6,2.8));k.at(2.5,0,1.4,0,()=>pier(6.3))})
   // ---- the ring of chapels, the lady chapel of 1512
   if(near)k.at(0,0,-40,180,()=>{for(const a of [-74,-46,46,74])k.at(15*sin(a*PI/180),0,15*cos(a*PI/180),a,()=>{k.cyl(0,-1,0,13.4,5,stone);k.cone(0,-1,13.4,15.4,5.2,lead);for(const e of [-50,0,50])k.at(0,0,-1,e,()=>bay(0,4.98,3.6,8.4,2.2))})})
   k.at(0,0,-56.8,180,()=>{
     k.box(0,-1,0,21,near?11.6:13,26,stone);k.box(0,-1,0,11,near?20:23,25,stone);k.gable(0,-1,21,4,11,25,lead);k.cyl(0,12,0,21,5.8,stone);k.cone(0,12,21,25,5.8,lead)
     const turret=()=>{k.cyl(0,0,0,17,1.25,stone);if(near){k.cyl(0,0,16.4,17.2,1.5,light);k.onion(0,0,17.2,1.15,4.2,light,{n:4});k.beam([0,15,-1],[0,20.4,-5],.4,stone,.7)}else k.cone(0,0,17,21,1.3,light)}
     for(const s of [-1,1])for(let i=0;i<(near?5:3);i++)k.at(s*11,0,-12+i*(near?5:10),s*90,turret)
     if(near)for(const s of [-1,1])for(let i=0;i<4;i++)k.at(s*10,0,-9.5+i*5,s*90,()=>{k.cyl(0,-.4,0,9.4,1.6,glass);k.cyl(0,-.4,9.2,11.6,1.8,light);k.box(0,1.2,0,3,3,.3,stone);k.at(0,0,-4.2,0,()=>bay(0,.05,12.6,17.4,3,4))})
     for(const a of near?[-72,-36,0,36,72]:[-45,45])k.at(9*sin(a*PI/180),0,12+9*cos(a*PI/180),a,turret)
     if(near)for(const a of [-54,-18,18,54])k.at(0,0,12,a,()=>{k.box(0,7.4,0,10,4,3,stone);bay(0,8.95,3,7.6,2.4,3);bay(0,5.75,12.6,17.4,2.4,3);k.box(0,8.9,10,11,4.2,.5,light)})
   })
   // ---- the cloister and the chapter house on the southern side
   for(const [u,v,W,L] of [[-37,44,44,6],[-37,4,44,6],[-57,24,6,46],[-18,24,6,46]]){k.box(u,v,0,6.6,W,L,stone);k.box(u,v,6.6,7.2,W+.4,L+.4,lead)}
   if(near){for(const [u,v,t,l] of [[-37,41,180,32],[-37,7,0,32],[-54,24,90,32],[-21,24,270,32]])k.at(u,0,v,t,()=>{for(let i=0;i<7;i++)slit((i-3)*4.6,.04,1.4,3.8,2.9)});k.box(-37.5,24,0,.1,32,34,'lawn')}
   k.cyl(-38,-24,0,17,near?9.4:10,stone);k.cone(-38,-24,17,near?28:27,9.6,lead);if(near)k.at(-38,0,-24,0,()=>{k.ring(8,8.75,()=>{bay(0,.08,5.4,11.4,5,4);k.box(0,.1,16.2,17.6,7.2,.5,light)});k.ring(8,10.2,()=>{k.box(0,0,0,16,1.3,2.4,stone);pin(0,0,16,5,1.2)},{from:22.5,to:382.5})})
 }
}
