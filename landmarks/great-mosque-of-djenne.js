// The Great Mosque of Djenne: walls of mud brick that the town smooths by hand every year,
// rounded ribs that end in cones above the roof, bundles of palm sticks, and three towers.
const clay='lime-render #b98f62|b58b5f|bd9366',plain='lime-render #b98f62',warm='lime-render #c49b6f',shade='lime-render #9a7550',dark='lime-render #3a2a1c',stick='pine #6d4e31',egg='porcelain #f3eee0',base='lime-render #a98258',floor='lime-render #b4915f'
const {abs}=Math
export default {
 id:'great-mosque-of-djenne',name:'Great Mosque of Djenne',words:'djenne great mosque mud brick adobe sudano sahelian banco toron mali',city:'Djenne',country:'Mali',
 at:[13.905099,-4.555439],heading:91,year:1907,foot:{w:75,l:75},sea:278,
 source:'Wikipedia, Great Mosque of Djenne (platform 75 by 75 m and 3 m high, middle tower about 16 m, prayer hall 26 by 50 m, eighteen ribs on the east wall); OpenStreetMap (place, direction, outline); the height of the walls is estimated from pictures',
 dims:[{what:'height of the middle tower above the platform',m:16,along:'y',from:3,in:{u:[-5,3],v:[20,28]}},{what:'width of the platform',m:75,along:'u',from:.5,to:1,in:{u:[-1,1],v:[-1,1]}},{what:'length of the platform',m:75,along:'v',from:.5,to:1,in:{u:[-1,1],v:[-1,1]}}],
 view:{eye:[38,5,70],look:[0,8,12],lens:26,hour:9,near:[13,4.6,42]},
 // What one walks on: across, along, how far each way, and how high.
 treads:[[0,0,37.5,37.5,3],...Array.from({length:9},(_,i)=>{const l=(9-i)*3.4/18,y=(i+1)/3;return [[-1,37.5+l,2.5,l,y],[20,37.5+l,1.7,l,y],[-37.5-l,8,l,3,y],[37.5+l,-8,l,2,y]]}).flat()],
 build(k){
   const near=k.level>0,g=3
   // ---- the platform, with a low wall and stairs
   k.box(0,0,0,g,75,75,near?base:plain);if(near){k.box(0,0,g-.02,g+.03,73.6,73.6,floor);for(const s of [-1,1]){k.box(s*37.2,0,g,g+.6,.6,75,warm);k.box(0,s*37.2,g,g+.6,73.8,.6,warm)}
     k.ring(4,37.5,()=>{for(let i=0;i<14;i++)k.limb([(i-6.5)*5.5,-.05,.25],[(i-6.5)*5.5,2.9,-.1],.5,clay,{top:.3})})}
   const stairs=(u,v,t,w)=>k.at(u,0,v,t,()=>{const n=near?9:2;for(let i=0;i<n;i++)k.box(0,(n-i)*3.4/n/2,0,(i+1)*g/n,w,(n-i)*3.4/n,near?warm:plain);if(near)for(const s of [-1,1]){k.wedge(s*(w/2+.4),1.8,0,g+.7,.8,3.8,clay);k.cone(s*(w/2+.4),.3,g,g+1.9,.5,clay)}})
   stairs(-1,37.5,0,5);stairs(-37.5,8,-90,6);stairs(37.5,-8,90,4);if(near)stairs(20,37.5,0,3.4)
   // ---- a rib: half round, thinner upwards, its cone above the edge of the wall
   const rib=(u,v,h,r=.62)=>{k.limb([u,g-.1,v],[u,g+h-1.5,v-.25],r*1.25,clay,{top:r*.92});k.cone(u,v-.25,g+h-1.7,g+h+.5,r*.95,warm)}
   // A bundle of palm sticks: steps for the masons, and the pattern of the wall.
   const toron=(u,y,v)=>{for(let i=-1;i<2;i++)k.bar([u+i*.17,y+(i?0:.12),v-.2],[u+i*.17,y+(i?0:.12),v+.62],.055,stick)}
   const side=(a,b,h,n,{rows=2,r}={})=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);k.row(n,a,b,()=>rib(0,0,h,r));if(rows)k.row(n-1,[a[0]+(b[0]-a[0])/n/2,a[1]+(b[1]-a[1])/n/2],[b[0]-(b[0]-a[0])/n/2,b[1]-(b[1]-a[1])/n/2],()=>{for(let j=0;j<rows;j++)toron(0,g+h*(.42+.3*j),.05);if(L/n>1.7)k.box(0,.06,g+h*.12,g+h*.3,.3,.12,dark)})}
   // ---- the hall of prayer behind the east wall, and the court with its galleries behind it
   k.box(0,10,g,g+9,52,26,near?clay:plain);k.box(1.2,-29,g,g+7,53.6,3.2,near?clay:plain);for(const s of [-1,1])k.box(s*26+(s>0?1:0),-15.5,g,g+7,3.4,27,near?clay:plain)
   if(near){
     k.box(0,10,g+9,g+9.12,50.4,24.4,floor);for(const s of [-1,1]){k.box(s*25.7,10,g+9,g+9.8,.6,26,warm);k.box(0,10+s*12.7,g+9,g+9.8,51.4,.6,warm)}
     for(let i=0;i<9;i++)for(let j=0;j<4;j++)k.cyl((i-4)*5.2,2+j*5,g+9.1,g+9.5,.34,shade,{top:.22})
     k.row(9,[-22,-3.05],[22,-3.05],()=>k.box(0,-.02,g,g+5.4,1.5,.2,dark));side([-24.5,-3],[24.5,-3],8.6,10,{rows:1})
   }
   // ---- the east wall: three towers with ribs between them
   const F=23
   const tower=(u,front,h,w)=>k.at(u,0,0,0,()=>{
     const top=h-4.6,d=front-F+3.4,m=front-d/2
     if(!near){k.cyl(0,m,g,g+top,w*.5,plain,{top:w*.4});k.cone(0,m,g+top-.2,g+h,1.15,plain);return}
     // Four leaning faces, then a smaller block, then the cone with an ostrich egg.
     const q=(y,a,b)=>[[-a,y,m+b],[a,y,m+b],[a,y,m-b],[-a,y,m-b]];k.loft([q(g,w/2,d/2),q(g+top*.55,w/2-.35,d/2-.25),q(g+top,w/2-.75,d/2-.55)],clay,{cap:true})
     const e=w/2-.75;for(const s of [-1,1])for(const t of [-1,1]){k.limb([s*(w/2-.1),g,m+t*(d/2-.1)],[s*(e-.05),g+top,m+t*(d/2-.6)],.6,clay,{top:.42});k.cone(s*(e-.05),m+t*(d/2-.6),g+top-.2,g+top+1.3,.42,warm)}
     for(const s of [-1,1])k.limb([s*w*.17,g,front-.05],[s*w*.14,g+top,front-.6],.42,clay,{top:.32});k.box(0,front-.12,g+.2,g+top*.42,w*.2,.3,shade);k.box(0,front+.02,g+.2,g+2.6,w*.17,.1,dark)
     for(let j=0;j<5;j++)for(const s of [-1,1]){const y=g+top*(.36+.145*j),z=front-.62*(y-g)/top;toron(s*w*.3,y,z);if(j>2)toron(0,y,z);k.at(s*(w/2-.75*(y-g)/top),0,m,s*90,()=>{toron(-.5,y,0);toron(.5,y,0)})}
     k.box(0,m,g+top,g+top+.7,e*1.5,(d/2-.55)*1.6,warm);k.cyl(0,m,g+top+.6,g+h-1.6,.95,clay,{top:.6});k.cone(0,m,g+h-1.7,g+h-.25,.62,clay);k.ball(0,g+h-.2,m,.14,.2,.14,egg)
     for(let i=0;i<4;i++)k.at(0,0,m,i*90,()=>{for(const y of [1.35,2.3])k.bar([0,g+top+y,.5],[0,g+top+y,1.45],.06,stick)})
   })
   tower(-1.1,26.6,16,6);tower(13,25.6,13.6,5.8);tower(-15.4,27.6,13.6,5.8)
   if(near){
     for(const [a,b,n] of [[-25.4,-19.1,4],[-11.6,-5,5],[2.8,9.3,5],[16.8,25.4,5]])side([a,F+.1],[b,F+.1],10.2,n)
     // ---- the north side with its tall porch, the south side, the back
     side([-26.1,20.5],[-26.1,16],9.8,3);side([-26.1,-1.5],[-26.1,-28],7.8,12,{rows:1});side([26.2,-1],[26.2,20.5],9.8,10);side([27.8,-28],[27.8,-3.5],7.8,11,{rows:1});side([27,-30.7],[-24.6,-30.7],7.8,22,{rows:1})
     k.at(-26.2,0,7.3,-90,()=>{
       k.box(0,1.2,g,g+9.6,12.5,2.8,clay);for(let i=0;i<5;i++)rib((i-2)*2.95,2.6,11.4-.5*abs(i-2),.62);for(let i=0;i<4;i++){const u=(i-1.5)*2.95;k.box(u,2.58,g,g+(i%3?4.6:3),1.3,.12,dark);k.box(u,2.62,g+5.3,g+8.2,1.4,.1,shade);toron(u-.35,g+8.7,2.6);toron(u+.35,g+8.7,2.6)}
     })
   }else{
     for(const [a,b,n] of [[-25.4,-19.1,3],[-11.6,-5,4],[2.8,9.3,4],[16.8,25.4,4]])k.row(n,[a,F],[b,F],()=>{k.cyl(0,0,g,g+8.9,.75,plain,{top:.6});k.cone(0,-.1,g+8.6,g+10.7,.6,plain)})
     k.box(-27.2,7.3,g,g+10,3,12.5,plain);for(let i=0;i<5;i++)k.cone(-28,7.3+(i-2)*2.95,g+9.8,g+11.6,.62,plain);k.row(7,[27,-27],[27,20],()=>k.cone(0,0,g+7,g+9.4,.6,plain))
   }
 }
}
