// The Hassan II Mosque: a very high square minaret that stands on its corner before a long
// hall with green roofs, all of pale stone with green tiles, on the edge of the ocean.
const stone='travertine #dccdb2|d6c6a9|e2d4bc',plain='travertine #dccdb2',pale='marble-white #e9e0cf',shade='travertine #b9a686',tile='ceramic-tile #2f7f68|2a745f|378a72',tilefar='ceramic-tile #4f8f78',net='ceramic-tile #7fae97',roof='pantile #2c7a58|2a7253|30835f',roofar='pantile #2c7a58',dark='glass-tinted #2b2a28',door='bronze #8a7546',gold='gold #d9b04c'
const {PI,abs,hypot,atan2}=Math
export default {
 id:'hassan-ii-mosque',name:'Hassan II Mosque',words:'hassan ii 2 mosque casablanca grande mosquee minaret ocean',city:'Casablanca',country:'Morocco',
 at:[33.608162,-7.632761],heading:183.3,year:1993,foot:{w:204,l:192},sea:8,
 source:'Wikipedia, Hassan II Mosque (minaret 210 m, hall 200 x 100 m, roof 60 m high); OpenStreetMap (outlines, minaret turned by 45 degrees, its parts up to 172, 190 and 210 m); arcades of the court simplified',
 dims:[{what:'height of the minaret',m:210,along:'y'},{what:'length of the hall',m:200,along:'u',from:3,to:26},{what:'height of the roof over the middle',m:60,along:'y',in:{u:[-60,60],v:[-80,-20]}}],
 view:{eye:[-70,1.7,205],look:[2,90,0],lens:24,hour:15,near:[4,1.7,62]},
 build(k){
   const near=k.level>0
   // A portal: an arch of bronze in a broad frame with a band of green tiles.
   const gate=(u,v,y,w,h,look=door)=>{
     const s=h-w*.55
     k.box(u,v+.15,y,y+h+w*.42,w*1.5,.3,pale);k.filled(u,v+.34,y,y+s,w,look,{kind:'horseshoe',rise:w*.55,n:4});k.outline(u,v+.4,y,y+s,w*1.12,w*.035,tile.split('|')[0],{kind:'horseshoe',rise:w*.6,n:4});k.box(u,v+.32,y+h+w*.2,y+h+w*.36,w*1.4,.12,tile)}
   // ---- the hall: low aisles, the high middle, and roofs of green tiles in two steps
   const M=-45.5
   k.box(0,M,0,27,200,99,near?stone:plain);k.box(0,M,27,40,182.6,82.6,near?stone:plain)
   if(near){
     k.box(0,M,0,2,200.6,99.6,shade);k.box(0,M,25.2,26,200.8,99.8,pale);k.box(0,M,26,27.4,200.4,99.4,stone);k.box(0,M,38,38.8,183.4,83.4,pale);k.box(0,M,34,37,182.9,82.9,net)}
   const hip=(u,v,y0,y1,W,L,w,look)=>{const r=(a,b,y)=>[[u+a/2,y,v+b/2],[u-a/2,y,v+b/2],[u-a/2,y,v-b/2],[u+a/2,y,v-b/2]];k.loft([r(W,L,y0),r(w,1,y1)],look,{cap:false})}
   k.box(0,M,40,41.6,near?187:185,near?87:85,near?'oak #6b4a33':roofar)
   hip(0,M,41.4,50.6,189,89,near?120:120,near?roof:roofar)
   k.box(0,M,44,51.6,77.2,50.6,near?pale:plain);if(near){k.box(0,M,50.4,51.8,80,53.4,'oak #6b4a33')}
   hip(0,M,51.6,60,82,56,44,near?roof:roofar)
   if(near){
     for(const [y,W,L,w,h] of [[41.4,189,89,120,50.6],[51.6,82,56,44,60]])for(const s of [-1,1]){k.bar([s*w/2,h,M],[-s*w/2,h,M],.35,roofar);for(const t of [-1,1])k.bar([s*W/2,y,M+t*L/2],[s*w/2,h,M+t*.5],.35,roofar)
       for(let i=0;i<24;i++){const x=(i-11.5)*w/24;k.bar([x*W/w*.98,y+.1,M+s*L/2],[x,h,M+s*.5],.16,roofar)}}
     // ---- the long sides: portals below, half-round windows with green rays above
     for(const q of [0,180])k.at(0,0,M,q,()=>{
       const f=49.5
       for(let i=0;i<11;i++){const u=(i-5)*17.6;if(q===0&&abs(u)<20)continue;const big=abs(i-5)%2===1
         gate(u,f,2,big?10:7.6,big?19:14,big?door:dark);for(const s of [-1,1])k.box(u+s*8.8,f+.35,2,25.2,1.5,.7,stone)}
       for(let i=0;i<13;i++){const u=(i-6)*13.6;k.disc(u,31,41.35,3.3,.3,pale);k.disc(u,31,41.5,2.8,.3,tile,{hole:.45});k.disc(u,31,41.55,1.2,.3,dark)}
       k.merlons([-99.8,f-.4],[99.8,f-.4],27.4,pale,{wide:1.6,gap:1.8,high:1.5,deep:.6})})
     for(const s of [-1,1])k.at(s*100,0,M,s*90,()=>{gate(0,0,2,13,21);for(const t of [-1,1]){gate(t*22,0,2,8,14);gate(t*38,0,2,6,11,dark)}k.merlons([-49.4,-.4],[49.4,-.4],27.4,pale,{wide:1.6,gap:1.8,high:1.5,deep:.6});for(let i=0;i<4;i++)k.disc((i-1.5)*16,31,-8.6,2.8,.4,tile,{hole:.4})})
   }
   // ---- the minaret, on its corner before the middle of the hall
   k.at(1.8,0,18.2,41.5,()=>{
     const W=24.8,F=W/2
     k.box(0,0,0,172,near?W-.8:W,near?W-.8:W,near?stone:plain);k.box(0,0,172,190,17,17,near?stone:plain)
     if(!near){k.box(0,0,140,166,W+.3,W+.3,tilefar);k.dome(0,0,190,5.2,7,plain);k.cone(0,0,195,210,1.6,gold);for(let q=0;q<4;q++)k.at(0,0,0,q*90,()=>k.box(0,F+.05,30,132,14,.4,net));return}
     for(const s of [-1,1])for(const t of [-1,1])k.box(s*(F-1.6),t*(F-1.6),0,170,3.2,3.2,pale)
     for(let q=0;q<4;q++)k.at(0,0,0,q*90,()=>{
       const z=F-.4
       k.box(0,z+.1,0,14,W-1,.8,pale);gate(0,z+.5,0,7.4,11.5)
       // One tall panel of net-work, with a window in the middle and a crown of three arches.
       k.box(0,z+.1,20,136,16.4,.5,pale);k.box(0,z+.2,24,134,14.6,.5,stone)
       const panel=(y0,y1,w,c)=>{k.box(0,z+.35,y0,y1,w,.5,net);const n=Math.round((y1-y0)/4.6),m=c;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const y=y0+(i+.5)*(y1-y0)/n,u=(j-(m-1)/2)*w/m;k.box(u+(i%2?w/m/4:-w/m/4),z+.62,y-1.35,y+1.35,1.9,.12,(i+j)%2?tile:pale,{tilt:0})}}
       panel(34,72,9.6,3);panel(84,104,9.6,3);panel(114,132,12.4,4)
       for(const u of [-3.1,0,3.1]){k.filled(u,z+.6,24.6,29.4,2.2,dark,{kind:'horseshoe',n:3});k.filled(u,z+.75,105.5,109.6,2.2,dark,{kind:'horseshoe',n:3});k.outline(u,z+.8,105.5,109.6,2.5,.16,tile.split('|')[0],{kind:'horseshoe',n:3})}
       k.filled(0,z+.6,74.5,79.5,2.8,dark,{kind:'horseshoe',n:4});k.box(0,z+.9,73.6,74.4,5,1.6,pale);k.outline(0,z+.8,74.5,79.5,4,.3,tile.split('|')[0],{kind:'ogee',n:4})
       for(const s of [-1,1])k.box(s*6.2,z+.6,32,134,.5,.4,shade)
       // The broad field of green under the battlements.
       k.box(0,z+.3,140,166,W-.6,.5,tile);for(let i=0;i<6;i++)for(let j=0;j<6;j++)k.box((j-2.5)*3.9+(i%2?.9:-.9),z+.62,142+i*4,144.6+i*4,1.5,.14,i+j&1?net:pale)
       k.box(0,z+.4,138,140,W+.2,.7,pale);k.box(0,z+.4,166,168.4,W+.4,.8,pale)
       k.merlons([-F+.2,z],[F-.2,z],170,pale,{wide:2.6,gap:1.5,high:3.4,deep:.9})
       // The lantern.
       k.box(0,8.55,175,187,9,.3,tile);for(let i=0;i<9;i++)k.box((i%3-1)*2.8,8.75,176+(i/3|0)*4,178.4+(i/3|0)*4,1.6,.14,pale);k.box(0,8.6,172,174,17.4,.4,pale)
       k.merlons([-8.4,8.2],[8.4,8.2],190,pale,{wide:1.7,gap:1,high:2.2,deep:.7})})
     k.box(0,0,167.5,170,W+.5,W+.5,stone);k.box(0,0,188.4,190,17.8,17.8,pale)
     k.cyl(0,0,190,192,5.4,stone);k.dome(0,0,192,5,5.6,pale);k.cyl(0,0,197,200,.5,gold)
     for(const [y,r] of [[200.6,1.5],[203.6,1.15],[206.2,.8]])k.ball(0,y,0,r,r,r,gold);k.cone(0,0,199,210,.45,gold)
   })
   // ---- the arcade around the court before the minaret, with a gate at its tip and its sides
   const L=[[63.5,13],[63,42],[13,72],[-13,71.5],[-59,44],[-56,14]],high=11
   for(let i=1;i<L.length;i++){
     const [a,b]=L[i-1],[c,d]=L[i],l=hypot(c-a,d-b),turn=atan2(-(d-b),c-a)*180/PI,n=Math.max(2,Math.round(l/7.6))
     if(!near){k.box((a+c)/2,(b+d)/2,0,high,l,8,plain,{turn});continue}
     k.box((a+c)/2,(b+d)/2,8.6,high,l+1,8,stone,{turn});k.box((a+c)/2,(b+d)/2,high,high+.5,l+1.4,8.8,pale,{turn})
     k.row(n,[a,b],[c,d],()=>{for(const s of [-1,1])k.at(0,0,0,s>0?0:180,()=>{k.arch(0,4,0,4.6,8.6,l/n,l/n-1.8,.8,stone,{kind:'horseshoe',n:3});k.box(0,4.06,8.7,9.7,l/n-1.4,.12,net)})},{gaps:true})
   }
   for(const [u,v,t] of [[0,74,0],[62,42,60],[-58,42,-60]])k.at(u,0,v,t,()=>{
     if(!near){k.box(0,0,0,17,18,14,plain);return}
     k.box(0,0,0,16,17,13,stone);k.box(0,0,16,17,18,14,pale);for(const s of [0,180])k.at(0,0,0,s,()=>gate(0,6.5,0,7.5,11,dark));k.merlons([-8.6,6.6],[8.6,6.6],17,pale,{wide:1.2,gap:1.1,high:1.2,deep:.5})})
 }
}
