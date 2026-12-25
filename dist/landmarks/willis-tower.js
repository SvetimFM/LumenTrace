// The Willis Tower, once the Sears Tower. Nine square tubes tied in a bundle, which end one
// after the other, in black aluminium and bronze glass. The front looks west, to Wacker Drive.
const black='aluminium #2d2c2b|2a2928',glass='glass-tinted #4a4138',belt='aluminium #1c1b1a',white='steel-painted #e2e2de',T=22.86,rise=3.92
// [right 1 north, ahead 1 west, top]: two tubes end at the 50th storey, two at the 66th, three at the 90th.
const tubes=[[1,1,201],[-1,-1,201],[1,-1,270],[-1,1,270],[1,0,368],[-1,0,368],[0,-1,368],[0,0,442.1],[0,1,442.1]]
export default {
 id:'willis-tower',name:'Willis Tower',words:'sears tower chicago skydeck ledge',city:'Chicago',country:'USA',
 at:[41.878738,-87.635961],heading:269,year:1974,foot:{w:69.6,l:69.6},sea:181,
 source:'Skidmore, Owings & Merrill and Council on Tall Buildings and Urban Habitat (442.1 m to the roof, 527 m with the aerials, nine tubes of 75 by 75 feet, 108 storeys)',
 dims:[{what:'height with the aerials',m:527,along:'y'},{what:'width',m:68.58,along:'u',from:20,to:180},{what:'depth',m:68.58,along:'v',from:20,to:180},{what:'width of the two tubes that reach the roof',m:45.72,along:'v',from:380,to:408}],
 view:{eye:[-150,1.7,560],look:[0,235,0],lens:24,hour:17.5,near:[0,1.7,39]},
 build(k){
   const near=k.level>0,top=(a,b)=>tubes.find(t=>t[0]===a&&t[1]===b)?.[2]??0
   for(const [a,b,H] of tubes){
     k.wall(a*T,b*T,0,H,T-.02,T-.02,black,{style:'curtain',rise:rise,pitch:1.52,use:'office'})
     k.box(a*T,b*T,H,H+.9,T-.3,T-.3,belt);if(!near)continue
     // A side shows from the roof of its neighbour up: columns every 15 feet, belts of louvres.
     for(const [du,dv,t] of [[0,1,0],[1,0,90],[0,-1,180],[-1,0,270]]){
       const y0=top(a+du,b+dv);if(y0>=H)continue
       k.at(a*T,0,b*T,t,()=>{
         for(let i=0;i<=5;i++){const e=i===0||i===5;k.box((i-2.5)*T/5+(e?i?-.35:.35:0),T/2+.1,y0,H+.9,e?.7:.85,.5,black)}
         for(const [y,Y] of [[113,124],[256,264],[356,366],[424,441.6]])if(Y<=H+1&&y>=y0-1)k.box(0,T/2+.05,y,Y,T-.1,.3,belt)
         for(let y=y0+rise*4;y<H-2;y+=rise*4)k.box(0,T/2+.04,y-.8,y,T-.1,.24,black)
         if(!y0)for(let i=0;i<5;i++)k.box((i-2)*T/5,T/2+.06,.6,8.4,T/5-1,.12,glass)
       })
     }
   }
   // The boxes of glass of the Skydeck on the 103rd storey.
   if(near)for(let i=0;i<4;i++)k.box(-3+i*3.4-2,T*1.5+.7,412,415.4,2.9,1.4,'glass-clear')
   // Two aerials on the roof, one on each of the tubes that end there.
   for(const [v,H] of [[T,520],[0,527]]){
     k.cyl(0,v,443,448,4.2,belt);for(const [y,Y,r] of [[448,466,1.9],[466,486,1.5],[486,504,1.1],[504,H-6,.7],[H-6,H,.2]]){k.cyl(0,v,y,Y,r,white);if(near){k.cyl(0,v,y,y+.6,r+.5,'steel-painted #a9a9a5');if(r>.6)for(let h=y+1.5;h<Y-3;h+=4.4)k.at(0,0,v,0,()=>k.ring(3,r,()=>k.box(0,.1,h,h+3.6,r*.9,.35,white)))}}
   }
   if(near){k.box(0,T/2,442.1,447,16,34,belt);for(let i=0;i<5;i++)k.cyl(-7,-6+i*9,447,449.4,1.4,'steel-painted #8a8a87')
     // The low house of glass around the foot since 2022, open to Wacker Drive.
     k.box(0,T*1.5+2.4,8.6,9.5,30,5.4,belt);for(const s of [-1,1])k.cyl(s*13,T*1.5+4,0,8.6,.3,belt);k.box(0,T*1.5+.4,0,3.3,12,.5,'glass-clear');k.box(0,0,0,.4,69.4,69.4,'granite-red #7d5f55')}
 }
}
