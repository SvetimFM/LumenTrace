// The Transamerica Pyramid. 48 storeys that shrink towards a point, two ears for lifts and
// stairs, a spire of aluminium, and a foot of leaning columns like the roots of a tree.
const quartz='concrete-panel #dedacd|d8d4c6|e2decf',dark='glass-tinted #30383d',spire='aluminium #c9ccca',core='concrete-panel #cfcabc'
const H=260,y0=14,B=53,wide=y=>B*(1-y/H)
export default {
 id:'transamerica-pyramid',name:'Transamerica Pyramid',words:'pyramid san francisco transamerica skyscraper',city:'San Francisco',country:'USA',
 at:[37.795166,-122.402786],heading:261,year:1972,foot:{w:54,l:54},sea:4,
 source:'William L. Pereira & Associates; Council on Tall Buildings and Urban Habitat (853 feet, 48 storeys, spire of 212 feet, 174 feet a side at the foot)',
 dims:[{what:'height',m:260,along:'y'},{what:'width at the foot',m:53,along:'u',from:0,to:1}],
 view:{eye:[258,1.7,152],look:[0,100,0],lens:24,hour:17,near:[0,1.7,31]},
 build(k){
   const near=k.level>0,n=near?48:1,top=195.4,rise=(top-y0)/n
   if(!near){k.pyramid(0,0,0,H,B,B,quartz)}else for(let i=0;i<n;i++){
     const y=y0+i*rise,w=wide(y+rise/2)
     // A belt of quartz and a belt of windows, 48 times.
     k.box(0,0,y,y+rise*.56,w,w,quartz);k.box(0,0,y+rise*.56,y+rise,w-1.1,w-1.1,dark)
     const m=Math.max(3,Math.round(w/3.3));for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let j=0;j<=m;j++)k.box((j/m-.5)*(w-.9),w/2-.5,y+rise*.56,y+rise,j%m?.75:.9,.8,quartz)})
   }
   // The ears stand upright where the pyramid draws back, on the north and south sides of the front.
   for(const s of [-1,1]){const y=112,Y=s>0?205:194,out=wide(y)/2,w=near?8:9;k.box(s*(out-7),0,y,Y,14,w,near?core:quartz);if(!near)continue
     k.wedge(s*(out-7),0,Y,Y+7,w,14,quartz,{turn:s*90});for(const e of [-1,1])k.box(s*(out-7),e*3.9,y,Y,14.2,.6,quartz);for(let i=0;i<10;i++)k.box(s*out,0,y+i*9.2,y+i*9.2+.3,.2,8,'concrete-panel #b9b4a5')}
   // The spire: louvres of aluminium, then a lamp behind glass.
   if(near){for(let i=0;i<14;i++){const y=top+i*3.9,w=wide(y+1.9);k.box(0,0,y,y+3.2,w,w,spire);k.box(0,0,y+3.2,y+3.9,w-.5,w-.5,'aluminium #8d918f')}
     k.pyramid(0,0,250,10,wide(250),wide(250),'glass-tinted #8ea2a8');k.lamp(0,252,0,.5)
     // The foot: twenty leaning pairs of columns tied into pyramids.
     k.box(0,0,0,y0,35,35,dark);k.box(0,0,y0-1.2,y0,wide(y0-.6),wide(y0-.6),quartz);k.box(0,0,0,.45,53,53,'concrete-panel #c5c0b1')
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{const m=5,w0=wide(0)/2-.9,w1=wide(y0-1)/2-.6
       for(let i=0;i<m;i++){const u=(i-2)*2*w1/m;for(const s of [-1,1]){k.beam([u*1.04+s*4.6,.4,w0],[u+s*.6,y0-1,w1],1.15,quartz,1.15);k.beam([u*1.04+s*4.6,.4,w0],[u+s*.5,y0-1,w1-6],.8,quartz,.8)}}
       k.box(0,17.7,3.3,3.9,35.6,.5,quartz);for(let i=0;i<=10;i++)k.box((i-5)*3.5,17.6,0,y0-1,.3,.4,quartz)})}
 }
}
