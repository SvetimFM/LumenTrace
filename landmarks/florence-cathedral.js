// Santa Maria del Fiore: Brunelleschi's dome of red tiles between eight white ribs,
// over walls of white, green and rose marble; with Giotto's tower beside its front
// and the old baptistery with the golden doors before it.
const white='marble-white #ebe5d6|e3dccb|f0ebdf',rib='marble-white #f1ece0',green='marble-dark #5f7163|566859|697b6c',rose='marble-white #cf9f90|c69585',tile='pantile #b5593a|a94f33|bd6443',edge='pantile #9a472e',deep='limestone #26231f',stone='sandstone #b9a07c|ad9470',glass='glass-tinted #2a2f3b',gold='gold #d3a53c',lead='lead #b9b6ac'
const D=-30,{sin,cos,PI,sqrt,hypot}=Math // the middle of the dome
const oct=(r,y,u=0,v=0,n=8)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*PI/n;return [u+r*sin(a),y,v+r*cos(a)]})
export default {
 id:'florence-cathedral',name:'Florence Cathedral',words:'duomo di firenze santa maria del fiore brunelleschi dome giotto campanile baptistery battistero',city:'Florence',country:'Italy',
 at:[43.773123,11.256576],heading:271.4,year:1436,sea:50,foot:{p:[[-21,77],[21,77],[21,-6],[45,-14],[48,-30],[42,-48],[24,-52],[14,-76],[-14,-76],[-24,-52],[-42,-48],[-48,-30],[-45,-14],[-21,-6]]},
 source:"Opera di Santa Maria del Fiore; Wikipedia, Florence Cathedral (114.5 m high, 153 m long, transept 90 m, dome 54.8 m across outside) and Giotto's Campanile (84.7 m high, 14.45 m wide)",
 dims:[{what:'height with the cross',m:114.5,along:'y'},{what:'width of the transept',m:90,along:'u',from:10,to:14}],
 view:{eye:[-168,58,150],look:[-4,34,12],lens:32,hour:17,near:[-18,1.7,106]},
 build(k){
   const near=k.level>0,P=(p,y0,y1,look,o)=>k.prism(p.map(([u,,v])=>[u,v]),y0,y1,look,o)
   // Eight sides, from far off round.
   const body=(r,v,y0,y1,look,o)=>near?P(oct(r,0,0,v),y0,y1,look,o):k.cyl(0,v,y0,y1,r*.96,look)
   // A field of green with white in it, and a window with a pointed head.
   const field=(u,v,y,Y,w,e=.35,look=green,inn=white)=>{k.box(u,v,y,Y,w,.1,look);k.box(u,v+.05,y+e,Y-e,w-2*e,.1,inn)}
   const slit=(u,v,y,Y,w,look=glass)=>{k.box(u,v,y,Y,w,.1,look);k.gable(u,v,Y,w*.85,w,.1,look)}
   const eye=(u,y,v,r)=>{k.disc(u,y,v,r*1.35,.3,white);k.disc(u,y,v+.1,r*1.2,.3,green);k.disc(u,y,v+.15,r*1.06,.35,white);k.disc(u,y,v+.2,r*.86,.35,glass)}
   // Walls in three heights of panels under a gallery on brackets.
   const wall=(l,n,h,o={})=>{
     const b=l/n
     if(!near)return
     k.box(0,.2,0,1.6,l,.6,white);k.box(0,.5,h-1.6,h-.9,l+.6,1.4,white);k.box(0,.75,h-.9,h+.9,l+.6,.25,white)
     k.box(0,.1,h*.52,h*.55,l,.3,green);k.box(0,.05,h-2.9,h-1.7,l,.12,rose)
     for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b;field(u,.04,2.2,h*.5,b*.86,.4);field(u,.04,h*.57,h-3.2,b*.86,.4)
       if(!o.blind){slit(u,.2,4.4,h*.7,b*.2,white);slit(u,.26,4.8,h*.69,b*.13)}
       for(const y of [h*.17,h*.33])k.box(u,.14,y,y+.35,b*.7,.06,i%2?rose:green)}
     const m=Math.round(l/1.3);for(let i=0;i<m;i++)k.box((i-(m-1)/2)*l/m,.45,h-2.5,h-1.6,.4,.8,white)
   }
   // ---- the nave
   k.box(0,36,0,23.6,40,near?80:82,white);k.box(0,36,20,41.4,20,82,white);k.gable(0,36,41.4,4.6,21.6,82,tile)
   for(const s of [-1,1]){
     k.wedge(s*15.2,36,23.6,27.6,81,9.6,tile,{turn:s*90})
     k.at(s*20,0,36,s*90,()=>wall(80,6,23.6))
     k.at(s*10,0,36,s*90,()=>{k.box(0,.3,40.2,41.4,82,.9,white);if(near)for(let i=0;i<4;i++){const u=(i-1.5)*19.6;eye(u,34.6,.1,2.2);k.box(u+9.8,.4,27,40.4,1.7,1,white);for(const e of [-6,6])field(u+e,.03,29,39.6,3.6)}})
   }
   // ---- the front of 1887
   k.at(0,0,76.5,0,()=>{
     k.box(0,-1,0,28.6,42,3,white);k.box(0,-1,28,45.6,20.6,3,white);k.gable(0,-1,45.6,5.4,21.4,3,white)
     for(const u of [-20.4,-10.4,10.4,20.4])k.box(u,.3,0,Math.abs(u)>12?31.4:47.4,2.6,2.6,white)
     k.box(0,.7,27.8,29.4,43.4,1.6,white);k.box(0,.7,44.8,46.2,22.4,1.6,white)
     if(!near)return
     for(const u of [-20.4,-10.4,10.4,20.4]){const h=Math.abs(u)>12?31.4:47.4;k.pyramid(u,.3,h,3.6,2.4,2.4,white);for(let y=2;y<h-3;y+=4.3){field(u,1.62,y,y+3.8,1.9,.25,Math.round(y)%2?rose:green)}}
     for(const [u,w,h] of [[0,6.4,9],[-15.4,4.4,7.2],[15.4,4.4,7.2]]){
       k.box(u,.7,0,h,w+2.4,1,white);k.gable(u,.7,h,w*1.15,w+2.8,1,white);k.box(u,1.3,.4,h,w,.3,rose);k.gable(u,1.3,h,w*.8,w,.3,gold);k.box(u,1.5,.4,h*.8,w*.62,.2,'bronze #5b4a34');k.box(u,1.55,h*.8,h*.84,w*.8,.3,white)
       for(const s of [-1,1]){k.box(u+s*(w/2+.9),1,0,h+4,.9,1.2,white);k.pyramid(u+s*(w/2+.9),1,h+4,2.6,1,1,white);k.beam([u+s*(w/2+1.4),h,1.4],[u,h+w*1.15+.3,1.4],.5,rib,.6)}
       k.disc(u,h+w*.4,1.5,w*.17,.2,'ceramic-tile #3d5c8c')
     }
     // The gallery of the apostles and the wheel over it.
     for(let i=0;i<13;i++){const u=(i-6)*1.45;k.box(u,.62,24,27.4,.95,.2,deep);k.cyl(u,.8,24,25.9,.3,rib,{top:.2});k.ball(u,26.3,.8,.2,.26,.2,rib)}
     k.box(0,.8,23.1,24,19,1,white)
     k.box(0,.56,30.4,43.6,14.6,.1,green);k.box(0,.62,31,43,13.4,.1,white);k.disc(0,37,.75,5.4,.4,rose);k.disc(0,37,.85,4.9,.4,white);k.disc(0,37,.95,4.2,.3,glass);for(let i=0;i<12;i++){const a=i*PI/6;k.bar([sin(a),37+cos(a),1.15],[4.1*sin(a),37+4.1*cos(a),1.15],.12,white)}
     for(const s of [-1,1]){eye(s*15.4,22.4,.65,1.8);field(s*15.4,.55,18.2,27,6.6);eye(s*15.4,22.6,.75,1.8);k.beam([s*10.6,45.8,.9],[0,51.3,.9],.7,rib,.9)}
     k.disc(0,48,.65,1.4,.3,gold);for(let i=0;i<30;i++)k.box((i-14.5)*1.42,1.3,27,27.8,.5,.7,i%2?rose:white)
   })
   for(let i=0;i<3;i++)k.box(0,79+.6*(2-i),i*.3,i*.3+.3,44+1.2*(2-i),3+1.2*(2-i),white)
   // ---- the crossing: eight sides, three great apses, four little ones between
   body(27.6,D,0,38,white);body(26.6,D,38,56.4,near?white:white);body(27.42,D,56.2,57.6,white,{roof:edge});body(27.4,D,38,39.6,white)
   const Rd=26.4,R=Rd+9.4,n=near?9:3,rise=33.4,at=i=>{const y=rise*i/n*(1.12-.12*i/n);return [57.4+y,sqrt(R*R-y*y)-9.4]}
   if(!near)k.revolve(0,D,Array.from({length:n+1},(_,i)=>at(i)),tile)
   const shell=Array.from({length:n+1},(_,i)=>oct(at(i)[1],at(i)[0],0,D));if(near)k.loft(shell,tile)
   for(let j=0;j<8;j++)for(let i=0;i<n;i++)if(near){const a=shell[i][j],b=shell[i+1][j];k.bar(a,b,1.15-.05*i,rib,{top:1.1-.05*i})}
   const top=at(n)[0]
   k.at(0,0,D,0,()=>{
     // The lantern of marble with its buttresses, the ball that Verrocchio cast.
     k.cyl(0,0,top-1,top+.9,5.2,rib,{top:5.6});k.cyl(0,0,top+.9,top+11.6,near?1.9:3,white);k.cyl(0,0,top+10.6,top+12,3,rib);k.cone(0,0,top+12,top+18.6,2.6,'lead #d6d0c1');k.ball(0,top+19.7,0,1.2,1.2,1.2,gold);k.box(0,0,top+20.6,114.5,.2,.2,gold);k.box(0,0,112.9,113.15,.2,1.3,gold)
     if(near)for(let i=0;i<8;i++)k.at(0,0,0,22.5+45*i,()=>{k.box(0,2.2,top+.9,top+11,.7,1.2,rib);k.box(0,3.9,top+.9,top+6.2,.6,1.3,rib);k.wedge(0,3.3,top+6.2,top+8.6,.5,1.9,rib);k.pyramid(0,4.2,top+6.2,1.6,.8,.8,rib);k.cone(0,2.6,top+12,top+14.4,.4,rib);k.at(0,0,0,22.5,()=>slit(0,1.92,top+2,top+8.4,.8,deep));k.cyl(0,5.3,top+.9,top+1.9,.07,'cast-iron')})
     for(let i=0;i<8;i++)k.at(0,0,0,45*i,()=>{const q=26.6*cos(PI/8)
       if(!near){k.disc(0,46.4,q,3.8,.4,glass);return}
       // One side has the gallery that Michelangelo called a cage for crickets.
       eye(0,46.8,q+.1,3.5);for(const s of [-1,1]){field(s*7.3,q+.03,40.4,53,4.6,.45);k.box(s*9.9,q,38,56,1,.7,white)}k.box(0,q+.1,39.6,40.1,20,.3,green)
       if(i===3){k.box(0,q+.6,53.4,54.2,20.6,1.6,rib);for(let j=0;j<11;j++)k.cyl((j-5)*1.85,q+1,54.2,56.4,.18,rib)}else k.box(0,q+.02,53.4,56.2,20.2,.12,stone)
       for(const y of [.24,.5,.74]){const m=y*rise,r=(sqrt(R*R-m*m)-9.4)*cos(PI/8);k.box(0,r,57.1+m,58+m,.9,.8,deep)}})
   })
   for(const t of [90,180,270])k.at(0,0,D,t,()=>{
     body(18.6,27.4,0,near?25:27,white);body(13.4,25.4,25,31.6,white)
     // A half dome of tiles against the drum, a ring of chapels under it.
     if(!near){k.dome(0,25.4,31.4,13.2,10.6,tile);return}
     k.loft([oct(19,25.4,0,27.4),oct(12.6,28.8,0,25.6)],tile);const m=4;k.loft(Array.from({length:m+1},(_,i)=>oct(13.8*cos(i/m*1.36),31.4+10.6*sin(i/m*1.36),0,25.4-i*.6)),tile)
     k.cyl(0,23.4,41,43.4,1.2,rib);k.cone(0,23.4,43.4,45.4,1.1,rib)
     for(const e of [-2,-1,0,1,2])k.at(0,0,27.4,e*45,()=>k.at(0,0,18.6*cos(PI/8),0,()=>{wall(14,1,25);if(near){field(-4.6,.06,14,21.6,3);field(4.6,.06,14,21.6,3)}}))
     if(near)for(const e of [-1,0,1])k.at(0,0,25.4,e*45,()=>{const q=13.4*cos(PI/8);eye(0,28.2+.6,q,1.2);k.box(0,q+.3,30.9,31.7,10.6,1,white)})
   })
   for(const t of [45,135,225,315])k.at(0,0,D,t,()=>{
     k.cyl(0,27.4,0,24,near?7.4:7.8,white);k.cyl(0,27.4,24,33,6.4,white);if(!near)return;k.cyl(0,27.4,23.6,24.8,7.9,white);k.cyl(0,27.4,32.6,33.6,6.9,white);k.cone(0,27.4,33.6,38,6.8,tile)
     if(near)k.at(0,0,27.4,0,()=>k.ring(5,6.4,i=>{k.box(0,.05,26,31.4,2,.1,green);k.disc(0,30.2,.1,1,.2,deep);k.box(0,.1,25.6,30.2,1.6,.2,deep);k.cyl(1.7,.2,25,32,.3,rib)},{from:-80,to:80}))
   })
   // ---- Giotto's tower: 84.7 m, its windows grow with every storey
   k.at(-32.1,0,69.8,0,()=>{
     k.box(0,0,0,80,near?12:13.6,near?12:13.6,white);k.box(0,0,79.4,81.2,14.4,14.4,white);k.box(0,0,81.2,84.7,15.6,15.6,white);k.pyramid(0,0,84.6,.06,14.6,14.6,tile)
     for(const s of [-1,1])for(const t of [-1,1]){if(!near)continue;k.cyl(s*5.9,t*5.9,0,80,1.45,white);for(const y of [7.6,13.8,24.4,38.2,52,79])k.cyl(s*5.9,t*5.9,y-.5,y+.5,1.62,y%2?rose:rib)}
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       if(!near){k.box(0,6.05,56,72,5,.2,deep);return}
       for(const y of [7.6,13.8,24.4,38.2,52,78.6])k.box(0,6.2,y-.5,y+.4,9.4,.8,rib)
       for(let i=0;i<7;i++)k.disc((i-3)*1.35,4.6,6.05,.5,.16,i%2?rose:green);field(0,6.03,.8,3.4,9);field(0,6.03,5.9,7,9,.25,rose);for(let i=0;i<4;i++){field((i-1.5)*2.2,6.03,14.8,19,1.7,.3);k.box((i-1.5)*2.2,6.05,20.2,23.4,1.3,.3,deep)}
       for(const y of [26,39.8])for(const s of [-1,1]){field(s*2.35,6.03,y,y+11.4,4.2,.4,y<30?rose:green);slit(s*2.35,6.16,y+1.6,y+7.4,2.2,deep);k.cyl(s*2.35,6.3,y+1.4,y+7,.15,rib);k.gable(s*2.35,6.2,y+7.6,2.6,3,.3,rib);k.gable(s*2.35,6.36,y+7.9,1.5,1.7,.1,rose)}
       field(0,6.03,53.4,77.4,9,.6);slit(0,6.16,56.4,69.6,5,deep);for(const u of [-.84,.84])k.cyl(u,6.35,56,69,.2,rib);for(const u of [-1.67,0,1.67])k.gable(u,6.35,68.4,1.7,1.7,.2,rib);k.gable(0,6.24,70.6,5.6,6.6,.3,rib);k.gable(0,6.42,71,3.6,4.2,.1,rose);k.box(0,6.4,60.4,61,5,.3,rib)
       for(const s of [-1,1])for(let i=0;i<4;i++)k.box(s*3.65,6.14,55+i*4,58+i*4,.9,.1,i%2?rose:green)
       for(let i=0;i<13;i++){k.box((i-6)*1.12,7.3,80,81.2,.45,1,rib);if(i%2)k.box((i-6)*1.12,7.85,82,84,1,.1,green)}
     })
   })
   // ---- the baptistery, older than all of it
   const Bv=124,Br=17
   body(Br,Bv,0,21.4,white,{roof:lead});if(near)k.loft([oct(Br+.8,21.4,0,Bv),oct(2.2,33.4,0,Bv)],lead);else k.cyl(0,Bv,21.4,33.4,Br*.97,lead,{top:2});body(Br+.9,Bv,20.4,21.6,white)
   k.cyl(0,Bv,33,36.4,near?1:1.6,white);k.cyl(0,Bv,36.2,36.8,1.8,white);k.cone(0,Bv,36.8,39,1.7,lead);k.ball(0,39.4,Bv,.4,.4,.4,gold)
   k.box(0,Bv+17.8,0,13.4,10.6,6,white)
   for(let i=0;i<8;i++)k.at(0,0,Bv,45*i,()=>{const q=Br*cos(PI/8)
     if(!near)return
     k.box(0,q+.1,7.7,8.7,13,.5,white);k.box(0,q+.1,14.8,15.7,13,.5,white);k.box(0,q+.03,7,7.6,13,.12,green)
     for(const s of [-1,1])for(let y=0;y<14;y++)k.box(s*6,q+.05,.6+y*1.5,1.35+y*1.5,1.2,.25,green)
     for(const u of [-3.7,0,3.7]){field(u,q+.02,8.9,13,2.9,.3);k.disc(u,13,q+.1,1.55,.2,green);k.disc(u,13,q+.18,1.15,.2,white);k.box(u,q+.2,9.8,12.4,1,.2,deep);field(u,q+.02,16.2,19.8,2.9,.3);if(i!==4&&i!==2&&i!==6||u)field(u,q+.02,1,6.8,2.9,.3)}
     for(const u of [-1.85,1.85,-5.3,5.3])k.box(u,q+.1,0,14.8,.5,.4,green)
     // Ghiberti's doors look at the cathedral.
     if(i===4||i===2||i===6){k.box(0,q+.2,0,7,3.8,.5,white);k.box(0,q+.4,.3,6,2.7,.3,i===4?gold:'bronze #5f523a');for(let j=0;j<5;j++)for(const s of [-1,1])k.box(s*.62,q+.58,.6+j*1.06,1.5+j*1.06,1,.06,i===4?'gold #e0b650':'bronze #746546')}
   })
 }
}
