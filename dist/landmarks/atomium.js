// The Atomium. A crystal of iron, 165 thousand million times enlarged, that stands on one
// corner: nine balls of 18 m, the twelve edges of a cube and its four long diagonals.
const steel='stainless-steel #c9ced1',tube='stainless-steel #bcc2c5',seam='stainless-steel #8f979b',glass='glass-tinted #343d44',leg='steel-painted #a7acae',base='concrete-cast #b5b2aa'
const R=9,low=11,top=93,d=top-low
// The corners of a cube on its point: the lower three at a third, the upper three at two thirds.
const wide=d*Math.SQRT2/3,ring=(y,a0)=>[0,1,2].map(i=>{const a=(a0+120*i)*Math.PI/180;return [wide*Math.sin(a),y,wide*Math.cos(a)]})
const A=[0,low,0],B=ring(low+d/3,0),C=ring(low+d*2/3,60),D=[0,top,0],M=[0,(low+top)/2,0]
export default {
 id:'atomium',name:'Atomium',words:'atomium brussels expo 58 heysel iron crystal',city:'Brussels',country:'Belgium',
 at:[50.894921,4.341377],heading:152,year:1958,foot:{r:41},spare:16,sea:60,
 source:'Atomium asbl, technical data (102 m high, nine spheres of 18 m, tubes of 3 m along the edges and 3.3 m along the diagonals)',
 dims:[{what:'height',m:102,along:'y'},{what:'diameter of the upper sphere',m:18,along:'u',from:90,to:102.1}],
 view:{eye:[30,1.7,165],look:[0,47,0],lens:28,hour:17,near:[0,1.7,16]},
 build(k){
   const near=k.level>0,balls=[A,...B,...C,D,M]
   const edges=[...B.map(b=>[A,b]),...C.map(c=>[D,c]),...B.flatMap((b,i)=>[[b,C[i]],[b,C[(i+2)%3]]])]
   for(const [a,b] of edges)k.bar(a,b,1.5,tube)
   // The diagonals meet in the middle ball. One of them is upright, with the lift in it.
   for(const p of [A,D,...B,...C])k.bar(p,M,1.65,tube)
   for(const [x,y,z] of balls){
     k.ball(x,y,z,R,R,R,steel);if(!near)continue
     k.at(x,0,z,0,()=>{
       // 48 curved triangles cover a ball: their seams are great circles.
       for(const a of [0,45,90,135])k.disc(0,y,0,R+.035,.09,seam,{turn:a,hole:.985})
       for(const [h,w] of [[0,1],[.38,.925],[-.38,.925],[.71,.704],[-.71,.704]])k.cyl(0,0,y+R*h-.045,y+R*h+.045,R*w+.04,seam,{hole:.98})
       // Round windows in two rows, larger in the ball of the view.
       if(y>low+1&&y!==M[1])k.ring(y===top?24:12,0,i=>{const q=y===top?.12:.2;k.disc(0,y+R*Math.sin(q),R*Math.cos(q)-.02,y===top?.95:.62,.16,glass);k.disc(0,y+R*Math.sin(q),R*Math.cos(q)-.02,y===top?1.1:.74,.12,seam,{hole:.84})})
       if(y===top){k.cyl(0,0,y+R-.3,y+R,1.6,seam)}
     })
   }
   if(near)for(const [a,b] of [...edges,...[...B,...C].map(p=>[p,M])])for(let i=1;i<8;i++){const t=.2+.6*i/8,p=a.map((v,j)=>v+(b[j]-v)*t),q=a.map((v,j)=>v+(b[j]-v)*(t+.003));k.bar(p,q,1.6,seam)}
   // Three pairs of legs hold the lower balls, with stairs for flight in them.
   for(const [i,b] of B.entries())k.at(0,0,0,120*i,()=>{
     const v=wide+1.5;for(const s of [-1,1]){k.beam([s*7.4,0,v+4],[s*1.6,b[1]-7.5,v-1],near?1.05:1.5,leg,1.6);if(near)k.beam([s*7.4,0,v-7],[s*1.6,b[1]-7.5,v-1.4],.6,leg,.8)}
     k.box(0,v+4,-.3,.5,19,5,base);if(!near)return
     const h=b[1]-8;for(let j=1;j<5;j++){const t=j/5,w=7.4-5.8*t;k.beam([-w,h*t,v+4-5*t],[w,h*t,v+4-5*t],.5,leg,.5)}
     k.beam([-7.4,.6,v+4],[4.8,h*.4,v+2],.4,leg,.4);k.beam([7.4,.6,v+4],[-4.8,h*.4,v+2],.4,leg,.4)
   })
   // The pavilion around the lowest ball.
   k.cyl(0,0,0,4,12.8,near?glass:leg);k.cyl(0,0,4,4.9,14.8,leg);if(!near)return
   k.cyl(0,0,4.9,5.3,13.8,'roof-membrane #a7a8a5');k.ring(26,12.9,()=>k.box(0,0,0,4,.14,.24,tube));k.cyl(0,0,0,.22,16.4,base);k.box(0,13.6,0,2.9,4,1.6,'glass-clear');k.box(0,14.6,2.9,3.3,5.6,3,leg)
 }
}
