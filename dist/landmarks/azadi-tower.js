// The Azadi Tower. Four feet of white marble sweep up and together to a slim block: seen from
// the front an upside-down Y, with a wide Sasanian arch below and a pointed one of Islam above.
const marble='marble-white #e2ddd1|ddd7ca|e6e1d6',joint='marble-white #bdb6a7',blue='ceramic-tile #2f8b98|38969f',dark='granite-grey #38352f',stone='travertine #c4b9a2'
// Half the width and half the depth at a height, the same shape for every curve.
const sweep=(y,a,b)=>b+(a-b)*Math.max(0,1-y/36)**2.7,wide=y=>sweep(y,31.5,12.2),deep=y=>sweep(y,21,9.9)
// Half the opening of the great arch, and of the smaller ones at the sides.
const A=21.5,S=15.5,arch=y=>y<A?10.5*Math.sqrt(1-(y/A)**2.2):0,side=y=>y<S?7.8*(1-(y/S)**2)**.62:0
export default {
 id:'azadi-tower',name:'Azadi Tower',words:'borj-e azadi freedom tower shahyad tehran iran',city:'Tehran',country:'Iran',
 at:[35.699738,51.338061],heading:88,year:1971,foot:{w:64,l:43},sea:1200,
 source:'Hossein Amanat, architect (45 m high, 63 m long at the foot, great arch of 21 m); place and depth of the feet from OpenStreetMap',
 dims:[{what:'height',m:45,along:'y'},{what:'length at the foot',m:63,along:'u',from:0,to:.4},{what:'depth at the foot (OpenStreetMap)',m:42,along:'v',from:0,to:.4}],
 view:{eye:[24,1.7,105],look:[0,20,0],lens:28,hour:9,near:[0,1.7,27]},
 build(k){
   const near=k.level>0,n=near?22:2,ys=near?Array.from({length:n+1},(_,i)=>A*i/n):[0,8,A]
   for(const s of [-1,1])for(const t of [-1,1]){
     // A foot between the two arches: its corners at a height, in an order that goes around.
     const cut=y=>{const p=[[arch(y),side(y)],[wide(y),side(y)],[wide(y),deep(y)],[arch(y),deep(y)]].map(([u,v])=>[s*u,y,t*v]);return s*t>0?p:p.reverse()}
     for(let i=0;i<n;i++)k.loft([cut(ys[i]),cut(ys[i+1])],marble,{cap:false})
     if(!near)continue
     // Ribs run up the marble and come together as the foot does.
     for(let j=1;j<6;j++)for(let i=0;i<n;i++){const f=j/6,p=y=>[s*(arch(y)+(wide(y)-arch(y))*f),y,t*(deep(y)+.04)];k.bar(p(ys[i]),p(ys[i+1]),j%2?.11:.17,marble)}
     for(let j=1;j<4;j++)for(let i=0;i<n;i++){const f=j/4,p=y=>[s*(wide(y)+.04),y,t*(side(y)+(deep(y)-side(y))*f)];k.bar(p(ys[i]),p(ys[i+1]),.13,marble)}
     // The edges of the arches.
     for(let i=0;i<n;i++){const a=ys[i],b=ys[i+1];k.bar([s*arch(a),a,t*deep(a)],[s*arch(b),b,t*deep(b)],.34,marble);if(a<S)k.bar([s*wide(a),a,t*side(a)],[s*wide(Math.min(b,S)),Math.min(b,S),t*side(Math.min(b,S))],.3,marble)}
     for(let y=1.4;y<A;y+=1.45){k.bar([s*arch(y),y,t*(deep(y)+.02)],[s*wide(y),y,t*(deep(y)+.02)],.03,joint);k.bar([s*(wide(y)+.02),y,t*side(y)],[s*(wide(y)+.02),y,t*deep(y)],.03,joint)}
   }
   // The block above, with its slits and its crown.
   const ring=(y,o=0)=>[[-wide(y)-o,y,-deep(y)-o],[wide(y)+o,y,-deep(y)-o],[wide(y)+o,y,deep(y)+o],[-wide(y)-o,y,deep(y)+o]],m=near?8:1
   for(let i=0;i<m;i++)k.loft([ring(A+(42.6-A)*i/m),ring(A+(42.6-A)*(i+1)/m)],marble,{cap:!i||i===m-1})
   k.box(0,0,42.6,near?43.6:45,near?25.4:24.6,near?20.8:20,marble)
   if(!near)return
   k.box(0,0,41.4,41.9,25,20.4,joint)
   for(const s of [-1,1]){k.merlons([-12.4,s*10],[12.4,s*10],43.6,marble,{wide:1.5,gap:.9,high:1.4,deep:.7});k.merlons([s*12.3,-10.3],[s*12.3,10.3],43.6,marble,{wide:1.5,gap:.9,high:1.4,deep:.7})}
   for(const t of [0,180])k.at(0,0,0,t,()=>{
     // The pointed arch above the round one, and between them a net of ribs with blue tiles.
     const z=y=>deep(y)+.12,top=33.5,half=y=>{const q=Math.max(0,(y-A+7)/(top-A+7));return 9.4*Math.max(0,1-q**2.1)**.7},Y=Array.from({length:15},(_,i)=>16+(top-16)*i/14)
     for(let i=0;i<14;i++)for(const s of [-1,1]){const a=Y[i],b=Y[i+1];k.bar([s*half(a),a,z(a)+.1],[s*half(b),b,z(b)+.1],.32,marble);k.quad([s*arch(a),a,z(a)],[s*half(a),a,z(a)],[s*half(b),b,z(b)],[s*arch(b),b,z(b)],i%2?'ceramic-tile #2f8b98':'ceramic-tile #38969f')}
     for(let i=1;i<14;i++)for(const s of [-1,1])for(const d of [-1,1]){const j=Math.max(0,Math.min(14,i+3)),a=Y[i],b=Y[j],c=(d>0?.15:.85);const p=y=>arch(y)+(half(y)-arch(y));k.bar([s*(arch(a)+(p(a)-arch(a))*c),a,z(a)+.12],[s*(arch(b)+(p(b)-arch(b))*(1-c)),b,z(b)+.12],.12,marble)}
     // Slits of the rooms at the top.
     for(let i=-3;i<=3;i++)k.box(i*3,z(38)-.1,35.4,40.4,.8,.3,i%2?dark:blue)
     for(let i=-4;i<=4;i++)k.box(i*2.7,z(38)-.02,34.4,42.4,.32,.36,marble)
   })
   for(const s of [90,270])k.at(0,0,0,s,()=>{for(let i=-2;i<=2;i++){k.box(i*3.2,12.22,33,40.6,1,.24,dark);k.box(i*3.2+1.6,12.3,20,42.4,.4,.4,marble)}
     for(let i=0;i<9;i++)for(const m of [-1,1]){const y=S+i*1.1;k.bar([m*5.5*(1-i/9),y,sweep(y,31.5,12.2)+.1],[m*5.5*(1-(i+1)/9),y+1.1,sweep(y+1.1,31.5,12.2)+.1],.24,marble)}})
   // The vault under the block, and the square of stone with a way down to the museum.
   k.box(0,0,A-.4,A,20,19,joint);k.box(0,0,-.3,.05,63,42,stone);
 }
}
