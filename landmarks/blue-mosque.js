// The Blue Mosque, Sultan Ahmed Camii: a cascade of lead domes between six minarets, with a
// court as large as the hall. Ahead is the gate of the court, to the north-west.
const stone='limestone #c9c3b5|c2bbac|d0cabc',plain='limestone #c6bfb0',pale='limestone #d8d2c4',lead='lead #7f8a93',dark='lead #69747d',glass='glass-tinted #262c35',gold='gold #c79a3f',shade='limestone #6d675d',marble='marble-white #dcd8cf'
const {PI}=Math
export default {
 id:'blue-mosque',name:'Blue Mosque',words:'blue mosque sultan ahmed camii istanbul ottoman minarets',city:'Istanbul',country:'Turkey',
 at:[41.005407,28.976654],heading:313.8,year:1616,foot:{w:68,l:117},sea:36,
 source:'Wikipedia, Sultan Ahmed Mosque (six minarets of 64 m, dome 43 m high, width 65 m); length and outline from OpenStreetMap; the heights of the lower roofs and of the minarets of the court are assumed',
 dims:[{what:'height of the minarets',m:64,along:'y'},{what:'width',m:65,along:'u',from:3,to:8},{what:'length with the court',m:114.2,along:'v',from:2.5,to:6}],
 view:{eye:[105,1.7,-115],look:[-9.6,44.8,-9.6],lens:32,hour:8.5,near:[0,1.7,66]},
 build(k){
   const near=k.level>0,D=-28
   const ball=(u,v,y,r,h,tip=1.6)=>{k.dome(u,v,y,r,h,lead);if(near&&tip){k.cyl(u,v,y+h-.1,y+h+tip*.5,.12,gold);k.ball(u,y+h+tip*.35,v,.26,.26,.26,gold);k.cone(u,v,y+h+tip*.5,y+h+tip,.09,gold)}}
   // A drum with windows all around and a dome on it.
   const drum=(u,v,y,Y,r,h,n,{tip=1.6,from=0,to=360}={})=>{
     k.cyl(u,v,y,Y,r,plain);if(near){k.cyl(u,v,Y-.35,Y,r+.35,pale);k.at(u,0,v,0,()=>k.ring(n,r+.03,()=>{const w=Math.min(1.5,PI*r/n*.95,(Y-y)*.5),t=Math.max(y+.65,Y-.6-w/2);k.box(0,0,y+.5,t,w,.14,glass);k.disc(0,t,0,w/2,.14,glass);k.box(PI*r/n,-.05,y,Y-.2,.55,.7,stone)},{from,to}))}
     ball(u,v,Y,r*.985,h,tip)
   }
   const windows=(n,a,b,y,h,w,frame=true)=>{for(let i=0;i<n;i++){const u=(i-(n-1)/2)*a/n;k.box(u,b+.03,y,y+h-w/2,w,.12,glass);k.disc(u,y+h-w/2,b+.03,w/2,.12,glass);if(frame)k.box(u,b+.08,y-.3,y,w+.5,.24,pale)}}
   // ---- the hall: walls, side galleries, roofs in steps
   k.box(0,D+.2,0,19,57,57.4,near?stone:plain);if(near){k.box(0,D+.2,18.6,19.3,58,58.4,pale);k.box(0,D+.2,0,1.2,58,58.4,pale)}
   for(const s of [-1,1]){k.box(s*30.6,D-1,0,9.4,3.8,49,near?stone:plain);k.box(s*30.5,D-1,9.4,9.9,4.4,50,near?dark:lead)}
   k.box(0,D,19,21.4,48,48,near?stone:plain);k.box(0,D,21.4,28.6,27.4,27.4,plain)
   if(near){k.box(0,D,21.3,21.6,48.6,48.6,dark);k.box(0,D,28.3,28.9,28.4,28.4,pale)}
   drum(0,D,28.6,32.6,12.6,10.4,28,{tip:0});if(near){k.cyl(0,D,42.8,44,.22,gold);k.ball(0,44.1,D,.5,.5,.5,gold);k.ball(0,45,D,.32,.32,.32,gold);k.cone(0,D,45,46.6,.14,gold)}
   k.at(0,0,D,0,()=>{for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     // A half dome on each side with its smaller ones, all under the great one.
     drum(0,12.4,20.6,23.6,11.2,7.6,18,{tip:near?1.4:0,from:-90,to:near?98:90})
     if(near)for(const s of [-1,1])drum(s*9.2,19.2,20.4,21.8,4.4,3,8,{tip:0})
     if(near)k.arch(0,13.9,21.6,23,29.6,27,22,1,pale,{rise:5.6,n:5,piers:false})
     // Towers that weigh down the four piers, then a dome over each corner.
     k.at(15.6,0,15.6,45,()=>{k.cyl(0,0,20,33.6,2.5,near?stone:plain);if(near){k.cyl(0,0,33.2,33.8,2.9,pale);for(let i=0;i<8;i++)k.at(0,0,0,45*i+22.5,()=>k.box(0,2.4,29.6,32.4,.7,.2,glass))}ball(0,0,33.7,2.6,2.9)})
     if(near)drum(20.4,20.4,19.4,21.8,4,3.4,8,{tip:1.2})
     if(near){const m=q%2?57.4:57
       windows(9,m*.94,28.7,13.2,3.9,1.5);windows(q%2?9:7,m*.94,28.7,3.1,3.8,1.7);windows(9,m*.94,28.7,8.4,3.4,1.4)
       for(let i=0;i<4;i++)k.box((i-1.5)*m*.31,28.9,0,18.6,1.6,1.5,stone)}
   })})
   if(near)for(const s of [-1,1])k.at(s*32.45,0,D-1,90*s,()=>{for(let i=0;i<11;i++){const u=(i-5)*4.3;k.box(u,.03,1.1,3.4,1.9,.1,shade);k.disc(u,3.4,.03,.95,.1,shade);k.box(u,.03,5.6,8.3,3.1,.1,shade);k.box(u,.06,5.6,6.5,3.1,.1,marble);k.box(u+2.15,.02,0,9.4,.5,.3,pale)}})
   // ---- the court: a wall with two rows of windows, and small domes over its walks
   const W=32.5,A=2,B=57.1,m=(A+B)/2
   for(const [u,v,w,l] of [[W-3.3,m,6.6,B-A],[3.3-W,m,6.6,B-A],[0,B-3.3,2*W-13,6.6],[0,A+3.3,2*W-13,6.6]]){
     if(!near){k.box(u,v,0,10.8,w,l,plain);k.box(u,v,10.8,12.6,w*.93,l*.93,lead);continue}
     const s=Math.sign(u),t=v>40?1:-1
     if(w<l)k.box(u+s*2.9,v,0,10.8,.8,l,stone);else k.box(u,v+t*2.9,0,10.8,w,.8,stone)
     k.box(u,v,10.2,10.9,w+.3,l+.3,pale);k.box(u,v,10.9,11.3,w-.4,l-.4,dark)
   }
   k.box(0,m,0,.35,52,42,near?'marble-white #cfcabf':plain)
   if(near){
     const inner=W-6.4,ends=[[[inner,B-6.4],[-inner,B-6.4],9],[[-inner,B-6.4],[-inner,A+6.4],7],[[-inner,A+6.4],[inner,A+6.4],9],[[inner,A+6.4],[inner,B-6.4],7]]
     // The arches stand in the court and look into it.
     for(const [a,b,n] of ends)k.row(n,a,b,()=>{k.at(0,0,0,180,()=>{const l=n>8?5.8:6.05;k.arch(0,.3,.3,6.2,10.3,l,l-.7,.6,pale,{kind:'pointed',rise:2.9,n:3,piers:false});k.cyl(l/2,0,.35,5.6,.33,marble);k.cyl(l/2,0,5.5,6.25,.35,marble,{top:.58})})},{gaps:true})
     for(const u of [-1,1])for(let i=0;i<9;i++){k.cyl(u*(W-3.3),A+3.3+i*(B-A-6.6)/8,11.2,11.8,2.75,plain);ball(u*(W-3.3),A+3.3+i*(B-A-6.6)/8,11.8,2.7,1.9,.9)}
     for(let i=1;i<9;i++)for(const v of [A+3.3,B-3.3]){const u=(i/9*2-1)*(W-3.3);if(Math.abs(u)<4&&v>40)continue;k.cyl(u,v,11.2,11.8,2.6,plain);ball(u,v,11.8,2.6,1.9,.9)}
     for(const s of [-1,1])k.at(s*W,0,m,90*s,()=>{windows(11,B-A-6,-.02,1.8,2.9,1.5);windows(11,B-A-6,-.02,6.4,2.4,1.2,false)})
     for(const s of [-1,1])k.at(s*18.6,0,B,0,()=>{windows(5,24,-.02,1.8,2.9,1.5);windows(5,24,-.02,6.4,2.4,1.2,false)})
   }
   // The gate of the court, higher than its wall, and the fountain in the middle.
   k.box(0,B-3,0,14.6,9.6,8.6,near?stone:plain);k.cyl(0,B-3,14.6,16.4,3.5,plain);ball(0,B-3,16.4,3.5,3)
   if(near){k.box(0,B-3,14.2,14.8,10.2,9.2,pale);k.filled(0,B+1.32,.9,7.4,4.6,shade,{kind:'pointed',rise:3.6});k.outline(0,B+1.4,.9,7.4,5,.28,pale,{kind:'pointed',rise:3.9});k.box(0,B+1.4,.9,4.6,2.4,.1,'timber-frame #4a3626');k.box(0,B+1.42,12.1,13.5,6,.12,'ceramic-tile #2f5f6a');for(let i=0;i<6;i++)k.box(0,B+1.3+(5-i)*.18,i*.15,(i+1)*.15,9+(5-i)*.5,.8,marble)
     for(let i=0;i<6;i++)k.at(0,0,m,60*i,()=>{k.cyl(0,3,.3,4.2,.22,marble);k.at(0,0,2.6,30,()=>k.arch(0,.15,.3,3.4,5,3,2.6,.35,marble,{kind:'pointed',rise:1.2,n:2,piers:false}))});k.cyl(0,m,.3,1.6,1.9,marble);k.cyl(0,m,4.9,5.3,3.5,pale)
     ball(0,m,5.3,3.1,2.2)}
   // ---- six minarets, those of the hall with three balconies, those of the court with two
   const minaret=(u,v,top,balconies)=>{
     k.box(u,v,0,14,5,5,near?stone:plain);k.cyl(u,v,14,top-11.4,1.75,plain,{top:1.5});k.cone(u,v,top-11.4,top-2,1.75,dark)
     if(!near){k.cone(u,v,top-2.2,top,.3,gold);return}
     k.pyramid(u,v,14,4.5,5,5,stone);k.cyl(u,v,14,18.6,2.3,stone,{top:1.8});k.box(u,v,13.6,14.2,5.4,5.4,pale)
     k.at(u,0,v,0,()=>k.ring(12,1.6,()=>k.beam([0,18,.1],[0,top-12,-.13],.22,pale,.18)))
     for(let i=0;i<balconies;i++){const y=26.5+i*(balconies>2?9.4:10.6);k.cyl(u,v,y-1.7,y-.9,1.7,stone,{top:2.15});k.cyl(u,v,y-.9,y,2.15,pale,{top:2.65});k.cyl(u,v,y,y+1.1,2.7,marble,{hole:.92});k.at(u,0,v,30,()=>k.box(0,1.66,y+.05,y+1.9,.7,.12,shade))}
     k.cyl(u,v,top-11.8,top-11.3,1.95,pale);k.ball(u,top-1.9,v,.32,.42,.32,gold);k.cone(u,v,top-1.8,top,.13,gold)
   }
   for(const s of [-1,1]){minaret(s*30,1,64,3);minaret(s*30,D-26.5,64,3);minaret(s*30,B-2.6,56,2)}
 }
}
