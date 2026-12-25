// Tower Bridge. Two towers of steel dressed as castles, two footways high between them, the
// road that opens under those, and chains like crescents to the shores. y 0 is high water.
const stone='granite-grey #b5aa97|aea390|bbb09d',pale='limestone #d8cfbc|d2c8b4',slate='slate-roof #4c5560',blue='steel-painted #3b83ad',white='steel-painted #e4e8e7',red='steel-painted #a8322b',gold='gold',dark='glass-tinted #23272b',road='asphalt-worn #55534f'
const tower=41.2,shore=137.5,deck=10.4
export default {
 id:'tower-bridge',name:'Tower Bridge',words:'tower bridge london thames bascule',city:'London',country:'United Kingdom',
 at:[51.505516,-.075366],heading:293.1,year:1894,afloat:true,foot:{w:290,l:57},sea:3.5,
 source:'City Bridge Foundation and J. E. Tuit, The Tower Bridge, 1894 (towers of 65 m, opening of 200 feet, side spans of 270 feet, piers of 185 by 70 feet, footways 143 feet above high water)',
 dims:[{what:'height above the river',m:65,along:'y'},{what:'length of the piers',m:56.4,along:'v',from:-1,to:3}],
 view:{eye:[130,1.7,225],look:[0,30,0],lens:28,hour:18.5,near:[-41,11.9,17]},
 build(k){
   const near=k.level>0
   k.mirror(()=>{
     k.at(tower,0,0,0,()=>{
       // The pier, pointed against the stream.
       k.box(0,0,-3,8,21.3,38,stone)
       for(const s of [-1,1]){k.cyl(0,s*19,-3,near?6.4:7,10.65,stone,{deep:.86});if(near){k.cyl(0,s*19,6.4,7.2,11,pale,{deep:.86});k.cyl(0,s*19,7.2,9.6,7.4,stone,{deep:.86});k.cyl(0,s*19,9.6,10.4,7.8,pale,{deep:.86})}}
       if(near)k.box(0,0,8,9,22,39,pale)
       const w=12.2,l=20.4
       if(!near){k.box(0,0,8,49,w+2,l+2,stone);for(const s of [-1,1])for(const t of [-1,1]){k.cyl(s*w/2,t*l/2,8,53,2.5,stone);k.cone(s*w/2,t*l/2,53,61,2.3,slate)}k.pyramid(0,0,49,16,w,l-2,slate);return}
       // The road goes through a wide low arch. Its front looks along the bridge.
       k.at(0,0,0,90,()=>{k.arch(0,6.1,8,14.2,22.5,l,9.6,12.2,stone,{kind:'pointed',rise:4.6,n:6,trim:pale,out:.4})})
       k.box(0,0,22.5,49.6,w,l,stone)
       for(const y of [22.2,30.6,39,47.6]){k.box(0,0,y,y+.8,w+.7,l+.7,pale)}
       for(const [W,L,t] of [[w,l,0],[l,w,90]])for(const b of [0,180])k.at(0,0,0,t+b,()=>{
         const f=L/2,wide=W>15,n=wide?3:1
         // Three storeys of windows in frames of pale stone, taller above.
         for(const [y,Y,h] of [[24.2,28,1],[32.4,36.2,2],[41,45.6,3]])for(let i=0;i<n;i++){
           const u=(i-(n-1)/2)*4.6,ww=wide?2.8:4.4
           k.box(u,f+.08,y-.5,Y+(h>1?1.5:.6),ww+.9,.36,pale);k.box(u,f+.2,y,Y,ww,.2,dark)
           for(let j=1;j<(wide?3:4);j++)k.box(u-ww/2+ww*j/(wide?3:4),f+.3,y,Y,.18,.2,pale);k.box(u,f+.3,(y+Y)/2+.4,(y+Y)/2+.6,ww,.2,pale)
           if(h>1)for(let j=0;j<(wide?3:4);j++)k.cone(u-ww/2+ww*(j+.5)/(wide?3:4),f+.32,Y,Y+1,ww/(wide?6:8),dark,{deep:.35})
         }
         if(!wide)return
         // The gate for people on the pier, and a balcony over it.
         k.box(0,f+.2,9,14.6,5,.6,pale);k.at(0,0,f+.55,0,()=>k.filled(0,0,9,12,2.6,dark,{kind:'pointed',deep:.1}));for(const s of [-1,1])for(const y of [10.4,16.6]){k.box(s*6.4,f+.1,y,y+2.8,1.6,.3,pale);k.box(s*6.4,f+.2,y+.3,y+2.5,1,.25,dark)}
         k.box(0,f+.1,16.4,20.4,4.2,.36,pale);for(const i of [-1,0,1])k.box(i*1.25,f+.24,16.9,19.6,.95,.2,dark)
       })
       // Battlements, gables on all four sides, and the steep roof with its lantern.
       k.box(0,0,49.6,50.8,w+1,l+1,pale)
       for(const s of [-1,1]){k.merlons([-w/2+2,s*l/2],[w/2-2,s*l/2],50.8,pale,{wide:.7,gap:.6,high:.8,deep:.4})}
       k.at(0,0,0,0,()=>{for(const [t,f,W] of [[0,l/2-.3,6.4],[180,l/2-.3,6.4],[90,w/2-.2,7.4],[270,w/2-.2,7.4]])k.at(0,0,0,t,()=>{
         k.box(0,f-.5,50.6,53.6,W,1.2,stone);k.tri([-W/2,53.6,f+.1],[W/2,53.6,f+.1],[0,58.6,f+.1],stone);k.tri([-W/2,53.6,f-1.1],[W/2,53.6,f-1.1],[0,58.6,f-1.1],stone)
         for(const s of [-1,1])k.beam([s*(W/2+.15),53.4,f-.4],[0,58.9,f-.4],.4,pale,1.7);k.cone(0,f-.4,58.6,60.4,.3,pale)
         k.box(0,f+.14,51,54.6,W*.5,.1,dark);for(const i of [-1,0,1])k.box(i*W*.14,f+.2,51,54.6,.2,.16,pale);k.gable(0,f-2.6,53.4,4.6,W-.4,4.4,slate)
       })})
       const roof=(r,R,y,Y)=>k.loft([[[-r[0],y,-r[1]],[r[0],y,-r[1]],[r[0],y,r[1]],[-r[0],y,r[1]]],[[-R[0],Y,-R[1]],[R[0],Y,-R[1]],[R[0],Y,R[1]],[-R[0],Y,R[1]]]],slate,{cap:true})
       roof([w/2-.8,l/2-.8],[1.5,3],50.6,60.6);k.box(0,0,60.5,61,3.6,6.6,pale);k.box(0,0,61,62.4,2,4.6,slate);k.pyramid(0,0,62.4,1.6,2.4,5,slate);k.cyl(0,0,62,65,.12,gold);for(const s of [-1,1]){k.cyl(0,s*2.6,61,63.6,.08,gold);k.ball(0,63.6,s*2.6,.22,.22,.22,gold)}
       // Round towers at the corners.
       for(const s of [-1,1])for(const t of [-1,1]){
         const u=s*w/2,v=t*l/2
         k.cyl(u,v,8,52.4,2.25,stone);k.cyl(u,v,8,10,2.6,pale);for(const y of [22.2,30.6,39,47.6])k.cyl(u,v,y,y+.8,2.55,pale)
         k.cyl(u,v,52.4,53.4,2.3,pale,{top:2.75});k.cyl(u,v,53.4,54.4,2.5,pale);k.cone(u,v,54.2,61.6,2.15,slate);k.cyl(u,v,61,63.4,.09,gold);k.ball(u,61.6,v,.28,.28,.28,gold)
         k.at(u,0,v,0,()=>k.ring(8,2.35,i=>{if(i%2){for(const y of [48.9,43,34,25.6])k.box(0,-.05,y,y+2.4,.5,.12,dark);k.pyramid(0,.1,54.4,2,.6,.5,pale)}},{from:22.5,to:382.5}))
       }
     })
     // The road from the shore, and the half of the opening span with its curved belly.
     k.box((tower+10.6+shore)/2,0,deck-1.6,deck,shore-tower-10.6,18.4,near?road:blue)
     k.box(tower,0,deck-1.4,deck-.02,21.3,9,road)
     for(let i=0;i<(near?8:1);i++){const n=near?8:1,a=i*30.4/n+.1,b=(i+1)*30.4/n+.1,d=1.4+4.2*(((a+b)/2)/30.4)**2;k.box((a+b)/2,0,deck-d,deck,b-a,15.2,near&&i%2?'steel-painted #387da6':blue)}
     // High footways: two girders of steel, white and blue.
     for(const s of [-1,1]){const v=s*7.3
       if(!near){k.box(17.5,v,43.6,48.6,35,3.4,white);continue}
       k.box(17.5,v,43.4,44.3,35.1,3.8,blue);k.box(17.5,v,47.9,48.7,35.1,3.8,blue);k.box(17.5,v,44.3,47.9,35,2.7,'glass-tinted #5b7078')
       for(const m of [-1,1])for(let i=0;i<9;i++){const u=i*3.9,o=v+m*1.7;k.bar([u,44.3,o],[u+3.9,47.9,o],.13,white);k.bar([u+3.9,44.3,o],[u,47.9,o],.13,white);k.box(u+3.9,o,44.3,47.9,.24,.24,white)}
     }
     // The chains: a long crescent from the tower, a short one up to the shore.
     const low=[111,13],hang=(a,b,belly,n,out)=>{const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*belly*t*(1-t)],q=t=>[p(t)[0],p(t)[1]-out*4*t*(1-t)-.5]
       for(const s of [-1,1]){const v=s*9.5;for(let i=0;i<n;i++){const A=p(i/n),B=p((i+1)/n),C=q(i/n),D=q((i+1)/n);k.beam([...A,v],[...B,v],.62,blue,.8);k.beam([...C,v],[...D,v],.62,blue,.8);if(!near)continue
         k.bar([...A,v],[...D,v],.16,white);k.bar([...C,v],[...B,v],.16,white);k.bar([...B,v],[...D,v],.18,white);if(D[1]>deck+2&&i<n-1)k.box(D[0],v,deck,D[1],.2,.2,white)}}}
     hang([tower+7,44],low,5.2,near?14:3,3.6);hang([shore-2,24.5],low,1,near?6:1,1.6)
     // Rails along the road.
     if(near)for(const [a,b,v] of [[tower+7.5,shore,9.1],[0,30.5,7.5]])for(const s of [-1,1]){k.box((a+b)/2,s*v,deck+1.1,deck+1.3,b-a,.22,blue);k.box((a+b)/2,s*v,deck,deck+.25,b-a,.3,blue);const n=Math.round((b-a)/2.1);for(let i=0;i<=n;i++)k.box(a+(b-a)*i/n,s*v,deck,deck+1.45,.22,.26,i%4?white:red);k.box((a+b)/2,s*v,deck+.25,deck+1.1,b-a,.06,white)}
     // The gatehouse on the shore.
     k.at(shore,0,0,0,()=>{
       if(!near){k.box(0,0,0,26,7,20,stone);return}
       k.at(0,0,0,90,()=>k.arch(0,3.4,0,15.6,24,19.4,10,6.8,stone,{kind:'pointed',rise:5,trim:pale,out:.35}))
       k.box(0,0,23.6,24.4,7.6,20.2,pale);k.gable(0,0,24.4,5.4,6.4,18.4,slate);for(const s of [-1,1]){for(const t of [-1,1]){k.cyl(t*3.4,s*9.7,0,27,1.35,stone);k.cyl(t*3.4,s*9.7,23.6,24.4,1.6,pale);k.cyl(t*3.4,s*9.7,27,27.8,1.7,pale);k.cone(t*3.4,s*9.7,27.8,32,1.3,slate)}k.box(0,s*9.72,12,16,1.8,.3,pale);k.box(0,s*9.85,12.4,15.6,1.2,.3,dark)}
     })
     k.box(shore+4,0,0,deck-1.7,14,24,stone)
   })
   // Joints of the stone near the gate.
   k.close(-tower,11,11,()=>{for(let i=0;i<20;i++)k.box(-tower,10.3,9.4+i*.65,9.43+i*.65,12.2,.06,'granite-grey #8a8070')})
 }
}
