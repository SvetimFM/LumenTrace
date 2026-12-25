// The Brandenburg Gate by Langhans: twelve Doric columns in two rows, five ways
// through between walls, a low attic, and Victoria driving four horses into the city.
const stone='sandstone #cfbd9a|c6b38e|d8c8a8|bda982',white='sandstone #d8c8a8',shade='sandstone #a8946f',deep='limestone #2f2a23',green='copper-patina #6fa08a',dark='copper-patina #557f6d',roof='copper-patina #86a99a'
export default {
 id:'brandenburg-gate',name:'Brandenburg Gate',words:'brandenburger tor berlin quadriga pariser platz',city:'Berlin',country:'Germany',
 at:[52.516275,13.377702],heading:83.5,year:1791,sea:35,foot:{p:[[-32,14],[-18,14],[-17,6.4],[17,6.4],[18,14],[32,14],[32,-6.5],[-32,-6.5]]},
 source:'Senatsverwaltung Berlin; Encyclopaedia Britannica and Wikipedia, Brandenburg Gate (26 m high, 62.5 m wide with its side buildings, 11 m deep, columns 13.5 m high)',
 dims:[{what:'height with the quadriga',m:26,along:'y'},{what:'width with the side buildings',m:62.5,along:'u',from:3,to:5},{what:'width of the attic',m:33.9,along:'u',from:17.3,to:17.7}],
 view:{eye:[-21,1.7,52],look:[-1,11.5,0],lens:28,hour:8.5,near:[-6,1.7,22]},
 build(k){
   const near=k.level>0,U=[3.75,9.3,14.85]
   k.box(0,0,0,.25,36,14.4,'granite-grey #a9a49a');k.box(0,0,.25,.5,34.6,13,stone)
   // ---- six walls, each with a column before and behind it
   for(const s of [-1,1])for(const u of U)k.at(s*u,0,0,0,()=>{
     k.box(0,0,.5,14.1,1.35,7.4,stone)
     for(const e of [-1,1]){
       if(near)k.column(0,e*4.75,.7,14.1,.9,stone,{order:'doric',slim:.82,flutes:20});else k.box(0,e*4.75,.5,14.1,1.7,1.7,stone)
       if(near){k.cyl(0,e*4.75,.5,.86,1.12,white,{top:1.02});k.box(0,e*3.5,.5,14.1,1.6,.7,stone)}
     }
     if(near)for(const e of [-1,1]){k.box(e*.72,0,3.9,7.2,.1,4.6,shade);k.box(e*.75,0,4.1,7,.1,4.3,white);k.box(e*.7,0,.5,1.3,.12,7.5,white);k.box(e*.72,0,9,9.2,.12,7.5,white)
       for(let i=0;i<4;i++){k.ball(e*.8,5.3+(i%2)*.3,(i-1.5)*.95,.1,.72,.24,white);k.ball(e*.82,6.2+(i%2)*.25,(i-1.5)*.95,.1,.16,.14,white)}}
   })
   // ---- architrave, triglyphs, cornice
   k.box(0,0,14.1,15.3,33.2,11.2,stone);k.box(0,0,15.3,16.8,33,11,near?shade:stone);k.box(0,0,16.8,17.25,35,13,white)
   if(near){
     const bay=(n,l,v,t)=>k.at(0,0,0,t,()=>{for(let i=0;i<=n;i++){const u=(i/n-.5)*(l-.9);k.box(u,v,15.35,16.8,.9,.3,stone);for(const e of [-.15,.15])k.box(u+e,v+.15,15.45,16.65,.07,.05,shade);k.box(u,v+.1,15,15.12,.9,.16,white);k.box(u,v+.75,16.62,16.82,.9,.8,white)
       if(i<n){const m=(i+.5)/n*(l-.9)-(l-.9)/2;k.ball(m-.2,16.05,v-.08,.2,.5,.12,white);k.ball(m+.25,16,v-.08,.24,.42,.12,white)}}
       k.box(0,v,15.18,15.34,l,.26,white)})
     for(const t of [0,180])bay(18,33.1,5.55,t);for(const t of [90,270])bay(6,11.1,16.55,t)
   }
   // ---- the attic in steps, a relief of peace in its middle
   k.box(0,0,17.25,18.4,33.9,10.4,stone);k.box(0,0,18.4,20,14.6,9.4,stone);k.box(0,0,19.9,20.3,15.6,10.4,white)
   if(near){
     for(const s of [-1,1]){k.box(s*11.9,0,18.4,18.9,10,10,stone);k.box(s*10.9,0,18.9,19.4,7.6,9.7,stone);k.box(s*12,0,18.35,18.5,9.8,10.6,white)}
     for(const t of [-1,1]){k.box(0,t*4.72,18.5,19.75,13.8,.1,shade);for(let i=0;i<22;i++){const u=(i-10.5)*.6,h=.95-Math.abs(i-10.5)*.018;k.ball(u,18.55+h*.45,t*4.8,.17,h*.5,.12,white);k.ball(u+.05,18.6+h,t*4.82,.09,.11,.09,white)}}
   }
   // ---- the quadriga, in copper
   k.box(0,-.2,20.3,21.2,6.6,4.6,green)
   const horse=(u,lift,turn)=>k.at(u,21.2,1.5,turn,()=>{
     k.ball(0,1.42,-.15,.36,.4,.95,green);if(!near){k.box(0,-.1,0,1.4,.4,1.2,green);k.ball(0,2.1,.8,.2,.6,.35,green);return}
     for(const e of [-1,1]){const up=(e>0)===lift;k.limb([e*.2,1.3,.55],[e*.22,.8,up?1.05:.62],.15,green,{top:.09});k.limb([e*.22,.8,up?1.05:.62],[e*.22,up?.42:.03,up?.8:.6],.08,green)
       k.limb([e*.2,1.4,-.8],[e*.22,.75,-1.05],.2,green,{top:.1});k.limb([e*.22,.75,-1.05],[e*.22,.03,-.85],.085,green)}
     k.limb([0,1.62,.6],[0,2.35,1],.28,green,{top:.17});k.limb([0,2.38,.98],[0,2.05,1.45],.16,green,{top:.1});for(const e of [-.07,.07])k.cone(e,.95,2.45,2.68,.05,green);k.limb([0,1.65,-1],[0,.8,-1.4],.1,green,{top:.05});k.beam([0,1.8,.42],[0,2.5,.82],.06,dark,.2)
   })
   for(const [u,l,t] of [[-2.1,1,-9],[-.72,0,-2],[.72,1,2],[2.1,0,9]])horse(u,!!l,t)
   k.at(0,21.2,-1.3,0,()=>{
     // The car, Victoria with her wings, the staff with oak wreath, cross and eagle.
     if(near){for(const s of [-1,1]){for(const h of [.82])k.at(s*.95,0,-.1,90,()=>{k.disc(0,.66,0,.66,.12,green,{hole:.84});for(let i=0;i<4;i++){const a=i*Math.PI/4;k.bar([.6*Math.cos(a),.66+.6*Math.sin(a),0],[-.6*Math.cos(a),.66-.6*Math.sin(a),0],.045,green)}})}
       k.cyl(0,0,.6,1.7,.78,green,{top:.86,hole:.86});k.box(0,0,.5,.66,1.5,1.2,green)
       k.cyl(0,-.1,.7,2.1,.36,green,{top:.25});k.cyl(0,-.1,2.1,2.8,.24,green,{top:.3});k.ball(0,3.16,-.06,.17,.22,.19,green);k.limb([-.28,2.72,-.1],[-.75,2.5,.35],.09,green);k.limb([-.75,2.5,.35],[-.7,2.75,.75],.08,green);k.limb([.28,2.72,-.1],[.6,2.2,.4],.09,green)
       for(const s of [-1,1])for(let i=0;i<5;i++)k.beam([s*.2,2.65-i*.12,-.32],[s*(1.25-i*.17),3.35-i*.52,-.62],.2,green,.05)
       k.disc(-.7,3.9,.75,.42,.09,dark,{hole:.72});k.box(-.7,.75,3.7,4.1,.1,.08,dark);k.box(-.7,.75,3.85,3.95,.4,.08,dark);k.ball(-.7,4.5,.75,.13,.24,.13,dark);for(const s of [-1,1])k.beam([-.7+s*.05,4.4,.75],[-.7+s*.52,4.72,.75],.2,dark,.06)
       for(const u of [-2,-.7,.7,2])k.bar([u*.2,1.6,.4],[u,2.2-.0,2.9],.02,dark)}
     else k.cyl(0,0,0,3.3,.8,green,{top:.3})
     k.bar([-.7,near?.9:1,.75],[-.7,4.8,.75],.05,dark)
   })
   // ---- the two side buildings like small temples, open towards the square
   for(const s of [-1,1])k.at(s*24.4,0,3.4,0,()=>{
     const W=13.6,L=19.4,h=7.4
     k.box(0,0,0,.45,W,L,stone);k.box(-s*.6,-1,.45,h,near?8.6:11.6,L-(near?6:3),stone);k.box(0,0,h,h+1.7,W-.6,L-.8,near?shade:stone);k.box(0,0,h+1.7,h+2.1,W+.2,L,white);k.gable(0,0,h+2.1,2.6,W+.1,L-.1,roof)
     k.box(0,0,h,h+.75,W-.5,L-.7,stone)
     if(!near)return
     for(const t of [-1,1]){k.gable(0,t*(L/2-.02),h+2.1,2.3,W-1.4,.1,stone);for(const e of [-1,1])k.beam([e*(W/2),h+2.15,t*(L/2)],[0,h+4.72,t*(L/2)],.34,white,.4)}
     for(let i=0;i<6;i++)for(const t of [-1,1])k.column((i-2.5)*(W-1.7)/5,t*(L/2-1),.45,h,.48,stone,{order:'doric'})
     for(let i=1;i<8;i++)for(const t of [-1,1])k.column(t*(W/2-.85),-L/2+1+i*(L-2)/8,.45,h,.48,stone,{order:'doric'})
     for(const [l,n,t,v] of [[W-.6,10,0,L/2-.38],[W-.6,10,180,L/2-.38],[L-.8,14,90,W/2-.28],[L-.8,14,270,W/2-.28]])k.at(0,0,0,t,()=>{for(let i=0;i<=n;i++)k.box((i/n-.5)*(l-.5),v,h+.75,h+1.7,.5,.16,stone)})
     k.box(-s*.6,5.75,.45,5,1.7,.14,deep);for(const e of [-2.8,2.8])k.box(-s*.6+e,5.75,1.8,4.6,1.1,.14,'glass-tinted #30363a')
     for(let i=0;i<4;i++)k.box(-s*4.95,(i-2)*3,1.6,4.6,.1,1.2,'glass-tinted #30363a')
   })
   // The lamps on the walls of the passages, the stones of the way.
   if(near)for(const s of [-1,1])for(const u of U)k.lamp(s*u,3.4,-3.9,.12)
   k.close(-6,1.7,14,()=>{for(let i=0;i<34;i++)for(let j=0;j<3;j++)k.box((i-16.5)*1.05,(j-1)*4.2,.5,.512,1.02,4.1,i+j&1?'granite-grey #a39d92':'granite-grey #b3ada1')})
 }
}
