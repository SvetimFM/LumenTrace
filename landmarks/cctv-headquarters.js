// The headquarters of China Central Television. Two leaning towers joined by an angle at the
// foot and by another in the air: a loop, in a net of steel that is denser where it carries more.
const glass=['glass-tinted #7d868b','glass-tinted #858e93','glass-tinted #777f85'],net='steel-painted #3f4549',edge='steel-painted #555c60',dark='glass-tinted #2f363a',plate='aluminium #8f9599'
// All walls lean by six degrees to the right and ahead: a point moves by .105 of its height.
const lean=.105,R=54.7,F=59.6,L=-79.3,B=-84.2,W=38,low=162
const P=(u,v,y)=>[u+lean*y,y,v+lean*y]
const roof=(u,v)=>234-.1*((R-u)+(v-B)),base=(u,v)=>46-.05*((u-L)+(v-B)),zero=()=>0,under=()=>low
// Each wall: from, to (seen in plan), its lower edge, its upper edge, how close its net is.
const walls=[[[R,B],[R,B+W],zero,roof,.5],[[R,B+W],[R,F],under,roof,.75],[[L,B],[R-W,B],zero,base,.25],[[R-W,B],[R,B],zero,roof,.4],
 [[R-W,B],[R-W,B+W],base,roof,.3],[[R-W,B+W],[R,B+W],zero,under,.55],[[L,F-W],[L,F],zero,roof,.4],[[L,B],[L,F-W],zero,base,.25],
 [[L,F],[L+W,F],zero,roof,.5],[[L+W,F],[R,F],under,roof,.75],[[L,F-W],[L+W,F-W],base,roof,.3],[[L+W,F-W],[L+W,F],zero,under,.55],
 [[L+W,B+W],[R-W,B+W],zero,base,.2],[[L+W,B+W],[L+W,F-W],zero,base,.2],[[L+W,F-W],[R-W,F-W],under,roof,.6],[[R-W,B+W],[R-W,F-W],under,roof,.6]]
// Roofs and the soffit, as rectangles: [u, u, v, v].
const towers=[[R-W,R,B,B+W],[L,L+W,F-W,F]],air=[[L+W,R,F-W,F],[R-W,R,B+W,F-W]],ground=[[L,R-W,B,B+W],[L,L+W,B+W,F-W]]
export default {
 id:'cctv-headquarters',name:'CCTV Headquarters',words:'cctv headquarters beijing china central television big pants koolhaas oma',city:'Beijing',country:'China',
 at:[39.913812,116.457966],heading:180,year:2012,foot:{w:160,l:170},sea:42,
 source:'OMA and Arup (234 m, two towers that lean by six degrees, 51 storeys, an angle in the air from the 37th); size of the plan from OpenStreetMap',
 dims:[{what:'height',m:234,along:'y'},{what:'width (OpenStreetMap)',m:158.6,along:'u'},{what:'depth (OpenStreetMap)',m:168.4,along:'v'}],
 view:{eye:[230,1.7,330],look:[8,105,0],lens:22,hour:16,near:[-60,1.7,80]},
 build(k){
   const near=k.level>0,mix=(a,b,t)=>a+(b-a)*t
   for(const [[a,b],[c,d],from,to,dense] of walls){
     const l=Math.hypot(c-a,d-b),n=near?Math.max(3,Math.round(l/9.6)):1,H=to(a,b)-from(a,b),m=near?Math.max(2,Math.round(H/8.8)):1
     // A place on the wall. The net lies a hand before the glass.
     const out=Math.abs(c-a)>1?[0,b===F||b===B+W&&to!==roof?1:b===F-W||b===B?-1:1]:[a===R||a===L+W?1:-1,0]
     const Q=(s,t,o=0)=>{const u=mix(a,c,s),v=mix(b,d,s);return P(u+out[0]*o,v+out[1]*o,mix(from(u,v),to(u,v),t))}
     for(let j=0;j<m;j+=2){const t=j/m,T=Math.min(1,(j+2)/m);k.quad(Q(0,t),Q(1,t),Q(1,T),Q(0,T),near?glass[j/2%3]:glass[0]);if(near)k.bar(Q(0,t,.1),Q(1,t,.1),.13,plate)}
     if(!near){k.bar(Q(0,0),Q(0,1),1,edge);continue}
     // Large diamonds everywhere, halved where the steel has more to carry: next to the bends.
     for(let i=0;i<n;i++)for(let j=0;j<m;j++){
       const y=mix(from(a,b),to(a,b),(j+.5)/m),bend=Math.min(Math.abs(y-40),Math.abs(y-low))/60,one=(i+j)%2===0,s=i/n,S=(i+1)/n,t=j/m,T=(j+1)/m
       k.bar(Q(one?s:S,t,.2),Q(one?S:s,T,.2),.36,net)
       if(k.random()<dense*Math.max(.15,1.1-bend))k.bar(Q(one?S:s,t,.2),Q(one?s:S,T,.2),.3,net)
     }
     for(const s of [0,1])k.bar(Q(s,0),Q(s,1),.55,edge);k.bar(Q(0,1),Q(1,1),.6,edge);k.bar(Q(0,0),Q(1,0),.5,edge)
   }
   const lid=([a,b,c,d],h,look)=>k.quad(...[[a,c],[b,c],[b,d],[a,d]].map(([u,v])=>P(u,v,h(u,v))),look)
   for(const r of [...towers,...air])lid(r,roof,plate);for(const r of ground)lid(r,base,plate);for(const r of air)lid(r,under,near?dark:plate)
   if(!near)return
   // Houses for machines on the roofs, a round window in the floor of the angle in the air.
   for(const [u,v,w,l] of [[R-19,B+20,22,22],[L+19,F-20,20,20],[R-19,F-20,24,24],[-30,B+20,40,18]]){const h=v===B+20&&u<0?base(u,v):roof(u,v);k.box(u+lean*h,v+lean*h,h-4,h+2.6,w,l,plate)}
   for(let i=0;i<3;i++){const q=P(R-19-i*7,F-19+i*3,low);k.disc(q[0],low-.08,q[2],2,.16,'glass-clear',{high:.001+2})}
   // The ways in: tall glass behind the net, under roofs, at the towers and in the angle.
   for(const [u,v,t] of [[L+19,F,0],[R,B+19,90],[-12,B+W,0]])k.at(u,0,v,t,()=>{k.box(0,.4,0,7,17,1.6,dark);k.box(0,3,6.8,7.5,22,7,edge);k.box(0,1.5,0,3.2,6,.3,'glass-clear');for(const s of [-1,1])k.cyl(s*9,5.4,0,6.8,.28,edge)})
   k.box(0,0,-.3,.12,158,168,'granite-grey #8f8d88')
 }
}
