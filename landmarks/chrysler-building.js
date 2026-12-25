// The Chrysler Building. A shaft of white and grey brick, and on it seven terraces of
// arches in stainless steel on each side, with triangular windows, that run out into a needle.
const white='brick-painted #dcd8cd',grey='brick-stock #6d6b69',steel='stainless-steel #c9cccf',seam='stainless-steel #9da1a5',dark='glass-tinted #22282e',black='granite-grey #26241f'
// Each terrace: [half its width, its top, distance of its face from the axis]
const crown=[[6.7,226.6,14.7],[7.9,229.8,13.4],[9.1,235,11.9],[9.5,241.8,10.4],[8.3,249,8.8],[6.5,256,7],[4.8,262.5,5.2],[3.7,267.8,4],[2.7,272.4,2.9]]
export default {
 id:'chrysler-building',name:'Chrysler Building',words:'chrysler new york art deco skyscraper',city:'New York',country:'USA',
 at:[40.751596,-73.975340],heading:299,year:1930,foot:{p:[[-30.7,31.4],[30.7,31.4],[30.7,-31.2],[-30.7,-19.6]]},sea:14,
 source:'Landmarks Preservation Commission, report LP-0992, 1978 (1,046 feet; lot of 201 feet on Lexington Avenue, 205 on 43rd and 167 on 42nd Street); parts in OpenStreetMap',
 dims:[{what:'height',m:318.9,along:'y'},{what:'front to Lexington Avenue',m:61.3,along:'u',from:0,to:40},{what:'front to 43rd Street',m:62.5,along:'v',from:0,to:40}],
 view:{eye:[-250,1.7,-150],look:[0,170,0],lens:28,hour:10,near:[0,1.7,37]},
 build(k){
   const near=k.level>0,wall=(u,v,y0,y1,W,L,style='punched')=>{k.wall(u,v,y0,y1,W,L,white,{style,rise:3.5,pitch:2.7,use:'office'});k.box(u,v,y1,y1+.9,W+.2,L+.2,near?grey:white)}
   // The base is an H: two wings to the side streets, the tower between them. The lot narrows behind.
   for(const s of [-1,1]){
     const back=s>0?-31.2:-19.6
     k.at(s*21.4,0,0,0,()=>{
       wall(0,(31.3+back)/2,12.5,50,18.5,31.3-back);k.box(0,(31.3+back)/2,0,12.5,18.6,31.3-back,near?black:white)
       wall(-s*2,0,50,68,12.4,50);wall(-s*3.6,0,68,82,9.4,45)
       if(near)for(const [a,b,t] of [[31.3-back,9.3,90*s],[18.5,31.3,0],[18.5,-back,180]])k.at(t===90*s?0:0,0,t===90*s?(31.3+back)/2:0,t,()=>{
         const n=Math.round(a/5.4)
         for(let i=0;i<n;i++){const u=(i+.5-n/2)*a/n;k.box(u,b+.05,.6,5,a/n-1.5,.12,dark);k.box(u,b+.1,5,5.5,a/n-1.3,.3,steel);k.box(u,b+.05,6.6,11.6,a/n-2,.12,dark);for(const m of [-1,0,1])k.box(u+m*(a/n-2)/3,b+.12,6.6,11.6,.1,.1,steel)}
         k.box(0,b,12.2,13.4,a+.2,.5,'marble-white #d4cebf')
         // White piers and grey bands between the windows of the wings.
         const m=Math.round(a/2.7);for(let i=0;i<=m;i+=2)k.box((i/m-.5)*(a-.5),b+.08,13.4,50,.55,.3,white)
         for(let y=16;y<49;y+=3.5)k.box(0,b+.03,y-.9,y-.2,a-.3,.14,grey)
       })
     })
   }
   k.box(0,0,0,15,25.4,29,near?black:white)
   k.at(.7,0,-.3,0,()=>{
     // The shaft: the middle of each side stands out and has windows in upright strips, the corners have grey bands.
     wall(0,0,14,185,35,28.4);wall(0,0,185,199,29,28);wall(0,0,184,199,35,19)
     if(near)for(const [W,L,mid,t] of [[35,28.4,18,0],[28.4,35,15,90]])for(const b of [0,180])k.at(0,0,L/2,0,()=>k.at(0,0,-L/2,t+b,()=>{
       const n=6
       for(let i=0;i<=n;i++)k.box((i/n-.5)*mid,L/2+.15,t?68:50,199,1.25,.9,white)
       for(let i=0;i<n;i++)k.box(((i+.5)/n-.5)*mid,L/2+.02,t?68:50,198,.5,.5,grey)
       // Dark brick around the corners, floor by floor.
       for(let y=86;y<184;y+=3.5)for(const s of [-1,1])k.box(s*(W+mid)/4,L/2+.03,y,y+1.1,(W-mid)/2,.12,grey)
       // Black arches at the top of the strips, below the eagles.
       k.box(0,L/2+.2,192,198.6,mid+1.3,1,white);for(let i=0;i<n;i++){k.box(((i+.5)/n-.5)*mid,L/2+.6,185,195,1.25,.35,dark);k.disc(((i+.5)/n-.5)*mid,195,L/2+.6,.62,.35,dark)}
     }))
     // At the 31st floor a frieze of motor cars, and caps of radiators with wings on the corners.
     k.box(0,0,87,90.5,37.6,31,near?grey:white)
     for(const u of [-1,1])for(const v of [-1,1]){
       k.cyl(u*17.9,v*14.6,83,91,2.7,near?white:grey)
       if(near)k.at(u*18.6,0,v*15.3,u*(v>0?45:135),()=>{
         k.cyl(0,.6,90.6,92,2.2,steel);k.cyl(0,.6,92,93.4,1.2,steel);k.ball(0,93.6,.6,.8,.7,.8,steel)
         for(const s of [-1,1])for(let i=0;i<3;i++)k.beam([s*1.6,91.4+i*.6,.4],[s*(4.6-i*.8),92.6+i*.9,-1.6],.3,steel,.7)
       })
     }
     if(near)for(const [W,L,t] of [[37.6,31,0],[31,37.6,90]])for(const b of [0,180])k.at(0,0,0,t+b,()=>{for(let i=0;i<9;i++){k.disc((i-4)*W/10,88.7,L/2+.05,.95,.2,steel,{hole:.55});k.disc((i-4)*W/10,88.7,L/2+.08,.35,.2,steel)}k.box(0,L/2+.05,87.1,87.5,W,.3,white);k.box(0,L/2+.05,90,90.4,W,.3,white)})
     // Eagles look out from the 61st floor, two at each corner.
     k.box(0,0,198.6,200,35.6,28.8,steel)
     if(near)for(const u of [-1,1])for(const v of [-1,1])for(const [x,z,t] of [[u*17.6,v*10.4,90*u],[u*12.6,v*14.3,v>0?0:180]])k.at(x,0,z,t,()=>{
       k.beam([0,199,-1.2],[0,199.7,2.6],1.15,steel,1.3);k.ball(0,200.2,2.9,.62,.62,.85,steel);k.cone(0,3.7,199.4,200.4,.28,steel);for(const s of [-1,1])k.beam([s*.8,198.4,-.8],[s*1.05,200.4,1],.25,steel,1.6)
     })
     wall(0,0,199.5,218,28,25.4)
     // The crown: every terrace is two vaults that cross.
     for(const [i,[w,top,d]] of crown.entries()){
       if(!near&&i%2)continue
       const b=Math.min(w*1.28,14),mid=top-b,foot=i<3?200:crown[i-2][1]-12
       for(const t of [0,90]){
         const D=t?d+(i<2?1.2:0):d-(i<2?.6:0)
         k.disc(0,mid,0,w,2*D,steel,{turn:t,high:b/w})
         if(mid>foot)k.box(0,0,foot,mid,2*w,2*D-.04,steel,{turn:t})
         if(!near)continue
         for(const h of [0,180])k.at(0,0,0,t+h,()=>{
           // A raised rim, seams that stand like rays, and windows like the teeth of a saw.
           const at=(q,r)=>[w*r*Math.sin(q),mid+b*r*Math.cos(q)],n=i<5?9:i<7?5:3,rim=.13+.02*w
           for(let j=0;j<12;j++){const p=(j/6-1)*1.65,q=((j+1)/6-1)*1.65,[a,y]=at(p,.985),[A,Y]=at(q,.985);k.bar([a,y,D],[A,Y,D],rim,steel)}
           for(let j=0;j<n;j++){
             const q=((j+.5)/n-.5)*2.5,inner=i?.7:.62,x=w*(i>6?.16:i>4?.13:.105),s=Math.sin(q),c=Math.cos(q),[a,y]=at(q,inner),[A,Y]=at(q,.93)
             k.tri([a-x*c,y+x*s*b/w,D+.07],[a+x*c,y-x*s*b/w,D+.07],[A,Y,D+.07],dark)
             k.bar([a-x*1.1*c,y+x*1.1*s*b/w,D+.05],[A,Y,D+.12],.07,steel);k.bar([a+x*1.1*c,y-x*1.1*s*b/w,D+.05],[A,Y,D+.12],.07,steel)
             if(j){const p=(j/n-.5)*2.5;k.bar([...at(p,.55),D],[...at(p,.97),D],.05,seam)}
           }
         })
       }
     }
     // The needle was put up from within in an hour and a half.
     const needle=[[270,2.7],[274,1.95],[279,1.35],[286,.9],[296,.55],[308,.28],[318.9,.06]]
     k.revolve(0,0,near?needle:needle.filter((_,i)=>i%2===0),steel)
     if(near)k.ring(4,0,()=>k.beam([0,272,2.3],[0,296,.5],.35,steel))
   })
   // The entrance to Lexington Avenue: a frame of black granite, three storeys high, like a coffin lid.
   k.box(0,26,0,15.4,24.6,10.6,near?black:white)
   if(near){
     k.box(0,31.2,0,14.8,9.6,.3,dark)
     for(const s of [-1,1]){k.beam([s*4.9,0,31.4],[s*5.9,9.5,31.4],.8,steel,.5);k.beam([s*5.9,9.5,31.4],[s*3.4,14.6,31.4],.8,steel,.5)}
     k.box(0,31.4,14.3,14.9,7.2,.5,steel);k.box(0,31.6,3.4,4.3,10,1.2,steel)
     for(let i=-3;i<=3;i++)k.box(i*1.45,31.42,4.3,14.4-Math.max(0,Math.abs(i)-2)*2.6,.12,.2,steel);for(const y of [6.4,8.5,10.6,12.7])k.box(0,31.41,y,y+.12,9.6-Math.max(0,y-10),.18,steel)
     k.word(0,3.85,32.24,7,.6,.08,'CHRYSLER BUILDING',black)
     for(const u of [-3.4,-1.1,1.1,3.4]){k.box(u,31.5,0,3.3,2,.1,'glass-clear');k.box(u+1.1,31.5,0,3.4,.12,.16,steel)}
     k.close(0,3,31,()=>{for(let i=0;i<9;i++)k.box(0,31.33,1.5+i*1.5,1.53+i*1.5,24.4,.02,'granite-grey #55504a');for(const u of [-3.4,-1.1,1.1,3.4])k.bar([u+.7,1,31.62],[u+.7,1.8,31.62],.03,steel)})
   }
 }
}
