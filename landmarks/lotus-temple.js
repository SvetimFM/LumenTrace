// The Lotus Temple: twenty-seven petals of white marble in threes around nine sides. The inner
// ones close to a bud, the middle ones stand around it, the outer ones open over the nine doors.
const white='marble-white #e9e6dd|e4e0d6|edeae2',plain='marble-white #e8e4db',seam='marble-white #c9c5ba',floor='sandstone #b98a6c',red='sandstone #a5694d|9c6248|ad7156',glass='glass-tinted #27323a',pool='glass-tinted #2f8fae',steel='steel-painted #6d7276'
const {PI,sin,cos,abs,pow}=Math
export default {
 id:'lotus-temple',name:'Lotus Temple',words:'lotus temple bahai house of worship delhi kamal mandir',city:'New Delhi',country:'India',
 at:[28.553364,77.258628],heading:266.4,year:1986,foot:{r:54},sea:220,
 source:'Bahai House of Worship, New Delhi (40.8 m high from the foot of the podium, petals 34.27 m over its floor, 70 m across); OpenStreetMap (place, direction, heights of the petals 33.6, 22.5 and 7.8 m over the floor); form of the pools is assumed',
 dims:[{what:'height from the foot of the podium',m:40.8,along:'y'},{what:'width over the outer petals',m:70,along:'u',from:12.4,to:15}],
 view:{eye:[14,1.7,118],look:[0,17,0],lens:32,hour:16.8,near:[2,8,44]},
 build(k){
   const near=k.level>0,Y=6.53
   // A petal: at() gives a point for s from side to side and t from its foot to its tip.
   const petal=(at,n,m,edge)=>{
     const p=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>at(2*i/n-1,j/m)))
     for(let j=0;j<m;j++)for(let i=0;i<n;i++)j===m-1?k.tri(p[j][i],p[j][i+1],p[m][n/2],near?white:plain):k.quad(p[j][i],p[j][i+1],p[j+1][i+1],p[j+1][i],near?white:plain)
     // Its rim and its rib, and the joints between the slabs.
     if(near&&edge){for(const i of [0,n])k.path(p.map(r=>r[i]),edge,plain);k.path(p.map(r=>r[n/2]),edge*.6,seam)}
   }
   // How wide a pointed petal still is at a share t of its height.
   const wide=(t,q=1.9)=>pow(1-pow(t,q),.85)
   const inner=(s,t)=>{const w=7.4*wide(t,2.1)*(1+.12*sin(PI*t)),r=12.6+1.9*sin(PI*Math.min(1,t*1.15))-9.4*pow(t,2.6);return [w*s,Y+34.27*t-(1-t)*0,r-w*s*s*.42]}
   const middle=(s,t)=>{const w=7.7*wide(t,1.8)*(1+.1*sin(PI*t)),r=18.2+5.6*sin(PI*.5*Math.min(1,t*1.1))-1.4*pow(t,3);return [w*s,Y+22.5*t,r-w*s*s*.5]}
   // An outer petal is a roof: its foot stands on the ground to both sides of a door.
   const outer=(s,t)=>{const w=10.2*(1-.25*t),a=1-pow(abs(s),2.2);return [w*s,Y+(9.6-3.4*t+1.6*t*t)*a,21.5+t*(7.6+6.2*a*a)-.1*w*s*s]}
   for(let q=0;q<9;q++){
     k.at(0,0,0,40*q,()=>{
       if(near)petal(inner,4,7,.16)
       else k.tri([-6.6,Y,10],[6.6,Y,10],[0,40.8,4],plain)
       if(near){
         const n=6,m=3,p=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>outer(2*i/n-1,j/m)))
         for(let j=0;j<m;j++)for(let i=0;i<n;i++)k.quad(p[j][i],p[j][i+1],p[j+1][i+1],p[j+1][i],white)
         k.path(p[m],.2,plain)
         // The door of glass in its shade.
         for(let i=0;i<n;i++){const a=p[1][i],b=p[1][i+1];k.quad([a[0],Y,23.4],[b[0],Y,23.4],[b[0],b[1],23.4],[a[0],a[1],23.4],glass)}
         for(const u of [-4,-1.3,1.3,4])k.bar([u,Y,23.5],[u,Y+(abs(u)>2?7:8.4),23.5],.09,steel);k.bar([-7,Y+3,23.5],[7,Y+3,23.5],.09,steel)
       }else{k.tri([-9.6,Y,28],[0,Y+7.8,35.1],[0,Y+9.6,21.5],plain);k.tri([9.6,Y,28],[0,Y+7.8,35.1],[0,Y+9.6,21.5],plain)}
     })
     k.at(0,0,0,40*q+20,()=>{
       if(near)petal(middle,4,6,.16)
       else k.tri([-7.6,Y,15.5],[7.6,Y,15.5],[0,Y+22.5,22.6],plain)
       // ---- a pool between two of the ways, in a rim of red stone
       const o=near?[[-3.2,31.5],[3.2,31.5],[9.6,38],[11.4,46],[7,51],[0,52.6],[-7,51],[-11.4,46],[-9.6,38]]:[[-4,31],[4,31],[11,44],[0,52.6],[-11,44]]
       if(near){k.prism(o,1.5,4.6,red,{open:true});k.prism(o.map(([u,v])=>[u*.93,41.5+(v-41.5)*.94]),4,4.61,plain,{open:true});k.flat(o,([u,v])=>[u,4.25,v],pool)}
     })
     // ---- the way to each door, with steps
     if(near)k.at(0,0,0,40*q,()=>{
       k.wedge(0,43.5,3.4,Y,5.4,19,floor);for(let i=0;i<10;i++)k.box(0,53.4-i*.42/2-1,.34*i,.34*(i+1),5.6,4.4-i*.42,i%2?floor:red)
       for(const s of [-1,1])k.beam([s*2.9,4.2,51.5],[s*2.9,Y+.6,34.6],.35,plain,.9)
     })
   }
   // ---- the podium, and the hall behind the petals
   k.cyl(0,0,0,near?3.4:4.6,51.4,near?red.split('|')[0]:floor);k.cyl(0,0,near?3.4:4.6,Y,34.4,near?floor:plain,{top:33})
   if(near){k.cyl(0,0,Y-.35,Y+.02,33.4,plain);k.cyl(0,0,Y,Y+8,17,glass);k.cyl(0,0,Y+7.8,Y+8.4,17.6,plain)}
   k.cyl(0,0,Y,Y+20,10.6,near?glass:plain);k.cone(0,0,Y+20,Y+31,near?9.6:10.6,near?glass:plain)
   if(near)k.ring(9,0,()=>k.bar([0,Y+20,10],[0,Y+31,.8],.18,steel),{from:20,to:380})
 }
}
