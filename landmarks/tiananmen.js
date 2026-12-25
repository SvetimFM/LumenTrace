// Tiananmen, the Gate of Heavenly Peace: a red wall with five gates, and on it a hall of nine
// bays with two roofs of yellow tiles. The bridges before it are not drawn.
const red='plaster-smooth #a33a2c|9c3527|a83f30',wall='plaster-smooth #a0382a',deepred='painted-wood #8a2a20',column='painted-wood #a42d22',tile='ceramic-tile #d59a2e',rib='ceramic-tile #e2ad45',ridge='ceramic-tile #c4882a',marble='marble-white #e2ded3',beam='painted-wood #2c5b6e|2f6f62|29497a',far='painted-wood #35606a',gold='gold #cfa03c',lattice='painted-wood #7b2c20',dark='brick-red #3b1d18',grey='granite-grey #a29e94'
const {abs,max,round}=Math
export default {
 id:'tiananmen',name:'Tiananmen',words:'tiananmen gate of heavenly peace beijing forbidden city imperial china square',city:'Beijing',country:'China',
 at:[39.907338,116.391265],heading:178.2,year:1651,foot:{w:120,l:42},sea:44,
 source:'Chinese Wikipedia, Tiananmen (34.7 m since 1970, hall of 57.14 x 20.97 m between its columns, plinth of 1.59 m, slogans 30 x 2.2 m, portrait 6.4 x 5 m with its frame); OpenStreetMap (red wall of 117.9 x 38.8 m); its height is assumed',
 dims:[{what:'height',m:34.7,along:'y'},{what:'length of the red wall (map)',m:117.9,along:'u',from:1.7,to:3},{what:'width of the hall between its outer columns, with their thickness',m:58.14,along:'u',from:15.7,to:16.4},{what:'depth of the hall, with the thickness of the columns',m:21.97,along:'v',from:15.7,to:16.4}],
 view:{eye:[-26,1.7,92],look:[0,15.2,0],lens:32,hour:15,near:[0,1.7,36]},
 build(k){
   const near=k.level>0,T=12.6,W=118,L=38
   // ---- the wall: plinth of white marble, sides that lean, five gates of which the middle one is the largest
   k.box(0,0,0,1.59,W+1.6,L+1.6,marble);if(near){k.box(0,0,.5,1.1,W+1.9,L+1.9,marble);k.box(0,0,1.35,1.62,W+2,L+2,marble)}
   const gates=[[0,5.25,8.8],[13.4,4.5,7.5],[-13.4,4.5,7.5],[25.2,3.8,6.4],[-25.2,3.8,6.4]]
   for(let i=0;i<(near?6:1);i++){const n=near?6:1,o=.9*(1-i/n);k.box(0,0,1.59+(T-1.59)*i/n,1.59+(T-1.59)*(i+1)/n,W-1.8+o*2,L-1.8+o*2,near?red:wall)}
   for(const s of near?[0,180]:[0])k.at(0,0,0,s,()=>{for(const [u,w,h] of gates){const b=L/2+.02,r=w/2,y=h-r;if(!near){k.box(u,b,0,h,w,.3,dark);continue}
     k.arch(u,b+.3,0,y,h+1,w+1.3,w,.5,marble,{n:6});k.box(u,b,0,y,w,.3,dark);k.disc(u,y,b,r,.3,dark)
     for(const t of [-1,1]){k.box(u+t*w*.24,b+.16,0,y-.1,w*.44,.12,'painted-wood #7c2119');for(let i=0;i<5;i++)for(let j=0;j<4;j++)k.disc(u+t*w*.24+(j-1.5)*w*.095,1+i*(y-1.6)/4.2,b+.25,.12,.12,gold)}}})
   // The edge of the terrace: a small roof of yellow tiles in front, a rail of marble inside.
   k.box(0,0,T,T+.35,W-.8,L-.8,near?grey:tile)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=(q%2?L:W)-1.4,b=(q%2?W:L)/2-.7;k.box(0,b,T,T+1.1,a,.7,near?red:wall);k.gable(0,b,T+1.1,.55,1.5,a+1.2,tile,{turn:90});if(near)k.bar([-a/2,T+1.7,b],[a/2,T+1.7,b],.14,ridge)
     if(near){const d=b-3,A=a-6;k.box(0,d,T+.35,T+.6,A,.4,marble);k.box(0,d,T+1.25,T+1.42,A,.2,marble);const n=round(A/2.1);for(let i=0;i<=n;i++){k.box((i/n-.5)*A,d,T+.35,T+1.75,.26,.26,marble);if(i<n)k.box(((i+.5)/n-.5)*A,d,T+.6,T+1.02,A/n-.5,.12,marble)}}})
   // The portrait, and a slogan of white signs on red to each side.
   k.box(0,L/2+.45,9.1,15.5,5,.35,gold);k.box(0,L/2+.64,9.4,15.2,4.4,.06,'plaster-smooth #9db0ad')
   if(near){k.at(0,0,L/2+.68,0,()=>{k.disc(0,12.8,0,1.02,.04,'plaster-smooth #cf9f80',{high:1.25});k.disc(0,13.62,.01,.98,.04,'plaster-smooth #2e2b29',{high:.62});k.disc(0,12.75,.02,.86,.04,'plaster-smooth #d6a888',{high:1.18});k.box(0,0,9.4,10.9,3.5,.05,'plaster-smooth #6f7d80');k.disc(0,10.9,0,1.75,.05,'plaster-smooth #6f7d80',{high:.42});k.box(0,.03,10.5,11.6,.7,.04,'plaster-smooth #c99a7b')})
     for(const [s,n] of [[1,'中华人民共和国万岁'],[-1,'世界人民大团结万岁']])k.at(s*30.6,0,L/2+.25,0,()=>{k.box(0,0,9.7,11.9,30,.3,deepred);for(let i=0;i<n.length;i++)k.at((4-i)*3.2,10.8,.2,0,()=>{// Each sign is a sketch of strokes, no writing.
       for(const y of [-.6,0,.62])k.box(0,0,y-.08,y+.08,1.3-.3*((i+(y>0))%2),.06,marble);k.box(((i%3)-1)*.3,0,-.8,.85,.17,.06,marble);for(const t of [-1,1])k.box(t*.5,0,-.7,.1+.4*(i%2),.14,.06,marble)})})
   }else for(const s of [-1,1])k.box(s*30.6,L/2+.25,9.7,11.9,30,.3,marble)
   // ---- the hall
   const y0=T+.35,w=57.14,l=20.97,at=[-28.57,-22.1,-15.6,-9.1,-3.2,3.2,9.1,15.6,22.1,28.57]
   k.box(0,0,y0,y0+1.3,w+5,l+5,marble);if(near)k.box(0,0,y0+.95,y0+1.32,w+5.5,l+5.5,marble)
   const f=y0+1.3,h=21.3
   k.box(0,0,f,h,w-6.4,l-6.4,near?lattice:deepred)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,b=(q%2?w:l)/2,us=q%2?[-10.485,-6.3,-2.1,2.1,6.3,10.485]:near?at:[-28.57,-9.1,9.1,28.57]
     for(const u of us)k.cyl(u,b,f,h,.5,column)
     // Painted beams between the columns, blue and green with gold.
     k.box(0,b,h-1.9,h+.2,a,.55,near?beam:far)
     if(near){k.box(0,b+.05,h-1.05,h-.9,a,.6,gold);for(let i=1;i<us.length;i++){const m=(us[i]+us[i-1])/2,d=us[i]-us[i-1];k.box(m,b+.3,h-.75,h-.05,d*.5,.06,'painted-wood #2a4d8f');k.box(m,b+.33,h-.55,h-.25,d*.34,.05,gold);k.box(m,b+.3,h-1.75,h-1.2,d*.55,.06,'painted-wood #2f7a5d')
         // Doors with lattices behind the walk.
         const n=4;for(let j=0;j<n;j++){const u=m+(j-1.5)*d*.22;if(abs(u)>a/2-3.6)continue;k.box(u,b-3.14,f+.2,f+1.9,d*.19,.12,deepred);k.box(u,b-3.14,f+2.1,h-2.6,d*.19,.12,gold);k.box(u,b-3.09,f+2.25,h-2.75,d*.15,.12,lattice)}}
       // Brackets below the eaves.
       const n=round(a/1.45);for(let i=0;i<=n;i++){k.box((i/n-.5)*a,b+.55,h+.15,h+1.15,.5,1.5,i%2?'painted-wood #2f7a5d':'painted-wood #2a4d8f')}
       // Lanterns.
       if(!q)for(let i=1;i<us.length;i++){const m=(us[i]+us[i-1])/2;k.ball(m,h-3.4,b+.2,.95,.85,.95,'plaster-smooth #c8261d');k.cyl(m,b+.2,h-2.75,h-2.5,.5,gold);k.cyl(m,b+.2,h-4.4,h-4.15,.5,gold);k.cyl(m,b+.2,h-5.2,h-4.4,.3,'plaster-smooth #d8a13a')}}
   })
   // A roof around a storey: it hangs and its corners rise.
   const roof=(w,l,y,W,L,Y,lift)=>{const m=near?6:1,ring=t=>{const a=(W+(w-W)*(1-t))/2,b=(L+(l-L)*(1-t))/2,h=y+(Y-y)*(.6*t+.4*t*t),out=[];for(const [p,q] of [[[a,b],[-a,b]],[[-a,b],[-a,-b]],[[-a,-b],[a,-b]],[[a,-b],[a,b]]])for(let i=0;i<m;i++){const x=i/m,e=near?abs(2*x-1)**5*lift*(1-t)**2:0;out.push([p[0]+(q[0]-p[0])*x,h+e,p[1]+(q[1]-p[1])*x])}return out}
     k.loft((near?[0,.45,1]:[0,1]).map(ring),tile);if(!near){k.box(0,0,y-.6,y,w-1,l-1,far);return}
     const low=ring(0).map(([a,b,c])=>[a,b-.4,c]);k.loft([low,ring(0)],ridge);k.loft([low,ring(1).map(([a,,c])=>[a,y-.1,c])],deepred)
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=q%2?l:w,A=q%2?L:W,b=(q%2?w:l)/2,B=(q%2?W:L)/2,n=round(a/1.5);for(let i=1;i<n;i++){const x=2*i/n-1,e=abs(x)**5*lift,g=t=>y+(Y-y)*(.6*t+.4*t*t);k.bar([x*a/2,y+e+.05,b],[x*(a+(A-a)*.45)/2,g(.45)+.05,b+(B-b)*.45],.13,rib);k.bar([x*(a+(A-a)*.45)/2,g(.45)+.05,b+(B-b)*.45],[x*A/2,Y+.05,B],.13,rib)}
       k.bar([a/2,y+lift+.1,b],[A/2,Y+.15,B],.3,ridge);for(let i=0;i<5;i++)k.ball(a/2-.5-i*.62,y+lift*(1-i*.14)+.6,b-.5-i*.62,.16,.34,.16,ridge)})}
   roof(w+7.4,l+7.4,h+.95,w-5.4,l-5.4,25.2,1)
   k.box(0,0,24.6,27.4,w-6,l-6,near?deepred:far)
   if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{const a=(q%2?l:w)-6,b=(q%2?w:l)/2-3;k.box(0,b+.1,25.2,26.4,a,.3,beam);k.box(0,b+.2,25.75,25.9,a,.3,gold);const n=round(a/1.45);for(let i=0;i<=n;i++)k.box((i/n-.5)*a,b+.6,26.3,27.3,.5,1.4,i%2?'painted-wood #2f7a5d':'painted-wood #2a4d8f')})
   // The emblem between the two roofs.
   if(near){k.disc(0,26.3,l/2-1.3,1.05,.3,gold);k.disc(0,26.3,l/2-1.1,.85,.3,'plaster-smooth #b8231b')}
   // The upper roof is hipped below and has a gable at each end of its ridge.
   const a=w/2-6.6,b=3.9,m=30.6,Y=33.1
   roof(w+.9,l+.9,27.2,2*a,2*b,m,1)
   for(const s of [-1,1]){k.quad([a+.7,m,s*b],[-a-.7,m,s*b],[-a-.7,Y,0],[a+.7,Y,0],tile);k.tri([s*a,m,b],[s*a,m,-b],[s*a,Y,0],deepred);if(near){for(let i=0;i<33;i++)k.bar([(i/16-1)*a,m+.05,s*b],[(i/16-1)*a,Y+.05,0],.13,rib);for(const t of [-1,1])k.beam([s*(a+.6),m,t*b],[s*(a+.6),Y,0],.3,ridge,.5);k.box(s*(a+.02),0,31.2,31.9,.1,1,gold)}}
   k.box(0,0,Y-.3,Y+.75,2*a+1.4,.7,ridge)
   for(const s of [-1,1]){if(near){k.limb([s*(a+.2),Y+.3,0],[s*(a+.3),Y+1.05,0],.5,ridge);k.limb([s*(a+.3),Y+1,0],[s*(a-.35),34.5,0],.2,ridge)}else k.box(s*a,0,Y,34.7,.9,.6,ridge)}
 }
}
