// The Shanghai Tower. A triangle with round corners and one notch that turns by 120 degrees as
// it rises and shrinks to little more than half: a skin of glass around nine cylinders.
const tints=['glass-tinted #7d939c','glass-tinted #87a0a9','glass-tinted #768c96'],belt='glass-tinted #46565f',steel='aluminium #c5cdd0',dark='glass-tinted #39464e'
const N=21,top=632,size=y=>1-.45*(y/top)**1.02,turn=y=>92+120*(y/580)
// The outline: near to a circle, drawn out at three corners, with a notch at one of them.
const plan=(y,s=1,cut=0)=>Array.from({length:N},(_,i)=>{const a=i*360/N,c=Math.cos(a*3*Math.PI/180),r=(38.5+4.6*c-.9*(1-c*c))*(i===0?.87:1)*size(y)*s,q=(a+turn(y))*Math.PI/180,Y=cut?y+cut*(.5+.5*Math.cos((a-60)*Math.PI/180)):y;return [r*Math.sin(q),Y,r*Math.cos(q)]})
export default {
 id:'shanghai-tower',name:'Shanghai Tower',words:'shanghai tower lujiazui pudong tallest china twisted',city:'Shanghai',country:'China',
 at:[31.235587,121.501286],heading:270,year:2015,foot:{r:54},sea:4,
 source:'Gensler and Council on Tall Buildings and Urban Habitat (632 m, 128 storeys, turned by 120 degrees, 55 percent smaller in plan at the top)',
 dims:[{what:'height',m:632,along:'y'},{what:'width of the canopies (OpenStreetMap)',m:102.6,along:'v',from:5,to:8}],
 view:{eye:[-120,1.7,640],look:[0,310,0],lens:22,hour:9,near:[9,1.7,56]},
 build(k){
   const near=k.level>0,zones=[0,36,99,167,235,299,363,427,491,546,580]
   const eave=[[51.4,-4.3],[47.2,-10.6],[38.8,-17.5],[11.2,-35.6],[-6.9,-45.5],[-21,-49.5],[-31.7,-43.7],[-41.7,-17.5],[-44.3,12.3],[-40.9,29.8],[-36.5,41.8],[-26.9,46],[-9.8,53.1],[12.3,40.7],[33.3,22.8],[47.7,4.7]]
   if(!near){k.prism(eave.filter((_,i)=>i%2===0||i===5),0,7.2,belt);for(let i=0;i<10;i+=5){const a=plan(zones[i]),b=plan(zones[i+5]),f=(_,j)=>j%7===0||j%7===3;k.loft([a.filter(f),b.filter(f)],tints[0])}const f=(_,j)=>j%7===0||j%7===3;k.loft([plan(580).filter(f),plan(594,1,38).filter(f)],tints[0]);k.cyl(0,0,560,592,17,belt);return}
   for(let z=1;z<zones.length;z++){
     const y=zones[z-1],Y=zones[z],n=3,rings=Array.from({length:n+1},(_,i)=>plan(y+(Y-5-y)*i/n))
     for(let i=1;i<=n;i++)k.loft([rings[i-1],rings[i]],tints[(i+z)%3])
     // Between two zones a belt for machines, its edge a shade wider.
     k.loft([plan(Y-5,.985),plan(Y,.985)],belt);for(const h of [Y-5,Y]){const p=plan(h,1.006);for(let i=0;i<N;i++)k.bar(p[i],p[(i+1)%N],.32,steel)}
     // Edges of the notch, that climb around the tower once in three.
     for(let i=1;i<=n;i++)for(const j of [1,N-1])k.bar(rings[i-1][j],rings[i][j],.4,steel)
     for(let h=y+17;h<Y-12;h+=17){const p=plan(h,1.002);for(let i=0;i<N;i++)k.bar(p[i],p[(i+1)%N],.1,steel)}
   }
   // The crown: the skin goes on, open to the sky and cut at a slant.
   k.loft([plan(580),plan(594,1,38)],tints[0]);const p=plan(594,1,38);for(let i=0;i<N;i++){k.bar(p[i],p[(i+1)%N],.5,steel);k.bar(plan(580)[i],p[i],.16,steel)}
   k.cyl(0,0,580,588,15,belt);k.cyl(0,0,588,602,9,dark)
   // The foot: halls behind glass, canopies on three sides.
   k.prism(eave,6.2,7.2,steel);k.prism(eave.map(([u,v])=>[u*.9,v*.9]),0,6.2,dark);k.box(2.5,42.4,0,3.2,7,2,'glass-clear',{turn:29});k.cyl(0,0,-.2,.25,45,'granite-grey #96928a')
 }
}
