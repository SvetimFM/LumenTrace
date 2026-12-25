// The Reichstag: Wallot's heavy house of 1894 with a tower at each corner, and Foster's
// dome of glass from 1999 over its middle, with two ramps that wind up inside it.
const stone='sandstone #b9ae98|b1a68f|c1b6a1|aaa08a',light='sandstone #cbc1ac',shade='sandstone #9a907b',deep='sandstone #2f2d29',glass='glass-tinted #36424a',steel='steel-painted #d3d8d9',white='steel-painted #e6e9e9',roof='zinc #a7adab',mirror='steel-painted #dfe5e6',{sin,cos,PI,abs}=Math
export default {
 id:'reichstag',name:'Reichstag Building',words:'reichstag bundestag berlin dome glass foster parliament dem deutschen volke',city:'Berlin',country:'Germany',
 at:[52.518596,13.376102],heading:270.3,year:1999,sea:36,foot:{w:137.5,l:104},
 source:'Deutscher Bundestag, facts about the Reichstag Building (dome 38 m across and 23.5 m high, top 47 m over the ground, towers 40 m, 137.4 m long); outline from OpenStreetMap',
 dims:[{what:'height of the dome over the ground',m:47,along:'y'},{what:'length of the front',m:137.4,along:'u',from:6,to:12,in:{u:[-60,60]}},{what:'width of the dome',m:38,along:'u',from:31.3,to:33,in:{u:[-25,25],v:[-25,25]}}],
 view:{eye:[52,1.7,132],look:[5,14,20],lens:27,hour:16.5,near:[8,1.7,84]},
 build(k){
   const near=k.level>0
   const win=(u,v,y,Y,w,o={})=>{k.box(u,v,y,Y,w,.12,glass);if(o.round)k.disc(u,Y,v,w/2,.12,glass);k.box(u,v+.12,y,Y+(o.round?w*.3:0),.14,.1,light);if(o.sill)k.box(u,v+.16,y-.5,y-.1,w+1,.5,light);if(o.top){k.box(u,v+.16,Y+.3,Y+.7,w+1.2,.5,light);k.gable(u,v+.2,Y+.7,1,w+1.2,.6,light)}}
   // ---- the body: a rough foot, two great storeys behind columns, a heavy cornice
   k.box(0,0,0,24.6,near?119:122,near?84:88,stone);k.box(0,0,24.6,25.6,near?120.4:122,86,light);k.box(0,0,25.6,26.8,118,83,stone)
   // The two courts and flat roofs around the hall of the parliament.
   for(const s of [-1,1])k.box(s*36,0,25.8,26.9,26,38,deep);k.box(0,0,26.8,30,46,46,roof)
   // One face with n bays: wide windows below, tall round ones above, a column between.
   const face=(n,b,v)=>{for(let i=0;i<n;i++){const u=(i-(n-1)/2)*b;win(u,v+.02,1.2,3.8,2.1);win(u,v+.02,7.6,11.4,2.6,{sill:1});win(u,v+.02,13.8,19.4,2.8,{round:1})}
     for(let i=0;i<=n;i++){const u=(i-n/2)*b;k.box(u,v+.7,6,7.2,1.8,1.7,light);k.column(u,v+.7,7.2,21.6,.62,light,{order:'corinthian',flutes:0,slim:near})}
     const l=n*b+1.6;k.box(0,v+.5,5,6,l,1.6,light);k.box(0,v+.6,21.6,23,l,1.8,stone);k.box(0,v+.9,23,23.8,l+.8,2.4,light);for(let i=0;i<4;i++)k.box(0,v+.1,.9+i*1.1,1+i*1.1,l,.12,shade);k.balustrade([-l/2,v+.6],[l/2,v+.6],23.8,light,{high:1.5,every:1.8})}
   // ---- the four towers, each with sixteen figures' worth of weight
   for(const s of [-1,1])for(const e of [-1,1])k.at(s*59.3,0,e*41.8,0,()=>{
     const W=18.8,L=20
     k.box(0,0,0,24.4,W,L,stone);k.box(0,0,24.4,25.6,W+1.4,L+1.4,light);k.box(0,0,25.6,38.4,near?14.6:15.4,near?14.6:15.4,stone);k.box(0,0,38.4,39.2,16.4,16.4,light);k.box(0,0,39.2,40,15,15,stone)
     if(!near)return
     for(const t of e>0?(s>0?[0,90]:[0,270]):(s>0?[180,90]:[180,270]))k.at(0,0,0,t,()=>{const v=(t%180?W:L)/2
       for(const u of [-7.4,7.4]){k.box(u,v+.3,0,24.4,2.6,1,stone);for(let i=0;i<11;i++)k.box(u,v+.84,.6+i*2.1,2.4+i*2.1,2.7,.12,light)}
       win(0,v+.04,1.2,3.8,2.4);win(0,v+.04,8,11.4,3.2,{sill:1,top:1});win(0,v+.04,14.4,19.6,3.6,{round:1,sill:1});for(const m of [-3.3,3.3])k.column(m,v+.7,7.2,21.6,.66,light,{order:'corinthian'});k.box(0,v+.5,5.4,7.2,9,1.6,light);k.box(0,v+.6,21.6,23,9.4,1.8,light);k.gable(0,v+.6,23,2.6,9.4,1.6,light)
       for(let i=0;i<4;i++)k.box(0,v+.08,.9+i*1.1,1+i*1.1,12,.1,shade)})
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(const u of [-4.4,0,4.4]){k.box(u,7.34,28.6,34.6,2.2,.12,glass);k.box(u,7.44,34.8,35.3,3.2,.5,light);k.box(u,7.44,28,28.5,3.2,.5,light)}for(const u of [-6.4,-2.2,2.2,6.4]){k.box(u,7.5,26.4,37.4,1.1,.8,light)}
       for(const u of [-6.6,6.6]){k.box(u,6.6,40,40.8,1.8,1.8,light)}for(const u of [-6.8,-2.3,2.3,6.8])k.figure(u,25.8,8.3,2.6,shade)})
   })
   // The flags on the towers.
   for(const [s,e] of [[-1,1],[1,1],[-1,-1],[1,-1]]){k.cyl(s*59.3,e*41.8,40,46.4,.12,steel);if(near)for(const [i,c] of ['#1c1c1c','#c0392f','#e0b13a'].entries())k.box(s*59.3+1.7,e*41.8,45.4-i*.66,46.06-i*.66,3.2,.05,'cotton '+c)}
   // ---- the western front: the great portico with six columns, its wide stair
   for(const s of [-1,1])if(near)k.at(s*33.4,0,42,0,()=>face(6,5.2,0))
   k.at(0,0,46,0,()=>{
     k.box(0,-2,0,24.6,31,8,stone);k.box(0,3.6,0,6,31,10,stone);k.box(0,2.1,6,21.4,24,.4,near?deep:shade)
     for(let i=0;i<6;i++)for(const v of near&&(i<1||i>4)?[7,3.6]:[7])k.column((i-2.5)*5,v,6,21.4,1.02,light,near?{order:'corinthian',flutes:0}:{})
     k.box(0,4.6,21.4,24.4,29,7.6,stone);k.box(0,4.6,24.4,25.2,30.6,9,light);k.gable(0,4.4,25.2,7.2,30.6,8.4,stone)
     if(near){for(const s of [-1,1])k.beam([s*15.4,25.3,8.7],[0,32.5,8.7],.7,light,.9);for(let i=0;i<13;i++){const u=(i-6)*1.7,h=5.4-abs(u)*.42;k.at(u,25.4,8.7,0,()=>{k.ball(0,h*.4,0,.5,h*.42,.3,light);k.ball(0,h*.86,.1,.26,.3,.24,light)})}
       k.word(0,22.3,8.44,18.4,1.5,.14,'DEM DEUTSCHEN VOLKE','bronze #4a463d')
       for(const u of [-10,-5,0,5,10]){win(u,2.34,7,12.6,2.7);win(u,2.34,14.4,18.6,2.7,{round:1})}
       for(const s of [-1,1]){k.box(s*14.6,4,6,21.4,3,6,stone);k.figure(s*14.6,6.4,8,3.4,light);win(s*14.6,7.04,15,18.4,1.4,{round:1})}
       k.box(0,-1.4,25,30.6,20,8,stone)}
     k.steps(0,8.6,0,31,14,near?18:4,near?6/18:1.5,near?.72:3.2,light,{side:true})
     for(const s of [-1,1]){k.box(s*17.4,12,0,5.4,4,17,stone);k.box(s*17.4,12,5.4,6,4.6,17.6,light);if(near)for(const v of [6,18]){k.cyl(s*17.4,v,6,10,.14,'cast-iron #33383a');for(const e of [-.6,0,.6])k.lamp(s*17.4+e,10.2+(e?0:.5),v,.28)}}
   })
   // ---- the eastern front and the two ends, plainer, each with its own middle
   k.at(0,0,-46,180,()=>{k.box(0,-2,0,25.6,40,8,stone);k.box(0,-2,25.6,30,30,8,stone);k.box(0,-1.8,30,31,31,9,light);if(near){k.at(0,0,2,0,()=>face(7,5.2,0));for(const s of [-1,1])k.at(s*35.4,0,-4,0,()=>face(5,5.2,0));for(const u of [-5.2,0,5.2]){k.box(u,2.1,0,4.4,2.8,.3,deep)}for(let i=0;i<5;i++)win((i-2)*5.4,2.1,26.6,29.2,2.4)}})
   for(const s of [-1,1])k.at(s*60.4,0,0,s*90,()=>{k.box(0,0,0,25.6,30,12,stone);k.box(0,0,25.6,30,24,11,stone);k.box(0,0,30,31,25,12,light);if(near){k.at(0,0,6,0,()=>face(5,5.2,0));for(const e of [-1,1])k.at(e*22.6,0,-.9,0,()=>face(2,5,0));k.box(0,6.1,0,4.6,3.4,.3,deep);for(let i=0;i<4;i++)win((i-1.5)*5.4,5.6,26.6,29.2,2.4)}})
   // ---- the dome: 24 ribs, 17 rings, a cone of mirrors that hangs in its middle
   const Y=26.5,R=19,H=20.5,r=y=>R*Math.pow(1-Math.pow(Math.min(1,y/(H+1.2)),2.5),.46)
   k.cyl(0,0,24,Y,20.6,roof);k.cyl(0,0,Y,Y+.4,near?21:19,near?roof:steel)
   if(!near){k.revolve(0,0,[0,6,12,17,H].map(y=>[Y+y,r(y)]),'glass-clear #b9ccd2');k.cyl(0,0,46,47,4,steel);return}
   k.balustrade([-22.6,22.6],[22.6,22.6],30,steel,{high:1.1,every:2.5});
   const cut=Array.from({length:9},(_,i)=>H*Math.sin(i/8*PI/2*.96)/Math.sin(PI/2*.96))
   k.ring(24,0,()=>{for(let i=1;i<9;i++)k.beam([0,Y+cut[i-1],r(cut[i-1])],[0,Y+cut[i],r(cut[i])],.2,white,.42)})
   for(let j=0;j<9;j++){const y=H*Math.sin((j+.4)/9*PI/2*.96),q=r(y);k.ring(24,0,()=>{k.box(0,q*cos(PI/24),Y+y-.06,Y+y+.06,2*q*sin(PI/24),.24,white)},{from:7.5,to:367.5})}
   k.revolve(0,0,Array.from({length:7},(_,i)=>{const y=H*i/6*.985;return [Y+y,r(y)-.2]}),'glass-clear #cfdfe3')
   k.cyl(0,0,Y+.5,Y+18.6,1.3,mirror,{top:7.6});k.ring(24,0,()=>k.beam([0,Y+.6,1.34],[0,Y+18.5,7.7],.08,steel,.12))
   // The two ramps, half a turn apart, that climb to a platform under the open top.
   for(const s of [0,PI])for(let i=0;i<34;i++){const p=j=>{const t=j/34,y=.6+t*15.4,q=Math.min(r(y+1.4),R)-1.7,a=s+t*2*PI*.96;return [q*sin(a),Y+y,q*cos(a)]};k.beam(p(i),p(i+1),1.9,white,.3);const [a,b]=[p(i),p(i+1)];k.beam([a[0]*.95,a[1]+1,a[2]*.95],[b[0]*.95,b[1]+1,b[2]*.95],.08,steel,.5)}
   k.cyl(0,0,Y+16,Y+16.3,8.4,white);k.cyl(0,0,Y+H-.3,Y+H,4.6,white,{hole:.8})
 }
}
