// The Canton Tower. 24 straight tubes run from an ellipse on the ground to a smaller one at
// 450 m that is turned against it, so the tower has a waist. Rings and slanting bars tie them.
const steel='steel-painted #cfd4d6|c8cdd0',thin='steel-painted #b9bfc2',core='concrete-cast #a9a8a3',glass='glass-tinted #4f626c',white='steel-painted #e4e6e5',red='steel-painted #b8392f'
const H=450,M=24
// A point of tube i at a height: a line between the two ellipses, whose places differ by a turn.
const P=(i,y)=>{const t=y/H,a=i*2*Math.PI/M,A=a+Math.PI*.74,e=.785,f=[29.2*Math.sin(a),39.2*Math.cos(a)],q=[20.6*Math.sin(A),27.5*Math.cos(A)],g=[q[0]*Math.cos(e)+q[1]*Math.sin(e),q[1]*Math.cos(e)-q[0]*Math.sin(e)];return [f[0]+(g[0]-f[0])*t,y,f[1]+(g[1]-f[1])*t]}
const rim=(y,s=1)=>{const p=Array.from({length:M},(_,i)=>P(i,y));return p.map(([u,,v])=>[u*s,y,v*s])}
export default {
 id:'canton-tower',name:'Canton Tower',words:'guangzhou tower slim waist xiaomanyao',city:'Guangzhou',country:'China',
 at:[23.109015,113.319148],heading:316,year:2010,foot:{w:64,l:84},sea:6,
 source:'Information Based Architecture and Arup (600 m with a mast of 150 m, ellipses of 60 by 80 m at the foot and 41 by 55 m at the top, 24 columns, 46 rings)',
 dims:[{what:'height',m:600,along:'y'},{what:'width at the foot',m:60,along:'u',from:6,to:11},{what:'length at the foot',m:80,along:'v',from:6,to:11}],
 view:{eye:[170,1.7,620],look:[0,285,0],lens:22,hour:18,near:[0,1.7,45]},
 build(k){
   const near=k.level>0,n=near?31:3
   for(let i=0;i<M;i+=near?1:3)k.bar(P(i,0),P(i,H),near?1:1.6,steel,{top:near?.6:1.2})
   for(let j=1;j<=n;j++){const y=H*j/n,p=rim(y);for(let i=0;i<M;i+=near?1:3){k.bar(p[i],p[(i+(near?1:3))%M],near?.36:.9,steel);if(near)k.bar(P(i,H*(j-1)/n),p[(i+1)%M],.34,thin)}}
   k.cyl(0,0,0,H,near?7:9,core,{deep:near?1.18:1})
   // Houses hang in the net: five groups of floors behind glass.
   for(const [y,Y] of [[0,31],[84,117],[147,168],[334,356],[376,404],[428,447]]){
     const m=near?Math.max(1,Math.round((Y-y)/5.4)):1;if(!near&&y&&y<400)continue
     if(!near){k.loft([rim(y,.86).filter((_,i)=>i%6===0),rim(Y,.86).filter((_,i)=>i%6===0)],glass);continue}
     k.loft([rim(y,.9).filter((_,i)=>i%2),rim(Y,.9).filter((_,i)=>i%2)],glass)
     for(let j=0;j<=m;j++){const p=rim(y+(Y-y)*j/m,.915).filter((_,i)=>i%2);for(let i=0;i<12;i++)k.bar(p[i],p[(i+1)%12],.34,white)}
     k.flat(rim(Y,.9).filter((_,i)=>i%2).map(([u,,v])=>[u,v]),([u,v])=>[u,Y,v],'roof-membrane #b4b5b1')
   }
   if(near)for(const y of [44,60,72,130,180,205,230,255,280,305,320])k.cyl(0,0,y,y+.6,8.6,white,{deep:1.15})
   // The roof with its cars on a rail along the rim, and the mast.
   const p=rim(451,1);for(let i=0;i<M;i++){if(near){k.bar(p[i],p[(i+1)%M],.5,white);if(i%3===0){k.ball(p[i][0]*1.02,453.4,p[i][2]*1.02,1.7,1.7,1.7,'glass-tinted #7d95a0');k.disc(p[i][0]*1.02,453.4,p[i][2]*1.02,1.8,.3,white,{hole:.86})}}}
   for(const [y,Y,r,look] of [[446,470,4.4,white],[470,494,3.4,red],[494,518,2.6,white],[518,540,1.9,red],[540,562,1.3,white],[562,582,.8,red],[582,600,.3,white]]){k.cyl(0,0,y,Y,near&&r>1.5?r*.45:r*.7,near&&r>1.5?core:look);if(near&&r>1.5)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{const q=r*.7;k.beam([q,y,q],[q*.86,Y,q*.86],.5,look);for(let i=0;i<4;i++){const a=y+(Y-y)*i/4,b=y+(Y-y)*(i+1)/4;k.bar([-q,a,q],[q,b,q],.14,look);k.bar([q,a,q],[-q,b,q],.14,look);k.bar([-q,b,q],[q,b,q],.12,look)}})}
   if(near){k.box(0,0,-.3,.3,62,82,'granite-grey #8e8a82');for(let i=0;i<M;i++){const [u,,v]=P(i,1.5);k.cyl(u,v,-.2,2.4,1.7,core)}for(const s of [0,180])k.at(0,0,0,s,()=>{k.box(0,36.5,0,4.4,16,3,'glass-clear');k.box(0,38,4.4,5.2,20,8,white)})}
 }
}
