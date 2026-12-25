// The pyramid of Menkaure, the smallest of the three: red granite at its foot, and the
// breach that Al-Aziz Uthman's men cut into the north face in 1196.
const stone='limestone #c0a77c|bba277|c6ae84',worn='limestone #ae956a|c9b288|a38a60',granite='granite-red #94705a|87634f|9c7a64',rough='granite-red #7f5e4b|8d6a56',dark='limestone #2b241c'
const high=61,top=65.5,n=84,half=y=>50.6*(1-y/64)
export default {
 id:'pyramid-of-menkaure',name:'Pyramid of Menkaure',words:'pyramid of mykerinos giza pyramids third pyramid egypt',city:'Giza',country:'Egypt',
 at:[29.972556,31.128261],heading:0,year:-2510,foot:{w:105,l:109},sea:75,
 source:'M. Lehner, The Complete Pyramids, 1997 (base 102.2 x 104.6 m, 65 m once, 61 m now); G. Reisner, Mycerinus, 1931 (casing of granite, breach)',
 dims:[{what:'height',m:61,along:'y'},{what:'side at the foot',m:102.2,along:'u',from:0,to:.9,in:{u:[-5,5]}},{what:'side at the foot, north to south',m:104.6,along:'v',from:0,to:.9,in:{v:[-5,5]}}],
 view:{eye:[80,1.7,100],look:[0,22,0],lens:30,hour:16,near:[4,1.7,58]},
 build(k){
   const long=104.6/102.2
   k.box(0,0,0,1,102.2,104.6,granite)
   if(!k.level){k.loft([0,16,40,high].map(y=>{const a=half(y),b=a*long;return [[a,y,b],[-a,y,b],[-a,y,-b],[a,y,-b]]}),stone.split('|')[0],{cap:true});return}
   for(let i=0;i<n;i++){
     const y=high*i/n,Y=high*(i+1)/n,a=half(y)-.14*(i%3)+.1*k.random(),b=a*long
     // The breach: 5 m wide, deepest in its middle.
     if(y>6&&y<34){const w=2.7*Math.sin((y-4)/32*Math.PI)**.5+.4,d=9*Math.sin((y-4)/32*Math.PI);k.box(0,-d/2,y,Y,2*a,2*b-d,stone);for(const s of [-1,1])k.box(s*(a+w)/2,b-d/2,y,Y,a-w,d,stone)}
     else k.box(0,0,y,Y,2*a,2*b,stone)
   }
   for(let c=0;c<4;c++)k.at(0,0,0,90*c,()=>{
     const m=c%2?1:long
     for(let i=0;i<150;i++){const y=1+k.random()**1.3*(high-4),a=half(y),u=(k.random()*2-1)*(a-1);if(!c&&Math.abs(u)<4&&y<36)continue;k.box(u,a*m-.35,y,y+.5+.6*k.random(),1+1.5*k.random(),1.2,worn,{turn:10*k.random()-5})}
     for(let i=0;i<36;i++){const y=1+k.random()*(high-4),a=half(y);k.box(a-.4,a*m-.4,y,y+.8,1.6,1.6,worn,{turn:20*k.random()})}
     // Granite blocks, smoothed near the entrance and rough elsewhere, up to 16 m.
     for(let j=0;j<8;j++)for(let i=0;i<30;i++){
       const y=.6+j*1.05,u=(i-14.5)*3.3+(j%2)*1.5,a=51.1*(1-y/top)
       if(Math.abs(u)>a-1.6||k.random()<j*.115+(c?.12:-.05))continue
       k.box(u,a*m-.9,y,y+1.02,3.2,2,c||Math.abs(u)>9?rough:granite)
     }
     for(let i=0;i<26;i++)k.box((k.random()*2-1)*50,51.4*m,0,.6+1.1*k.random(),1+1.8*k.random(),1.4,i%2?rough:worn,{turn:60*k.random()})
     for(let g=0;g<5;g++){const u=(g-2)*20;k.close(u,2,50*m,()=>{for(let j=1;j<14;j++){const y=high*j/n;for(let i=0;i<14;i++)k.box(u+(i-7)*1.45+.5*k.random(),half(y)*m+.06,y+.03,y+.68,.035,.2,dark)}},24)}
   })
   k.at(0,0,half(4)*long,0,()=>{k.box(0,1.6,3.3,5.6,3.2,1.2,granite);k.box(0,2.25,3.4,4.7,1.1,.12,dark);k.box(0,2.6,0,3.3,2.6,3,rough)})
 }
}
