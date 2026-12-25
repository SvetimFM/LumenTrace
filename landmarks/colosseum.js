// The Colosseum as it stands: the outer wall of four storeys only around its
// northern half, stepped down where it broke off and held by two walls of brick,
// the second ring of arches all around, and the slopes of the seats inside.
const stone='travertine #d3c4a6|c9b898|dacdb2|c2b192',white='travertine #d9ccb0',old='travertine #b3a285|a99778',brick='brick-red #b08a6b|a67f61|b9967a',deep='limestone #2a231c',ruin='brick-brown #a58a6c|97805f|b29a7c'
const {PI,cos,sin,atan2,hypot}=Math,A=94.5,B=78,N=80
// Places at even distances around an ellipse: [right, ahead, the way it looks, angle].
function around(a,b,n){
 const m=2000,at=[0];for(let i=1;i<=m;i++){const p=2*PI*(i-1)/m,q=2*PI*i/m;at.push(at[i-1]+hypot(a*(cos(q)-cos(p)),b*(sin(q)-sin(p))))}
 const out=[];let j=0
 for(let i=0;i<n;i++){const s=at[m]*(i+.5)/n;while(at[j+1]<s)j++;const t=2*PI*(j+(s-at[j])/(at[j+1]-at[j]))/m;out.push([a*cos(t),b*sin(t),atan2(cos(t)/a,sin(t)/b)*180/PI,t])}
 return out
}
// The storeys: floor, spring of the arch, top.
const rows=[[.5,5.5,11],[12.1,16.6,22.9],[24,28.4,34.4]]
export default {
 id:'colosseum',name:'Colosseum',words:'colosseo flavian amphitheatre anfiteatro flavio coliseum rome gladiators',city:'Rome',country:'Italy',
 at:[41.890251,12.492351],heading:20,year:80,sea:22,foot:{p:Array.from({length:24},(_,i)=>[96*cos(i*PI/12),(i<=12?79.5:70)*sin(i*PI/12)].map(v=>+v.toFixed(1)))},
 source:'Parco archeologico del Colosseo; Encyclopaedia Britannica and Wikipedia, Colosseum (189 by 156 m, outer wall 48 m high, 80 arches in each storey)',
 dims:[{what:'height of the outer wall',m:48.5,along:'y'},{what:'length',m:189,along:'u',from:3,to:10}],
 view:{eye:[-172,4,86],look:[-14,18,0],lens:30,hour:17.5,near:[-52,1.7,72]},
 build(k){
   const near=k.level>0
   const outer=around(A,B,N).filter(q=>q[3]<PI+.06||q[3]>2*PI-.08),bay=6.8
   const ring=(a,b,y,n=near?32:12,wild=0)=>Array.from({length:n},(_,i)=>{const t=2*PI*i/n;return [a*cos(t),Math.max(.05,y+wild*(k.random()-.5)),b*sin(t)]})
   // ---- the seats: broken slopes from the second ring down to the arena
   const tall=t=>sin(t)>-.05?9.5:0
   const top=ring(81.5,64.5,23).map((p,i,l)=>[p[0],p[1]+tall(2*PI*i/l.length)+(near?2.4*k.random():0),p[2]])
   const back=top.map(p=>[p[0]*1.02,p[1]-1,p[2]*1.02])
   const rings=near?[top,ring(74,57,21,32,2.5),ring(66,49,14.5,32,1.8),ring(57,40,10,32,1),ring(48,30.5,5.4,32,.5),ring(43.6,26.4,5.2),ring(41.6,24.4,.1)]:[top,ring(62,45,12),ring(42,24.5,.1)]
   k.loft([...rings],ruin)
   k.box(0,0,0,.12,82,47,'sand #b9a27c')
   if(!near){
     k.loft([ring(83.5,66.5,0),back],stone)
     const p=around(A,B,26).filter(q=>q[3]<PI+.06);for(const [u,v,turn] of p)k.box(u-1.4*sin(turn*PI/180),v-1.4*cos(turn*PI/180),0,48.5,22,2.8,stone,{turn})
     return
   }
   // An arch without piers, in few pieces.
   const arch=(y,Y,W,w,look,v=0,deep=2.4)=>k.arch(0,v,y,y,Y,W,w,deep,look,{n:2,piers:false})
   // ---- the outer wall, 2.4 m thick, with half columns of three orders
   const first=outer[0],last=outer.reduce((p,q)=>q[3]<PI+.1&&q[3]>p[3]?q:p)
   outer.forEach((q)=>{
     const [u,v,turn,t]=q
     // Where it broke off it steps down.
     const high=t>5?2:q===last?2:4
     k.at(u,0,v,turn,()=>{
       for(let r=0;r<Math.min(3,high);r++){
         const [y,s,Y]=rows[r],w=4.2
         k.box(bay/2,-1.2,y-.5,Y,bay-w+.1,2.4,stone);if(q===last)k.box(-bay/2,-1.2,y-.5,Y,bay-w,2.36,stone)
         arch(s,Y,w,w,stone)
         k.box(0,-1.2,Y,Y+1.1,bay+.25,2.9,white);k.box(0,.2,Y+.75,Y+1.1,bay+.3,.9,white)
         if(k.level>1)k.box(0,.05,s-.35,s,w+1.1,.28,white)
         k.cyl(bay/2,.12,y+(r?1.1:0),Y-.7,.44,white,{top:.38});k.cyl(bay/2,.12,Y-.7,Y,.38,white,{top:r?.62:.5});if(r)k.box(bay/2,.2,y,y+1.1,1.2,1,white)
       }
       if(high===4){
         k.box(0,-1,35.5,47.6,bay+.2,2,stone);k.box(0,-.7,47.5,48.5,bay+.3,2.9,white);k.box(0,.05,36.8,37.2,bay+.2,.3,white)
         k.box(bay/2,.12,37.2,46.4,.95,.36,white);k.box(bay/2,.2,46.4,47.3,1.25,.55,white)
         for(const m of [-1,0,1])k.box(m*1.65,.25,43.2,43.9,.5,.8,white)
         if(outer.indexOf(q)%2)k.box(0,.02,38.6,41,1.5,.08,deep)
       }
       // Holes where people of the Middle Ages took the iron clamps out.
       if(k.level>1)for(let i=0;i<4;i++){const y=(high>2?2+k.random()*31:2+k.random()*19);k.box(bay/2+(i%2?.85:-.85)+(k.random()-.5)*.4,.02,y,y+.4,.3,.08,deep)}
     })
   })
   // ---- behind it: the corridor's back wall and the vaults between
   for(const [u,v,turn,t] of around(88.4,71.8,40))if(t<PI)k.at(u,0,v,turn,()=>{k.box(0,-.4,0,33,8.6,1,k.random()<.5?brick:old);k.box(0,2,21.9,22.6,12.9,4.6,old);k.box(0,2,10.4,11,12.9,4.6,old)})
   // ---- the walls of brick by Stern (1807) and Valadier (1826) that hold its ends
   for(const [q,m] of [[first,1],[last,-1]])k.at(q[0],0,q[1],q[2],()=>{
     const s=m
     for(let i=0;i<4;i++)k.box(s*(5.6+i*2.7),-1.3,0,[38,31,23,14][i],2.8,2.3,i%2?brick:'brick-red #b7937a')
     k.wedge(s*9.2,-1.3,31,40,1.9,8,brick,{turn:s*90})
     for(let r=0;r<2;r++)for(const e of [6.8,11.2])if(r===0||e<8)k.box(s*e,-.1,rows[r][0]+.4,rows[r][1]+1.6,2.2,.2,deep)
   })
   // ---- the second ring, all that is left in the south: two storeys of plain arches
   for(const [u,v,turn,t] of around(83.5,66.8,72)){
     if(t<PI-.12&&t>.16)continue
     k.at(u,0,v,turn,()=>{
       const w=3.9,b=6.75,high=2+(k.random()<.25&&sin(t)>-.8?1:0)
       for(let r=0;r<2;r++){
         const [y,s,Y]=[[0,5.2,10.6],[10.6,16,21.2]][r],look=k.random()<.4?brick:stone
         k.box(0,-1.1,y,Y,b+.12,2.2,look);k.box(0,.02,y+.3,s,w,.1,deep);k.disc(0,s,.02,w/2,.1,deep);k.box(b/2,.08,y,Y,1.1,.2,old)
         k.box(0,-1,Y-.5,Y+.15,b+.2,2.4,old)
       }
       k.box(0,-1.1,21.2,22+k.random()*(high>2?4:1.6),b,1.9,k.random()<.5?brick:old)
       k.box(0,-4.6,0,20,b+.3,.5,deep)
     })
   }
   // ---- inside: walls that carried the seats, the cells under the arena, half a floor
   for(const [u,v,turn,t] of around(66,49,44))k.at(u,0,v,turn,()=>k.box(0,2,6,15+(sin(t)>0?6:3.4)+k.random()*2.5,.9,13,k.random()<.5?brick:ruin))
   for(const [u,v,turn] of around(42.6,25.4,36))k.at(u,0,v,turn,()=>k.box(0,0,0,5.3,6,.7,k.random()<.4?white:brick))
   for(let i=-4;i<=4;i++){const l=2*Math.sqrt(1-(i*4.6/24)**2)*36;k.box(-7,i*4.6,.1,1.5+k.random()*.7,l*.72,.9,ruin)}
   for(let i=0;i<14;i++)k.box(-32+i*4,(i%2?1:-1)*(6+k.random()*8),.1,1.3+k.random(),.7,8,ruin)
   k.box(31,0,1.9,2.1,14,34,'decking #a98d68')
   // The white seats of the senators that were set up again in the 1930s.
   k.at(40.5,0,16,57,()=>{for(let i=0;i<5;i++)k.box(0,-1+i*1,4,5+i*.55,9,1,white)})
   // Steps of travertine around the foot, and the posts of the boundary.
   for(const [u,v,turn,t] of around(A+1.6,B+1.6,56))if(t<PI)k.at(u,0,v,turn,()=>{k.box(0,-1.4,0,.45,10,3.6,old);k.box(0,-.6,0,.22,10,3.2,white)})
   for(const i of [3,5,7,9,11])k.at(A*cos(.22*i)+8*cos(.22*i),0,B*sin(.22*i)+8*sin(.22*i),0,()=>k.box(0,0,0,1.7,.65,.65,old))
   k.close(-52,1.7,66,()=>{for(const [u,v,turn,t] of outer)if(t>1.7&&t<2.6)k.at(u,0,v,turn,()=>{for(let i=1;i<9;i++)for(const s of [-1,1])k.box(s*bay/2,.012,.5+i*.62,.53+i*.62,bay-4.25,.03,old)
     for(let i=0;i<5;i++)k.beam([2.35*cos(PI*(i+.5)/5)-.35*cos(PI*(i+.5)/5),5.5+2*sin(PI*(i+.5)/5),.02],[3*cos(PI*(i+.5)/5),5.5+2.9*sin(PI*(i+.5)/5),.02],.04,old,.03)})})
 }
}
