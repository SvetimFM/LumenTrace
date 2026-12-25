// The Angel of Independence: a golden Victory with a wreath on a column of 36 metres, between
// four obelisks on a hill of steps in the middle of the Paseo de la Reforma.
const stone='limestone #c9bfae|c1b6a4|d0c7b7',plain='limestone #c9bfae',light='marble-white #e6e2d8',shade='limestone #a89d8b',steps='granite-grey #bdb4a6|b5ac9e',gold='gold #e0ac3a',deep='gold #c4902a',bronze='bronze #54503f',dark='bronze #3c3a30'
const {sin,cos,PI}=Math,rad=PI/180
export default {
 id:'angel-of-independence',name:'Angel of Independence',words:'angel independence angel de la independencia el angel monumento paseo de la reforma mexico city victory column',city:'Mexico City',country:'Mexico',
 at:[19.4270032,-99.1676682],heading:63.5,year:1910,foot:{r:18},sea:2235,
 source:'Wikipedia, Angel of Independence (column 36 m, angel 6.7 m, in Spanish: 45 m with the Victory, above steps of 4.5 m); OpenStreetMap (place, steps 34 m across); the side with the main inscription looks along the avenue to the old town, the angel is assumed to look there too; the pedestal and the obelisks are estimated from pictures',
 dims:[{what:'height with the steps below it',m:49.5,along:'y'},{what:'height of the angel, wings and wreath included',m:6.7,along:'y',from:42.8,in:{u:[-4,4],v:[-4,4],y:[43,50]}},{what:'width of the steps',m:34,along:'u',from:0,to:.15}],
 view:{eye:[14,1.7,58],look:[0,22,0],lens:28,hour:16,near:[7,3,26]},
 build(k){
   const near=k.level>0
   // ---- the hill of steps
   const m=near?14:4;for(let i=0;i<m;i++)k.cyl(0,0,i*4.5/m,(i+1)*4.5/m,17-i*7.2/m,near?steps:'granite-grey #b9b0a2')
   // ---- obelisks at the corners
   for(const a of [45,135,225,315])k.at(12.6*sin(a*rad),0,12.6*cos(a*rad),a,()=>{
     if(!near){k.box(0,0,0,5.2,2.4,2.4,plain);k.cyl(0,0,5.2,11.4,.95,light,{top:.42});return}
     k.box(0,0,0,2.6,3,3,stone);k.box(0,0,2.6,2.95,3.3,3.3,light);k.box(0,0,2.95,4.9,2.3,2.3,stone);k.box(0,0,4.9,5.25,2.7,2.7,light)
     for(let i=0;i<4;i++)k.at(0,0,0,i*90,()=>{const w=[.78,.36],y=[5.25,11.1];k.quad([-w[0],y[0],w[0]],[w[0],y[0],w[0]],[w[1],y[1],w[1]],[-w[1],y[1],w[1]],light);k.tri([-w[1],y[1],w[1]],[w[1],y[1],w[1]],[0,11.9,0],light);k.ball(0,5.75,.86,.42,.36,.18,bronze);k.box(0,1.16,3.3,4.5,1.3,.08,shade)})
   })
   // ---- the pedestal: a square block with seated women of bronze at its corners
   if(!near){k.box(0,0,4.5,10.4,7.4,7.4,plain);k.box(0,0,10.4,13.6,4.6,4.6,light);for(const a of [45,135,225,315])k.at(5.1*sin(a*rad),6.4,5.1*cos(a*rad),a,()=>k.ball(0,1.2,0,.9,1.6,1,bronze))}
   else{
     k.box(0,0,4.5,5.4,9.6,9.6,stone);k.box(0,0,5.4,6,8.6,8.6,light);k.box(0,0,6,10,6.4,6.4,stone);k.box(0,0,10,10.35,7,7,light);k.box(0,0,10.35,10.8,7.6,7.6,light);k.box(0,0,10.8,11.3,6,6,stone)
     for(let i=0;i<4;i++)k.at(0,0,0,i*90,()=>{
       k.box(0,3.24,6.7,9.4,3.6,.1,shade);k.box(0,3.3,6.95,9.15,3.1,.1,i?light:bronze);for(const s of [-1,1]){k.box(s*2.75,3.25,6.1,9.9,.6,.22,light);k.box(s*2.75,3.3,9.3,9.9,.8,.35,light)}
       k.path([[-1.7,10.8,3.4],[-1,11.35,3.5],[0,11.5,3.55],[1,11.35,3.5],[1.7,10.8,3.4]],.16,light)
       // Heroes of white marble stand above the cornice.
       k.at(i?0:0,11.2,2.75,0,()=>{const h=i?2.3:3;k.cyl(0,0,0,h*.62,.42,light,{top:.3});k.ball(0,h*.7,0,.4,h*.15,.28,light);k.ball(0,h*.92,0,.19,.24,.2,light);k.limb([.35,h*.76,0],[.62,h*(i?.5:1.12),.3],.11,light);k.limb([-.35,h*.76,0],[-.5,h*.48,.28],.11,light)})
     })
     // Peace, Law, Justice and War.
     for(const a of [45,135,225,315])k.at(5.7*sin(a*rad),5.4,5.7*cos(a*rad),a,()=>{
       k.box(0,-.2,0,1.5,1.5,1.4,stone);for(const s of [-1,1]){k.limb([s*.34,1.7,-.2],[s*.4,1.65,.75],.36,bronze,{top:.32});k.limb([s*.4,1.65,.75],[s*.42,.2,.95],.33,bronze,{top:.4});k.limb([s*.5,2.95,-.15],[s*.85,2.2,.15],.15,bronze);k.limb([s*.85,2.2,.15],[s*.6,1.9,.75],.13,bronze)}
       k.cyl(0,-.15,1.5,2.4,.42,bronze,{top:.38});k.cyl(0,-.15,2.4,3.1,.4,bronze,{top:.52,deep:.6});k.ball(0,3.5,-.08,.24,.32,.27,dark);k.limb([.75,1.6,.8],[.95,3.9,.85],.06,dark)
     })
     // The lion led by a child on the front, laurel in his hand.
     k.at(0,5.4,5.9,0,()=>{k.box(0,0,0,.7,3.6,1.9,stone);k.ball(-.15,1.6,0,1.15,.5,.5,dark);k.ball(-1.15,1.95,.05,.55,.62,.55,dark);k.ball(-1.6,1.9,.1,.3,.28,.3,bronze);for(const u of [-.95,-.6,.5,.85])k.limb([u,1.5,.2],[u-.1,.7,.25],.15,dark);k.path([[.95,1.7,0],[1.4,1.4,.1],[1.5,.95,.15]],.07,dark);k.cyl(.35,.6,.7,1.9,.2,bronze,{top:.17});k.ball(.35,2.15,.6,.17,.2,.18,bronze)})
   }
   // ---- the column with garlands, rings and names, and its wide capital with four eagles
   k.cyl(0,0,near?11.3:13.6,near?12.1:14.4,2.6,light,{top:2.2})
   if(!near){k.cyl(0,0,14.4,38.6,1.55,plain,{top:1.35});k.cyl(0,0,38.6,41,1.5,shade,{top:2.3});k.cyl(0,0,41,43,1.5,plain,{top:1})}
   else{
     k.cyl(0,0,12,13.4,2.25,stone,{top:1.95});k.cyl(0,0,13.4,13.9,2.1,light,{top:1.75});k.cyl(0,0,13.9,38.4,1.5,stone,{top:1.32})
     const r=y=>1.5-.18*(y-13.9)/24.5
     for(const [y,h] of [[17.6,.6],[18.6,.35],[23.4,.4],[29,.4],[34.4,.4],[37.7,.6]])k.cyl(0,0,y,y+h,r(y)+.16,light)
     for(const [a,b] of [[14,17.6],[19,23.4],[23.8,29],[29.4,34.4],[34.8,37.7]])k.ring(16,0,()=>{k.limb([0,a,r(a)],[0,b,r(b)],.12,light)})
     for(const y of [17,22.6,28.2,33.6])k.ring(6,r(y)+.12,()=>k.path([[-.78,y,-.24],[0,y-.75,.1],[.78,y,-.24]],.12,shade))
     k.cyl(0,0,38.3,39,1.45,light,{top:1.6});k.cyl(0,0,39,40.5,1.4,shade,{top:2});k.ring(12,1.75,()=>{k.limb([0,38.9,-.2],[0,40.2,.25],.24,stone,{top:.16});k.ball(0,40.25,.28,.24,.2,.2,light)})
     k.box(0,0,40.5,41.1,4,4,stone);for(let i=0;i<4;i++)k.at(0,0,0,i*90,()=>{k.ball(0,40.1,2,.34,.55,.3,dark);k.ball(0,40.75,2.12,.18,.2,.2,dark);for(const s of [-1,1]){k.tri([s*.2,40.6,2.05],[s*1.2,40.85,1.95],[s*.35,39.6,2.05],dark);k.ball(s*1.75,40.15,1.75,.35,.4,.35,light)}})
     k.balustrade([-1.85,1.85],[1.85,1.85],41.1,light,{high:.7,every:.5});k.balustrade([1.85,1.85],[1.85,-1.85],41.1,light,{high:.7,every:.5});k.balustrade([1.85,-1.85],[-1.85,-1.85],41.1,light,{high:.7,every:.5});k.balustrade([-1.85,-1.85],[-1.85,1.85],41.1,light,{high:.7,every:.5})
     k.cyl(0,0,41.1,42.3,1.05,stone,{top:.85});k.cyl(0,0,42.3,42.8,.95,light,{top:.7})
   }
   // ---- the Victory: on one foot, a wreath held out over the heroes, a broken chain in the other hand
   k.at(0,42.8,0,0,()=>{
     if(!near){k.cyl(0,0,0,3.4,.75,gold,{top:.42});k.cyl(0,0,3.3,4.9,.4,gold,{top:.5});k.ball(0,5.25,.05,.28,.36,.3,gold);for(const s of [-1,1]){k.tri([s*.2,4.6,-.3],[s*2.9,6.4,-1],[s*1,2.7,-.7],gold);k.tri([s*.2,4.6,-.3],[s*1.3,5.8,-.8],[s*2.9,6.4,-1],gold)}k.limb([-.4,4.6,.1],[-1,6.3,.7],.13,gold);k.disc(-1.05,6.35,.8,.35,.12,gold);k.limb([.4,4.6,.1],[1.2,3.7,.6],.13,gold);return}
     k.ball(0,.32,0,.5,.36,.5,deep);const q=(y,a,b,v,f=0)=>Array.from({length:14},(_,i)=>{const t=i*PI/7,g=1+f*(i%2?1:-1);return [a*g*sin(t),y,v+b*g*cos(t)]})
     k.loft([q(.75,.72,.95,-.3,.14),q(1.3,.62,.78,-.18,.13),q(2.1,.5,.58,-.05,.1),q(2.9,.45,.46,.02,.06),q(3.35,.36,.33,.04,.03)],'gold #d59f30|e6b445')
     k.cyl(0,.05,3.3,4.25,.31,gold,{top:.44,deep:.72});k.ball(0,4.3,.06,.5,.36,.31,gold);for(const s of [-1,1])k.ball(s*.19,4.22,.3,.17,.17,.14,gold);k.limb([0,4.5,.06],[0,4.85,.1],.13,gold);k.ball(0,5.08,.13,.22,.29,.25,gold);k.ball(0,5.18,-.08,.22,.24,.22,deep)
     k.limb([.16,1.2,.1],[.2,.6,.28],.15,gold,{top:.1});k.limb([-.2,1.3,-.5],[-.24,.75,-1.05],.14,gold,{top:.08});for(let i=0;i<4;i++)k.limb([-.4+.25*i,2.4,-.3],[-.6+.4*i,.7+.1*(i%2),-1.3-.15*(i%2)],.17,deep,{top:.06})
     // Right arm with the wreath forward and up, left arm low with the chain.
     k.path([[-.46,4.42,.05],[-.86,5.05,.45],[-1.05,5.85,.85]],.12,gold);k.at(-1.08,6.33,.92,0,()=>{for(let i=0;i<9;i++){const a=i*40*rad,b=(i+1)*40*rad;k.limb([.3*sin(a),.3*cos(a),0],[.3*sin(b),.3*cos(b),0],.075,deep)}})
     k.path([[.46,4.42,.05],[.95,3.85,.2],[1.25,3.55,.75]],.12,gold);for(let i=0;i<4;i++)k.ball(1.27,3.38-.2*i,.8,.07,.12,.05,deep)
     // Wings: a strong upper edge and two rows of feathers.
     for(const s of [-1,1]){
       const e=[[s*.18,4.35,-.25],[s*.8,5.15,-.7],[s*1.65,6,-1],[s*2.6,6.55,-1.15]];k.path(e,.15,gold)
       for(let i=0;i<11;i++){const t=i/10,a=t<.5?[e[0],e[1],t*2]:t<.75?[e[1],e[2],t*4-2]:[e[2],e[3],t*4-3],p=[0,1,2].map(j=>a[0][j]+(a[1][j]-a[0][j])*a[2]),l=1.35+1.15*sin(t*2.4),g=(8+62*t)*rad,d=[s*sin(g)*l,-cos(g)*l,-.12],w=.17;k.quad([p[0]-s*w,p[1],p[2]],[p[0]+s*w,p[1]+.1,p[2]],[p[0]+d[0]+s*.1,p[1]+d[1],p[2]+d[2]],[p[0]+d[0]-s*.12,p[1]+d[1]-.08,p[2]+d[2]],i%2?gold:deep);k.limb(p,[p[0]+d[0]*.55,p[1]+d[1]*.55,p[2]+.08],.13,i%2?deep:gold,{top:.06})}
     }
   })
 }
}
