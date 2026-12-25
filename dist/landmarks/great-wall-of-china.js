// The Great Wall at Badaling: some five hundred metres of it with seven towers, along its real
// bends and heights. Only the wall: it goes deep enough to meet the slopes of the world.
const brick='brick-red #a39a8a|988f80|ada494',mid='brick-red #a0978a',stone='granite-grey #b3aa99|a69d8d|bdb4a3',foot='granite-grey #aba292',pale='granite-grey #c4bcab',dark='brick-red #2f2b27',floor='granite-grey #b7afa0',tile='kawara #7b7a76',wood='painted-wood #7a3529'
const {hypot,atan2,PI,round,max}=Math
// The middle of the wall: [u, ground above the reference point, v], from maps and elevation tiles.
const way=[[-149,19.4,-7],[-126,24.4,18],[-114,24,47],[-85,25,60],[-45,25,68],[-24,24.6,80],[28,32.8,105],[55,36.6,104],[71,34,82],[90,28.6,69],[111,17.4,45],[113,13.5,31],[104,5.6,1],[98,-6.9,-33],[101,-12.6,-51],[113,-15.6,-60],[129,-25.6,-80],[149,-41,-105]]
const towers=[[0,9.6,0],[2,9,1],[5,10,0],[7,11,1],[10,9.4,0],[13,9.4,1],[17,10,0]]
export default {
 id:'great-wall-of-china',name:'Great Wall at Badaling',words:'great wall of china badaling beijing ming wall changcheng watchtower',city:'Beijing',country:'China',
 at:[40.349886,116.004092],heading:283,year:1505,foot:{w:310,l:222},sea:753,deep:true,
 source:'TravelChinaGuide, Badaling (6.5 to 7.5 m wide at the foot, 4.5 to 5.8 m at the top, 6 to 9 m high, towers of 12 to 15 m); course from OpenStreetMap; ground from public elevation tiles; which tower has a hut is assumed',
 dims:[{what:'height of the highest tower above its ground, published as 12 to 15 m',m:14.4,along:'y',from:36.6},{what:'stretch of the wall on the map, with half a tower at each end',m:312,along:'u'}],
 view:{eye:[52,49,87],look:[102,5,-49],lens:32,hour:16,near:[63,46.6,91]},
 build(k){
   const near=k.level>0,H=7.2
   if(!near)for(let i=1;i<way.length;i++){const [a,b]=[way[i-1],way[i]];k.beam([a[0],a[1]-3.2,a[2]],[b[0],b[1]-3.2,b[2]],5.8,mid,22)}
   // A curve through the points, in pieces of some eight metres.
   const line=[]
   for(let i=1;i<way.length;i++){const a=way[max(0,i-2)],b=way[i-1],c=way[i],d=way[Math.min(way.length-1,i+1)],n=max(1,round(hypot(c[0]-b[0],c[2]-b[2])/8))
     for(let j=0;j<n;j++){const t=j/n;line.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3)))}}
   line.push(way.at(-1))
   if(near){
     const cross=line.map((p,i)=>{const a=line[max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=hypot(b[0]-a[0],b[2]-a[2]),x=(b[2]-a[2])/l,z=-(b[0]-a[0])/l;return (o,y)=>[p[0]+x*o,p[1]+y,p[2]+z*o]})
     // Cut stone below, brick above, a band between them, and a floor of flags.
     for(let i=1;i<line.length;i++){
       const A=cross[i-1],B=cross[i],long=hypot(line[i][0]-line[i-1][0],line[i][2]-line[i-1][2]),slope=(line[i][1]-line[i-1][1])/long
       for(const s of [-1,1]){
         k.quad(A(s*4.3,-13),B(s*4.3,-13),B(s*3.3,.4),A(s*3.3,.4),stone.split('|')[0]);k.quad(A(s*3.3,.4),B(s*3.3,.4),B(s*3.06,4),A(s*3.06,4),['granite-grey #b3aa99','granite-grey #a69d8d','granite-grey #bdb4a3'][i%3]);k.quad(A(s*3.06,4),B(s*3.06,4),B(s*2.9,H),A(s*2.9,H),['brick-red #a39a8a','brick-red #988f80'][i%2])
         k.bar(A(s*2.92,H-.35),B(s*2.92,H-.35),.16,pale)
         k.beam(A(s*2.68,H+(s>0?.4:.35)),B(s*2.68,H+(s>0?.4:.35)),.44,s>0?brick:mid,s>0?1:.9)
       }
       k.quad(A(2.6,H),B(2.6,H),B(-2.6,H),A(-2.6,H),floor)
       // Steps where it is steep, joints where it is not.
       const n=Math.abs(slope)>.22?5:2;for(let j=0;j<n;j++){const t=(j+.5)/n,m=A(0,H).map((v,q)=>v+(B(0,H)[q]-v)*t),turn=atan2(-(line[i][2]-line[i-1][2]),line[i][0]-line[i-1][0])*180/PI;k.box(m[0],m[2],m[1]-.3,m[1]+(n>2?.2:.03),n>2?long/n*.55:.12,4.7,n>2?pale:mid,{turn})}
       // Teeth on the side of the enemy, with a hole in every second one.
       const m=max(2,round(long/2.5));for(let j=0;j<m;j++){const t=(j+.5)/m,p=A(2.68,H).map((v,q)=>v+(B(2.68,H)[q]-v)*t),turn=atan2(-(line[i][2]-line[i-1][2]),line[i][0]-line[i-1][0])*180/PI;k.box(p[0],p[2],p[1]+.6,p[1]+1.85,long/m*.66,.46,brick,{turn});if(j%2)k.box(p[0],p[2],p[1]+1,p[1]+1.3,.3,.5,dark,{turn})}
     }
   }
   // ---- the towers: two storeys, windows with round heads, teeth on the edge
   for(const [i,w,hut] of towers){
     const p=way[i],a=way[max(0,i-1)],b=way[Math.min(way.length-1,i+1)],turn=atan2(-(b[2]-a[2]),b[0]-a[0])*180/PI
     k.at(p[0],p[1],p[2],turn,()=>{
       const T=H+(i===7?5.4:4.4)-(hut?0:0)
       if(!near){k.box(0,0,-14,T+(hut?0:1.5),w,w,mid);if(hut)k.gable(0,0,T,i===7?1.8:3.2,w,w,tile,{turn:90});return}
       k.cyl(0,0,-14,.4,w*.78,foot,{top:w*.74});k.box(0,0,.4,4.2,w+.5,w+.5,stone);k.box(0,0,-14,.5,w+.9,w+.9,stone);k.box(0,0,4.2,T,w,w,brick);k.box(0,0,4.1,4.4,w+.7,w+.7,pale);k.box(0,0,T-.35,T,w+.5,w+.5,pale)
       for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
         const b=w/2+.02,n=3
         if(q%2){k.box(0,b,H,H+1.7,1.2,.14,dark);k.disc(0,H+1.7,b,.6,.14,dark);for(const s of [-1,1]){k.box(s*w*.33,b,H+.7,H+1.6,.8,.12,dark);k.disc(s*w*.33,H+1.6,b,.4,.12,dark)}}
         else for(let j=0;j<n;j++){const u=(j-1)*w*.31;k.box(u,b,H+.6,H+1.7,.95,.12,dark);k.disc(u,H+1.7,b,.475,.12,dark);k.box(u,b+.05,H+.4,H+.6,1.3,.2,pale)}
         k.box(0,w/2-.24,T,T+.7,w,.46,brick);k.merlons([-w/2+.3,w/2-.24],[w/2-.3,w/2-.24],T+.65,brick,{wide:1.15,gap:.7,high:1.05,deep:.46})
       })
       if(hut){const h=i===7?-.4:0;k.box(0,0,T,T+1.5+h,w*.62,w*.44,'plaster-smooth #b9ae9c');for(const s of [-1,1])for(let j=0;j<4;j++)k.cyl((j-1.5)*w*.19,s*w*.27,T,T+1.5+h,.14,wood);k.gable(0,0,T+1.4+h,i===7?.8:1.5,w*.64,w*.74,tile,{turn:90});k.bar([-w*.39,T+(i===7?1.7:2.95),0],[w*.39,T+(i===7?1.7:2.95),0],.14,tile)}
     })
   }
 }
}
