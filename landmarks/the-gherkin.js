// 30 St Mary Axe, the Gherkin. Round on every floor, widest at the 17th and turned by five
// degrees from one floor to the next, so that its dark wells of air climb in six spirals.
const clear='glass-tinted #6f8990|7a949a|647d85',dark='glass-tinted #2b3a43|303f47',white='aluminium #dfe3e2',steel='aluminium #aab1b1'
// [height, radius]
const line=[[0,24.65],[20,26],[45,27.6],[66,28.25],[85,28],[104,26.7],[122,24.2],[138,20.8],[152,16.4],[163,11.6],[171,7.2],[176.5,3.6],[179.8,.4]]
const radius=y=>{for(let i=1;i<line.length;i++)if(y<=line[i][0]){const [a,r]=line[i-1],[b,R]=line[i],t=(y-a)/(b-a);return r+(R-r)*t}return .4}
export default {
 id:'the-gherkin',name:'The Gherkin',words:'30 st mary axe swiss re gherkin london city',city:'London',country:'United Kingdom',
 at:[51.514475,-.080333],heading:0,year:2004,foot:{r:25.2},sea:17,
 source:'Foster + Partners and Arup (180 m, 49 m across at the ground, 56.5 m at its widest, 41 storeys)',
 dims:[{what:'height',m:179.8,along:'y'},{what:'width at its widest',m:56.5,along:'u',from:60,to:70},{what:'width at the ground',m:49.3,along:'u',from:0,to:1}],
 view:{eye:[-60,1.7,150],look:[0,84,0],lens:24,hour:14,near:[2,1.7,30]},
 build(k){
   const near=k.level>0
   if(!near){k.revolve(0,0,line,'glass-tinted #5b737b');for(let s=0;s<6;s++)for(let i=0;i<6;i++){const at=j=>{const y=8+j*24,a=(s*60+j*30)*Math.PI/180,r=radius(y)+.1;return [r*Math.sin(a),y,r*Math.cos(a)]};k.bar(at(i),at(i+1),1.5,dark)}k.cyl(0,0,0,1,24.65,steel);return}
   // Panes between the nodes of the net: 18 around, a row each two storeys, half a step on.
   const n=36,rows=20,y0=9.6,rise=(171-y0)/rows,at=(j,i,out=0)=>{const y=y0+j*rise,a=(i+(j%2)*.5)*360/18*Math.PI/180,r=radius(y)+out;return [r*Math.sin(a),y,r*Math.cos(a)]}
   for(let j=0;j<rows;j++)for(let i=0;i<18;i++){
     const e=j%2,spiral=(i-Math.floor(j/2)+36)%3===0,look=spiral?dark:clear,a=at(j,i),b=at(j,i+1),c=at(j+1,i+(e?1:0)),d=at(j+1,i+(e?0:-1))
     k.tri(a,b,c,look);k.tri(a,c,d,spiral?dark:clear)
     // The frame: every edge of a pane that climbs is a white tube.
     k.bar(at(j,i,.12),at(j+1,i+(e?1:0),.12),j>16?.18:.32,white);k.bar(at(j,i,.12),at(j+1,i+(e?0:-1),.12),j>16?.18:.32,white)
     k.bar(a,b,.09,steel)
   }
   // Lines of the storeys between the nodes.
   for(let j=0;j<rows;j++){const y=y0+(j+.5)*rise;for(let i=0;i<36;i++){const p=a=>{const q=a*10*Math.PI/180,r=radius(y)-.02;return [r*Math.sin(q),y,r*Math.cos(q)]};k.bar(p(i),p(i+1),.08,steel)}}
   // The lens on top, the only curved pane of the house.
   k.revolve(0,0,[[171,7.2],[176.5,3.6]],'glass-tinted #54676d');k.dome(0,0,176.4,3.6,3.4,'glass-tinted #8aa0a5');k.ring(18,0,()=>k.bar([0,171,7.3],[0,176.6,3.6],.1,white));k.cyl(0,0,176.2,176.6,3.75,white)
   // The foot: the net comes down in legs, shops stand back behind it.
   k.cyl(0,0,0,9.6,21.6,'glass-tinted #2f3b41');k.cyl(0,0,9,9.7,25.3,white)
   for(let i=0;i<18;i++)for(const s of [-1,1]){const p=(a,y)=>{const q=a*20*Math.PI/180,r=radius(y);return [r*Math.sin(q),y,r*Math.cos(q)]};k.bar(p(i+.5,0),p(i+.5+s*.5,9.6),.42,white)}
   k.cyl(0,0,0,.25,24.65,'granite-grey #6e6e6b');k.ring(18,21.7,()=>k.box(0,0,0,9,.2,.3,steel));k.cyl(0,0,3.6,3.9,21.75,steel)
   k.box(0,22.4,0,3.2,4.4,1.8,'glass-clear');k.box(0,22.8,3.2,3.7,5.4,3,steel)
 }
}
