// The Lincoln Memorial: a Greek temple turned sideways, thirty-six Doric columns for
// the states of 1865, a plain block over them for the states of 1922, and Lincoln
// in his chair, who looks out between the columns to the east.
const stone='marble-white #ece8dc|e5e0d2|f1eee4|dfd9ca',white='marble-white #f1ede2',shade='marble-white #bdb6a6',base='granite-grey #cbc5b8|c1bbae|d3cec2',inner='limestone #cfc5b0',lawn='lawn'
const B=4.3,F=6.75,H=F+13.4 // the terrace, the floor, the top of the columns
export default {
 id:'lincoln-memorial',name:'Lincoln Memorial',words:'lincoln memorial washington national mall reflecting pool',city:'Washington',country:'United States',
 at:[38.889272,-77.050172],heading:90,year:1922,sea:7,foot:{p:[[-39,28],[39,28],[39,-28],[-39,-28]]},
 source:'National Park Service, Lincoln Memorial by the numbers (99 ft high, 188 ft by 118 ft at the columns, columns of 44 ft and 7 ft 5 in across, statue 19 ft high)',
 dims:[{what:'height from the foot of its terrace',m:30.2,along:'y'},{what:'length at the columns',m:57.3,along:'u',from:8,to:12},{what:'depth at the columns',m:36,along:'v',from:10,to:12}],
 view:{eye:[-44,1.7,98],look:[-1,13,0],lens:30,hour:8,near:[-4,1.7,52]},
 // What one walks on: across, along, how far each way, and how high.
 treads:[[0,0,39,28,B],[0,.5,28.6,18.6,F],...Array.from({length:26},(_,i)=>[0,33-i*27/52,12,14-i*27/52,F*(i+1)/26])],
 build(k){
   const near=k.level>0,L=27.52,W=16.87 // axes of the corner columns
   // ---- the terrace with its wall of granite, three steps as tall as a child
   k.box(0,0,0,B,78,56,lawn);for(const s of [-1,1]){k.box(0,s*28.3,0,B+.3,79,1,base);k.box(s*39,0,0,B+.3,1,57.4,base)}
   for(let i=0;i<3;i++)k.box(0,0,B+i*.82,B+(i+1)*.82,2*L+5.2-i*1.5,2*W+5.2-i*1.5,stone)
   // The great stairs, in flights with landings between their walls.
   const n=near?26:5;k.box(0,24,0,B+.2,40,9,base);k.box(0,18.5,0,F,24,1.2,base)
   for(let i=0;i<n;i++)k.box(0,(47-i*(47-20)/n+19)/2,F*i/n,F*(i+1)/n,24,47-i*(47-20)/n-19,base)
   for(const s of [-1,1]){k.box(s*13.6,27,0,B+1.7,3.2,14,stone);k.box(s*13.6,39,0,2.3,3.2,11,stone)
     if(near){for(const [v,y] of [[31.6,B+1.7],[42,2.3]]){k.box(s*13.6,v,y,y+.5,2.2,2.2,stone);k.cyl(s*13.6,v,y+.5,y+2.9,.42,stone,{top:.34});k.cyl(s*13.6,v,y+2.9,y+3.4,.6,stone,{top:.95})}}}
   // ---- the hall, open to the east
   if(near){
     k.box(0,-11.4,F,H+.4,42,1.4,stone);for(const s of [-1,1]){k.box(s*20.4,0,F,H+.4,1.4,24,stone);k.box(s*13.9,11.3,F,H+.4,14.4,1.4,stone);for(let i=0;i<4;i++)k.column(s*7.9,(i-1.5)*5,F,H-.6,.84,inner,{order:'ionic'});k.box(s*7.9,0,H-.6,H+.4,1.8,22,inner);k.box(s*19.6,0,F+3.4,F+11,.1,9,'limestone #ddd5c2')}
     k.box(0,0,H+.3,H+.6,42,24,shade);k.box(0,11.3,H-1.2,H+.4,14,1.4,stone);k.box(0,0,F,F+.06,40,23,'marble-white #d8c8bd')
     // ---- Lincoln, 5.8 m high in his chair
     k.at(0,F,-6.6,0,()=>{
       k.box(0,0,0,.45,6.6,7.4,'marble-white #d9cfc4');k.box(0,0,.45,3.05,5.1,5.4,'marble-white #dcd2c7')
       const m='marble-white #f7f4ec',Y=3.05
       k.box(0,-1.3,Y,Y+3.2,3.5,.8,m);k.box(0,-.2,Y,Y+2.1,2.6,2.8,m);for(const s of [-1,1]){k.box(s*1.75,.25,Y,Y+2.75,.75,3.4,m);k.cyl(s*1.75,1.8,Y,Y+2.8,.42,m)
         k.limb([s*.62,Y+2.5,-.2],[s*.75,Y+2.6,1.75],.52,m,{top:.42});k.limb([s*.75,Y+2.6,1.75],[s*(s>0?.85:.6),Y+.35,s>0?2.3:1.75],.42,m,{top:.3});k.ball(s*(s>0?.85:.6),Y+.2,s>0?2.65:2.1,.3,.22,.62,m)
         k.limb([s*1.02,Y+4.35,-.35],[s*1.55,Y+3.15,.1],.36,m);k.limb([s*1.55,Y+3.15,.1],[s*1.72,Y+3,1.6],.28,m,{top:.2});k.ball(s*1.74,Y+2.98,1.85,.27,.2,.36,m)}
       k.limb([0,Y+2.7,-.25],[0,Y+4.2,-.35],.92,m,{top:.86});k.ball(0,Y+4.4,-.35,1.2,.45,.62,m);k.limb([0,Y+4.6,-.3],[0,Y+5,-.2],.3,m);k.ball(0,Y+5.42,-.12,.4,.54,.48,m);k.ball(0,Y+5.02,.14,.24,.26,.2,m);k.ball(0,Y+5.62,-.26,.44,.4,.46,m);k.ball(0,Y+5.4,.36,.07,.14,.1,m)
       k.beam([0,Y+2.6,.62],[0,Y+4.4,.32],.5,m,.2)
     })
     k.word(0,F+9.6,-10.66,9,1.5,.08,'IN THIS TEMPLE','limestone #6d6252');k.lamp(0,H-1.5,2,.6)
   }else k.box(0,-2,F,H+.4,42,20,stone)
   // ---- the columns: twelve along the front, eight along the sides, two in the door
   const col=(u,v)=>near?k.column(u,v,F,H,1.13,stone,{order:'doric',slim:.8,flutes:20}):k.box(u,v,F,H,2,2,stone)
   for(let i=0;i<12;i++)for(const s of [-1,1])if(near||i%2===0||i===11)col((i-5.5)*2*L/11,s*W)
   for(let i=1;i<7;i++)for(const s of [-1,1])if(near||i%2)col(s*L,(i-3.5)*2*W/7)
   if(near)for(const s of [-1,1])col(s*3.4,11.3)
   // ---- the architrave, the frieze with the names of thirty-six states, the attic
   k.box(0,0,H,H+1.55,2*L+2.05,2*W+2.05,stone);k.box(0,0,H+1.55,H+3.2,2*L+1.9,2*W+1.9,near?white:stone);k.box(0,0,H+3.2,H+3.85,2*L+3.7,2*W+3.7,white)
   k.box(0,0,H+3.85,H+4.7,2*L-1.6,2*W-1.6,stone);k.box(0,0,H+4.6,30.2,2*L-9.4,2*W-9.4,stone);k.box(0,0,29.3,29.9,2*L-8.7,2*W-8.7,white)
   if(!near)return
   for(const [l,w,m,t] of [[2*L+1.9,W+.95,12,0],[2*L+1.9,W+.95,12,180],[2*W+1.9,L+.95,8,90],[2*W+1.9,L+.95,8,270]])k.at(0,0,0,t,()=>{
     const b=(l-1)/(m-1)
     // A wreath over every column, a name between two wreaths.
     for(let i=0;i<m;i++){const u=(i-(m-1)/2)*(l-2.8)/(m-1);k.disc(u,H+2.4,w+.04,.56,.14,white,{hole:.66});if(i<m-1){k.box(u+b*.48,w+.02,H+2.2,H+2.62,b*.5,.05,shade)}}
     for(let i=0;i<m*4;i++)k.box((i-(m*4-1)/2)*l/m/4,w+.5,H+2.98,H+3.2,.5,.7,white);k.box(0,w+.02,H+1.45,H+1.62,l,.16,white)
     // Eagles and garlands on the attic.
     const a=w-5.65;for(let i=0;i<m;i++){const u=(i-(m-1)/2)*(l-11.2)/(m-1)*.96;k.ball(u,H+7.6,a+.08,.5,.55,.14,white);if(i<m-1){const g=(l-11.2)/(m-1)*.96;for(let j=0;j<4;j++){const y=j=>H+7.6-.8*Math.sin(Math.PI*j/4);k.bar([u+g*j/4,y(j),a+.06],[u+g*(j+1)/4,y(j+1),a+.06],.17,white)}k.box(u+g/2,a+.02,H+5.2,H+5.7,g*.6,.05,shade)}}
     for(let i=0;i<m*3;i++)k.ball((i-(m*3-1)/2)*(l-9)/m/3,30-.1,a+.3,.2,.24,.12,white)
   })
 }
}
