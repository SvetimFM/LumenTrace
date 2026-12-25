// The Campanile of San Marco with Sansovino's Loggetta at its foot. A plain
// shaft of brick with flutes, a white belfry, a cube of brick with the lions, a
// spire of green copper and the gilded archangel who turns with the wind.
const brick='brick-red #a85a3a|a2553a|ae6240|9d5036',groove='brick-red #6f3726',white='limestone #e2dacb|dbd2c0|e6dfd2',edge='limestone #e2dacb',old='limestone #c9bfab',deep='limestone #211d1a',copper='copper-patina #7fa695',gold='gold #d3a53c',red='marble-dark #a4584c',carved='marble-white #ddd3c2'
const sq=(y,r)=>[[r,y,r],[r,y,-r],[-r,y,-r],[-r,y,r]]
export default {
 id:'st-marks-campanile',name:"St Mark's Campanile",words:'campanile di san marco bell tower saint mark venice',city:'Venice',country:'Italy',
 at:[45.434037,12.339044],heading:70.4,year:1912,sea:1,foot:{p:[[-6.8,-6.8],[6.8,-6.8],[6.8,6.6],[7.7,6.6],[7.7,17.6],[-7.7,17.6],[-7.7,6.6],[-6.8,6.6]]},
 source:"Procuratoria di San Marco, Bell tower (shaft of 12 m a side and 53.75 m high); Encyclopaedia Britannica and Wikipedia, St Mark's Campanile (98.6 m)",
 dims:[{what:'height',m:98.6,along:'y'},{what:'width of the shaft',m:12,along:'u',from:20,to:40},{what:'depth of the shaft',m:12,along:'v',from:20,to:40},{what:'height of the shaft',m:53.75,along:'y',from:0,to:53.76}],
 view:{eye:[-24,1.7,92],look:[0,46,0],lens:24,hour:9,near:[-5,1.7,20]},
 build(k){
   const near=k.level>0
   k.box(0,0,0,.5,13.5,13.5,old);k.box(0,0,.5,1.7,12.9,12.9,white);k.box(0,0,1.7,53.75,near?11.5:12,near?11.5:12,brick)
   k.box(0,0,53.75,54.5,12.3,12.3,white);k.box(0,0,54.5,55.3,12.9,12.9,edge);k.box(0,0,55.3,56.4,12,12,white)
   k.box(0,0,56.4,62.6,9,9,deep);k.box(0,0,62.2,64,12,12,white);k.box(0,0,64,64.7,12.7,12.7,edge);k.box(0,0,64.7,65.1,13.2,13.2,edge)
   k.box(0,0,65.1,75.4,9.9,9.9,brick);k.box(0,0,75.4,76.2,10.5,10.5,edge);k.box(0,0,76.2,77,11.3,11.3,edge)
   k.loft([sq(77,5.15),sq(94.6,.42)],copper)
   // The archangel Gabriel, blessing, a lily in his hand.
   k.cyl(0,0,94.4,95.1,.5,edge,{top:.42});k.ball(0,95.3,0,.42,.35,.42,gold);k.figure(0,95.5,0,3.1,gold,{left:[-.12,.95,.2],right:[.2,.55,.16],arm:.045})
   for(const s of [-1,1]){k.beam([s*.2,97,-.25],[s*1.15,98.1,-.65],.75,gold,.09);k.beam([s*.45,96.4,-.3],[s*.95,97.4,-.6],.5,gold,.08)}
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     k.bar([5.15,77,5.15],[.42,94.7,.42],near?.17:.25,edge)
     // Four arches to each side of the belfry.
     if(!near){for(const u of [-5.4,-2.2,0,2.2,5.4])k.box(u,5.6,56.4,62.3,Math.abs(u)>5?1.2:.7,.7,edge);return}
     // ---- the shaft: broad strips with a pair of grooves between them
     for(let i=0;i<4;i++){const w=2.5,u=(i-1.5)*3.02;k.box(u,5.85,1.7,52.3,w,.3,brick);k.arch(u,5.99,51.6,52.3,53.75,3.02,2.1,.3,edge,{n:4})}
     for(let i=0;i<3;i++){k.box((i-1)*3.02,5.76,1.7,52.4,.16,.24,brick);k.box((i-1)*3.02,5.752,1.7,52.4,.5,.02,groove)}
     k.box(5.88,5.88,1.7,53.75,.24,.24,brick)
     k.box(0,6.5,.95,1.7,13,.12,edge)
     // Windows light the ramp inside, higher by one bend on each side.
     for(let i=0;i<7;i++){const y=6.4+i*6.9+t*1.7;if(y<50){k.box(4.53,6.02,y-.25,y+1.55,1.15,.12,edge);k.filled(4.53,6.09,y,y+1,.55,deep,{n:2,deep:.05});k.disc(4.53,y+1.5,6,.57,.12,edge)}}
     // ---- the white cornices
     for(let i=0;i<13;i++)k.box((i-6)*.95,6.3,54.05,54.55,.35,.5,edge)
     k.box(0,6.1,55.5,56.1,12.3,.3,old)
     // ---- the belfry
     k.box(5.5,5.5,56.4,62.3,1.1,1.1,white);k.box(5.55,5.55,56.4,62.3,.7,1.25,edge)
     k.arcade(4,[-4.95,6],[4.95,6],57.5,60.3,62.25,1.75,1.1,white,{n:5,piers:false})
     for(let i=0;i<5;i++)for(const v of [5.75,5.15]){const u=(i-2)*2.475;if(i%4===0&&v<5.5)continue
       k.cyl(u,v,57.6,59.75,.24,i%2?'marble-dark #5b7565':edge,{top:.21});k.cyl(u,v,59.75,60.3,.24,edge,{top:.42});k.box(u,v,57.4,57.6,.62,.55,edge)}
     for(let i=0;i<5;i++)k.box((i-2)*2.475,5.45,60.3,62.25,.725,1.1,white)
     k.box(0,5.5,56.4,57.4,10.2,.8,white);k.balustrade([-4.9,5.95],[4.9,5.95],56.5,edge,{high:.95,every:.35})
     for(let i=0;i<4;i++)k.outline((i-1.5)*2.475,6.03,60.2,60.3,1.85,.07,edge,{n:5})
     for(let i=0;i<15;i++)k.box((i-7)*.86,6.25,63.55,64.05,.32,.5,edge)
     k.box(0,6.05,62.6,62.85,12.2,.3,edge)
     k.balustrade([-6.1,6.1],[6.1,6.1],65.1,edge,{high:1.1,every:.5});k.box(6.1,6.1,65.1,66.4,.6,.6,edge)
     // ---- the cube: a lion on two sides, Justice on the others
     k.box(4.55,5.02,65.1,75.4,.8,.2,edge);k.box(-4.55,5.02,65.1,75.4,.8,.2,edge);k.box(0,5.02,74.6,75.4,9.9,.25,edge);k.box(0,5.02,66.6,67.4,9,.25,edge)
     if(t%2){k.box(0,5,67.4,68.6,3,.6,edge);k.figure(0,68.6,5.3,5.2,edge,{left:[-.32,.72,.05],right:[.3,.95,.05]});k.bar([1.5,73.5,5.55],[1.5,75.3,5.55],.09,edge);for(const s of [-1,1]){k.ball(s*1.3,69,5.3,1.2,.7,.35,edge);k.ball(s*2.1,69.9,5.3,.45,.5,.4,edge)}}
     else{
       k.box(0,5,68,68.7,7,.6,edge);k.ball(.2,70.9,5.1,2.3,1.05,.42,edge);k.ball(-2.2,71.9,5.2,1,1.15,.5,edge);k.ball(-2.5,71.8,5.6,.55,.5,.3,edge)
       for(const [u,U] of [[-1.6,-2.4],[-1,-.7],[1.6,1.4],[2.1,2.4]])k.limb([u,70.4,5.15],[U,68.9,5.2],.35,edge,{top:.25})
       for(let i=0;i<5;i++)k.limb([-.9+.2*i,71.4,5.1],[.2+.85*i,73.9-.28*i,5.1],.27,edge,{top:.12})
       k.limb([2.3,70.8,5.1],[3.2,72.4,5.1],.14,edge);k.box(-3,5.5,68.7,70.5,1.3,.3,edge)
     }
     for(let i=0;i<13;i++)k.box((i-6)*.85,5.35,75.9,76.25,.3,.4,edge)
     // Seams of the copper sheets.
     for(let i=1;i<9;i++){const y=77+i*2,r=5.15-(5.15-.42)*(y-77)/17.6;k.box(0,r,y,y+.07,2*r,.05,'copper-patina #6b9282')}
     for(const s of [-.5,0,.5])k.bar([s*5.15,77,5.15],[s*.42,94.6,.42],.05,'copper-patina #6b9282')
   })
   // ---- the Loggetta: three arches between columns, a carved attic, a terrace
   k.box(0,9.1,0,.75,15.2,5.6,old);k.box(0,8.9,.75,near?6:9,14.2,4.7,white)
   k.box(0,14.6,0,near?.12:1.4,15.2,5.8,old)
   if(!near)return
   k.box(0,8.9,6,8,14.2,4.7,carved);k.box(0,8.9,8,8.3,15,5.5,edge);k.box(0,9,5.6,5.8,14.8,5.2,edge);k.box(0,9,5.8,6.1,15.1,5.5,edge)
   for(const s of [-1,0,1]){
     const u=s*4.55
     k.filled(u,11.27,.75,3.6,2.1,deep,{n:6});k.outline(u,11.3,.75,3.6,2.35,.13,edge);k.box(u,11.35,4.65,5.2,.5,.35,edge)
     k.box(u,11.3,.75,2.9,.08,.08,'bronze');for(let i=0;i<4;i++)k.box(u,11.32,1.1+.6*i,1.14+.6*i,2,.05,'bronze')
     k.box(u,11.33,6.3,7.75,3.1,.12,edge);k.box(u,11.36,6.42,7.62,2.8,.12,'marble-white #c9bda9')
     for(let i=0;i<5;i++){k.ball(u+(i-2)*.52,6.95,11.45,.2,.45,.1,edge);k.ball(u+(i-2)*.52+.05,7.42,11.5,.11,.13,.1,edge)}
   }
   for(const s of [-1,1])for(const [u] of [[1.55],[2.95],[6.15],[7]]){
     k.box(s*u,11.55,.75,1.5,.62,.75,red);k.cyl(s*u,11.62,1.5,4.9,.23,u>2&&u<6.5?red:'marble-dark #6f7a6c',{top:.2});k.cyl(s*u,11.62,4.9,5.35,.2,edge,{top:.33});k.box(s*u,11.55,5.35,6.1,.72,.7,edge)
     k.box(s*u,11.42,6.2,8,.5,.25,edge)
   }
   for(const s of [-1,1]){
     // Bronze gods stand in niches between the columns.
     k.filled(s*2.25,11.26,2,3.7,.72,'marble-white #8e8272',{n:3});k.figure(s*2.25,2,11.45,1.5,'bronze #4c4334');k.filled(s*6.58,11.26,2,3.7,.5,'marble-white #8e8272',{n:3})
     k.at(0,0,8.9,90*s,()=>{k.filled(0,7.12,.75,3.4,2,deep,{n:5});k.outline(0,7.15,.75,3.4,2.2,.12,edge);k.disc(0,5.1,7.12,.42,.1,deep);for(const q of [-1,1])k.box(q*1.9,7.2,.75,8,.4,.25,edge)})
     k.box(s*4.6,17.2,.12,1.5,5.6,.4,red);k.box(s*4.6,17.2,1.5,1.7,5.7,.55,edge);k.box(s*7.35,14.4,.12,1.5,.4,5.4,red);k.box(s*7.35,14.4,1.5,1.7,.55,5.5,edge)
     k.box(s*1.75,17.2,.12,1.9,.5,.55,edge);k.box(s*7.35,17.2,.12,1.9,.6,.6,edge)
     k.balustrade([s*7.2,6.7],[s*7.2,11.2],8.3,edge,{high:.9,every:.35})
     // The bronze gates of 1735.
     k.box(s*.72,17.2,.3,1.7,1.35,.06,'bronze #54482f')
   }
   k.steps(0,13,.12,5,2.6,4,.155,.35,old,{side:true})
   k.balustrade([-7.2,11.3],[7.2,11.3],8.3,edge,{high:.9,every:.35})
   k.close(0,1.7,7,()=>{for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let y=1.8;y<11;y+=.16)for(let i=0;i<4;i++)k.box((i-1.5)*3.02,6.002,y,y+.018,2.48,.012,'lime-render #b79a80')})})
 }
}
