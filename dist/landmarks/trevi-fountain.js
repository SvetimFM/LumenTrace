// The Fountain of Trevi by Salvi: a palace front that melts into rocks. Oceanus
// rides on a shell out of a triumphal arch, two tritons lead his horses, one wild
// and one calm, and the water falls into a basin as clear as a pool.
const stone='travertine #e2d8c4|dacfb8|e9e1cf',white='marble-white #f2eee4',wall='lime-render #d9c3a0',shade='travertine #b9ab91',rock='travertine #d8cdb8|cbbfa8|e2d9c6|c2b59d',deep='limestone #2f2a25',glass='glass-tinted #343a3f',water='porcelain #7fc3c4',foam='porcelain #e4f3f1',roof='pantile #b0764f'
const {sin,cos,PI,abs}=Math
export default {
 id:'trevi-fountain',name:'Trevi Fountain',words:'fontana di trevi rome coins oceanus neptune salvi',city:'Rome',country:'Italy',
 at:[41.900946,12.483322],heading:160.5,year:1762,sea:20,foot:{p:[[-24.5,-14],[24.5,-14],[24.5,-2],[19,8],[10,14],[-10,14],[-19,8],[-24.5,-2]]},
 source:'Sovrintendenza Capitolina; Wikipedia, Trevi Fountain (26.3 m high and 49.15 m wide)',
 dims:[{what:'height with the arms',m:26.3,along:'y'},{what:'width of the front',m:49.15,along:'u',from:19.2,to:19.8}],
 view:{eye:[-11,2.2,36],look:[-.5,9.6,-3],lens:24,hour:11,near:[-5,1.7,19]},
 build(k){
   const near=k.level>0,F=-4,H=19.8 // the front of the palace, its cornice
   const win=(u,v,y,Y,w,top)=>{k.box(u,v,y-.2,Y+.2,w+.7,.2,stone);k.box(u,v+.06,y,Y,w,.2,glass);k.box(u,v+.18,y,Y,.08,.05,white);k.box(u,v+.18,(y+Y)/2,(y+Y)/2+.08,w,.05,white);if(top){k.box(u,v+.2,Y+.4,Y+.7,w+1.3,.6,stone);top===1?k.gable(u,v+.2,Y+.7,.75,w+1.4,.6,stone):[1,.78,.44].forEach((q,i)=>k.box(u,v+.2,Y+.7+i*.24,Y+.94+i*.24,(w+1.3)*q,.6,stone))}}
   // ---- the palace of the Poli
   k.box(0,-9.4,0,H,48.4,near?9.2:10.8,wall);k.wedge(0,-8.4,H,H+1.6,48,10.6,roof);k.box(0,F-.5,0,4.2,48.6,1,stone);k.box(0,F-.3,H-1,H,49.15,2.2,stone);k.box(0,F-.4,H-2.6,H-1,48.6,1.3,stone)
   k.box(0,F-.1,3.6,4.3,48.7,1.2,stone)
   for(const s of [-1,1]){
     for(const u of [11.4,17.4,23.4]){k.box(s*u,F+.1,4.2,H-2.6,1.5,.7,stone);if(near){k.box(s*u,F+.2,H-4.3,H-2.6,1.9,.95,white);k.box(s*u,F+.2,4.2,5,2,1,stone)}}
     if(near)for(const u of [14.4,20.4]){win(s*u,F+.05,6,9.4,1.7,u<16?1:2);win(s*u,F+.05,11.6,14.6,1.6,u<16?2:1);k.box(s*u,F+.05,16,16.9,1.7,.2,glass);k.balustrade([s*u-1.5,F+.6],[s*u+1.5,F+.6],4.3,stone,{high:1,every:.4})}
   }
   if(near)for(let i=0;i<48;i++)k.box((i-23.5)*1.02,F+.75,H-1.25,H-1,.5,.5,stone)
   // ---- the arch of triumph in the middle: four columns, an attic, the arms
   k.box(0,F-.4,near?14.4:4,H-2.6,19.6,2.6,stone);k.box(0,F+.8,H-2.6,H,20.2,3.6,stone);k.box(0,F+.7,H-.7,H+.1,21,4.4,stone);k.box(0,F+.3,H,24.1,18.4,3,stone);k.box(0,F+.4,24,24.5,19.2,3.8,white)
   k.box(0,F+1,0,4.6,20.6,3.4,rock)
   if(near){
     k.box(0,F-2.5,4,17,7,.3,shade);k.cyl(0,F-1.2,4.4,12,3,shade,{hole:.86});for(const s of [-1,1]){k.box(s*6.4,F-.4,4,14.6,6.6,2.6,stone);k.box(s*3.4,F-1.6,4,12.2,1,2.4,stone)}
     k.arch(0,F+.92,4,11.6,17,7.6,5.9,2.9,stone,{n:7,trim:white,out:.34});for(let i=0;i<6;i++){const a=PI*(i+.5)/6;k.disc(2.1*cos(a),11.8+2.1*sin(a),F-2.3,.45,.16,white)}
     for(const s of [-1,1]){for(const u of [4.1,9])k.column(s*u,F+2.1,4.6,H-2.6,.62,stone,{order:'corinthian'});for(const u of [4.1,9])k.box(s*u,F+2,3.6,4.6,1.8,1.8,stone)
       // Abundance and Health in their niches, two stories in relief over them.
       k.box(s*6.55,F+.95,5.4,10,2.1,.12,shade);k.disc(s*6.55,10,F+.95,1.05,.12,shade);k.figure(s*6.55,5.6,F+1.35,3.7,white,{left:s>0?[-.3,.6,.14]:[-.17,.45,.06],right:s>0?[.17,.45,.06]:[.3,.66,.16]})
       k.box(s*6.55,F+.96,12,15.4,2.9,.14,white);for(let i=0;i<5;i++)k.ball(s*6.55+(i-2)*.5,13.3+(i%2)*.3,F+1.1,.24,.8,.16,white)
       for(const u of [4.1,9])k.figure(s*u,H+.1,F+2.15,3.5,white,{right:[.26,.7,.14]})}
     k.box(0,F+1.84,20.7,23.5,11.4,.12,white);for(const [y,t,w] of [[22.9,'CLEMENS XII PONT MAX',9.6],[22.1,'AQVAM VIRGINEM',8.4],[21.3,'ANNO DOMINI MDCCXXXV',9.2]])k.word(0,y,F+1.94,w,.52,.06,t,'bronze #5d4a30')
     k.balustrade([-24,F+.4],[-10.2,F+.4],H,stone,{high:1.2,every:.6});k.balustrade([10.2,F+.4],[24,F+.4],H,stone,{high:1.2,every:.6})
     // The arms of the Corsini pope between two angels with trumpets.
     k.ball(0,25,F+1,.95,1.15,.4,white);k.ball(0,25,F+1.3,.6,.75,.3,'marble-white #d8cfbc');k.ball(0,26,F+1,.5,.3,.36,white);for(const s of [-1,1]){k.limb([s*1.5,24.6,F+1],[s*2.3,25.6,F+1],.36,white,{top:.26});k.ball(s*2.45,25.98,F+1,.2,.25,.22,white);k.limb([s*1.5,24.7,F+1.1],[s*3.3,24.6,F+1.3],.24,white);k.beam([s*2.2,25.4,F+.7],[s*3.6,26,F+.5],.5,white,.1);k.bar([s*2.5,25.9,F+1.2],[s*1.5,26.1,F+1.6],.05,white,{top:.12})}
   }
   k.box(0,F+1,24.4,26.3,near?.3:3,.3,white)
   // ---- the rocks, wild, wider than the palace is calm
   const lump=(u,y,v,r)=>k.box(u,v,Math.max(0,y-r*.6),y+r*.5,r*(1.3+k.random()*.8),r*(1.1+k.random()*.7),rock,{turn:k.random()*180,tilt:(k.random()-.5)*26})
   for(let i=0;i<(near?150:16);i++){const t=k.random()*2-1,u=t*22,m=1-abs(t),v=F+1.2+k.random()*(4.6+5*m),y=(4.4-(v-F)*.42)*(.55+.45*k.random());lump(u,Math.max(.5,y),v,near?.8+k.random()*1.3:3)}
   k.box(0,F+3.2,0,2.6,17,5,rock);k.box(0,F+6.2,0,1.5,13,4,rock)
   // Three shells one under the other, and the water between.
   for(const [y,v,r] of [[4.1,F+4.4,2.4],[2.5,F+7,3.3],[1.2,F+9.6,4.2]]){k.cyl(0,v,y-.5,y,r*.55,stone,{top:r});k.cyl(0,v,y-.02,y+.04,r*.9,water);if(near)for(let i=0;i<9;i++){const a=(i-4)*.34;k.beam([r*sin(a),y,v+r*cos(a)],[r*1.08*sin(a),y-1.35,v+r*1.08*cos(a)],r*.3,foam,.06)}}
   // ---- Oceanus on his shell, the tritons, the horses with fins
   if(near)k.at(0,4.6,F+2.6,0,()=>{
     k.cyl(0,.2,.1,1.4,.9,white,{top:1.9,hole:.8});for(let i=0;i<9;i++){const a=(i-4)*.4;k.beam([.9*sin(a),.1,.2+.9*cos(a)],[1.95*sin(a),1.5,.2+1.95*cos(a)],.42,white,.12)}
     k.limb([-.35,1,.1],[-.42,2.6,.3],.36,white,{top:.42});k.limb([.35,1,.1],[.4,2.6,.1],.34,white,{top:.42});k.limb([0,2.7,.15],[0,4.3,.1],.68,white,{top:.72});k.ball(0,4.55,.1,.98,.34,.5,white);k.limb([0,4.7,.12],[0,5,.16],.24,white);k.ball(0,5.36,.2,.32,.42,.36,white);k.ball(0,5.02,.42,.24,.36,.2,white)
     k.limb([.85,4.5,.1],[1.3,3.6,.4],.24,white);k.limb([1.3,3.6,.4],[.7,3.2,1],.19,white);k.limb([-.85,4.5,.1],[-1.6,4,.5],.24,white);k.limb([-1.6,4,.5],[-2.2,3.9,1.2],.18,white);k.bar([-2.25,3.5,1.1],[-2.2,4.7,1.3],.07,white)
     for(let i=0;i<5;i++){const a=i/4;k.limb([-1+a*2,2.9-.5*sin(a*PI),.7],[-.7+a*2,2.7-.5*sin(a*PI),.8],.26,white)}k.limb([.7,3,-.2],[1.6,4.4,-.7],.3,white,{top:.12})
   });else k.cyl(0,F+2.6,4.4,9.6,1.4,white,{top:.7})
   const horse=(s,wild)=>k.at(s*6.4,wild?1.8:2.3,F+7,s*34,()=>{
     const y=wild?.5:0;k.ball(0,1.7+y*.6,-.2,.75,.8,1.5,white,{tilt:wild?-22:-6});if(!near)return
     for(const e of [-1,1]){k.limb([e*.45,1.7+y,.9],[e*.55,wild?1.9+e*.3:1,1.9],.27,white,{top:.17});k.limb([e*.55,wild?1.9+e*.3:1,1.9],[e*.5,wild?1.2:.2,wild?2.3:2],.15,white)
       for(let i=0;i<4;i++)k.beam([e*.6,2.1+y*.6,.1-i*.2],[e*(1.7-i*.16),3-i*.4,-.7-i*.2],.4,white,.07)}
     k.limb([0,2+y,.9],[wild?.3:0,wild?3.5:2.9,1.6],.52,white,{top:.32});k.limb([wild?.3:0,wild?3.5:3,1.55],[wild?.5:0,wild?3.4:2.2,wild?2.6:2.2],.32,white,{top:.19});for(const e of [-.12,.12])k.cone(e+(wild?.3:0),1.45,wild?3.7:3.2,wild?4.1:3.6,.09,white)
     for(let i=0;i<5;i++)k.ball((wild?.06*i:0),2.4+i*.3+y*.5,.62+i*.16,.14,.3,.26,white)
     k.limb([0,1.6,-1.4],[.2,.5,-2.4],.5,white,{top:.26});k.limb([.2,.5,-2.4],[.3,1.5,-3],.26,white,{top:.08})
     // The triton at its side.
     k.at(s*1.7,wild?.2:.2,.2,-s*20,()=>{k.limb([0,.2,0],[0,1.4,0],.42,white,{top:.36});k.limb([0,1.4,0],[s*.1,2.5,.1],.42,white,{top:.48});k.ball(s*.1,3.15,.15,.26,.33,.29,white);k.limb([-.4,2.5,.1],[-s*.9,wild?3.1:2.3,.7],.17,white);k.limb([.4,2.5,.1],[wild?.8:.5,wild?1.7:3.1,.6],.17,white);if(!wild)k.bar([.4,3.05,.4],[.7,3.5,1.3],.06,white,{top:.26});k.limb([-.2,.4,.1],[-.5,-.5,.8],.28,white,{top:.14});k.limb([.2,.4,.1],[.5,-.5,.8],.28,white,{top:.14})})
   })
   horse(-1,true);horse(1,false)
   // ---- the basin, sunken in truth; here its rim stands on the square
   const rim=[[-19.4,F+1],[-19.4,2.6],[-15.6,8.6],[-9,12.6],[0,14],[9,12.6],[15.6,8.6],[19.4,2.6],[19.4,F+1]]
   k.prism(rim,0,.5,stone,{roof:water})
   for(let i=1;i<rim.length;i++){const [a,b]=rim[i-1],[c,d]=rim[i];k.beam([a,.36,b],[c,.36,d],.72,white,.8)}
   if(near){for(let i=1;i<rim.length;i++){const [a,b]=rim[i-1],[c,d]=rim[i];for(let j=0;j<3;j++){const t=(j+.5)/3;k.cyl((a+(c-a)*t)*1.055,(b+(d-b)*t)*1.055,0,.75,.17,stone,{top:.13});k.ball((a+(c-a)*t)*1.055,.85,(b+(d-b)*t)*1.055,.17,.17,.17,stone)}}
     // White water where it falls, coins on the ground.
     for(let i=0;i<26;i++){const t=k.random()*2-1,v=F+5.6+(1-abs(t))*4.6;k.beam([t*17,1.9+k.random(),v-.8],[t*17+.2,.45,v+.3],.3+k.random()*.5,foam,.06)}
     for(let i=0;i<30;i++)k.ball((k.random()-.5)*26,.51,F+9+k.random()*7,.5+k.random()*.6,.03,.3+k.random()*.3,foam)
     for(const s of [-1,1])k.lamp(s*12,.9,F+8,.12)}
 }
}
