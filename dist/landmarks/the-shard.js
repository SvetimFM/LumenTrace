// The Shard. Eight planes of white glass that lean in, do not touch at the corners, and end
// at eight different heights around a top that is open to the wind.
const glass='glass-tinted #8fa3ab|879ba4|98abb2',edge='glass-tinted #b9c8cc',frame='aluminium #c6cfd1',dark='glass-tinted #4b5b63',steel='steel-painted #d4d9d9',core='concrete-cast #b2b2ad'
// The plan of the foot, a corner of each plane and the next, with a gap between: [u,v] pairs.
const planes=[[[-28,27],[-7,45.5],309.6],[[-4,46.5],[13.5,37],291],[[14.5,34],[31,19],304],[[36.8,-.5],[26.5,-15.5],284],[[29.5,-25.5],[23,-38.5],278],[[20,-41],[6,-29],289],[[2,-25],[-37,1.5],306],[[-36.5,5],[-29.5,22.5],295]]
const mix=(a,b,t)=>a+(b-a)*t,lean=y=>1-.93*y/318
export default {
 id:'the-shard',name:'The Shard',words:'shard london bridge tower glass',city:'London',country:'United Kingdom',
 at:[51.504366,-.086474],heading:0,year:2012,foot:{p:[[-28,27],[-5,47],[13.5,37],[31,19],[37,0],[34,-27],[25,-46],[-37,1]]},sea:5,
 source:'Renzo Piano Building Workshop and WSP (309.6 m, 72 floors in use, eight planes of glass); size of the foot from OpenStreetMap',
 dims:[{what:'height',m:309.6,along:'y'},{what:'width of the foot (OpenStreetMap)',m:74,along:'u',from:0,to:1}],
 view:{eye:[-60,3,540],look:[0,140,0],lens:28,hour:18.5,near:[6,1.7,48]},
 build(k){
   const near=k.level>0,P=(p,y)=>[p[0]*lean(y),y,p[1]*lean(y)]
   for(const [i,[a,b,H]] of planes.entries()){
     const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=near?26:1
     for(let j=0;j<n;j++){const y=near?5+(H-5)*j/n:0,Y=near?5+(H-5)*(j+1)/n:H;k.quad(P(a,y),P(b,y),P(b,Y),P(a,Y),glass)}
     if(!near)continue
     // Upright and level bars of the glass, and a rim that stands free at each side.
     const m=Math.max(2,Math.round(l/4.6)),out=1.004,Q=(t,y)=>[mix(a[0],b[0],t)*lean(y)*out,y,mix(a[1],b[1],t)*lean(y)*out]
     for(let j=0;j<=m;j++){const t=j/m;k.bar(Q(t,0),Q(t,H),j%m?.09:.2,j%m?frame:edge)}
     for(let y=7.6;y<H;y+=7.6){k.bar(Q(0,y),Q(1,y),.12,frame)}
     // The belts where the use changes: offices, restaurants, hotel, flats, the view.
     for(const y of [28,128,150,206,244])k.quad(Q(0,y),Q(1,y),Q(1,y+2.6),Q(0,y+2.6),dark)
     const c=Q(.5,0),t=Math.atan2(c[0],c[2])*180/Math.PI
     if(l>25)k.at(c[0]*.985,0,c[2]*.985,t,()=>{for(let j=-3;j<=3;j++)k.cyl(j*l/8,0,0,8,.4,steel);k.box(0,1.2,6.4,6.9,l*.6,4,edge)})
   }
   // Behind the gaps the inner glass goes back, with winter gardens that can be opened.
   const inner=y=>planes.flatMap(([a,b])=>[P(a,y),P(b,y)]).map(([u,Y,v])=>[u*.95,Y,v*.95])
   if(near){k.loft([0,60,120,180,244].map(inner),dark);k.box(0,4,0,250,15,13,core,{turn:35});
     // The open top: floors, columns and stairs without glass, 244 m to the tip.
     for(let y=244;y<300;y+=6.4){const s=lean(y);k.box(4*s,6*s,y,y+.35,46*s,40*s,steel,{turn:35})}
     for(const [u,v] of [[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5],[0,.7],[0,-.7]])k.bar([u*32*lean(244),244,v*36*lean(244)],[u*32*lean(298),298,v*36*lean(298)],.22,steel)}
   else k.loft([inner(0),inner(290)],'glass-tinted #6d7f88',{cap:true})
   if(near){k.box(3,5,0,5,50,42,dark,{turn:35});k.box(4,41.6,0,3.2,7,2,'glass-clear',{turn:28});k.box(4.6,42.8,3.3,3.8,10,4,edge,{turn:28})}
 }
}
