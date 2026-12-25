// The Empire State Building. A base of five storeys fills the lot, and the tower
// steps back from it. Limestone piers run up without a break, between them windows and grey aluminium.
const lime='limestone #cfc5b2|cac0ac|d3cab8',strip='aluminium #77736b',steel='stainless-steel #b9bbba',dark='glass-tinted #20262c',granite='granite-grey #35322f'
// The tower stands 2.4 m to the right of the middle of its lot.
// [from, to, middle ahead, width, depth, sides with piers: a ahead, b behind, s both sides]
const tiers=[[22,74,0,50.7,71.2,'sab'],[22,75,0,41.5,93.8,'sab'],[74,90,24.8,50.7,21.5,'sa'],[74,115,0,28.6,68,'sab'],[74,255,18.5,41.5,18.9,'sa'],[74,290,0,28.9,18.2,'s'],[255,290,18.5,37.4,15,'sa']]
export default {
 id:'empire-state-building',name:'Empire State Building',words:'esb empire state new york skyscraper king kong',city:'New York',country:'USA',
 at:[40.748442,-73.985659],heading:119,year:1931,foot:{w:60.4,l:129.8},sea:15,
 source:'Landmarks Preservation Commission, report LP-2000, 1981 (lot of 197 by 425 feet, setbacks); Empire State Realty Trust, facts and figures (1,454 feet to the tip, 1,250 to the roof); parts in OpenStreetMap',
 dims:[{what:'height',m:443.2,along:'y'},{what:'width of the lot',m:60.1,along:'u',from:0,to:15},{what:'depth of the lot',m:129.5,along:'v',from:0,to:15}],
 view:{eye:[430,1.7,84],look:[0,205,20],lens:24,hour:9,near:[0,1.7,70]},
 build(k){
   const near=k.level>0
   // One face of a block, w wide and looking ahead: a broad pier, two windows with a thin bar of steel, a broad pier.
   const face=(w,y0,y1)=>{
     const n=Math.max(1,Math.round(w/5.95)),p=w/n
     for(let i=0;i<=n;i++){const end=i===0||i===n;k.box((i-n/2)*p+(end?(i?-.75:.75):0),.1,y0,y1,end?1.7:1.85,.5,lime)}
     for(let i=0;i<n;i++)k.box((i+.5-n/2)*p,.06,y0,y1-1.6,.34,.4,steel)
     k.box(0,.14,y1-1.5,y1+.5,w+.3,.6,lime)
   }
   const block=(y0,y1,v,W,L,sides)=>{
     k.wall(0,v,y0,y1,W,L,near?strip:lime,{style:'punched',rise:3.6,pitch:2.97,use:'office'})
     k.box(0,v,y1,y1+.3,W-.6,L-.6,'limestone #b3aa9a')
     if(!near)return
     if(sides.includes('a'))k.at(0,0,v+L/2,0,()=>face(W,y0,y1))
     if(sides.includes('b'))k.at(0,0,v-L/2,180,()=>face(W,y0,y1))
     if(sides.includes('s'))for(const s of [-1,1])k.at(s*W/2,0,v,90*s,()=>face(L,y0,y1))
   }
   k.at(2.4,0,0,0,()=>{
     for(const [y0,y1,v,W,L,sides] of tiers){block(y0,y1,v,W,L,sides);if(v)k.at(0,0,0,180,()=>block(y0,y1,v,W,L,sides))}
     block(290,309,0,28.9,45.2,'sab')
     // The 86th floor at 320 m with its open deck and fence.
     k.box(0,0,309,319.6,26.6,42.6,lime);k.box(0,0,319.6,320.9,27,43,lime)
     k.box(0,0,320,325,20.4,36.4,dark);k.box(0,0,325,326.2,21.4,37.4,steel);k.box(0,0,326.2,330.5,17,30,lime)
     if(near)for(const [W,L,t] of [[27,43,0],[43,27,90]])for(const s of [0,180])k.at(0,0,0,t+s,()=>{
       k.box(0,L/2-.2,323.3,323.42,W,.1,steel);for(let i=0;i<14;i++)k.box((i-6.5)*W/14,L/2-.2,320.9,323.4,.09,.09,steel)
       for(let i=0;i<7;i++)k.box((i-3)*W/7,L/2+.15,310,319,1.9,.5,lime)
     })
     // The mast for airships that never came: glass between four wings of metal, a lantern, a cone.
     k.box(0,0,330.5,334,13.6,13.6,steel);k.cyl(0,0,334,364,4.7,dark);k.cyl(0,0,364,366,5.9,steel);k.cyl(0,0,366,369,5.4,dark);k.cyl(0,0,369,370,5.9,steel)
     k.cyl(0,0,370,373.6,4.9,dark);k.cyl(0,0,373.6,374.4,5.2,steel);k.cyl(0,0,374.4,381,4.7,steel,{top:1.9})
     for(let t=0;t<4;t++)k.at(0,0,0,45+90*t,()=>{
       k.box(0,4.7,330.5,347,2.1,3.4,steel);k.box(0,4.4,347,356,1.9,2.4,steel);k.box(0,4.2,356,364,1.7,1.6,steel)
       if(near){k.box(0,5.7,330.5,340,1.5,3,steel);for(const s of [-1,1])k.box(s*2.4,4.35,334,363,.18,.4,steel)}
     })
     if(near)for(let i=0;i<9;i++)k.cyl(0,0,337+i*3,337.4+i*3,4.82,steel)
     // The aerials.
     k.cyl(0,0,381,386,1.7,'steel-painted #8f8f8c');k.cyl(0,0,386,403,1.15,'steel-painted #a5a5a1',{top:.95});k.cyl(0,0,403,421,.75,'steel-painted #a5a5a1');k.cyl(0,0,421,437,.42,'steel-painted #b5b5b0');k.cyl(0,0,437,443.2,.12,steel)
     if(near){for(let i=0;i<9;i++)k.ring(4,1.35,()=>k.box(0,0,387+i*1.8,388.2+i*1.8,1.3,.2,steel));for(const y of [386,403,421])k.cyl(0,0,y,y+.5,1.9,'steel-painted #8f8f8c');for(let i=0;i<6;i++)k.ring(3,.9,()=>k.box(0,0,405+i*2.6,406.6+i*2.6,.9,.16,steel))}
   })
   // The base: shops, four storeys of offices, a plain parapet.
   k.wall(0,0,5.6,21.4,59.2,128.6,near?strip:lime,{style:'punched',rise:3.95,pitch:2.95,use:'office'})
   k.box(0,0,0,5.6,59,128.4,near?dark:lime);k.box(0,0,21.4,22.8,60,129.4,lime)
   if(!near)return
   for(const [W,L,t] of [[60.1,129.5,0],[129.5,60.1,90]])for(const back of [0,180])k.at(0,0,0,t+back,()=>{
     const n=Math.round(W/5.9),p=W/n,front=!t&&!back
     for(let i=0;i<=n;i++){const end=!i||i===n;if(front&&Math.abs(i-n/2)<2)continue
       k.box((i-n/2)*p+(end?(i?-.9:.9):0),L/2-.35,1.1,21.4,end?1.8:1.7,.7,lime);k.box((i-n/2)*p+(end?(i?-.92:.92):0),L/2-.33,0,1.1,end?1.84:2,.74,granite)}
     for(let i=0;i<n;i++){const u=(i+.5-n/2)*p;if(front&&Math.abs(u)<9)continue
       k.box(u,L/2-.42,6,21.4,.34,.4,steel);k.box(u,L/2-.45,4.5,6.1,p,.5,lime);k.box(u,L/2-.6,3.5,4.5,p,.3,steel);k.box(u,L/2-.62,0,.6,p,.4,granite)}
     k.box(0,L/2-.2,20.2,21.5,W,.5,lime);k.box(0,L/2-.12,22.5,22.95,W+.24,.5,lime)
     // The entrance to Fifth Avenue: three tall windows between pillars that carry eagles.
     if(front){
       for(const s of [-1,1]){
         k.box(s*7.7,L/2-.5,0,17.6,3.4,1.4,lime);k.cyl(s*3,L/2+.1,1.2,13.6,.85,lime);k.box(s*3,L/2-.1,0,1.2,2.1,1.8,granite);k.box(s*3,L/2-.1,13.6,14.6,2.2,1.8,lime)
         k.ball(s*3,15.5,L/2+.2,.55,1.05,.5,lime);k.ball(s*3,16.6,L/2+.45,.28,.3,.36,lime);for(const m of [-1,1])k.ball(s*3+m*.75,15.5,L/2,.24,1.1,.4,lime)
       }
       k.box(0,L/2-1,3.4,14.6,14,.4,dark);k.box(0,L/2-.6,14.6,20.2,15,1,lime);k.box(0,L/2-.4,0,3.2,3.4,.5,'glass-clear');k.box(0,L/2-.2,3.2,3.9,5,1.1,steel)
       k.word(0,18.6,L/2+.02,13,.95,.14,'EMPIRE STATE','stainless-steel #a8946a')
       for(let i=-4;i<=4;i++)k.box(i*1.45,L/2-.75,3.9,14.6,.12,.2,steel);for(let i=1;i<5;i++)k.box(0,L/2-.75,3.9+i*2.1,4.1+i*2.1,14,.16,steel)
       for(const u of [-5.4,5.4])k.box(u,L/2-.5,0,3,2.6,.3,'glass-clear');for(const u of [-1.7,0,1.7,-4.1,-6.7,4.1,6.7])k.box(u,L/2-.1,0,3.1,.12,.12,steel)
     }
   })
   // Joints of the granite and the limestone, and frames of the shop windows.
   k.close(0,3,64,()=>{
     for(let i=0;i<14;i++)k.box(0,64.76,7+i*.9,7.03+i*.9,18.6,.02,'limestone #978d7c')
     for(let i=-5;i<5;i++)if(Math.abs(i+.5)>1.6)for(const d of [-1,1])k.box((i+.5)*6.01+d*1.25,64.35,.6,3.5,.08,.12,steel)
   })
 }
}
