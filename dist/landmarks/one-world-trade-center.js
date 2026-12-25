// One World Trade Center. A cube as large as the foot of the lost towers, and on it eight tall
// triangles of glass: a square below, an octagon half way up, a square turned by 45 degrees above.
const tints=['glass-tinted #6d8797','glass-tinted #7690a0'],steel='stainless-steel #cdd4d8',fin='glass-tinted #9db0b9',base='stainless-steel #a9b5bb',dark='glass-tinted #333f47',mast='steel-painted #d5d8d9'
const y0=56.7,y1=417,h=30.5
// Eight corners of a storey: each corner of the foot parts into two that run to the middles of the sides above.
const ring=t=>{const c=[[h,h],[-h,h],[-h,-h],[h,-h]],m=[[0,h],[-h,0],[0,-h],[h,0]],y=y0+(y1-y0)*t,at=(a,b)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];return c.flatMap((p,i)=>[at(p,m[(i+3)%4]),at(p,m[i])])}
export default {
 id:'one-world-trade-center',name:'One World Trade Center',words:'freedom tower 1 wtc one world trade new york',city:'New York',country:'USA',
 at:[40.712999,-74.013189],heading:117.4,year:2014,foot:{w:62.4,l:62.4},sea:4,
 source:'Skidmore, Owings & Merrill, Port Authority of New York and New Jersey (1,776 feet to the tip, 1,368 to the parapet, base of 200 by 200 feet and 186 feet high)',
 dims:[{what:'height',m:541.3,along:'y'},{what:'width of the base',m:61,along:'u',from:20,to:50},{what:'depth of the base',m:61,along:'v',from:20,to:50}],
 view:{eye:[130,1.7,430],look:[0,225,0],lens:24,hour:9.5,near:[0,1.7,35]},
 build(k){
   const near=k.level>0,n=near?46:2
   for(let j=0;j<n;j++){const a=ring(j/n),b=ring((j+1)/n);if(!near)k.loft([a,b],tints[0]);else{
     // Storeys show as fine lines, belts of machines as dark ones.
     k.loft([a,b],j===0||j===n-1?dark:tints[j%2])}}
   k.box(0,0,0,56.6,near?59.6:61,near?59.6:61,near?base:tints[0])
   const lo=ring(0),hi=ring(1);if(near)for(let i=0;i<4;i++){const c=lo[2*i];k.bar(c,hi[2*i],.32,steel);k.bar(c,hi[2*i+1],.32,steel);k.bar(hi[2*i+1],hi[(2*i+2)%8],.4,steel)}
   // Upright bars on the glass of the four sides that narrow upwards and of those that widen.
   if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let i=-6;i<=6;i++){const s=i/7;k.bar([s*h,y0,h+.05],[s*h,y0+(y1-y0)*(1-Math.abs(s)),h+.05],.09,steel)}})
   k.at(0,0,0,45,()=>{const r=h/Math.SQRT2;k.box(0,0,410,416.8,2*r-1,2*r-1,dark);if(!near)return
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(let i=-4;i<=4;i++){const s=i/5;k.bar([s*r,y1,r+.05],[s*r,y1-(y1-y0)*(1-Math.abs(s)),r+(h*Math.SQRT2-r)*(1-Math.abs(s))+.05],.09,steel)}})})
   // The base: thousands of fins of glass over a wall without windows, a tall portal on each side.
   for(let t=0;t<4&&near;t++)k.at(0,0,0,90*t,()=>{
     for(let j=0;j<11;j++)for(let i=0;i<13;i++){const y=13+j*3.95,wide=61/13;if(y<20&&Math.abs(i-6)<2)continue;k.box((i-6)*wide,30.14,y+.3,y+3.6,wide-.5,.62,fin,{turn:0,tilt:j%2?5:-5})}
     for(let i=0;i<=13;i++)k.box((i-6.5)*61/13+(i?i>12?-.15:0:.15),30.2,11,56.6,.3,.6,steel)
     k.box(0,30.1,0,11,24,.7,dark);for(let i=0;i<=8;i++)k.box((i-4)*3,30.35,0,12.6,.24,.3,steel);k.box(0,30.4,0,3.2,9,.4,'glass-clear');k.box(0,31.2,3.2,3.7,14,2.6,steel);k.box(0,30.2,12.4,13.4,61,.6,steel)
     for(const s of [-1,1])for(let j=0;j<3;j++)k.box(s*21.4,30.1,1+j*3.6,4.2+j*3.6,17,.7,'stainless-steel #b7c1c6')
     k.box(0,30.2,55.7,56.8,61,.6,steel)
   })
   // The roof: a ring for dishes on struts, and the mast of 124 m that beams at night.
   k.box(0,0,416.8,420.5,24,24,'aluminium #9aa2a5');k.cyl(0,0,423.6,425.6,17.6,mast,{hole:.9});k.cyl(0,0,429,430.4,17.6,mast,{hole:.92})
   if(near)k.ring(12,17,i=>{k.bar([0,417,-3],[0,424,0],.18,mast);k.box(0,0,425,430,.3,.3,mast);k.bar([0,430,0],[0,452,-16.4],.07,mast)})
   for(const [y,Y,r] of [[420,452,2],[452,478,1.6],[478,502,1.25],[502,523,.95],[523,536,.7]]){k.cyl(0,0,y,Y,r,mast);if(near){k.cyl(0,0,Y-.8,Y,r+.7,steel);for(let q=0;q<3;q++)k.ring(3,r,()=>k.box(0,.15,y+q*(Y-y)/3+1,y+(q+1)*(Y-y)/3-.6,.5,.4,mast))}}
   k.cyl(0,0,536,540,1,'stainless-steel #dfe3e4',{top:.8});k.cyl(0,0,540,541.3,.3,steel);k.lamp(0,538,0,1.05)
 }
}
