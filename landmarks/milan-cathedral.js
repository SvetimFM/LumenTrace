// The Duomo of Milan: marble from Candoglia that turns rose in the evening, a front
// like a mountain, terraces that one can walk on, a forest of spires each with a
// saint on it, and the Madonnina in gold on the highest.
const stone='marble-white #e6dbcd|ddd0c1|ede4d8|d8c9ba',white='marble-white #efe6da',rose='marble-white #d9c0b0',shade='marble-white #b8a798',deep='limestone #2c2829',glass='glass-tinted #313947',gold='gold #d9a93c',bronze='bronze #57503c'
const X=-27,{sin,cos,PI,abs}=Math // the crossing
export default {
 id:'milan-cathedral',name:'Milan Cathedral',words:'duomo di milano madonnina piazza del duomo gothic',city:'Milan',country:'Italy',
 at:[45.464186,9.191612],heading:270.5,year:1386,sea:120,foot:{p:[[-34,78],[34,78],[34,-8],[45,-8],[45,-46],[30,-46],[27,-62],[10,-78],[-10,-78],[-27,-62],[-30,-46],[-45,-46],[-45,-8],[-34,-8]]},
 source:'Veneranda Fabbrica del Duomo di Milano; Wikipedia, Milan Cathedral (108.5 m to the Madonnina, 158.6 m long, 92 m wide, front 67.9 m wide and 56.5 m high)',
 dims:[{what:'height with the Madonnina',m:108.5,along:'y'},{what:'length',m:158.6,along:'v',from:.2,to:1},{what:'width of the transept',m:92,along:'u',from:8,to:20}],
 view:{eye:[-58,1.7,176],look:[-2,37,0],lens:26,hour:18,near:[-9,1.7,103]},
 build(k){
   const near=k.level>0
   const slit=(u,v,y,Y,w,look=glass)=>{k.box(u,v,y,Y,w,.1,look);k.gable(u,v,Y,w*.95,w,.1,look)}
   // A spire: a shaft, four little gables, a needle, a saint.
   const spire=(u,v,y,h,w,o={})=>{
     if(!near){k.pyramid(u,v,y,h,w*1.2,w*1.2,stone);return}
     const m=y+h*.42;k.box(u,v,y,m,w,w,stone);if(!o.thin){k.box(u,v,m-h*.03,m,w*1.35,w*1.35,white);k.gable(u,v,m-h*.14,h*.12,w*1.1,w*1.12,white);k.gable(u,v,m-h*.14,h*.12,w*1.1,w*1.12,white,{turn:90})}
     k.pyramid(u,v,m,h*.48,w*.8,w*.8,stone);k.cyl(u,v,y+h*.84,y+h*.86,w*.24,white);k.cyl(u,v,y+h*.86,y+h*.965,w*.17,white,{top:w*.12});k.ball(u,y+h*.982,v,w*.09,h*.018,w*.09,white)
   }
   // ---- the five aisles, each a step lower, with floors of marble on them
   k.box(0,24,0,30,57,near?104:106,stone);k.box(0,24,30,38,39,104,stone);k.box(0,24,38,46.4,19.4,104,stone);k.gable(0,24,46.4,3,19.4,104,white)
   k.box(0,X,0,37,near?80:90,36,stone);k.box(0,X,37,46.4,78,19.4,stone);k.gable(0,X,46.4,3,19.4,78,white,{turn:90});k.box(0,-52,0,37,46,24,stone);k.box(0,-52,37,46.4,19.4,26,stone)
   for(const s of [-1,1])k.cyl(s*39,X,0,37,near?7:7.4,stone)
   k.cyl(0,-62,0,46.4,9.8,stone);k.cyl(0,-62,0,30,near?14.6:16,stone)
   // ---- the tower over the crossing, with its flying ribs, and the Madonnina
   k.at(0,0,X,0,()=>{
     k.cyl(0,0,45,63,near?9.4:11,stone);k.cyl(0,0,62,64.6,11,white);k.cyl(0,0,64.6,68,8.6,stone,{top:4.4});k.box(0,0,66,82,near?2.3:4.4,near?2.3:4.4,stone);k.cyl(0,0,80.6,81.6,3.3,white)
     k.cone(0,0,82,101.5,1.75,stone);k.cyl(0,0,100.6,104.4,.55,white,{top:.75});k.cyl(0,0,104.3,107,.62,gold,{top:.36});k.ball(0,107.4,0,.34,.46,.36,gold)
     if(!near){k.cyl(0,0,106,108.5,.4,gold);return}
     k.limb([-.4,106.7,0],[-.85,106.3,.5],.14,gold);k.limb([.4,106.7,0],[.8,106.2,.45],.14,gold);k.bar([.95,104.4,.4],[.95,108.5,.4],.04,gold);k.ring(12,0,(i,a)=>k.ball(.55*sin(a*PI/180),107.95,.0,.05,.05,.05,gold))
     k.ring(8,9.5,i=>{slit(0,.03,48.6,58,3.6);k.box(0,.1,48.6,60,.22,.2,white);k.gable(0,.1,58.4,5.4,5.4,.7,white)});k.ring(8,10,i=>{k.box(0,0,46,64,1.5,2,stone);spire(0,0,64,14.5,1.35);const p=t=>[0,66.5+11.5*t*t,-8.6*t];for(let j=0;j<4;j++)k.beam(p(j/4),p((j+1)/4),.45,stone,.9)},{from:22.5,to:382.5})
     k.ring(8,2.5,()=>{k.cyl(0,0,68,80.6,.24,white);k.cone(0,.2,81.6,86.4,.36,white)});for(const y of [71,74,77])k.cyl(0,0,y,y+.35,2.7,white,{hole:.8})
   })
   // ---- rows of buttresses with spires and arches from one to the next
   const side=(n,from,to,wide,o={})=>{
     const l=(to-from)/n
     for(let i=0;i<=n;i++){const v=from+l*i
       k.box(wide+.9,v,0,31.5,3.4,1.7,stone);spire(wide+1.4,v,31.5,o.low?17:20,1.45)
       if(near&&!o.low){spire(19.4,v,38,17,1.15);spire(9.7,v,46.4,15.6,1.1);for(const [a,b,c,d] of [[wide,33.6,19.6,38.6],[19,40.6,9.8,46.2]]){k.beam([a,b,v],[(a+c)/2,(b+d)/2-.9,v],.5,stone,.8);k.beam([(a+c)/2,(b+d)/2-.9,v],[c,d,v],.5,stone,.8);k.beam([a,b+1.9,v],[c,d+1.2,v],.4,white,.4)}}
       if(near&&i<n)k.at(wide,0,v+l/2,90,()=>{
         slit(0,.06,5.6,20.4,l*.42);for(const u of [-.13,0,.13])k.box(u*l*.8,.14,5.6,21,.2,.16,white);k.disc(0,21.6,.14,l*.13,.16,white,{hole:.7});k.gable(0,.2,23.6,4,l*.62,.5,white);k.gable(0,.5,23.8,2.6,l*.4,.1,shade)
         k.box(0,.3,0,2.6,l,.7,rose);for(const y of [3.4,4.2])k.box(0,.2,y,y+.24,l,.4,white)
         // The lace along the edge of the terraces.
         for(let j=0;j<4;j++)k.gable((j-1.5)*l/4,.1,31.4,1.7,l/4,.2,white);k.box(0,.1,29.6,31.4,l,.4,white)
         k.at(0,0,wide*-1+19.5,0,()=>{for(let j=0;j<3;j++)k.gable((j-1)*l/3,.05,38,1.4,l/3,.18,white);k.box(0,.05,34,36.4,l*.2,.1,glass)});k.at(0,0,-wide+9.7,0,()=>{for(let j=0;j<3;j++)k.gable((j-1)*l/3,.05,46.4,1.5,l/3,.18,white);k.box(0,.05,41,44,l*.2,.1,glass)})
       })}
   }
   k.mirror(s=>{
     side(near?8:2,-5,70,28.6)
     side(near?2:1,-62,-47,23,{low:true});
     // The arm of the transept with its little apse.
     k.at(0,0,X,90,()=>{for(const u of near?[-17.6,-9.4,9.4,17.6]:[-17.6,17.6]){k.box(u,40.6,0,abs(u)>12?31.5:44,1.8,3,stone);spire(u,41,abs(u)>12?31.5:44,20,1.5)}
       if(!near)return;for(const u of [-13.5,13.5]){slit(u,40.1,5.6,20.4,3.4);k.gable(u,40.2,23.6,4,5,.5,white);k.box(u,40.1,29.6,31.4,8,.4,white)}
       for(let i=0;i<4;i++)k.gable((i-1.5)*4.6,39.1,46.4,2.6+(i%3?2:0),4.6,.4,white);k.box(0,39.05,38,45,4,.2,glass)
       k.at(0,0,39,0,()=>{for(const a of [-52,0,52])k.at(7*sin(a*PI/180),0,7*cos(a*PI/180),a,()=>{slit(0,.05,6,24,2.2);k.gable(0,.2,26,4,4,.4,white)});for(const a of [-26,26])k.at(7*sin(a*PI/180),0,7*cos(a*PI/180),a,()=>{k.box(0,0,0,36,1.2,1.4,stone);spire(0,0,37,13,1.1,{thin:1})})})})
   })
   // ---- the apse with the three greatest windows
   k.at(0,0,-62,180,()=>{for(const a of [-60,0,60])k.at(14.4*sin(a*PI/180),0,14.4*cos(a*PI/180),a,()=>{if(!near)return;slit(0,.1,5,22,7.4);for(let i=0;i<5;i++)k.box((i-2)*1.25,.2,5,22.6,.22,.2,white);k.disc(0,22.8,.22,2.4,.2,white,{hole:.85});k.disc(0,22.8,.22,1.1,.2,white,{hole:.7});k.gable(0,.3,26.4,5,9.4,.5,white);k.box(0,.2,29.4,30.4,14,.6,white)})
     for(const a of [-90,-30,30,90])k.at(15.6*sin(a*PI/180),0,15.6*cos(a*PI/180),a,()=>{k.box(0,0,0,31.5,1.7,3.2,stone);spire(0,.4,31.5,20,1.45);if(near)k.beam([0,33,-1],[0,44,-7.4],.5,stone,1)})})
   // ---- the front: six piers, five doors, a gable cut in steps
   k.at(0,0,76.4,0,()=>{
     const steps=[[0,20,near?46:50],[-15.4,11,37],[15.4,11,37],[-26.8,12,28],[26.8,12,28]]
     for(const [u,w,h] of steps)k.box(u,-1.4,0,h,w,4,stone)
     const piers=[[33,33,21],[21,41,18],[10,49.5,17]]
     for(const s of [-1,1])for(const [u,h,e] of piers){
       k.box(s*u,.5,0,h,2.8,4,stone);spire(s*u,.6,h-6,e,2)
       if(!near)continue
       for(const m of [-.8,.8]){k.box(s*u+m,2.55,9,h-7,.4,.4,white);spire(s*u+m*1.3,1.9,h-7.6,8,.6,{thin:1})}
       k.box(s*u,1.2,0,3.6,4,3.4,rose);for(const y of [3.6,9,16,24])if(y<h-8){k.box(s*u,1.1,y,y+.5,3.7,3.4,white);k.gable(s*u,2.7,y+.5,1.6,1.8,.4,white);k.box(s*u,2.6,y-4.4<4?4.4:y-4.2,y-4.4<4?7.4:y-1,.7,.6,white)}
     }
     // The slopes of its outline, with lace and small spires along them.
     if(near)for(const s of [-1,1])for(const [a,A,b,B] of [[1,56.5-3,9,49.4],[11,44.6,20,40.2],[22,34.6,32,30]]){k.beam([s*a,A-.6,.2],[s*b,B-.6,.2],1.1,white,1);const n=5;for(let i=0;i<n;i++){const t=(i+.5)/n;k.cone(s*(a+(b-a)*t),.2,A+(B-A)*t,A+(B-A)*t+2.9,.34,stone)}}
     k.gable(0,-1.4,near?46:50,near?8:6.5,19.6,3,stone);for(const s of [-1,1]){k.gable(s*15.4,-1.4,36.8,6,11,3,stone);k.gable(s*26.8,-1.4,28,5,11.6,3,stone)}
     k.box(0,.2,50,54.6,1.6,1.6,white);k.pyramid(0,.2,54.4,2.1,1.2,1.2,white)
     if(!near)return
     for(const [u,w,h] of [[0,5.4,9.6],[-15.4,3.9,7],[15.4,3.9,7],[-27,3.7,6.4],[27,3.7,6.4]]){
       k.box(u,.9,0,h+1.6,w+2.6,.7,rose);k.box(u,1.3,.6,h,w,.2,bronze);for(let i=0;i<4;i++)for(const s of [-1,1])k.box(u+s*w*.24,1.42,1.1+i*h*.22,.9+(i+1)*h*.22,w*.36,.08,'bronze #746a50');k.box(u,1.5,h+.9,h+1.7,w+3.4,1.5,white);u?k.gable(u,1.5,h+1.7,1.7,w+3.4,1.4,white):k.disc(u,h+1.7,1.5,(w+3.4)/2,1.4,white,{high:.5})
       for(const s of [-1,1])k.box(u+s*(w/2+.8),1.4,.6,h+1,.8,.6,white)
       // A window with a frame of the sixteenth century, one of the Gothic over it.
       k.box(u,.8,h+4.6,h+10,w*.8,.3,white);k.box(u,.92,h+5,h+9.4,w*.5,.2,glass);k.gable(u,.9,h+10,1.4,w*.95,.6,white)
       if(u)slit(u,.65,abs(u)<20?23:18.6,abs(u)<20?31:24,w*.7)
     }
     slit(0,.65,25,38,6.6);for(let i=0;i<5;i++)k.box((i-2)*1.1,.75,25,39,.22,.2,white);k.disc(0,39.4,.75,2,.2,white,{hole:.84});k.gable(0,.9,41,5,9.4,.5,white);k.box(0,1.4,23.4,24.4,8.4,1.6,white)
     for(let i=0;i<46;i++)if(abs(i-22.5)%6>.6)k.box((i-22.5)*1.45,.66,12+(i%3)*.4,13.4+(i%3)*.4,.5,.12,white)
   })
   for(let i=0;i<(near?4:1);i++)k.box(0,76.5+.8*(3-i)*.7-.4,i*.32,i*.32+.32,70+(3-i)*1.6,5+(3-i)*.8,'granite-grey #c9c0b6')
   k.box(0,-3,0,1,60,near?151:152,rose);for(const s of [-1,1])k.box(s*30,X,0,1.2,26,38,rose)
 }
}
