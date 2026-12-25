// The Washington Monument: ten times as high as it is wide, with a small pyramid on
// it. At 46 m the marble changes its colour, because the work stood still for 23
// years. Fifty flags stand around it.
const low='marble-white #e6dfd0|dfd7c6|ece6d9',high='marble-white #d8cdba|d1c5b0|dfd5c4',tip='marble-white #e2d9c8',deep='limestone #2a2a2c',pole='steel-painted #c9ccce'
const {sin,cos,PI}=Math
export default {
 id:'washington-monument',name:'Washington Monument',words:'washington monument obelisk national mall',city:'Washington',country:'United States',
 at:[38.889475,-77.035243],heading:90,year:1884,sea:12,foot:{r:12},
 source:'National Park Service; Wikipedia, Washington Monument (554 ft 7 in high, 55 ft 1 in wide at its foot, 34 ft 5 in below the pyramid, pyramid 55 ft high)',
 dims:[{what:'height',m:169.05,along:'y'},{what:'width at its foot',m:16.8,along:'u',from:7.75,to:9},{what:'width below the pyramid',m:10.5,along:'u',from:150,to:151.9}],
 view:{eye:[-105,1.7,150],look:[0,76,0],lens:28,hour:8.5,near:[-6,1.7,24]},
 build(k){
   const near=k.level>0,T=152.1,half=y=>8.4+(5.25-8.4)*y/T
   const sq=(r,y)=>[[-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r]]
   // Every course of a few metres takes the colour that its stone happened to have.
   const cuts=near?[0,6,13,20,27,34,40,46.3,54,62,70,78,86,94,102,110,118,126,134,142,T]:[0,46.3,T]
   for(let i=1;i<cuts.length;i++)k.loft([sq(half(cuts[i-1]),cuts[i-1]),sq(half(cuts[i]),cuts[i])],cuts[i]<47?low:high)
   k.loft([sq(5.25,T),sq(.12,168.8)],tip);k.pyramid(0,0,168.75,.3,.24,.24,'steel-painted #d9dcde')
   k.cyl(0,0,0,.18,near?32:35.5,'granite-grey #b9b4aa');k.box(0,0,.18,.42,18.4,18.4,'granite-grey #cbc6bb')
   if(near){
     // Joints of the courses.
     for(let y=1.2;y<T;y+=2.44)for(const s of [0,1]){const r=half(y)*2+.03;if(s)k.box(0,0,y,y+.05,r,r,'marble-white #b9b09e')}
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{for(const u of [-1.35,1.35]){k.box(u,half(T)-.33,T+1.1,T+1.8,.85,.5,deep);k.box(u,half(T)-.68,T+2.3,T+2.5,.24,.3,'glass-tinted #a02c2c')}for(let i=1;i<9;i++){const q=1-i/9;k.box(0,5.25*q+.02,T+16.9*i/9,T+16.9*i/9+.04,10.5*q,.06,'marble-white #b9b09e',{tilt:-17})}})
     // The way in, on the east.
     k.box(0,8.7,.4,5.4,4.6,1.2,low);k.box(0,9.26,.4,4.4,2.5,.2,deep);k.box(0,8.7,5.3,5.7,5.2,1.7,tip)
   }
   // ---- the flags of the fifty states' union, all alike
   if(near)for(let i=0;i<50;i++){const a=i*PI/25;k.at(39.6*sin(a),0,39.6*cos(a),0,()=>{
     k.bar([0,0,0],[0,7.6,0],.05,pole,{top:.03});k.ball(0,7.65,0,.09,.09,.09,'gold')
     k.box(.85,.0,6.1,7.4,1.55,.03,'ceramic-tile #a93a3c',{turn:-24});k.box(.38,.17,6.75,7.4,.68,.05,'ceramic-tile #2f3d68',{turn:-24});for(const y of [6.3,6.6])k.box(.85,.0,y,y+.1,1.56,.045,'porcelain #f0eee8',{turn:-24})
   })}
   if(near)for(const r of [33])k.cyl(0,0,0,.45,r,'granite-grey #cbc6bb',{hole:.985})
 }
}
