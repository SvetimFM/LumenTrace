// India Gate: a high arch of pale stone on a red foot, a broad cornice, and steps up to a bowl.
const stone='sandstone #cfb68e|cab087|d5bd97',plain='sandstone #cfb68e',pale='sandstone #dbc6a2',shade='sandstone #a98f69',red='sandstone #a4644a',dark='sandstone #54442f',ink='sandstone #7a6345'
export default {
 id:'india-gate',name:'India Gate',words:'india gate all india war memorial delhi arch rajpath kartavya path',city:'New Delhi',country:'India',
 at:[28.612932,77.229492],heading:272,year:1931,foot:{w:27.4,l:17.8},sea:214,
 source:'Wikipedia, India Gate (42 m high, larger opening 9.1 m wide); OpenStreetMap (foot of 27.4 x 17.8 m, direction); heights of the parts are assumed',
 dims:[{what:'height',m:42,along:'y'},{what:'width of the foot (map)',m:27.4,along:'u',from:0,to:1},{what:'depth of the foot (map)',m:17.8,along:'v',from:0,to:1}],
 view:{eye:[24,1.7,66],look:[0,18.5,0],lens:30,hour:17,near:[-4,1.7,20]},
 build(k){
   const near=k.level>0,W=24.4,D=14.4,F=D/2
   // ---- foot of red stone, in two halves on either side of the way
   for(const s of [-1,1]){k.box(s*9.35,0,0,1.1,8.7,17.8,near?red:'sandstone #a4644a');if(near){k.box(s*9.1,0,1.1,1.9,7.8,16.4,stone);k.box(s*8.95,0,1.9,2.5,7.5,15.4,pale)}}
   k.box(0,0,0,.25,10,17.8,near?red:plain)
   // ---- the arch
   k.arch(0,F,1.1,18.6,30.2,W,9.1,D,near?stone:plain,{n:near?9:4})
   if(near){
     for(const q of [0,180])k.at(0,0,0,q,()=>{
       k.outline(0,F+.06,2.5,18.6,9.7,.34,pale,{n:9});k.box(0,F+.25,23,25,1.3,.8,pale)
       for(const s of [-1,1]){
         const u=s*8.4
         // Two shallow fields in each pier, the lower one with a niche, a moulding at the springing.
         k.box(u,F+.12,17.6,18.6,7.5,.5,pale);k.box(u,F+.2,18.2,18.6,7.7,.7,pale)
         k.box(u,F+.05,3.2,3.7,6.9,.3,shade);k.box(u,F+.06,12.4,12.9,7.2,.3,pale)
         for(const t of [-1,1])k.box(u+t*3.4,F+.05,2.5,17.6,.75,.24,pale)
         k.box(u,F+.02,20.4,27,5.4,.08,pale);k.box(u,F+.06,20.8,26.6,4.8,.08,stone)
       }
     })
   }
   // ---- the lower way through both piers, from side to side
   if(near)for(const s of [-1,1])k.at(0,0,0,s*90,()=>{
     const E=W/2
     k.filled(0,E+.02,1.9,9.2,5,dark,{n:7});k.outline(0,E+.06,1.9,9.2,5.4,.26,pale,{n:7});k.box(0,E+.2,11.4,12.6,.9,.6,pale)
     for(const t of [-1,1]){k.column(t*3.9,E+.45,2.5,12.6,.62,pale);k.box(t*3.9,E+.5,1.1,2.5,1.9,1.7,stone);k.ball(t*3.9,14.3,E+.45,.62,1.05,.62,pale);k.box(t*6.2,E+.05,2.5,27,.9,.24,pale)}
     k.box(0,E+.35,12.6,13.4,10.2,1.5,pale);k.box(0,E+.12,17.6,18.6,14.6,.5,pale);k.box(0,E+.04,20,26.6,7,.1,pale);k.filled(0,E+.12,20.6,23.2,3,dark,{n:5});k.outline(0,E+.16,20.6,23.2,3.2,.16,pale,{n:5})
     // The soffit side of the same way.
     k.at(0,0,0,180,()=>{k.filled(0,-4.52,1.9,9.2,5,dark,{n:7});k.outline(0,-4.48,1.9,9.2,5.3,.2,pale,{n:7})})
   })
   // ---- frieze with suns, the great cornice, and the attic with the name
   k.box(0,0,28.2,30.6,W+.5,D+.5,near?pale:plain)
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const l=q%2?D:W,z=(q%2?W:D)/2+.27,n=q%2?6:10;for(let i=0;i<n;i++){const u=(i+.5-n/2)*l/n;k.disc(u,29.4,z,.78,.16,shade);k.disc(u,29.4,z+.06,.62,.16,pale,{hole:.55});k.disc(u,29.4,z+.08,.24,.16,pale)}})
   if(near){k.box(0,0,30.6,31,W+1.2,D+1.2,pale);k.box(0,0,31,31.4,W+2,D+2.2,stone);k.box(0,0,31.4,32.2,W+2.8,D+3.2,pale);k.box(0,0,32.2,32.5,W+2.2,D+2.6,shade)}
   else k.box(0,0,30.6,32.5,W+2.8,D+3.2,plain)
   k.box(0,0,32.5,36.6,W-2.6,D-1.6,near?stone:plain)
   if(near)for(const q of [0,180])k.at(0,0,0,q,()=>{
     const z=F-.78;k.word(0,34.9,z,8.6,2,.14,'INDIA',ink);k.word(-8.2,34.7,z,4,.9,.12,'MCMXIX',ink);k.word(8.2,34.7,z,4,.9,.12,'MCMXIV',ink)
     k.box(0,z,36.2,36.7,W-2.2,.5,pale);k.box(0,z,32.5,33.1,W-2.2,.4,pale)})
   k.box(0,0,36.6,38.2,near?W-7:17.4,D-4,near?stone:plain);k.box(0,0,38.2,39.6,12.6,9,near?pale:plain)
   if(near){k.box(0,0,37.9,38.25,W-6.6,D-3.6,pale);k.box(0,0,39.4,39.75,13,9.4,pale);k.cyl(0,0,39.7,40.5,4.3,stone,{top:3.9});k.cyl(0,0,40.5,41.5,3.4,pale,{top:4.3});k.cyl(0,0,41.5,42,4.4,pale,{hole:.86});k.cyl(0,0,41.4,41.6,3.9,shade)}
   else k.cyl(0,0,39.6,42,3.9,plain)
 }
}
