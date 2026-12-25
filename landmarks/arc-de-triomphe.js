// The Arc de Triomphe de l'Etoile. One block with a great vault from front to
// back and a lower one across it, a heavy cornice, an attic of shields, and four
// groups of stone figures before the piers.
const stone='limestone #e3dccb|ded6c4|e7e1d2',plain='limestone #e3dccb',relief='limestone #d6cdba',deep='limestone #bdb4a1',bronze='bronze #5d4a30'
const W=44.82,D=22.21,a=14.62/2,b=8.44/2
// [to the right, up, ahead, height, turned, right hand, left hand] of the people of a group.
const groups=[
 // The Departure of 1792: volunteers, and above them the Marseillaise with her wings and her sword.
 {fly:[.1,14.1,.7,5.6,1],men:[[-2.1,7.1,.5,5.2,25,[.3,.8,.2]],[-.7,7.1,1.1,5.6,8,[.26,.95,.1]],[.9,7.1,1.2,4.4,-10,[.2,.5,.2]],[2.2,7.1,.5,5.3,-30,[.12,.6,.25]],[-1.5,9.2,-.2,5,10,[.3,1.1,.1]],[1.5,9.3,-.2,5,-15,[.25,1.05,.1]]]},
 // The Triumph of 1810: Napoleon is crowned, Fame blows over his head.
 {fly:[0,14.9,.4,4.6,0],men:[[0,8,.9,6.2,0,[.25,.62,.1]],[-1.9,7.1,.8,5.6,35,[.3,1.02,.1]],[2,7.1,.7,5.4,-35,[.2,.7,.2]],[-1.2,7.1,1.5,3,20,[.2,.5,.2]],[1.5,7.1,1.6,2.9,-30,[.2,.6,.2]],[2.3,10.2,-.2,4.4,-20,[.2,.5,.1]]]},
 // The Resistance of 1814 and the Peace of 1815.
 {fly:[0,14.7,.3,4.8,0],men:[[0,8.2,.9,6.2,0,[.32,.9,.1]],[-1.9,7.1,.7,5,30,[.2,.6,.25]],[1.9,7.1,.8,4.7,-30,[.2,.7,.2]],[-.5,7.1,1.6,2.6,0,[.2,.4,.2]],[1.9,10,-.2,4.6,-10,[.3,1,.1]]]},
 {fly:[0,13.6,0,4.8,0],men:[[0,7.6,.9,6,0,[.12,.4,.2]],[-2.1,7.1,.7,4.6,40,[.2,.6,.2]],[2.1,7.1,.7,5,-30,[.2,.5,.2]],[.9,7.1,1.6,2.5,0,[.2,.5,.2]]]}]
export default {
 id:'arc-de-triomphe',name:'Arc de Triomphe',words:'triumphal arch etoile star champs elysees paris',city:'Paris',country:'France',
 at:[48.873778,2.295038],heading:115.2,year:1836,foot:{w:50.4,l:28.1},sea:56,
 source:'Centre des monuments nationaux, Arc de triomphe (about 50 m high, 45 m wide, 22 m deep); Structurae and Wikipedia: 49.54 m, 44.82 m, 22.21 m, vaults of 29.19 by 14.62 m and 18.68 by 8.44 m',
 dims:[{what:'height',m:49.54,along:'y'},{what:'width',m:44.82,along:'u',from:31.42,to:31.7},{what:'depth',m:22.21,along:'v',from:31.42,to:31.7}],
 view:{eye:[-26,1.7,78],look:[0,24,0],lens:32,hour:9.5,near:[-13,1.7,18]},
 build(k){
   const near=k.level>0,n=near?10:4
   // ---- four piers, the lower vault across and the great one through
   k.mirror(()=>{for(const s of [1,-1])k.box((W/2+a)/2,s*(D/2+b)/2,0,34,W/2-a,D/2-b,stone)
     k.at(0,0,0,90,()=>k.arch(0,W/2,14.4,14.46,34,2*b,2*b,W/2-a,plain,{n:near?8:3}))})
   k.arch(0,D/2,21.7,21.88,34,2*a,2*a,D,plain,{n})
   k.box(0,0,33.9,38,W,D,stone)
   for(const [y,Y,o] of [[35.3,36,.7],[36,36.5,1.35],[36.5,37.3,1.7],[37.3,37.7,1.45]])k.box(0,0,y,Y,W+2*o,D+2*o,plain)
   k.box(0,0,37.7,38.7,W+1.2,D+1.2,plain);k.box(0,0,38.7,46.2,W-.6,D-.6,stone)
   k.box(0,0,46.2,46.7,W+.5,D+.5,plain);k.box(0,0,46.7,47.2,W+1.3,D+1.3,plain);k.box(0,0,47.2,48.7,W-.4,D-.4,plain);k.box(0,0,48.7,near?49.1:49.54,22,12.5,plain)
   // The band at the foot of the great vault goes around all four piers.
   k.mirror(()=>{for(const s of [1,-1])for(const [y,Y,o] of near?[[20.1,21,.25],[21,21.35,.75],[21.35,21.75,1]]:[[20.3,21.75,.8]])k.box((W/2+a)/2,s*(D/2+b)/2,y,Y,W/2-a+2*o,D/2-b+2*o,plain)})
   if(!near){k.mirror(()=>{for(const s of [1,-1]){k.box(14.9,s*(D/2+.9),0,6.6,6.6,2.4,plain);k.ball(14.9,12,s*(D/2+.9),2.9,6,1.2,relief)}});return}
   for(const s of [1,-1])k.box(0,s*6.2,.0,.12,2*a+14,.4,deep)
   // ---- the plinths
   k.mirror(()=>{for(const s of [1,-1]){k.box((W/2+a)/2,s*(D/2+b)/2,0,.7,W/2-a+1.5,D/2-b+1.3,plain);k.box((W/2+a)/2,s*(D/2+b)/2,.7,1.5,W/2-a+.9,D/2-b+.9,plain)
     k.box((W/2+a)/2,s*(D/2+b)/2,5.6,6.05,W/2-a+.35,D/2-b+.35,plain)
     // The band at the foot of the lower vault, within it.
     k.box((W/2+a)/2,s*(b+.1),13.7,14.46,W/2-a+.5,.7,plain)}})
   // ---- the vaults have coffers with a rosette in each, seven rows by nine
   for(let i=0;i<=8;i++){const v=(i-4)*2.7,p=t=>[(a-.12)*Math.cos(t),21.88+(a-.12)*Math.sin(t),v];if(Math.abs(v)<D/2)for(let j=0;j<10;j++)k.bar(p(Math.PI*j/10),p(Math.PI*(j+1)/10),.22,relief)}
   for(let j=0;j<=10;j++){const t=Math.PI*(.02+.096*j);k.bar([(a-.1)*Math.cos(t),21.88+(a-.1)*Math.sin(t),-D/2+.1],[(a-.1)*Math.cos(t),21.88+(a-.1)*Math.sin(t),D/2-.1],.2,relief)}
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){const t=Math.PI*(.116+.096*j);k.ball((a-.1)*Math.cos(t),21.88+(a-.1)*Math.sin(t),(i-3.5)*2.7,.42,.42,.42,deep)}
   k.mirror(()=>{for(let i=0;i<6;i++){const p=t=>[a+1.3+i*2.5,14.46+(b-.08)*Math.sin(t),(b-.08)*Math.cos(t)];for(let j=0;j<8;j++)k.bar(p(Math.PI*j/8),p(Math.PI*(j+1)/8),.16,relief)}
     for(let j=0;j<7;j++){const t=Math.PI*(j+.5)/7;k.bar([a+.1,14.46+(b-.07)*Math.sin(t),(b-.07)*Math.cos(t)],[W/2-.1,14.46+(b-.07)*Math.sin(t),(b-.07)*Math.cos(t)],.14,relief)}})
   // ---- front and back
   for(let t=0;t<2;t++)k.at(0,0,0,180*t,()=>{
     const v=D/2
     // The mouldings around the great vault, its keystone, and Fame in the corners over it.
     for(const [r,q,o] of [[a+.35,.34,.1],[a+1.1,.22,.12],[a+1.5,.16,.2]])for(let j=0;j<16;j++){const p=j=>[r*Math.cos(Math.PI*j/16),21.88+r*Math.sin(Math.PI*j/16),v+o*.5];k.bar(p(j),p(j+1),q,plain)}
     k.box(0,v+.3,28.6,31.2,1.7,1.3,plain);k.ball(0,30.4,v+1,.6,.9,.3,relief)
     k.mirror(()=>{
       k.ball(6.7,29.2,v+.15,2.1,.75,.35,relief,{turn:0});k.ball(5.2,30.4,v+.25,.5,.6,.35,relief);k.limb([5,30.2,v+.3],[3.5,30.95,v+.3],.17,relief);k.limb([7.8,28.8,v+.2],[8.7,26.6,v+.2],.4,relief,{top:.2});k.ball(7.3,30.1,v+.1,.5,1.2,.2,relief)
       // A panel of battle over each group.
       k.box(14.95,v+.1,24,31.2,12.9,.2,plain);k.box(14.95,v+.16,24.7,30.5,11.4,.2,deep)
       for(let i=0;i<26;i++){const u=9.8+(i%13)*.86+(i>12?.4:0),y=i>12?27.5:25,h=2.3+k.random()*.7;k.ball(u,y+h*.45,v+.32,.34,h*.5,.24,relief);k.ball(u+.1,y+h,v+.42,.21,.27,.2,relief)}
       for(let i=0;i<5;i++)k.bar([10+i*2.2,27,v+.35],[11.3+i*2.2,30.2,v+.35],.07,relief)
     })
     // ---- the four groups, each on a pedestal of its own
     for(const s of [0,1])k.at(s?14.95:-14.95,0,v,0,()=>{
       const g=groups[2*t+(1-s)]
       k.box(0,1,0,1.1,7.3,2.9,plain);k.box(0,.95,1.1,6.4,6.5,2.5,plain);k.box(0,1.05,6.4,7.1,7.2,2.9,plain)
       k.box(0,1.62,2.1,5.4,5,1.3,relief)
       k.ball(0,12,-.1,2.7,5.6,.75,relief)
       for(const [u,y,z,h,turn,left] of g.men){k.figure(u,y,z,h,relief,{turn,left:[-.2,.55,.2],right:left,robe:h<5.1});k.ball(u,y+.5*h,z,.16*h,.2*h,.13*h,relief,{turn});k.ball(u,y+1.0*h,z,.055*h,.045*h,.075*h,relief)}
       const [u,y,z,h,sword]=g.fly
       k.figure(u,y-.3*h,z,h*.95,relief,{left:[-.3,1,.12],right:[.42,1.02,.1],arm:.045})
       k.ball(u,y+.05*h,z,.2*h,.3*h,.16*h,relief)
       for(const m of [-1,1])for(let i=0;i<5;i++)k.limb([u+m*.1*h,y+.5*h,z-.3],[u+m*h*(.34+.06*i),y+h*(.72-.2*i),z-.4],.075*h,relief,{top:.03*h})
       if(sword)k.bar([u+.4*h,y+.62*h,z+.5],[u+.72*h,y+.36*h,z+.9],.1,relief)
       for(let i=0;i<4;i++)k.bar([(i-1.5)*1.1,11.5,-.1],[(i-1.5)*1.35,16+k.random(),0],.08,relief)
     })
   })
   // ---- the two ends
   for(const s of [90,270])k.at(0,0,0,s,()=>{
     const v=W/2
     for(const [r,q] of [[b+.3,.28],[b+.95,.18]])for(let j=0;j<10;j++){const p=j=>[r*Math.cos(Math.PI*j/10),14.46+r*Math.sin(Math.PI*j/10),v+.05];k.bar(p(j),p(j+1),q,plain)}
     k.box(0,v+.2,18.2,20,1.1,.8,plain)
     k.mirror(()=>{k.ball(4.2,18.9,v+.1,1.2,.6,.3,relief);k.ball(5.1,17.6,v+.1,.6,1.2,.3,relief);k.ball(3.3,19.4,v+.2,.3,.36,.25,relief)})
     k.box(0,v+.1,24,31.2,18.6,.2,plain);k.box(0,v+.16,24.7,30.5,17,.2,deep)
     for(let i=0;i<38;i++){const u=-8+(i%19)*.88+(i>18?.4:0),y=i>18?27.5:25,h=2.3+k.random()*.7;k.ball(u,y+h*.45,v+.32,.34,h*.5,.24,relief);k.ball(u+.1,y+h,v+.42,.21,.27,.2,relief)}
   })
   // ---- all around: a procession, brackets, shields and masks
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     const w=t%2?D:W,v=(t%2?W:D)/2,m=Math.round(w/.88)
     k.box(0,v+.08,31.75,32.05,w+.3,.3,plain);k.box(0,v+.05,32.1,34.5,w,.12,deep);k.box(0,v+.12,34.55,35.3,w+.4,.4,plain)
     for(let i=0;i<m;i++){const u=(i-(m-1)/2)*w/m,h=1.75+.25*k.random();k.cyl(u,v+.1,32.15,32.15+h,.27,relief,{top:.2});k.ball(u+.05,32.2+h,v+.2,.15,.19,.15,relief)}
     const c=Math.round(w/1.25);for(let i=0;i<c;i++)k.box((i-(c-1)/2)*(w+1.4)/c,v+.75,35.45,36.02,.5,1,plain)
     const q=t%2?5:11,p=(w-1.6)/q
     for(let i=0;i<=q;i++)k.box((i-q/2)*p,v-.2,38.8,46.1,.85,.4,plain)
     for(let i=0;i<q;i++){const u=(i-(q-1)/2)*p;k.disc(u,42.6,v-.2,1.12,.3,plain);k.disc(u,42.6,v-.1,.8,.3,deep,{hole:.55});k.box(u,v-.28,39.6,45.4,p-1.5,.12,deep)}
     const g=Math.round(w/2.1);for(let i=0;i<g;i++){const u=(i-(g-1)/2)*(w+.6)/g;k.box(u,v+.1,47.2,48.4,1,.4,plain);k.ball(u,48.5,v+.1,.5,.75,.2,plain)}
     k.box(0,v+.1,48.62,48.75,w-.2,.3,plain)
   })
   k.box(0,0,49.1,49.54,17,10,'lead #8f948f')
   // The names of 660 officers and 158 battles: bands of small letters on the inner walls.
   k.mirror(()=>{for(const s of [1,-1])for(let i=0;i<9;i++)k.box(a-.01,s*7.6,7.2+i*1.35,7.7+i*1.35,.12,4.9-(i%3)*.5,deep)})
   // ---- the unknown soldier since 1920, his flame since 1923
   k.box(0,8.6,.02,.1,1.5,2.6,'granite-grey #55555a');k.box(0,8.6,.1,.2,1.1,2.1,bronze)
   k.disc(0,.16,6.6,.6,.3,bronze);k.cyl(0,6.6,0,.24,.75,bronze);k.glow(0,.42,6.6,.13)
   for(let i=0;i<10;i++)k.mirror(()=>k.cyl(25.6,(i-4.5)*2.9,0,.8,.17,'granite-grey',{top:.13}))
   k.close(-13,1.7,14,()=>k.mirror(()=>{for(let y=1.9;y<20;y+=.62)if(Math.abs(y-5.8)>.4)for(const s of [1,-1])k.box((W/2+a)/2,s*(D/2+b)/2,y,y+.025,W/2-a+.02,D/2-b+.02,deep)}),60)
 }
}
