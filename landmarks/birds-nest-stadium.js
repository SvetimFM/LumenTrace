// The National Stadium in Beijing, the Bird's Nest. 24 columns of steel and, between them,
// bars in every direction: a nest around a red bowl. Its rim swings from 69 down to 40 m.
const steel='steel-painted #a9acac|a2a5a6|b0b3b2',grey='steel-painted #8f9394',red='concrete-cast #a5342b|9c3028',film='plastic-matte #d8dad6',track='tartan #a54a36',grass='lawn #4e7f38',stone='granite-grey #8d8981'
// Half axes of the outline: along the field u, across it v.
const a=166.5,b=148.2,rim=q=>54.6-14.4*Math.cos(2*q),spot=(q,y,s=1)=>[a*s*Math.cos(q),y,b*s*Math.sin(q)]
// The skin: it leans out towards the shoulder. Up to the rim, then over it to the opening.
const skin=(q,t)=>{const Y=rim(q);if(t<=1){const s=.875+.125*Math.sin(Math.min(1,t*1.06)*Math.PI/2);return spot(q,Math.max(0,(Y-3)*t),s)}const f=t-1,s=1-.455*f;return spot(q,Y-3+3*Math.sin(Math.min(1,f*4)*Math.PI/2)-7*f*f,s)}
export default {
 id:'birds-nest-stadium',name:"Bird's Nest",words:'beijing national stadium olympic birds nest niaochao',city:'Beijing',country:'China',
 at:[39.991404,116.390286],heading:90,year:2008,foot:{w:334,l:298},sea:44,
 source:'Herzog & de Meuron and Arup (333 m long, 296 m wide, 69.2 m at the highest point of the rim, 40 m at the lowest, 24 columns)',
 dims:[{what:'height',m:69.2,along:'y'},{what:'length',m:333,along:'u'},{what:'width',m:296.4,along:'v'}],
 view:{eye:[120,1.7,330],look:[0,26,0],lens:24,hour:17,near:[4,1.7,140]},
 build(k){
   const near=k.level>0,line=(q0,t0,q1,t1,n,r,look)=>{let p=skin(q0,t0);for(let i=1;i<=n;i++){const s=i/n,c=skin(q0+(q1-q0)*s,t0+(t1-t0)*s);k.beam(p,c,r,look,r*.8);p=c}}
   const T=2*Math.PI
   if(near){
     // 24 great lines touch the opening of the roof and run down two sides.
     for(let i=0;i<24;i++){const q=i*T/24;line(q,0,q+.12,1,3,2,steel);line(q+.12,1,q+1.05,2,7,1.5,steel);line(q+.12,1,q-.82,2,7,1.5,steel);line(q-.05,0,q+.12,1,3,1.2,grey);line(q+.05,0,q-.16,1,3,1.2,steel)}
     // And as many by chance as it needs to look like twigs.
     for(let i=0;i<120;i++){const q=k.random()*T,d=(k.random()-.5)*.75;line(q,k.random()*.25,q+d,1,3,.95,i%3?steel:grey)}
     for(let i=0;i<70;i++){const q=k.random()*T,d=(k.random()-.5)*1.2;line(q,1,q+d,1.45+.5*k.random(),3,.9,i%3?steel:grey)}
     for(const t of [1,2])for(let i=0;i<72;i++){const q=i*T/72;k.beam(skin(q,t),skin(q+T/72,t),1.5,steel,1.2)}
   }else for(let i=0;i<12;i++){const q=i*T/12;k.quad(skin(q,0),skin(q+T/12,0),skin(q+T/12,1),skin(q,1),grey);k.quad(skin(q,1),skin(q+T/12,1),skin(q+T/12,1.25),skin(q,1.25),steel);k.quad(skin(q,1.25),skin(q+T/12,1.25),skin(q+T/12,2),skin(q,2),steel)}
   if(!near){k.cyl(0,0,0,1,80,grass,{deep:.7});return}
   // Film between the bars of the roof, the red bowl behind the bars, the ring of galleries.
   const m=36;for(let i=0;i<m;i++){const q=i*T/m,Q=(i+1)*T/m,f=(q,t)=>{const [u,y,v]=skin(q,t);return [u,y-1.4,v]};k.quad(f(q,1.02),f(Q,1.02),f(Q,1.98),f(q,1.98),film)
     const h=q=>rim(q)-13;k.quad(spot(q,0,.8),spot(Q,0,.8),spot(Q,h(Q),.88),spot(q,h(q),.88),red)
     // The stands, in two tiers.
     k.quad(spot(q,1.5,.47),spot(Q,1.5,.47),spot(Q,14,.62),spot(q,14,.62),'plastic-matte #b9443a');k.quad(spot(q,19,.6),spot(Q,19,.6),spot(Q,h(Q)-3,.84),spot(q,h(q)-3,.84),'plastic-matte #c2584c')
     for(const y of [8,15,22])if(i%1===0)k.beam(spot(q,y,.875),spot(Q,y,.875),5,'concrete-cast #b9b5ac',.7)}
   k.cyl(0,0,.05,.5,78,track,{deep:.64});k.box(0,0,.5,.62,105,68,grass);k.cyl(0,0,-.4,.05,164,stone,{deep:.89})
   for(let i=0;i<24;i++){const q=i*T/24,p=spot(q,0,.88);k.box(p[0],p[2],-.2,.7,5,5,stone,{turn:90-q*180/Math.PI})}
 }
}
