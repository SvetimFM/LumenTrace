// The Great Sphinx, cut out of the living rock: hard and soft beds of limestone alternate in
// its body. Its feet and flanks are wrapped in blocks of repairs, old and new.
const rock=['limestone #c3a77b','limestone #b79a6d','limestone #cbb086','limestone #ad9066'],head='limestone #bda27a',shade='limestone #9d8159',block='limestone #cdb58d|c2a87f|d3bd98|b99f75',dark='limestone #3a2d20',stele='granite-red #7c5c4b'
const {sin,cos,abs,PI,sign}=Math
// Beds from the ground up: [height, how far the bed stands out].
const beds=[[0,.35],[1.4,.3],[2.4,-.15],[3.3,.25],[4.1,-.25],[4.9,.3],[5.6,-.35],[6.4,.2],[7,-.3],[7.8,.3],[8.5,-.25],[9,.15],[9.6,-.05]]
export default {
 id:'great-sphinx-of-giza',name:'Great Sphinx of Giza',words:'sphinx giza egypt khafre abu al hol lion',city:'Giza',country:'Egypt',
 at:[29.97528,31.137595],heading:90.3,year:-2500,foot:{w:20,l:75},sea:20,
 source:'M. Lehner, The ARCE Sphinx Project (73.5 m long, 20.2 m high, 19.1 m wide at the haunches)',
 dims:[{what:'height',m:20.2,along:'y'},{what:'length',m:73.5,along:'v'},{what:'width at the haunches',m:19.1,along:'u'}],
 view:{eye:[13,1.7,66],look:[-1,9,10],lens:40,hour:8.5,near:[3.5,1.7,42]},
 build(k){
   const near=k.level>0
   // The outline of the body at a height: chest ahead, flanks drawn in, rump behind.
   const ring=(y,out)=>{
     const t=y/11.4,top=Math.max(.05,1-t**3.2),n=near?26:8
     return Array.from({length:n},(_,i)=>{
       const a=2*PI*i/n,c=cos(a),s=sin(a),v=-8.5+28*sign(c)*abs(c)**.55*(.93+.07*top),waist=1-.17*sin(Math.max(0,Math.min(1,(v+22)/36))*PI)
       const w=6.9*waist*top**.42,u=w*sign(s)*abs(s)**.7,k1=near?1+out*.055+.03*sin(i*5.1+y*1.7):1
       return [u*k1,y+(v<-20?.7*t:v>9?.5*t:0),v+out*.35*c]
     })
   }
   if(near){for(let i=1;i<=beds.length;i++){const a=beds[i-1],b=beds[i]??[10.4,-1.4];k.loft([ring(a[0],a[1]),ring(b[0]-.05,a[1]-.12),ring(b[0],b[1])],rock[i%4],{cap:i===beds.length})}}
   else k.loft([ring(0,0),ring(9,0),ring(10.4,0)],rock[0],{cap:true})
   for(const s of [-1,1]){
     // Haunches, hind legs and hind paws.
     k.ball(s*5.9,4.2,-24.5,3.65,6.1,8.4,rock[0]);k.ball(s*6.3,2.4,-19,3,3.6,7,rock[2])
     // The front legs: 15 m of masonry with a round back.
     const u=s*5.3
     k.box(u,22.5,0,2.4,4.5,25,block)
     k.bar([u,2.4,10],[u,2.4,34.8],2.2,rock[2],{top:1.75})
     if(!near)continue
     for(let i=0;i<4;i++)k.box(u,23,.55*i,.55*(i+1),4.6-(i%2)*.14,26.2-i*.5,block)
     k.box(u,12.5,2.2,4.8,4.7,8,block)
     // Toes.
     for(let i=0;i<4;i++){const x=u+(i-1.5)*1.12;k.limb([x,1.15,33],[x,.85,35.7],.9,block,{top:.72});k.ball(x,.55,36.05,.5,.5,.7,block)}
     // The hind paw and the courses that wrap it.
     for(let i=0;i<5;i++)k.box(s*(7.1-.12*i),-19-.3*i,.6*i,.6*(i+1),4.7-.45*i,17.5-1.6*i,block)
     for(let i=0;i<4;i++)k.limb([s*7.1+(i-1.5)*.95,.8,-11.5],[s*7.1+(i-1.5)*.95,.6,-9.4],.7,block,{top:.55})
     // Repairs along the flank, in steps.
     for(let j=0;j<8;j++)for(let i=0;i<13;i++){if(k.random()<j*.1)continue;const v=-12.5+i*1.95+(j%2)*.9;k.box(s*(6.25-.02*j-.75*sin(Math.min(1,(v+22)/36)*PI)*.9+.1*k.random()),v,.45*j,.45*(j+1)-.03,1.5,1.88,block)}
   }
   if(near){
     // The tail lies around the right haunch.
     k.path([[3,1.2,-34],[7.6,1.1,-32.6],[9.1,1.5,-27],[9,2.6,-21.5],[8.6,3.4,-18.8]],.5,block)
     // The great boxes at the flanks, chapels of later times.
     k.box(-7.6,-4,0,4.1,2.4,3.4,block);k.box(7.5,2,0,2.6,2.3,3,block)
     // The Dream Stele of Thutmose IV between the paws, and the walls of its chapel.
     k.box(0,19.6,0,3.3,2.2,.7,stele);k.disc(0,3.3,19.6,1.1,.7,stele);k.box(0,20,.5,3,1.7,.05,dark)
     for(const s of [-1,1])k.box(s*1.9,21.4,0,1.7,.5,3.2,block);k.box(0,24,0,.35,3.4,7,block);k.box(0,28,0,.8,1.2,1.2,block)
   }
   // The chest and the neck, hollowed by the wind.
   const col=(near?[[3,5,4.3,14.2],[5,4.5,4,14.6],[6.2,4.75,4.1,14.6],[7.4,3.9,3.7,15],[8.4,4.2,3.8,15],[9.4,3.5,3.4,15.3],[10.4,3.45,3.3,15.5],[11.6,3.3,3,15]]:[[3,5,4.3,14.2],[11.6,3.3,3,15]])
   for(let i=1;i<col.length;i++){const [y,a,b,v]=col[i-1],[Y,A]=col[i];k.cyl(0,v,y,Y,a,rock[i%4],{top:A,deep:b/a})}
   // The nemes, the king's headcloth: flat on top, wrapped around the brow, and from there two
   // wings that flare out behind the ears to twice the width of the face, with straight lower edges.
   // [height, half width, how far it reaches behind and before v=15]
   const cloth=[[10.9,5.35,2.2,.5],[11.1,5.5,2.5,.75],[12.6,5.3,3,1],[14.2,4.95,3.4,1.15],[15.8,4.45,3.7,1.4],[16.7,4.05,3.8,2.7],[17.6,3.75,3.8,3.55],[18.7,3.3,3.5,3.35],[19.6,2.75,3,2.8],[20.05,2.1,2.2,2.1],[20.2,1.2,1.3,1.2]]
   const veil=([y,a,b,f],o,n=near?20:6)=>Array.from({length:n},(_,i)=>{const q=2*PI*(i+.5)/n,s=sin(q),c=cos(q);return [(a+o)*sign(s)*abs(s)**.62,y,15+(c>0?f:b)*sign(c)*abs(c)**.75]})
   const rows=[]
   if(near)cloth.forEach((c,i)=>{const d=cloth[i+1];rows.push(veil(c,0));if(d&&i>0&&i<5)for(const t of [.33,.66])rows.push(veil(c.map((v,j)=>v+(d[j]-v)*t),t<.5?-.09:.02))})
   else for(const i of [0,4,8,10])rows.push(veil(cloth[i],0))
   k.loft(rows,head,{cap:true});k.box(0,14.4,10.6,11.2,9.6,3.2,shade)
   // The face: a broad oval, chin and cheeks full, the nose struck off.
   k.ball(0,14.35,16.5,2.62,3.35,3,head);k.box(0,16.6,10.4,13,4.2,2.6,head)
   if(!near)return
   k.ball(0,12.15,17.7,1.75,1.15,1.75,head)
   for(const s of [-1,1]){
     // Cheek, the hollow of the eye under a straight brow, lids and pupil.
     k.ball(s*1.3,13.55,17.9,1.15,1.2,1.35,head);k.ball(s*1.16,15.05,19,.82,.4,.42,shade);k.ball(s*1.16,14.98,19.1,.6,.27,.42,head);k.ball(s*1.16,14.96,19.42,.24,.17,.12,dark)
     k.limb([s*.42,15.72,19.3],[s*2.05,15.62,18.4],.24,head,{top:.17});k.limb([s*.5,14.66,19.42],[s*1.75,14.72,18.85],.08,shade)
     // Large ears that stand out before the cloth.
     k.ball(s*2.95,14.6,16.75,.55,1.2,.42,head,{turn:s*35});k.ball(s*3.05,14.6,17,.3,.8,.26,shade,{turn:s*35})
     // The band over the brow, down to the temples.
     k.limb([0,16.75,18.72],[s*2.1,16.6,18.05],.27,head);k.limb([s*2.1,16.6,18.05],[s*3.3,16.2,16.5],.27,head)
     // The fold of the cheek beside the mouth.
     k.limb([s*.75,13.75,19.3],[s*1.15,12.85,19],.09,shade)
   }
   // What is left of the nose, its scar, and the lips, closed.
   k.limb([0,15.55,19.3],[0,14.5,19.6],.24,head,{top:.3});k.ball(0,13.95,19.3,.62,.5,.28,shade);k.ball(-.2,13.62,19.4,.4,.16,.2,dark)
   k.ball(0,13.02,19.12,1.05,.19,.4,head);k.ball(0,12.6,19.05,.86,.22,.42,head);k.limb([-1,12.83,19.18],[1,12.83,19.18],.06,dark);k.ball(0,12.15,19,.6,.2,.4,shade)
   k.box(0,18.95,16.9,17.8,.6,.6,shade)
   // Joints of the masonry at the paws, for whoever stands before them.
   for(const s of [-1,1])k.close(s*5.3,1,34,()=>{for(let j=0;j<4;j++)for(let i=0;i<22;i++)for(const t of [-1,1])k.box(s*5.3+t*2.29,11+i*1.12+(j%2)*.5,.55*j+.03,.55*j+.52,.06,.035,dark)},26)
 }
}
