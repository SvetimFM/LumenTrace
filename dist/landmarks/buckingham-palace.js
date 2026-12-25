// Buckingham Palace: the front of 1913 towards the Mall, in white Portland stone,
// with the balcony in its middle; behind it Nash's palace around a court of golden
// stone, and to the garden a round bay under a flat dome.
const stone='limestone #e6e0d2|ded7c7|ece7da',white='limestone #eeeadf',shade='limestone #bdb5a4',bath='limestone #d8c49c|cfba90|dfcda8',cream='limestone #e0cfa9',deep='glass-tinted #2e343a',roof='slate-roof #6b7075',iron='cast-iron #1f2022',gold='gold #d1a23a'
const {sin,cos,PI,abs}=Math,W=54
export default {
 id:'buckingham-palace',name:'Buckingham Palace',words:'buckingham palace king queen balcony the mall london royal',city:'London',country:'United Kingdom',
 at:[51.501061,-.142499],heading:57.1,year:1913,sea:9,spare:28,foot:{p:[[-54,62],[54,62],[54,-46],[34,-46],[8,-62],[-8,-62],[-34,-46],[-54,-46]]},
 source:'Royal Household; Wikipedia, Buckingham Palace (108 m along the front, 120 m deep, 24 m high)',
 dims:[{what:'height of the front',m:24,along:'y'},{what:'width of the front',m:108,along:'u',from:8,to:14},{what:'depth',m:120,along:'v',from:8,to:9}],
 view:{eye:[-52,1.7,142],look:[-2,9,58],lens:30,hour:9.5,near:[-9,1.7,86]},
 build(k){
   const near=k.level>0,E=18.6 // the top of the great cornice
   const win=(u,v,y,Y,w,top,look=white)=>{k.box(u,v,y-.15,Y+.15,w+.6,.14,look);k.box(u,v+.06,y,Y,w,.12,deep);k.box(u,v+.13,y,Y,.08,.06,look);k.box(u,v+.13,y+(Y-y)*.6,y+(Y-y)*.6+.08,w,.06,look)
     if(top){k.box(u,v+.2,Y+.3,Y+.6,w+1.2,.6,look);if(top===1)k.gable(u,v+.2,Y+.6,.7,w+1.3,.6,look);if(top===2)k.disc(u,Y+.6,v+.2,(w+1.2)/2,.6,look,{high:.5});k.box(u,v+.2,y-.5,y-.15,w+1,.5,look)}}
   // ---- the four wings around the court
   k.box(0,53,0,22,2*W,15.4,stone);k.box(0,53,21.6,22.2,2*W-1,14.4,roof)
   for(const s of [-1,1]){k.box(s*45,8,0,17.6,17.4,76,near?bath:bath);k.gable(s*45,8,17.4,2.6,16,76,roof)}
   k.box(0,-36,0,17.6,2*W-1,20,bath);k.gable(0,-36,17.4,3.2,18.6,2*W-4,roof,{turn:90})
   // ---- the front to the Mall: twenty-three bays, three pavilions
   k.at(0,0,60.7,0,()=>{
     const part=(u,l,n,out,big)=>k.at(u,0,out,0,()=>{
       const b=l/n
       if(out)k.box(0,-1.6,0,22,l,3.2+out*0,stone)
       k.box(0,.2,5.9,6.5,l+.4,.6,white);k.box(0,.5,E-1,E,l+1.2,1.4,white);if(!near)return
       k.box(0,.14,0,1.1,l+.2,.4,stone);k.box(0,.1,E-2.2,E-1.6,l+.2,.4,white);k.box(0,.3,22,22.4,l+.6,1.1,white);k.balustrade([-l/2,.3],[l/2,.3],22.3,white,{high:1.2,every:.6})
       for(let j=0;j<7;j++)k.box(0,.05,1.4+j*.66,1.88+j*.66,l,.12,stone)
       for(let i=0;i<=n;i++){const q=(i-n/2)*b;if(abs(q)<l/2+.1){const x=q*(1-.9/l);k.box(x,.2,6.5,E-3.1,1.05,.5,white);k.box(x,.25,E-3.1,E-2.2,1.35,.66,white);k.box(x,.16,E,22,1,.36,white)}}
       for(let i=0;i<n;i++){const q=(i-(n-1)/2)*b;win(q,.04,1.8,4.7,1.5,0,stone);win(q,.04,7.5,11.2,1.6,big?(i%2?2:1):1);win(q,.04,13,15.4,1.5,0);win(q,.04,19.3,21.3,1.3,0);k.balustrade([q-1.1,.42],[q+1.1,.42],6.5,white,{high:.9,every:.4})}
     })
     part(-28.6,29.2,7,0);part(28.6,29.2,7,0);part(-48.6,10.8,2,1.1,1);part(48.6,10.8,2,1.1,1);part(0,28,5,1.1,1)
     for(const s of [-1,1]){k.gable(s*48.6,0,22.2,1.8,10.8,3,white)}
     // The middle: pillars, a pediment with the arms, the balcony, three gates.
     k.gable(0,.3,22,2,15.4,3.6,white);k.box(0,.6,E-1,E+.3,16,2.6,white);k.box(0,.5,E,22,15.4,2.4,stone)
     if(!near)return
     k.gable(0,2.12,22.05,1.5,12.4,.1,shade);k.ball(0,22.55,2.2,.9,.5,.2,white);for(const s of [-1,1]){k.ball(s*2,22.4,2.2,.8,.3,.2,white);k.beam([s*7.7,22.05,2.2],[0,24,2.2],.35,white,.4)}
     for(const u of [-6.9,-2.7,2.7,6.9])k.column(u,1.9,6.5,E-1,.62,white,{order:'corinthian'})
     k.box(0,2.4,5.9,6.5,17,2.6,white);k.balustrade([-8.4,3.6],[8.4,3.6],6.5,white,{high:1.05,every:.42});for(const u of [-7.6,-3,3,7.6])k.box(u,2.5,4.7,5.9,.7,1.8,white)
     for(const u of [-4.8,0,4.8]){k.box(u,1.24,.1,3.8,2.7,.3,deep);k.disc(u,3.8,1.24,1.35,.3,deep);for(let i=0;i<7;i++)k.box(u-1.15+i*.38,1.44,.1,4.2,.05,.05,iron);k.box(u,1.44,2.4,2.55,2.6,.06,gold)}
     k.box(0,1.3,7.4,11.8,2.2,.2,deep);k.word(0,21.1,1.76,7,.6,.06,'VICTORIA','limestone #8f8672')
     for(const u of [-30,-14,14,30])k.lamp(u,3.6,.5,.2)
   })
   // Chimneys, the pole of the standard.
   if(near)for(let i=0;i<9;i++)k.box((i-4)*12.4,51,22,23.8,2.6,1.1,stone)
   k.bar([0,22,53],[0,24,53],.12,white)
   // ---- the court of Nash, and its portico
   if(near){
     const row=(l,n,look,y2=1)=>{const b=l/n;k.box(0,.3,16.6,17.6,l+.6,.9,cream);k.box(0,.15,5.6,6.2,l,.4,cream);k.balustrade([-l/2,.3],[l/2,.3],17.5,cream,{high:1.1,every:.8});for(let i=0;i<n;i++){const q=(i-(n-1)/2)*b;win(q,.03,1.4,4.4,1.5,0,cream);win(q,.03,7.4,11,1.6,y2,cream);win(q,.03,12.9,15,1.4,0,cream);k.box(q+b/2,.12,6.2,16.6,.8,.3,cream)}}
     for(const s of [-1,1]){k.at(s*36.3,0,9.6,-s*90,()=>row(71,13));k.at(s*53.7,0,8,s*90,()=>row(76,14))}
     k.at(0,0,45.3,180,()=>row(72,13));k.at(0,0,-26,0,()=>{row(72,13)
       k.box(0,3,5.6,6.4,26,6,cream);k.box(0,3,15,17.4,26,6,cream);k.gable(0,3,17.4,4,27,6.6,cream);k.gable(0,6.26,17.7,3.1,22,.1,shade);for(let i=0;i<9;i++)k.ball((i-4)*2,18+(4-abs(i-4))*.4,6.3,.5,.4+(4-abs(i-4))*.3,.16,white)
       for(let i=0;i<8;i++){k.column((i-3.5)*3.4,5.3,6.4,15,.5,cream,{order:'corinthian'});k.column((i-3.5)*3.4,5.3,0,5.6,.6,cream,{order:'doric'})}})
     k.box(0,9.6,0,.12,70,70,'terracotta #b98a72')
   }
   // ---- the garden front with its bay
   k.at(0,0,-46,180,()=>{
     k.cyl(0,2,0,18.6,near?9.4:10,bath);k.cyl(0,2,17.4,18.6,10.4,cream);k.dome(0,2,18.6,8.6,3.6,'copper-patina #8fae9e');k.box(0,6,0,5.6,2*W-2,17,cream)
     k.box(0,14.2,5.5,5.8,2*W-2,.6,cream)
     if(!near)return
     k.balustrade([-52,14.2],[52,14.2],5.7,cream,{high:1,every:.8})
     k.at(0,0,2,0,()=>{k.ring(9,9.5,i=>{win(0,.1,7.4,11.4,1.6,0,cream);win(0,.1,13,15.4,1.5,0,cream)},{from:-72,to:72});k.ring(10,9.9,()=>k.column(0,0,5.8,17.4,.45,cream,{order:'corinthian'}),{from:-81,to:81})})
     for(const s of [-1,1]){for(let i=0;i<9;i++){const u=s*(13.4+i*4.6);win(u,.04,7.4,11.2,1.6,1,cream);win(u,.04,13,15,1.4,0,cream)}k.box(s*32,.25,16.6,17.6,44,.9,cream);k.balustrade([s*10-0,.3],[s*53.5,.3],17.5,cream,{high:1.1,every:.8})
       for(let i=0;i<9;i++)win(s*(8+i*5.2),14.52,1,4.2,1.7,0,cream)}
   })
 }
}
