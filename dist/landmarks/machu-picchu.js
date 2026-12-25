// Machu Picchu, what the Inca built on the saddle: terraces of stone with grass on top, the
// plaza between two quarters of houses without roofs, and the hill of the Intihuatana. Behind
// it Huayna Picchu, the peak of every picture: the public heights of the land have a gap there
// and know a saddle of 40 m where it rises by 263. So it is drawn, where the map has its summit.
// The platforms go deep enough to meet the ground of the world.
const grass=['lawn #7f9148','lawn #768a42','lawn #87994f'],wall='granite-grey #a9a695|a19e8c|b2af9e',step='granite-grey #96937f|8f8c78|a09d8a',path='gravel #b3a78a',thatch='thatch #8f7a50|85714a',dark='granite-grey #33312a',woods='leaf #3f4c2c|475532|38442a|515c39',rock='granite-grey #6c685c|625f54|757164'
const {abs,atan2,min,max,sin,cos,hypot,PI}=Math
// The ground of the world around the plaza (public elevation tiles), in metres above it: from
// the terraces in the south to the Sacred Rock, on six lines from the east to the west.
const U=[-100,-60,-20,20,60,100],V=[260,220,180,140,100,20,-60,-140,-180,-220,-280]
const relief=[[-10,1,22,44,47,41],[-19,-6,9,27,25,11],[-24,-17,-2,10,17,10],[-36,-28,-18,-1,8,8],[-48,-35,-19,-5,1,-1],[-46,-21,-4,-1,2,-4],[-43,-9,1,6,7,2],[-53,-19,-2,6,0,-4],[-70,-38,-15,-2,2,-6],[-85,-60,-32,-10,0,-6],[-105,-85,-56,-30,-12,-14]]
const land=(u,v)=>{
 const find=(a,x)=>{let i=1;while(i<a.length-1&&(a[i]-x)*(a[1]-a[0])<0)i++;return [i,min(1,max(0,(x-a[i-1])/(a[i]-a[i-1])))]}
 const [i,s]=find(U,u),[j,t]=find(V,v),row=r=>relief[r][i-1]*(1-s)+relief[r][i]*s
 return row(j-1)*(1-t)+row(j)*t
}
export default {
 id:'machu-picchu',name:'Machu Picchu',words:'machu picchu machupicchu inca citadel huayna picchu wayna peru andes cusco intihuatana',city:'Aguas Calientes',country:'Peru',
 at:[-13.163141,-72.544963],heading:164.7,year:1450,foot:{p:[[100,-293],[100,240],[-100,240],[-100,-293]]},sea:2430,deep:true,
 source:'UNESCO 274 and Wikipedia (2,430 m, built area of 530 x 200 m, the Intihuatana 1 to 2 m high); K. Wright and A. Valencia, Machu Picchu, 2000; heights of the ground from public elevation tiles; summits of Huayna Picchu (2,693 m) and Huchuy Picchu (2,479 m) and their places from OpenStreetMap, their flanks after photographs; the single houses are a sketch',
 dims:[{what:'height of Huayna Picchu over the plaza',m:263,along:'y'},{what:'height of the Intihuatana stone, published as 1 to 2 m',m:2,along:'y',from:23.79,to:25.81,in:{v:[-300,300]}},{what:'length of the site',m:530,along:'v',in:{u:[-110,110],v:[-262,300]}},{what:'width of the site',m:200,along:'u',in:{u:[-110,110],v:[-190,300]}}],
 view:{eye:[66,58,262],look:[-2,42,-60],lens:28,hour:8,near:[24,8,48]},
 build(k){
   const near=k.level>0,pick=a=>a[Math.floor(k.random()*a.length)]
   // ---- the peaks: steep granite with woods on every ledge, and gullies that run down
   const peak=(u,v,high,wide,n,rings,lean)=>{
     // How wide it is at a height, from its foot 70 m under the plaza: a dome on steep flanks.
     const half=y=>wide*((high-y)/high)**.72,row=[]
     for(let j=0;j<=rings;j++){
       const t=j/rings,y=-70+(high+70)*(1-(1-t)**1.25),r=half(y),shift=lean*wide*(1-r/wide)
       row.push(Array.from({length:n},(_,i)=>{
         const a=2*PI*(i+.5*(j%2))/n,rough=j===rings?0:1,q=1+rough*(.12*sin(3*a+.9+y*.006)+.08*sin(5*a-y*.011)+.06*sin(9*a+y*.019)+.07*(k.random()-.5))
         return [u+shift+r*q*sin(a),y+rough*.3*(high+70)/rings*(k.random()-.5),v+.86*r*q*cos(a)]
       }))
     }
     // Bare rock runs down in streaks where the flank is steepest.
     const face=(a,b,c)=>{
       const [p,q]=[[b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]],m=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],up=abs(m[1])/(hypot(...m)||1)
       const x=(a[0]+b[0]+c[0])/3-u,y=(a[1]+b[1]+c[1])/3,t=atan2(x,(a[2]+b[2]+c[2])/3-v),streak=sin(5*t+1.3)+.7*sin(11*t+.02*y)+.6*sin(.05*y+2*t)
       k.tri(a,b,c,streak>.75+4*max(0,up-.3)?rock:woods)
     }
     for(let j=1;j<=rings;j++)for(let i=0;i<n;i++){
       const h=(i+1)%n,[lo,hi]=[row[j-1],row[j]]
       if(j%2){face(lo[i],lo[h],hi[i]);if(j<rings)face(lo[h],hi[h],hi[i])}else{face(lo[i],lo[h],hi[h]);if(j<rings)face(lo[i],hi[h],hi[i])}
     }
   }
   if(near){peak(-83,-723,263,176,26,15,.1);peak(119,-283,49,66,14,6,-.1)}
   else for(const [u,v,h,w] of [[-83,-723,263,176],[119,-283,49,66]])for(let i=0;i<5;i++){const y=[-70,0,.35*h,.7*h,.92*h,h],r=z=>w*max(.004,(h-z)/h)**.72;k.cyl(u,v,y[i],y[i+1],r(y[i]),'leaf #475532',{top:r(y[i+1])})}
   // ---- terraces: a wall of stone with grass on top. They step down from the guard house.
   const lawn=near?null:grass[0],deep=18
   const terrace=(u,v,y,w,l,turn=0)=>{k.box(u,v,y-deep,y,w,l,near?step:'granite-grey #96937f',{turn});k.box(u,v,y,y+.16,w-1,l-1,lawn??pick(grass),{turn})}
   const every=near?1:3
   for(let i=0;i<15;i+=every){const u=62-i*9.2,v=152-i*1.5;terrace(u,v,land(u,v)+3.2,9.4*every,98+i*2,-4)}
   for(let i=0;i<10;i+=every)terrace(64-i*2,237.3-i*5.5-(every-1)*2.7,land(60,234-i*5.5)+2.6,46,5.4*every)
   for(let i=0;i<4;i+=every)terrace(80+i*5.4+(every-1)*1.2,-60-i*3,5.6-i*3,every>1?10.6:6,150-i*7)
   for(let i=0;i<4;i+=every)terrace(-83.6-i*4.6,-52+i*4,-19-i*4.6,6,170-i*12)
   // The hill of the Intihuatana, a pyramid of steps with the stone on its top.
   for(let i=0;i<9;i+=near?1:2){const r=30-i*2.9,y=7+i*2.1;k.box(58,-85,y-(i?1:deep),y+(near?0:2.1),2*r,2.3*r,near?step:'granite-grey #96937f',{turn:8});if(near)k.box(58,-85,y,y+.14,2*r-1,2.3*r-1,pick(grass),{turn:8})}
   if(near){k.box(58,-85,23.8,24.5,3.6,2.8,wall,{turn:20});k.box(58.3,-85,24.5,24.9,2.2,2,wall,{turn:20});k.box(58.2,-85,24.9,25.8,.62,.56,wall,{turn:20});for(const s of [-1,1])k.box(58+s*4.4,-85,23.8,26.4,.9,9,wall,{turn:20});k.box(58,-90,23.8,26.6,8.4,.9,wall,{turn:20})}
   // ---- the plaza, three lawns one above the other
   for(const [v,l,y] of [[-60,52,6.4],[-122,66,5.4],[-190,64,3]]){k.box(-4,v,y-deep,y,44,l+6,near?step:'granite-grey #96937f');k.box(-4,v,y,y+.15,43,l+5,lawn??grass[2])}
   // ---- houses: four walls and two gables, most of them without a roof
   const house=(u,v,y,w,l,h,turn,roof=false)=>k.at(u,y,v,turn,()=>{
     const t=.85
     if(!near){k.box(0,0,-2,h+1,w,l,'granite-grey #a9a695');if(roof)k.gable(0,0,h,w*.72,w+1.4,l+1.4,thatch.split('|')[0]);return}
     for(const s of [-1,1]){k.box(s*(w-t)/2,0,-2,h,t,l,wall);k.box(0,s*(l-t)/2,-2,h,w,t,wall);if(!roof)k.gable(0,s*(l-t)/2,h,w*.42,w,t,wall)}
     // A door that is narrower at its top, and niches or windows in the sides.
     k.box(0,l/2+.01,0,1.9,1.1,.1,dark);k.box(0,l/2+.03,1.9,2.2,1.7,.12,step);for(const s of [-1,1])for(const v of [-.25,.25])k.box(s*(w/2+.01),v*l,1.3,2.1,.1,.6,dark)
     if(roof)k.gable(0,0,h-.3,w*.72,w+1.4,l+1.4,thatch)
   })
   // The eastern quarter, in blocks along its lanes, each row on a terrace of its own.
   for(let j=0;j<12;j+=near?1:3)for(let i=0;i<4;i++){
     const u=-33-i*14,v=38-j*23,y=land(u,v-(near?0:23))+.4
     if(!near){k.box(u,v-23,y-deep,y+2.4,14,69,'granite-grey #a09d8c');continue}
     k.box(u,v,y-deep,y+.1,14.2,23.2,step)
     if(j===5&&i<2){k.box(u,v,y+.1,y+.2,13,22,pick(grass));continue}
     house(u,v+4.5,y,7.4,9.6,3.2+k.random(),j%3?0:90);house(u+1,v-6,y,6,7,2.8,90)
     if(k.random()<.5)k.box(u-6,v,y,y+1.5,.7,22,wall)
   }
   // The western quarter: smaller, higher, with the temples between it and the hill.
   for(let j=0;j<6;j++)for(let i=0;i<3;i++){const u=28+i*13,v=44-j*14,y=land(u,v)+1.5;if(j>3&&i>1)continue;if(!near){if(!(j%3))k.box(u,v-14,y-deep,y+2,13,42,'granite-grey #a09d8c');continue}k.box(u,v,y-deep,y+.1,13.2,14.2,step);house(u,v,y,7,8.6,3,i%2?90:0)}
   // The ground of the squares between the quarters.
   for(const [u,v,w,l,y] of [[4,40,36,88,2],[30,-240,86,36,1],[36,-274,70,37.6,-6]]){k.box(u,v,y-deep,y,w,l,near?step:'granite-grey #96937f');k.box(u,v,y,y+.14,w-1,l-1,lawn??pick(grass))}
   // Houses with their thatch put back: the guard house, the stores by the terraces, and two at the Sacred Rock.
   house(56,222,land(60,226)+3.6,7,11,2.8,75,true)
   if(!near)return
   for(let i=0;i<5;i++){const u=-22-i*13,y=land(u,84)+1;k.box(u,86,y-deep,y,13.2,16,step);house(u,86,y,6.5,9.5,2.8,90,true)}
   for(const s of [-1,1])house(36+s*17,-240,1,6,10,2.6,90*s,true);k.at(36,2.6,-254,0,()=>{for(const [u,h,w] of [[-3,2.2,3],[0,3,3.4],[3,2.5,3]])k.ball(u,-2.2,0,w,h+1.4,.8,'granite-grey #8b8a7c')})
   // The Temple of the Sun: a wall in a bow over the rock, with its window.
   k.at(22,0,58,0,()=>{k.cyl(0,0,-9,4.5,5.2,'granite-grey #8b8a7c',{top:4.6});k.cyl(0,0,4.5,8.6,4.5,wall,{hole:.8});k.box(0,4.35,6,7.2,.8,.5,dark);k.box(5,-3,-4,8,9,.9,wall)})
   // The temple with three windows and the principal temple, on a square of 16 m.
   k.at(30,-1,-46,0,()=>{k.box(5,-6,-10,9.6,18,18,step);k.box(5,-6,9.6,9.7,16,16,path);k.box(-3,-6,9.6,13.4,1.1,15,wall);for(const v of [-10.4,-6,-1.6])k.box(-3,v,10.8,12.4,1.2,1.4,dark);k.box(5,-14,9.6,14.2,13,1.2,wall);for(const s of [-1,1])k.box(5+s*6,-10.6,9.6,13.8,1,7,wall);for(let i=0;i<7;i++)k.box(5+(i-3)*1.5,-13.36,11.6,12.5,.6,.1,dark)})
   // The long stair between the quarters, and the path along the plaza.
   for(let i=0;i<34;i++){const v=82-i*2.4,y=max(2,land(9,v)+1);k.box(9,v,y-3,y+.75,3,2.5,path)}
   for(const [v,l,y] of [[-60,52,6.6],[-122,66,5.6],[-190,64,3.2]])for(const u of [-24.6,16.6])k.box(u,v,y-3,y+.2,2,l+5,path)
 }
}
