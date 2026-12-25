// The Petronas Towers. Each floor is a star of two squares with a round bay in every
// inner corner. Bands of steel shade the windows, a bridge joins the two at 170 m.
const glass='glass-tinted #55656c',steel='stainless-steel #cfd3d3',dull='stainless-steel #b4babb',stone='granite-grey #a59f97',half=53.65
// [from, to, distance of the points of the star]
const tiers=[[0,241,28.6],[241,295,26.8],[295,325,23.8],[325,355,19],[355,370,12.8]]
export default {
 id:'petronas-towers',name:'Petronas Towers',words:'petronas twin towers klcc kuala lumpur malaysia',city:'Kuala Lumpur',country:'Malaysia',
 at:[3.157919,101.711791],heading:319.3,year:1998,foot:{w:166,l:112},sea:35,
 source:'Cesar Pelli & Associates and Council on Tall Buildings and Urban Habitat (451.9 m, 88 floors, bridge of 58.4 m at 170 m); plan and heights of the steps from OpenStreetMap',
 dims:[{what:'height',m:451.9,along:'y'},{what:'width of a tower to the 60th floor (OpenStreetMap)',m:58.2,along:'v',from:190,to:238},{what:'width of both (OpenStreetMap)',m:165.5,along:'u',from:190,to:238}],
 view:{eye:[40,1.7,330],look:[0,205,0],lens:20,hour:18.5,near:[0,1.7,34]},
 build(k){
   const near=k.level>0
   k.mirror(()=>k.at(half,0,0,-7,()=>{
     const star=(y0,y1,r,look,more=0)=>{const a=r*Math.SQRT2+more;for(const t of [0,45])k.box(0,0,y0,y1,a,a,look,{turn:t})}
     for(const [y0,y1,r] of tiers){
       if(near)for(const t of [0,45])k.wall(0,0,y0,y1,r*Math.SQRT2,r*Math.SQRT2,'stainless-steel #9fa8ab',{style:'ribbon',rise:4,pitch:2,use:'office',turn:t})
       else star(y0,y1,r,dull)
       k.ring(near?8:4,r*.8,()=>k.cyl(0,0,y0,y1,r*.185,near?glass:dull),{from:22.5,to:382.5})
       if(!near)continue
       // Sunshades: a blade of steel at every second floor.
       const n=Math.round((y1-y0)/8.1)
       for(let i=1;i<=n;i++){const y=y0+(y1-y0)*i/n;star(y-.75,y,r,steel,.9);k.ring(8,r*.8,()=>k.cyl(0,0,y-.75,y,r*.185+.4,steel),{from:22.5,to:382.5})}
       star(y1-.2,y1+1.3,r,steel,.5)
     }
     // The head: rings that grow smaller, a mast with a ball of 14 rings.
     k.cyl(0,0,370,380,8.6,near?glass:dull,{top:7});k.cyl(0,0,380,391,5.9,steel,{top:4.6});if(near){for(let i=0;i<4;i++)k.cyl(0,0,371+i*2.6,371.7+i*2.6,8.9-i*.4,steel);k.ring(8,0,()=>k.beam([0,370,9.2],[0,392,4],.5,steel,.8))}
     k.cyl(0,0,391,401,3.7,steel,{top:2.8});k.cyl(0,0,401,436,2.1,steel,{top:.9});if(near)for(let i=0;i<10;i++)k.cyl(0,0,394+i*4,394.8+i*4,(i<2?4.1:2.9)-i*.14,steel)
     k.ball(0,438,0,2.4,2.4,2.4,steel);k.cyl(0,0,440,451.9,.35,steel,{top:.12})
     // The round neighbour of 44 floors before each tower.
     k.cyl(0,43.2,0,184,11.1,near?glass:dull);k.box(0,31,0,175,14,12,near?glass:dull);if(near){for(let i=1;i<=22;i++){k.cyl(0,43.2,i*8.1-.75,i*8.1,11.5,steel);if(i<22)k.box(0,31,i*8.1-.75,i*8.1,14.7,12,steel)}k.cyl(0,43.2,184,185,9.6,steel)}
     if(!near)return
     // The foot: columns of stone, a canopy, doors.
     k.ring(16,26.4,()=>{k.cyl(0,0,0,9.4,1.25,stone);k.cyl(0,0,9.4,10.2,1.7,steel)});k.cyl(0,0,10.2,11.6,30.4,steel);k.cyl(0,0,0,10,23.4,'glass-tinted #39464c')
     k.box(0,57,4,4.5,12,8,steel);for(const s of [-1,1])k.cyl(s*5,60,0,4,.25,steel);k.cyl(0,0,0,.45,30.6,'granite-grey #8d8880')
   }))
   // The bridge, two storeys, on a flat arch of two legs that stand on the 29th floor.
   k.box(0,0,170,171,58.4,5.2,steel);k.box(0,0,171,178.4,58.4,4.6,near?glass:dull);k.box(0,0,178.4,179.3,58.4,5.4,steel)
   for(const s of [-1,1])k.bar([s*1.6,169,0],[s*26,117,0],near?.85:1.4,steel)
   if(near){k.box(0,0,174.5,174.9,58.4,4.8,steel);for(let i=0;i<=20;i++)k.box((i-10)*2.8,0,171,178.4,.24,4.9,steel);k.cyl(0,0,166.8,170.2,1.7,steel);k.ball(0,168.4,0,2,2,2,steel);for(const s of [-1,1])k.ball(s*26,117,0,1.6,1.6,1.6,steel)
     // The hall between the towers.
     k.box(0,-6,0,9,58,20,'glass-tinted #44525a');k.box(0,-6,9,10.4,60,23,steel);for(let i=0;i<=12;i++)k.box((i-6)*4.8,4.2,0,9,.4,.5,steel);k.box(0,5.4,3.6,4,16,3,steel);k.box(0,0,0,.3,80,34,stone)}
 }
}
