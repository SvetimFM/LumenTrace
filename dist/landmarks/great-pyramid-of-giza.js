// The pyramid of Khufu as it stands: the casing is gone but for some stones at the foot of the
// north face, and the top is missing. 201 courses, each one a slab whose blocks show at its edge.
const stone='limestone #c6ae84|c1a97f|cab38a',worn='limestone #b89f74|cfb98f|ab9268|c4ac82',white='limestone #dccfb2|d5c7a8',dark='limestone #2a231b'
const high=138.5,courses=201,{max,min,exp}=Math
// Courses are 1.5 m at the foot and half a metre above, with thick ones between them (Petrie).
const line=(()=>{
 const h=Array.from({length:courses},(_,i)=>.55+.95*exp(-i/7)+.62*exp(-(((i-34)/2.2)**2))*(i>=34?1:0)+.3*exp(-(((i-44)/1.6)**2))+.28*exp(-(((i-67)/2.4)**2))+.3*exp(-(((i-98)/2.6)**2))+.2*exp(-(((i-118)/2.4)**2))),all=h.reduce((a,b)=>a+b)
 let y=0;return [0,...h.map(v=>y+=v*high/all)]
})()
// Half the side of the core at a height. The casing went 1.6 m farther out.
const half=y=>113.6*(1-y/144.3)
export default {
 id:'great-pyramid-of-giza',name:'Great Pyramid of Giza',words:'pyramid of khufu cheops giza pyramids egypt',city:'Giza',country:'Egypt',
 at:[29.979165,31.134213],heading:0,year:-2560,foot:{w:230.4,l:230.4},sea:60,
 source:'W. M. F. Petrie, The Pyramids and Temples of Gizeh, 1883 (base 230.35 m, courses, entrance 7.3 m east of the middle); Encyclopaedia Britannica (147 m once, 138.5 m now)',
 dims:[{what:'height',m:138.5,along:'y'},{what:'side at the pavement',m:230.35,along:'u',from:0,to:.4},{what:'side at the pavement, north to south',m:230.35,along:'v',from:0,to:.4}],
 view:{eye:[150,1.7,190],look:[0,52,0],lens:26,hour:16.5,near:[3,1.7,121]},
 build(k){
   if(!k.level){
     k.box(0,0,0,.5,230.35,230.35,stone)
     const ring=y=>{const a=half(y);return [[a,y,a],[-a,y,a],[-a,y,-a],[a,y,-a]]}
     k.loft([0,45,90,high].map(ring),stone.split('|')[0],{cap:true});return
   }
   // The pavement and the socle of the casing.
   k.box(0,0,0,.45,230.35,230.35,white)
   const door=7.3
   for(let i=0;i<courses;i++){
     const y=line[i],Y=line[i+1],a=half(y)-(i%3?.12:0)+.1*(k.random()-.5)
     if(y>9&&Y<25){
       // The entrance lies in a breach of the north face.
       const wide=8.5-.22*(y-9),in_=9-.25*(y-9)
       k.box(0,-in_/2,y,Y,2*a,2*a-in_,stone);k.box((-a+door-wide)/2,a-in_/2,y,Y,a+door-wide,in_,stone);k.box((a+door+wide)/2,a-in_/2,y,Y,a-door-wide,in_,stone)
     }else k.box(0,0,y,Y,2*a,2*a,stone)
   }
   // Blocks that lie loose on the steps or stand out of their course, and worn corners.
   for(let i=0;i<620;i++){
     const j=Math.floor(k.random()**1.5*(courses-6)),y=line[j],h=(line[j+1]-y),a=half(y),side=Math.floor(k.random()*4),u=(k.random()*2-1)*(a-1)
     k.at(0,0,0,90*side,()=>k.box(u,a-.35,y+.02,y+h*(.8+.5*k.random()),1+1.6*k.random(),.9+.5*k.random(),worn,{turn:k.random()*8-4}))
   }
   for(let c=0;c<4;c++)k.at(0,0,0,90*c,()=>{for(let i=0;i<70;i++){const j=Math.floor(k.random()*(courses-4)),a=half(line[j])-.5;k.box(a,a,line[j]+.05,line[j+1]+.1,1.6+k.random(),1.6+k.random(),worn,{turn:12*k.random()})}})
   // The casing stones that are left, and rubble along the foot.
   for(let i=0;i<14;i++)k.wedge((i-7)*1.55+1,114.4,.45,1.95,1.5,2,white)
   for(let i=0;i<120;i++){const s=Math.floor(k.random()*4),u=(k.random()*2-1)*112;k.at(0,0,0,90*s,()=>k.box(u,114.2+k.random()*.8,.4,.9+k.random(),1+k.random(),1,worn,{turn:40*k.random()}))}
   // Four great beams lean over the passage, 17 m up. Below them the way that Al-Ma'mun's men broke.
   k.at(door,0,half(17)-5.6,0,()=>{
     k.box(0,-1.2,9,17.5,13,2.4,worn)
     for(const [y,v] of [[17.9,.9],[16.1,1.7]])for(const s of [-1,1]){k.beam([s*2.9,y,v],[0,y+2.4,v],1.7,white,1.7);k.box(s*2.85,v-.1,y-1.8,y-.1,1.6,1.9,white)}
     k.box(0,.3,12.8,16.6,2.1,.8,worn);k.box(0,.78,14.6,16,1.05,.1,dark);k.box(0,.7,16.1,17,3.4,1.4,white)
     for(let i=0;i<9;i++)k.box(-5+i*1.3,1+k.random()*1.4,9,10+k.random()*2.4,1.4,2,worn,{turn:20*k.random()-10})
   })
   k.at(-.2,0,half(7),0,()=>{k.box(0,.2,6.1,9.4,3.4,1.6,worn);k.filled(0,1.03,6.1,7.4,1.5,dark,{rise:.7});for(let i=0;i<8;i++)k.box(1.2+i*1.1,2.2+i*.5,.4,6.1-i*.72,1.15,1.7,worn)})
   // Joints between the blocks, for whoever stands before them.
   for(let c=0;c<4;c++)k.at(0,0,0,90*c,()=>{for(let g=0;g<15;g++){const u=(g-7)*15.2;k.close(u,3,114,()=>{for(let j=0;j<9;j++){const a=half(line[j]);for(let i=0;i<9;i++)k.box(u+(i-4)*1.7+k.random()*.6,a+.03,line[j]+.03,line[j+1]-.02,.035,.2,dark)}},22)}})
 }
}
