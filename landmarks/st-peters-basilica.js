// St Peter's: the wide front of Maderno with its giant order, behind it the Greek
// cross of Michelangelo under one attic, and over the tomb the tallest dome of the
// world: sixteen pairs of columns, sixteen ribs, a lantern, a ball, a cross.
const stone='travertine #dccfb4|d2c4a7|e3d7be|cabb9d',white='travertine #e6dbc4',shade='travertine #b7a88b',deep='limestone #2a251e',lead='lead #94a0a6',seam='lead #a9b3b6',glass='glass-tinted #2c3238',gold='gold #c99b3b'
const D=-38,F=103.2,{sin,cos,PI,sqrt}=Math // the middle of the dome, the front
export default {
 id:'st-peters-basilica',name:"St Peter's Basilica",words:'san pietro in vaticano saint peter vatican basilica papal church michelangelo dome cupola',city:'Vatican City',country:'Vatican City',
 at:[41.902164,12.453710],heading:89.5,year:1626,sea:33,foot:{p:[[-57.4,106],[-50,106],[-50,152],[50,152],[50,106],[57.4,106],[57.4,86],[36,86],[36,2],[66,-18],[72,-38],[66,-58],[36,-76],[20,-104],[-20,-104],[-36,-76],[-66,-58],[-72,-38],[-66,-18],[-36,2],[-36,86],[-57.4,86]]},
 source:"Fabbrica di San Pietro; Wikipedia, St. Peter's Basilica (136.6 m to the cross, front 114.7 m wide and 45.5 m high, outer length 220 m, transept 137 m inside)",
 dims:[{what:'height to the top of the cross',m:136.6,along:'y'},{what:'width of the front',m:114.7,along:'u',from:46.5,to:47},{what:'length',m:216.7,along:'v',from:.2,to:1}],
 view:{eye:[-62,1.7,300],look:[-14,54,0],lens:38,hour:10,near:[-16,1.7,137]},
 // What one walks on: across, along, how far each way, and how high.
 treads:[[0,F+2,56,5,2.4],...Array.from({length:8},(_,i)=>[0,F+4.6-i*.35,37,4-i*.35,.3*(i+1)])],
 build(k){
   const near=k.level>0
   const win=(u,v,y,Y,w,look=glass)=>{k.box(u,v,y,Y,w,.12,look);k.disc(u,Y,v,w/2,.12,look)}
   // ---- the Greek cross under one attic, three round arms, the long nave
   k.box(0,D,0,45,88,86,stone)
   for(const [u,v] of [[-46,D],[46,D],[0,D-43]])k.cyl(u,v,0,45,near?21.6:22.6,stone)
   k.box(0,45,0,45,64,86,stone);k.box(0,44,45,46,30,90,shade);k.gable(0,44,45.6,5,29,90,'pantile #a9825f')
   for(const t of [90,270])k.at(0,0,D,t,()=>k.gable(0,33,45,4.6,28,34,'pantile #a9825f'));k.gable(0,D-33,45,4.6,28,34,'pantile #a9825f')
   // ---- the great dome
   const R=24.6,c=14.2,Q=R+c,Y0=77.4,top=33.6,line=n=>Array.from({length:n+1},(_,i)=>{const y=top*sin(i/n*PI/2)**.92;return [Y0+y,sqrt(Q*Q-y*y)-c]})
   k.at(0,0,D,0,()=>{
     k.box(0,0,44,49,54,54,stone);k.cyl(0,0,45,54.4,29.4,stone);k.cyl(0,0,53.6,54.8,29.9,white)
     k.cyl(0,0,54,70,24.2,stone);k.cyl(0,0,68.4,70.4,25.4,white);k.cyl(0,0,70,77.4,24.9,stone);k.cyl(0,0,76.6,77.8,25.7,white)
     k.revolve(0,0,line(near?12:5),lead)
     const L=Y0+top;k.cyl(0,0,L-.6,L+1.4,6.1,stone,{top:5.7});k.cyl(0,0,L+1.4,L+12.6,near?3.3:4.6,near?shade:stone);k.cyl(0,0,L+12,L+13.4,5.2,white);k.cyl(0,0,L+13.4,L+15,4,stone);k.cyl(0,0,L+14.9,L+15.4,4.3,white)
     k.revolve(0,0,[[L+15.3,3.4],[L+17,2],[L+19,1.1],[L+20.2,.6]],lead);k.ball(0,L+21.2,0,1.25,1.25,1.25,gold);k.box(0,0,L+22.3,136.6,.28,.28,gold);k.box(0,0,L+23.9,L+24.2,.28,1.8,gold)
     if(!near){k.ring(8,26.4,()=>k.box(0,0,54,69.6,3,4,stone));return}
     const l=line(12)
     // Sixteen ribs, three rows of eyes between them.
     k.ring(16,0,()=>{for(let i=0;i<12;i++)k.beam([0,l[i][0],l[i][1]+.1],[0,l[i+1][0],l[i+1][1]+.1],2-i*.09,seam,.7)})
     k.ring(16,0,i=>{for(const [j,s] of [[2,1],[5,.8],[8,.55]]){const [y,r]=l[j];k.box(0,r+.15,y-.9*s,y+1.1*s,1.9*s,1.6*s,white);k.box(0,r+.98,y-.55*s,y+.75*s,1.05*s,.1,deep);k.gable(0,r+.15,y+1.1*s,.7*s,2.2*s,1.8*s,white)}},{from:11.25,to:371.25})
     // Sixteen buttresses, each with two columns before it, and windows between.
     k.ring(16,24.2,i=>{
       k.box(0,1.2,54.6,68.4,2.6,2.8,stone);for(const e of [-1.05,1.05])k.column(e,3.2,54.7,67.4,.72,white,{order:'corinthian'})
       k.box(0,1.9,67.4,69.6,4.4,4.6,white);k.box(0,2,69.6,70.2,4.8,5,white);k.box(0,.95,70.2,76.6,2.8,.9,white)
     })
     k.ring(16,24.2,i=>{k.box(0,.12,56.8,64.8,4,.3,white);k.box(0,.3,57.4,64.2,2.8,.2,glass);if(i%2)k.gable(0,.35,64.8,1.5,4.8,.9,white);else k.disc(0,64.9,.35,2.3,.9,white,{high:.62});k.box(0,.75,71.4,75.4,4.4,.16,shade);k.ball(0,75.2,.8,1.7,.35,.3,white)},{from:11.25,to:371.25})
     k.ring(16,4.3,()=>{k.cyl(-.42,0,L+1.4,L+12,.3,white);k.cyl(.42,0,L+1.4,L+12,.3,white);k.box(0,.1,L+13.4,L+15.8,.5,.7,white);k.cyl(0,.2,L+15.4,L+17.4,.3,white,{top:.06})})
     k.ring(24,6,()=>k.box(0,0,L+1.4,L+2.4,.12,.12,'cast-iron'))
   })
   // ---- the two lesser domes
   for(const s of [-1,1])k.at(s*28.4,0,D+30,0,()=>{
     k.cyl(0,0,45,49,11,stone);k.cyl(0,0,49,near?58.6:62,near?7.6:8.8,stone);k.dome(0,0,62,8.4,9.6,lead)
     if(!near){k.cyl(0,0,71,78,1.4,stone);return}
     k.cyl(0,0,58,59.6,9.8,white);k.cyl(0,0,59.6,62,8.6,stone)
     k.cyl(0,0,71,75.4,1.4,stone);k.cyl(0,0,75.2,75.8,2,white);k.dome(0,0,75.8,1.5,2.4,lead);k.cyl(0,0,78,80,.12,gold)
     {k.ring(8,8.6,()=>{for(const e of [-.8,.8])k.cyl(e,.2,49,58,.45,white);k.box(0,-.6,49,58,1.6,1.4,stone);const l=i=>[0,62+9.6*sin(i*.33),8.5*cos(i*.33)-8.6];for(let i=0;i<4;i++)k.beam(l(i),l(i+1),.7,seam,.3)})
       k.ring(8,7.6,()=>{win(0,.05,50,55,2.6,deep)},{from:22.5,to:382.5})}
   })
   // ---- walls: giant pilasters, niches between, a heavy cornice, the attic
   const wall=(l,n)=>{
     const b=l/n
     k.box(0,.95,31.6,33.4,l+1.4,1.9,white)
     if(!near)return
     k.box(0,.5,0,3.4,l+.6,1,stone);k.box(0,.35,29.4,31.6,l+.3,.7,white);k.box(0,.5,43.6,45.2,l+.6,1,white)
     for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b
       k.box(u-b*.36,.35,3.4,26.6,b*.2,.8,white);k.box(u-b*.36,.5,26.6,29.4,b*.25,1.1,white);k.box(u-b*.36,.35,33.4,43.6,b*.2,.8,white)
       k.box(u+b*.12,.12,17,22.4,b*.32,.3,white);k.box(u+b*.12,.24,17.6,21.8,b*.2,.2,glass);k.gable(u+b*.12,.4,22.4,1.3,b*.4,.9,white);win(u+b*.12,.1,6.4,11.6,b*.19,shade);k.box(u+b*.12,.4,5.4,6.2,b*.34,.8,white)
       k.box(u+b*.12,.1,36,41,b*.3,.3,white);k.box(u+b*.12,.22,36.7,40.3,b*.19,.2,glass)}
   }
   for(const s of [-1,1]){
     k.at(s*32,0,45,s*90,()=>wall(86,8))
     for(const e of [-1,1])k.at(s*44,0,D+e*32,s*90,()=>wall(20,2))
     k.at(s*34,0,D-43,180,()=>wall(22,2));k.at(s*38,0,D+43,0,()=>wall(11,1))
   }
   // The three round ends, five bays each.
   for(const [u,v,t] of [[46,D,90],[-46,D,270],[0,D-43,180]])k.at(u,0,v,t,()=>{
     if(near)k.ring(7,21.4,i=>wall(8.6,1),{from:-78,to:78});else k.cyl(0,0,31.6,33.4,23.6,white)
   })
   // ---- the front, 114.7 m wide
   k.box(0,F-9,near?31.4:2,46.4,114.2,16,stone);if(near)k.box(0,F-14,0,31.6,113,5,shade)
   k.box(0,F-8,31.4,33.8,115,17,stone);k.box(0,F-8,33.8,35,116.4,18.6,white);k.box(0,F-8.6,46.2,47.2,116,17.4,white)
   k.box(0,F-1+3,0,2.4,112,10,stone);k.steps(0,F+4.6,0,74,8,near?8:3,near?.3:.8,near?.7:2,white,{side:true})
   // Across: [place, half width of its bay].
   const giant=(u,round)=>{const v=F-.2
     if(!near){k.box(u,v+.4,2.4,31.4,3,round?3.2:1.8,white);return}
     k.box(u,v+(round?1.2:.2),2.4,4.6,3.8,round?3.6:1.8,white)
     if(round&&near)k.column(u,v+1.3,4.4,31.4,1.38,white,{order:'corinthian'});else{k.box(u,v+.3,4.6,28.4,2.7,round?2.8:1.5,white);k.box(u,v+.4,28.4,31.4,3.3,round?3.2:2,white)}}
   for(const s of [-1,1]){giant(s*5.4,1);giant(s*13.2,1);giant(s*21.4,1);giant(s*30,1);giant(s*39,0);giant(s*44.4,0);giant(s*55.4,0)}
   // The middle steps ahead under its pediment.
   k.box(0,F+1.1,31.4,33.8,31,3.4,stone);k.box(0,F+1.5,33.8,35,32.6,4.4,white);k.gable(0,F+.8,35,6.6,32.4,3.8,white);if(near)k.gable(0,F+2.75,35.4,5.1,26,.1,shade)
   if(near)k.word(0,32.65,F+2.86,29,1.4,.12,'IN HONOREM PRINCIPIS APOST PAVLVS V','limestone #4a4030')
   if(near){
     for(const s of [-1,1])k.beam([s*16.4,34.9,F+2.8],[0,41.9,F+2.8],.8,white,.7);k.ball(0,38,F+2.9,1.6,1.8,.4,white)
     // Behind the columns: five ways in, a loggia over each, square windows between.
     const back=F-2.6,bay=(u,w,door,loggia)=>{
       k.box(u,back-.6,2.4,31.4,w,1.6,stone);k.box(u,back+.26,2.4,door,w*.52,.2,deep);k.box(u,back+.35,door,door+.8,w*.66,.6,white);for(const e of [-1,1])k.cyl(u+e*w*.29,back+.5,2.4,door,.42,white)
       win(u,back+.24,18.4,23.4,w*.34,loggia?glass:shade);if(loggia)k.box(u,back+.3,18.4,23,w*.12,.2,'glass-tinted #3a4148')
       k.balustrade([u-w*.33,back+1],[u+w*.33,back+1],17.2,white,{high:1.5,every:.5});k.box(u,back+.7,16.2,17.2,w*.7,1.2,white)
       if(loggia)k.disc(u,25.6,back+.4,w*.3,.8,white,{high:.45});else k.gable(u,back+.4,25.6,1.4,w*.62,.8,white)
       for(const e of [-1,1])k.box(u+e*w*.25,back+.4,18.2,25.6,.6,.6,white);k.box(u,back+.4,25.2,25.8,w*.6,.8,white);k.box(u,back+.24,13.2,15.4,w*.42,.16,shade)
     }
     bay(0,8.4,12.4,1);for(const s of [-1,1]){bay(s*9.3,5.4,9.4,0);bay(s*17.3,6,11.4,1);bay(s*25.7,6.4,9.4,0);bay(s*34.5,6.8,11.4,1);bay(s*41.7,3.2,7,0)
       // Under the clocks one drives through.
       k.box(s*50,F-1.6,14,31.4,9,3,stone);k.arch(s*50,F-.1,2.4,9.6,15.4,9,6.4,3,stone,{n:5,trim:white,out:.4});k.box(s*50,F+.05,18.4,25.6,4.6,.3,white);win(s*50,F+.2,19,23,3.4,glass);k.gable(s*50,F+.2,26.6,1.6,6,.9,white)
       k.box(s*50,F-12,2.4,15,9,.4,deep)}
     k.box(0,F-13,2.4,31.4,88,1,deep)
     // The attic with its windows, the rail, Christ and the apostles, two clocks.
     for(const s of [-1,1])for(const u of [21.4,30,39,44.4,55.4])k.box(s*u,F-.8,35,46.2,2.5,.9,white)
     for(const u of [-50,-34.5,-25.7,-17.3,17.3,25.7,34.5,50]){k.box(u,F-.9,38,43.2,3.9,.5,white);k.box(u,F-.62,38.7,42.4,2.6,.2,glass);k.box(u,F-.7,43.4,43.9,4.4,.8,white)}
     for(const s of [-1,1])for(const u of [0,9.3])if(u||s>0)k.box(s*u,F-.9,42.4,45,2.4,.4,shade)
     k.balustrade([-43,F-1],[43,F-1],47.2,white,{high:1.6,every:.7})
     for(let i=-6;i<=6;i++){const u=i*6.9;k.box(u,F-1.4,47.2,49,1.7,1.7,white);const h=i?5.4:5.9,a=k.random()
       k.cyl(u,F-1.4,49,49+h*.52,.78,white,{top:.55});k.cyl(u,F-1.4,49+h*.5,49+h*.82,.55,white,{top:.68});k.ball(u,49+h*.92,F-1.4,.36,.44,.4,white);k.limb([u+(a<.5?.6:-.6),49+h*.76,F-1.3],[u+(a<.5?1.2:-1.2),49+h*(.5+a*.4),F-.8],.2,white)
       if(i%3===0){k.box(u,F-1.9,49,49+h+1.6,.2,.2,white);k.box(u,F-1.9,49+h+.4,49+h+.65,1.7,.2,white)}}
     for(const s of [-1,1])k.at(s*50,0,F-1.4,0,()=>{k.box(0,0,47.2,48.6,9.4,2.4,white);k.box(0,0,48.6,54.4,5.2,1.8,stone);k.disc(0,51.8,.95,2.15,.3,white);k.disc(0,51.8,1.12,1.75,.1,'porcelain #e9e4d6');k.disc(0,51.8,1.16,1.8,.12,gold,{hole:.9});k.bar([0,51.8,1.2],[.5,52.8,1.2],.08,'cast-iron');k.bar([0,51.8,1.2],[-1.2,51.4,1.2],.06,'cast-iron')
       k.disc(0,54.4,0,2.6,1.8,white,{high:.5});k.ball(0,56.4,0,.9,1,.7,white);for(const e of [-1,1]){k.wedge(e*3.5,0,48.6,52.4,1.8,1.8,white,{turn:e*90});k.ball(e*3.3,51.6,.6,.7,1.3,.7,white)}})
   }
 }
}
