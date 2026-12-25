// The Cathedral of the Intercession on the Moat: a tent of 47.5 m in the middle, four large
// chapels around it on the axes and four small ones between them, all on one gallery. It is
// drawn with the side to Red Square, the northern one, ahead: right is the altar side.
const brick='brick-red #a14a38|983f30|a8523f',red='brick-red #9c4232',white='lime-render #e9e2d4',cream='lime-render #e2d6bf',gold='gold #dca945',green='painted-wood #3f7a55',tin='copper-patina #5d8b72',dark='glass-tinted #231f1d',grey='limestone #b9ad9b',blue='painted-wood #2f5f9c',yellow='painted-wood #ddb044',crimson='painted-wood #b03a30',ice='painted-wood #ece8de',teal='painted-wood #2f7f74',orange='painted-wood #cf7b3c'
const {sin,cos,PI,max}=Math
const shape=t=>t<.3?.74+.26*sin(t/.3*PI/2):(.5+.5*cos((t-.3)/.7*PI))**.8*(1-.12*(t-.3)/.7)
export default {
 id:'st-basils-cathedral',name:"Saint Basil's Cathedral",words:'st basil cathedral of the intercession on the moat pokrovsky red square moscow kremlin onion domes',city:'Moscow',country:'Russia',
 at:[55.752516,37.623092],heading:331.6,year:1561,foot:{p:[[-21,25],[-10,25],[-8,20],[22,20],[22,-16],[27,-16],[27,-27],[17,-27],[14,-19],[-8,-20],[-10,-27],[-21,-27]]},sea:133,
 source:'State Historical Museum, Pokrovsky Cathedral (height 47.5 m, nine churches on one foundation, 1555 to 1561)',
 dims:[{what:'height',m:47.5,along:'y'},{what:'depth from porch to porch',m:52,along:'v'}],
 view:{eye:[-14,1.7,76],look:[0,20,0],lens:32,hour:18,near:[-15,1.7,30]},
 build(k){
   const near=k.level>0
   // An onion of coloured gores. twist: how far they wind, zig: they go to and fro, as chevrons do.
   const onion=(y,r,h,colours,{twist=0,zig=0,check=false,n=14,m=7,bulge=.05}={})=>{
     if(!near){k.ball(0,y+h*.36,0,r,h*.4,r,colours[0]);k.cone(0,0,y+h*.5,y+h+2,r*.86,colours[0]);return}
     const rings=Array.from({length:m+1},(_,j)=>{const t=j/m,s=r*max(.02,shape(t));return Array.from({length:n},(_,i)=>{const a=2*PI*(i+twist*t+(zig?zig*(j%2):0)+(check?.5*(j%2):0))/n,q=s*(check||zig?1:1+(i%2?-bulge:bulge));return [q*sin(a),y+h*t,q*cos(a)]})})
     for(let j=1;j<=m;j++)for(let i=0;i<n;i++){
       const a=rings[j-1],b=rings[j],q=(i+1)%n,c=colours[(check?i:i)%colours.length],d=colours[(i+1)%colours.length]
       if(check){const e=j%2;if(e){k.tri(a[i],a[q],b[i],c);k.tri(a[q],b[q],b[i],d)}else{k.tri(a[i],b[q],b[i],c);k.tri(a[i],a[q],b[q],d)}}
       else k.quad(a[i],a[q],b[q],b[i],c)
     }
   }
   const cross=(y,h)=>{if(!near&&y<44)return;k.ball(0,y+.2,0,.3,.34,.3,gold);k.box(0,0,y,y+h,.13,.13,gold);if(near){k.box(0,0,y+h*.62,y+h*.62+.13,h*.42,.1,gold);k.box(0,0,y+h*.8,y+h*.8+.12,h*.2,.1,gold)}}
   // A row of ogee gables around a tower.
   const gables=(n,r,y,w,h,look,rim)=>k.ring(n,r-.25,()=>{k.disc(0,y+.1,0,w/2,.9,look,{high:h/w*1.8});k.disc(0,y+.1,.06,w/2,.96,rim,{hole:.8,high:h/w*1.8});k.pyramid(0,.2,y+h*.86,h*.32,w*.3,.6,rim)})
   // A window under a round head in its white frame.
   const light=(u,v,y,Y,w,rim)=>{k.box(u,v,y,Y,w*1.5,.12,rim);k.disc(u,Y,v,w*.75,.12,rim);k.box(u,v+.04,y+w*.2,Y,w,.12,dark);k.disc(u,Y,v+.04,w*.5,.12,dark)}
   // ---- the undercroft and the gallery over it
   k.box(0,0,0,5.2,36,36,brick);k.box(0,0,5.2,9.4,33,33,brick);k.box(0,0,9.4,9.8,36.4,36.4,cream)
   if(near){
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       for(let i=0;i<7;i++){
         const u=(i-3)*5.15
         k.disc(u,3,18.02,1.75,.12,white);k.box(u,18.02,.5,3,3.5,.12,white);k.disc(u,3,18.06,1.5,.12,red);k.box(u,18.06,.5,3,3,.12,red);if(i%2)k.box(u,18.12,1.2,2.8,.9,.1,dark)
         // The gallery: twin arches between square posts.
         k.arch(u,18.1,5.5,7.3,9.4,5.15,3.7,.7,brick,{rise:1.4,n:3,piers:false});k.box(u,17.75,5.5,6.6,3.8,.35,white);for(let j=0;j<2;j++)k.box(u+(j-.5)*1.8,17.95,5.75,6.4,1.3,.1,j%2?teal:crimson)
         k.box(u+2.57,17.75,5.4,9.4,1.45,.7,brick);k.box(u+2.57,18.2,5.4,9.4,.55,.3,white)
       }
       k.box(0,18.1,4.9,5.4,36.6,.6,white);k.box(0,18.15,4.4,4.55,36.4,.2,white);k.wedge(0,16.4,9.8,11.4,37,4.4,tin)
     })
   }
   // Porches with tents over the stairs, at both ends of the west side.
   for(const t of [-1,1])k.at(-15.4,0,t*22.4,0,()=>{
     k.box(0,0,0,5.4,9.6,7.4,brick);k.box(0,0,5.4,9.6,6.4,6.4,near?cream:brick);k.box(0,0,9.6,10,7.4,7.4,white);k.pyramid(0,0,10,5.6,7,7,green)
     k.cyl(0,0,15.2,16.2,.4,gold,{top:.1})
     if(near){for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{light(0,3.22,5.6,7.4,2.3,crimson);for(const s of [-1,1])k.cyl(s*2.7,3.3,5.4,9.6,.34,white)});for(let i=0;i<8;i++)k.box(7+i*.7,0,0,5.2-i*.64,.72,5.4,grey);k.filled(0,t*3.76,.4,2.6,2.6,dark,{n:4})}
   })
   // ---- the four large chapels: an octagon, three storeys of gables, a drum and its onion
   const chapel=(u,v,r,y1,y2,y3,h,wide,look,o)=>k.at(u,0,v,0,()=>{
     const w=r*.765
     if(!near){k.cyl(0,0,9,y1+1.5,r,brick);k.cyl(0,0,y1,y3,r*.62,white);onion(y3,wide,h,look,o);cross(y3+h-.2,2.6);return}
     k.cyl(0,0,9,y1,r*.93,brick)
     for(let i=0;i<8;i++)k.at(0,0,0,45*i,()=>{
       k.box(0,r*.92-.25,9,y1,w,.5,brick);k.cyl(r*.383,r*.924,9,y1,.24,white)
       if(r>3.8){light(0,r*.92+.02,10.6,12.6,w*.34,white)}else k.box(0,r*.92+.02,11,12.4,w*.24,.1,dark)
       k.box(0,r*.92,y1-1.9,y1-1.5,w,.3,white)
     })
     k.cyl(0,0,y1-.4,y1,r*1.08,white)
     gables(8,r*.9,y1,w*.98,r*.42,brick,white);k.cyl(0,0,y1,y1+r*.35,r*.86,red)
     if(r>3.8)k.at(0,0,0,22.5,()=>gables(8,r*.72,y1+r*.34,w*.8,r*.38,brick,white));k.cyl(0,0,y1+r*.3,y2,r*.7,red,{top:r*.56})
     k.cyl(0,0,y2-.2,y3,r*.56,brick);k.cyl(0,0,y3-.5,y3,r*.66,white);k.cyl(0,0,y2,y2+.3,r*.63,white)
     k.ring(r>3.8?8:6,r*.565,i=>{k.box(0,0,y2+.5,y3-.8,r*.13,.1,dark);k.box(r*.2,0,y2+.3,y3-.5,.14,.2,white)})
     onion(y3,wide,h,look,o);cross(y3+h-.15,3)
   })
   chapel(0,13,4.5,17.6,20.6,24.6,8.4,3.75,[blue,ice],{twist:4})
   chapel(-13,0,4.6,17.2,20.4,24.4,8.8,3.9,[crimson,green],{check:true})
   chapel(0,-13,4.5,17.6,20.6,24.6,8.6,3.8,[green,yellow],{zig:.9})
   chapel(13,0,4.4,17.8,20.8,24.8,8.2,3.6,[blue,ice],{zig:1})
   chapel(-9.6,9.6,3.2,13.6,15.9,19.6,6,2.6,[green,crimson],{twist:3,n:10,m:5})
   chapel(9.6,9.6,3.2,13.6,15.9,19.6,6,2.55,[ice,teal],{zig:.9,n:10,m:5})
   chapel(-9.6,-9.6,3.2,13.6,15.9,19.6,6,2.6,[orange,ice],{twist:-3,n:10,m:5})
   chapel(9.6,-9.6,3.2,13.6,15.9,19.6,6,2.55,[yellow,green],{check:true,n:10,m:5})
   // The chapel over Basil's grave, added in 1588, has one of its own at the corner.
   k.at(16.5,0,15.5,0,()=>{k.box(0,0,0,9.6,9,8,brick);k.box(0,0,9.6,10,9.6,8.6,white);if(near){gables(4,4.1,10,4,2,brick,white);light(0,4.06,4.6,6.8,1.6,white)}k.cyl(0,0,10,15.4,1.7,cream);if(near)k.cyl(0,0,15,15.5,2,white);onion(15.4,2.5,5.6,[green,yellow],{twist:5,n:12,m:6});cross(20.8,2.4)})
   // ---- the middle: a tower, an octagon with gables, and the tent
   k.cyl(0,0,9,23,6.6,brick);k.cyl(0,0,23,27.4,5,brick)
   if(near){
     k.ring(8,5.9,()=>{k.box(0,0,17,22.6,1.1,.4,dark);k.box(0,.05,22.6,23,4.8,1.4,white)},{from:22.5,to:382.5})
     gables(8,6.1,23,4.6,2.6,brick,white);k.at(0,0,0,22.5,()=>gables(8,5.2,24.8,3.6,2.1,brick,white))
     k.ring(8,4.7,()=>{k.box(0,0,25.4,27.2,.7,.3,dark);k.cyl(1.92,-.1,25,28.4,.2,white)});k.cyl(0,0,27.2,28.4,4.9,brick);k.cyl(0,0,28.2,28.7,5.3,white)
     gables(8,4.6,28.7,3.5,1.5,brick,white)
   }
   const tent=[[28.4,4.55],[39,1.35]],corner=(i,[y,r],o=0)=>[(r+o)*sin((i+.5)*PI/4),y,(r+o)*cos((i+.5)*PI/4)]
   for(let i=0;i<8;i++){
     k.quad(corner(i,tent[0]),corner(i+1,tent[0]),corner(i+1,tent[1]),corner(i,tent[1]),i%2||!near?red:'brick-red #a65041')
     if(near){k.bar(corner(i,tent[0]),corner(i,tent[1]),.17,white);for(let j=1;j<7;j++){const at=t=>tent[0].map((v,n)=>v+(tent[1][n]-v)*t),a=corner(i,at(j/7),.05),b=corner(i+1,at(j/7),.05),c=a.map((v,n)=>(v+b[n])/2);k.beam([c[0],c[1],c[2]],[c[0]*.93,c[1]+1,c[2]*.93],.34,j%2?green:gold,.2)}}
   }
   k.cyl(0,0,38.9,41.3,1.05,near?cream:white);if(near)k.cyl(0,0,41,41.5,1.35,white)
   k.onion(0,0,41.4,1.7,3.6,gold,{n:near?8:3});cross(44.8,2.7)
   // The bell tower under its own tent, at the south-east corner.
   k.at(21.5,0,-21.5,0,()=>{
     k.box(0,0,0,8.5,9,9,brick);k.cyl(0,0,8.5,14.6,4,brick);k.cyl(0,0,14.4,15,4.5,white);k.cone(0,0,15,25.6,4.1,near?green:tin)
     if(near){for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{light(0,4.52,1.2,4,2.2,white);k.box(0,4.6,8.1,8.5,9.4,.4,white)});k.ring(8,3.72,()=>{light(0,.26,10,12.2,1.5,white)});k.ring(8,3.1,()=>{k.box(0,0,16.4,17.6,.7,.6,dark);k.gable(0,0,17.6,.6,1,.9,white)})}
     k.onion(0,0,25,1.1,2.6,gold,{n:near?6:3});cross(27.4,2)
   })
 }
}
