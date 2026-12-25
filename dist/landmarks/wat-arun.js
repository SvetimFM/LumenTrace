// Wat Arun: a steep mountain of set-back terraces covered with porcelain, a tower like a
// maize cob with a trident on top, and four small ones of the same form at the corners.
const pale='ceramic-tile #d3cdbd|cbc4b1|dad5c8|c6c2b4',white='lime-render #e3dfd3',grey='ceramic-tile #b3b1a3',green='ceramic-tile #8b9c86',ochre='ceramic-tile #c0a273',rose='ceramic-tile #b98d78',dark='lime-render #5a554b',gold='gold #d8ad4e',floor='granite-sett #b9b3a6'
export default {
 id:'wat-arun',name:'Wat Arun',words:'wat arun temple of dawn phra prang bangkok ratchawararam',city:'Bangkok',country:'Thailand',
 at:[13.743698,100.488905],heading:72.5,year:1851,foot:{w:54,l:54},sea:3,
 source:'Structurae, Wat Arun (82 m high; others give 67 to 86 m); OpenStreetMap (lowest terrace 54 m wide, central tower 34 m wide at its foot, corner towers 30 m from the middle); heights of the parts are assumed',
 dims:[{what:'height with the trident',m:82,along:'y'},{what:'width of the lowest terrace with its corner towers (map)',m:54,along:'u',from:.6,to:3.9}],
 view:{eye:[34,1.7,92],look:[0,37,0],lens:27,hour:9,near:[5,1.7,40]},
 build(k){
   const near=k.level>0
   // A square whose corners step back.
   const step=(a,y0,y1,look)=>{for(const [p,q] of near?[[1,.56],[.9,.72],[.72,.9],[.56,1]]:[[1,.6],[.7,.9]])k.box(0,0,y0,y1,2*a*p,2*a*q,look)}
   // One storey of a terrace: foot, wall, and a cornice, with a row of figures that carry it.
   const storey=(a,y0,y1,look,n)=>{
     step(a,y0,y1,look);if(!near)return
     const h=y1-y0;step(a+.4,y0,y0+h*.14,white);step(a+.2,y0+h*.14,y0+h*.22,green);step(a+.25,y1-h*.24,y1-h*.14,ochre);step(a+.5,y1-h*.14,y1,white)
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{for(const s of [-1,1])for(let i=0;i<n;i++){const u=s*a*(.27+.29*(n<2?.4:i/(n-1)));k.box(u,a+.2,y0+h*.24,y0+h*.6,.55,.5,i%2?rose:grey);k.ball(u,y0+h*.68,a+.25,.24,.3,.24,white)}
       for(const s of [-1,1])k.box(s*a*.64,a*.9+.12,y0+h*.28,y1-h*.28,.9,.3,i2(s))})
   }
   const i2=s=>s>0?green:rose
   // The cob: rings that swell and then close, each with upright leaves.
   const cob=(y0,y1,r,n,spike)=>{
     const f=t=>r*(t<.3?.94+.06*Math.sin(t/.3*1.57):Math.pow(Math.cos((t-.3)/.7*1.42),.62))
     if(!near){k.cyl(0,0,y0,y0+(y1-y0)*.55,r*1.05,pale.split('|')[0],{top:r*.8});k.cyl(0,0,y0+(y1-y0)*.55,y1,r*.8,pale.split('|')[0],{top:r*.25});k.cone(0,0,y1,y1+spike,r*.12,gold);return}
     for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n,q=f(i/n),h=b-a
       for(const [p,o] of n>6?[[1,.5],[.82,.82],[.5,1]]:[[1,.55],[.55,1]])k.box(0,0,a,b,2*q*p,2*q*o,pale)
       k.cyl(0,0,b-h*.16,b,q*.98,i%2?white:green)
       if(n>6)k.ring(12,q*.9,j=>k.box(0,.1,a+h*.1,a+h*.78,q*.2,q*.16,j%3?grey:ochre))}
     // The trident of Indra.
     const s=spike;k.cyl(0,0,y1-.1,y1+s*.2,f(1)*1.0+.05*s,gold,{top:.05*s});k.cyl(0,0,y1+s*.15,y1+s*.9,.03*s,gold);k.cone(0,0,y1+s*.85,y1+s,.045*s,gold)
     for(const [y,w,h] of [[.3,.17,.3],[.52,.12,.24]])for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>k.path([[0,y1+s*y,0],[0,y1+s*(y+.03),s*w],[0,y1+s*(y+h),s*w*1.1]],.017*s,gold))
   }
   // ---- the lowest terrace, with blocks at the corners and before the stairs
   k.box(0,0,0,4.4,48,48,near?white:'lime-render #e3dfd3')
   if(near){k.box(0,0,0,.8,49,49,white);k.box(0,0,3.7,4.4,48.8,48.8,grey);for(const s of [-1,1])for(const [a,b] of [[[s*24,-16],[s*24,16]],[[-16,s*24],[16,s*24]]])k.balustrade(a,b,4.4,white,{high:1.1,every:1.2});k.box(0,0,4.4,4.46,47,47,floor)}
   // ---- the mountain
   const T=[[17,4.4,11.2,6],[14.6,11.2,17.4,5],[12.4,17.4,23.2,4],[10.4,23.2,28.6,3]]
   for(const [a,y0,y1,n] of T)storey(a,y0,y1,pale,n)
   for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
     // The steep stairs, with rails that are easier to hold than to look down from.
     const n=near?15:1
     if(near){for(let i=0;i<n;i++){const t=(i+1)/n;k.box(0,(21.2-9.2*i/n+10)/2,4.4+18.8*i/n,4.4+18.8*t,3.2,21.2-9.2*i/n-10,i%2?white:grey)}
       for(const s of [-1,1]){k.beam([s*1.85,4.6,21.6],[s*1.85,24,12.2],.45,white,1.5)}}
     // ---- a pavilion at the middle of each side, on its own steps
     k.box(0,24.2,0,4.4,11.5,near?4.6:5.4,near?white:'lime-render #e3dfd3')
     if(near){
       for(let i=0;i<8;i++)for(const s of [-1,1])k.box(s*4.2,24.6+(2.3-i*.28)/2+1.5-1.3,.55*i,.55*(i+1),2.4,2.5-i*.28,grey)
       k.box(0,24,4.4,5,6,4.6,white);for(const s of [-1,1])for(const t of [-1,1])k.box(s*2.1,24+t*1.5,5,9,.8,.8,pale)
       k.box(0,23.6,5,9,3.2,2.4,dark);k.box(0,24,9,9.7,6.2,4.8,ochre);k.gable(0,24,9.6,2.4,5.6,5.2,green);k.gable(0,24,9.6,2.2,4.4,6.2,rose,{turn:90})
       k.box(0,24,11,13,1.9,1.9,pale);k.cyl(0,24,13,15.5,.8,white,{top:.4});k.cone(0,24,15.5,18.5,.3,gold)
     }else k.pyramid(0,24,4.4,14.1,6,5,'ceramic-tile #c0a273')
     // ---- a small tower at each corner
     k.at(21.3,0,21.3,0,()=>{
       k.box(0,0,0,4.4,11.4,11.4,near?white:'lime-render #e3dfd3')
       if(near){k.box(0,0,3.8,4.5,11.2,11.2,grey);storey2(4.6,4.4,7.4);storey2(3.8,7.4,10.2);storey2(3.1,10.2,12.8);step(2.3,12.8,17,pale);for(let j=0;j<4;j++)k.at(0,0,0,90*j,()=>{k.filled(0,2.34,13.3,15.2,1.2,dark,{kind:'pointed',n:2});k.gable(0,2.1,16.2,1.6,2,.9,ochre)});step(2.6,16.6,17.2,white)}
       else{k.box(0,0,4.4,12.8,8,8,'ceramic-tile #d3cdbd')}
       k.at(0,0,0,0,()=>cob(near?17:12.8,31,2.15,6,4.5))
     })
   })
   function storey2(a,y0,y1){step(a,y0,y1,pale);step(a+.25,y0,y0+.4,white);step(a+.3,y1-.45,y1,ochre)}
   // ---- the body with a niche on each side, where Indra rides his elephant, and four turrets
   step(8.6,28.6,31,near?white:'lime-render #e3dfd3');step(6.6,31,43.4,pale)
   if(near){
     step(7.2,31,32.2,green);step(7.1,41.4,42.4,ochre);step(7.5,42.4,43.6,white)
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
       k.box(0,7.2,31,38.6,4.6,2,pale);k.filled(0,8.25,32.2,36,2.6,dark,{kind:'pointed',n:4});k.outline(0,8.3,32.2,36,2.8,.18,gold,{kind:'pointed',n:4})
       k.ball(0,33.4,8.35,.9,.8,.6,white);k.limb([0,33.6,8.8],[0,32.5,9],.2,white);k.limb([0,34,8.3],[0,35.4,8.3],.35,green);k.ball(0,36.1,8.3,.3,.36,.3,gold)
       k.gable(0,7.2,38.6,3.4,5.4,2.4,ochre);k.gable(0,7.6,38.4,2.4,3.8,2.2,green);k.cone(0,7.6,41.6,44,.25,gold)
       k.at(6.7,0,6.7,0,()=>{k.box(0,0,28.6,32.4,3.4,3.4,white);k.box(0,0,32.4,38,2.4,2.4,pale);k.box(0,0,37.6,38.4,3,3,ochre);cob(38.4,46,1.25,4,2.6)})
     })
     for(let i=0;i<3;i++){step(6.3-i*.35,43.6+i*1.5,45.1+i*1.5,i%2?green:pale);step(6.7-i*.35,44.7+i*1.5,45.1+i*1.5,white)}
   }else for(const s of [-1,1])for(const t of [-1,1])k.cone(s*6.7,t*6.7,28.6,48.6,1.9,'ceramic-tile #d3cdbd')
   // ---- the great cob and the trident
   cob(near?48:43.4,72.6,5.7,11,9.4)
 }
}
