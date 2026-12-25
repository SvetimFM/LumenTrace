// Mount Rushmore: four heads cut out of a granite wall. Washington stands forward, Jefferson
// looks up beside him, Roosevelt is deep in the rock, Lincoln faces him from the other side.
// The rock goes far down, because the mountain falls away before it.
const face='granite-grey #cdc6b9',hair='granite-grey #bfb7a9',rock='granite-grey #ada496|a59b8c|b6ad9f|9c9284|b0a08d',cut='granite-grey #c0b8aa|b9b0a1|c6beb0',old='granite-grey #857a6c|8d8172|7a7064'
const {sin,cos,exp,PI,abs,min,max,sqrt}=Math,rad=PI/180
const g=(x,c,w)=>exp(-1*((x-c)/w)**2)
// Who stands where: [to the right, height of the chin, ahead, turned, tilted, features]
const heads=[
 {u:26,y:40,v:12.5,turn:8,tilt:2,w:6.3,brow:.75,nose:2.5,cheek:.35,chin:.75,side:1.25,wig:1},
 {u:10.5,y:32.6,v:6,turn:-24,tilt:-7,w:6,brow:.55,nose:2.3,cheek:.3,chin:.8,side:1.15,wig:1.25},
 {u:-3.6,y:24.8,v:-6.5,turn:-30,tilt:2,w:6.3,brow:1,nose:2.2,cheek:.7,chin:.5,side:.5,wig:.4,beard:'lip'},
 {u:-21.5,y:23.6,v:-2.5,turn:34,tilt:3,w:5.9,brow:1.25,nose:2.4,cheek:-.35,chin:.5,side:.9,wig:.9,beard:'jaw'}]
// The top of the rock and how far it stands forward, from the right to the left of the frame.
const line=[[-48,40,-3],[-42,47,5],[-36,50,6],[-31,48,2],[-26,44.5,-6],[-20,43,-9],[-14,39,-13],[-8,41,-14],[-2,43.5,-14],[4,46,-10],[10,50,-3],[16,53,2],[22,55,5],[28,55,5.5],[34,52.5,4],[40,51.5,1],[46,54,-1.5],[52,50,-6]]
export default {
 id:'mount-rushmore',name:'Mount Rushmore',words:'mount rushmore national memorial washington jefferson roosevelt lincoln presidents heads south dakota keystone black hills',city:'Keystone',country:'United States',
 at:[43.878856,-103.458875],heading:135,year:1941,foot:{w:100,l:56},stand:[0,19.5],deep:true,sea:1686,
 source:'National Park Service, Mount Rushmore (each head 60 feet high, noses 20 feet, faces southeast); OpenStreetMap (place); public elevation tiles (the ground below the heads); the form of the rock around them is assumed',
 dims:[{what:'height of the first head from the chin',m:18.3,along:'y',from:40,to:60,in:{u:[19,33],v:[6,30]}},{what:'height of the last head from the chin',m:18.3,along:'y',from:23.7,to:43,in:{u:[-28,-15],v:[-2,14]}}],
 view:{eye:[0,1.7,230],look:[2,36,0],lens:80,hour:9,near:[10,0,80]},
 build(k){
   const near=k.level>0,H=18.3
   // The land in front of the wall, over the foot of the heads.
   const land=[[-18,-9.5,-2.3,3.6,10.6,16.4,17.7],[-27,-19.6,-13,-8,-4.6,-1,-1],[-35,-28,-22,-18,-16,-16,-17],[-44,-37,-31,-28,-27,-28,-31]]
   const ground=(u,v)=>{const x=min(5.999,max(0,(u+45)/15)),z=min(2.999,max(0,(v-15)/15)),i=x|0,j=z|0,s=x-i,t=z-j;return (land[j][i]*(1-s)+land[j][i+1]*s)*(1-t)+(land[j+1][i]*(1-s)+land[j+1][i+1]*s)*t}
   // A block as it came off the mountain: two uneven rings and a lid.
   const stone=(u,y,v,s,look)=>{
     const m=5,t=6.3*k.random(),ring=(h,w)=>Array.from({length:m},(_,i)=>{const a=t+(i+.5*k.random())*2*PI/m,r=w*s*(.8+.4*k.random());return [u+r*sin(a),y+h*s+.3*s*(k.random()-.5),v+r*cos(a)]})
     k.loft([ring(-.8,.95),ring(.05,1.1),ring(.7,.6)],look,{cap:true})
   }
   // ---- the wall of rock: rows from its deep foot up its front, over the top and down behind
   const n=line.length,r=(i,j)=>sin(i*12.9+j*78.2)*.6+sin(i*3.7-j*5.1)*.4
   if(near){
     const rows=[-30,-18,-7,3,12,20,28,36,44,99]
     const front=rows.map((y,j)=>line.map(([u,top,v],i)=>{
       const cy=y===99?top:min(y,top-1-.2*(rows.length-j)),down=max(0,30-cy)
       // Below the heads the stone was blasted away to a smoother slope that comes forward.
       const slope=.33*down+(down>25?.18*(down-25):0)+4*g(u,24,14)*g(cy,30,12)
       return [u+(i&&i<n-1?1.3*r(i,j):0),cy,v+slope+(y===99?-2.5:0)+(cy>20&&u>-30&&u<34?.6:1.9)*r(j,i)]}))
     const back=[[.93,-9],[.6,-19],[.12,-26],[-.6,-28]].map(([q,z],j)=>line.map(([u,top,v],i)=>[u+1.2*r(i,j+20),top*q+1.5*r(j+9,i),v*.4+z-4+1.6*r(i,j+30)]))
     const all=[...front,...back],m=all.length
     for(let j=1;j<m;j++)for(let i=1;i<n;i++){const u=line[i][0],l=j>front.length-1?rock:j<4?(i*7+j*3)%5<2?old:rock:u>-28&&u<36?cut:rock;k.quad(all[j-1][i-1],all[j-1][i],all[j][i],all[j][i-1],l)}
     // The two ends of the wall, closed from the front to the back.
     for(const i of [0,n-1])for(let a=0,b=m-1;a+1<b;)if(a<=(m-1-b)*2){k.tri(all[a][i],all[a+1][i],all[b][i],rock);a++}else{k.tri(all[a][i],all[b-1][i],all[b][i],rock);b--}
     // Boulders on both shoulders of the mountain.
     for(const [a,b,c,s] of [[-39,46,3,6.5],[-45,38,3,6],[-34,46,3,4.5],[-41,33,9,6],[44,49,-2,7],[49,43,-2,6.5],[39,46,2,5],[47,33,4,7]])stone(a,b,c,s,rock)
     // The heap of blasted stone at the foot.
     for(let i=0;i<10;i++){const u=(k.random()-.5)*84,q=k.random(),v=21+q*19,s=1.6+2.2*k.random();stone(u,ground(u,v)+s*.35,v,s,i%3?old:rock)}
   }else{
     for(const [a,b,t,v] of [[-49,-31,48,2],[-31,-13,42,-9],[-13,4,42,-13],[4,18,50,-3],[18,36,54,4],[36,53,51,-1]]){k.box((a+b)/2,(v-33)/2,-30,t,b-a,33+v,'granite-grey #ada496');k.wedge((a+b)/2,v+17,-30,28,b-a,34,'granite-grey #a59b8c')}
   }
   // ---- a head: rings of angles from ahead, pushed out and in where brow, eyes and mouth are
   const A=[-100,-80,-60,-44,-32,-22,-14,-7,0,7,14,22,32,44,60,80,100],T=[0,.05,.11,.18,.24,.285,.325,.37,.41,.46,.515,.56,.61,.66,.74,.83,.92,.975,1]
   for(const h of heads)k.at(h.u,h.y,h.v,h.turn,()=>{
     if(!near){k.ball(0,H*.5,1,h.w,H*.5,h.w*1.05,face);k.beam([0,H*.4,h.w+2.2],[0,H*.6,h.w+.9],1.6,face);return}
     const lean=sin(h.tilt*rad),P=T.map(t=>A.map(a=>{
       const x=sin(a*rad),z=cos(a*rad),q=abs(x)
       // The outline of the skull from chin to crown.
       const wide=h.w*(t<.45?.56+.44*sin(t/.45*PI/2):t<.7?1:sqrt(max(.02,1-((t-.7)/.31)**2))),deep=h.w*(t<.12?.93+.6*t:t<.62?1:sqrt(max(.03,1-((t-.62)/.39)**2)))
       let d=h.brow*g(t,.63,.035)*g(q,.33,.3)-1.5*g(t,.565,.034)*g(q,.37,.15)+.55*g(t,.56,.02)*g(q,.37,.08)
       if(t>.38&&t<.63)d+=h.nose*(1-(t-.4)/.3)*g(x,0,.1+.11*(1-min(1,(t-.4)/.16)))
       d+=.5*g(t,.33,.02)*g(q,0,.27)-.35*g(t,.36,.02)*g(q,0,.2)-.75*g(t,.29,.013)*g(q,0,.3)+.45*g(t,.25,.02)*g(q,0,.22)-.4*g(t,.19,.03)*g(q,0,.3)+h.chin*g(t,.09,.06)*g(q,0,.3)
       d+=h.cheek*g(t,.46,.07)*g(q,.58,.16)-.5*g(t,.36,.06)*g(q,.42,.09)
       // Hair: a rim over the forehead and full sides.
       if(t>.655&&t<.99)d+=.35*h.wig*g(t,.86,.13)+(q>.5?.3*h.wig:0)
       if(q>.8&&t>.2)d+=h.side*(t<.86?1:.4)*(.75+.25*sin(t*38))
       if(h.beard==='lip')d+=1.05*g(t,.335,.032)*g(q,.16,.3)-.3*g(t,.29,.012)*g(q,0,.2)
       if(h.beard==='jaw')d+=(t<.21?.95*(1-.6*g(q,0,.12)*g(t,.2,.03))+.35*sin(a*1.3+t*60):0)+(q>.62&&t<.45?.7:0)
       return [wide*x+d*x*.75,t*H,(deep+d)*z-lean*(t-.4)*7+1]}))
     for(let j=1;j<P.length;j++)for(let i=1;i<A.length;i++){const m=abs(A[i]+A[i-1])/2,t=T[j],l=t>.86||m>62&&t>.2||h.beard==='jaw'&&(t<.2&&m>10||m>50&&t<.5)?hair:face;k.quad(P[j-1][i-1],P[j-1][i],P[j][i],P[j][i-1],l)}
   })
   if(near){
     // Curls beside Washington's ears.
     k.at(26,40,12.5,8,()=>{for(const s of [-1,1]){for(let i=0;i<3;i++)k.limb([s*6.3,4+i*2.1,2.2],[s*6.6,4.4+i*2.1,-3],1.15,hair);}})
     // The bridge of Roosevelt's glasses, and his moustache.
     k.at(-3.6,24.8,-6.5,-30,()=>{for(const s of [-1,1]){k.beam([s*.8,10.6,8.4],[s*3.6,10.9,7],.35,face);k.limb([s*.5,6.2,8.4],[s*3,5.4,7.1],.75,hair,{top:.35})}})
   }
 }
}
