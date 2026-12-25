// The Millau Viaduct. A deck of steel 2,460 m long on seven slim piers across the valley of
// the Tarn, each with a mast and eleven pairs of stays. u runs north along it.
const pier='concrete-cast #c2bdb2|bcb7ac',steel='steel-painted #e9eae8',road='asphalt-worn #5a5957',screen='glass-clear',stay='steel-painted #dfe1e0',grass=['lawn #7c8252','lawn #878a5a','lawn #747b4c'],rock='limestone #b9ad93'
// The middle is between the piers 2 and 3, the tallest. Places and heights of the piers, north to south.
const piers=[[513,94.5],[171,245],[-171,221.1],[-513,144.2],[-855,136.4],[-1197,111.9],[-1539,77.6]]
// The road climbs to the south by 3 in 100, on a circle of 20 km.
const under=u=>245-.03025*(u-171),bend=u=>-u*u/40000,floor=u=>{const p=[[717,under(717)-3],...piers.map(([u,h])=>[u,under(u)-h]),[-1743,under(-1743)-3]];for(let i=1;i<p.length;i++)if(u>=p[i][0]){const [a,b]=[p[i-1],p[i]];return b[1]+(a[1]-b[1])*(u-b[0])/(a[0]-b[0])}return p.at(-1)[1]}
export default {
 id:'millau-viaduct',name:'Millau Viaduct',words:'viaduc de millau bridge tarn foster virlogeux cable stayed',city:'Millau',country:'France',
 at:[44.084520,3.021704],heading:265,year:2004,foot:{w:2500,l:420},sea:365,
 source:'Compagnie Eiffage du Viaduc de Millau and Foster + Partners (343 m to the top of mast 2, 2,460 m long, spans of 342 m, deck 32 m wide, piers of 78 to 245 m)',
 dims:[{what:'height at pier 2',m:343,along:'y',in:{u:[160,182]}},{what:'length',m:2460,along:'u',from:236},{what:'height of pier 2 to the deck',m:245,along:'y',in:{u:[160,182],v:[-14,14]},from:-3,to:245.1}],
 view:{eye:[620,60,760],look:[-60,190,0],lens:26,hour:18,near:[171,1.7,44]},
 build(k){
   const near=k.level>0,n=near?44:5,at=i=>717-2460*i/n
   for(let i=0;i<n;i++){
     const a=at(i),b=at(i+1),p=(u,o,v)=>[u,under(u)+o,bend(u)+v],cut=u=>[p(u,4.2,-13.9),p(u,3.2,-16),p(u,0,-2.6),p(u,0,2.6),p(u,3.2,16),p(u,4.2,13.9)]
     // The box of the deck is like a wing. Screens of clear plastic keep the wind off.
     if(!near){k.beam(p(a,2.1,0),p(b,2.1,0),32,steel,4.2);continue}
     k.loft([cut(a),cut(b)],steel,{cap:!i||i===n-1})
     for(const s of [-1,1]){k.beam(p(a,4.3,s*8.1),p(b,4.3,s*8.1),11.6,road,.2);k.beam(p(a,5.7,s*15),p(b,5.7,s*15),.06,screen,3);for(const h of [5,7.2])k.beam(p(a,h,s*15.1),p(b,h,s*15.1),.1,steel,.12);k.beam(p(a,5,s*2.2),p(b,5,s*2.2),.12,steel,.5)}
   }
   for(const [u,h] of piers){
     const y=under(u),g=y-h,v=bend(u),turn=u/20000*180/Math.PI,split=Math.max(g+4,y-90)
     k.at(u,0,v,turn,()=>{
       if(!near){k.box(0,0,g-1,y,12,14,pier);k.beam([0,y,0],[0,y+98,0],5,steel,2.6);for(const m of [-1,1])k.bar([0,y+80,0],[m*130,y+4-m*3.9,0],1.4,stay);return}
       // One trunk that parts in two 90 m below the deck, so that it can bend with the heat.
       const s=Math.min(1,h/245),w=q=>8.5+8*s*((y-q)/h)**1.15,d=q=>5.5+6*s*((y-q)/h),cut=(q,m)=>{const W=m?3:w(q)/2,D=d(q),o=m?m*(2.2+2.9*(1-(y-q)/90)*.55+w(q)*.12):0;return [[o-W,q,-D*.5],[o-W*.5,q,-D],[o+W*.5,q,-D],[o+W,q,-D*.5],[o+W,q,D*.5],[o+W*.5,q,D],[o-W*.5,q,D],[o-W,q,D*.5]]}
       const j=near?Math.max(2,Math.round((split-g)/18)):1;for(let i=0;i<j&&split>g+5;i++)k.loft([cut(g+(split-g)*i/j,0),cut(g+(split-g)*(i+1)/j,0)],pier)
       for(const m of [-1,1])for(let i=0,q=near?4:1;i<q;i++)k.loft([cut(split+(y-split)*i/q,m),cut(split+(y-split)*(i+1)/q,m)],pier)
       k.box(0,0,g-1,g+1.4,w(g)+7,d(g)*2+7,rock)
       // The mast: two legs in the line of the road, then one, 87 m in all, with the stays in its middle.
       const t=y+4.2,top=y+98,mid=t+38;for(const m of [-1,1])k.beam([m*7.6,t-1,0],[m*.9,mid,0],near?2.4:3,steel,2.8);k.beam([0,mid-2,0],[0,top,0],near?2.8:3.4,steel,2.4)
       if(near){for(const m of [-1,1])k.box(m*7.6,0,t-.6,t+1.4,4,4,steel);k.lamp(0,top+.001-.4,0,.35)}
       for(const m of [-1,1])for(let i=near?0:5;i<11;i+=near?1:5)for(const o of near?[-.45,.45]:[0]){const x=m*(36+i*12.6);k.bar([m*.4,mid+4+i*4,o*.6],[x,t-.03025*x,o*2],near?.13:.5,stay)}
     })
   }
   // The valley as a strip of its two slopes, so that every pier stands on its own ground (assumed between the piers).
   const m=near?40:5;for(let i=0;i<m;i++){const a=730-2490*i/m,b=730-2490*(i+1)/m,cut=u=>{const g=floor(u)+(near?1.6*Math.sin(u*.031)*Math.sin(u*.0047):0)-.6,v=bend(u);return [[u,-2,v-70-g*.75],[u,g*.7,v-48-g*.16],[u,g,v-26],[u,g,v+26],[u,g*.7,v+48+g*.16],[u,-2,v+70+g*.75]]};const z=c=>near?c:[c[0],c[2],c[3],c[5]];k.loft([z(cut(a)),z(cut(b))],grass[i%3],{closed:false,cap:false})}
   if(near)for(let i=0;i<190;i++){const u=700-2420*k.random(),s=k.random()<.5?-1:1,f=.1+.9*k.random(),g=floor(u);if(piers.some(([p])=>Math.abs(p-u)<24)&&f<.4)continue;const v=bend(u)+s*(26+f*(22+g*.16)),y=g*(1-.3*f)-.6,r=2+2.6*k.random();k.ball(u,y+r*.7,v,r,r*(.9+.4*k.random()),r,i%3?'leaf #55653a':'leaf #66713f')}
 }
}
