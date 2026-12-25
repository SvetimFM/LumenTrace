// The Shwedagon Pagoda: a bell of gold over square and eight-sided terraces, with a banana bud
// and a crown of jewels, and a wreath of small stupas around its foot.
const gold='gold #dca43a|d59b31|e3ae46',leaf='gold #d9a038',bright='gold #ecbf5e',deep='gold #b57f26',white='lime-render #e9e2d2',red='painted-wood #8c2f22',green='pantile #4f7a52',floor='marble-white #d8d3c8',dark='painted-wood #3a1f17',jewel='brass #f0d48a'
const {PI,sin,cos,tan}=Math
export default {
 id:'shwedagon-pagoda',name:'Shwedagon Pagoda',words:'shwedagon pagoda zedi stupa yangon rangoon burma golden buddhist',city:'Yangon',country:'Myanmar',
 at:[16.798354,96.149705],heading:163.5,year:1775,foot:{w:116,l:116},sea:51,
 source:'Wikipedia, Shwedagon Pagoda (112 m high, 99 m without the crown); Encyclopedia.com (perimeter of the base 1,420 feet, which is 433 m); the place is the known one of the stupa, direction from the hill in OpenStreetMap; heights of the parts are assumed',
 dims:[{what:'height with the crown',m:112,along:'y'},{what:'a quarter of the perimeter of the base',m:108.2,along:'u',from:1.5,to:4,in:{u:[-1,1],v:[-1,1]}}],
 view:{eye:[-48,1.7,120],look:[0,46,0],lens:26,hour:17.3,near:[8,1.7,66]},
 build(k){
   const near=k.level>0
   // A square whose corners step back three times.
   const step=(a,y0,y1,look)=>{for(const [p,q] of near?[[1,.62],[.92,.76],[.76,.92],[.62,1]]:[[1,.7],[.7,1]])k.box(0,0,y0,y1,2*a*p,2*a*q,look)}
   k.box(0,0,0,.35,116,116,near?floor:'marble-white #d8d3c8')
   step(54.1,.35,5.4,near?gold:leaf);if(near){step(54.6,.35,1.2,white);step(54.6,4.9,5.6,bright)}
   // ---- three terraces with set-back corners, then eight sides, then rings
   const T=[[36.5,5.4,9],[33.6,9,12.4],[30.8,12.4,15.6]]
   for(const [a,y0,y1] of T){step(a,y0,y1,near?gold:leaf);if(near){step(a+.45,y1-.6,y1,bright);step(a+.5,y0,y0+.5,deep)}}
   const eight=(a,y0,y1,look,top=a)=>{const p=[a,top].map((r,j)=>Array.from({length:8},(_,i)=>{const t=(i+.5)*PI/4,R=r/cos(PI/8);return [R*sin(t),j?y1:y0,R*cos(t)]}));k.loft(p,look,{cap:true})}
   for(let i=0;i<(near?6:2);i++){const n=near?6:2,h=(27-15.6)/n,a=29-i*8/n;eight(a,15.6+i*h,15.6+(i+1)*h,leaf,a-(near?.5:3));if(near)eight(a+.35,15.6+(i+1)*h-.4,15.6+(i+1)*h,bright)}
   const line=near?[[27,21.4],[28.4,21.4],[28.6,20],[30.6,19.7],[30.8,18.6],[33,18.2],[33.2,17.2],[35.4,16.8],[35.6,17.4],[37,17],[37.6,15.6],[40,14.6],[43.5,13.5],[47,12],[50,10.1],[52,8.4]]:[[27,21.4],[33,18],[37,16.6],[47,12],[52,8.4]]
   k.revolve(0,0,line,leaf)
   if(near){for(const [y,r] of [[28.4,21.8],[30.7,20.1],[33.1,18.6],[35.5,17.8],[37.1,17.3]])k.cyl(0,0,y-.25,y+.25,r,bright);k.cyl(0,0,44.6,45.5,13.25,bright);k.at(0,0,0,0,()=>k.ring(16,13.2,()=>{k.disc(0,46.7,-.75,.8,.5,bright);k.tri([-1,45.4,.05],[1,45.4,.05],[0,42.6,.8],bright)}))}
   // ---- the turned bowl with its bands, the lotus, and the banana bud
   const up=near?[[52,8.3],[52.6,8.5],[53.2,7.6],[54.4,7.7],[55,6.8],[56.2,6.9],[56.8,6],[58,6.1],[58.6,5.4],[59.6,5.5],[60.2,4.9],[61.6,5],[62.2,4.6]]:[[52,8.4],[62.2,4.6]]
   k.revolve(0,0,up,leaf)
   if(near){k.at(0,0,0,0,()=>{k.ring(16,4.6,()=>k.ball(0,63.4,.2,1.05,1.5,.7,gold,{tilt:-20}));k.ring(22,4.9,()=>k.ball(0,65.2,.2,.6,.5,.6,bright));k.ring(16,4.4,()=>k.ball(0,67.1,.15,1,1.6,.65,gold,{tilt:22}))})}
   k.revolve(0,0,near?[[62.2,4.4],[65.2,4.7],[68.4,3.9],[69.6,3.7],[72,4.35],[74.6,4.6],[77.4,4.35],[80.6,3.6],[84,2.65],[87.4,1.85],[90.6,1.35]]:[[62.2,4.5],[69,3.9],[75,4.6],[90.6,1.35]],leaf)
   // ---- the crown: rings that grow smaller, bells, a vane and an orb of diamonds
   if(near){for(let i=0;i<7;i++){const y=90.6+i*1.75,r=2.5-i*.24;k.cyl(0,0,y,y+.5,r,bright);k.cyl(0,0,y+.5,y+1.8,r*.92,gold,{top:r*.6});if(i<5)k.at(0,0,0,0,()=>k.ring(10,r,()=>k.ball(0,y-.15,0,.12,.2,.12,jewel)))}
     k.cone(0,0,102.6,106.4,.95,bright);k.cyl(0,0,106,110.6,.14,jewel);k.box(.8,0,107.4,108.6,1.7,.1,jewel);k.tri([1.6,107.2,0],[1.6,108.8,0],[2.6,108,0],jewel);k.ball(0,111,0,.42,.45,.42,jewel);k.cone(0,0,111.3,112,.16,jewel)
   }else k.cone(0,0,90.4,112,2.3,leaf)
   // ---- small stupas on the foot: large ones ahead on each side, middle ones at the corners
   const small=(u,v,y,s)=>k.at(u,y,v,0,()=>{
     if(!near){k.cone(0,0,0,9*s,2.2*s,leaf);return}
     k.box(0,0,0,.9*s,4*s,4*s,gold);k.cyl(0,0,.9*s,2.2*s,1.8*s,gold,{top:1.45*s});k.cyl(0,0,2.2*s,4.6*s,1.4*s,leaf,{top:.62*s});k.cyl(0,0,4.6*s,5.2*s,.75*s,bright);k.cone(0,0,5*s,9*s,.55*s,gold)})
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     const n=near?16:3;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*96/n,o=Math.abs(u)>40?7:Math.abs(u)>33?3.4:0;if(Math.abs(u)<4&&near)continue;small(u,49.6-o,5.4,near?.92:1.1)}
     small(0,47,5.4,1.75);small(40.5,40.5,5.4,1.5)
     if(!near){k.box(0,56,0,6,12,6,red);k.pyramid(0,56,6,12,13,7,leaf);return}
     // A hall of prayer on each side: columns of red and gold, roofs in tiers and a spire.
     k.at(0,0,56.2,0,()=>{
       k.box(0,-.5,.3,6.2,10,3.6,dark);for(const s of [-1,1])for(let i=0;i<3;i++)k.cyl(s*(2.1+i*2),2.4,.35,6.4,.3,i?red:gold)
       for(let i=0;i<5;i++){const w=14-i*2.6,y=6.2+i*1.75;k.box(0,-.2,y,y+.8,w*.8,Math.max(1.4,6-i),red);k.pyramid(0,-.2,y+.7,2,w,Math.max(2.4,8-i*1.2),green);k.box(0,-.2,y+.62,y+.85,w+.1,Math.max(2.5,8.1-i*1.2),bright);for(const s of [-1,1])k.cone(s*w/2,-.2+Math.max(1.2,4-i*.6),y+.8,y+2,.2,bright)}
       k.cone(0,-.2,15,22.5,.9,gold)})
     // Lions of plaster beside each hall.
     for(const s of [-1,1])k.at(s*10,.35,57,0,()=>{k.limb([0,1,-.6],[0,2.2,.2],.75,white);k.ball(0,3.3,.45,.7,.75,.7,white);k.cone(0,.4,3.8,5,.45,gold);for(const t of [-1,1])k.limb([t*.4,1.8,.5],[t*.4,.15,.8],.26,white)})
   })
 }
}
