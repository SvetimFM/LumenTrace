// The Parthenon as it stands on the Acropolis today: eight columns by seventeen,
// the two ends upright, the flank to the south still open where the powder blew up
// in 1687, and pieces of new white marble between the honey of the old.
const old='marble-white #d9c6a0|cfb98f|e2d2b0|c8b189',new_='marble-white #e6dabf',shade='marble-white #b39c74',rock='limestone #b9b0a0|a89f8f|c4bbab'
const L=33.55,W=14.25,Y=1.65,H=Y+10.43 // axes of the corner columns, the floor, the top of the columns
export default {
 id:'parthenon',name:'Parthenon',words:'parthenon acropolis athens temple athena akropolis',city:'Athens',country:'Greece',
 at:[37.971503,23.726618],heading:77,year:-432,sea:156,foot:{p:[[-17,36.3],[17,36.3],[17,-36.3],[-17,-36.3]]},
 source:'Acropolis Restoration Service; Encyclopaedia Britannica and Wikipedia, Parthenon (69.5 by 30.9 m on the upper step, columns 10.4 m high and 1.9 m across, entablature 3.3 m)',
 dims:[{what:'height to what is left of the gable',m:18.4,along:'y'},{what:'length of the upper step',m:69.5,along:'v',from:1.2,to:1.6},{what:'width of the upper step',m:30.9,along:'u',from:1.2,to:1.6}],
 view:{eye:[42,1.7,-68],look:[0,9,-4],lens:28,hour:18,near:[7,1.7,-49]},
 // What one walks on: across, along, how far each way, and how high.
 treads:[[0,0,19.25,38.5,.35],[0,0,16.9,36.2,.72],[0,0,16.17,35.47,1.18],[0,0,15.45,34.75,Y]],
 build(k){
   const near=k.level>0
   // ---- the rock and the three steps
   k.box(0,0,0,.35,38.5,77,rock);k.box(0,0,.3,.72,33.8,72.4,old);k.box(0,0,.72,1.18,32.35,70.95,old);k.box(0,0,1.18,Y,30.9,69.5,old)
   if(near)for(let i=0;i<44;i++){const s=k.random()<.5?-1:1,r=.3+k.random()*.7;k.box(s*(17.4+k.random()*1.6),(k.random()-.5)*74,.3,.35+r*.7,.8+r,.6+k.random(),k.random()<.5?old:rock,{turn:k.random()*90})}
   // ---- the columns. Those of the southern flank that are missing or broken: [number, share that stands].
   const Z=i=>-L+i*2*L/16,broken={7:.0,8:.32,9:.0,10:.22,11:.55}
   const col=(u,v,share=1,look=old,r=.955,y=Y,Q=H)=>{
     if(!share)return
     if(!near){k.box(u,v,y,y+(Q-y)*share,1.75,1.75,look);return}
     if(share<1){k.cyl(u,v,y,y+(Q-y)*share,r,look,{top:r*(1-.2*share)});return}
     k.column(u,v,y,Q,r,look,{order:'doric',slim:.78,flutes:20})
     // The joints of the drums, one mended with new marble.
     if(k.random()<.35)k.cyl(u,v,y+2+k.random()*3,y+5.4+k.random()*1.6,r*.975,new_,{top:r*.93})
   }
   for(const s of [-1,1])for(let i=0;i<8;i++)col((i-3.5)*2*W/7,s*L)
   // The right side, seen from the east, is the north: put up again in the 1920s.
   for(let i=1;i<16;i++){col(-W,Z(i));col(W,Z(i),broken[i]===undefined?1:broken[i])}
   // ---- the entablature: architrave, triglyphs and metopes, cornice
   const beam=(l,n,top=true)=>{
     k.box(0,0,H,H+1.35,l,1.75,old);if(!near){k.box(0,0,H+1.35,top?H+3.3:H+2.7,l,1.7,old);return}
     k.box(0,.02,H+1.22,H+1.35,l,1.86,old)
     k.box(0,-.06,H+1.35,H+2.7,l,1.6,shade)
     for(let i=0;i<=n;i++){const u=(i/n-.5)*(l-.86);k.box(u,.02,H+1.35,H+2.7,.84,1.76,old);k.box(u,.9,H+1.04,H+1.2,.84,.1,old);for(const e of [-.14,.14])k.box(u+e,.9,H+1.42,H+2.56,.06,.05,shade)
       if(i<n&&k.random()<.6){k.ball(u+l/n*.36,H+2,.74,.22,.5,.12,old,{tilt:0});k.ball(u+l/n*.62,H+1.95,.74,.24,.44,.12,old)}}
     if(!top)return
     k.box(0,.28,H+2.7,H+3.3,l+(l<40?1.1:0),2.5,old);for(let i=0;i<=n*2;i++)k.box((i/n/2-.5)*(l-.8),1.25,H+2.58,H+2.7,.78,.55,old)
   }
   for(const s of [-1,1])k.at(0,0,s*L,s>0?0:180,()=>beam(2*W+1.8,14))
   k.at(-W,0,0,270,()=>beam(2*L-1.6,32));
   k.at(W,0,(Z(0)+Z(6))/2+.4,90,()=>beam(Z(6)-Z(0)-.2,12));k.at(W,0,(Z(12)+Z(16))/2-.4,90,()=>beam(Z(16)-Z(12)-.2,8,false))
   // ---- what is left of the gables: more in the west, two corners in the east
   const top=H+3.3
   k.at(0,0,-L,180,()=>{
     // Blocks of the back wall, stepped, and the slope over the corners.
     for(const [u,w,h] of [[-10.6,3,1],[-7.6,3,1.75],[-4.6,3,2.5],[-1.55,3.1,3.05],[1.5,3,2.95],[4.5,3,2.2],[7.4,2.8,1.5],[10,2.4,.95]])k.box(u,-.35,top,top+h,w,.7,k.random()<.2?new_:old)
     for(const s of [-1,1])k.beam([s*15.2,top+.1,.4],[s*(s>0?8.4:6.2),top+(s>0?1.95:2.5),.4],.55,old,1.6)
     if(near){k.ball(-5.2,top+1.2,.55,.5,.95,.45,old);k.ball(-4.2,top+1.1,.55,.45,.85,.45,old);k.ball(-5.1,top+2.2,.6,.22,.28,.24,old)}
   })
   k.at(0,0,L,0,()=>{
     for(const [u,w,h] of [[-12,3.2,.8],[-9.4,2.2,1.4],[11.8,3.4,.85],[8.9,2.4,1.5]])k.box(u,-.35,top,top+h,w,.7,old)
     for(const s of [-1,1])k.beam([s*15.2,top+.1,.4],[s*9.2,top+1.75,.4],.55,old,1.6)
     // Dionysos lies in his corner, the horses of Helios beside him.
     if(near){k.limb([10.8,top+.3,.7],[9.6,top+.45,.7],.3,new_);k.limb([9.6,top+.5,.7],[9.4,top+1.1,.7],.28,new_);k.ball(9.4,top+1.4,.7,.17,.22,.18,new_);for(const u of [13,12.5])k.ball(u,top+.4,.8,.2,.42,.45,new_,{tilt:30})}
   })
   // ---- the room of the goddess: the west porch whole, walls as high as they are now
   k.box(0,0,Y,Y+.7,21.8,59,old)
   for(const s of [-1,1])for(let i=0;i<6;i++)col((i-2.5)*3.75,s*28.2,s<0?1:i%5?.45+.3*k.random():.98,s<0?old:i%2?new_:old,.82,Y+.7,H-.35)
   k.box(0,-28.2,H-.35,H+1.6,21.4,1.5,old);if(near)k.box(0,-28.95,H+.7,H+1.7,21.4,.1,shade)
   for(const s of [-1,1]){k.box(s*6.7,-23.2,Y+.7,H+.6,8.2,1.9,old);k.box(s*10.2,-25,Y+.7,H+1.5,1.2,6,old);k.box(s*10.2,-15.5,Y+.7,Y+6.6-(s>0?1.6:0),1.2,14,old);k.box(s*10.2,14,Y+.7,Y+4.2+(s<0?2.2:0),1.2,16,old)}
   k.box(0,-23.2,H-1.6,H+.6,5.4,1.9,new_)
   if(!near)return
   for(let i=0;i<34;i++){const s=i%2?1:-1,z=-22+k.random()*44,y=Y+2+k.random()*(z<0||s<0?3:1);k.box(s*10.2,z,y,y+.5+k.random()*1.4,1.22,1.1+k.random()*1.6,k.random()<.35?new_:old)}
   for(let i=0;i<14;i++)k.box((k.random()-.5)*15,(k.random()-.5)*40,Y+.7,Y+1.1+k.random()*.8,.7+k.random(),1+k.random(),k.random()<.3?new_:old,{turn:k.random()*180})
   k.close(7,1.7,-45,()=>{for(const s of [-1])for(let i=0;i<24;i++)for(let j=0;j<3;j++)k.box((i-11.5)*1.3,s*(34.8+j*-.0+(2-j)*.72)-.02,.32+j*.45,.34+j*.45,.02,.6,shade)})
 }
}
