// Angkor Wat: three galleries, one above the other, and on the highest terrace five towers in
// the form of lotus buds. It looks to the west. The moat and the causeway are not drawn.
const stone='sandstone #9b9080|91877a|a59a88|8a8173',plain='sandstone #978c7d',dark='sandstone #6f675c',pale='sandstone #b0a591|a69b88',roof='sandstone #827a6e|78716a|8b8275',hole='sandstone #29241f'
const {sin,cos,PI}=Math
// How the towers draw in: a share of the width at each tier.
const bud=[1,.985,.95,.89,.81,.71,.59,.45,.29]
export default {
 id:'angkor-wat',name:'Angkor Wat',words:'angkor wat temple siem reap khmer cambodia vishnu',city:'Siem Reap',country:'Cambodia',
 at:[13.412476,103.866882],heading:270.6,year:1150,foot:{p:[[-96,112],[-9,112],[-9,128],[9,128],[9,112],[96,112],[96,-112],[-96,-112]]},sea:25,
 source:'APSARA National Authority and UNESCO 668 (central tower 65 m above the ground, third gallery 187 x 215 m); M. Glaize, Les monuments du groupe d Angkor, 1944',
 dims:[{what:'height',m:65,along:'y'},{what:'width of the outer gallery, north to south',m:187,along:'u',from:5,to:7},{what:'depth of the outer gallery',m:215,along:'v',from:5,to:7}],
 view:{eye:[-34,1.7,250],look:[0,24,0],lens:45,hour:16.5,near:[4,1.7,134]},
 build(k){
   const near=k.level>0
   // A tower: tiers with set-back corners, teeth on their edges and a lotus at the top.
   const tower=(u,v,y,w,h,cella=h*.24)=>k.at(u,0,v,0,()=>{
     const y0=y+cella,rise=h-cella,n=near?9:3
     if(!near){k.box(0,0,y,y0,w,w,plain);k.cyl(0,0,y0,y0+rise*.5,w*.56,plain,{top:w*.46});k.cone(0,0,y0+rise*.5,y+h,w*.46,plain);return}
     k.box(0,0,y,y0,w*.8,w*.8,stone)
     // Porches on four sides, two gables deep.
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{k.box(0,w*.44,y,y+cella*.8,w*.5,w*.32,stone);k.gable(0,w*.44,y+cella*.8,cella*.42,w*.6,w*.36,pale);k.box(0,w*.61,y+cella*.08,y+cella*.6,w*.2,.12,hole);k.box(0,w*.57,y,y+cella*.62,w*.38,w*.12,pale);k.gable(0,w*.56,y+cella*.62,cella*.34,w*.46,w*.16,pale)})
     let at=y0
     for(let i=0;i<n;i++){
       const t=rise*.9/n*(1.22-.05*i),a=w*bud[i]*.98
       k.box(0,0,at,at+t*.72,a,a*.62,stone);k.box(0,0,at,at+t*.72,a*.62,a,stone);k.box(0,0,at,at+t*.72,a*.83,a*.83,stone)
       k.box(0,0,at+t*.72,at+t,a*1.05,a*.66,roof);k.box(0,0,at+t*.72,at+t,a*.66,a*1.05,roof)
       if(i<7)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{k.pyramid(0,a*.5,at+t*.95,t*.75,a*.3,a*.1,pale);for(const s of [-1,1])k.pyramid(s*a*.42,a*.42,at+t*.7,t*.8,a*.13,a*.13,pale)})
       at+=t
     }
     k.cyl(0,0,at-.2,y+h-rise*.06,w*.16,pale,{top:w*.1});k.cone(0,0,y+h-rise*.08,y+h,w*.09,pale)
   })
   // A gallery between two points: a wall on one side, square pillars on the other, a vault above.
   const gallery=(u0,v0,u1,v1,y,wide,high,every,{pillars=true}={})=>{
     const l=Math.hypot(u1-u0,v1-v0),turn=Math.atan2(-(v1-v0),u1-u0)*180/PI
     k.at((u0+u1)/2,0,(v0+v1)/2,turn,()=>{
       if(!near){k.box(0,0,y,y+high,l,wide,dark);k.gable(0,0,y+high,wide*.55,wide,l,plain,{turn:90});return}
       k.box(0,-wide*.18,y,y+high,l,wide*.5,plain);k.box(0,0,y+high*.86,y+high,l,wide,pale)
       k.bar([-l/2,y+high+.1,-wide*.1],[l/2,y+high+.1,-wide*.1],wide*.4,roof);k.bar([-l/2,y+high-.1,wide*.24],[l/2,y+high-.1,wide*.24],wide*.26,plain)
       k.box(0,-wide*.1,y+high+wide*.4,y+high+wide*.4+.35,l,.3,pale)
       k.box(0,wide*.08,y+high*.1,y+high*.8,l-1,.1,hole)
       const n=Math.round(l/every)
       if(pillars)for(let i=0;i<=n;i++)k.box(-l/2+l*i/n,wide*.44,y,y+high*.88,.62,.62,pale)
       else for(let i=0;i<n;i++)k.box(-l/2+l*(i+.5)/n,wide*.09,y+high*.2,y+high*.72,1.5,.16,dark)
     })
   }
   // A pavilion where galleries meet, with crossed roofs and gables of flames.
   const pavilion=(u,v,y,w,h,turn=0)=>k.at(u,0,v,turn,()=>{
     if(!near){k.box(0,0,y,y+h*1.25,w*.9,w*.9,plain);return}
     k.box(0,0,y,y+h,w*.62,w,near?stone:plain);k.box(0,0,y,y+h,w,w*.62,near?stone:plain)
     for(const t of [0,90])k.gable(0,0,y+h,w*.3,w*.62,w*1.02,roof,{turn:t})
     if(near)for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{k.box(0,w*.5,y,y+h*.7,w*.22,.2,hole);for(const s of [-1,1])k.box(s*w*.17,w*.52,y,y+h*.78,.6,.6,pale);k.gable(0,w*.5,y+h*.8,w*.26,w*.5,.7,pale)})
   })
   // Steps with cheeks, up to a terrace.
   const stair=(u,v,turn,y0,y1,w,run,n)=>k.at(u,0,v,turn,()=>{for(let i=0;i<n;i++)k.box(0,run/2*(1-i/n),y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n,w,run*(1-i/n),i%2?plain:pale);for(const s of [-1,1])k.wedge(s*(w/2+.5),run/2,y0,y1,1,run,dark)})
   // A terrace in mouldings that draw in.
   const terrace=(u,v,y0,y1,w,l,n,step)=>{for(let i=0;i<n;i++){const o=step*i;k.box(u,v,y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n,w-2*o+(near&&i%2?.7:0),l-2*o+(near&&i%2?.7:0),near?stone:plain)}}
   // ---- the first terrace and the great gallery of the reliefs
   terrace(0,0,0,3.6,191,219,near?4:1,.55)
   const G=[87.2,101.2]
   for(const [a,b,c,d] of !near?[[-G[0],G[1],G[0],G[1]],[G[0],G[1],G[0],-G[1]],[G[0],-G[1],-G[0],-G[1]],[-G[0],-G[1],-G[0],G[1]]]:[[-G[0]+8,G[1],-22,G[1]],[22,G[1],G[0]-8,G[1]],[G[0],G[1]-8,G[0],8],[G[0],-8,G[0],8-G[1]],[G[0]-8,-G[1],8,-G[1]],[-8,-G[1],8-G[0],-G[1]],[-G[0],8-G[1],-G[0],-8],[-G[0],8,-G[0],G[1]-8]])gallery(a,b,c,d,3.6,6.2,4,b===G[1]&&d===G[1]?3:6)
   for(const s of [-1,1])for(const t of [-1,1])pavilion(s*(G[0]-3.4),t*(G[1]-3.4),3.6,13,5.4)
   for(const s of [-1,1])pavilion(s*G[0],0,3.6,12,5,90);pavilion(0,-G[1],3.6,13,5.4)
   // The western entrance with its three porches, and the terrace of honour.
   for(const u of [-17,0,17])pavilion(u,G[1]+(u?0:1.5),3.6,u?10:14,u?5.2:6.6)
   k.box(0,G[1]+16,0,2.3,17,21,near?stone:plain)
   if(near){k.box(0,G[1]+16,2.3,2.6,17.6,21.6,pale);for(let i=0;i<9;i++)for(const s of [-1,1])k.cyl(s*7.6,G[1]+7.5+i*2.4,0,2,.26,pale);for(const t of [90,-90])stair(t>0?8.5:-8.5,G[1]+16,t,0,2.3,4,3,6);stair(0,G[1]+26.4,0,0,2.3,5,3.4,7);for(const u of [-17,17])stair(u,G[1]+5.6,0,0,3.6,4,4.4,8);for(const s of [-1,1])for(const v of [22,27])k.limb([s*4.2,2.6,G[1]+v],[s*4.2,4.1,G[1]+v+.4],.55,dark,{top:.3})}
   // ---- the cloister in the form of a cross, between the first and the second gallery
   k.box(0,73,3.6,6.4,46,46,near?stone:plain)
   for(const u of [-20,0,20])gallery(u,96,u,52,6.4,5.4,4,4.4);if(near)gallery(-20,73,20,73,6.4,5.4,4,4.4)
   for(const s of [-1,1]){k.box(s*58,82,3.6,6,14,22,near?stone:plain);k.box(s*58,82,6,10,8,18,plain);k.gable(s*58,82,10,3,9,19,roof)}
   // ---- the second gallery, on its own terrace, with towers at its corners that have lost their tops
   terrace(0,-12,3.6,11.4,104,119,near?5:1,.5)
   const S=[47,54]
   for(const [a,b,c,d] of [[-S[0]+5,S[1],S[0]-5,S[1]],[S[0],S[1]-5,S[0],5-S[1]],[S[0]-5,-S[1],5-S[0],-S[1]],[-S[0],5-S[1],-S[0],S[1]-5]])gallery(a,b-12,c,d-12,11.4,5,3.8,4.6,{pillars:false})
   for(const s of [-1,1])for(const t of [-1,1])k.at(s*S[0],0,t*S[1]-12,0,()=>{if(!near){k.box(0,0,11.4,20,8,8,plain);return}pavilion(0,0,11.4,9.5,5);for(let i=0;i<4;i++){const w=7.6-i*.9;k.box(0,0,17+i*1.8,18.8+i*1.8,w,w*.7,near?stone:plain);k.box(0,0,17+i*1.8,18.8+i*1.8,w*.7,w,near?stone:plain)}})
   pavilion(0,S[1]-12,11.4,10,5);if(near)for(const s of [-1,1])stair(s*14,S[1]-9.4,0,6.4,11.4,3.6,4.6,8)
   // ---- the Bakan: a base of 11 m, as steep as a wall, with three stairs on each side
   terrace(0,-12,11.4,23,65,65,near?9:2,near?.3:.8)
   if(near)k.at(0,0,-12,0,()=>{for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{for(const u of [-24.5,0,24.5])stair(u,29.6,0,11.4,23,u?3.6:4.4,6,14)})})
   k.at(0,0,-12,0,()=>{
     const B=26.5
     for(let q=0;q<4;q++)k.at(0,0,0,90*q,()=>{
       if(near){gallery(-B+5,B,-5,B,23,4.6,3.6,3.2);gallery(5,B,B-5,B,23,4.6,3.6,3.2);gallery(0,B-4,0,8,23,4.4,3.8,3.6)} else gallery(-B,B,B,B,23,4.6,3.6,3)
       if(near)pavilion(0,B,23,8.6,5)
     })
     for(const s of [-1,1])for(const t of [-1,1])tower(s*B,t*B,23,10.4,23.5)
     tower(0,0,23,15.4,42,11.5)
   })
 }
}
