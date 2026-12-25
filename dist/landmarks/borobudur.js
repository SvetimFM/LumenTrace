// Borobudur: a square foot, four galleries with niches for Buddhas along their walls, three round
// terraces with bells of open stone, and the great stupa. Ahead is the east, where the reliefs begin.
const stone='trachyte #7d7871|716c66|8a857c|66625c',plain='trachyte #777269',pale='trachyte #918b80|858076',dark='trachyte #4f4b46',hole='trachyte #2b2826',floor='trachyte #888378'
const {abs,PI,round}=Math
// Each square level: [half width, height of its floor, top of its outer wall, niches on a side].
const level=[[61.15,0,1.6,0],[57,1.6,4,0],[50.6,4,9.2,26],[45.4,7.6,12.6,26],[40.2,11,15.8,22],[35,14.4,18.8,18],[30.4,17.6,21.3,16]]
const rounds=[[25.6,20.2,32,22.6],[19.6,22,24,16.8],[13.9,23.8,16,11.4]]
// The corners step back twice.
const back=(u,a)=>abs(u)>a*.84?a*.1:abs(u)>a*.66?a*.05:0
export default {
 id:'borobudur',name:'Borobudur',words:'borobudur candi buddhist temple stupa java magelang',city:'Magelang',country:'Indonesia',
 at:[-7.607953,110.203825],heading:89.7,year:825,foot:{w:123,l:123},sea:265,
 source:'UNESCO 592 and Wikipedia (35 m high, base of 123 x 123 m, 72 stupas and 504 Buddhas); outline from OpenStreetMap; the heights of the single terraces are assumed',
 dims:[{what:'height',m:35,along:'y'},{what:'width of the base',m:123,along:'u'},{what:'depth of the base',m:123,along:'v'}],
 view:{eye:[-52,1.7,108],look:[0,12,0],lens:32,hour:7,near:[4,1.7,70]},
 build(k){
   const near=k.level>0
   const step=(a,y0,y1,look)=>{k.box(0,0,y0,y1,2*a,1.32*a,look);k.box(0,0,y0,y1,1.32*a,2*a,look);if(near)k.box(0,0,y0,y1,1.68*a,1.9*a,look);k.box(0,0,y0,y1,1.9*a,1.68*a,look)}
   level.forEach(([a,y0,y1,n],i)=>{
     const h=n?level[i][1]+1.2:y1
     step(a,i?y0-1.7:0,near?y1-(n?1.9:0):y1-.5,near?stone:plain)
     if(!near)return
     // Mouldings, a cornice, and on it the niches, each with its own small stupa.
     step(a+.35,y0,y0+.5,pale);step(a+.3,y1-(n?2.2:.4),y1-(n?1.9:0),pale)
     if(!n)return
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
       for(let j=0;j<n;j++){const u=(j-(n-1)/2)*2*a/n;if(abs(u)<2.6)continue;const b=a-back(u,a)-.8,y=y1-1.9
         k.box(u,b,y,y+1.75,1.75,1.5,stone);k.box(u,b+.74,y+.2,y+1.3,.8,.06,hole);k.cone(u,b,y+1.6,y+3,.72,pale)
         if(i<4)k.box(u+a/n,b-.1,y,y+1.05,2*a/n-1.6,.8,stone)}
       // Panels of reliefs along the walls.
       const m=round(a/2.6);for(let j=0;j<m;j++){const u=(j-(m-1)/2)*2*a/m;if(abs(u)<3)continue;k.box(u,a-back(u,a)+.02,y0+.75,y1-2.5,2*a/m*.72,.14,j%2?dark:pale)}
     })
   })
   // Stairs on four sides, with gates that wear a mask over their arch.
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     if(!near){k.wedge(0,46,0,20,5,32,plain);return}
     for(let i=1;i<level.length;i++){const [a,y0]=level[i],y=i<2?0:level[i-1][1],h=y0-y,run=Math.min(5.4,h*1.15+.6);for(let j=0;j<5;j++)k.box(0,a+run*(1-j/5)/2-.2,y+h*j/5,y+h*(j+1)/5,2.9,run*(1-j/5)+.4,j%2?pale:floor);for(const s of [-1,1])k.wedge(s*1.85,a+run/2,y,y0+.3,.8,run+.3,dark)
       if(i>1&&i<6){const Y=y0;k.at(0,Y,a-1.3,0,()=>{for(const s of [-1,1])k.box(s*1.75,0,0,3.1,1.1,2,stone);k.arch(0,1,0,2.4,4.1,4.6,2.4,2,stone,{piers:false,n:2});k.box(0,1.02,3.1,4.2,1.5,.3,pale);k.pyramid(0,0,4.1,1.5,3.6,1.9,stone);k.cone(0,0,5.2,6.6,.5,pale)})}}
   })
   // ---- three round terraces with bells one can look into
   rounds.forEach(([r,y,n,at],i)=>{
     k.cyl(0,0,y-3,y,r,near?floor:plain);if(near){k.cyl(0,0,y-.35,y,r+.35,pale);k.cyl(0,0,y-1.6,y-1.2,r+.4,pale)}
     const m=near?n:[14,10,8][i]
     k.at(0,y,0,0,()=>k.ring(m,at,()=>{
       if(!near){k.cone(0,0,0,3.7,1.9,plain);return}
       k.cyl(0,0,0,.45,1.85,pale,{top:1.7});k.cyl(0,0,.45,1.3,1.5,stone);k.ball(0,1.3,0,1.5,1.25,1.5,stone);k.box(0,0,2.4,2.85,.72,.72,pale);k.cone(0,0,2.8,3.75,.3,stone)
       // Openings: diamonds below, squares on the innermost terrace.
       for(const [h,o,s] of [[.72,1.5,8],[1.25,1.5,8]])for(let j=0;j<s;j++)if(k.level>1||j%2===(h>1?1:0)||i>2)k.at(0,h,0,360*(j+(h>1?.5:0))/s,()=>k.box(0,o-.02,-.17,.17,.3,.12,hole))
     },{from:180/m,to:180/m+360}))
   })
   // ---- the great stupa in the middle
   const y=23.8;k.cyl(0,0,y,y+.9,8.6,near?pale:plain,{top:8.2});if(near){k.cyl(0,0,y+.9,y+1.5,7.7,stone);k.at(0,0,0,0,()=>k.ring(28,7.6,()=>k.ball(0,y+1.1,0,.75,.42,.35,pale)))}
   k.revolve(0,0,near?[[y+.9,7.2],[y+3.4,7.1],[y+4.8,6.6],[y+5.9,5.5],[y+6.6,4],[y+6.9,2.4]]:[[y+.9,7.2],[y+4,7],[y+6.9,2.6]],plain);if(near)k.cyl(0,0,y+2.6,y+3,7.3,pale)
   k.box(0,0,y+6.6,y+7.9,3.4,3.4,near?pale:plain);k.cyl(0,0,y+7.8,35,1.15,near?stone:plain,{top:.62})
 }
}
