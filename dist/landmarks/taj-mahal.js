// The Taj Mahal: the tomb on its platform of 95 m, and four minarets that stand a little outwards.
const white='marble-white #ece6da|e8e1d4|efe9de',plain='marble-white #ebe5d9',cream='marble-white #dfd6c6',inlay='marble-white #b9a58c',ink='marble-dark #57504a',shade='marble-white #cfc5b4',jali='marble-white #8d8578',dark='marble-dark #2b2621',gilt='gold #c89a48',red='sandstone #a5563f|9c4f3a'
const deck=7,roof=28.6,{sin,cos,PI,SQRT1_2:q}=Math
// The great dome: [height, radius].
const dome=[[35.6,11.7],[37,12.35],[39.5,12.95],[42.5,13.1],[45.5,12.75],[48.5,11.8],[51.3,10.3],[54,8.3],[56.4,6],[58.4,3.8],[60,2],[61.2,.9]]
export default {
 id:'taj-mahal',name:'Taj Mahal',words:'taj agra crown palace mausoleum of mumtaz mahal shah jahan',city:'Agra',country:'India',
 at:[27.175011,78.042088],heading:179.6,year:1648,foot:{w:104,l:104},sea:171,
 source:'Encyclopaedia Britannica (plinth 7 m, tomb 57 m square with chamfered corners, arches 33 m, tip of the finial 73 m); R. A. Barraud in Begley and Desai, Taj Mahal, 1989 (platform 95.4 m)',
 dims:[{what:'height',m:73,along:'y'},{what:'width of the tomb',m:57,along:'u',from:18,to:19,in:{u:[-28,28]}},{what:'width of the platform',m:95.4,along:'u',from:3,to:4,in:{u:[-45,45]}},{what:'height of the great arches',m:33,along:'y',from:0,to:33.4}],
 view:{eye:[0,3.2,176],look:[0,33,0],lens:50,hour:8.5,near:[8,8.7,34]},
 build(k){
   const near=k.level>0
   // A niche in a wall: a frame with a band, an arch, and a half dome over a screen within.
   const niche=(u,y0,y1,W,w,deep,spring,rise)=>{
     k.arch(u,0,y0,spring,y1,W,w,deep,white,{kind:'pointed',rise,n:3})
     k.box(u,-deep-.2,y0,y1,W,.4,shade)
     k.box(u,-deep+.1,y0,y0+(spring-y0)*.86,w*.46,.16,jali);k.box(u,-deep+.16,y0+.3,y0+(spring-y0)*.62,w*.25,.16,dark)
     k.outline(u,.02,y0,spring,w+.1,.07,inlay,{kind:'pointed',rise,n:2})
     const a=W/2-.55,b=y1-.45,c=y0+.35
     for(const s of [-1,1])k.box(u+s*a,.02,c,b,.22,.1,inlay)
     k.box(u,.02,b-.2,b,2*a,.12,inlay)
     for(const s of [-1,1])k.box(u+s*w*.33,.02,spring+rise+.25,spring+rise+.7,.8,.06,ink)
   }
   // ---- the platform
   k.box(0,0,0,.5,99,99,red)
   k.box(0,0,.5,deck-.4,95.4,95.4,plain);k.box(0,0,deck-.4,deck,95.9,95.9,cream)
   if(near)for(const s of [-1,1])for(const t of [-1,1]){k.cyl(s*47,t*47,.5,deck-.4,4.6,plain);k.cyl(s*47,t*47,deck-.4,deck,4.85,cream)}
   if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     k.box(0,47.75,.5,1.2,86,.14,cream)
     for(let i=0;i<13;i++){const u=(i-6)*6.4;if(!t&&Math.abs(u)<7)continue;k.filled(u,47.72,1.4,3.8,4.2,shade,{kind:'pointed',rise:2.1,n:2});k.box(u+3.2,47.76,1.2,6.3,.3,.18,cream)}
     k.box(0,47.76,6,6.3,82,.16,inlay)
     k.balustrade([-41,47.4],[41,47.4],deck,cream,{high:.75,every:3})
   })
   // Two flights of steps rise within the platform behind the south front, to left and right.
   if(near){k.box(0,48,.5,deck-.4,12,.7,plain);k.filled(0,48.4,.5,3.4,2.6,dark,{kind:'pointed',rise:1.6});k.outline(0,48.4,.5,3.4,2.8,.12,inlay,{kind:'pointed',rise:1.7});for(const s of [-1,1])k.filled(s*3.9,48.38,1.2,3.6,2.2,shade,{kind:'pointed',rise:1.4})}
   // ---- the tomb: a square with its corners cut, and a great arch in each side
   const oct=(a,c)=>[[a-c,a],[a,a-c],[a,c-a],[a-c,-a],[c-a,-a],[-a,c-a],[-a,a-c],[c-a,a]]
   if(!near){
     k.box(0,0,deck,roof,57,42,plain);k.box(0,0,deck,roof,42,57,plain);k.box(0,0,deck,roof,57*q+12.4,57*q+12.4,plain,{turn:45})
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{k.box(0,27.9,deck,33,19.2,3,plain);k.filled(0,29.42,deck,20,11.6,shade,{kind:'pointed',rise:7})})
   }else{
     k.prism(oct(24.7,6.4),deck,roof,plain);k.prism(oct(28.52,7.55),deck,deck+.55,cream)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       // The great arch, its frame of verses, its recess with a half vault and two rows of openings.
       k.at(0,0,29.6,0,()=>{
         const w=11.8,s0=19.2,r=7.6
         k.arch(0,0,deck,s0,33,19.2,w,2.6,white,{kind:'pointed',rise:r,n:9})
         k.outline(0,.03,deck,s0,w+.2,.13,cream,{kind:'pointed',rise:r,n:9})
         for(const s of [-1,1]){
           k.box(s*7.75,.03,deck+.8,31.4,1.05,.1,cream);k.box(s*7.75,.1,deck+1.2,31,.62,.04,ink);k.box(s*6.75,.04,deck+.8,30.3,.14,.1,inlay)
           k.box(s*3.6,.04,s0+6.4,s0+8.2,2.4,.06,inlay);k.box(s*4.9,.04,s0+3.8,s0+6.2,1,.06,inlay)
           // The sides of the recess lean together towards the back.
           k.quad([s*w/2,deck,-2.5],[s*3.4,deck,-7.4],[s*3.4,s0,-7.4],[s*w/2,s0,-2.5],shade)
           for(const y of [deck+.9,deck+7])k.at(s*4.6,0,-4.7,-s*45,()=>{k.filled(0,.12,y,y+2.9,1.9,jali,{kind:'pointed',rise:1.3,n:3})})
         }
         k.box(0,.04,30.4,31.4,16.6,.1,cream);k.box(0,.1,30.6,31.2,15.8,.04,ink);k.box(0,.05,32.3,32.5,18.6,.1,inlay)
         k.box(0,-7.5,deck,s0,6.9,.3,plain)
         k.box(0,-7.3,deck,deck+6,3.4,.24,cream);k.filled(0,-7.14,deck,deck+3.5,2.3,t?jali:dark,{kind:'pointed',rise:1.5});k.box(0,-7.3,deck+6.8,s0-.7,4.4,.2,cream);k.filled(0,-7.16,deck+7.4,deck+9.8,2.6,jali,{kind:'pointed',rise:1.6})
         // The vault: strips from the arch to its back.
         const edge=archOf(w,r,4),back=archOf(6.8,3.6,4)
         for(let i=1;i<edge.length;i++)k.quad([edge[i-1][0],s0+edge[i-1][1],-2.5],[edge[i][0],s0+edge[i][1],-2.5],[back[i][0],s0+back[i][1],-7.4],[back[i-1][0],s0+back[i-1][1],-7.4],i%2?shade:cream)
         k.box(0,-7.55,s0,s0+4,7,.2,shade)
         for(let i=0;i<13;i++)k.box((i-6)*1.42,-.3,33,33.55,.9,.5,cream)
         k.box(0,-3.6,deck,33,19.2,.2,plain);
       })
       k.box(0,25.4,28,33,19.2,3.4,plain)
       // Slender shafts at its corners end in a bud above the roof.
       for(const s of [-1,1]){k.cyl(s*9.75,29.5,deck,35.4,.42,cream,{top:.36});k.cyl(s*9.75,29.5,35.4,36.1,.4,cream,{top:.75});k.onion(s*9.75,29.5,36.1,.62,1.5,plain,{n:4});k.cone(s*9.75,29.5,37.5,38.5,.1,gilt)}
       for(const s of [-1,1])k.at(s*15.35,0,28.5,0,()=>{niche(0,deck+.55,17.4,11.2,6.7,3.2,12.7,3.75);niche(0,17.7,28,11.2,6.7,3.2,22.9,3.75)})
       k.at(24.75,0,24.75,45,()=>{niche(0,deck+.55,17.4,10.5,5.9,3,12.7,3.4);niche(0,17.7,28,10.5,5.9,3,22.9,3.4)})
       for(const s of [-1,1])k.at(s*20.98,0,28.45,0,()=>{k.cyl(0,0,deck,30.6,.36,cream);k.cyl(0,0,30.6,31.2,.34,cream,{top:.62});k.onion(0,0,31.2,.5,1.2,plain,{n:4})})
       // Cornice and the parapet with its row of buds.
       k.at(0,0,0,0,()=>{for(const s of [-1,1]){k.box(s*15.4,27.2,28,28.35,11.2,2.9,cream);k.box(s*15.4,28.2,28.35,29.7,11.2,.5,plain);k.box(s*15.4,28.47,28.9,29.3,11,.06,inlay);for(let i=0;i<8;i++)k.box(s*15.4+(i-3.5)*1.38,28.2,29.7,30.2,.85,.4,cream)}})
       k.at(24.75,0,24.75,45,()=>{k.box(0,-1.3,28,28.35,10.5,2.9,cream);k.box(0,-.3,28.35,29.7,10.6,.5,plain);k.box(0,-.03,28.9,29.3,10.2,.06,inlay);for(let i=0;i<7;i++)k.box((i-3)*1.42,-.3,29.7,30.2,.85,.4,cream)})
     })
     k.steps(0,33,deck,8,4,3,.18,.5,cream,{side:true})
   }
   // ---- the drum, the great dome and its four companions
   k.cyl(0,0,roof-.3,35.2,11.55,plain);k.cyl(0,0,35.2,35.75,12.1,cream)
   if(near){k.cyl(0,0,33.1,34.7,11.62,inlay);k.cyl(0,0,33.35,34.45,11.68,cream);k.ring(18,11.7,()=>k.box(0,0,33.5,34.3,1.2,.06,inlay));k.revolve(0,0,dome,plain);k.ring(20,11.95,()=>k.ball(0,36.2,.05,1.8,.85,.45,cream))}
   else{k.ball(0,43,0,13.1,13,13.1,plain);k.cyl(0,0,49.4,55.4,11.35,plain,{top:7});k.cone(0,0,55.4,63,7,plain)}
   if(near){
     k.revolve(0,0,[[59.6,2.9],[60.6,2.6],[61.4,1.5]],cream);k.ring(12,2.5,()=>k.ball(0,60,0,.75,1.2,.4,cream))
     k.revolve(0,0,[[61.2,1],[62.6,.5]],plain)
   }
   // The finial: bulbs of gilded bronze, and a crescent whose horns and point make a trident.
   k.cyl(0,0,62.4,71,.2,gilt,{top:.1})
   if(near){for(const [y,r] of [[63.2,.75],[64.7,1.05],[66.5,.7],[67.9,.45]])k.ball(0,y,0,r,r*.8,r,gilt);k.bar([0,69,0],[0,73,0],.16,gilt,{top:.02});for(const s of [-1,1])k.path([[0,69.3,0],[s*.8,69.7,0],[s*1.15,70.6,0],[s*.95,71.5,0]],.12,gilt)}
   else k.cone(0,0,64,73,.7,gilt)
   const kiosk=(y,r,h,n)=>{
     // Eight columns under eaves and a dome, each side an arch.
     if(!near){k.cyl(0,0,y,y+h+.3,r*.95,shade);k.dome(0,0,y+h+.3,r,r*1.5,plain);return}
     k.cyl(0,0,y,y+.35,r*1.08,cream)
     for(let i=0;i<8;i++)k.at(0,0,0,45*i,()=>{const a=r*.924;k.cyl(r*.383,a,y+.35,y+h*.62,r*.062,plain);k.arch(0,a+r*.05,y+h*.55,y+h*.6,y+h,r*.765,r*.62,r*.1,plain,{kind:'pointed',rise:h*.27,n:r>3?2:1,piers:false})})
     k.cyl(0,0,y+h,y+h+.22,r*1.25,cream);k.cyl(0,0,y+h+.22,y+h+r*.3,r*.93,plain)
     k.onion(0,0,y+h+r*.3,r*.95,r*1.42,plain,{neck:.9,n});k.cyl(0,0,y+h+r*1.55,y+h+r*1.74,r*.2,cream,{top:.05});k.cone(0,0,y+h+r*1.7,y+h+r*2.15,r*.05,gilt)
   }
   for(const s of [-1,1])for(const t of [-1,1])k.at(s*17.3,0,t*17.3,0,()=>{k.box(0,0,roof-.3,30.2,8.8,8.8,plain);kiosk(30.2,4.1,6,9)})
   // ---- the minarets, 41.6 m above the platform and leaning out by a hand's breadth
   for(const s of [-1,1])for(const t of [-1,1])k.at(s*47,0,t*47,0,()=>{
     const at=[[deck,3],[19.6,2.62],[31,2.3],[41.2,2]]
     if(!near){k.cyl(0,0,.5,41.3,3.2,plain,{top:2});k.cyl(0,0,40.4,41.4,3,plain);k.cyl(0,0,.5,deck,4.6,plain);kiosk(41.3,2.05,3.1,6);return}
     if(near){k.cyl(0,0,deck,8.1,3.45,cream);k.filled(0,t*3.05,deck+1,deck+2.8,1,dark,{kind:'pointed',rise:.7,n:3})}
     for(let i=1;i<4;i++){
       const [y,r]=at[i-1],[Y,R]=at[i]
       k.cyl(0,0,y,Y,r,plain,{top:R})
       k.cyl(0,0,Y-1.1,Y-.1,R,cream,{top:R+.95});k.cyl(0,0,Y-.1,Y+.12,R+1.05,plain)
       if(near){
         k.cyl(0,0,Y+.95,Y+1.08,R+1,cream,{hole:.9});k.ring(10,R+.93,()=>k.box(0,0,Y+.1,Y+1,.7,.1,cream))
         // The black joints that make its courses visible.
         for(let j=1;j<7;j++){const h=y+(Y-1.2-y)*j/7;k.cyl(0,0,h-.035,h+.035,r+(R-r)*(h-y)/(Y-y)+.02,ink)}
         k.filled(0,-t*(R+.05),Y+.12,Y+1.5,.8,dark,{kind:'pointed',rise:.5,n:2})
       }
     }
     kiosk(41.3,2.05,3.1,6)
   })
 }
}
// A pointed arch from its left foot over the crown to the right one.
function archOf(w,rise,n){
 const r=w/2,R=(r*r+rise*rise)/(2*r),end=Math.atan2(rise,R-r),half=Array.from({length:n+1},(_,i)=>[Math.max(0,r-R+R*cos(end*i/n)),R*sin(end*i/n)])
 return [...half.map(([a,b])=>[-a,b]),...half.slice(0,-1).reverse()]
}
