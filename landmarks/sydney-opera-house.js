// The Sydney Opera House. Every shell is two triangles cut out of one ball of 75.2 m radius:
// its ribs are great circles that fan out from the foot, its ridge lies in the plane of the hall.
const tile='ceramic-tile #ebe6d8',matt='ceramic-tile #e2dbc9',lid='ceramic-tile #d8cfbb',raw='concrete-cast #b3a896',pink='granite-red #b09684|a98f7e|b69c89',floor='granite-red #ab9584',edge='granite-red #bba592',glass='glass-tinted #4a4238',bronze='bronze #6b5236',dark='granite-red #4a3d35'
const R=75.2,deck=9.5,{sqrt,hypot,acos,sin,cos,max}=Math
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// The middle of the ball through three points, on the side where the hall is and below.
function middle(a,b,c){
 const p=sub(b,a),q=sub(c,a),n=cross(p,q),nn=dot(n,n),pp=dot(p,p),qq=dot(q,q)
 const o=cross(sub(p.map(v=>v*qq),q.map(v=>v*pp)),n).map(v=>-v/(2*nn)),h=sqrt(max(0,R*R-dot(o,o))/nn)
 // Of the two balls the one whose middle lies lower and farther inwards.
 const s=n[1]*2+n[0]>0?-h:h
 return a.map((v,i)=>v+o[i]+n[i]*s)
}
// The great circle of the ball from a to b.
const way=(c,a,b,t)=>{const p=sub(a,c),q=sub(b,c),w=acos(Math.min(1,dot(p,q)/R/R)),x=sin((1-t)*w)/sin(w),y=sin(t*w)/sin(w);return p.map((v,i)=>c[i]+v*x+q[i]*y)}
const inward=(c,p,d)=>p.map((v,i)=>v-(v-c[i])*d/R)
// The halls: a shell is [its tip along the axis, height of the tip, its foot along the axis,
// half the width between the feet, lowest point of the ridge along the axis, its height].
const halls=[
 {at:[-25.5,8],turn:-4.2,shells:[[-61.8,40.5,-44,15,-30,31.5],[4,64.2,-16,27.5,-33,33],[36,51,15,22.5,-9,36],[62,37,43,16,22,28]]},
 {at:[31,10],turn:4.2,shells:[[-48.4,36.5,-34,13.5,-23,28.5],[4,57.6,-13,24,-26,30],[29,45.5,12,19.5,-7,32],[48.5,33.5,33.5,14,17,25]]},
 {at:[-37.5,-55],turn:-9,shells:[[-21.4,25.5,-10,10,-1,19],[21.4,23.5,11,9.5,-1,19]]}]
const podium=[[-45.6,-50],[40.3,-50],[50.8,-50],[51,22.8],[57.1,37.9],[57.1,67.4],[49,71.8],[39.1,74.5],[27.4,75.1],[19.7,74],[9.7,51.3],[5.1,51.5],[0,64.8],[2,69],[-3.6,84.1],[-12.3,85],[-22.7,85],[-35.6,82.9],[-47.1,78.7],[-57.2,73.4],[-57.1,54.4],[-51.7,54.5],[-52.2,35.4],[-45.6,20.8]]
export default {
 id:'sydney-opera-house',name:'Sydney Opera House',words:'opera house bennelong point utzon sails concert hall sydney harbour',city:'Sydney',country:'Australia',
 at:[-33.857103,151.215121],heading:13.3,year:1973,foot:{p:[[-60,-85],[-45.8,-91.5],[45,-91.5],[60,-60],[60,91],[-60,91.5]]},sea:3.5,
 source:'Sydney Opera House, facts (183 m long, 120 m wide, shells of one sphere of 75.2 m radius, 67 m above the sea, forecourt at 3.5 m); Arup Journal, October 1973',
 dims:[{what:'height above the forecourt',m:64.2,along:'y'},{what:'length',m:183,along:'v'},{what:'width',m:120,along:'u'}],
 view:{eye:[-265,4,95],look:[-4,27,2],lens:45,hour:16.5,near:[-20,9.3,-70]},
 build(k){
   const near=k.level>0
   // The broadwalk around the podium, and the podium itself.
   k.box(0,0,0,.4,120,183,floor)
   if(!near){k.box(0,-1,0,deck,103,98,'granite-red #a98f7e');k.box(28,58,0,deck,58,32,'granite-red #a98f7e');k.box(-28,60,0,deck,57,48,'granite-red #a98f7e');k.wedge(8,-67,0,deck,84,34,floor,{turn:180});k.box(-37,-64,0,deck,18,40,'granite-red #a98f7e')}
   else{
     k.prism(podium,.4,deck,'granite-red #a98f7e',{roof:floor})
     podium.forEach(([a,b],i)=>{
       const [c,d]=podium[(i+1)%podium.length],l=hypot(c-a,d-b),turn=Math.atan2(-(d-b),c-a)*180/Math.PI,u=(a+c)/2,v=(b+d)/2
       if(i<1)return
       // Panels of reconstituted granite, a slot of windows and the parapet.
       k.box(u,v,deck-1.1,deck+.75,l+.2,.5,edge,{turn});k.box(u,v,4.1,5.5,l*.86,.12,dark,{turn});k.box(u,v,.4,1,l,.3,edge,{turn})
       const n=Math.round(l/2.4);if(n>1)k.row(n,[a,b],[c,d],()=>k.box(0,0,1,deck-1.1,.09,.16,dark),{gaps:true})
     })
     // The great steps, 86 m wide.
     const n=34;for(let i=0;i<n;i++)k.box(10+0,-86.5+i*1.08/2+18.2,.4+i*(deck-.4)/n,.4+(i+1)*(deck-.4)/n,73,36.4-i*1.08,i%2?floor:edge)
     k.box(-36.8,-68,.4,deck,18.4,36.6,'granite-red #a98f7e');k.box(-36.8,-86.4,deck-1.1,deck+.75,18.6,.4,edge);k.box(-46.1,-68,deck-1.1,deck+.75,.4,37,edge);k.box(-27.6,-68,deck-.6,deck+.75,.4,36.8,edge)
     k.box(-36.8,-86.42,2,5.6,16,.2,glass);for(let i=0;i<9;i++)k.box(-36.8+(i-4)*2,-86.5,1.6,6,.3,.3,edge)
     for(const s of [-13,10,33])k.balustrade([s,-86],[s,-86.4],.4,bronze,{high:1})
   }
   for(const hall of halls)k.at(hall.at[0],0,hall.at[1],hall.turn,()=>k.mirror(side=>{
     const S=hall.shells
     S.forEach(([st,yt,sf,w,sr,yr],i)=>{
       const P=[w,deck,sf],T=[0,yt,st],L=[0,yr,sr],c=middle(P,T,L)
       // The ridge: where the ball meets the plane of the hall.
       const ridge=t=>{const a=[T[1]-c[1],T[2]-c[2]],b=[L[1]-c[1],L[2]-c[2]],r=hypot(...a),w=acos(Math.min(1,(a[0]*b[0]+a[1]*b[1])/r/hypot(...b))),x=sin((1-t)*w)/sin(w),y=sin(t*w)/sin(w);return [0,c[1]+a[0]*x+b[0]*y,c[2]+a[1]*x+b[1]*y]}
       const skin=(n,m,deep,look)=>{
         let old=null
         for(let j=0;j<=n;j++){
           const q=ridge(j/n),rib=Array.from({length:m+1},(_,x)=>inward(c,way(c,P,q,x/m),deep))
           if(old)for(let x=0;x<m;x++)k.quad(old[x],rib[x],rib[x+1],old[x+1],look(j))
           old=rib
         }
       }
       if(!near){skin(1,2,0,()=>tile);return}
       skin(7,5,0,j=>j%2?tile:matt)
       skin(3,2,1.3,()=>raw)
       // The thick edge around the mouth, and a lid along the ridge.
       const rim=Array.from({length:6},(_,x)=>way(c,P,T,x/5))
       for(let x=0;x<5;x++)k.quad(rim[x],rim[x+1],inward(c,rim[x+1],1.6),inward(c,rim[x],1.6),lid)
       if(side>0)for(let j=0;j<8;j++)k.bar(ridge(j/8),ridge((j+1)/8),.32,lid)
       // The foot on its pedestal.
       k.box(w+.2,sf,deck-.2,deck+1.6,2.6,3.6,raw)
       // Glass hangs from the mouth: steep above, and leaning out over the foyer below.
       const out=Math.sign(st-sf),first=i===0||i===S.length-1,g=Array.from({length:6},(_,x)=>inward(c,way(c,P,T,x/5),2.2))
       const foot=p=>[p[0]*.98,deck,sf+out*(first?9:3)*(1-p[0]/w)],mid=p=>[p[0],deck+(p[1]-deck)*.42,p[2]-out*(first?2.4:5)*(1-p[0]/w)]
       for(let x=0;x<5;x++){
         const a=g[x],b=g[x+1]
         k.quad(a,b,mid(b),mid(a),glass);k.quad(mid(a),mid(b),foot(b),foot(a),glass)
         if(first)for(const f of [0,.5]){const p=a.map((v,y)=>v+(b[y]-v)*f);k.bar(p,mid(p),.13,bronze);k.bar(mid(p),foot(p),.13,bronze)}
         if(first)k.bar(mid(a),mid(b),.12,bronze)
       }
     })
     // Side shells close the gaps between one foot and the next.
     for(let i=1;i<S.length;i++){
       const a=S[i-1],b=S[i],A=[a[3]-.8,deck+1,a[2]],B=[b[3]-.8,deck+1,b[2]],top=[i===1?0:b[3]*.35,(i===1?b[5]:b[5]*.92),i===1?(a[4]+b[4])/2:a[2]+(b[4]-a[2])*.2+4],c=middle(A,top,B),n=near?3:1
       for(let j=0;j<n;j++){
         const p=way(c,A,B,j/n),q=way(c,A,B,(j+1)/n),f=near?.34:0
         const lift=p=>way(c,p,top,f)
         k.tri(lift(p),lift(q),top,j%2?tile:matt)
         if(near){k.quad([p[0],deck,p[2]],[q[0],deck,q[2]],lift(q),lift(p),glass);k.bar([p[0],deck,p[2]],lift(p),.12,bronze);k.bar(lift(p),lift(q),.3,lid)}
       }
     }
   }))
 }
}
