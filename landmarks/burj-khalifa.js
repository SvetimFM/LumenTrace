// Burj Khalifa. Three wings around a core, like a desert flower in plan. One wing after the
// other ends in a terrace, so the steps climb in a spiral, and at last only the core goes on.
const glass='glass-tinted #7f929e',nose='glass-tinted #8a9daa|7f929e|93a5b0',steel='stainless-steel #c3c9cd',fin='stainless-steel #d3d8da',belt='glass-tinted #3d4850',stone='limestone #c9bda6'
const reach=j=>43.3-4.4*j,wide=j=>21+.9*j,top=(w,j)=>86+(3*j+w)*19.1
// Floors for machines, which show as dark belts.
const belts=[78,154,233,312,390,461,532]
export default {
 id:'burj-khalifa',name:'Burj Khalifa',words:'burj dubai khalifa tallest building in the world',city:'Dubai',country:'United Arab Emirates',
 at:[25.197220,55.274155],heading:305,year:2010,foot:{r:66},sea:5,
 source:'Emaar and Skidmore, Owings & Merrill (828 m, highest floor in use at 585 m, 26 terraces in a spiral); Council on Tall Buildings and Urban Habitat',
 dims:[{what:'height',m:828,along:'y'},{what:'width across two wings (OpenStreetMap)',m:91.8,along:'u',from:45,to:60}],
 view:{eye:[157,1.7,-432],look:[0,345,0],lens:16,hour:9,near:[4,1.7,72]},
 build(k){
   const near=k.level>0
   for(let w=0;w<3;w++)k.at(0,0,0,120*w,()=>{
     for(let j=0;j<9;j++){
       if(!near&&j%2)continue
       const R=reach(j),r=near?j<8?reach(j+1):0:Math.max(0,reach(j+2)),W=wide(j),H=top(w,j),below=j?top(w,j-1):0
       k.wall(0,(R+r)/2,0,H,W,R-r,glass,{style:'curtain',rise:3.2,pitch:1.4,use:j<4?'hotel':'living'})
       // Each step ends in a round bay.
       k.cyl(0,R,0,H,W/2,nose,{deep:.72})
       if(!near)continue
       k.box(0,(R+r)/2,H,H+1.3,W+.5,R-r,steel);k.cyl(0,R,H,H+1.3,W/2+.25,steel,{deep:.72,hole:.9})
       // Upright fins of steel along the sides and around the bay.
       for(const s of [-1,1])for(let i=0;i<3;i++)k.box(s*(W/2+.18),r+(R-r)*(i+.5)/3,0,H+1.3,.36,.24,fin)
       for(let i=-3;i<=3;i++){const a=i*24*Math.PI/180;k.box((W/2+.12)*Math.sin(a),R+(W/2*.72+.12)*Math.cos(a),below,H+1.3,.28,.34,fin,{turn:i*24})}
       // Lines of the floors on the part of the bay that shows.
       for(let y=below+6.4;y<H;y+=6.4)k.cyl(0,R,y,y+.4,W/2+.1,steel,{deep:.72})
       for(const y of belts)if(y<H-4&&y>below-70){k.box(0,(R+r)/2,y,y+6,W+.22,R-r,belt);if(y>below)k.cyl(0,R,y,y+6,W/2+.16,belt,{deep:.72})}
     }
     if(!near){k.cyl(0,55,0,9.3,14.5,glass,{deep:.8});return}
     // The way in at the end of each wing: a pavilion of glass under a disc.
     k.cyl(0,55,0,8.2,12.5,'glass-tinted #5d6e78',{deep:.8});k.cyl(0,55,8.2,9.3,14.5,steel,{deep:.8})
     k.ring(1,0,()=>{for(let i=-6;i<=6;i++){const a=i*13*Math.PI/180;k.box(12.6*Math.sin(a),55+10.1*Math.cos(a),0,8.2,.22,.3,fin,{turn:i*13})}})
     k.box(0,64.8,0,3.2,4,1.6,'glass-clear');k.box(0,65,3.2,3.6,5.2,2.2,steel)
     for(const s of [-1,1])k.box(s*15,36,0,1.1,5,34,stone)
   })
   k.cyl(0,0,0,9,30,near?'glass-tinted #66777f':glass)
   // The core, a hexagon, ends at 585 m. Steel from there to the tip.
   k.cyl(0,0,0,near?588:590,11.6,glass)
   if(near)k.ring(18,11.7,()=>k.box(0,0,430,589,.24,.4,fin))
   const mast=[[588,626,8.6],[626,662,6.7],[662,698,5],[698,738,3.5],[738,776,2.2],[776,806,1.2],[806,828,.5]]
   for(const [i,[y,Y,r]] of mast.entries()){
     k.cyl(0,0,y,Y,r,i<2?glass:steel);if(!near)continue
     k.cyl(0,0,Y-1,Y,r+.3,steel);if(i<5){k.ring(9,r,()=>k.box(0,.05,y,Y,.3,.35,fin));for(let h=y+5;h<Y;h+=6)k.cyl(0,0,h,h+.5,r+.12,steel)}
     // The spiral goes on: three buttresses of which each ends at its own height.
     if(i<4)k.ring(3,r+.9,j=>k.cyl(0,0,y-6,y+9+j*10,r*.42,i<2?nose:steel))
   }
 }
}
