// Himeji Castle, the White Heron: the great keep with five roofs on a curved base of stone,
// and two of its three small keeps, joined to it by corridors.
const plaster='plaster-smooth #ece9e0',shade='plaster-smooth #d9d5ca',stone='granite-grey #a39c8d|978f80|aea797|8c8576',tile='kawara #7d8285',rib='kawara #a3a7a7',ridge='kawara #5f6467',dark='timber-frame #3a322b',gold='gold #b48f45'
const {sin,cos,PI,max}=Math
export default {
 id:'himeji-castle',name:'Himeji Castle',words:'himeji jo white heron castle shirasagi egret tenshu keep japan',city:'Himeji',country:'Japan',
 at:[34.839331,134.69402],heading:185.4,year:1609,foot:{p:[[-17.5,15],[17.5,15],[35,15],[35,-34],[-17.5,-34]]},sea:46,
 source:'City of Himeji and UNESCO 661 (keep 31.5 m on a stone base of 14.85 m, 46.35 m together)',
 dims:[{what:'height with the stone base',m:46.35,along:'y'},{what:'height of the stone base',m:14.85,along:'y',from:0,to:14.86}],
 view:{eye:[-31,1.7,64],look:[4,23,0],lens:32,hour:9.5,near:[0,1.7,19]},
 build(k){
   const near=k.level>0
   // A base whose edge curves like a fan: courses of rough blocks.
   const base=(u,v,w,l,h,batter)=>{
     const main=w>25,n=near?main?10:6:2
     for(let i=0;i<n;i++){const t=(i+.5)/n,o=batter*(1-t)**1.7;k.box(u,v,h*i/n,h*(i+1)/n,w+2*o,l+2*o,near?stone:stone.split('|')[0])}
     if(near)k.at(u,0,v,0,()=>{for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=q%2?w:l;for(let i=0;i<n;i++){const o=batter*(1-(i+.5)/n)**1.7;for(let j=0;j<(main?3:1);j++)k.box((k.random()-.5)*(a+o),b/2+o-.35,h*i/n+.06,h*(i+1)/n-.06,1.4+1.8*k.random(),.9,stone)
       // Long and short stones take turns at the corners.
       if(main||i%2)k.box(a/2+o-(i%2?1.5:.9),b/2+o-(i%2?.9:1.5)+.02,h*i/n+.04,h*(i+1)/n-.04,i%2?3.1:1.9,i%2?1.9:3.1,'granite-grey #b3ab9b')}})})
   }
   // A roof that runs around a storey: it hangs, and its corners rise.
   const skirt=(w,l,y,W,L,Y,lift=.55)=>{
     const ring=t=>{const a=(W+(w-W)*(1-t))/2,b=(L+(l-L)*(1-t))/2,h=y+(Y-y)*(.62*t+.38*t*t),c=lift*(1-t)**2;return [[a,h+c,b],[a*.62,h,b],[-a*.62,h,b],[-a,h+c,b],[-a,h,b*.55],[-a,h,-b*.55],[-a,h+c,-b],[-a*.62,h,-b],[a*.62,h,-b],[a,h+c,-b],[a,h,-b*.55],[a,h,b*.55]]}
     if(!near){k.box(0,0,y-.1,y+(Y-y)*.4,w,l,tile);k.box(0,0,y+(Y-y)*.4,Y,(w+W)/2,(l+L)/2,tile);return}
     k.loft([ring(0),ring(.5),ring(1)],tile)
     const under=ring(0).map(([a,b,c])=>[a,b-.38,c]);k.loft([under,ring(0)],shade);k.loft([under,ring(1).map(([a,,c])=>[a,y-.25,c])],plaster)
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
       const a=q%2?l:w,A=q%2?L:W,b=(q%2?w:l)/2,B=(q%2?W:L)/2,n=Math.round(a/3.8)
       for(let i=1;i<n;i++){const u=(i/n-.5)*a,e=lift*max(0,(Math.abs(u)/(a/2)-.62)/.38),U=u*A/a;k.bar([u,y+e+.04,b],[U,Y+.02,B],.085,rib)}
       k.bar([a/2,y+lift+.08,b],[A/2,Y+.1,B],.2,ridge);k.ball(a/2,y+lift+.15,b,.26,.3,.26,ridge)
     })
   }
   // A gable that stands on a roof, looking ahead. curve: the gentle one of the Chinese kind.
   const dormer=(u,v,y,w,h,deep,{turn=0,curve=false}={})=>k.at(u,y,v,turn,()=>{
     if(curve){const m=8,p=i=>{const x=i/m*2-1;return [x*w/2,h*(.5+.5*cos(x*PI))]};for(let i=0;i<m;i++){const [a,b]=p(i),[c,d]=p(i+1);k.quad([a,b,.6],[c,d,.6],[c,d,-deep],[a,b,-deep],tile);k.quad([a,b-.4,.55],[c,d-.4,.55],[c,d,.55],[a,b,.55],plaster);k.tri([a,b-.4,.3],[c,d-.4,.3],[0,-.4,.3],shade)}k.ball(0,h+.1,.6,.3,.35,.25,ridge);return}
     for(const s of [-1,1]){k.quad([0,h,.8],[s*w/2,-.1,.8],[s*w/2,-.1,-deep*.35],[0,h,-deep],tile);if(near){k.beam([s*w/2,-.25,.75],[0,h-.12,.75],.5,plaster,.2);k.bar([s*w/2,-.02,.85],[0,h+.08,.85],.13,rib)}}
     k.tri([0,h-.3,.3],[w/2-.5,-.2,.3],[.5-w/2,-.2,.3],near?shade:plaster);if(near){k.bar([0,h+.1,.9],[0,h+.1,-deep],.2,ridge);k.box(0,.62,h-1.2,h-.45,.5,.12,gold);for(let i=0;i<3;i++)k.box((i-1)*w*.13,.34,h*.12,h*.36,.12,.08,dark)}
   })
   // Windows with bars of plaster, in pairs along a wall.
   const lights=(n,a,b,y,h,w)=>{for(let i=0;i<n;i++){const u=(i-(n-1)/2)*a/n;k.box(u,b+.02,y,y+h,w,.12,dark);for(let j=0;j<2;j++)k.box(u+(j-.5)*w*.36,b+.09,y,y+h,w*.15,.08,plaster)}}
   const storey=(w,l,y,Y,n,m,h=1.3)=>{k.box(0,0,y,Y,w,l,plaster);if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=(q%2?w:l)/2;k.box(0,b+.04,y,y+.35,a+.1,.14,shade);lights(q%2?m:n,a*.94,b,y+(Y-y)*.36,h,1.15)})}
   // The topmost roof: hipped below, with a gable at each end of its ridge and two dolphins on it.
   const crown=(w,l,y,h,over=1.7)=>{
     const W=w+2*over,L=l+2*over,m=y+h*.42,a=W*.36,b=L*.27
     skirt(W,L,y,2*a,2*b,m,.6)
     for(const s of [-1,1]){k.quad([a+.5,m,s*b],[-a-.5,m,s*b],[-a-.5,y+h,0],[a+.5,y+h,0],tile);if(near)for(let i=0;i<13;i++){const u=(i-6)/6*a;if(i%3<1)k.bar([u,m+.05,s*b],[u,y+h+.02,0],.085,rib)}
       k.tri([s*a,m,b],[s*a,m,-b],[s*a,y+h-.1,0],plaster);if(near)for(const t of [-1,1])k.beam([s*(a+.35),m,t*b],[s*(a+.35),y+h-.1,0],.2,plaster,.4)}
     k.box(0,0,y+h-.15,y+h+.45,2*a+1.3,.5,near?ridge:tile)
     for(const s of [-1,1]){if(near){k.limb([s*(a+.3),y+h+.4,0],[s*(a+.05),y+h+1.2,0],.3,ridge,{top:.2});k.limb([s*(a+.05),y+h+1.2,0],[s*(a+.4),y+h+1.85,0],.2,ridge,{top:.05})}else k.box(s*(a+.2),0,y+h,y+h+1.7,.4,.3,tile)}
   }
   // ---- the great keep
   const B=14.85
   base(0,0,25.6,19.6,B,3.6)
   storey(25.4,19.4,B,19.2,6,5);skirt(29.4,23.4,18.9,24.4,18.4,20.9)
   storey(24.2,18.2,20.4,24,6,5);skirt(28.2,22.2,23.7,20.6,14.8,26.3)
   storey(20.2,14.4,25.8,29.4,5,3);skirt(24,18.2,29.1,17,11.4,31.6)
   storey(16.8,11.2,31.2,34.6,4,3);skirt(20.2,14.6,34.3,13.9,9.4,36.4)
   storey(13.8,9.3,36,40.1,5,3,1.7);crown(13.8,9.3,39.9,4.75)
   // Gables on the south and the north, larger ones to the sides.
   for(const q of near?[0,180]:[0])k.at(0,0,0,q,()=>{
     dormer(0,11.4,19.9,9.6,2.6,3.2,{curve:near})
     for(const s of [-1,1])dormer(s*5.4,9.6,24.5,7.8,3.3,3.6)
     dormer(0,7.9,30,8,3.5,3.4);if(near)dormer(0,6.6,35,6,1.5,2.4,{curve:true})
   })
   for(const s of [-1,1])k.at(0,0,0,90*s,()=>{dormer(0,12.4,24.2,15,6.6,4);if(near){dormer(0,10.6,29.9,6,2.5,3);dormer(0,9.2,34.9,4.6,1.4,2.2,{curve:true})}})
   // ---- the small keeps to the north and the west, and the corridors between them
   const small=(u,v,w,l,b,turn)=>k.at(u,0,v,0,()=>{
     base(0,0,w,l,b,1.8)
     storey(w,l,b,b+6.4,3,3);skirt(w+3,l+3,b+6.2,w-1.6,l-1.6,b+8,.45)
     storey(w-1.8,l-1.8,b+7.7,b+11,3,3,1.6);k.at(0,0,0,turn,()=>crown(turn?l-1.8:w-1.8,turn?w-1.8:l-1.8,b+10.8,3.6,1.5))
   })
   small(27,2,9.6,10.4,11,0);small(27.5,-24,10.4,10,11,90);if(near)small(-6,-26,9,8.4,11,0)
   const way=(u,v,w,l,b)=>{k.box(u,v,0,b,w+1,l+1,near?stone:stone.split('|')[0]);k.at(u,0,v,0,()=>{storey(w,l,b,b+5.4,l>w?1:3,l>w?3:1);skirt(w+2.4,l+2.4,b+5.2,w>l?w:.3,w>l?.3:l,b+7.6,.3)})}
   way(18,2,9,6.4,11);way(27.3,-11,6.4,16,11);if(near){way(10,-25.5,22,6,11);way(-6,-15.5,6,12,11)}
   if(near)k.at(0,0,0,0,()=>k.close(0,4,14,()=>{for(let i=0;i<50;i++){const y=12*k.random(),o=3.6*(1-y/B)**1.7;k.ball((k.random()-.5)*27,y,9.8+o+.05,.3+.5*k.random(),.2+.3*k.random(),.22,stone)}},24))
 }
}
