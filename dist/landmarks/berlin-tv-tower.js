// The Berlin television tower. A shaft of concrete that thins like a horn, a ball of steel
// facets in which the sun draws a cross, and a mast in red and white.
const cement='concrete-cast #b9b4a9',joint='concrete-cast #a59f93',facet='stainless-steel #c2c8ca|b7bec1|cbd0d2',glass='glass-tinted #2c343a',red='steel-painted #b5312a',white='steel-painted #e7e6e1',fold='concrete-cast #d2cec4'
const line=[[0,16],[4,12.6],[9,10.4],[16,8.9],[27,7.9],[50,7.1],[90,6.4],[140,5.6],[190,4.8],[202,4.6]],Y=214,R=16
export default {
 id:'berlin-tv-tower',name:'Berlin TV Tower',words:'fernsehturm berlin alexanderplatz television tower telespargel',city:'Berlin',country:'Germany',
 at:[52.520819,13.409421],heading:222,year:1969,foot:{r:34},sea:36,
 source:'TV Turm Alexanderplatz Gastronomie GmbH (368 m, sphere of 32 m, viewing floor at 203 m, restaurant at 207 m); H. Henselmann and G. Franke, 1969',
 dims:[{what:'height',m:368,along:'y'},{what:'diameter of the sphere',m:32,along:'u',from:205,to:225}],
 view:{eye:[-40,1.7,330],look:[0,170,0],lens:24,hour:17,near:[0,1.7,37]},
 build(k){
   const near=k.level>0
   k.revolve(0,0,near?line:line.filter((_,i)=>i%2===0||i===9),cement)
   if(near)for(let y=30;y<198;y+=6)k.cyl(0,0,y,y+.12,8-3.35*Math.min(1,(y-20)/180)**.86+.03,joint)
   // The ball: rows of plates with a pyramid pressed into each, so that it glitters.
   if(!near)k.ball(0,Y,0,R,R,R,facet);else{
     k.ball(0,Y,0,R-.55,R-.55,R-.55,'stainless-steel #a3abae')
     const n=36,rows=11,at=(i,j,o=0)=>{const b=(-72+144*j/rows)*Math.PI/180,a=i*2*Math.PI/n,r=R+o;return [r*Math.cos(b)*Math.sin(a),Y+r*Math.sin(b),r*Math.cos(b)*Math.cos(a)]}
     for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
       if(j===3||j===4)continue
       const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),m=at(i+.5,j+.5,-.65);k.tri(a,b,m,facet);k.tri(b,c,m,facet);k.tri(c,d,m,facet);k.tri(d,a,m,facet)
     }
     // Two bands of windows: the view and the restaurant that turns.
     const band=(b,B)=>{const p=q=>[Y+R*Math.sin(q*Math.PI/180),R*Math.cos(q*Math.PI/180)],[y,r]=p(b),[Q,S]=p(B);k.cyl(0,0,y,Q,r-.05,glass,{top:S-.05});k.cyl(0,0,y-.25,y+.25,r+.18,white);k.cyl(0,0,Q-.25,Q+.25,S+.18,white);k.ring(36,0,()=>k.beam([0,y,r],[0,Q,S],.16,white,.3))}
     band(-32.7,-20.4);band(-18.6,-6.8)
     k.cyl(0,0,Y-16.4,Y-15,5.6,white);k.cyl(0,0,Y+15,Y+17,5.4,white)
   }
   k.cyl(0,0,198,203,4.7,cement,{top:5.6})
   // Above it a frame with dishes, then the mast.
   k.cyl(0,0,229,248,near?2.6:3.6,cement);if(near)for(let i=0;i<5;i++){k.cyl(0,0,231+i*3.9,231.5+i*3.9,5.4-i*.35,white);k.ring(8,4.9-i*.3,()=>k.box(0,0,231.5+i*3.9,234.6+i*3.9,1,.35,'steel-painted #cfd0cc'))}
   const mast=[[248,262,1.9,red],[262,276,1.8,white],[276,290,1.7,red],[290,304,1.45,white],[304,317,1.35,red],[317,330,1.05,white],[330,342,.9,red],[342,353,.6,white],[353,363,.45,red],[363,368,.16,white]]
   for(const [i,[y,q,r,look]] of mast.entries()){k.cyl(0,0,y,q,r,look);if(near&&i<9){k.cyl(0,0,y-.25,y+.25,r+.5,'steel-painted #9c9c98');if(i<7)for(let j=0;j<3;j++)k.ring(4,r,()=>k.box(0,.1,y+.8+j*(q-y)/3,y+(j+1)*(q-y)/3-.3,r*.9,.4,look))}}
   // The pavilions at the foot: folded roofs of concrete, like paper, on slim points.
   k.cyl(0,0,0,5.6,near?21:30,glass);if(!near){k.cyl(0,0,5.6,8,32,fold);return}
   k.cyl(0,0,5.6,6.4,22,fold);k.ring(30,21,()=>k.box(0,0,0,5.6,.2,.3,white))
   for(let i=0;i<6;i++)k.at(0,0,0,30+60*i,()=>{const u=5.2;for(const s of [-1,1]){k.quad([0,9.6,12],[s*u,6.2,14],[s*u*1.35,5.4,29],[0,12,33],fold);k.tri([s*u*1.35,5.4,29],[s*.9,.2,32.6],[0,12,33],fold);k.quad([s*u,6.2,14],[s*u*1.35,5.4,29],[s*u*1.35,4.9,29],[s*u,5.7,14],white)}})
   k.box(0,21.4,0,3,4.6,1.2,'glass-clear');k.box(0,22,3,3.4,6,3,white);k.cyl(0,0,-.2,.18,33.5,'paving-slab #a9a59b')
 }
}
