// The Hall of Prayer for Good Harvests: three round roofs of blue glazed tiles over a hall
// without nails, on an altar of three marble terraces.
const marble='marble-white #dcd6c9|d6cfc1',rail='marble-white #e6e1d6',tile='ceramic-tile #27487a',rib='ceramic-tile #1f3a66',red='painted-wood #9c3226',door='painted-wood #8d2c22',gold='gold #d3a13d',green='painted-wood #2f7a66',blue='painted-wood #2c5688',dark='painted-wood #35191a',pave='granite-grey #a9a498'
const {sin,cos,PI}=Math
// The roofs from the eaves up: [height, radius]. Each hangs a little, like cloth.
const roofs=[[[15.3,16.35],[16.3,14.7],[17.7,12.9],[19.2,11.4],[20.2,10.75]],[[22.3,13.25],[23.3,11.7],[24.6,10.1],[26,8.75],[26.9,8.2]],[[29,10.4],[30.1,8.6],[31.5,6.6],[33,4.4],[34.3,2.5],[35.1,1.3]]]
export default {
 id:'temple-of-heaven',name:'Temple of Heaven, Hall of Prayer for Good Harvests',words:'tiantan qiniandian hall of prayer for good harvests beijing peking temple of heaven',city:'Beijing',country:'China',
 at:[39.88225,116.406624],heading:178.5,year:1545,foot:{r:46},sea:45,
 source:'UNESCO 881 and the Temple of Heaven Park (hall with its altar 38 m high, eaves 32.7 m across, lowest terrace 90.9 m across)',
 dims:[{what:'height with the altar',m:38,along:'y'},{what:'width of the lowest roof',m:32.7,along:'u',from:15,to:16}],
 view:{eye:[13,1.7,79],look:[0,16.5,0],lens:32,hour:15.5,near:[4,7.6,20]},
 // What one walks on: across, along, how far each way, and how high.
 // A round terrace is three strips of the same area.
 treads:[...[[2,45.3],[4,37.6],[6,30.2]].flatMap(([y,r])=>[[.96,.28],[.707,.707],[.28,.96]].map(([a,b])=>[0,0,r*a,r*b,y])),[0,0,11,9.8,6.35],
  ...[45.3,37.6,30.2].flatMap((r,j)=>Array.from({length:9},(_,i)=>{const l=(5-i*.52)/2,v=r-.4+l,y=2*j+2*(i+1)/9;return [...[-1,1].flatMap(s=>[-4.6,4.6].map(u=>[u,s*v,1.8,l,y])),...[-1,1].map(s=>[s*v,0,l,2,y])]}).flat())],
 build(k){
   const near=k.level>0
   // ---- the altar: three round terraces, each with its own rail of cloud heads
   const step=[[0,45.3],[2,37.6],[4,30.2]]
   for(const [y,r] of step){
     k.cyl(0,0,y,y+1.5,r,marble);k.cyl(0,0,y+1.5,y+2,r+.15,rail);if(near){k.cyl(0,0,y,y+.35,r+.3,marble)}
     if(near){
       const n=y===0?64:y===2?52:42
       // The stairs break the rail on the south, the north and to both sides.
       k.ring(n,r-.35,(i,a)=>{const s=(a+22.5)%90-22.5;if(Math.abs(s)<(y===0?7.5:9)&&(a%180<20||a%180>160||y>0&&Math.abs(s)<5))return;k.cyl(0,0,y+2,y+3.35,.13,rail);k.cyl(0,0,y+3.35,y+3.7,.17,marble,{top:.1});k.box(PI*r/n,0,y+2.1,y+2.95,2*PI*r/n-.4,.14,rail)})
     }
   }
   for(const q of near?[0,90,180,270]:[0,180])k.at(0,0,0,q,()=>{
     if(q%180&&!near)return
     for(let j=0;j<3;j++){
       const [y,r]=step[j],m=near?9:1,wide=q%180?4:3.6
       for(const u of q%180?[0]:[-4.6,0,4.6]){
         if(!u&&!(q%180)&&near){k.wedge(0,r+2,y,y+2,3.6,4.6,'marble-white #cfc7b7');for(let i=0;i<6;i++)k.ball((i%2?.8:-.8),y+.35+i*.27,r+3.55-i*.62,.75,.12,.34,rail,{tilt:22});continue}
         for(let i=0;i<m;i++)k.box(u,r-.4+(5-i*.52)/2,y+2*i/m,y+2*(i+1)/m,wide,5-i*.52,i%2?marble:rail)
       }
       if(near)for(const s of q%180?[-2.2,2.2]:[-6.7,-2.3,2.3,6.7]){k.wedge(s,r+2.1,y,y+2.1,.4,5,rail);k.beam([s,y+.9,r+4.3],[s,y+2.95,r-.2],.16,rail,.5);k.cyl(s,r+4.5,y,y+1.35,.15,rail)}
     }
   })
   // ---- the hall: twelve bays between red columns, lattice doors below and lights above
   k.cyl(0,0,6,6.35,14.9,rail)
   k.cyl(0,0,6.35,13.4,near?11.4:12.1,near?dark:red)
   if(near)k.ring(12,12,i=>{
     k.box(0,-.25,6.35,7.6,5.9,.3,red);k.box(0,-.25,11.7,13.3,5.9,.3,door)
     if(i%3===0)for(const s of [-1,1])k.box(s*.72,.02,6.5,11.5,1.35,.12,door)
     for(let j=0;j<4;j++){const u=(j-1.5)*1.42;k.box(u,-.18,7.6,11.7,1.32,.16,door);k.box(u,-.08,8.9,11.3,1,.06,gold);for(let l=0;l<3;l++)k.box(u+(l-1)*.33,-.03,8.9,11.3,.1,.06,door);k.box(u,-.08,7,8,1,.05,gold)}
     k.box(0,-.1,12,12.9,5.2,.1,gold);k.box(0,0,13.3,14,6.2,.5,blue);k.box(0,.27,13.45,13.85,5,.06,gold)
   })
   k.ring(12,12.25,()=>{k.cyl(0,0,6.35,13.6,.42,red);if(near){k.cyl(0,0,6.35,6.7,.62,marble);k.cyl(0,.02,12.2,13.4,.45,gold)}},{from:15,to:375})
   // ---- eaves, brackets and roofs
   const drum=(y0,y1,r)=>{
     k.cyl(0,0,y0,y1,r,near?blue:red)
     if(!near)return
     k.cyl(0,0,y0,y0+.4,r+.12,red);k.cyl(0,0,y0+.75,y0+.95,r+.08,gold)
     k.ring(36,r+.35,i=>{k.box(0,0,y1-.95,y1-.55,.36,.8,i%2?green:blue);k.box(0,.35,y1-.55,y1-.15,.3,1.4,i%2?blue:green)})
     k.ring(12,r+.05,()=>{k.cyl(0,0,y0,y1-.9,.2,red);k.box(0,.06,y0+1,y0+1.4,1.6,.1,gold)},{from:15,to:375})
   }
   k.cyl(0,0,13.4,15.4,12.35,red);drum(13.8,15.6,12.4);drum(19.9,22.6,9.9);drum(26.6,29.3,7.6)
   roofs.forEach((line,j)=>{
     const [y,r]=line[0]
     k.cyl(0,0,y-.32,y,r-.35,near?green:red,{top:r-.05});if(near)k.cyl(0,0,y-.1,y+.08,r,gold)
     const l=near?line:[line[0],line.at(-1)];l.forEach(([a,b],i)=>{if(i)k.cyl(0,0,i===1?a-(a-l[0][0]):l[i-1][0],a,l[i-1][1],tile,{top:b})})
     if(!near)return
     // Ribs of half round tiles, each with a disc at the eaves.
     const n=[72,60,48][j]
     k.ring(n,0,i=>{for(let q=1;q<line.length;q++){if(q>(j===2?2:4)&&i%4||j===2&&q===2&&i%2)continue;const [a,b]=line[q-1],[c,d]=line[q];if(j<2&&q%2)continue;const [e,f]=j<2?line[q-2]:[a,b];k.bar([0,e+.05,f],[0,c+.05,d],.11,rib)}})
     k.ring(n/2,r-.02,()=>k.ball(0,y,0,.13,.14,.06,tile))
     k.cyl(0,0,line.at(-1)[0]-.15,line.at(-1)[0]+.25,line.at(-1)[1]+.25,j<2?tile:gold)
   })
   // The gilded ball on the roof.
   k.revolve(0,0,near?[[35.1,1.25],[35.5,1.35],[35.8,.8],[36.1,1],[36.6,1.28],[37.2,1.1],[37.6,.55],[38,.12]]:[[35.1,1.3],[36.6,1.25],[38,.2]],gold)
   // The name of the hall under the topmost eaves.
   if(near)k.at(0,28.05,8.35,0,()=>{k.box(0,0,-.9,.9,1.5,.25,gold,{tilt:12});k.box(0,.12,-.75,.75,1.2,.12,blue,{tilt:12});for(let i=0;i<3;i++)k.box(0,.22+.0*i,-.55+i*.42,-.28+i*.42,.42,.08,gold)})
   if(near)k.at(0,0,0,0,()=>k.close(0,8,20,()=>{for(let j=0;j<14;j++)k.cyl(0,0,6.02+.0*j,6.03+.002*j,14.9+j*1.05,j%2?pave:marble,{hole:.985});k.ring(36,22,()=>k.box(0,0,6,6.02,.03,15,pave))},30))
 }
}
