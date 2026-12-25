// Taipei 101. A blunt pyramid of 25 storeys, then eight buckets of eight storeys each that
// lean outwards, as a stalk of bamboo grows, then a narrow head and a spire.
const glass='glass-tinted #4f7a78|547f7b',pale='glass-tinted #6d9490',steel='aluminium #a7b5b0',dark='glass-tinted #2c4446',gold='steel-painted #b9b08e',stone='granite-grey #8d8f8b'
// A square with corners that are notched twice.
const plan=(r,y,d=r*.11)=>[[r-2*d,r],[r-2*d,r-d],[r-d,r-d],[r-d,r-2*d],[r,r-2*d]].flatMap(p=>[p]).concat([]).map(([u,v])=>[u,y,v])
const ring=(r,y)=>{const q=plan(r,y).reverse(),out=[];for(let t=0;t<4;t++)for(const [u,,v] of q){const [c,s]=[[1,0],[0,-1],[-1,0],[0,1]][t];out.push([u*c+v*s,y,v*c-u*s])}return out}
export default {
 id:'taipei-101',name:'Taipei 101',words:'taipei financial center taiwan xinyi skyscraper',city:'Taipei',country:'Taiwan',
 at:[25.033668,121.564810],heading:91.2,year:2004,foot:{w:64,l:64},sea:8,
 source:'C. Y. Lee & Partners and Council on Tall Buildings and Urban Habitat (508 m to the tip, eight sections of eight storeys over a base of 25, storeys of 4.2 m); width of the base from OpenStreetMap',
 dims:[{what:'height',m:508,along:'y'},{what:'width of the foot (OpenStreetMap)',m:64.6,along:'u',from:5,to:8}],
 view:{eye:[210,1.7,560],look:[0,235,0],lens:28,hour:9,near:[0,1.7,37]},
 build(k){
   const near=k.level>0
   const skin=(y0,y1,r0,r1,ribs,floors)=>{
     if(!near){k.cyl(0,0,y0,y1,r0*1.36,glass,{top:r1*1.36});return}
     k.loft([ring(r0,y0),ring(r1,y1)],glass)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       const n=ribs,w0=r0*.78,w1=r1*.78
       for(let i=0;i<=n;i++){const s=2*i/n-1;k.beam([s*w0,y0,r0+.06],[s*w1,y1,r1+.06],i%n?.22:.5,steel,.3)}
       for(let i=1;i<floors;i++){const h=i/floors,r=r0+(r1-r0)*h;k.box(0,r+.05,y0+(y1-y0)*h-.55,y0+(y1-y0)*h+.55,2*r*.78,.16,i%2?pale:dark)}
     })
   }
   // The base.
   if(near)skin(12,112,30,22.8,14,24);else k.pyramid(0,0,0,360,62,62,glass)
   if(near){k.box(0,0,0,12,63.6,63.6,stone);for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     k.box(0,31.9,0,9,34,.3,dark);k.box(0,32.6,9,10,38,2.6,steel);for(let i=0;i<9;i++)k.box((i-4)*4.1,32,0,9,.4,.5,steel)
     k.box(0,33.4,3.6,4.1,14,3.4,steel);k.box(0,32.1,0,3.4,8,.3,'glass-clear');for(const s of [-1,1]){k.box(s*24.5,31.9,1,10.5,10,.3,'granite-grey #7c7e7b');k.box(s*6.8,34.6,0,3.7,.5,.5,steel)}
     // An old coin with a square hole, on each side above the 25th storey.
     k.disc(0,116.6,24.2,5.6,1.4,gold,{hole:.72});k.box(0,24.3,112.6,113.6,3,1,gold);k.box(0,24.3,119.6,120.6,3,1,gold);for(const s of [-1,1])k.box(s*3.5,24.3,113.6,119.6,1,1,gold)
   })}
   k.box(0,0,112,122,near?43:46,near?43:46,near?dark:glass);if(near)k.box(0,0,121,122,47,47,steel)
   // The eight buckets. Their corners bear clouds of good fortune, the ruyi.
   for(let b=0;b<8;b++){
     const y=122+33.6*b
     skin(y,y+31.6,21.2,25.2,12,8)
     k.box(0,0,y+31.6,y+33.6,near?41:46,near?41:46,near?dark:glass)
     if(!near)continue
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       k.box(0,24.9,y+30.4,y+32.2,40.4,1.5,steel);k.box(0,24.9,y+32.2,y+32.7,17,1.7,steel)
       k.disc(0,y+30.8,25.9,2.1,.7,gold,{hole:.5});for(const s of [-1,1]){k.disc(s*2.7,y+30.3,25.85,1.3,.6,gold,{hole:.45});k.box(s*5.6,25.8,y+30.6,y+31.3,4,.5,gold)}
       k.box(22.9,22.9,y+29.5,y+31.6,3.4,3.4,steel);k.ball(24.8,y+31,24.8,1,1.5,1,gold)
     })
   }
   // The head: a last block of eleven storeys and three plinths.
   k.box(0,0,390.8,394,46,46,near?steel:glass)
   if(near){skin(394,428,15.4,16.8,8,8);k.box(0,0,428,430,37,37,steel);skin(430,438,13.4,13.4,6,2);k.box(0,0,438,439.4,29,29,steel);k.box(0,0,439.4,448,19,19,dark);k.box(0,0,448,449.2,21,21,steel)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let i=0;i<9;i++)k.box((i-4)*2,9.6,439.4,448,.3,.4,steel);k.box(15.8,15.8,424,431,2.4,2.4,steel)})}
   else{k.box(0,0,394,430,31,31,glass);k.box(0,0,430,449,22,22,glass)}
   // The spire, 60 m, in joints like bamboo.
   for(let i=0;i<9;i++){if(!near&&i%3)continue;const y=449.2+i*5.2,r=3.6-i*.31;k.cyl(0,0,y,y+(near?5.2:15.6),r*.82,steel,{top:r});if(near)k.cyl(0,0,y+4.7,y+5.3,r+.45,gold)}
   k.cyl(0,0,496,505,.5,steel,{top:.3});k.ball(0,498,0,1.2,1.2,1.2,gold);k.cyl(0,0,505,508,.16,steel)
 }
}
