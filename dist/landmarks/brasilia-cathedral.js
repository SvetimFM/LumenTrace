// The Cathedral of Brasilia: sixteen white pillars lean together from a ring in the water,
// touch, and open again like hands, with blue glass between them. The hall lies below ground.
const white='concrete-cast #f1f1ee',soft='concrete-cast #e2e3e0',shade='concrete-cast #bfc3c4',rim='concrete-cast #cfd0cc',water='enamel #4f7f92',floor='concrete-cast #b9b6ad'
const glass='glass-tinted #2f6c9c|3b80ad|28598a|5a9cbd|3f86a6|7db4c4',dim='glass-tinted #33739f',dark='glass-tinted #232c33',lead='steel-painted #dfe4e4',bell='bronze #6f5a36',figure='bronze #5b5140'
const {sin,cos,PI,min}=Math,rad=PI/180
// The outer edge of a pillar: [height, distance from the middle, width, depth inwards]
const line=[[0,30,.55,.7],[2.2,25.6,.95,1.15],[5,21.2,1.35,1.6],[8.5,16.9,1.75,2],[12.5,13.1,2.1,2.2],[16.5,10.2,2.35,2.2],[20.5,8.3,2.4,2],[24,7.75,2.1,1.7],[27.5,8.3,1.5,1.25],[30.5,9.4,.85,.75],[33,10.5,.2,.2]]
const at=y=>{let i=1;while(i<line.length-1&&line[i][0]<y)i++;const a=line[i-1],b=line[i],t=min(1,(y-a[0])/(b[0]-a[0]));return a.map((v,j)=>v+(b[j]-v)*t)}
export default {
 id:'brasilia-cathedral',name:'Cathedral of Brasilia',words:'brasilia cathedral catedral metropolitana nossa senhora aparecida niemeyer crown brazil brasil',city:'Brasilia',country:'Brazil',
 at:[-15.798345,-47.875547],heading:17.6,year:1970,foot:{r:38},sea:1100,
 source:'Wikipedia, Cathedral of Brasilia (42 m high; in Portuguese: ring on the ground of 60 m, bell tower of 20 m, pool 40 cm deep); OpenStreetMap (place, direction of the pillars, pool, bell tower, baptistery); height of the pillars without the cross estimated from pictures',
 dims:[{what:'height with the cross',m:42,along:'y',in:{u:[-20,20],v:[-20,20]}},{what:'width of the ring of pillars on the ground',m:60,along:'u',from:.5,to:.7,in:{u:[-32,32],v:[-32,32]}},{what:'height of the bell tower',m:20,along:'y',in:{u:[-46,-31],v:[36,52]}}],
 view:{eye:[30,2,92],look:[0,16,0],lens:28,hour:9.5,near:[-9,1.7,60]},
 build(k){
   const near=k.level>0,n=16
   // ---- the pool, and the ring the pillars stand on
   k.cyl(0,0,0,.4,37.6,water);k.cyl(0,0,0,.52,30.4,near?shade:dim,{top:29.6});
   if(near)k.ring(24,37.5,()=>k.box(0,0,0,.55,10,.5,rim,{}))
   // ---- glass between the pillars, a net of thin bars before it
   const ys=near?[.4,2.2,5,8.5,12.5,16.5,20.5,24]:[.4,3.5,9,16,24]
   if(!near){for(let i=1;i<ys.length;i++)k.cyl(0,0,ys[i-1],ys[i],at(ys[i-1])[1]-1.1,dim,{top:at(ys[i])[1]-.9})}
   else k.ring(n,0,()=>{
     const p=(y,t)=>{const r=at(y)[1]-.75,a=t*11.25*rad;return [r*sin(a),y,r*cos(a)]}
     for(let i=1;i<ys.length;i++){for(let j=-1;j<1;j++)k.quad(p(ys[i-1],j),p(ys[i-1],j+1),p(ys[i],j+1),p(ys[i],j),glass);if(i<6)k.bar(p(ys[i],-.95),p(ys[i],.95),.05,lead)}
     for(const t of [-.5,0,.5])for(let i=1;i<(t?4:6);i++)k.bar(p(ys[i-1],t),p(ys[i],t),.045,lead)
   })
   // ---- the dark band of windows and the plate that closes the crown
   k.cyl(0,0,23.8,27,7.1,dark,{top:7.4});k.cyl(0,0,27,27.6,7.7,white)
   // ---- pillars: a blunt edge outside, wide in the middle, sharp at both ends
   k.ring(n,0,()=>{
     if(!near){for(const [a,b] of [[0,2],[2,4],[4,7],[7,10]]){const p=line[a],q=line[b];k.limb([0,p[0],p[1]-.4],[0,q[0],q[1]-.4],a?a>4?1:1.1:.7,white,{top:b>9?.12:1.05})}return}
     k.loft(line.map(([y,r,w,d])=>[[-w/2,y+.0,r-d*.35],[0,y,r],[w/2,y,r-d*.35],[w*.22,y-.35*(y>1),r-d],[-w*.22,y-.35*(y>1),r-d]]),white)
   },{from:11.25})
   // ---- the cross, given by the Pope, on a thin mast
   k.limb([0,27.5,0],[0,42,0],near?.2:.32,lead,{top:.12});k.box(0,0,39.1,39.45,6.4,.3,lead)
   if(near)for(let i=0;i<4;i++){const a=(22.5+45*i)*rad;k.bar([-1.7*cos(a),39.3-1.7*sin(a),0],[1.7*cos(a),39.3+1.7*sin(a),0],.06,lead)}
   // ---- the bell tower: four bells hang between the arms of a fork
   k.at(-38.3,0,43.9,0,()=>{
     k.box(0,0,0,.5,5,3,rim);k.cyl(0,0,.4,11,.5,white,{top:.9});k.box(0,0,10.6,11.8,11.6,1.1,white);k.box(0,0,16.6,17,11,.5,white)
     for(let i=0;i<5;i++){const u=(i-2)*2.7;if(near||i%4===0||i===2)k.cone(u,0,11.6,20,.55,white)}
     if(near)for(let i=0;i<4;i++){const u=(i-1.5)*2.7;k.cyl(u,0,13.4,15.4,1,bell,{top:.55});k.cyl(u,0,13.2,13.5,1.1,bell);k.dome(u,0,15.4,.55,.35,bell);k.bar([u,15.6,0],[u,16.7,0],.09,bell)}
   })
   // ---- the baptistery, half an egg above the paving
   k.at(48,0,40.4,0,()=>{k.dome(0,0,0,6.2,3.6,white);k.cyl(0,0,0,.25,10.3,floor)})
   if(!near)return
   // ---- the way down into the hall between two dark walls, and the four evangelists before it
   k.box(0,42.5,.02,.12,4.4,16,'concrete-cast #55585a');for(const s of [-1,1])k.box(s*2.5,42,0,.95,.35,17,soft);k.box(0,34,.4,1.05,5.6,6.5,white)
   for(const [u,v,t] of [[7.5,46,-90],[7.5,52,-90],[7.5,58,-90],[-7.5,52,90]])k.at(u,0,v,t,()=>{
     k.box(0,0,0,.3,1.3,1.3,rim);k.cyl(0,0,.3,2.3,.42,figure,{top:.3,deep:.75});k.cyl(0,0,2.2,2.95,.3,figure,{top:.42,deep:.6});k.ball(0,3.28,.03,.17,.24,.2,figure)
     for(const s of [-1,1])k.path([[s*.4,2.85,0],[s*.52,2.35,.12],[s*.2,2.15,.42]],.09,figure);k.box(.05,.45,2,2.5,.2,.09,figure)
   })
 }
}
