// The Golden Gate Bridge from anchorage to anchorage. u runs north along the deck, and v
// looks west, to the ocean. Towers whose legs step back towards the top like skyscrapers.
const orange='steel-painted #b5402c|b03d2a',dull='steel-painted #a03a29',road='asphalt-worn #55534f',stone='concrete-cast #b9ae9d|b3a897',cement='concrete-cast #a99f90'
const span=1280.2,side=342.9,half=span/2,cableV=13.7,top=226
// Height of the road: a flat bow with its crown in the middle.
const deck=u=>{const a=Math.abs(u);return a<half?79.2-5.6*(a/half)**2:73.6-(a-half)*.021}
const cable=u=>{const a=Math.abs(u);return a<half?83+(top-83)*(a/half)**2:(t=>top+(68.5-top)*t-4*9.5*t*(1-t))((a-half)/side)}
export default {
 id:'golden-gate-bridge',name:'Golden Gate Bridge',words:'golden gate bridge san francisco',city:'San Francisco',country:'USA',
 at:[37.819776,-122.478558],heading:264.7,year:1937,afloat:true,foot:{w:1968,l:38},sea:0,
 source:'Golden Gate Bridge, Highway and Transportation District, design and construction statistics (main span 1,280.2 m, side spans 342.9 m, towers 227.4 m above the water, cables 27.4 m apart, sag 143 m)',
 dims:[{what:'height of the towers above the water',m:227.4,along:'y'},{what:'length of the suspended structure',m:1966,along:'u',from:60,to:90},{what:'width from rail to rail',m:27.4,along:'v',from:71,to:75,in:{u:[-560,560]}}],
 view:{eye:[905,118,250],look:[250,92,0],lens:30,hour:18.5,near:[-640,80,18]},
 build(k){
   const near=k.level>0,step=near?15.24:0
   // The road on its girders, in lengths that follow the bow.
   const cuts=near?Array.from({length:41},(_,i)=>-983+i*1966/40):[-983,-640,-320,0,320,640,983]
   for(let i=1;i<cuts.length;i++){
     const a=cuts[i-1],b=cuts[i],y=deck(a),Y=deck(b)
     k.beam([a,y-.5,0],[b,Y-.5,0],near?27.2:27.4,near?road:orange,near?1:8)
     if(!near)continue
     for(const s of [-1,1]){const v=s*(cableV-.6);k.beam([a,y-.6,v],[b,Y-.6,v],.4,orange,1.5)
       k.beam([a,y-7.9,s*13.4],[b,Y-7.9,s*13.4],.8,orange,.8);k.beam([a,y+.28,s*11.6],[b,Y+.28,s*11.6],3.3,cement,.25)
       k.beam([a,y+1.6,s*13.55],[b,Y+1.6,s*13.55],.16,orange,.16);k.beam([a,y+.9,s*13.55],[b,Y+.9,s*13.55],.05,dull,1.1)}
   }
   for(const s of [-1,1]){
     // The cables, 92 cm thick, and the hangers, two ropes each, every 15.24 m.
     const pts=near?Array.from({length:65},(_,i)=>-983.1+i*1966.2/64).flatMap(u=>Math.abs(Math.abs(u)-half)<14?[Math.sign(u)*half]:[u]):[-983,-812,-640,-480,-320,-160,0,160,320,480,640,812,983]
     for(let i=1;i<pts.length;i++)k.bar([pts[i-1],cable(pts[i-1]),s*cableV],[pts[i],cable(pts[i]),s*cableV],near?.47:1.1,orange)
     if(!near)continue
     for(let i=-63;i<=63;i++){
       const u=i*step
       if(Math.abs(Math.abs(u)-half)<9)continue
       if(cable(u)-deck(u)>1.5)k.box(u,s*cableV,deck(u),cable(u),.35,.09,orange)
     }
     // The truss that stiffens the deck, 7.6 m deep.
     for(let i=0;i<129;i++){const a=-983+i*step,b=a+step,m=(a+b)/2,lo=u=>[u,deck(u)-7.8,s*13.4],hi=u=>[u,deck(u)-.8,s*13.4];k.beam(lo(a),hi(m),.42,orange,.5);k.beam(hi(m),lo(b),.42,orange,.5);k.beam(lo(m),hi(m),.3,orange,.4)}
   }
   if(near)for(let i=0;i<65;i++){const a=-983+i*2*step;k.beam([a,deck(a)-7.9,-13.4],[a+step,deck(a+step)-7.9,13.4],.4,dull);k.beam([a+step,deck(a+step)-7.9,13.4],[Math.min(983,a+2*step),deck(a+2*step)-7.9,-13.4],.4,dull)}
   // Lamps along the road, 1937, with their heads over the lanes.
   if(near)for(let i=-20;i<=20;i++)for(const s of [-1,1]){const u=i*45.7+15;if(Math.abs(Math.abs(u)-half)<9)continue;k.cyl(u,s*9.95,deck(u),deck(u)+7.6,.11,orange);k.bar([u,deck(u)+7.6,s*9.95],[u,deck(u)+7.9,s*8.4],.09,orange);k.lamp(u,deck(u)+7.7,s*8.3,.2)}
   // The towers: legs of steel cells, each stage narrower than the one below.
   k.mirror(m=>k.at(half,0,0,0,()=>{
     const legs=[[13,73,9.8,16.2],[73,110,8.9,13.8],[110,147,7.9,12],[147,182,6.9,10.2],[182,215,5.9,8.6],[215,225.6,5.3,7.7]]
     for(const s of [-1,1]){
       for(const [y0,y1,W,L] of legs){
         k.box(0,s*cableV,y0,y1,near?L-1.5:L,near?W-1.3:W,orange)
         if(!near)continue
         // Upright folds, as the rivets and the light make them.
         for(const [f,o] of [[.3,1],[.62,.55]]){k.box(0,s*cableV,y0,y1-(y1-y0)*.02-(1-o)*2,L*(1-f),W-1.3+1.3*o,orange);k.box(0,s*cableV,y0,y1-(y1-y0)*.02-(1-o)*2,L-1.5+1.5*o,W*(1-f),orange)}
         k.box(0,s*cableV,y1-.7,y1,L-.5,W-.4,dull)
       }
       k.box(0,s*cableV,225.6,227.4,6.8,3.4,orange)
     }
     // Four portals over the road, lower and lower, with fluted corners, and two crosses below it.
     for(const [y0,y1,L] of [[104,114.6,8.6],[143,151.6,7.6],[178.6,185.6,6.6],[210.4,216.4,5.6]]){
       k.box(0,0,y0,y1,L-1,20.4,orange)
       if(!near)continue
       for(const d of [-1,1]){
         k.box(d*(L/2-.35),0,y1-1.2,y1,1,20.6,orange);k.box(d*(L/2-.35),0,y0,y0+1,1,20.6,orange)
         for(let i=0;i<11;i++)k.box(d*(L/2-.4),(i-5)*1.75,y0+1,y1-1.2-Math.abs(i-5)*.18,.7,.75,orange)
         for(const s of [-1,1])for(let i=0;i<3;i++)k.box(d*(L/2-1),s*(8.6-i*1.05),y0-3.6+i*1.2,y0,.9,1.05,orange)
       }
     }
     if(near)for(const [y0,y1] of [[16,41],[43,68]])for(const d of [-1,1]){k.beam([d*4.2,y0,-9.4],[d*4.2,y1,9.4],2,orange,1.2);k.beam([d*4.2,y1,-9.4],[d*4.2,y0,9.4],2,orange,1.2)}
     else k.beam([0,15,-9.4],[0,68,9.4],3,orange,8)
     k.box(0,0,41,43.4,9.4,19,orange);k.box(0,0,66.6,69,9.4,19,orange)
     if(near){k.box(0,0,216.4,217.6,7.2,20,dull);k.lamp(0,227,0,.3)}
     // The piers. The southern one stands in the sea behind a ring of concrete.
     k.box(0,0,-2,10.5,24,46,cement);k.box(0,0,10.5,13.4,20,42,stone)
     if(m<0){k.cyl(0,0,-2,4.6,47,cement,{deep:.55,turn:90,hole:.8,top:46.4})}
     else if(near)k.box(6,0,-2,4,44,58,'granite-grey #77716a')
   }))
   // Pylons of concrete with fluted corners at both ends of the hanging part, and the anchorages.
   k.mirror(m=>{
     for(const s of [-1,1]){
       k.box(983+4,s*17.2,0,95,near?12:14,near?8:9,stone)
       if(near){for(const [w,l,h] of [[13.4,5.6,91],[9,9.2,93],[14.4,3.2,86]])k.box(987,s*17.2,0,h,w,l,stone);k.box(987,s*17.2,95,96.4,8,5,stone);k.box(987,s*17.2,58,60,14.8,9.8,cement)}
     }
     if(near)k.box(987,0,0,66,11,27,cement)
   })
   // Rivets on the southern tower, for whoever walks past it.
   if(near)k.close(-half,80,0,()=>{for(const s of [-1,1])for(let i=0;i<40;i++)for(let j=0;j<4;j++)k.ball(-half-6+j*4,75+i*.5,s*(cableV-4.5),.05,.05,.05,dull)},60)
 }
}
