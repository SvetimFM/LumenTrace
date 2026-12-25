// Kinkaku-ji, the Golden Pavilion: a white and wooden storey over the pond, two of gold leaf
// above it, thin roofs of shingles and a phoenix on the top.
const gold='gold #e0ae3c',leaf='gold #d0992c|dcaa3a',deep='gold #a87820',wood='painted-wood #5a3d2a',dark='painted-wood #3b2a20',white='plaster-smooth #efece2',roof='wood-shingle #6b5a49',edge='painted-wood #4b3a2d',stone='granite-grey #8d8a80|7d7b72|9b978b',shade='painted-wood #1d1713'
const {abs,max,PI,sin}=Math
export default {
 id:'kinkaku-ji',name:'Kinkaku-ji',words:'kinkakuji golden pavilion rokuon-ji kyoto zen temple phoenix gold',city:'Kyoto',country:'Japan',
 at:[35.039508,135.728456],heading:182.3,year:1955,foot:{p:[[12,7.5],[-8.6,7.5],[-8.6,-7.5],[12,-7.5]]},afloat:true,sea:95,
 source:'Rokuon-ji and Kyoto guides: 12.5 m to the ridge, first and second storeys 11.7 x 8.5 m, third 5.4 m square, phoenix 1.7 m; OpenStreetMap (place, heading, the deck to the west); the widths of the roofs are assumed',
 dims:[{what:'height from the stone base to the foot of the phoenix',m:12.5,along:'y',from:.75,to:13.25},{what:'height of the phoenix',m:1.7,along:'y',from:13.42},{what:'width of the second storey, as the first',m:11.7,along:'u',from:5.3,to:5.8},{what:'depth of the first storey',m:8.5,along:'v',from:1.2,to:2.2},{what:'width of the third storey',m:5.4,along:'u',from:9.7,to:10.3}],
 view:{eye:[-32,1.9,57],look:[2,6.2,0],lens:48,hour:16,near:[2,2,10]},
 build(k){
   const near=k.level>0
   // A roof as thin as a leaf: long eaves that hang a little, with corners that rise.
   const cover=(w,l,y,W,L,Y,lift)=>{
     const m=near?8:1,ring=(t,s=0)=>{const a=(W+(w-W)*(1-t))/2-s,b=(L+(l-L)*(1-t))/2-s,h=y+(Y-y)*(.55*t+.45*t*t),out=[]
       for(const [p,q] of [[[a,b],[-a,b]],[[-a,b],[-a,-b]],[[-a,-b],[a,-b]],[[a,-b],[a,b]]])for(let i=0;i<m;i++){const x=i/m,e=abs(2*x-1)**4*lift*(1-t)**2;out.push([p[0]+(q[0]-p[0])*x,h+(m>1?e:0),p[1]+(q[1]-p[1])*x])}
       return out}
     if(!near){k.loft([ring(0),ring(1)],roof);k.box(0,0,y-.16,y,w-.3,l-.3,edge);return}
     k.loft([ring(0),ring(.3),ring(.65),ring(1)],roof)
     const low=ring(0,.04).map(([a,b,c])=>[a,b-.17,c]);k.loft([low,ring(0)],edge)
     k.loft([low,ring(1).map(([a,,c])=>[a*1.02,y-.12,c*1.02])],y>8||w>12.5?leaf:wood)
     // Rafters below the eaves.
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=(q%2?w:l)/2,B=(q%2?W:L)/2,n=Math.round(a/.62)
       for(let i=0;i<=n;i++){const u=(i/n-.5)*(a-.5),e=lift*(2*abs(u)/a)**4;k.beam([u,y-.24+e,b-.12],[u*.97,y-.2,B-.1],.1,y>8||w>12.5?gold:wood,.12)}
       k.bar([a/2,y+lift+.03,b],[(q%2?L:W)/2,Y+.03,B],.09,edge,{top:.07})})
   }
   // A rail around a floor.
   const rail=(w,l,y,look,h=.78)=>{for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=(q%2?w:l)/2;if(!near){k.box(0,b,y+h*.3,y+h,a,.06,look);return}
     for(const [t,r] of [[h,.055],[h*.62,.035],[h*.2,.035]])k.bar([-a/2-(t===h?.22:0),y+t,b],[a/2+(t===h?.22:0),y+t,b],r,look)
     const n=Math.round(a/1.95);for(let i=0;i<=n;i++)k.box(-a/2+a*i/n,b,y,y+(i%n?h*.62:h+.12),.09,.09,look)})}
   // ---- the stones at the edge of the pond
   k.box(0,0,-.5,.75,12.9,9.7,near?'granite-grey #86847a':stone.split('|')[0])
   if(near){for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?9.7:12.9,b=(q%2?12.9:9.7)/2;for(let i=0;i<15;i++)k.ball((i/14-.5)*a+.3*k.random(),.12+.2*k.random(),b+.1,.4+.35*k.random(),.38+.25*k.random(),.35+.2*k.random(),stone)})}
   // ---- first storey: posts and beams of plain wood, white walls, open to the water
   const W=11.7,L=8.5
   k.box(0,0,.95,1.13,13.6,10.3,wood)
   if(near){for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?10.3:13.6,b=(q%2?13.6:10.3)/2;for(let i=0;i<=6;i++)k.box((i/6-.5)*(a-.4),b-.25,.3,.98,.15,.15,wood)})}
   k.box(0,-1.1,1.13,4,W-.1,L-2.3,near?white:'plaster-smooth #cfc8b9')
   k.box(0,1.2,3.42,4,W-.04,L-2.5,white);k.box(0,.09,1.13,3.4,W-1.6,L-2.6,shade)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?L:W,b=(q%2?W:L)/2,n=near?q%2?4:5:1
     for(let i=0;i<=n;i++)k.box((i/n-.5)*(a-.24),b-.12,1.13,4.05,.24,.24,wood)
     k.box(0,b-.1,3.28,3.44,a,.18,wood);if(near)k.box(0,b-.1,3.9,4.1,a,.2,wood)
     if(near&&q){k.box(0,b-.12,1.9,2.02,a,.14,wood);if(q===2)for(let i=0;i<5;i++)k.box((i-2)*a/5,b-.08,1.2,3.28,a/5-.5,.1,i%2?dark:white)}
     // Hanging shutters in the front, half open.
     if(near&&!q)for(let i=0;i<5;i++){const u=(i-2)*a/5;k.box(u,b-1.9,1.2,2.3,a/5-.3,.08,dark);for(let j=0;j<4;j++)k.box(u+(j-1.5)*.5,b-1.84,1.2,2.3,.04,.05,wood)}
   })
   // ---- second storey: gold, with a gallery all around
   k.box(0,0,4.1,4.34,13.5,10.3,near?gold:leaf);if(near){k.box(0,0,3.98,4.12,12.6,9.4,wood);rail(13.3,10.1,4.34,gold)}else k.box(0,0,4.5,5,13.3,10.1,leaf)
   k.box(0,-.3,4.34,6.95,W-.1,L-.7,leaf);if(near)k.box(0,L/2-.6,4.45,6.3,W*.58,.1,deep)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{if(!near&&q%2)return;const a=q%2?L:W,b=(q%2?W:L)/2,n=near?q%2?4:5:1
     for(let i=0;i<=n;i++)k.box((i/n-.5)*(a-.22),b-.11,4.34,6.95,.22,.22,gold)
     if(near){k.box(0,b-.1,6.2,6.34,a,.16,gold);k.box(0,b-.1,6.8,7,a,.2,gold);k.box(0,b-.1,5,5.1,a*(q?1:.001),.14,gold)
       // Doors of boards left and right, latticed ones in the middle.
       for(let i=0;i<n;i++){const u=(i-(n-1)/2)*a/n,m=!q&&i>0&&i<n-1;k.box(u,b-(m?.52:.26),4.4,6.2,a/n-.34,.08,m?deep:leaf);if(m)for(let j=0;j<5;j++)k.box(u+(j-2)*.36,b-.46,4.4,6.2,.05,.05,gold);else{k.box(u,b-.2,4.4,6.2,.08,.06,gold);k.box(u,b-.2,5.5,5.58,a/n-.34,.06,gold)}}}
   })
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?L:W,b=(q%2?W:L)/2,n=q%2?4:5;for(let i=0;i<=n;i++)k.box((i/n-.5)*(a-.2),b+.12,6.9,7.12,.5,.5,gold)})
   cover(16,12.8,7.2,6.9,6.6,8.55,.42)
   // ---- third storey: a small hall in the manner of a Zen temple, its windows like flames
   k.box(0,0,8.45,8.72,7.2,7.2,near?gold:leaf);if(near)rail(6.9,6.9,8.72,gold,.72)
   k.box(0,0,8.72,11.05,5.3,5.3,leaf)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     if(!near)return
     for(let i=0;i<4;i++)k.box((i/3-.5)*5.2,2.6,8.72,11,.2,.2,gold)
     k.box(0,2.6,10.42,10.54,5.4,.17,gold);k.box(0,2.6,10.85,11.1,5.4,.2,gold);k.box(0,2.6,8.72,8.85,5.4,.2,gold)
     // The panelled doors.
     k.box(0,2.68,8.85,10.42,1.5,.05,deep);for(const s of [-1,1]){k.box(s*.37,2.72,8.95,9.6,.55,.04,leaf);k.box(s*.37,2.72,9.7,10.35,.55,.04,shade)}
     // The windows with a point: narrow at the top and wider at the foot.
     for(const s of [-1,1]){k.at(s*1.75,0,2.65,0,()=>{const p=[[.5,9.05],[.42,9.7],[.36,10],[.18,10.18],[0,10.36]];for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i];k.quad([a,b,.03],[-a,b,.03],[-c,d,.03],[c,d,.03],white);for(const t of [-1,1])k.beam([t*a,b,.05],[t*c,d,.05],.07,gold,.05)}for(let i=0;i<3;i++)k.box((i-1)*.2,.05,9.05,9.95,.04,.03,deep);k.box(0,.05,9,9.08,1.16,.08,gold)})}
     for(let i=0;i<7;i++)k.box((i/6-.5)*5.2,2.78,11.02,11.24,.34,.4,gold)
   })
   cover(9.3,9.3,11.3,.7,.7,13.25,.38)
   // ---- the phoenix on its dew basin
   k.box(0,0,13.2,13.42,.95,.95,near?gold:leaf)
   if(!near){k.cone(0,0,13.42,15.12,.42,gold);k.box(9.4,.1,3.1,3.7,5.8,4,roof);return}
   k.cyl(0,0,13.42,13.6,.34,gold,{top:.26});k.ball(0,13.62,0,.3,.16,.3,gold);for(const s of [-1,1])k.limb([s*.07,13.7,0],[s*.07,14.08,.02],.022,gold)
   k.limb([0,14.16,-.12],[0,14.32,.14],.14,gold,{top:.11});k.limb([0,14.36,.18],[0,14.72,.3],.075,gold,{top:.05});k.limb([0,14.72,.3],[0,14.8,.36],.065,gold);k.cone(0,0,14.84,15.12,.03,gold);k.limb([0,14.86,.3],[0,15.02,.1],.03,gold,{top:.012});k.bar([0,14.8,.4],[0,14.75,.55],.035,gold,{top:.008})
   for(const s of [-1,1])for(let i=0;i<5;i++)k.tri([s*.1,14.3,.12-.06*i],[s*(.75-.09*i),14.85-.13*i,-.02-.12*i],[s*(.5-.06*i),14.4-.06*i,-.1-.12*i],i%2?gold:deep)
   for(let i=0;i<5;i++)k.limb([(i-2)*.03,14.2,-.18],[(i-2)*.13,14.82-.05*abs(i-2),-.62],.045,gold,{top:.02})
   // ---- the fishing deck to the west, over the water
   k.at(9.4,0,.1,0,()=>{k.box(0,0,.95,1.1,5.2,2.9,wood);for(const s of [-1,0,1])for(const t of [-1,1])k.box(s*2.4,t*1.25,-.4,3.2,.18,.18,wood);k.gable(0,0,3.2,.95,5.8,4,roof,{turn:90});k.box(0,0,3.08,3.22,5.6,3.8,edge);for(const t of [-1,1])for(const y of [1.5,1.85])k.bar([-2.4,y,t*1.3],[2.4,y,t*1.3],.04,wood)})
 }
}
