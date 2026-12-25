// The Great Temple of Abu Simbel: four kings of twenty metres seated before a leaning front
// that is cut into the cliff, the second one broken. A strip of the cliff frames them.
const stone='sandstone #c39a6b|bb9163|cba476',plain='sandstone #c39a6b',light='sandstone #cda87b',shade='sandstone #9a744c',dark='sandstone #3a281a',rock='sandstone #b88d60|ad8256|c0976a|a47a50|b4895b',floor='sandstone #c9ab82'
const {sin,PI,abs,max}=Math
export default {
 id:'abu-simbel',name:'Abu Simbel, Great Temple of Ramesses II',words:'abu simbel great temple ramesses ramses nubia lake nasser egypt colossi',city:'Abu Simbel',country:'Egypt',
 at:[22.33685,31.625558],heading:102,year:-1264,foot:{w:58,l:44},deep:true,stand:[0,58],court:[[-50,-2],[50,-2],[50,84],[-50,84]],sea:197,
 source:'Wikipedia, Abu Simbel (seated statues of 20 m); Encyclopaedia Britannica (facade 30 m high and 35 m wide, 22 baboons on top); OpenStreetMap (place, direction, 34.8 m wide); the rock around it and the small figures are assumed',
 dims:[{what:'height of a seated king with his crown',m:20,along:'y',from:3,in:{u:[-16.5,-9.5],v:[1.2,14]}},{what:'height of the front',m:30,along:'y',from:0,in:{u:[-1,1],v:[-7,-2.5]}},{what:'width of the front',m:35,along:'u',from:.4,to:1.2,in:{u:[-17.2,17.2],v:[-8,0]}}],
 view:{eye:[17,1.7,62],look:[0,13,0],lens:32,hour:8,near:[3,1.7,24]},
 build(k){
   const near=k.level>0,z=y=>-1.2-y*.115
   // ---- the front: courses that lean back, a round moulding, a cornice, and a row of baboons
   k.box(0,-9,-10,30,35,4,near?shade:plain)
   if(near){
     for(let i=0;i<9;i++){const a=i*26/9,b=(i+1)*26/9;k.box(0,(z(a)+z(b))/2-2.4,a,b,35,4.8,stone)}
     for(const s of [-1,1])k.bar([s*17,.2,z(0)+.1],[s*16.8,25.7,z(26)+.1],.5,light);k.bar([-17,25.8,z(26)+.15],[17,25.8,z(26)+.15],.5,light)
     k.box(0,z(24)-.3,23,25.2,32,.8,light);for(let i=0;i<26;i++)k.box((i-12.5)*1.2,z(24)+.12,23.4,24.8,.55,.12,shade)
     k.box(0,z(27)-.4,26.2,27.3,34.6,2.4,stone);k.box(0,z(27)-.1,27.3,28,35,3,light)
     for(let i=0;i<22;i++)k.at((i-10.5)*1.56,28,z(28)-.1,0,()=>{k.ball(0,.62,-.1,.52,.72,.5,light);k.ball(0,1.55,.1,.38,.42,.42,stone);for(const s of [-1,1])k.limb([s*.45,.7,.2],[s*.4,1.3,.55],.13,light)})
   }else{k.wedge(0,-4.6,0,28,35,6.8,plain);k.box(0,z(27)-1,26,29.6,34.8,2.4,plain)}
   // ---- the door, and Ra with the head of a falcon in the niche above it
   k.box(0,z(3)+.1,1,8.6,near?2.5:3,1.6,dark)
   if(near){
     for(const s of [-1,1])k.box(s*1.9,z(4)+.25,1,9.4,1.2,1.7,light);k.box(0,z(9)+.4,8.6,10.6,5,1.8,light);k.box(0,z(10)+.6,10.6,11.3,5.8,2.2,stone)
     k.box(0,z(15)+.42,11.6,19.4,3.6,1,dark);for(const s of [-1,1])k.box(s*2.1,z(15)+.6,11.3,20,.7,1.6,light);k.box(0,z(20)+.5,19.6,20.4,5,1.6,light)
     k.at(0,11.6,z(14)+.9,0,()=>{for(const s of [-1,1]){k.limb([s*.45,.2,.2],[s*.45,3.2,.1],.42,light);k.limb([s*1.15,5.2,0],[s*1.15,2.7,.3],.26,light)}k.cyl(0,0,2.6,3.6,.85,light,{deep:.7});k.cyl(0,0,3.5,5.5,.7,light,{top:1,deep:.6});k.ball(0,6.1,.25,.52,.6,.62,light);k.cone(0,.8,5.8,6.1,.2,shade);k.cyl(0,-.1,5,6.4,.75,stone,{deep:.6});k.disc(0,7.2,0,.72,.3,light)})
     // The king brings an offering to him from both sides, in low relief.
     for(const s of [-1,1])k.at(s*3.9,12,z(14)+.1,0,()=>{k.box(0,0,0,2.6,.9,.3,light);k.box(0,0,2.6,4.8,1.2,.3,light);k.ball(0,5.4,0,.5,.6,.2,light);k.box(0,0,5.6,6.6,.6,.25,light);k.beam([0,4.4,.1],[-s*1.7,3.8,.1],.35,light,.25)})
   }
   // ---- a king on his throne, twenty metres from his soles to the point of the crown
   const king=whole=>{
     if(!near){k.box(0,-.6,-2,6.4,6.2,6,plain);if(whole){k.box(0,-.3,6.4,12.6,5,3,plain);k.cyl(0,-.1,12.4,16,1.8,plain);k.cyl(0,-.1,16,20,1.6,plain,{top:.6})}k.box(0,3.6,0,6.8,4.4,2.6,plain);return}
     k.box(0,-.4,-1.9,0,6.6,9.6,stone);k.box(0,-1.3,0,5.8,5.9,4.6,stone);k.box(0,-3.2,5.8,whole?9.6:7,5,1.2,stone);for(const s of [-1,1])k.box(s*2.98,-1.3,.5,5.2,.1,3.8,light)
     for(const s of [-1,1]){
       k.limb([s*1.25,.9,2.6],[s*1.3,5.3,2.5],.98,light,{top:1.16});k.ball(s*1.3,5.9,2.7,1.15,1.05,1.1,light);k.box(s*1.3,3.3,0,.95,1.75,3.6,light);k.ball(s*1.3,.95,3.1,.85,.65,1.6,light);for(let i=0;i<4;i++)k.ball(s*1.3+(i-1.5)*.42,.4,5.2,.21,.36,.34,light)
       k.limb([s*1.32,6.1,2.4],[s*1.35,6.3,-1.4],1.2,stone)
     }
     k.box(0,2.2,.2,4.8,.9,1.2,shade);k.box(0,.8,5,7,4.6,4.6,stone);k.box(0,2.9,3.6,6.5,1.5,.7,light)
     if(!whole){k.ball(.4,7.3,-.8,2.1,1.3,1.4,stone);k.box(-1.2,-1.4,6.8,8.6,1.8,1.5,stone,{tilt:12,turn:20});return}
     k.cyl(0,-.7,6.4,9.4,1.85,stone,{top:2,deep:.72});k.cyl(0,-.7,9.3,11.8,2,light,{top:2.75,deep:.62});k.ball(0,11.7,-.7,3,.85,1.35,light);for(const s of [-1,1])k.ball(s*1.1,10.7,.55,1.15,.8,.5,light)
     for(const s of [-1,1]){k.limb([s*2.95,11.3,-.7],[s*3,8,-.6],.85,light,{top:.7});k.limb([s*3,7.9,-.6],[s*1.75,7.45,2],.66,light,{top:.5});k.box(s*1.45,2.75,7.25,7.65,1.05,1.6,light);k.disc(s*2.98,10,.12,.5,.2,shade)}
     k.box(0,-2.6,9.4,16.5,2.6,1.6,stone)
     // The head in its striped cloth, with the beard of a god and the double crown.
     k.limb([0,11.6,-.5],[0,13,-.3],.95,light);k.ball(0,14,.1,1.28,1.6,1.35,light)
     for(const s of [-1,1]){k.quad([s*1.2,15.6,.5],[s*2.45,12.3,.1],[s*2.3,12.2,-1.2],[s*1.1,15.6,-1.2],stone);k.tri([s*1.2,15.6,.5],[s*2.45,12.3,.1],[s*1.15,12.6,.75],light);k.box(s*1.35,.62,10.2,12.8,1.05,.45,stone);for(let i=0;i<5;i++)k.box(s*1.35,.87,10.35+i*.5,10.6+i*.5,1.05,.06,shade)
       k.ball(s*.5,14.35,1.24,.33,.13,.14,shade);k.limb([s*.2,14.68,1.36],[s*.86,14.62,1.1],.1,light);k.ball(s*1.35,14.15,.25,.16,.45,.3,light);k.ball(s*.62,13.55,1.02,.42,.45,.35,light)}
     k.beam([0,14.6,1.38],[0,13.75,1.78],.36,light,.4);k.ball(0,13.25,1.32,.52,.14,.2,light);k.ball(0,13.02,1.3,.46,.13,.18,light);k.cyl(0,1,11.1,12.7,.42,light,{top:.36});k.cyl(0,-.1,15.1,15.6,1.42,stone,{top:1.46});k.limb([0,15.3,1.35],[0,16.3,1.5],.17,light)
     k.cyl(0,-.2,15.5,17.3,1.42,stone,{top:1.75});k.cyl(0,-.2,17,19.3,1.15,light,{top:.62});k.ball(0,19.35,-.2,.62,.65,.62,light);k.box(0,-1.5,16.8,18.9,1.2,.5,stone)
   }
   for(const [u,whole] of [[13,true],[5.9,false],[-5.9,true],[-13,true]])k.at(u,3,3.6,0,()=>king(whole))
   k.box(0,2.6,-9,1.05,35.5,13.6,near?floor:plain)
   if(near){
     // Mothers, wives and children stand between the feet, no higher than a knee.
     for(const u of [13,5.9,-5.9,-13])for(const s of [-1,0,1])k.at(u+s*3.05,1.4,s?7:8.4,0,()=>{const h=s?1:.62;k.cyl(0,0,0,3.4*h,.55*h,light,{top:.5*h,deep:.8});k.ball(0,3.7*h,0,.62*h,.4*h,.4*h,light);k.ball(0,4.5*h,.05,.4*h,.5*h,.4*h,light);k.cyl(0,-.1,3.9*h,5.4*h,.5*h,stone,{top:.42*h,deep:.7})})
     // Head and shoulders of the broken king lie before him.
     k.ball(6.6,2.2,11.2,1.6,1.25,1.4,stone);k.cyl(4.3,11.8,.9,2.7,1.5,stone,{top:1.2,deep:.8});k.box(8.6,12.3,.9,2.6,2.6,1.8,stone,{turn:28,tilt:9});k.box(3.2,10,1,2,1.6,1.3,stone,{turn:50})
   }
   // ---- the terrace with its low wall of falcons and small kings, and the stairs to the door
   k.box(0,13.5,-9,.95,35.5,8.4,near?floor:plain)
   if(near){
     k.box(0,17.5,-9,.4,35.8,.8,stone);for(const s of [-1,1]){k.box(s*10.6,17.2,.9,1.5,14,.7,light);for(let i=0;i<8;i++)k.at(s*(4.5+i*1.75),1.45,17.1,0,()=>{if(i%2){k.ball(0,.55,0,.32,.6,.4,light);k.ball(0,1.2,.12,.24,.26,.28,light)}else{k.cyl(0,0,0,1.4,.3,light);k.ball(0,1.65,0,.24,.3,.24,light)}})}
     for(let i=0;i<7;i++)k.box(0,18+(3-i*.42)/2,-9,.12*(i+1)-.1,5.4,3.2-i*.42,i%2?floor:stone);for(const s of [-1,1])k.box(s*3,19.4,-9,1.2,.7,3.6,light)
   }
   // ---- the cliff around it: from the edge of the front forwards, outwards and back
   const P=[[17.6,-3],[17.8,4],[17.6,10],[17.8,16],[17.6,22],[17.5,28],[17.2,31],[11,31.4],[5,31],[-1,31.6],[-7,31],[-13,31.5],[-17.4,31],[-17.6,27],[-17.7,21],[-17.6,15],[-17.8,9],[-17.6,3],[-17.6,-3]]
   if(near){
     const r=(i,j)=>sin(i*12.9+j*78.2)*.6+sin(i*3.7-j*5.1)*.4
     const ring=j=>P.map(([u,y],i)=>{
       const top=y>30.9,low=max(0,24-y)/24,out=[0,.4,5.5,10.5,11][j],ahead=[z(max(0,y))-3.2,3.4+9.5*low,2+8.5*low,-4+4*low,-20][j]-(top?3.5:0),s=u>0?1:-1
       const edge=top&&abs(u)<17.1
       return [u+(edge?0:s*out)+(j>1?1*r(i,j):.15*r(i,j)),(y<0?-10:y)+(top?out*[0,0,.42,.62,.62][j]:0)+(y>0&&j>1?.8*r(j,i+3):0),ahead+(j?1.3*r(i+5,j):0)]})
     const R=[0,1,2,3,4].map(ring);for(let j=1;j<5;j++)for(let i=1;i<P.length;i++)k.quad(R[j-1][i-1],R[j-1][i],R[j][i],R[j][i-1],rock)
   }else{for(const s of [-1,1])k.box(s*23,-4,-10,34,11,24,'sandstone #b4895b');k.box(0,-15,-10,37.6,57,22,'sandstone #b4895b')}
 }
}
