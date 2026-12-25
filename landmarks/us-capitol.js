// The Capitol on its hill: a dome of cast iron painted white over a middle of
// sandstone, two marble wings for the two houses, and Freedom on the top. Ahead is
// the east front with its three stairs; behind, the terraces fall to the Mall.
const stone='marble-white #ece7da|e5dfd0|f1ede2',white='painted-wood #f3f0e8',shade='marble-white #c6c0b2',deep='glass-tinted #2b3036',bronze='bronze #4b4f42',roof='lead #a9aca8',step='granite-grey #cfc9bc'
const {sin,cos,PI,sqrt}=Math
export default {
 id:'us-capitol',name:'United States Capitol',words:'capitol washington congress senate house of representatives dome',city:'Washington',country:'United States',
 at:[38.889813,-77.008951],heading:90,year:1866,sea:27,spare:12,foot:{p:[[-114,38],[114,38],[114,-36],[60,-40],[48,-54],[-48,-54],[-60,-40],[-114,-36]]},
 source:'Architect of the Capitol; Wikipedia, United States Capitol (751 ft 4 in long, 350 ft wide, 288 ft high from the ground of the east front to the top of the statue)',
 dims:[{what:'height to the top of Freedom',m:87.8,along:'y'},{what:'length',m:229,along:'u',from:20,to:21},{what:'width of the dome at its columns',m:41.1,along:'u',from:35,to:35.8}],
 view:{eye:[-96,1.7,176],look:[-4,32,0],lens:28,hour:9,near:[-19,1.7,72]},
 build(k){
   const near=k.level>0
   const win=(u,v,y,Y,w,look=deep)=>{k.box(u,v,y,Y,w,.1,look);k.disc(u,Y,v,w/2,.1,look)}
   const H=21.4 // the top of the cornice
   // A front l wide: a base with channels, pilasters, two rows of windows, a rail.
   const front=(l,n,o={})=>{
     k.box(0,.4,H-1.8,H,l+1.4,1,stone)
     if(!near)return
     const b=l/n
     k.box(0,.12,0,.9,l+.3,.4,stone);k.box(0,.12,5.8,6.5,l+.3,.4,stone);k.box(0,.12,H-3.4,H-2.8,l+.2,.3,stone);k.balustrade([-l/2,.3],[l/2,.3],H,stone,{high:1.5,every:.55})
     for(let i=0;i<=n;i++)if(!o.bare)k.box((i-n/2)*b,.12,6.5,H-3.2,1,.36,stone)
     for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b;k.box(u,.05,1.6,4.6,1.4,.1,deep);k.box(u,.05,8,12.2,1.6,.1,deep);k.box(u,.2,12.5,12.9,2.5,.5,stone);k.box(u,.05,14.4,16.8,1.4,.1,deep);k.box(u,.14,7.5,7.9,2.2,.3,stone)}
   }
   // A portico of n columns with stairs before it.
   const porch=(n,gap,v,gable,look=stone)=>{
     const l=(n-1)*gap+2
     k.box(0,v-3,near?16.9:6.5,H,l+1,7.6,look);k.box(0,v-3,0,6.4,l+1.6,8,look);if(gable){k.gable(0,v-3,H,l*.115,l+2,8,look);if(near){k.gable(0,v+1.02,H+.3,l*.09,l-3,.1,shade);for(const s of [-1,1])k.beam([s*(l/2+.9),H+.1,v+1],[0,H+l*.115+.15,v+1],.5,look,.6);for(let i=0;i<11;i++){const q=1-Math.abs(i-5)/5.6;k.ball((i-5)*l*.062,H+.45+q*l*.03,v+1.1,.42,q*l*.032+.2,.26,look)}}}
     if(near)for(let i=0;i<n;i++)k.column((i-(n-1)/2)*gap,v,6.4,16.9,.53,look,{order:'corinthian'})
     k.steps(0,v+4.6,0,l-1,near?10.6:10,near?14:3,6.4/(near?14:3),near?.72:3,step,{side:true});for(const s of [-1,1])k.box(s*(l/2+.8),v+4.5,0,near?6.4:5,2.4,10.6,look)
   }
   // ---- the middle, the two old wings with flat domes, the corridors, the new wings
   k.box(0,0,0,H,34,near?56:60,stone);k.box(0,-28,0,H,48,16,stone);for(const s of [-1,1]){
     k.box(s*32,0,0,H,33,38,stone);k.box(s*58,-2,0,H-1.4,24,18,stone);k.box(s*90,0,0,H,43,near?56:66,stone)
     if(near){k.cyl(s*32,0,H,H+3.4,8.2,stone);k.cyl(s*32,0,H+3.2,H+3.8,8.6,stone)}k.dome(s*32,0,H+(near?3.7:0),8,near?4.2:7.6,roof)
     if(near){k.cyl(s*32,0,H+7.6,H+10.4,1.5,stone);k.dome(s*32,0,H+10.4,1.5,1,roof);k.box(s*90,0,H,H+1.6,26,34,roof);k.gable(s*90,0,H+1.6,2,26,34,'glass-tinted #8d9aa0')}
     k.at(s*90,0,28,0,()=>{front(42.6,9);porch(8,3.35,5,true)});k.at(s*90,0,-28,180,()=>{front(42.6,9);if(near){k.box(0,3,16.9,H,36,6,stone);k.box(0,3,0,6.4,37,7,stone);for(let i=0;i<10;i++)k.column((i-4.5)*3.8,5.2,6.4,16.9,.53,stone,{order:'corinthian'})}else k.box(0,3,0,H,36,7,stone)})
     k.at(s*111.5,0,0,s*90,()=>{front(55.6,11);if(near){k.box(0,1,16.9,H,36,3.9,stone);k.box(0,1,0,6.4,36,4,stone);for(let i=0;i<10;i++)k.column((i-4.5)*3.8,2.2,6.4,16.9,.53,stone,{order:'corinthian'})}})
     for(const t of [0,180]){k.at(s*32,0,t?-19:19,t,()=>front(32.6,7));k.at(s*58,0,t?-11:7,t,()=>{if(near){for(let i=0;i<7;i++)k.column((i-3)*3,1.3,6.4,16.9,.5,stone,{order:'corinthian'});k.box(0,.6,16.9,20,22,3,stone);k.box(0,.6,0,6.4,22,3,stone);for(let i=0;i<6;i++)win((i-2.5)*3,.06,8,13,1.5)}})}
   }
   k.at(0,0,28,0,()=>{front(33.6,5);porch(8,3.35,6,true)});if(near)for(const s of [-1,1]){k.box(s*20.8,29.6,0,6.4,16,7,stone);k.box(s*20.8,29.6,16.9,H,16,7,stone);for(let i=0;i<4;i++)k.column(s*(15+i*3.6),32.4,6.4,16.9,.53,stone,{order:'corinthian'})}
   // The west side: a loggia of pairs of columns over the great terrace.
   k.at(0,0,-36,180,()=>{front(47.6,9);if(near){k.box(0,1.6,16.9,H,26,4,stone);k.box(0,1.6,0,6.4,26,4,stone);for(let i=0;i<10;i++)k.column((i-4.5)*2.7,2.8,6.4,16.9,.5,stone,{order:'corinthian'})}})
   k.box(0,-47,0,near?4.6:5,118,14,'marble-white #dcd6c8');if(near){k.at(0,0,-54,180,()=>{k.balustrade([-59,0],[59,0],4.6,stone,{high:1.1,every:.7});for(let i=0;i<30;i++)if(Math.abs(i-14.5)>4)k.box((i-14.5)*3.9,.06,1,3.4,1.5,.1,deep);k.steps(0,2.4,0,26,5,10,.46,.5,step,{side:true})})}
   // ---- the dome of iron, 1866
   k.box(0,0,H,H+4.4,31,31,stone)
   k.cyl(0,0,H+2,30.4,near?17.4:19,white,{top:near?16.8:18});k.cyl(0,0,29.6,30.8,18.9,white);k.cyl(0,0,30.8,43,14.4,near?shade:white)
   k.cyl(0,0,41.4,43.6,19.2,white);k.cyl(0,0,34.9,35.9,20.55,white,{hole:.86})
   k.cyl(0,0,43.4,52.6,14.9,white);k.cyl(0,0,52,53.2,16,white);k.cyl(0,0,53.2,56.6,14.4,white)
   const R=13.9,c=4.2,Q=R+c,rise=16.4,line=n=>Array.from({length:n+1},(_,i)=>{const y=rise*(i/n)*(1.16-.16*i/n);return [56.5+y,sqrt(Q*Q-y*y*.84)-c]})
   k.revolve(0,0,line(near?9:4),white);const T=56.5+rise
   k.cyl(0,0,T-.8,T+.6,5.4,white,{top:5});k.cyl(0,0,T+.6,T+6,near?2.2:3,near?shade:white);k.cyl(0,0,T+5.8,T+6.7,3.7,white);k.dome(0,0,T+6.6,3,2.4,white);k.cyl(0,0,T+8.6,87.8-5.9,1.2,bronze,{top:.95})
   if(near)k.figure(0,87.8-5.94,0,5.75,bronze,{left:[-.2,.45,.12],right:[.22,.42,.12]});else k.cone(0,0,81.8,87.8,.9,bronze)
   if(near){k.ball(0,87.55,0,.36,.25,.4,bronze)
     k.ring(36,17.7,i=>{k.cyl(0,0,30.8,31.6,.72,white,{top:.6});k.cyl(0,0,31.6,40,.5,white,{top:.42});k.cyl(0,0,40,41.2,.44,white,{top:.74});k.at(1.54,0,-.12,5,()=>{k.box(0,-3.2,31.6,39,1.2,.2,deep)})})
     k.cyl(0,0,34.9,35,17,white);k.ring(72,18.6,()=>k.box(0,0,43.5,44.7,.22,.22,white));k.cyl(0,0,44.6,44.9,18.8,white,{hole:.97})
     k.ring(36,14.9,i=>{k.box(0,.1,44,52,.7,.5,white);k.at(1.3,0,-.1,5,()=>win(0,.03,45.6,49.6,1.25))})
     k.ring(36,14.4,i=>{k.box(0,.2,53.4,56.4,.6,.7,white)})
     const l=line(9);k.ring(36,0,()=>{for(let i=0;i<9;i+=i<6?2:1){const j=Math.min(9,i<6?i+2:i+1);k.beam([0,l[i][0],l[i][1]+.02],[0,l[j][0],l[j][1]+.02],.55-.03*i,white,.3)}})
     k.ring(12,0,()=>{for(const [i,s] of [[1,1],[3,.8],[5,.62]]){const [y,r]=l[i];k.ball(0,y+.9*s,r-.15,.95*s,1.35*s,.55,white,{tilt:-12*i});k.ball(0,y+.9*s,r+.08,.6*s,1*s,.42,deep,{tilt:-12*i})}},{from:15,to:375})
     k.ring(12,2.9,()=>k.cyl(0,0,T+.6,T+5.8,.24,white));k.ring(20,4.9,()=>k.box(0,0,T+.6,T+1.6,.12,.12,white));for(let i=0;i<4;i++)k.lamp(.9*sin(i*PI/2),T+7.9+1.2,.9*cos(i*PI/2),.2)
   }
   // The flags over the two houses.
   for(const s of [-1,1]){if(!near)break;k.bar([s*90,H+1,20],[s*90,H+13,20],.09,white);k.box(s*90+1.9,20,H+10.4,H+12.8,3.6,.05,'ceramic-tile #a83a3a');k.box(s*90+.9,20,H+11.5,H+12.8,1.6,.08,'ceramic-tile #2f3f6b');for(const e of [0,1])k.box(s*90+1.9,20,H+10.8+e*.8,H+11.1+e*.8,3.6,.07,white)}
 }
}
