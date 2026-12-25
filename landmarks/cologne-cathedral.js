// Cologne Cathedral: begun in 1248, finished by the old drawing in 1880. Two towers
// that turn from square to eight sides and end in helmets of open stone, a steep
// dark roof, and a choir that stands in a ring of flying buttresses.
const stone='limestone #8f877a|857d71|99917f|7c756a|a39a88',light='limestone #aaa08d',dark='limestone #6d675e',deep='limestone #201f20',glass='glass-tinted #2b3341',lead='lead #6f7a7c',gold='gold #cfa04a',oak='bronze #4e473a'
const X=-24,{sin,cos,PI,abs}=Math // the crossing
export default {
 id:'cologne-cathedral',name:'Cologne Cathedral',words:'kolner dom koln cathedral saint peter gothic rhine',city:'Cologne',country:'Germany',
 at:[50.941304,6.958117],heading:268.2,year:1880,sea:53,foot:{p:[[-31,72],[31,72],[31,40],[24,38],[24,-8],[43,-8],[43,-40],[26,-40],[20,-62],[8,-72],[-8,-72],[-20,-62],[-26,-40],[-43,-40],[-43,-8],[-24,-8],[-24,38],[-31,40]]},
 source:'Hohe Domkirche Köln, Dombauhütte; Wikipedia, Cologne Cathedral (157.4 m high, 144.5 m long, 86.3 m wide, west front 61.5 m wide, ridge 61 m, crossing tower 109 m)',
 dims:[{what:'height of the north tower',m:157.4,along:'y'},{what:'length',m:144.5,along:'v',from:2,to:6},{what:'width of the transept',m:86.3,along:'u',from:3,to:12}],
 view:{eye:[-72,1.7,176],look:[-3,79,0],lens:22,hour:16.5,near:[-12,1.7,106]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=glass,h=w*1.05)=>{k.box(u,v,y,Y,w,.1,look);k.gable(u,v,Y,h,w,.1,look)}
   // A window with bars, and a steep gable before it that cuts into the storey above.
   const bay=(u,v,y,Y,w,g=0,n=2)=>{slit(u,v,y,Y,w);for(let i=1;i<n;i++)k.box(u-w/2+w*i/n,v+.1,y,Y+w*.3,w*.05,.16,light);k.disc(u,Y+w*.22,v+.1,w*.24,.14,light,{hole:.72});if(g){for(const s of [-1,1])k.beam([u+s*w*.66,Y-w*.1,v+.4],[u,Y+g,v+.4],w*.09,light,.4);k.cone(u,v+.4,Y+g-.3,Y+g+w*.42,w*.07,light)}}
   const spire=(u,v,y,h,w)=>{if(!near){k.pyramid(u,v,y,h,w,w,stone);return}k.box(u,v,y,y+h*.42,w,w,stone);k.gable(u,v,y+h*.32,h*.17,w*1.08,w*1.1,light);if(k.level>1||w>1.6)k.gable(u,v,y+h*.32,h*.17,w*1.08,w*1.1,light,{turn:90});k.pyramid(u,v,y+h*.42,h*.55,w*.78,w*.78,stone);if(k.level>1)k.ball(u,y+h*.97,v,w*.17,h*.02,w*.17,light)}
   // ---- nave, transept, choir under one steep roof
   k.box(0,8,0,20,near?44:46,64,stone);k.box(0,8,20,45,15.4,64,stone);k.box(0,X,0,45,near?78:84,15.4,stone);k.box(0,X,0,20,near?74:76,31,stone);k.box(0,-44,0,45,15.4,32,stone);k.box(0,-46,0,20,40,20,stone);k.cyl(0,-54,0,near?18.4:19.5,18,stone);k.cyl(0,-57,0,45,7.7,stone)
   k.gable(0,-6,45,16,16,near?96:98,lead);k.gable(0,X,45,16,16,near?77:80,lead,{turn:90});k.cone(0,-57,45,61,8,lead)
   // ---- the towers
   for(const s of [-1,1])k.at(s*16.6,0,56,0,()=>{
     const top=157.4
     k.box(0,0,0,near?45:71,near?24:27,near?24:27,stone);if(near)k.box(0,0,45,72,20.5,20.5,stone)
     k.cyl(0,0,70,99,near?8:9.6,near?dark:stone)
     if(!near){k.cone(0,0,98,151,9,stone);k.cyl(0,0,148,top,.8,light);for(const a of [-1,1])for(const b of [-1,1])k.pyramid(a*10.6,b*10.6,70,28,4.4,4.4,stone);return}
     // Four corner piers that thin out from storey to storey and end as spires.
     for(const a of [-1,1])for(const b of [-1,1]){for(const [y,Y,q,w] of [[0,21,12.2,5.8],[21,45,11.9,5],[45,72,11,4.2]]){k.box(a*q,b*q,y,Y,w,w,stone);for(const e of [-.34,.34]){k.box(a*(q+w*.5),b*q+e*w,y+1,Y-3,.3,w*.12,light);k.box(a*q+e*w,b*(q+w*.5),y+1,Y-3,w*.12,.3,light)}}
       spire(a*13.4,b*13.4,45,13,1.7);k.box(a*10.4,b*10.4,72,84,2.7,2.7,stone);spire(a*10.4,b*10.4,84,21,2.4);for(const [e,f] of [[1.7,0],[0,1.7]])spire(a*(10.4+e),b*(10.4+f),72,12.5,.95)
       k.beam([a*9.6,86,b*9.6],[a*5.8,93,b*5.8],.5,stone,.8)}
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       for(const u of [-4.3,4.3]){if(t){bay(u,12.05,7,16,4.6,6)}bay(u,12.05,25.6,37,5,7);bay(u,10.3,49,63.5,4.6,7.4)}
       k.box(0,12.2,20.4,21.4,19,.9,light);k.box(0,12.2,44.2,45.2,19,.9,light);k.box(0,10.6,71,72.2,18,1.4,light);k.box(0,12,0,2,20,.8,light)
       for(let i=0;i<7;i++){k.gable((i-3)*2.6,12.3,45.2,1.5,2.5,.2,light);k.gable((i-3)*2.4,10.9,72.2,1.6,2.3,.2,light)}})
     // Eight sides with open windows, a gable over each.
     k.ring(8,7.6,i=>{slit(0,.12,74.6,89,3.7,deep,5);k.box(0,.3,74.6,91,.22,.2,light);k.disc(0,90.4,.3,1,.2,light,{hole:.7});for(const e of [-1,1])k.beam([e*2.8,88.6,.7],[0,99.6,.7],.4,light,.4);k.cone(0,.7,99.4,102,.3,light);k.box(0,.2,72,74.4,5.8,.5,light)})
     k.ring(8,8.5,()=>{k.box(0,0,72,97,1.15,1.5,stone);spire(0,.1,96.6,9.4,.95)},{from:22.5,to:382.5})
     k.cyl(0,0,97.6,99,8.4,light)
     // The helmet: eight ribs with buds, rings of tracery between them, air inside.
     const r=y=>7.7*(1-(y-98)/53)+.35
     k.ring(8,0,()=>{for(let i=0;i<5;i++){const y=98+i*10.4;k.beam([0,y,r(y)],[0,y+10.4,r(y+10.4)],.62,stone,.62)}for(let i=0;i<(k.level>1?8:3);i++){const y=102+i*(k.level>1?5.8:11.6);k.ball(0,y,r(y)+.42,.24,.34,.4,light)}},{from:22.5,to:382.5})
     for(let j=0;j<8;j++){const y=99.6+j*5.9,q=r(y+2.6)*cos(PI/8);k.ring(8,0,()=>{const w=r(y)*.8;k.box(0,r(y)*cos(PI/8),y-.2,y+.25,w*.98,.35,light);if(j<6)k.disc(0,y+2.9,q,w*.36,.24,light,{hole:.68,high:1.35});else k.box(0,q,y,y+5.4,.2,.2,light)})}
     k.cone(0,0,98,142,2.4,deep)
     k.cyl(0,0,150.2,152.2,.85,stone,{top:.5});for(const [y,q] of [[151.6,1.9],[154.4,1.45]]){for(let t=0;t<8;t++)k.at(0,0,0,45*t,()=>k.ball(0,y,q*.62,q*.3,q*.3,q*.45,light,{tilt:-18}))}k.cyl(0,0,152,156.8,.42,stone,{top:.3});k.ball(0,156.9,0,.55,.5,.55,light)
   })
   // ---- the front between the towers: the great door, the window over it, its gable
   k.at(0,0,68.4,0,()=>{
     k.box(0,-4,0,46,11,6,stone);k.gable(0,-4,45.8,17,11.4,4.6,stone)
     if(!near)return
     const door=(u,v,w,h,g)=>{k.box(u,v-.4,0,h,w+3.4,1.6,stone);k.gable(u,v-.4,h,(w+3.4)*.95,w+3.4,1.6,stone)
       for(let i=0;i<4;i++){const q=w+2.2-i*.75,o=v+.42+i*.015;slit(u,o,0,h-.4,q,i%2?light:dark,q*1.02)}
       k.box(u,v+.55,0,h*.72,w*.8,.1,oak);k.box(u,v+.6,0,h*.72,.5,.3,light);k.gable(u,v+.58,h*.76,w*.9,w*.86,.1,light);for(const s of [-1,1]){k.beam([u+s*(w/2+2),h-.6,v+.7],[u,h+g,v+.7],.42,light,.5);k.box(u+s*(w/2+2.2),v+.2,0,h+4,.9,1.6,stone);k.pyramid(u+s*(w/2+2.2),v+.2,h+4,5,.9,.9,light);for(let i=0;i<4;i++)k.figure(u+s*(w/2-.1+i*.36),2.6,v+.62+i*.02,2.1,light)}
       k.cone(u,v+.7,h+g-.4,h+g+2,.4,light);k.disc(u,h+g*.52,v+.7,w*.2,.3,light,{hole:.6})}
     door(0,1.2,6.6,12,14);for(const s of [-1,1]){door(s*16.6,.6,5,9.6,11.6)}
     bay(0,-.9,24.6,37,7.4,0,6);for(const s of [-1,1])k.beam([s*5.4,38,-.5],[0,51,-.5],.6,light,.6)
     k.box(0,-.7,22.6,24,11,.8,light);k.gable(0,-1.65,47,12,8,.1,dark);k.disc(0,50.6,-1.5,1.9,.2,light,{hole:.7});for(let i=0;i<5;i++)k.cone((i-2)*2.1,-1,45,49+(2-abs(i-2))*4.6,.3,light);k.cone(0,-4,62,66.4,.5,light)
   })
   // ---- the flying buttresses: a tall pier with spires, two arches inwards
   const pier=(l,a,b)=>{ // l: how far it stands from the wall of the high nave
     k.box(0,0,0,near?31:34,1.7,3.4,stone);if(!near)return
     spire(0,.2,31,17,1.7);spire(0,1.5,20,9,1)
     for(const [y,Y] of [[27,33.6],[35,41.4]]){k.beam([0,y,-1],[0,(y+Y)/2+1.2,-l*.55],.7,stone,1);k.beam([0,(y+Y)/2+1.2,-l*.55],[0,Y,-l],.7,stone,1)}
     if(a){k.box(0,-l*.52,20,33,1.3,1.7,stone);spire(0,-l*.52,33,12.5,1.3)}
   }
   const nave=(from,to,n)=>k.mirror(()=>{const l=(to-from)/n;for(let i=0;i<=n;i++)k.at(23.4,0,from+l*i,90,()=>pier(15.6,1));if(near)for(let i=0;i<n;i++)k.at(0,0,from+l*(i+.5),90,()=>{
     bay(0,22.1,6,13.4,l*.56,0,4);k.gable(0,22.2,20,4,l*.7,.4,light);k.box(0,22.2,19.2,20.3,l,.5,light);bay(0,7.8,26.6,38,l*.6,8,4);k.box(0,7.9,44,45,l,.5,light);if(k.level>1)for(let j=0;j<3;j++)k.gable((j-1)*l/3,7.9,45,1.3,l/3,.2,light)})})
   nave(-7,40,near?6:3);nave(-54,-40,near?2:1)
   k.at(0,0,-56,180,()=>{const n=near?7:3
     for(let i=0;i<=n;i++){const a=-90+180*i/n;k.at(23*sin(a*PI/180),0,15*cos(a*PI/180),a,()=>pier(12,0))}
     if(near)for(let i=0;i<n;i++){const a=-90+180*(i+.5)/n;k.at(0,0,0,a,()=>{k.cyl(0,13.6,0,17,4.3,stone);k.cone(0,13.6,17,22.6,4.5,lead);for(const e of [-42,0,42])k.at(4.3*sin(e*PI/180),0,13.6+4.3*cos(e*PI/180),e,()=>{slit(0,.05,6,12.6,1.7);k.gable(0,.1,15,2.4,2.6,.3,light)});slit(0,6.75,27,39,2.4);k.box(0,6.85,27,39,.16,.16,light);k.beam([-1.6,39,7.2],[0,46.4,7.2],.24,light,.3);k.beam([1.6,39,7.2],[0,46.4,7.2],.24,light,.3)})}
   })
   // ---- the two ends of the transept, a turret of lead over the crossing
   for(const s of [-1,1])k.at(0,0,X,s*90,()=>{
     for(const u of [-8.6,8.6]){k.box(u,39,0,46,2.6,4,stone);spire(u,39.4,46,18,2)}for(const u of [-15.6,15.6]){k.box(u,38,0,24,2,4,stone);spire(u,38.4,24,14,1.7)}
     k.gable(0,38.6,45,near?17:16,15.6,1.4,stone);if(!near)return
     bay(0,39.1,20.4,33.6,8,9,6);for(const [u,w,h] of [[0,4.4,7.6],[-6,2.7,6],[6,2.7,6],[-12,3,6],[12,3,6]]){const v=abs(u)>10?37.1:39.6;slit(u,v+.6,0,h,w,dark);slit(u,v+.7,0,h*.8,w*.72,oak);for(const e of [-1,1])k.beam([u+e*(w/2+.5),h-.6,v+.9],[u,h+w*1.9,v+.9],.3,light,.4)}
     k.gable(0,39.35,47,11,8,.1,dark);k.disc(0,50.4,39.45,1.7,.2,light,{hole:.7});for(const e of [-1,1])k.beam([e*7.9,45,39.5],[0,62.4,39.5],.5,light,.5);k.box(0,39.2,18.6,19.8,14.6,.8,light)
     k.box(0,42.6,0,1.4,31,1.1,light);for(const u of [-3.6,3.6])k.box(u,41.2,0,12,1,3.9,stone)
   })
   k.at(0,0,X,0,()=>{k.cyl(0,0,56,70,near?2.6:3.4,lead);k.cyl(0,0,69,70.6,3.6,lead);k.cyl(0,0,70,82,near?1.8:2.8,lead);k.cyl(0,0,81.4,82.6,3,lead);k.cone(0,0,82.4,107,2.6,lead);k.ball(0,107.4,0,.5,.5,.5,gold);k.box(0,0,107.6,109,.2,.2,gold)
     if(near){k.ring(8,2.5,()=>{k.cyl(0,0,70,81.6,.26,lead);k.cone(0,.4,81.6,87,.34,lead)});k.ring(8,2.62,()=>slit(0,.05,60,66.6,1.2,deep),{from:22.5,to:382.5})}})
   k.box(0,-1,0,1.6,46,140,dark);for(let i=0;i<4;i++)k.box(0,69.2,i*.3,i*.3+.3,62-i*.6,7-i*1.2,light)
 }
}
