// San Marco. A Greek cross under five domes of lead, and before it a front of
// marble in two storeys: five deep portals with mosaics, a terrace with the four
// horses, five lunettes under ogee gables that are crowned with leaves and saints.
import {archLine} from '../landmark-kit.js?v=1f299a82ae99'
const marble='marble-white #d6cbb9|cabdaa|c4b6a4|ddd4c5',white='marble-white #e4ddd0',slab='marble-dark #8f8a80|a3756a|7d8479|b09c86|8d7b74',brick='brick-red #a87257|b17d60',lead='lead #9a9d9b|a2a4a0',seam='lead #83888a',mosaic='ceramic-tile #c79f49|bd9340|cfa955',gold='gold #d0a040',deep='limestone #1f1a17',shaft='marble-dark #6d4a44|8a8f86|a9a59a|5c6b5f|b3a893',bronze='bronze #54472f'
const robes=['ceramic-tile #3b5a86','ceramic-tile #8d3a35','ceramic-tile #e3dccb','ceramic-tile #4d7259'],night='ceramic-tile #28467e'
// The domes: [right, ahead, radius, how high the drum begins, height of the shell, top of its cross].
const domes=[[0,-4,8,23.4,9.2,43],[0,17.2,7.4,22.6,8.2,38.6],[0,-24.4,6.5,22.4,7.3,37],[-20.8,-4,6.6,22.4,7.4,37.2],[20.8,-4,6.6,22.4,7.4,37.2]]
export default {
 id:'st-marks-basilica',name:"St Mark's Basilica",words:'basilica di san marco saint mark church venice golden church',city:'Venice',country:'Italy',
 at:[45.434556,12.339803],heading:253.2,year:1094,sea:1,foot:{p:[[-26.2,38.6],[26.2,38.6],[26.2,12],[31.6,12],[31.6,-20],[17,-20],[17,-38.6],[-17,-38.6],[-17,-20],[-34,-20],[-34,16],[-26.2,16]]},
 source:'Procuratoria di San Marco, dimensions of the basilica (76.5 m long, 62.6 m wide at the transept, front 51.8 m, dome 43 m outside)',
 dims:[{what:'height',m:43,along:'y'},{what:'length',m:76.5,along:'v',from:2,to:12},{what:'width of the transept',m:62.6,along:'u',from:13,to:18}],
 view:{eye:[9,1.7,92],look:[0,17,0],lens:28,hour:17,near:[4.4,1.7,43]},
 build(k){
   const near=k.level>0
   // ---- the bodies: porch, nave with its aisles, transept, choir and apses
   k.box(0,near?31.6:32.6,0,near?8.4:12.7,near?44:51.8,near?8:11.2,marble);k.box(0,31.6,8.4,12.4,near?45:51,8,marble);k.box(0,18.2,0,12.7,near?51:51.8,16.4,marble)
   k.box(0,31.5,12.4,12.75,51.8,13.4,white);k.box(0,12,12.7,18.6,43,39,marble);k.box(0,-4,0,18.6,62.4,27,marble);k.box(0,-22,0,17.6,33,24,brick)
   k.cyl(0,-29,0,15.6,9.25,brick);k.cyl(0,-29,15.6,18,9.6,lead,{top:2});for(const s of [-1,1]){k.cyl(s*12,-31,0,11,4.6,brick);k.cyl(s*12,-31,11,13.4,4.9,lead,{top:.4})}
   k.box(-29.6,9.8,0,11.6,8.4,12,slab)
   // Barrel roofs run along both arms of the cross and end in round gables of brick.
   k.bar([0,17.6,30.6],[0,17.6,-32],6.9,lead);k.bar([-30.9,17.6,-4],[30.9,17.6,-4],6.9,lead)
   for(const s of [-1,1]){k.bar([s*10.6,17,30],[s*10.6,17,-17],3.9,lead);if(near)for(const v of [-14.4,6.4])k.bar([s*30,17,v],[s*8,17,v],3.6,lead)
     k.at(0,0,-4,90*s,()=>{k.disc(0,17.6,31.05,6.6,.3,brick);k.disc(0,17.6,31.1,7,.4,white,{hole:.93});if(near)for(const [u,h] of [[-3.1,2.4],[0,3.8],[3.1,2.4]])k.filled(u,31.24,15,15.6+h,1.7,deep,{n:3})})}
   // ---- the domes: a drum with small windows, the wooden shell, a ribbed lantern, a cross of rays
   for(const [u,v,r,y,h,top] of domes){
     k.box(u,v,17.6,y,2*r+.8,2*r+.8,brick);k.cyl(u,v,y,y+2,r-.15,brick);k.cyl(u,v,y+1.9,y+2.3,r+.25,lead)
     k.ball(u,y+2.2,v,r,h,r,lead)
     const Y=y+2.2+h,q=r*.2
     k.cyl(u,v,Y-.35,Y+1.1,q*.72,lead)
     k.revolve(u,v,[[Y+1,q*.8],[Y+1.5,q*1.12],[Y+2.3,q*1.1],[Y+3.1,q*.55],[Y+4,.12]].slice(near?0:2),lead)
     k.cyl(u,v,Y+3.9,top,.09,gold);k.ball(u,Y+4.2,v,.26,.26,.26,gold)
     if(!near)continue
     k.at(u,0,v,0,()=>{
       k.ring(16,r-.12,()=>{k.box(0,0,y+.3,y+1.4,.8,.08,deep)})
       k.ring(16,1,()=>{for(let j=0;j<2;j++){const p=j=>{const t=j/2*1.42;return [0,y+2.2+h*Math.sin(t)*1.004,(r+.02)*Math.cos(t)*1.002-1]};k.bar(p(j),p(j+1),.07,seam)}})
       k.ring(10,q*1.08,()=>k.limb([0,Y+1.4,0],[0,Y+2.5,-.02],.09,seam))
       const c=top-.75;for(let i=0;i<4;i++){const a=i*Math.PI/4;k.bar([-.75*Math.cos(a),c+.6*Math.sin(a),0],[.75*Math.cos(a),c-.6*Math.sin(a),0],.045,gold)}
       for(const s of [-1,1]){k.ball(s*.75,c,0,.11,.11,.11,gold);k.ball(s*.53,c+.45,0,.11,.11,.11,gold);k.ball(s*.53,c-.45,0,.11,.11,.11,gold)}
     })
   }
   // An ogee gable over a lunette: w wide, its arch springs at y.
   const crest=(u,v,y,w,rise,back,statue,plain)=>{
     if(!near){k.box(u,v-.5,12.7,y+w/2,w,1,marble);k.gable(u,v-.5,y+w*.4,rise*.72,w,1,white);return}
     k.filled(u,v-.6,12.7,y,w+1.3,marble,{kind:'ogee',rise,n:4,deep:.9})
     k.filled(u,v-.12,12.8,y,w,back,{n:5});k.outline(u,v,12.8,y,w+.15,.2,white,{n:6})
     const line=archLine('ogee',w+1.4,rise,plain?4:7)
     for(const s of [-1,1])for(let j=1;j<line.length;j++){
       const [a,b]=line[j-1],[A,B]=line[j],l=Math.hypot(A-a,B-b)
       k.beam([u+s*a,y+b,v-.15],[u+s*A,y+B,v-.15],.34,white,.5)
       if(j>1&&!plain)for(const t of l>1?[.25,.75]:[.5]){const x=a+(A-a)*t+.25,h=y+b+(B-b)*t+.4;k.ball(u+s*x,h,v-.15,.36,.6,.2,white)}
     }
     k.cyl(u,v-.15,y+rise-.1,y+rise+.5,.4,white,{top:.55});if(plain)k.ball(u,y+rise+1.1,v-.15,.35,.8,.25,white);else k.figure(u,y+rise+.5,v-.15,statue,white,{left:[-.12,.62,.12],right:[.2,.6,.14]})
   }
   // Figures of a mosaic in a lunette of radius r over y.
   const scene=(u,v,y,r,m)=>{for(let i=0;i<m;i++){const t=(i-(m-1)/2)/m*1.7,h=r*(.78-.32*t*t),x=u+t*r*.86;k.cyl(x,v,y+.1,y+.1+h*.72,r*.075,robes[(i*3+m)%4],{top:r*.05,deep:.5});k.ball(x,y+.1+h*.83,v,r*.058,r*.08,.07,'ceramic-tile #c99f7e');k.disc(x,y+.1+h*.84,v-.03,r*.12,.04,'ceramic-tile #e2bf63')}}
   const post=(u,v,y,Y,r=.24)=>{k.cyl(u,v,y,Y-.5,r,shaft,{top:r*.88});k.cyl(u,v,Y-.5,Y,r*.85,white,{top:r*1.5});k.box(u,v,y-.2,y,r*3,r*3,white)}
   // One portal of the lower storey: a wall with its arch, a niche, a door, gold above.
   const portal=(u,v,w,spring,W,main)=>{
     const r=w/2,back=v-3
     k.arch(u,v,0,spring,Math.max(12.4,spring+r+.12),W,w,3,marble,{n:6})
     k.outline(u,v+.06,spring,spring+.01,w+.3,.2,white,{n:7});k.outline(u,v+.03,spring,spring+.01,w+1.15,.14,white,{n:7})
     k.filled(u,back+.08,spring-.1,spring,w-.05,mosaic,{n:5});scene(u,back+.2,spring,r*.9,main?7:5)
     k.box(u,back+.1,0,spring-.1,w,.25,slab);k.box(u,back+.3,spring-.45,spring-.05,w,.5,white);k.box(u,back+.25,4.1,4.45,w,.4,white)
     if(main){k.box(u,back+.35,0,4.1,3.2,.12,deep);for(const s of [-1,1])k.box(u+s*.8,back+.44,.1,4,1.5,.1,bronze);k.gable(u,back+.5,4.45,1.1,5.2,.5,white)
       for(const q of [.72,.86])k.outline(u,back+.9+q,spring,spring+.01,w*q,.18,white,{n:8})}
     else{k.box(u,back+.35,0,3,1.9,.12,deep);k.box(u,back+.4,.1,2.9,1.6,.08,bronze);k.filled(u,back+.3,4.6,6,1.6,deep,{kind:'ogee',n:3});k.outline(u,back+.4,4.6,6,1.7,.08,white,{kind:'ogee',n:3})}
     // Columns stand in the depth of the portal in two storeys.
     for(const s of [-1,1])for(let j=0;j<3;j++){const x=u+s*(r-.05-j*.25),z=v-.55-j*.85;post(x,z,.5,3.7);post(x,z,4.5,spring-.35)}
   }
   const bays=[[0,9.6,7.7,1],[-10.3,6.7,7.9],[10.3,6.7,7.9],[-18.7,6.7,7.9],[18.7,6.7,7.9]],v=38
   if(!near){
     for(const [u,w,y] of bays){k.box(u,38.24,0,y+w*.4,w*.9,.06,deep);crest(u,34.8,16.4,u?6.6:9.4,u?7.2:9.4)}
     for(const s of [-1,1])for(const u of [5.8,14.6,23.6])k.pyramid(s*u,34.6,18,9,1.8,1.8,white)
     k.box(0,37.9,12.7,13.7,51.6,.4,white);return
   }
   // ---- the west front
   for(const [u,w,y,main] of bays)portal(u,v,w,y,main?13:u*u>200?7.7:7.6,main)
   for(const s of [-1,1]){k.box(s*22.9,36.5,0,12.4,1.1,3,marble);k.arch(s*24.65,38,0,6.6,12.4,2.45,1.6,3,marble,{n:5});k.box(s*24.65,33.3,0,12.4,2.45,4,marble);k.box(s*24.65,35.4,0,9,1.6,.2,deep)}
   // Clusters of columns before the piers, and carved saints between the arches.
   for(const s of [-1,1])for(const [m,n] of [[5.95,3],[14.5,3],[22.75,2]])for(let i=0;i<n;i++){const u=s*(m+(i-(n-1)/2)*.62);post(u,38.02,.6,3.75,.2);post(u,37.95,4.7,7.7,.18);if(!i){k.box(s*m,38,0,.4,n*.62+.4,.5,white);k.box(s*m,38,3.75,4.45,n*.62+.45,.5,white);k.box(s*m,37.95,7.7,8.1,n*.62+.4,.5,white);k.box(s*m,38.02,8.8,10.9,1.1,.12,slab);k.ball(s*m,9.9,38.1,.32,.8,.14,white)}}
   for(let i=0;i<35;i++)k.box((i-17)*1.47,38,12.15,12.5,.34,.48,white)
   k.box(0,38,12.45,12.85,51.8,.45,white);k.balustrade([-25.7,38],[25.7,38],12.8,white,{high:1,every:.32})
   // ---- the upper storey
   k.box(0,32,12.7,18.4,49,4,marble)
   for(const [u,,,main] of bays){
     const W=main?9.4:6.6
     crest(u,34.8,16.4,W,main?9.4:7,main?deep:mosaic,main?2.7:2)
     if(!main){scene(u,34.8,15.6,2.9,6);k.box(u,34.75,12.8,15.4,W,.1,slab);for(let i=0;i<5;i++)k.cyl(u+(i-2)*1.45,34.95,12.8,15.3,.14,white);k.box(u,34.9,15.3,15.6,W,.35,white)}
     else{
       // The great window, and over it the lion of gold on a sky of stars.
       for(let i=1;i<6;i++)k.box(u-W/2+i*W/6,34.85,12.8,19.4-Math.abs(i-3)*.9,.12,.15,white);for(const h of [14.6,16.4,18.2])k.box(u,34.85,h,h+.12,W-.5,.12,white)
       k.filled(0,34.55,21.6,22.4,4.4,night,{kind:'pointed',rise:2.2,n:4});k.ball(.1,22.6,34.7,1.15,.42,.2,gold);k.ball(-1,23,34.75,.45,.5,.25,gold);for(let i=0;i<3;i++)k.limb([.1,22.8,34.68],[.6+i*.5,23.7-.3*i,34.68],.14,gold);k.box(-1.5,34.7,21.9,22.7,.5,.1,gold)
       for(let i=0;i<9;i++)k.ball((i-4)*.42,24.1-Math.abs(i-4)*.35,34.66,.06,.06,.05,gold)
     }
   }
   // Between the gables stand little temples, each with a saint and a spire.
   for(const s of [-1,1])for(const u of [5.85,14.6,23.7])k.at(s*u,0,34.4,0,()=>{
     k.box(0,0,12.7,18.6,1.5,1.7,marble);k.box(0,0,18.6,18.9,1.9,1.9,white)
     for(const a of [-.62,.62])for(const b of [-.62,.62])k.cyl(a,b,18.9,21.2,.13,white)
     k.box(0,0,21.2,21.6,1.8,1.8,white);k.pyramid(0,0,21.6,5.6,1.5,1.5,lead);for(const a of [-.75,.75])for(const b of [-.75,.75])k.pyramid(a,b,21.6,1.5,.35,.35,white)
     k.ball(0,27.3,0,.16,.2,.16,gold);k.figure(0,18.9,0,1.9,white)
   })
   // The four horses, copies of those that came from Constantinople in 1204.
   for(let i=0;i<4;i++)k.at((i-1.5)*1.75+(i>1?.25:-.25),0,37,0,()=>{
     const h='bronze #9a7838',m=i%2?1:-1
     k.box(0,0,12.8,14,.75,2,white);k.ball(0,15.75,-.05,.42,.45,1,h);k.ball(0,15.95,-.75,.42,.45,.45,h);k.limb([0,15.9,.65],[m*.12,16.95,1.15],.3,h,{top:.19});k.limb([m*.12,16.95,1.1],[m*.2,16.5,1.65],.18,h,{top:.11})
     for(const x of [-.24,.24]){k.limb([x,15.5,-.8],[x,14.7,-.7],.17,h,{top:.09});k.limb([x,14.7,-.7],[x,14.05,-.8],.09,h);if(x*m>0){k.limb([x,15.5,.7],[x,15.05,1.25],.15,h,{top:.09});k.limb([x,15.05,1.25],[x,14.55,1.05],.08,h)}else k.limb([x,15.5,.7],[x,14.05,.75],.15,h,{top:.08})}
     k.limb([0,15.9,-1.1],[0,14.8,-1.35],.1,h);for(const x of [-.09,.09])k.cone(m*.13+x,1.08,17.02,17.25,.06,h)
   })
   // ---- the flanks of the porch, of the same kind
   for(const s of [-1,1])k.at(0,0,24,90*s,()=>{
     for(let i=0;i<3;i++){const u=(i-1)*7.6+(s>0?1.6:-1.6)
       k.filled(u,25.55,.2,7.4,5.4,slab,{n:4});k.outline(u,25.62,.2,7.4,5.6,.2,white,{n:5});k.filled(u,25.62,4.6,7.4,4.2,i%2?mosaic:marble,{n:4});k.box(u,25.62,4.2,4.6,5.4,.25,white);for(const a of [-1,1])post(u+a*3.5,25.5,.5,7,.25)
       crest(u,21.8,16.4,6,6.6,i%2?mosaic:slab,1.8,true)
     }
     k.box(0,25.64,12.45,12.8,26,.5,white);k.balustrade([-14,25.6],[13.4,25.6],12.8,white,{high:1,every:.45})
   })
   // The south treasury in slabs of coloured marble, and the windows of the apse.
   for(let i=0;i<12;i++){k.box(-29.6+(i%4-1.5)*2,15.84,1+(i>>2)*3.5,3.9+(i>>2)*3.5,1.7,.12,slab);k.box(-33.84,9.8+(i%4-1.5)*2.8,1+(i>>2)*3.5,3.9+(i>>2)*3.5,.12,2.4,slab)}
   k.box(-29.6,9.8,11.6,12,8.8,12.4,white)
   for(let i=0;i<9;i++)k.at(0,0,-29,180+(i-4)*20.6,()=>k.filled(0,9.2,5,10,1.5,deep,{n:3}))
   // The pavement before the doors and the slabs behind the columns.
   k.close(4.4,1.7,39,()=>{for(let i=0;i<40;i++)k.box((i-19.5)*1.3,38.35,0,.16,1.24,.6,i%3?white:'marble-dark #8a4d44');for(const [u,w] of bays)for(const s of [-1,1])for(const j of [0,1,2])k.box(u+s*(w/2-.03),38-.55-j*.85,1,3.6,.1,.5,slab)})
 }
}
