// Al-Khazneh, the Treasury of Petra: a front of two storeys cut from the cliff, with a round
// temple between two halves of a pediment and an urn on its top. Only the rock around it is drawn.
const rock='sandstone #b97a55|b06f4b|c4875f|a9684a|cb9068',face='sandstone #cf9468|c98c61|d59c70',plain='sandstone #cc9166',pale='sandstone #dba67c|d59f74',deep='sandstone #8a5238',dark='sandstone #3a2118',worn='sandstone #c0835b'
const {sin,cos,abs,max,min,PI}=Math
export default {
 id:'petra-treasury',name:'Al-Khazneh',words:'petra treasury khazneh khazne wadi musa nabataean rock jordan siq',city:'Wadi Musa',country:'Jordan',
 at:[30.322075,35.451525],heading:69.3,year:30,foot:{p:[[-17,7],[17,7],[17,-12],[-17,-12]]},sea:880,
 // The court before it is a gorge that the heights of the land know only as a slope.
 stand:[-24,60],court:[[-26,-1],[26,-1],[34,74],[-36,74]],
 source:'Archnet, Khaznat al-Fir awn (38.77 m to the top of the urn, 24.90 m wide); the urn is 11 feet high (Biblical Archaeology Society); direction from OpenStreetMap; the heights between are assumed',
 dims:[{what:'height to the top of the urn',m:38.77,along:'y',from:0,to:38.78},{what:'width of the front, at its plinth',m:24.9,along:'u',from:-.4,to:0},{what:'height of the urn',m:3.35,along:'y',from:35.42,to:38.78}],
 view:{eye:[-4,1.7,55],look:[2.9,21.8,.3],lens:25.4,hour:9.5,near:[0,1.7,13]},
 build(k){
   const near=k.level>0
   // ---- the rock: a rough skin around the front, which lies back in it
   const skin=(u,y)=>5.4+.02*y+1.1*sin(y*.21+u*.4)+.7*sin(y*.53-u*.3)+(near?1.1*(k.random()-.5):0)
   if(near){
     const Y=[0,3,6.5,10,13.5,17,20.5,24,27.5,31,34.5,38,41,43.5,46],U=[-17,-15.6,-14.2,-13.2]
     const net=(us,ys)=>{const p=ys.map(y=>us.map((u,i)=>{const edge=abs(u)<13.3&&y<41.1;return [u+(edge?0:.6*(k.random()-.5)),y+(y>.1&&!edge?.8*(k.random()-.5):.02),skin(u,y)-(abs(u)>16.9?1.4:0)]}));
       for(let j=1;j<ys.length;j++)for(let i=1;i<us.length;i++){const c=rock.split(' ')[0]+' '+rock.split(' ')[1].split('|')[(j*2+i+(k.random()<.4?1:0))%5].replace(/^#?/,'#');k.quad(p[j-1][i-1],p[j-1][i],p[j][i],p[j][i-1],c)}}
     net(U,Y);net(U.map(u=>-u).reverse(),Y);net([-13.2,-9.5,-6,-2,2,6,9.5,13.2],[41,43.5,46])
   }else for(const s of [-1,1])k.box(s*15.1,-3,.02,46,3.8,17,'sandstone #b97a55')
   for(const s of [-1,1])k.box(s*14.9,-3.6,.02,45,4.2,16.5,near?rock:'sandstone #b97a55')
   k.box(0,-3.4,40.6,45,26,16.6,near?rock:'sandstone #b97a55');k.box(0,-9,.02,41,26,5.4,plain)
   // The hollow of the upper part, darker towards the back.
   if(near){k.box(0,-6.2,18,40.6,25.6,.3,deep);for(let i=0;i<14;i++)k.box(0,-6.02,19+i*1.55,19.3+i*1.55+.5*k.random(),25,.1,i%2?worn:face)}
   // ---- the lower storey
   k.box(0,-1.4,-.4,0,24.9,9,plain);k.box(0,-1.4,.02,.9,24.6,8.6,near?face:plain)
   for(const s of [-1,1]){k.box(s*9.55,-2.8,.9,15.2,5.7,7.2,near?face:plain)
     const cols=near?[2.4,6.55,11.3]:[2.4,6.55,11.3]
     cols.forEach((u,i)=>k.column(s*u,i>1?.72:2.1,.9,12.65,.74,near?pale:plain,{order:'corinthian',slim:.86}))
     if(near)k.column(s*7.75,.72,.9,12.65,.7,pale,{order:'corinthian',slim:.86})
   }
   if(near){// The porch behind the columns, with the great door and one to each side.
     k.box(0,-5.6,.9,13,13.5,.8,face);k.box(0,-5.15,1.5,9.2,3.6,.1,dark);for(const s of [-1,1])k.box(s*2.05,-5.1,1.5,9.6,.5,.35,pale);k.box(0,-5.1,9.2,9.9,4.8,.4,pale);k.gable(0,-5,9.9,.9,5.2,.5,pale);for(let i=0;i<5;i++)k.box(0,-4.9+.3*(4-i),.9+i*.13,.9+(i+1)*.13,5,.9,face)
     for(const s of [-1,1])k.at(s*6.68,0,-2.7,-90*s,()=>{k.box(0,.03,1.2,6.8,1.9,.1,dark);for(const t of [-1,1])k.box(t*1.2,.08,1.2,7.2,.4,.25,pale);k.box(0,.1,6.8,7.4,3,.4,pale);k.disc(0,8.7,.05,.8,.14,dark)})
     k.box(0,-2,12.2,12.65,13.4,7,deep)
     // Riders beside the outer columns, worn by the weather.
     for(const s of [-1,1])k.at(s*9.55,2.2,.86,0,()=>{k.box(0,0,-1.2,0,2.4,.5,face);k.limb([-.7*s,2.2,0],[.6*s,2.4,0],.55,worn);k.limb([.6*s,2.6,.05],[1*s,3.9,.1],.32,worn);k.limb([1*s,3.9,.1],[1.25*s,3.5,.15],.2,worn);for(const u of [-.8,-.4,.5,.9])k.limb([u*s,1.9,0],[u*s*1.05,.1,.05],.17,worn);k.limb([-.2*s,3,.1],[-.15*s,5,.05],.42,worn,{top:.36});k.ball(-.1*s,5.6,.05,.3,.38,.3,worn);k.limb([.1*s,4.6,.2],[.7*s,3.9,.3],.14,worn)})
   }else k.box(0,-3.5,.9,12.65,13.4,3,'sandstone #6d3f2b')
   // Entablature, with garlands in its frieze, and the low pediment over the four columns.
   const beam=(u,v,w,l,y,h,look=face)=>{if(!near){k.box(u,v,y,y+h,w,l,plain);return}k.box(u,v,y,y+h*.32,w,l,look);k.box(u,v,y+h*.32,y+h*.7,w-.24,l-.24,worn);k.box(u,v,y+h*.7,y+h*.84,w+.3,l+.3,pale);k.box(u,v,y+h*.84,y+h,w+.8,l+.8,look)}
   beam(0,-1.2,24.4,5.4,12.65,2.4);beam(0,.6,14.9,4.6,12.65,2.4)
   if(near){for(let i=0;i<12;i++){const u=(i-5.5)*1.18;k.disc(u,14.15,2.8,.26,.16,pale);k.limb([u-.5,14.3,2.82],[u,13.85,2.85],.07,pale);k.limb([u,13.85,2.85],[u+.5,14.3,2.82],.07,pale)}
     k.gable(0,.4,15.05,2.6,15.2,4.6,face);for(const s of [-1,1])k.beam([s*7.9,15.15,2.85],[0,17.8,2.85],.6,pale,.42);k.box(0,2.85,15.05,15.3,15.9,.5,pale)
     k.ball(0,16.4,2.75,.7,.6,.2,worn);for(const s of [-1,1]){k.limb([s*.6,16.3,2.75],[s*3.2,15.75,2.75],.18,worn,{top:.06});k.limb([s*7.9,15.5,2.4],[s*7.7,16.7,2.5],.35,worn,{top:.2})}k.limb([0,17.8,2.6],[0,18.7,2.6],.4,worn,{top:.25})
   }else k.gable(0,.4,15.05,2.6,15.2,4.6,plain)
   k.box(0,-2.2,15.05,18.4,24.4,7.6,near?face:plain);if(near){k.box(0,-2.2,18.1,18.5,24.7,8,pale);k.box(0,-2.2,15.05,15.5,24.6,7.9,pale)}
   // ---- the upper storey: two halves of a temple front and the round temple between them
   const foot=18.5,top=27.6,crown=29.7
   for(const s of [-1,1]){
     k.box(s*9.15,-3.6,foot,top,4.9,4.6,near?face:plain)
     for(const [u,v] of near?[[6.75,.55],[11.35,.55],[6.75,-2.6]]:[[6.75,.4],[11.35,.4]])k.column(s*u,v-.35,foot+.9,top,.56,near?pale:plain,{order:'corinthian',slim:.88})
     if(near){k.box(s*9.05,-.2,foot,foot+.9,6,2.2,pale);k.box(s*9.05,-1.22,foot+1.2,top-.6,2.9,.14,deep)}
     beam(s*9.1,-2.3,6.1,5.2,top,2.1)
     // Half a pediment: it rises towards the middle and breaks off.
     const a=[s*12.5,crown],b=[s*5.9,crown],c=[s*5.9,crown+2.7]
     for(const v of [.55,-4.6])k.tri([...a,v],[...b,v],[...c,v],near?face.split('|')[0]:plain)
     k.quad([...b,.55],[...c,.55],[...c,-4.6],[...b,-4.6],plain);k.quad([...a,.55],[...c,.55],[...c,-4.6],[...a,-4.6],plain)
     if(near){k.beam([s*12.6,crown+.1,.5],[s*5.7,crown+2.95,.5],.5,pale,.4);k.beam([s*5.8,crown,.5],[s*5.8,crown+2.8,.5],.3,pale)
       // A dancer on a socle between the columns, and an eagle at the corner.
       k.at(s*9.05,foot+1,-.35,0,()=>{k.cyl(0,0,.6,3.4,.8,worn,{top:.42,deep:.7});k.limb([0,3.3,0],[s*.1,4.6,.05],.42,worn,{top:.46});k.ball(s*.12,5.5,.05,.3,.38,.3,worn);k.limb([.4,4.7,0],[1,5.7,.1],.16,worn);k.limb([-.4,4.7,0],[-.95,3.9,.2],.16,worn);k.limb([.5,1,.2],[.7,3,.1],.2,worn)})
       k.ball(s*12,crown+.7,.2,.3,.6,.3,worn)
     }
   }
   k.at(0,0,-2.1,0,()=>{
     k.cyl(0,0,foot,foot+.9,3.55,near?pale:plain);k.cyl(0,0,foot,top,2.35,near?face:plain)
     k.ring(near?6:4,2.95,()=>k.column(0,0,foot+.9,top,.54,near?pale:plain,{order:'corinthian',slim:.88}),near?{from:-150,to:150}:{from:-75,to:75})
     if(near){for(const [a,b,r] of [[0,.7,3.45],[.7,1.45,3.3],[1.45,1.75,3.6],[1.75,2.1,3.95]])k.cyl(0,0,top+a,top+b,r,b===1.45?worn:a>1?pale:face);k.ring(10,3.32,()=>k.disc(0,top+1.08,0,.24,.14,pale),{from:-90,to:90})
       k.at(0,foot+1,2.45,0,()=>{k.cyl(0,0,.2,3.6,.75,worn,{top:.45,deep:.7});k.limb([0,3.5,0],[0,4.7,.05],.44,worn,{top:.48});k.ball(0,5.6,.05,.3,.4,.3,worn);k.limb([.45,4.7,0],[.75,3.4,.2],.17,worn);k.limb([-.45,4.7,0],[-.6,3.5,.35],.17,worn);k.limb([-.6,3.5,.35],[-.8,4.8,.45],.13,worn)})
     }else k.cyl(0,0,top,crown,3.6,plain)
     // The roof like a tent, a capital and the urn, with the marks of the bullets.
     k.revolve(0,0,near?[[crown,3.75],[crown+.8,3.15],[crown+1.8,2.3],[crown+2.9,1.5],[34.2,.95]]:[[crown,3.75],[34.2,.95]],near?face.split('|')[0]:plain)
     k.cyl(0,0,34.2,35.1,.8,near?pale:plain,{top:1.25});k.box(0,0,35.1,35.42,2.6,2.6,near?pale:plain)
     k.revolve(0,0,near?[[35.42,.7],[35.62,.5],[35.95,1],[36.5,1.35],[37,1.38],[37.4,1.1],[37.65,.62],[37.85,.6],[38,.85],[38.2,.8],[38.5,.4],[38.77,.12]]:[[35.42,.6],[36.6,1.35],[38.77,.15]],near?pale.split('|')[0]:plain)
     if(near)for(let i=0;i<9;i++){const a=(k.random()-.5)*2;k.ball(1.32*sin(a),36.3+.9*k.random(),1.32*cos(a),.1,.1,.1,deep)}
   })
   if(!near)return
   // The two rows of notches beside the front, and the chamber below the ground is not drawn.
   for(const s of [-1,1])for(let i=0;i<12;i++)k.box(s*12.75,4.6,3+i*2.6,3.35+i*2.6,.3,.35,dark)
   k.close(0,5,2,()=>{for(let i=0;i<40;i++)k.ball((k.random()-.5)*24,.1,3.6+4*k.random(),.1+.2*k.random(),.08+.1*k.random(),.12+.2*k.random(),rock)},30)
 }
}
