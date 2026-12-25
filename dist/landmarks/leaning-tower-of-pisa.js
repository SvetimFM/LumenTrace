// The campanile of Pisa, drawn upright and then leant as one piece: eight storeys,
// a blind arcade, six open galleries of thirty columns, and the room of the bells
// that its last builder set a little straighter than the rest.
const marble='marble-white #e6e0d2|ded7c7|ece6d9|d3ccbc',white='marble-white #ece7da',shade='marble-white #bfb8a8',grey='marble-dark #8e8e8c',deep='limestone #2b2824',bronze='bronze #4d5a48'
const LEAN=3.97*Math.PI/180,{sin,cos,PI}=Math
// A place of the upright tower, after it has leant ahead. Its low edge stays on the ground.
const T=(u,y,v,l=LEAN)=>[u,.54+y*cos(l)-v*sin(l),v*cos(l)+y*sin(l)]
const P=(a,r,y)=>T(r*sin(a),y,r*cos(a))
export default {
 id:'leaning-tower-of-pisa',name:'Leaning Tower of Pisa',words:'torre di pisa torre pendente campanile piazza dei miracoli',city:'Pisa',country:'Italy',
 at:[43.723007,10.396633],heading:180,year:1372,sea:2,foot:{r:8.4},
 source:"Opera della Primaziale Pisana; Wikipedia, Leaning Tower of Pisa (55.86 m on the low side, 56.67 m on the high side, base 15.5 m across, leans 3.97 degrees to the south)",
 dims:[{what:'height of the high side',m:56.67,along:'y'},{what:'width of its foot',m:15.5,along:'u',from:3,to:6},{what:'width of a gallery',m:15.5,along:'u',from:16.4,to:17}],
 view:{eye:[-80,1.7,20],look:[2,26.3,11.3],lens:30,hour:9.5,near:[-17,1.7,9]},
 build(k){
   const near=k.level>0
   const drum=(y,Y,r,look,o)=>k.bar(T(0,y,0),T(0,Y,0),r,look,o)
   // ---- the lawn is cut out around its foot
   k.cyl(0,0,0,.14,11.6,shade);k.cyl(0,0,0,.6,8.3,marble);k.cyl(0,0,0,.5,11.8,marble,{hole:.95})
   drum(-.4,11.2,near?7.25:7.7,marble)
   for(let r=0;r<6;r++)drum(11+r*6,17+r*6,near?5.75:7.1,r%2?marble:shade)
   drum(47,54.6,near?5.35:5.6,marble)
   for(let r=0;r<7;r++){const y=11+r*6;drum(y-.5,y-.05,7.72,white);drum(y-.95,y-.5,7.35,marble)}
   drum(54.4,55.1,5.75,white);drum(55.1,55.55,6,white)
   if(!near){for(let r=0;r<6;r++)drum(14.6+r*6,16.2+r*6,7.4,white);drum(55.5,56.3,5.9,shade,{hole:.95});return}
   // ---- the ground: fifteen half columns, blind arches, a lozenge in each
   const n=15,w=2*PI/n
   // A door or a hole: flat, b to each side of a.
   const hole=(a,b,r,y,Y,look)=>k.quad(P(a-b,r,y),P(a+b,r,y),P(a+b,r,Y),P(a-b,r,Y),look)
   const arc=(a0,half,r,y,h,look,b,m=6)=>{const p=i=>{const t=PI*i/m;return P(a0-half*cos(t),r,y+h*sin(t))};for(let i=0;i<m;i++)k.bar(p(i),p(i+1),b,look)}
   for(let i=0;i<n;i++){
     const a=(i+.5)*w,m=a+w/2
     k.bar(P(a,7.35,.3),P(a,7.35,7),.42,i%3?marble:grey);k.bar(P(a,7.35,7),P(a,7.4,7.8),.42,white,{top:.62});k.bar(P(a,7.35,-.2),P(a,7.35,.4),.62,white)
     arc(m,w/2,7.42,7.8,1.95,white,.2,8);arc(m,w/2-.05,7.3,7.75,1.6,shade,.12)
     // Lozenges with a dark inlay.
     for(const [s,q] of [[1.05,shade],[.62,grey]])for(const e of [-1,1]){const x=P(m,7.32,7.9-s),z=P(m,7.32,7.9+s),c=P(m+e*s/7.6,7.32,7.9);k.tri(x,c,z,q);k.tri(z,c,x,q)}
     for(const y of [2.2,4.4,6])k.bar(P(m-w/2+.05,7.16,y),P(m+w/2-.05,7.16,y),.17,grey)
   }
   // The door, on the side away from the lean's view.
   {const a=-PI/2;for(const s of [-1,1]){k.bar(P(a+s*.16,7.45,0),P(a+s*.16,7.45,3.6),.2,white)}arc(a,.16,7.5,3.6,1,white,.18);hole(a,.14,7.4,.5,3.7,'oak #3b2c20')}
   // ---- six galleries: thirty columns, arches from one to the next
   const c=30,q=2*PI/c
   for(let r=0;r<6;r++){
     const y=11+r*6,h=3.35
     for(let i=0;i<c;i++){
       const a=(i+.5)*q
       k.bar(P(a,7.28,y+.25),P(a,7.28,y+h),.19,k.random()<.12?grey:marble,{top:.165});k.bar(P(a,7.28,y+h),P(a,7.28,y+h+.5),.17,white,{top:.32});k.bar(P(a,7.28,y-.05),P(a,7.28,y+.27),.3,white)
       arc(a+q/2,q/2-.018,7.3,y+h+.5,.66,white,.15,4)
       k.bar(P(a,7.24,y+h+.5),P(a,7.24,y+5.1),.17,marble,{top:.42})
     }
     drum(y+4.55,y+5.1,7.38,marble,{hole:.94});drum(y+4.7,y+5.05,7.3,deep)
     for(const a of [PI*.1+r*.9,PI*1.1+r*.9])hole(a,.09,5.8,y+.2,y+2.6,deep)
   }
   // ---- the bells: six great arches and six small ones between bands of grey
   for(const y of [48.2,49.3,50.4,51.5])drum(y,y+.42,5.4,grey)
   for(let i=0;i<12;i++){
     const a=i*PI/6,big=i%2===0,s=big?1.02:.55,b=s/5.4
     hole(a,b,5.5,47.6,big?51:51.6,deep);hole(a,b*.7,5.47,big?51:51.6,big?51.75:52,deep)
     arc(a,b,5.45,big?51:51.6,s,big?grey:white,.17);for(const e of [-1,1])k.bar(P(a+e*b,5.45,47.4),P(a+e*b,5.45,big?51:51.6),.17,white)
     if(big){const p=P(a,5.55,50.9);k.cyl(p[0],p[2],49.3,50.6,.62,bronze,{top:.36});k.ball(p[0],50.6,p[2],.36,.3,.36,bronze);k.bar(P(a-b,5.35,51),P(a+b,5.35,51),.07,'cast-iron')}
     k.bar(P(a+PI/12,5.45,47.3),P(a+PI/12,5.45,53.2),.2,white)
   }
   for(let i=0;i<36;i++)k.bar(P(i*PI/18,5.55,53.7),P(i*PI/18,5.85,54.4),.13,white)
   // The iron rails of the visitors.
   for(const [r,y,m] of [[7.5,47,40],[5.75,55.4,30]]){
     for(let i=0;i<m;i++)k.bar(P(i*2*PI/m,r,y),P(i*2*PI/m,r,y+.98),.025,'cast-iron #55585a')
     for(const h of [.5,.97])for(let i=0;i<m;i++)k.bar(P(i*2*PI/m,r,y+h),P((i+1)*2*PI/m,r,y+h),.022,'cast-iron #55585a')
   }
 }
}
