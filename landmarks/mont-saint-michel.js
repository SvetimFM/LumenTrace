// Mont-Saint-Michel: a cone of granite in the sands of the bay. A village climbs the
// southern side inside its walls, the abbey stands around the summit on crypts, and
// Petitgrand's spire of 1897 carries the archangel at the very top.
const stone='granite-grey #b5a994|aa9e89|bfb4a0|a0947f',light='granite-grey #c8bda8',shade='granite-grey #8f8472',deep='granite-grey #2c2a26',rock='granite-grey #8d8574',rockb='granite-grey #7c7565',roof='slate-roof #59606a|525963|626a74',lead='lead #6d8278',gold='gold #d8a63c',glass='glass-tinted #2b3036',green='leaf #4c6139|435733|566b42'
const {sin,cos,PI,hypot}=Math,A=PI/180
export default {
 id:'mont-saint-michel',name:'Mont-Saint-Michel',words:'mont saint michel abbey normandy island bay tide archangel',city:'Mont-Saint-Michel',country:'France',
 at:[48.636036,-1.511424],heading:180,year:1897,sea:6,afloat:true,foot:{p:Array.from({length:20},(_,i)=>[150*sin(i*18*A),142*cos(i*18*A)])},
 source:'Centre des monuments nationaux; Wikipedia, Mont-Saint-Michel (rock 78.6 m, archangel 157.1 m over the shore, about 960 m around); outline of the abbey church from OpenStreetMap; houses of the village placed freely',
 dims:[{what:'height of the archangel over the shore',m:157.1,along:'y'},{what:'height of the rock and the terrace of the church',m:78.6,along:'y',from:0,to:78.6},{what:'width of the island, about 960 m around',m:300,along:'u',from:0,to:4}],
 view:{eye:[128,3,330],look:[-6,62,0],lens:27,hour:15.5,near:[30,3,196]},
 build(k){
   const near=k.level>0
   // The hill as a height over the bay: a steep cone, steeper to the north and west.
   const hill=(u,v)=>{const r=hypot(u/150,v/142),a=Math.atan2(u,v),steep=.9+.25*cos(a);return Math.max(0,78*Math.pow(Math.max(0,1-r),steep)*1.02)}
   const n=near?26:12,ring=(q,j)=>Array.from({length:n},(_,i)=>{const t=2*PI*i/n,w=near?1+.045*sin(i*2.7+j*1.9)+.03*sin(i*5.1+j):1,u=150*q*sin(t)*(q>.95?1:w),v=142*q*cos(t)*(q>.95?1:w);return [u,q>.95?2:Math.max(2,hill(u/w,v/w)),v]})
   if(near){k.loft([1,.86,.72,.58,.44,.3,.16].map(ring),rock,{cap:true});k.loft([ring(1,0).map(([u,,v])=>[u,-3,v]),ring(1,0)],rockb)}
   else for(const [y,Y,r,t] of [[-3,14,149,122],[14,34,122,88],[34,56,88,52],[56,76,52,24]])k.cyl(0,0,y,Y,r,rock,{top:t})
   // ---- the walls and towers round the foot, on the east and the south
   const rim=(a,q=.955)=>[150*q*sin(a*A),142*q*cos(a*A)]
   const wall=near?[-62,-48,-34,-20,-7,7,22,36,50,64,78,92,104]:[-62,-28,7,50,104]
   for(let i=1;i<wall.length;i++){const [a,b]=[rim(wall[i-1]),rim(wall[i])];k.beam([a[0],6,a[1]],[b[0],6,b[1]],2.4,stone,12.6);if(near){k.beam([a[0]*1.012,12.7,a[1]*1.012],[b[0]*1.012,12.7,b[1]*1.012],.6,light,1.3);const m=Math.round(hypot(b[0]-a[0],b[1]-a[1])/2.6);for(let j=0;j<m;j++){const t=(j+.5)/m;k.box((a[0]+(b[0]-a[0])*t)*1.013,(a[1]+(b[1]-a[1])*t)*1.013,11.2,11.9,.9,.9,shade)}}}
   for(const [a,r,h,hat] of [[-62,5.6,14,1],[-34,5,13,0],[-7,5.4,15,0],[22,6,15.4,0],[50,6.6,16,0],[78,7,17,0],[104,5.4,20,1]]){const [u,v]=rim(a);k.cyl(u,v,-1,h,r*1.1,stone,{top:r});if(!near)continue;k.cyl(u,v,h-1.6,h+1,r*1.1,light);k.cyl(u,v,h+.6,h+1.05,r*.86,shade);if(hat)k.cone(u,v,h+1,h+8,r*1.12,roof);k.at(u,0,v,0,()=>k.ring(9,r*1.1,()=>k.box(0,-.2,h+1,h+1.9,1.7,.7,light)))}
   // The king's gate with its drawbridge, the lane behind it.
   if(near){const [u,v]=rim(-20);k.at(u,0,v,-20,()=>{k.box(0,0,0,16,11,7,stone);k.gable(0,0,16,6,11.6,7.4,roof,{turn:90});k.box(1.6,3.56,1,5,3.4,.2,deep);k.disc(1.6,5,3.56,1.7,.2,deep);k.box(-2.4,3.56,1,4,1.4,.2,deep);for(const s of [-1,1])k.box(s*3,3.56,9.6,11.6,1.2,.14,glass);k.box(0,3.7,13.6,14.4,11.4,.7,light)})}
   // ---- the village: houses along the lane that winds up from the gate to the east
   if(near){
     const house=(u,v,y,w,l,h,t,i)=>k.at(u,0,v,t,()=>{const c=['granite-grey #b3a792','granite-grey #a3977f','granite-grey #c2b8a4','painted-wood #cbbfa6'][i%4];k.box(0,0,y-7,y+h,w,l,c);k.gable(0,0,y+h,w*.72,w+.5,l+.5,roof)
       for(const e of [-1,1]){k.box(e*w*.22,l/2+.05,y+h-2,y+h-.7,.8,.1,glass);k.box(e*w*.22,l/2+.05,y+h-4.8,y+h-3.3,.8,.1,glass)}k.box(0,l/2+.05,y+h+.6,y+h+1.7,.7,.1,glass);k.box(w*.3,-l*.3,y+h+w*.2,y+h+w*.72+1.3,.9,1.2,shade)})
     let i=0
     for(const [q,from,to,step] of [[.86,-54,98,6.6],[.755,-50,92,7.4],[.655,-40,80,8.6],[.56,-22,60,10.6]])for(let a=from;a<to;a+=step){const s=a+k.random()*2,u=150*q*sin(s*A),v=142*q*cos(s*A),y=hill(u,v);if(i%11!==7)house(u,v,y+2,6.4+k.random()*2,8+k.random()*3,5.6+k.random()*3,s+(i%5===3?90:0)+(k.random()-.5)*14,i);i++}
     // The parish church half way up.
     k.at(60,0,68,-40,()=>{const y=22;k.box(0,0,y-8,y+7,8,17,stone);k.gable(0,0,y+7,6.6,8.6,17.4,roof);k.box(0,-9,y-8,y+13,5,5,stone);k.gable(0,-9,y+13,5,5.4,5.4,roof)})
     // Trees on the wild northern and western sides, gardens under the abbey.
     for(let j=0;j<120;j++){const a=j<84?108+k.random()*186:-50+k.random()*130,q=j<84?.42+k.random()*.46:.42+k.random()*.08,u=150*q*sin(a*A),v=142*q*cos(a*A),r=3+k.random()*3;k.ball(u,hill(u,v)+r*.5,v,r,r*.95,r,green)}
   }else for(const [a,q] of [[-30,.82],[0,.82],[32,.82],[64,.82],[0,.64],[40,.64]]){const u=150*q*sin(a*A),v=142*q*cos(a*A);k.box(u,v,0,hill(u,v)+8,34,12,stone,{turn:a});k.gable(u,v,hill(u,v)+8,5,12,34,roof,{turn:a+90})}
   // ---- the abbey: the terraces and crypts that make a level place of the summit
   // u runs to the west: the choir lies at -u, the great terrace at +u.
   const row=(l,v,y,Y,w,m)=>{if(near)for(let i=0;i<m;i++){const u=(i-(m-1)/2)*l/m;k.box(u,v+.04,y,Y,w,.12,glass);k.disc(u,Y,v+.04,w/2,.12,glass)}}
   const butt=(l,v,h,m,w=1.6,d=2.6)=>{if(near)for(let i=0;i<=m;i++){k.box((i-m/2)*l/m,v,20,h,w,d,stone);k.wedge((i-m/2)*l/m,v,h,h+2,w,d,light)}}
   k.box(4,2,34,76,86,34,stone);k.box(34,2,44,77.4,30,30,stone);k.box(34,2,77.4,78.6,30.8,30.8,light)
   k.at(6,0,19,0,()=>{butt(74,.6,70,9);row(74,0,60,66,2,9);row(74,0,48,52,1.6,9)})
   // The Merveille on the north: three storeys of halls, two blocks, a cloister on top.
   k.at(-4,0,-31,180,()=>{
     k.box(-17,0,18,79,34,18,stone);k.gable(-17,0,79,9.6,19,34.4,roof,{turn:90});k.box(18,0,18,75,36,18,stone);if(near)k.box(18,0,75,76.4,36.6,18.6,light)
     k.at(-17,0,9,0,()=>{butt(33,.8,75,6,1.5,3);row(33,0,66,75,1.3,12);row(33,0,52,60,2,6);row(33,0,38,45,1.6,6)});k.at(18,0,9,0,()=>{butt(35,.8,68,6,1.8,3.2);row(35,0,54,62,2.4,6);row(35,0,38,45,1.6,6);row(35,0,71,73.4,1.2,14)})
     if(near)k.box(18,-1,76.2,76.5,20,8,'lawn')
     k.cyl(-34.6,8,18,84,2,stone);k.cone(-34.6,8,84,91,2.3,roof)
   })
   // The lodgings of the abbots along the south, the gate-castle with two round towers.
   for(const [u,v,w,l,h] of near?[[-34,28,22,13,62],[-14,31,18,12,57],[4,32,17,12,60],[21,30,16,12,56]]:[[-12,30,60,12,60]]){k.box(u,v,24,h,w,l,stone);k.gable(u,v,h,7,l+.6,w+.4,roof,{turn:90});k.at(u,0,v+l/2,0,()=>{row(w-2,0,h-7,h-4,1.3,4);row(w-2,0,h-14,h-11,1.2,4);butt(w,.4,h-3,3,1.4,2)});if(near)for(const e of [-.3,.3])k.box(u+e*w,v+2,h+3,h+9.4,1.4,2.2,shade)}
   k.at(-52,0,12,-90,()=>{k.box(0,0,20,56,15,12,stone);k.gable(0,0,56,6.4,15,12,roof);for(const s of [-1,1]){k.cyl(s*6.4,6,20,60,3.2,stone);if(near){k.cyl(s*6.4,6,57,58.4,3.7,light);k.cyl(s*6.4,6,58.4,61.4,3.4,stone);for(let i=0;i<8;i++)k.box(s*6.4+3.3*sin(i*PI/4),6+3.3*cos(i*PI/4),61.4,62.6,1.3,1.3,light)}}if(near){k.box(0,6.1,24,33,4.6,.3,deep);k.disc(0,33,6.1,2.3,.3,deep)}})
   // ---- the church on top: a plain nave of Norman work, a choir all spires
   k.box(12,0,70,96,38,12,stone);k.gable(12,0,96,6.8,12.8,38,roof,{turn:90});k.box(12,0,70,88,38,near?22:24,stone);if(near)for(const s of [-1,1]){k.wedge(12,s*8.6,88,91.4,38,5.4,roof,{turn:s>0?0:180});k.at(12,0,0,s>0?0:180,()=>{row(36,11,80,84.4,1.5,7);row(36,6,91.8,94.4,1.3,7)})}
   k.at(31,0,0,90,()=>{k.box(0,.2,70,96,13,1.6,stone);k.gable(0,.2,96,7.4,13.4,1.6,stone);if(near){k.box(0,1.1,78.6,83,2.6,.3,deep);k.disc(0,83,1.1,1.3,.3,deep);for(const u of [-3.4,0,3.4]){k.box(u,1.06,87,91,1.5,.12,glass);k.disc(u,91,1.06,.75,.12,glass)}for(const s of [-1,1])k.box(s*6,.8,70,97,1.4,1.4,light)}})
   k.box(-9,0,70,96,12,42,stone);k.gable(-9,0,96,6.6,12.6,42,roof)
   k.at(-26,0,0,270,()=>{
     k.box(0,-3,70,102,11.6,18,stone);k.cyl(0,6,70,102,5.8,stone);k.gable(0,-3,102,7.6,12.4,18,roof);k.cone(0,6,102,109.6,6.2,roof);k.box(0,-3,62,85,near?23:25,18,stone);k.cyl(0,6,62,85,near?11.5:12.5,stone)
     if(!near)return
     const spire=(v,h,H)=>{k.box(0,v,60,h,1.3,2.2,stone);k.pyramid(0,v,h,H-h,1.8,1.8,light);k.beam([0,h-7,v-1],[0,h+3.6,5.9],.5,light,.8);k.box(0,8.6,84,h-3,1,1.2,stone);k.pyramid(0,8.6,h-3,7,1.3,1.3,light)}
     for(const s of [-90,90])for(const v of [-10,-4.4,1.2])k.at(0,0,v,s,()=>{spire(12.6,94,104)});for(const a of [-72,-36,0,36,72])k.at(0,0,6,a,()=>spire(12.6,94,104))
     for(const s of [-90,90])for(const v of [-7.2,-1.6])k.at(0,0,v,s,()=>{k.box(0,5.85,88,97.6,2.6,.12,glass);k.gable(0,5.85,97.6,2.6,2.6,.12,glass);k.box(0,11.56,74,81,2.6,.12,glass)})
     for(const a of [-54,-18,18,54])k.at(0,0,6,a,()=>{k.box(0,5.75,88,97.6,2.2,.12,glass);k.gable(0,5.75,97.6,2.4,2.2,.12,glass);k.box(0,11.4,73,80.6,2.8,.14,glass);k.box(0,11.45,84,85.4,7,.5,light)})
   })
   // ---- the tower over the crossing, the spire of copper on oak, Saint Michael
   k.at(-9,0,0,0,()=>{
     k.box(0,0,90,118,11,11,stone);k.box(0,0,103.6,104.6,11.8,11.8,light);k.box(0,0,117.4,118.6,12,12,light);k.pyramid(0,0,118.6,9,11,11,lead);k.cone(0,0,122,152.6,3,lead)
     if(near){for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(const u of [-3.4,-1.15,1.15,3.4]){k.box(u,5.52,106.4,113.4,1.3,.14,deep);k.disc(u,113.4,5.52,.65,.14,deep)}for(const u of [-5.2,5.2])k.box(u,5.4,90,117,1.2,.7,light);k.gable(0,5.3,118.6,5,4.6,1,light);k.balustrade([-5.8,5.8],[5.8,5.8],118.6,light,{high:1.1,every:.9});k.pyramid(5.5,5.5,118.6,6.6,1.6,1.6,light)})
       k.ring(8,3,()=>{k.cone(0,.2,121.5,130,.5,lead);for(let i=0;i<6;i++)k.ball(0,126+i*4,2.75-i*.42-3,.2,.3,.3,lead)})}
     // The archangel, gilded: wings, a raised sword.
     k.ball(0,152.7,0,.7,.5,.7,gold);k.limb([0,152.9,0],[0,155.2,0],.42,gold);k.ball(0,155.8,0,.27,.32,.27,gold);k.bar([-.5,154.9,.1],[-.8,157.1,.2],.08,gold,{top:.03});if(near)for(const s of [-1,1])k.beam([s*.4,153.6,-.2],[s*1.1,156.2,-.4],.7,gold,.12)
   })
 }
}
