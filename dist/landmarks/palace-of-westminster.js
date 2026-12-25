// The Palace of Westminster by Barry and Pugin, from the river: one long wall of
// golden limestone under a hundred pinnacles, the great square Victoria Tower for
// the king, a spire over the middle, and the hall of 1097 behind. The tower of Big
// Ben at its northern end has a file of its own.
const stone='limestone #dcc9a0|d3bf95|e4d3ad|cbb78c',light='limestone #e8d9b6',shade='limestone #b9a57c',glass='glass-tinted #2d3339',deep='limestone #2a261f',iron='cast-iron #5f666a|586064',roof='slate-roof #6a6f72',gold='gold #cf9f3c'
const {sin,cos,PI,abs}=Math
export default {
 id:'palace-of-westminster',name:'Palace of Westminster',words:'houses of parliament westminster london commons lords thames victoria tower big ben',city:'London',country:'United Kingdom',
 at:[51.499404,-.124613],heading:97.1,year:1870,sea:4,foot:{p:[[-133,50],[133,50],[133,-46],[108,-46],[106,-30],[-20,-28],[-22,-46],[-104,-46],[-104,-20],[-133,-20]]},
 source:'UK Parliament; Wikipedia, Palace of Westminster (Victoria Tower 98.5 m, Central Tower 91.4 m, front to the river 266 m; Westminster Hall 73 m by 20.7 m inside)',
 dims:[{what:'height of the Victoria Tower',m:98.5,along:'y'},{what:'length of the front to the river',m:266,along:'u',from:8,to:14}],
 view:{eye:[-150,3,230],look:[-6,28,10],lens:30,hour:8.5,near:[-22,3.5,66]},
 build(k){
   const near=k.level>0,top=24 // the parapet of the river front
   const pin=(u,v,y,h,w)=>{if(!near){k.pyramid(u,v,y,h,w*1.3,w*1.3,light);return}k.box(u,v,y,y+h*.36,w,w,stone);k.pyramid(u,v,y+h*.36,h*.64,w*1.25,w*1.25,light)}
   // A wall l long in n bays: buttresses with pinnacles, windows of stone lace.
   const front=(l,n,h,o={})=>{
     const b=l/n
     if(!near)return
     const rows=o.rows||[[1.4,4.4],[7,12.4],[15,19.4]]
     k.box(0,.25,h-1.3,h,l,.5,light);k.box(0,.2,5.6,6.2,l,.4,light);k.box(0,.1,rows.at(-1)[0]-1.9,rows.at(-1)[0]-.5,l,.26,shade);k.box(0,.06,h-3.6,h-1.5,l,.2,shade)
     for(let i=0;i<=n;i++){const u=(i-n/2)*b;k.box(u,.45,0,h+.4,.95,1.1,stone);pin(u,.5,h+.4,4.4,.85)}
     for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b,w=(b-.95)*.74
       for(const [j,[y,Y]] of rows.entries()){k.box(u,.05,y,Y,w,.12,glass);if(j){k.box(u,.14,y,Y,.16,.1,light);k.box(u,.14,y+(Y-y)*.52,y+(Y-y)*.52+.18,w,.1,light);if(b>4.4)for(const e of [-.25,.25])k.box(u+e*w,.14,y,Y,.1,.1,light)}}
       k.gable(u,.2,h,1.3,b*.5,.24,light);if(i%2===0)k.ball(u,rows.at(-1)[0]-1.2,.3,.5,.5,.16,light)}
   }
   // ---- the terrace over the river, the long range behind it
   k.box(0,44,0,3,266,12,'granite-grey #a9a396');if(near)k.balustrade([-132.6,49.6],[132.6,49.6],3,light,{high:1.1,every:1.1})
   const block=(u,v,W,L,h,r,turn=0)=>{k.box(u,v,0,h,W,L,stone);k.gable(u,v,h-.3,r,(turn?L:W)-1.6,(turn?W:L)-1.6,iron,{turn})}
   block(0,27,208,22,top-2,7,90);block(0,27.6,62,23,top+2,7.6,90)
   for(const s of [-1,1]){
     // The pavilions at both ends with their pairs of towers.
     block(s*118.5,24,29,30,top+3,9,0);for(const e of [-1,1])for(const f of [-1,1]){const u=s*118.5+e*12.6,v=24+f*13.4;k.box(u,v,0,37,4.6,4.6,stone);k.pyramid(u,v,37,7,4.4,4.4,iron)
       if(near){for(const a of [-1,1])for(const b of [-1,1])pin(u+a*2.2,v+b*2.2,36.6,5.6,.8);k.box(u,v,35.8,36.8,5.2,5.2,light);for(let t=0;t<4;t++)k.at(u,0,v,90*t,()=>{k.box(0,2.32,29.6,34.8,2.2,.12,glass);k.box(0,2.4,29.6,34.8,.16,.1,light)});k.cyl(u,v,43.4,46,.12,gold)}}
     k.at(s*118.5,0,39.1,0,()=>front(20.6,4,top+3,{rows:[[4,6.6],[8.4,13.6],[16.4,22]]}))
     k.at(s*67.5,0,38.1,0,()=>front(73,14,top-2,{rows:[[3.8,5.4],[7.2,12],[14.4,18]]}))
     k.box(s*133-s*.2,24,0,top+3,.4,20,light);k.at(s*133,0,24,s*90,()=>front(20,4,top+3,{rows:[[2,5],[8.4,13.6],[16.4,22]]}))
     // Two towers that frame the middle of the front.
     k.box(s*31,35,0,39,6,6,stone);k.pyramid(s*31,35,39,8.6,5.6,5.6,iron);if(near){for(const a of [-1,1])for(const b of [-1,1])pin(s*31+a*2.8,35+b*2.8,38.6,6,.9);k.box(s*31,35,37.6,38.8,6.7,6.7,light);for(let t=0;t<4;t++)k.at(s*31,0,35,90*t,()=>{k.box(0,3.02,30,36.6,3,.12,glass);for(const e of [-.5,.5])k.box(e,3.1,30,36.6,.14,.1,light)})}
   }
   k.at(0,0,39.1,0,()=>front(56,10,top+2,{rows:[[3.8,5.6],[7.4,12.6],[15.2,20.6]]}))
   // ---- the ranges behind: the two chambers, the lobbies, the courts between
   k.box(4,0,0,17,206,7,stone);block(62,2,34,16,24,7,90);block(-52,2,34,16,22,6,90)
   for(const u of near?[-100,-76,-28,28,92,104]:[-88,28,98])k.box(u,-1,0,16.6,8,34,stone);if(near)for(const u of [-100,-76,-28,28,92,104])k.gable(u,-1,16.5,4,7.6,34,roof)
   block(56,-26,92,14,18,6,90);k.at(56,0,-33,180,()=>front(92,16,18,{rows:[[1.4,4.4],[7.4,13.4]]}))
   // Vents and chimneys of iron and stone over the roofs.
   if(near)for(const [u,v,h] of [[62,2,46],[-52,2,44],[-88,20,39],[88,20,39],[46,24,38],[-46,24,38]]){k.cyl(u,v,20,h-9,1.7,stone);k.cyl(u,v,h-9.4,h-8.6,2.1,light);k.cone(u,v,h-8.6,h,1.8,iron);for(let i=0;i<6;i++)k.cone(u+1.8*sin(i*PI/3),v+1.8*cos(i*PI/3),h-8.8,h-5.6,.24,light)}
   // ---- the spire over the lobby in the middle, eight sides, 91.4 m
   k.at(3,0,-6,0,()=>{
     k.cyl(0,0,0,40,9.6,stone);k.cyl(0,0,39.4,41,10.2,light);k.cyl(0,0,41,56,near?5.4:7.4,near?shade:stone);k.cyl(0,0,55.4,57,7.2,light);k.cone(0,0,57,89.6,near?5:6,stone);k.cyl(0,0,88.6,91.4,.2,gold)
     if(!near)return
     k.ring(8,9.6,()=>{k.box(0,.02,25,37,3.4,.14,glass);for(const e of [-.6,.6])k.box(e,.12,25,37,.16,.14,light);k.gable(0,.1,38,3.4,5,.4,light)});k.ring(8,10.1,()=>{k.box(0,0,0,42,1.2,1.6,stone);pin(0,0,42,10,1.3);k.beam([0,44,-.4],[0,52,-4.2],.5,stone,.8)},{from:22.5,to:382.5})
     k.ring(8,6.4,()=>{k.box(0,0,41,56,.9,1.1,stone);pin(0,.2,56,9,1);k.at(0,0,-.7,22.5,()=>{k.box(1.2,0,43,53,2.4,.14,deep);k.box(1.2,.1,43,53,.16,.12,light)})},{from:22.5,to:382.5})
     k.ring(8,0,()=>{for(let i=0;i<4;i++){const r=t=>5*(1-t)+.15;k.beam([0,57+i*8,r(i/4)],[0,65+i*8,r((i+1)/4)],.42,light,.42)}for(const [y,r] of [[60.6,4.4],[69,3.1]]){k.box(0,r-.1,y,y+2.4,1.1,.9,light);k.gable(0,r-.1,y+2.4,1.7,1.4,1,light);k.box(0,r+.36,y+.2,y+2.2,.6,.1,deep)}},{from:22.5,to:382.5})
   })
   // ---- the Victoria Tower: 98.5 m, a gate for the king's coach under it
   k.at(121,0,-33.6,0,()=>{
     const w=18.6;k.box(0,0,0,84,w,w,stone);for(const a of [-1,1])for(const b of [-1,1]){k.cyl(a*w/2,b*w/2,0,87.4,2.3,stone);k.cyl(a*w/2,b*w/2,87.4,92.4,near?1.7:2.2,near?shade:stone);k.cone(a*w/2,b*w/2,92.2,98.5,2.1,light);if(near){k.cyl(a*w/2,b*w/2,87,87.8,2.7,light);k.cyl(a*w/2,b*w/2,91.8,92.6,2.4,light);k.ring(1,0,()=>{for(let i=0;i<8;i++)k.cyl(a*w/2+2*sin(i*PI/4),b*w/2+2*cos(i*PI/4),87.6,92,.22,light)})
       for(const y of [20,36,57,78])k.cyl(a*w/2,b*w/2,y-.5,y+.5,2.6,light)}}
     k.pyramid(0,0,84,7,16,16,iron)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       const v=w/2+.05
       if(!near){k.box(0,v,60,77,11,.2,glass);k.box(0,v,38,55,11,.2,glass);return}
       if(t===2||t===3||t===1){k.box(0,v,0,13,8.4,.2,deep);k.gable(0,v,13,5.4,8.4,.2,deep);for(const s of [-1,1])k.beam([s*4.5,12.6,v+.3],[0,18.8,v+.3],.8,light,.6)}
       k.box(0,v+.2,19.6,20.6,w,.7,light);for(let i=0;i<8;i++){const u=(i-3.5)*1.72;k.box(u,v,22.4,26.8,1.1,.16,shade);k.box(u,v,28.6,34,1.1,.16,shade);k.ball(u,24.2,v+.15,.32,1.5,.2,light)}
       for(const [y,Y] of [[38,52.6],[59.6,74]]){k.box(0,v+.2,y-2,y-1,w,.7,light);for(const u of [-4.5,0,4.5]){k.box(u,v+.02,y,Y,3.3,.16,glass);k.gable(u,v+.02,Y,2,3.3,.16,glass);for(const e of [-.55,.55])k.box(u+e,v+.14,y,Y+.6,.16,.12,light);k.box(u,v+.14,y+(Y-y)*.45,y+(Y-y)*.45+.5,3.3,.12,light)}for(const u of [-6.8,-2.25,2.25,6.8]){k.box(u,v+.2,y-1,Y+3.4,.6,.6,light)}}
       k.box(0,v+.2,77.4,78.6,w,.7,light);for(let i=0;i<9;i++)k.box((i-4)*1.7,v+.05,79.4,82.8,.8,.16,shade);k.box(0,v+.2,83.6,84.6,w,.7,light);for(let i=0;i<9;i++)k.box((i-4)*1.7,v+.2,84.6,86,.9,.4,light);pin(0,v,84.6,6,1)
     })
     k.cyl(0,0,88,98.3,.2,'steel-painted #d8d8d4')
   })
   // ---- Westminster Hall, 1097 and 1399, with its great plain roof
   k.box(-64,-34,0,13,78,24,stone);k.gable(-64,-34,12.8,15.4,25,78,roof,{turn:90})
   k.at(-103,0,-34,270,()=>{
     k.gable(0,-.5,12.8,15.9,25.4,1.2,stone);for(const s of [-1,1]){k.box(s*10.4,0,0,24,6,6,stone);if(near){k.box(s*10.4,0,23,24.4,6.6,6.6,light);for(const a of [-1,1])for(const b of [-1,1])pin(s*10.4+a*2.7,b*2.7,24,3.6,.8);k.box(s*10.4,3.05,15,20.6,1.8,.14,glass);for(let i=0;i<4;i++)k.box(s*10.4+(i-1.5)*1.3,3.05,2,7,.9,.14,shade)}}
     if(!near)return;k.box(0,.2,9.4,17.4,8,.14,glass);k.gable(0,.2,17.4,6.6,8,.14,glass);for(let i=0;i<7;i++)k.box((i-3)*1.05,.32,9.4,20-abs(i-3)*.9,.18,.14,light);k.box(0,.7,0,6,4.4,1.6,deep);k.gable(0,.7,6,3,4.4,1.6,deep);k.box(0,.5,8,9.2,14,1.2,light)
   })
   if(near)for(const s of [-1,1])for(let i=0;i<7;i++){k.box(-96+i*11,-34+s*13.6,0,12,1.6,4,stone);k.wedge(-96+i*11,-34+s*13.6,12,14.4,1.6,4,stone,{turn:s>0?0:180});if(i<6){k.box(-90.5+i*11,-34+s*12.04,7,12,3.4,.14,glass);k.gable(-90.5+i*11,-34+s*7.7,16.6,2.4,1.8,3,roof)}}
   // St Stephen's porch and the hall where the Commons once sat.
   block(-14,-26,16,34,22,8);k.at(-14,0,-43,180,()=>{for(const s of [-1,1]){k.box(s*7,0,0,24,2,2.4,stone);pin(s*7,0,24,8,1.8)}if(near){k.box(0,.1,7,17,8.4,.14,glass);k.gable(0,.1,17,5.4,8.4,.14,glass);for(let i=0;i<6;i++)k.box((i-2.5)*1.35,.22,7,18.6,.18,.14,light);k.box(0,.4,0,4.6,3.4,.8,deep);k.gable(0,.4,4.6,2,3.4,.8,deep)}})
   for(let i=0;near&&i<14;i++)k.lamp((i-6.5)*18,6,49.4,.2)
 }
}
