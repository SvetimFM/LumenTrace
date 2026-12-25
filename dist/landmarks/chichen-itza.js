// El Castillo of Chichen Itza, the pyramid of Kukulcan: nine terraces with round corners and
// four stairs. The north and the west are restored, the south and the east are worn.
const stone='limestone #b7b0a0|aaa393|c2bbab|9e9788',pale='limestone #c8c1b1|bdb6a6',plain='limestone #b3ac9c',dark='limestone #8d8677',hole='limestone #2b2822',rubble='limestone #9c9585|8a8374|aca595'
export default {
 id:'chichen-itza',name:'El Castillo, Chichen Itza',words:'chichen itza castillo kukulkan kukulcan pyramid maya yucatan mexico serpent',city:'Tinum',country:'Mexico',
 at:[20.682995,-88.568639],heading:21.7,year:1100,foot:{w:70,l:70},sea:27,
 source:'Wikipedia, El Castillo (24 m to the platform, 6 m of temple, base 55.3 m square, 91 steps on each side); I. Sprajc for the direction (111.7 degrees); the width of the stairs and the plan of the temple are assumed',
 dims:[{what:'height with the temple',m:30,along:'y'},{what:'height of the platform',m:24,along:'y',from:0,to:24.01},{what:'height of the temple',m:6,along:'y',from:24.02}],
 view:{eye:[-37,1.7,62],look:[0,12.4,0],lens:32,hour:16.7,near:[6,1.7,43]},
 // What one walks on: across, along, how far each way, and how high.
 treads:[[0,0,11.4,11.4,24],...Array.from({length:91},(_,i)=>{const v=33.29-22.8*i/91-.8,y=24*(i+1)/91;return [[0,v,3.8,.8,y],[0,-v,3.8,.8,y],[v,0,.8,3.8,y],[-v,0,.8,3.8,y]]}).flat()],
 build(k){
   const near=k.level>0,H=24/9,half=i=>27.65-i*2.02
   for(let i=0;i<9;i++){
     const a=half(i),y=i*H,r=2.6
     if(!near){k.box(0,0,y,y+H,2*a,2*a,plain);continue}
     k.box(0,0,y,y+H,2*a-2*r,2*a,stone);k.box(0,0,y,y+H,2*a,2*a-2*r,stone)
     for(const s of [-1,1])for(const t of [-1,1]){k.cyl(s*(a-r),t*(a-r),y,y+H,r,stone);k.cyl(s*(a-r),t*(a-r),y+H-.42,y+H,r+.16,pale)}
     // On each terrace panels stand out, fewer the higher it is.
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
       const worn=q===1||q===2,free=a-5.4,n=Math.max(2,Math.round(free/2.7))
       if(!worn)k.box(0,a-.4,y+H-.42,y+H,2*a-2*r,1.12,pale)
       for(const s of [-1,1])for(let j=0;j<n;j++){if(worn&&k.random()<.45)continue;const w=(free-1)/n;k.box(s*(5.6+(j+.5)*w),a+.06,y+(j%2?.3:.75),y+H-.42-(worn?.5*k.random():0),w*.72,.2,worn?rubble:pale)}
       if(worn)for(let j=0;j<8;j++)k.ball((k.random()*2-1)*(a-2),y+.1+.35*k.random(),a+.2+.7*k.random(),.5+.5*k.random(),.3+.3*k.random(),.4,rubble)
     })
   }
   // The stairs, at 45 degrees, with balustrades that end in serpents in the north.
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     const top=half(8)-1,foot=top+22.8,n=91,worn=q===1||q===2
     if(!near){k.wedge(0,(top+foot)/2,0,24,9.8,foot-top,plain);return}
     for(let i=0;i<n;i++){const v=foot-(foot-top)*i/n,l=1.6;k.box(worn?.3*(k.random()-.5):0,v-l/2,Math.max(0,24*(i+1)/n-(i<4?.5:1)),24*(i+1)/n-(worn?.07*k.random():0),7.6,l,i%5?plain:pale)}
     k.wedge(0,(top+foot)/2-.35,0,23.6,7.6,foot-top-.7,dark)
     for(const s of [-1,1]){k.wedge(s*4.45,(top+foot)/2,0,24,1.3,foot-top,plain)
       k.beam([s*4.45,.1,foot],[s*4.45,23.8,top+.1],1.36,pale,.4)
       if(q===0){// The heads with open mouths.
         k.box(s*4.45,foot+1.2,0,.75,1.5,2.7,stone);k.at(s*4.45,0,foot+1.1,0,()=>{k.limb([0,1.15,-.9],[0,1.5,.9],.62,pale,{top:.42});k.limb([0,.72,-.4],[0,.7,1.5],.4,stone,{top:.26});k.limb([0,1.05,.7],[0,.92,2],.16,'limestone #a8614c',{top:.1});k.limb([0,1.75,.9],[0,2.15,1.25],.22,pale,{top:.12});for(const t of [-1,1]){k.ball(t*.5,1.55,.15,.16,.22,.22,dark);for(let i=0;i<3;i++)k.cone(t*.28,.5+i*.32,.95,1.25,.08,pale)}})}
     }
   })
   // ---- the temple: a high wall, a frieze with masks, a door to the north with two serpents
   const w=13.4,l=16.4
   if(!near){k.box(0,0,24,27.8,w,l,plain);k.box(0,0,27.8,30,w-.6,l-.6,plain);return}
   k.box(0,-1.1,24,27.6,w,l-2.2,stone);k.box(0,0,27.1,27.6,w,l,stone)
   k.box(0,0,24.02,24.5,w+.7,l+.7,pale);k.box(0,0,27.4,27.8,w+.7,l+.7,pale);k.box(0,0,27.8,29.2,w-.1,l-.1,stone);k.box(0,0,29.1,29.45,w+.6,l+.6,pale);k.box(0,0,29.4,30,w-.8,l-.8,plain)
   for(const s of [-1,1])k.box(s*(w/2-1.7),l/2-1.1,24.02,27.2,3.4,2.2,stone)
   k.box(0,l/2-2.15,24.1,27.2,w-6.8,.14,hole)
   for(const s of [-1,1]){k.cyl(s*1.15,l/2-.6,24.1,26.8,.42,pale);k.box(s*1.15,l/2-.4,24.1,24.75,.9,1.4,pale);k.box(s*1.15,l/2-.6,26.7,27.2,1,1.1,pale)}
   for(const [u,v,t] of [[w/2,0,90],[-w/2,0,-90],[0,-l/2,180]])k.at(u,0,v,t,()=>{k.box(0,.03,24.3,26.6,1.7,.1,hole);k.box(0,.12,26.6,27,2.4,.3,pale)})
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=(q%2?w:l)/2;for(let i=0;i<3;i++){const u=(i-1)*a*.33;k.box(u,b,28,29,2,.22,pale);for(const s of [-1,1])k.disc(u+s*.5,28.62,b+.12,.24,.12,dark);k.limb([u,28.7,b+.15],[u,28.3,b+.6],.12,stone)}})
 }
}
