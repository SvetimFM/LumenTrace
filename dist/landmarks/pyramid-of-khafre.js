// The pyramid of Khafre: steeper than that of Khufu, and at its top the casing is still there.
const stone='limestone #c3ab81|bea67c|c8b187',worn='limestone #b1986d|cbb58b|a68d63',smooth='limestone #dacdae',edge='limestone #d0c19f|dccfb1|c6b590',granite='granite-red #8d6a55|83604c',dark='limestone #2a231b'
const high=136.4,half=y=>(107.6-(y<high-41?1.7:0))*(1-y/143.5),n=150
export default {
 id:'pyramid-of-khafre',name:'Pyramid of Khafre',words:'pyramid of chephren giza pyramids second pyramid egypt',city:'Giza',country:'Egypt',
 at:[29.975985,31.130737],heading:0,year:-2530,foot:{w:215.4,l:215.4},sea:70,
 source:'W. M. F. Petrie, The Pyramids and Temples of Gizeh, 1883 (base 215.26 m, slope 53 deg 10 min); M. Lehner, The Complete Pyramids, 1997 (143.5 m once, 136.4 m now)',
 dims:[{what:'height',m:136.4,along:'y'},{what:'side at the foot',m:215.26,along:'u',from:0,to:.9},{what:'side at the foot, north to south',m:215.26,along:'v',from:0,to:.9}],
 view:{eye:[210,1.7,120],look:[0,55,0],lens:30,hour:9,near:[0,1.7,112]},
 build(k){
   const ring=(y,o=0)=>{const a=107.6*(1-y/143.5)+o;return [[a,y,a],[-a,y,a],[-a,y,-a],[a,y,-a]]}
   k.box(0,0,0,1,215.26,215.26,granite)
   if(!k.level){k.loft([0,48,95].map(y=>ring(y,-1.7)),stone.split('|')[0]);k.loft([95,high].map(y=>ring(y)),smooth,{cap:true});return}
   const y1=high-39
   for(let i=0;i<n;i++){const y=1+(y1-1)*i/n,a=half(y)-.18*(i%3)+.2*k.random();k.box(0,0,y,1+(y1-1)*(i+1)/n,2*a,2*a,stone)}
   // The cap: smooth faces, laid in courses, whose lower edge has crumbled away.
   const courses=26
   for(let i=0;i<courses;i++){const y=y1+(high-y1)*i/courses,Y=y1+(high-y1)*(i+1)/courses;k.loft([ring(y,i%2?.04:0),ring(Y,i%2?.04:0)],i%3?smooth:'limestone #d3c5a5',{cap:i===courses-1})}
   k.box(0,0,y1-.4,y1+.1,2*(107.6*(1-y1/143.5))-.2,2*(107.6*(1-y1/143.5))-.2,edge)
   for(let c=0;c<4;c++)k.at(0,0,0,90*c,()=>{
     const a=107.6*(1-y1/143.5)
     for(let i=0;i<70;i++){const u=(i/69*2-1)*(a-.6),d=(1.2+3.2*k.random()**2)*(1+.7*Math.sin(i*.35+c)),y=y1-d,b=107.6*(1-(y1-d/2)/143.5);k.box(u,b-1.4,y,y1+.4,1.5+.6*k.random(),2.4,edge)}
     for(let i=0;i<190;i++){const y=1+k.random()**1.4*(y1-4),b=half(y);k.box((k.random()*2-1)*(b-1),b-.4,y,y+.5+.8*k.random(),1+2*k.random(),1.3,worn,{turn:10*k.random()-5})}
     for(let i=0;i<60;i++){const y=2+k.random()*(y1-5),b=half(y)-.5;k.box(b,b,y,y+.9,1.8,1.8,worn,{turn:20*k.random()})}
     // The lowest course was of red granite.
     for(let i=0;i<26;i++)if(k.random()<.6)k.box((i-12.5)*8.1,106.7,1,2+.3*k.random(),1.5+5*k.random(),1.5,k.random()<.5?granite:worn)
     for(let i=0;i<34;i++)k.box((k.random()*2-1)*105,107.2,0,.6+1.6*k.random(),1+1.6*k.random(),1.4,worn,{turn:50*k.random()})
     for(let g=0;g<11;g++){const u=(g-5)*19;k.close(u,2,106,()=>{for(let j=0;j<8;j++){const y=1+(y1-1)*j/n;for(let i=0;i<12;i++)k.box(u+(i-6)*1.6+.5*k.random(),half(y)+.06,y+.03,y+.6,.04,.2,dark)}},24)}
   })
   // Two entrances in the north face, the upper one 11.5 m up and 12 m east of the middle.
   k.at(12.4,0,half(11.5),0,()=>{k.box(0,-.2,9.6,14.4,5,2,edge);k.box(0,.85,11,12.4,1.1,.1,dark);k.box(0,.7,12.5,13.4,3,.8,granite);k.box(0,1.2,0,9.6,3.4,2.6,worn)})
 }
}
