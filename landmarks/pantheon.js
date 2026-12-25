// The Pantheon of Hadrian: a drum of brick as wide as it is high inside, a dome of
// concrete that begins with seven steps and stays open at its top, and in front of
// it sixteen columns of Egyptian granite, each cut from one piece.
const brick='brick-brown #a88a6c|9c7e62|b39678|94785e',arch='brick-red #b08868',marble='marble-white #d6cab2|cbbfa6|ded3bd',grey='granite-grey #a29c92|968f86|aca69b',pink='granite-red #a98a7c',lead='lead #a7a8a2|9d9e99',shade='marble-white #a99c85',deep='limestone #26211b'
const Z=-12.8 // the middle of the drum
export default {
 id:'pantheon',name:'Pantheon',words:'pantheon rome santa maria ad martyres agrippa hadrian rotonda oculus',city:'Rome',country:'Italy',
 at:[41.898629,12.476827],heading:356,year:126,sea:14,foot:{p:[[-17,41],[17,41],[17,14],[23,4],[28.5,-9],[26,-26],[15,-38],[0,-42],[-15,-38],[-26,-26],[-28.5,-9],[-23,4],[-17,14]]},
 source:'Direzione Musei Roma; Wikipedia, Pantheon, Rome (43.3 m to the oculus and across the dome, portico 33.1 m wide with columns of 11.8 m and 1.5 m across, oculus 9 m)',
 dims:[{what:'height to the oculus',m:43.5,along:'y'},{what:'width of the oculus with its rim',m:9.1,along:'u',from:43.2,to:44},{what:'length',m:82.9,along:'v',from:.3,to:5}],
 view:{eye:[-33,1.7,88],look:[-2,15,8],lens:30,hour:16.5,near:[-7,1.7,52]},
 build(k){
   const near=k.level>0
   // ---- the drum in three storeys with cornices of marble
   k.at(0,0,Z,0,()=>{
     k.cyl(0,0,0,30.6,28.2,brick);k.cyl(0,0,0,1.1,28.65,marble)
     for(const [y,Y,r] of [[12.4,13.4,28.8],[21.6,22.6,28.8],[29.6,30.7,29]])k.cyl(0,0,y,Y,r,marble)
     // Seven steps, and then the shallow shell.
     for(let i=0;i<7;i++)k.cyl(0,0,30.4+i*.9,31.4+i*.9,26.8-i*1.05,i%2?lead:brick)
     const R=28.4,line=[];const m=near?9:4;for(let i=0;i<=m;i++){const r=20-(20-4.7)*i/m;line.push([37.2+(Math.sqrt(R*R-r*r)-Math.sqrt(R*R-400))*.735,r])}
     k.revolve(0,0,line,lead);const top=line.at(-1)[0]
     k.cyl(0,0,top-.5,43.5,4.55,'bronze #6b6a55',{hole:.9})
     k.cyl(0,0,top-.05,top+.06,4.5,deep)
     if(!near)return
     for(let i=1;i<9;i++)k.cyl(0,0,line[i][0]-.06,line[i][0]+.07,line[i][1]+.05,'lead #92938e')
     k.ring(28,0,()=>{for(let i=0;i<8;i+=2)k.bar([0,line[i][0],line[i][1]+.03],[0,line[i+2]?line[i+2][0]:line[i+1][0],(line[i+2]||line[i+1])[1]+.03],.07,'lead #92938e')})
     // The relieving arches of brick that bring the load to eight piers.
     const bow=(a,half,y,r,n=8)=>{for(let j=0;j<n;j++){const p=j=>{const t=Math.PI*j/n,b=(a-half*Math.cos(t))*Math.PI/180;return [28.22*Math.sin(b),y+r*Math.sin(t),28.22*Math.cos(b)]};k.beam(p(j),p(j+1),.95,arch,.5)}}
     for(let i=0;i<16;i++){const a=22.5*i+11.25;if(a<33||a>327)continue;bow(a,i%2?8.6:6.2,i%2?14.6:15.4,i%2?4.3:3.1);bow(a,i%2?6.4:9,23.6,i%2?3:4.5)
       if(i%2)k.at(28.2*Math.sin(a*Math.PI/180),0,28.2*Math.cos(a*Math.PI/180),a,()=>{k.box(0,0,15,16.6,1.2,.14,deep);k.box(0,0,3,4.6,.9,.14,deep)})}
     k.ring(96,28.75,()=>{k.box(0,0,29,29.7,.5,.7,marble)});k.ring(72,28.6,()=>k.box(0,0,21.1,21.7,.45,.6,marble))
     // Putlog holes and mended patches.
     for(let i=0;i<150;i++){const a=(38+k.random()*284)*Math.PI/180,y=1.6+k.random()*27.6;k.at(28.18*Math.sin(a),0,28.18*Math.cos(a),a*180/Math.PI,()=>k.random()<.75?k.box(0,.03,y,y+.22,.2,.06,deep):k.box(0,0,y,y+.8+k.random(),1+k.random()*2.4,.09,'brick-red #a07a60'))}
   })
   // ---- the block between, with the ghost of a second pediment
   k.box(0,18.4,0,27.4,34,17,brick);k.box(0,18.4,27.2,28.2,35,18,marble);k.box(0,18.4,16.6,17.6,34.8,17.8,marble);k.gable(0,18.4,28,4.6,34.6,17.4,lead)
   if(near)for(const s of [-1,1]){k.beam([0,28.6,27.1],[s*16.8,20.9,27.1],.8,marble,.5);for(let i=0;i<4;i++)k.box(s*17.05,11.5+i*4.6,1,15,1,.3,marble);k.box(s*17.05,18.4,7,10,.2,9,marble)}
   // ---- the portico
   const V=[40.6,36.1,31.6,28.2],step=4.52
   k.box(0,34.6,0,.35,35,14.4,marble);k.box(0,34.4,.3,.7,33.1,13,shade)
   const post=(u,v,look)=>{
     k.box(u,v,.6,1,2.25,2.25,marble);k.cyl(u,v,1,1.7,1.06,marble,{top:.86});k.cyl(u,v,1.7,12.9,.76,look,{top:.66})
     k.cyl(u,v,12.9,14.1,.68,marble,{top:1.08});k.box(u,v,14.1,14.5,2,2,marble)
     k.at(u,0,v,0,()=>k.ring(8,0,i=>k.ball(0,13.3+(i%2)*.42,.82+(i%2)*.1,.27,.36,.14,marble)))
   }
   if(near){for(let i=0;i<8;i++)post((i-3.5)*step,V[0],i===7?pink:grey);for(const u of [-3.5,-1.5,1.5,3.5])for(const v of [V[1],V[2]])post(u*step,v,pink)}
   else{for(let i=0;i<8;i++)k.box((i-3.5)*step,V[0],.6,14.5,1.6,1.6,grey);k.box(0,31,0,14.5,30,5,shade)}
   k.box(0,34.1,14.5,16.6,33.1,14.4,marble);k.box(0,34.1,16.6,17.6,34.6,15.6,marble)
   k.gable(0,34,17.5,7.5,34.9,14.4,'lead #a39c90');k.gable(0,41.27,17.5,6.7,31.6,.15,shade)
   if(near)k.word(0,15.75,41.33,28.6,1.15,.09,'M AGRIPPA L F COS TERTIVM FECIT','bronze #453a2c')
   if(!near)return
   for(const s of [-1,1]){k.beam([0,24.75,41.6],[s*17.2,17.75,41.6],.75,marble,.9);for(let i=1;i<15;i++)k.box(s*i*1.12,41.7,24.3-i*.455-.35,24.3-i*.455,.42,.5,marble)}
   for(let i=0;i<31;i++)k.box((i-15)*1.12,41.65,16.25,16.7,.42,.5,marble)
   // Holes that held a wreath of bronze.
   for(let i=0;i<46;i++){const u=(k.random()-.5)*20,y=18.2+k.random()*(5.2-Math.abs(u)*.42);if(y>18)k.box(u,41.36,y,y+.16,.16,.05,deep)}
   // The doors of bronze between two niches.
   k.box(0,26.95,.7,14.5,32.6,.3,'marble-white #b9ab93');k.box(0,27.2,.7,12.6,7.6,.4,marble);k.box(0,27.35,.7,11.4,5.9,.4,deep);for(const s of [-1,1]){k.box(s*1.45,27.5,.7,8.2,2.7,.3,'bronze #5d5e45');for(let i=0;i<4;i++)k.box(s*1.45,27.7,1.2+i*1.75,2.6+i*1.75,2,.1,'bronze #6e6d50')
     k.box(s*9.6,27.2,2.6,9.4,4.4,.3,deep);k.dome(s*9.6,27.1,9.4,2.2,2.2,deep);for(const e of [-3,3])k.box(s*9.6+e,27.3,.7,14.5,1.1,.6,marble)}
   for(let i=0;i<9;i++)k.box(0,27.6,8.7+i*.28,8.8+i*.28,5.6,.1,'bronze #6e6d50')
   k.box(0,42.4,0,.18,36,2.6,shade)
 }
}
