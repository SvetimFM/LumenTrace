// The Motherland Calls: she strides out of the wind, her sword over her head, her left arm
// stretched out behind the ones she calls. Heights are counted from the ground.
const stone='concrete-cast #a9a08a',deep='concrete-cast #948b76',light='concrete-cast #b8af99',dim='concrete-cast #6c6555',steel='stainless-steel #a4abae',base='granite-grey #8d877c'
const rad=Math.PI/180,{sin,cos,exp,min,max,abs}=Math
// Her dress: [height, half width, half depth, middle to the right, middle ahead, depth of its folds]
const robe=[[2,9.9,7.4,-1.7,-1.6,.1],[5,8.9,6.7,-1.7,-1.4,.1],[10,7.7,5.7,-1.3,-1,.09],[17,6.6,4.9,-.6,-.4,.075],[24,5.9,4.5,-.1,-.1,.055],[30,5.5,4.2,.2,.1,.045],[33.5,5.1,3.9,.2,.1,.04],[37.5,3.9,3,.1,.1,.03],[40.5,4.3,3.3,0,.3,.025],[43.5,4.8,3.5,0,.4,.02],[45.8,4.9,2.9,0,.1,.015],[47.2,3.1,2.2,-.1,.1,.01],[48.4,1.65,1.7,-.3,.2,0]]
const at=y=>{let i=1;while(i<robe.length-1&&robe[i][0]<y)i++;const a=robe[i-1],b=robe[i],t=min(1,max(0,(y-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t)}
const bump=(q,c,w)=>exp(-1*(((q-c+540)%360-180)/w)**2)
// A place on the dress at an angle from ahead, 90 to her right.
const on=(q,y,out=0,fold=0)=>{
 const [,a,b,u,v,f]=at(y)
 // The right leg steps forward and presses through the cloth, the hem flies back to her left.
 const leg=2.3*bump(q,24,24)*exp(-1*((y-17)/11)**2),shin=1.7*bump(q,18,18)*exp(-1*((y-6)/6)**2),other=1.1*bump(q,-32,20)*exp(-1*((y-20)/10)**2)
 const calm=1-.75*bump(q,10,48)*(y<34?1:0),fly=y<14?(14-y)/12*1.9*bump(q,-105,40):0,k=1+fold*f*calm
 return [u+(a*k+out+leg*.5+fly)*sin(q*rad),y,v+(b*k+out+leg+shin+other)*cos(q*rad)]
}
export default {
 id:'motherland-calls',name:'The Motherland Calls',words:'rodina mat zovyot motherland calls mamayev kurgan stalingrad volgograd statue sword',city:'Volgograd',country:'Russia',
 at:[48.742358,44.537125],heading:116,year:1967,foot:{w:19.4,l:19.4},sea:102,
 source:'Wikipedia, The Motherland Calls (85 m high to the point of the sword, statue of 52 m without it, sword of 28 m, pedestal of 2 m); OpenStreetMap (pedestal 19.3 m square, direction)',
 dims:[{what:'height to the point of the sword',m:85,along:'y'},{what:'height of the statue without the sword',m:52,along:'y',from:2,in:{u:[-9,-.4]}},{what:'width of the pedestal (map)',m:19.3,along:'u',from:.2,to:1.6}],
 view:{eye:[-26,1.7,92],look:[-1,40,0],lens:30,hour:9.5,near:[6,1.7,34]},
 build(k){
   const near=k.level>0
   k.box(0,0,0,1.6,19.3,19.3,near?base:'granite-grey #8d877c');k.box(-.3,0,1.6,2.05,19,17.5,near?deep:stone)
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{for(let i=0;i<8;i++)k.box((i-3.5)*2.41,9.66,.1,1.5,2.36,.08,base)})
   if(near){
     const n=44,ring=y=>Array.from({length:n},(_,i)=>on(i*360/n,y,0,(i%2?1:-1)*(.65+.35*sin(i*2.1))+.6*sin(i*.8)))
     k.loft([2,4.5,9,14,20,26,31].map(ring),stone);k.loft([31,34,37.5,40.5,43.5,45.8,47.2,48.4].map(ring),light,{cap:true})
     // ---- cloth wound around the hips, from the left shoulder to the right side
     for(let j=0;j<4;j++){const p=[];for(let i=0;i<=12;i++){const q=-75+i*16,y=44.6-i*.83-j*1.15-.4*sin(i+j)-(i<5?(4-i)*.35:0);p.push(on(q,max(29,y),.12+.1*(j%2)))}for(let i=1;i<p.length;i++)k.limb(p[i-1],p[i],.52-.05*j,j%2?deep:stone)}
     for(let j=0;j<3;j++){const p=[];for(let i=0;i<=14;i++){const q=100+i*15;p.push(on(q,34.8-j*1.2+.6*sin(i*.7+j),.15))}for(let i=1;i<p.length;i++)k.limb(p[i-1],p[i],.55,j%2?deep:stone)}
     // The end of the cloth stands out behind her right hip.
     const f=[[[5,39.5,.5],[8.6,41.2,-1.5],[11.6,40.6,-3.8]],[[5.6,36.6,1.1],[9.4,37.6,-.6],[12.4,37,-3.6]],[[5.8,33.4,1.2],[9.6,33.2,-.4],[11.6,33.6,-3.4]],[[5.6,29.6,1],[8.4,28.6,-.6],[9.2,29.6,-3.4]],[[5.5,25,.6],[6.9,23.8,-.8],[7,25,-2.8]]]
     k.loft(f,deep,{closed:false});k.loft(f.map(r=>r.map(([u,y,v],i)=>[u-.2,y-.2*i,v-1.8+.5*i])),stone,{closed:false});for(let j=1;j<5;j++)for(let i=0;i<3;i++)k.limb(f[j-1][i],f[j][i],[.6,.5,.65][i],i%2?stone:deep)
     // The hem that the wind lifts behind her left side.
     for(let i=0;i<9;i++){const q=-60-i*13,a=on(q,2.4,.1),b=on(q-3,15+3*sin(i*1.7),-.05);k.limb([a[0],2.7,a[2]],b,.75+.2*(i%2),i%2?deep:stone,{top:.28})}
     // ---- breast, belt and feet
     for(const s of [-1,1])k.ball(s*2.05,42.4,3.05,1.85,1.75,1.5,light)
     k.limb([3,2.9,5.6],[2.7,2.8,8.2],.95,light,{top:.65});k.ball(3,4,5.2,1.25,1.7,1.5,light);for(let i=0;i<4;i++)k.ball(2+i*.5,2.45,8.6-i*.12,.3,.35,.55,light);k.limb([-4.4,2.7,3.6],[-5.6,2.6,5.8],.8,light,{top:.55})
   }else{
     const L=[0,2,4,6,7,9,10,12];for(let i=1;i<L.length;i++){const p=robe[L[i-1]],q=robe[L[i]];k.cyl((p[3]+q[3])/2,(p[4]+q[4])/2,p[0],q[0],p[1],stone,{top:q[1],deep:p[2]/p[1]})}
     k.box(8.4,-1.4,28,40.6,5.6,2.4,deep);k.limb([3,3,6],[2.6,18,4.6],1.3,stone,{top:2})
   }
   // ---- the right arm with the sword
   k.limb([4.6,45.6,.2],[9.6,52.6,.4],1.55,near?light:stone,{top:1.2});k.limb([9.6,52.6,.4],[13.7,60.4,1.4],1.25,near?light:stone,{top:.85})
   const A=[14.9,60.45,1.6],B=[.75,85,1],go=t=>A.map((v,i)=>v+(B[i]-v)*t)
   if(near){
     k.ball(13.9,61.6,1.5,1.05,1.25,1.1,light);for(let i=0;i<4;i++){const c=go(.018+i*.017);k.limb([c[0]-.75,c[1]-.1,c[2]+.6],[c[0]+.55,c[1]+.35,c[2]+.75],.27,light)}
     k.bar(go(0),go(.1),.36,dim);k.ball(...go(.004),.55,.55,.55,steel)
     // The guard, and a blade with an edge on both sides.
     const c=go(.1),d=[.866,.5,0];k.bar([c[0]-d[0]*2,c[1]-d[1]*2,c[2]],[c[0]+d[0]*2,c[1]+d[1]*2,c[2]],.3,steel)
     const g=(t,w,z)=>{const p=go(t);return [p[0]+d[0]*w,p[1]+d[1]*w,p[2]+z]}
     for(const z of [.24,-.24])for(const s of [-1,1]){k.quad(g(.1,0,z),g(.1,s*1.02,0),g(.93,s*.72,0),g(.93,0,z*.7),steel);k.tri(g(.93,0,z*.7),g(.93,s*.72,0),B,steel)}
   }else k.beam(go(0),B,1.7,'stainless-steel #a4abae',.45)
   // ---- the left arm, with an open hand
   k.limb([-4.6,45.2,.2],[-11.8,43.2,2.2],1.5,near?light:stone,{top:1.1});k.limb([-11.8,43.2,2.2],[-18.2,42.2,4.4],1.15,near?light:stone,{top:.62})
   if(near){k.ball(-19.2,42,4.8,1.2,.5,.85,light,{turn:20});for(let i=0;i<4;i++)k.limb([-19.7,42.05-.06*i,5.4-i*.42],[-21.9+abs(i-1)*.25,41.6-.12*i,6.1-i*.5],.23,light,{top:.15});k.limb([-18.8,42.2,5.3],[-19.6,43.3,6],.27,light,{top:.18})
     // Cloth at both shoulders.
     for(let i=0;i<4;i++){k.limb([-3.6-i*.9,46.2-i*.12,.5],[-3-i*.6,41-.8*i,-2.6],.7,i%2?deep:stone,{top:.5});k.limb([3.8+i*.55,46+i*.5,.6],[4.6+i*.2,40.5,-1.9],.6,i%2?deep:stone,{top:.5})}
   }else k.ball(-20.2,42,5.1,1.9,.5,.9,stone)
   // ---- her head, turned to the left, calling, with her hair in the wind
   k.limb([-.3,47,.2],[-.8,50.1,.5],1.35,near?light:stone)
   k.at(-.9,49.6,.6,-52,()=>{
     if(!near){k.ball(0,1.7,.1,1.75,2.55,2.1,stone);return}
     // The face from the chin up: [height, half width, face, back]
     const F=[[-.55,.35,1.55,.5],[-.2,.85,1.85,-.2],[.5,1.25,1.8,-1],[1.2,1.42,1.62,-1.5],[1.9,1.5,1.62,-1.8],[2.5,1.52,1.72,-1.9],[3.2,1.4,1.45,-1.8],[3.8,.95,.8,-1.3]]
     k.loft(F.map(([y,w,f,b])=>[[w*.42,y,f],[-w*.42,y,f],[-w*.9,y,f-.6],[-w,y,(f+b)/2],[-w*.6,y,b],[w*.6,y,b],[w,y,(f+b)/2],[w*.9,y,f-.6]]),light,{cap:true})
     k.beam([0,2.25,1.62],[0,1.25,2.2],.5,light,.5);for(const s of [-1,1]){k.ball(s*.27,1.22,1.85,.2,.16,.2,light);k.ball(s*.68,2,1.5,.36,.2,.16,dim);k.limb([s*.25,2.42,1.72],[s*1.15,2.4,1.32],.17,light);k.ball(s*.95,1.1,1.25,.4,.5,.4,light);k.ball(s*1.5,1.5,-.1,.15,.45,.3,deep)}
     k.ball(0,.38,1.72,.52,.42,.22,dim);k.ball(0,.82,1.8,.55,.13,.22,light);k.ball(0,-.02,1.78,.45,.14,.22,light)
     for(let i=0;i<11;i++){const a=-80+i*16,s=sin(a*rad),c=cos(a*rad);k.limb([1.45*s,2.9+.95*c,1],[1.7*s-.1,2.6+1.35*c,-1.2],.42,i%2?deep:stone);k.limb([1.7*s-.1,2.6+1.35*c,-1.2],[1.5*s+.5,2.1+1.3*c+.4*sin(i*2),-3.1-.6*sin(i*1.9)],.46,i%2?stone:deep,{top:.12})}
   })
 }
}
