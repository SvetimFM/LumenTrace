// The Merlion: a lion's head with a long mane on the body of a fish that rises from waves of
// blue tiles, and throws a jet of water into the bay.
const white='marble-white #e9e8e1',soft='marble-white #dcdbd2',shade='marble-white #c3c2b8',dark='marble-dark #3c3a38',blue='ceramic-tile #2f6fb0|2a5f9c|3f83c2',deep='ceramic-tile #25508a',foam='ceramic-tile #dbe6ec',water='enamel #dfeaf0',floor='granite-grey #a8a49c'
const {sin,cos,PI,max,min,abs}=Math,rad=PI/180
// The body from the waves up: [height, half width, half depth, middle ahead]
const body=[[.9,1.02,1.28,-.35],[1.5,1.16,1.42,-.3],[2.3,1.2,1.42,-.25],[3.2,1.12,1.28,-.3],[4.2,1.02,1.12,-.35],[5.2,.95,1.02,-.3],[6,.9,.95,-.15]]
const at=y=>{let i=1;while(i<body.length-1&&body[i][0]<y)i++;const a=body[i-1],b=body[i],t=min(1,max(0,(y-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t)}
const on=(q,y,out=0)=>{const [,a,b,v]=at(y);return [(a+out)*sin(q*rad),y,v+(b+out)*cos(q*rad)]}
export default {
 id:'merlion',name:'Merlion',words:'merlion singapore lion fish statue merlion park marina bay singa laut',city:'Singapore',country:'Singapore',
 at:[1.286783,103.854503],heading:100,year:1972,foot:{w:6.4,l:7},afloat:false,sea:2,
 source:'Wikipedia, Merlion Park (8.6 m high); it looks to the east over the bay, direction assumed; widths estimated from pictures',
 dims:[{what:'height',m:8.6,along:'y'},{what:'width of the waves at its foot, assumed',m:5.6,along:'u',from:.1,to:.4}],
 view:{eye:[13,1.7,9],look:[0,4.2,1.5],lens:32,hour:9.5,near:[4,1.7,4.6]},
 build(k){
   const near=k.level>0
   // ---- waves of tiles
   k.box(0,-.2,-.6,.45,5.6,6,near?deep:'ceramic-tile #2f6fb0')
   if(near){
     for(const s of [-1,1])for(let j=0;j<4;j++){const p=[];for(let i=0;i<=9;i++)p.push([s*(2.55-j*.42),.3+j*.2+.18*sin(i*1.35+j*1.1),-3.1+i*.66]);for(let i=1;i<p.length;i++)k.limb(p[i-1],p[i],.26,j%2?foam:blue)}
     for(let j=0;j<4;j++){const p=[];for(let i=0;i<=6;i++)p.push([-2.4+i*.8,.3+j*.2+.16*sin(i*1.5+j),2.75-j*.42]);for(let i=1;i<p.length;i++)k.limb(p[i-1],p[i],.24,j%2?foam:blue)}
     k.cyl(0,-.3,.4,1.1,1.75,deep,{top:1.35,deep:1.15})
   }else k.cyl(0,-.3,.4,1.1,1.9,'ceramic-tile #2f6fb0')
   // ---- the body of a fish with rows of scales
   if(near){
     const n=18;k.loft(body.map(([y])=>Array.from({length:n},(_,i)=>on(i*360/n,y))),soft,{cap:true})
     for(let r=0;r<13;r++){const y=1.25+r*.36,m=16;for(let i=0;i<m;i++){const q=(i+(r%2)*.5)*360/m;if((q<52||q>308)&&y<4.2)continue;const [a,b,c]=on(q,y,-.02);k.at(a,b,c,q,()=>k.ball(0,0,0,.2,.26,.085,white,{tilt:-14}))}}
     // The belly has broad plates, the tail curls up beside it to a ring.
     for(let i=0;i<8;i++){const p=on(0,1.35+i*.36,.02);k.ball(0,p[1],p[2],.72-.02*i,.2,.2,white,{tilt:-12})}
     for(const s of [-1,1]){
       const c=[s*.98,2.25,.85],p=Array.from({length:12},(_,i)=>{const a=(-120+i*42)*rad,r=.92-i*.066;return [c[0]+s*(.12+.018*i),c[1]+r*sin(a),c[2]+r*cos(a)]});for(let i=1;i<p.length;i++)k.limb(p[i-1],p[i],.21-.011*i,white)
       k.disc(s*1.05,2.25,.85,.3,.3,dark,{turn:90})
       // Fins at the back of the tail.
       for(let i=0;i<5;i++)k.limb([s*.55,1.3+i*.12,-1.25],[s*(1+.12*i),2.1+i*.32,-1.75-.12*i],.13,i%2?soft:white,{top:.05})
     }
     for(let i=0;i<9;i++){const y=1.6+i*.42;k.limb([0,y,-at(y)[2]+at(y)[3]+.08],[0,y+.42,-at(y)[2]+at(y)[3]-.34],.12,white,{top:.05})}
     // The fin under the chin stands out like a small wing.
     for(let i=0;i<6;i++)k.limb([(i-2.5)*.14,4,.72],[(i-2.5)*.3,5.05-abs(i-2.5)*.14,1.62+.08*(i%2)],.13,i%2?soft:white,{top:.1})
   }else for(const [a,b] of [[0,2],[2,4],[4,6]]){const p=body[a],q=body[b];k.cyl(0,p[3],p[0],q[0],p[1],white,{top:q[1],deep:p[2]/p[1]})}
   // ---- the head: skull, muzzle with an open mouth, and the mane in long waves
   if(!near){k.ball(0,7.2,-.25,1.25,1.4,1.35,white);k.cyl(0,-.75,4.6,7.4,1.45,white,{top:1.15});k.ball(0,6.85,.95,.7,.7,.85,white);k.path([[0,6.55,1.7],[0,6.75,4.2],[0,5.6,7.2],[0,2.6,10],[0,-.6,11.6]],.14,water);return}
   k.ball(0,7.25,.05,.98,1.12,1.05,white);k.box(0,.85,7.02,7.5,.86,1.5,white,{tilt:0});k.ball(0,7.18,1.2,.62,.42,.7,white);k.ball(0,7.42,1.72,.26,.17,.17,dark);k.beam([0,7.52,1.65],[0,8.02,.65],.42,white,.35)
   for(const s of [-1,1]){
     k.ball(s*.3,7,1.52,.36,.28,.36,white);k.ball(s*.47,7.62,1.02,.2,.12,.14,shade);k.ball(s*.47,7.6,1.1,.1,.1,.08,dark);k.limb([s*.16,7.78,1.12],[s*.74,7.8,.74],.12,white);k.ball(s*.62,6.95,.75,.38,.45,.55,white)
     k.limb([s*.36,6.8,1.45],[s*.42,6.42,.95],.09,shade);k.cone(s*.26,1.62,6.62,6.86,.07,white);k.ball(s*.92,8.02,-.05,.3,.36,.18,white,{turn:s*30});k.ball(s*.93,8,.05,.17,.22,.12,shade,{turn:s*30})
   }
   k.box(0,1.05,6.55,6.85,.74,1,dark);k.ball(0,6.38,1.1,.5,.22,.66,white);k.ball(0,6.52,1.2,.26,.1,.5,'terracotta #b98a7c');k.ball(0,6.05,.62,.55,.55,.55,white);for(let i=0;i<5;i++)k.limb([(i-2)*.16,6.22,1.25],[(i-2)*.12,5.55,1.02],.12,i%2?soft:white,{top:.05})
   // Locks run from the brow over the skull and fall behind to the shoulders.
   for(const s of [-1,1])for(let i=0;i<9;i++){const a=i/8,w=s*(.1+1.12*sin(a*1.62)),y=8.36-1.05*a*a,p=[[w*.7,y-.1,.62-.25*a],[w*1.06,y+.02,.02-.22*a],[w*1.2,y-.75,-.72-.2*a],[w*1.24,y-1.85,-1.02+.35*a],[w*(1.2+.05*(i%2)),4.75+.35*(i%3)-.25*(1-a),-1.32+.95*a]];for(let j=1;j<p.length;j++)k.limb(p[j-1],p[j],[.2,.24,.26,.24][j-1],i%2?soft:white,{top:[.24,.26,.24,.09][j-1]})}
   k.ball(0,7.3,-.6,1.12,1.2,.95,soft);k.cyl(0,-.62,4.9,7.3,1.02,soft,{top:1.1});k.limb([0,8.34,.3],[0,8.3,-.35],.26,white)
   // ---- the jet
   k.path([[0,6.62,1.5],[0,6.86,2.9],[0,6.75,4.3],[0,6.25,5.8],[0,5.3,7.3],[0,3.9,8.8],[0,1.9,10.3],[0,-.6,11.6]],.12,water)
   for(let i=0;i<26;i++){const t=.25+.75*k.random(),v=1.5+10.1*t,y=6.62+1.0*sin(min(1,t*2)*1.2)-7.9*t**2.3;k.ball(.35*(k.random()-.5)*t*2,y+.4*(k.random()-.5)*t,v,.07+.06*t,.07+.09*t,.09,water)}
 }
}
