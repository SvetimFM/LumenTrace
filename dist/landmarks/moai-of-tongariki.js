// Ahu Tongariki on Easter Island: fifteen statues on one platform with their backs to the sea.
// Ahead is inland. Only the second from the right has its red topknot back.
const tuff='sandstone #8f8270|867966|988a76|7d705e',plain='sandstone #8a7d6b',light='sandstone #9b8d79|a39681',shade='sandstone #5b5145',basalt='granite-grey #6f6a62|625d56|7c776d|58534c',flat='granite-grey #6b665e',poro='granite-grey #85806f|7a7568|918b7c',scoria='sandstone #8c4a37|7e4030',grass='lawn #8a8a52'
export default {
 id:'moai-of-tongariki',name:'Ahu Tongariki',words:'moai tongariki easter island rapa nui isla de pascua statues heads ahu',city:'Hanga Roa',country:'Chile',
 at:[-27.125788,-109.276965],heading:301,year:1400,foot:{w:201,l:19},sea:12,
 source:'Imagina Rapa Nui, Ahu Tongariki (14 m in all, statues of 5.6 to 8.7 m, the highest is the fifth from the right, 200 m with the wings, back wall of 4 m); the height of each other statue is assumed',
 dims:[{what:'height with the topknot',m:14,along:'y'},{what:'length with both wings',m:200,along:'u'}],
 view:{eye:[-34,1.7,46],look:[0,6.5,0],lens:26,hour:17,near:[-22,1.7,17]},
 build(k){
   const near=k.level>0
   // ---- the platform: a wall of fitted basalt towards the sea, a ramp with rows of round stones ahead
   k.box(0,-1.6,0,3.7,98,6.6,near?basalt:flat);k.wedge(0,6.2,0,2.6,98,9,grass)
   for(const s of [-1,1]){k.at(s*74.5,0,-1.6,s*90,()=>k.wedge(0,0,0,2.6,6.4,51,near?basalt:flat));if(near)k.at(s*72,0,5.6,s*90,()=>k.wedge(0,0,0,1.5,7.6,46,grass))}
   if(near){
     for(let i=0;i<44;i++)for(const [y0,y1] of [[.02,1.5],[1.55,2.8],[2.85,3.72]])if(k.random()<.8){const u=(i-21.5)*2.2+.4*k.random();k.box(u,-4.86,y0,y1-.12*k.random(),1.5+.6*k.random(),.24+.16*k.random(),basalt)}
     for(let i=0;i<56;i++)k.box((i-27.5)*1.74,1.75,2.5,3.62+.16*k.random(),1.6,.5,basalt)
     for(let r=0;r<4;r++)for(let i=0;i<48;i++)k.ball((i-23.5)*2.03+.5*k.random(),2.45-r*.62,2.7+r*2.15,.62,.2,.42,poro)
     for(const s of [-1,1])for(let i=0;i<34;i++){const t=k.random();k.ball(s*(49.5+48*t),2.6*(1-t)*.96,-4.6+6.2*k.random(),.5+.5*k.random(),.25,.4+.3*k.random(),poro)}
   }
   // ---- a statue: long head with a heavy brow, arms along its sides, hands below the belly
   const moai=(u,h,wide,top)=>k.at(u,3.68,-1.5,near?4*(k.random()-.5):0,()=>{
     const p=(a,b,c)=>[a*h*wide,b*h,c*h]
     k.box(0,0,0,.32,.56*h*wide,.36*h,near?basalt:flat)
     if(!near){k.cyl(0,0,.3,.56*h,.21*h*wide,plain,{deep:.62/wide});k.box(0,.02*h,.54*h,h,.23*h*wide,.21*h,plain);if(top)k.cyl(0,0,h,h+top,.16*h,scoria.split('|')[0]);return}
     k.cyl(0,0,.3,.42*h,.2*h*wide,tuff,{top:.225*h*wide,deep:.62/wide});k.cyl(0,0,.42*h,.57*h,.225*h*wide,tuff,{top:.11*h*wide,deep:.62/wide})
     k.ball(0,.2*h,.06*h,.15*h*wide,.13*h,.1*h,tuff);k.ball(0,.42*h,.05*h,.17*h*wide,.07*h,.1*h,tuff)
     // The head: [height, half width, face, back of the head].
     const skin=['#8f8270','#867966','#988a76'].map(c=>'sandstone '+c)
     const line=[[.53,.1,.06,-.09],[.585,.108,.125,-.085],[.63,.116,.145,-.085],[.69,.12,.128,-.088],[.79,.116,.112,-.092],[.865,.106,.082,-.096],[.895,.118,.132,-.1],[.955,.112,.12,-.102],[1,.092,.085,-.09]].map(([y,w,f,b])=>[p(w*.5,y,f),p(-w*.5,y,f),p(-w,y,f-.055),p(-w,y,b+.05),p(-w*.6,y,b),p(w*.6,y,b),p(w,y,b+.05),p(w,y,f-.055)])
     for(let j=1;j<line.length;j++)k.loft([line[j-1],line[j]],j===5?shade:skin[Math.floor(3*k.random())]);k.loft([line[8],line[8].map(([a,b,c])=>[a*.4,b+.012*h,c*.4])],skin[0],{cap:true})
     // Nose, lips, ears.
     k.beam(p(0,.885,.115),p(0,.735,.178),.05*h*wide,light,.05*h);for(const s of [-1,1]){k.ball(s*.026*h*wide,.735*h,.155*h,.022*h,.02*h,.028*h,tuff);k.box(s*.124*h*wide,0,.67*h,.9*h,.022*h,.06*h,light,{turn:0});k.ball(s*.055*h*wide,.852*h,.075*h,.032*h*wide,.018*h,.016*h,shade)}
     k.box(0,.132*h,.672*h,.69*h,.1*h*wide,.036*h,light);k.box(0,.134*h,.648*h,.665*h,.092*h*wide,.036*h,light)
     // Arms, with long fingers that meet.
     for(const s of [-1,1]){k.limb(p(s*.188,.45,0),p(s*.188,.22,.02),.045*h,tuff,{top:.04*h});k.limb(p(s*.188,.22,.02),p(s*.17,.1,.09),.038*h,tuff,{top:.03*h});k.limb(p(s*.17,.1,.095),p(s*.04,.085,.155),.024*h,light,{top:.014*h})}
     if(top){k.cyl(0,.01*h,1.005*h,1.005*h+top*.86,.155*h,scoria,{top:.15*h});k.cyl(0,.01*h,1.005*h+top*.86,h+top,.09*h,scoria)}
   })
   // From left to right for whoever stands before them.
   const row=[[6.1,1],[6.7,.98],[5.6,1.08],[7.1,.95],[7.3,1],[6.4,1.06],[7.7,.96],[6.9,1.02],[7.5,.97],[6.6,1.05],[8.7-.02,1.03],[7.2,.96],[6.2,1.1],[8.4,.94,1.92],[6.3,1.04]]
   row.forEach(([h,w,top],i)=>moai((7-i)*6.15,h,w,top))
 }
}
