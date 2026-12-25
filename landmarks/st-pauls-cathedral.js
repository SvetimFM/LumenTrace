// St Paul's of Wren. Two storeys of paired pilasters all around, a portico of two
// storeys between two clock towers, and over the crossing a drum with 32 columns
// that carries the calmest dome of all, with a lantern of stone and a gold cross.
const stone='limestone #dcd6c8|d3ccbc|e0dacd|cbc4b4',white='limestone #e0dacd',shade='limestone #b5ae9f',deep='limestone #24221f',glass='glass-tinted #2b3138',lead='lead #8f979a',seam='lead #7a8387',gold='gold #d2a23a'
const Z=-8,W=18.5,A=3.6 // the crossing, half the nave, the floor over the street
export default {
 id:'st-pauls-cathedral',name:"St Paul's Cathedral",words:'saint pauls st paul cathedral london wren dome whispering gallery',city:'London',country:'United Kingdom',
 at:[51.513789,-.098441],heading:273.1,year:1710,sea:17,foot:{p:[[-29,79],[29,79],[29,50],[20,50],[20,12],[38,12],[38,-28],[20,-28],[20,-68],[8,-79],[-8,-79],[-20,-68],[-20,-28],[-38,-28],[-38,12],[-20,12],[-20,50],[-29,50]]},
 source:"Chapter of St Paul's; Wikipedia, St Paul's Cathedral (365 ft high, 518 ft long with its steps, 246 ft across the transepts, towers of 221 ft, outer dome 112 ft)",
 dims:[{what:'height',m:111.3,along:'y'},{what:'length',m:158,along:'v'},{what:'width of the transepts',m:75,along:'u'},{what:'width of the dome',m:34.1,along:'u',from:68,to:80}],
 view:{eye:[-30,1.7,150],look:[0,50,0],lens:24,hour:17,near:[4,1.7,84]},
 // What one walks on: across, along, how far each way, and how high.
 treads:Array.from({length:12},(_,i)=>[0,70.5-i*.31,29,8.5-i*.31,A*(i+1)/12]),
 build(k){
   const near=k.level>0
   // A round disc over a box is a window with a round head.
   const win=(u,v,y,Y,w,look)=>{k.box(u,v,y,Y,w,.1,look);k.disc(u,Y,v,w/2,.1,look)}
   // ---- nave, choir, transepts, the towers' block
   k.box(0,5,0,30.6,2*W-1,near?96:100,stone);k.box(0,-49,0,30.6,2*W-1,40,stone);k.cyl(0,-68.6,0,near?17:28,near?8.6:9.6,stone);if(near)k.cyl(0,-68.6,17,29.5,8.2,stone)
   k.box(0,Z,0,30.6,64,33,stone);k.box(0,56.5,A,33,near?35:55,17,stone);k.box(0,57,0,A,56,22,stone)
   for(const s of [-1,1]){
     k.box(s*21.4,56.5,0,33,12.6,14,stone)
     // The ends of the transepts: a pediment, and a round porch of six columns.
     k.gable(s*28,Z,30.6,5.4,17,8.6,white,{turn:90})
     k.cyl(s*32,Z,0,2.6,5.5,stone);k.cyl(s*32,Z,12.6,14.4,4.9,white)
     k.box(s*(37.5-1.8),Z,0,near?.5:4,3.6,9,stone)
     if(near)for(let i=0;i<6;i++){const a=(i-2.5)*33*Math.PI/180;k.column(s*(32+4.3*Math.cos(a)),Z+4.3*Math.sin(a),2.6,12.6,.5,white,{order:'corinthian'})}
     k.cyl(s*32,Z,14.4,17,4.6,lead,{top:2})
   }
   // The roofs lie low behind the parapet.
   k.gable(0,20,30.6,3.4,17,62,lead);k.gable(0,-46,30.6,3.4,17,40,lead)
   // ---- the dome
   const drum=y=>k.at(0,0,Z,0,y)
   drum(()=>{
     k.box(0,0,30,34.5,40,38,stone);k.cyl(0,0,34,41.6,21.3,stone,{top:21});k.cyl(0,0,41.2,41.8,21.8,white)
     k.cyl(0,0,41.8,54,16.6,near?shade:stone);k.cyl(0,0,52.6,54.4,21.1,white);k.cyl(0,0,54.4,55.6,20.6,white,{hole:.94})
     k.cyl(0,0,54,64.2,17,stone);k.cyl(0,0,63.4,64.3,17.6,white);k.ball(0,64.2,0,17.05,20.6,17.05,lead)
     k.cyl(0,0,82.6,85.2,4.6,stone,{top:4.2});k.cyl(0,0,85.2,85.7,4.9,white)
     k.cyl(0,0,85.6,95.6,2.5,stone);k.cyl(0,0,94.6,95.5,3.5,white);k.cyl(0,0,95.5,99,2.2,stone);k.cyl(0,0,99,99.6,2.7,white);k.dome(0,0,99.6,2.2,3.6,lead)
     k.cyl(0,0,103,105.2,.5,gold,{top:.35});k.ball(0,106,0,.95,.95,.95,gold);k.box(0,0,106.8,111.3,.32,.32,gold);k.box(0,0,109.2,109.6,2.7,.32,gold,{turn:90})
     if(!near){k.ring(8,19.2,()=>k.cyl(0,0,41.8,52.6,1.3,white));return}
     // 32 columns; every fourth gap is a wall with a niche and holds the thrust.
     k.ring(32,19.6,i=>{k.cyl(0,0,41.8,42.6,.95,white,{top:.72});k.cyl(0,0,42.6,51.2,.68,white,{top:.58});k.cyl(0,0,51.2,52.3,.6,white,{top:.95});k.box(0,0,52.2,52.7,1.7,1.7,white)
       k.box(0,-1.6,41.8,52.6,.8,2.6,stone)})
     k.ring(32,18.4,i=>{if(i%4===0){k.box(0,.3,41.8,52.6,3,2,stone);win(0,1.33,43.4,48.6,1.4,shade)}
       else{win(0,-1.72,43.4,48.4,1.7,glass);k.box(0,-1.7,49.8,50.3,2.4,.3,white)}},{from:5.6,to:365.6})
     k.ring(64,21,()=>k.box(0,0,41.9,42.6,.3,.3,white));k.ring(72,20.55,()=>k.box(0,0,54.4,55.4,.24,.24,white));k.cyl(0,0,55.45,55.75,20.85,white,{hole:.95})
     k.ring(32,17.05,i=>{k.box(0,0,55,63.4,.75,.4,white);k.box(1.68,.04,58,61.4,1.5,.12,i%2?glass:shade)});k.cyl(0,0,55.6,56.4,17.4,white)
     // Ribs of the lead, each as wide as a man is tall.
     k.ring(32,0,()=>{for(let j=0;j<6;j++){const p=j=>{const t=j/6*1.33;return [0,64.2+20.6*Math.sin(t),17.1*Math.cos(t)]};k.bar(p(j),p(j+1),.24-.02*j,lead)}})
     for(const t of [.25,.55,.85])k.cyl(0,0,64.2+20.6*Math.sin(t)-.04,64.2+20.6*Math.sin(t)+.05,17.12*Math.cos(t),seam)
     k.ring(20,4.6,()=>k.box(0,0,85.7,86.8,.08,.08,gold));k.cyl(0,0,86.75,86.9,4.7,gold,{hole:.95})
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(const s of [-1,1])k.column(s*1.35,3,86,94.6,.36,white,{order:'corinthian'});win(0,2.5,87,91.6,1.5,deep)
       k.at(0,0,0,45,()=>{k.box(0,2.7,85.7,94.6,1.4,1,stone);k.cyl(0,3,95.5,97,.28,white,{top:.1})});win(0,2.16,96.3,97.6,.8,deep)})
   })
   // ---- the two towers of the front
   for(const s of [-1,1])k.at(s*21.4,0,56.8,0,()=>{
     k.box(0,0,33,34.2,12.4,12.4,white);k.box(0,0,34,41.6,9.6,9.6,stone);k.box(0,0,41.4,42.2,10.6,10.6,white)
     k.cyl(0,0,42,51.4,near?3:4.3,near?shade:stone);k.cyl(0,0,51,52.2,4.9,white);k.cyl(0,0,52.2,56.4,3.1,stone);k.cyl(0,0,56.2,56.9,3.6,white)
     k.revolve(0,0,[[56.9,3],[58.6,2.5],[60.4,1.4],[62.4,.95],[63.8,.75]],lead);k.cyl(0,0,63.8,64.2,.95,gold);k.ball(0,65.6,0,.72,1.75,.72,gold)
     if(!near)return
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       for(const u of [-4.4,-3.3,3.3,4.4])k.box(u,4.85,34.2,41,.75,.4,white)
       k.disc(0,37.8,4.84,2.4,.3,white);k.disc(0,37.8,4.95,2,.2,s<0&&t!==2?'steel-painted #1f2326':deep)
       if(s<0){k.disc(0,37.8,5.05,1.95,.1,gold,{hole:.92});for(let i=0;i<12;i++){const a=i*Math.PI/6;k.bar([1.45*Math.sin(a),37.8+1.45*Math.cos(a),5.07],[1.8*Math.sin(a),37.8+1.8*Math.cos(a),5.07],.07,gold)}k.bar([0,37.8,5.1],[.9,38.6,5.1],.09,gold);k.bar([0,37.8,5.1],[-.6,39.4,5.1],.07,gold)}
       win(0,3.05,43.4,47.6,2,deep);k.box(0,3.1,42.3,43.3,2.2,.4,white)
       k.at(0,0,0,45,()=>{for(const [u,v] of [[-.95,3.9],[.95,3.9],[0,4.9]])k.column(u,v,42.2,51,.4,white,{order:'corinthian'});k.box(0,3.9,51,52.2,3,2.6,white);k.ball(0,53,4.6,.42,.85,.42,white);k.box(0,3,42.2,51,1.7,1,stone)
         k.wedge(0,3.6,52.2,55.6,.7,1.6,white)})
       win(0,3.12,53,54.8,1.1,deep);k.balustrade([-5.8,5.9],[5.8,5.9],34.2,white,{high:1.2,every:.5})
     })
   })
   // ---- the portico: six pairs of columns, four pairs over them, the conversion of Paul
   k.box(0,65.5,near?16.6:A,18.4,near?36:33,8,near?white:stone)
   if(near)for(let i=0;i<6;i++)for(const m of [-.95,.95])k.column((i-2.5)*6.3+m,68,A+.1,16.6,.68,white,{order:'corinthian'})
   k.box(0,65.4,18.4,19.4,34,7.6,white)
   if(near)for(let i=0;i<4;i++)for(const m of [-.9,.9])k.column((i-1.5)*6.3+m,67.7,19.4,30.2,.58,white,{order:'corinthian'})
   else k.box(0,65.5,19.4,30.2,20,6,stone)
   k.box(0,65.2,30.2,32.4,23.4,8,white);k.gable(0,64.8,32.4,6,24.6,8.6,white);k.figure(0,38.2,68.4,3.6,white,{left:[-.1,.6,.15],right:[.2,.75,.2]})
   k.steps(0,71.5-1,0,58,near?17:17,near?12:3,near?A/12:A/3,near?.62:2.5,near?stone:white,{side:true})
   if(!near){for(let i=0;i<4;i++)k.box((i-1.5)*8,69.6,A,16.6,2.4,.6,white);return}
   k.gable(0,69.13,33,4.6,19,.12,shade);for(let i=0;i<9;i++){const u=(i-4)*1.9;k.ball(u,33.5+(4-Math.abs(i-4))*.55,69.2,.7,.5+(4-Math.abs(i-4))*.42,.3,white)}
   for(const s of [-1,1]){k.beam([s*12.4,32.5,69.2],[0,38.5,69.2],.7,white,.5);k.figure(s*11.8,33,68.4,3.2,white);k.figure(s*21.4,34.2,63.4,3,white)}
   for(let i=0;i<40;i++)k.box((i-19.5)*.92,69.7,17.9,18.4,.36,.5,white)
   // The doors behind the columns.
   k.box(0,61.6,A,16.6,34,.5,shade);for(const [u,w,h] of [[0,4.2,8.6],[-10.6,2.6,5.6],[10.6,2.6,5.6]]){k.box(u,61.9,A,A+h,w,.2,'oak #4a3524');k.box(u,61.95,A+h,A+h+.6,w+1,.5,white);k.box(u-w/2-.3,61.9,A,A+h,.5,.4,white);k.box(u+w/2+.3,61.9,A,A+h,.5,.4,white)}
   k.box(0,61.4,19.4,30.2,24,.5,shade);for(const u of [-6.3,0,6.3])win(u,61.7,20.6,25.6,2.6,glass)
   // Queen Anne of 1712 before the steps does not belong to the building, the lamps do.
   for(const s of [-1,1]){k.box(s*27.6,75,0,3.9,2,7,stone);k.cyl(s*27.6,77.4,3.9,6.6,.12,'cast-iron');k.lamp(s*27.6,6.9,77.4,.24)}
   // ---- the walls: pairs of pilasters, round windows below, blind temples above
   const wall=(u,v,l,n,turn)=>k.at(u,0,v,turn,()=>{
     const b=l/n
     for(const [y,Y,o] of [[0,1.6,.75],[1.6,2.2,.55],[15.2,15.9,.35],[16.4,17.1,.95],[17.1,18.2,.45],[27.6,28.3,.35],[28.7,29.5,.95]])k.box(0,o/2,y,Y,l+.6,o,y>16&&Y<17.2||y>28?white:stone)
     k.box(0,.14,30.5,31,l,.7,white);k.box(0,.14,33,33.35,l,.75,white)
     k.box(0,-.1,31,33,l,.3,stone)
     for(let i=0;i<=n;i++)for(const m of [-.75,.75]){const q=(i-n/2)*b+m;if(Math.abs(q)>l/2+.8)continue;for(const [y,Y] of [[2.2,15.2],[18.2,27.6]]){k.box(q,.2,y,Y-1.3,1.02,.42,white);k.box(q,.3,Y-1.3,Y,1.3,.6,white)}}
     for(let i=0;i<n;i++){const q=(i-(n-1)/2)*b
       win(q,.04,5.2,10.4,3.1,white);win(q,.1,5.2,10.4,2.5,glass);k.box(q,.2,4.3,4.8,3.5,.5,white);k.box(q,.25,12.4,12.9,1.6,.4,white);for(const e of [-.42,.42])k.box(q+e,.09,5.2,11.2,.07,.06,shade)
       win(q,.05,20,23.6,1.7,shade);for(const e of [-1.35,1.35])k.cyl(q+e,.35,19.6,24.4,.2,white);k.box(q,.35,19,19.6,3.4,.7,white);k.box(q,.35,24.4,24.9,3.5,.75,white);k.gable(q,.35,24.9,1,3.5,.75,white);k.box(q,.05,2.7,3.6,1.3,.1,glass)
       for(let j=0;j<5;j++)k.box(q+(j-2)*b*.15,.14,31,33,.32,.5,white)}
   })
   for(const s of [-1,1]){
     wall(s*17.5,29,38,4,90*s);wall(s*17.5,-47,38,4,90*s);wall(s*32,Z,9,1,90*s)
     for(const e of [-1,1]){wall(s*32,Z+e*12,8,1,90*s);wall(s*24.8,Z+e*16.5,14,1,e>0?0:180)}
     wall(s*27.7,56.5,13,1,90*s);wall(s*21.4,63.5,11.4,1,0);wall(s*21.4,49.5,11.4,1,180)
   }
   // The apse.
   k.at(0,0,-68.6,180,()=>k.ring(5,8.6,i=>{win(0,.05,5.2,10.4,2.3,glass);k.box(0,-.05,16.4,17.1,6,1.1,white);k.box(0,-.4,28.7,29.5,5.8,1,white);win(0,-.35,20,24,1.8,glass)},{from:-68,to:68}))
   k.at(0,0,-68.6,180,()=>k.ring(6,8.7,i=>{k.box(0,0,2.2,16.4,1.3,.6,white);k.box(0,-.4,18.2,28.7,1.2,.6,white)},{from:-85,to:85}))
   k.box(0,-78.6,0,.4,8,.8,stone)
   k.close(4,1.7,80,()=>{for(let i=0;i<30;i++)k.box((i-14.5)*1.9,66+3.2,A+.01,A+.06,1.84,4,i%2?stone:shade);for(let i=0;i<12;i++)for(const u of [-1,1])k.ball(u,5+(i%6)*1.2,62.05,.4,.45,.06,'oak #3a291b')})
 }
}
