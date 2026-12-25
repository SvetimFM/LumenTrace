// The Elizabeth Tower, whose great bell is Big Ben. A panelled shaft of honey
// stone, a wider clock stage, an open belfry and two roofs of cast iron.
const stone='limestone #dcc9a0|d6c298|e1cfa9',shade='limestone #c9b48a',deep='limestone #2a241c',iron='steel-painted #4a4f51',dark='steel-painted #3a3e41',gold='gold #c9a13b',blue='steel-painted #23406b',ground='limestone #bf9f58',opal='porcelain #efece0'
const sq=(y,r)=>[[r,y,r],[r,y,-r],[-r,y,-r],[-r,y,r]]
// [height, half the width] of the lower and the upper roof, both a little hollow.
const low=[[67.9,6.75],[69.4,5.75],[72.5,4.75],[78.6,3.15]],high=[[84.1,3.1],[85.2,2.3],[88,1.42],[92.3,.3]]
const bands=[3.4,9.6,16,22.6,29.2,35.8,42.2]
export default {
 id:'elizabeth-tower',name:'Elizabeth Tower',words:'big ben clock tower westminster parliament st stephens tower',city:'London',country:'United Kingdom',
 at:[51.500701,-.124573],heading:6.4,year:1859,foot:{w:14.2,l:14.2},sea:5,
 source:'UK Parliament, Big Ben facts and figures (96 m, dials of 7 m, 55 m up); Encyclopaedia Britannica and Wikipedia, Big Ben (316 ft, 40 ft square, dials 22.5 ft)',
 dims:[{what:'height',m:96.3,along:'y'},{what:'width of the shaft',m:12.2,along:'u',from:11,to:15},{what:'depth of the shaft',m:12.2,along:'v',from:11,to:15}],
 view:{eye:[118,6.5,34],look:[0,47,0],lens:28,hour:9,near:[0,1.7,11]}, build(k){
   const near=k.level>0
   k.box(0,0,0,1.5,13.9,13.9,stone);k.box(0,0,1.5,2.6,13.2,13.2,stone)
   k.box(0,0,2.6,48,11,11,stone);k.box(0,0,48,60.6,13,13,stone)
   k.box(0,0,60.6,67,10.6,10.6,deep);k.box(0,0,66.6,67.6,13.6,13.6,stone);k.box(0,0,67.6,67.95,14,14,gold)
   const far=q=>near?q:[q[0],q[1],q[3]]
   k.loft(far(low).map(p=>sq(...p)),iron);k.loft(far(high).map(p=>sq(...p)),iron)
   k.box(0,0,78.4,79.1,7,7,gold);k.box(0,0,79.1,82.9,3.4,3.4,dark);k.box(0,0,82.9,84.1,6.5,6.5,iron)
   // The finial: a stem, an orb, a crown and a cross.
   k.cyl(0,0,92,95.2,.16,gold);k.ball(0,93.1,0,.55,.5,.55,gold)
   k.box(0,0,95,96.3,.14,.14,gold);k.box(0,0,95.55,95.75,.75,.1,gold)
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     // Corner posts run up from the ground and end in pinnacles.
     k.box(5.35,5.35,0,48.4,1.5,1.5,stone);k.box(5.9,5.9,47.6,68.6,1.9,1.9,stone)
     k.pyramid(5.9,5.9,68.6,4.6,1.5,1.5,near?stone:iron)
     // The dial: opal glass in a square frame of gold and blue.
     k.box(0,6.56,50.1,59.7,9.5,.16,ground);k.disc(0,54.9,6.72,3.45,.24,opal)
     if(near){k.disc(0,54.9,6.68,3.75,.2,gold);k.beam([0,54.9,6.93],[-1.55,56.6,6.93],.38,blue,.08);k.beam([.35,54.1,7],[-1.2,57.9,7],.24,blue,.08)}
     if(!near){for(const s of [-3.5,0,3.5])k.box(s,5.5,61.4,66.4,.9,.5,stone);return}
     // ---- the way in and the plinth
     k.box(0,6.95,0,1.2,13,.2,shade);k.filled(0,6.72,0,2,1.5,'oak #3b2a1c',{kind:'pointed',rise:1});k.outline(0,6.8,0,2,1.7,.12,stone,{kind:'pointed',rise:1.15})
     // ---- the shaft: three bays of two lights between ribs, seven storeys
     for(const s of [-1,1]){k.box(s*1.55,5.62,2.6,47.6,.42,.42,stone);k.box(s*4.45,5.56,2.6,47.6,.3,.3,stone)}
     for(let b=-1;b<2;b++)k.box(b*3,5.56,2.6,47.6,.2,.2,stone)
     bands.forEach((y,i)=>{
       k.box(0,5.62,y,y+.5,11.6,.5,stone);k.box(0,5.6,y+.62,y+1.5,9.2,.2,shade)
       k.box(5.35,5.35,y,y+.45,1.75,1.75,stone)
       const Y=bands[i+1]??47
       for(let b=0;b<6;b++){
         const u=(Math.floor(b/2)-1)*3+(b%2?.68:-.68)
         // Every light is a panel. The slits that light the stair are deeper.
         k.filled(u,5.52,y+1.9,Y-1.1,.78,(b+i)%3?shade:deep,{kind:'pointed',n:1})
         k.box(u,5.62,(y+Y)/2+.3,(y+Y)/2+.5,1,.16,stone)
       }
     })
     // ---- the corbels under the clock
     for(let i=0;i<4;i++)k.box(0,5.6+.12*i,46.9+.45*i,47.4+.45*i,11.8+.35*i,.5+.24*i,stone)
     for(let i=0;i<11;i++)k.box((i-5)*1.02,6.3,46.6,48.3,.32,.5,stone)
     k.box(0,6.6,48.5,49,12.6,.45,stone);k.box(0,6.7,49.2,49.75,9.4,.1,blue)
     // Domine salvam fac reginam nostram Victoriam primam: a line of gold from below.
     for(let i=0;i<12;i++)k.box((i-5.5)*.76,6.76,49.32,49.62,.5,.08,gold)
     // ---- the dial and its frame
     for(const s of [-1,1]){k.box(s*4.72,6.74,49.9,60,.34,.4,stone);k.box(s*4.35,6.68,50.1,59.7,.16,.16,blue);k.box(0,6.68,54.9+s*4.45-.1,54.9+s*4.45+.1,8.6,.16,blue)
       for(const S of [-1,1])k.disc(s*3.55,54.9+S*3.55,6.7,.62,.12,blue,{hole:.45})}
     k.disc(0,54.9,6.9,3.5,.12,gold,{hole:.95});k.disc(0,54.9,6.88,2.62,.1,blue,{hole:.95});k.disc(0,54.9,6.88,3.28,.1,blue,{hole:.96});k.disc(0,54.9,6.9,.9,.1,blue,{hole:.9});k.disc(0,54.9,7,.24,.2,blue)
     for(let i=0;i<12;i++){const a=i*Math.PI/6,s=Math.sin(a),c=Math.cos(a);k.beam([2.7*s,54.9+2.7*c,6.87],[3.24*s,54.9+3.24*c,6.87],i%3?.2:.34,blue,.06);k.bar([.9*s,54.9+.9*c,6.86],[2.6*s,54.9+2.6*c,6.86],.035,blue)}
     // ---- shields over the dial, then the belfry
     k.box(0,6.62,59.9,60.5,12.6,.5,stone)
     for(let i=0;i<7;i++)k.box((i-3)*1.36,6.62,60.62,61.3,.9,.12,i%2?blue:gold)
     k.box(0,6.5,61.4,61.75,10.2,.7,stone)
     k.arcade(7,[-4.95,6.3],[4.95,6.3],61.7,64.7,66.7,1.02,.8,stone,{kind:'pointed',n:3,rise:1.05})
     for(let i=0;i<6;i++)k.box((i-2.5)*1.414,6.36,61.7,66.6,.2,.3,stone)
     k.balustrade([-4.9,6.35],[4.9,6.35],61.7,stone,{high:.95,every:.5})
     k.box(0,6.75,66.3,66.6,13.4,.4,shade)
     for(let i=0;i<17;i++)k.box((i-8)*.72,6.8,67.9,68.7,.3,.16,gold)
     // ---- pinnacles
     for(const y of [48.2,52,56,60.2,64])k.box(5.9,5.9,y,y+.4,2.15,2.15,stone)
     for(const [y,Y] of [[49,51.7],[52.8,55.7],[56.8,59.9],[61,63.7],[64.8,67.8]])for(const s of [0,90])k.at(5.9,0,5.9,s,()=>k.filled(0,.96,y,Y-.7,.8,shade,{kind:'pointed',n:1}))
     k.box(5.9,5.9,68.5,68.8,1.8,1.8,gold);k.ball(5.9,73.3,5.9,.2,.24,.2,gold)
     // ---- the lower roof: ribs of iron and three rows of gilded dormers
     for(let i=1;i<low.length;i++){const [y,r]=low[i-1],[Y,R]=low[i];k.bar([r,y,r],[R,Y,R],.17,gold)
       for(const s of [-.5,0,.5])k.bar([s*r,y,r],[s*R,Y,R],.09,dark)}
     for(const [y,n,w] of [[70.2,3,1.15],[73.4,3,.8],[76,2,.7]])for(let i=0;i<n;i++){
       const r=low.reduce((q,[Y,R],j)=>{const [Z,S]=low[j+1]??[Y+1,R];return y>=Y&&y<Z?R+(S-R)*(y-Y)/(Z-Y):q},0),u=(i-(n-1)/2)*r*.62
       k.box(u,r-.05,y,y+w*1.15,w*.8,.7,iron);k.box(u,r+.32,y+.12,y+w,w*.5,.08,deep);k.gable(u,r-.05,y+w*1.15,w*.75,w*1.1,.8,gold)
     }
     for(const y of [71,74.6])k.box(0,low[1][1]-(y>72?1.4:.55),y,y+.14,9.6-(y>72?2:0),.16,dark)
     // ---- the lantern, lit while Parliament sits
     k.arcade(5,[-2.9,2.95],[2.9,2.95],79.1,81.5,83,.82,.3,gold,{kind:'pointed',n:2,rise:.7})
     k.box(2.9,2.9,79,83.4,.5,.5,iron);k.pyramid(2.95,2.95,84.1,2,.5,.5,gold)
     k.box(0,3.2,82.9,83.15,6.6,.2,gold);k.box(0,3.25,83.9,84.12,6.8,.2,gold)
     k.balustrade([-3.4,3.4],[3.4,3.4],79,gold,{high:.8,every:.5})
     for(let i=1;i<high.length;i++){const [y,r]=high[i-1],[Y,R]=high[i];k.bar([r,y,r],[R,Y,R],.12,gold)}
     k.box(0,2.35,85.1,86.2,.7,.6,iron);k.gable(0,2.35,86.2,.7,.9,.7,gold);k.ball(0,87.2,2.1,.12,.2,.12,gold)
     // Joints of the ashlar and the steps of the plinth.
     k.close(0,1.7,7,()=>{for(let y=.45;y<1.5;y+=.35)k.box(0,6.96,y,y+.02,13.95,.02,shade)
       for(let y=3;y<16;y+=.45)k.box(0,5.515,y,y+.02,10,.02,shade)
       for(let i=0;i<13;i++)k.box((i-6)*1.02,7,1.18,1.5,.5,.12,stone)})
   })
   if(near)k.lamp(0,81,0,.5)
 }
}
