// Marina Bay Sands. Three towers, each of two slabs that lean on one another like cards, and
// across their tops a park in the form of a ship, 340 m long. u runs along it, v looks to the bay.
const glass='glass-tinted #6f8f9d',fins='glass-tinted #9fb6bd',white='composite-panel #e6e5df',grey='concrete-cast #b9b6ad',hull='aluminium #d5d6d2|cdcfcb',plant='leaf #4c6b35',trunk='bark #6b5a45',pool='glass-tinted #4fb0c4'
// Each tower: its place along and ahead, its turn, its width, how far the back slab spreads at the ground.
const towers=[[110.4,-1,-7.7,54.9,3],[5.8,-2.5,1.6,61,20.5],[-110.4,9,11.3,58.6,22]],T=191
// The bow of the long park in plan, and its half width.
const mid=u=>1-.0455*u+.00047*(u*u-12100),half=u=>{const t=Math.abs(u-33)/170;return 19*Math.sqrt(Math.max(.0,1-t**3.2))}
export default {
 id:'marina-bay-sands',name:'Marina Bay Sands',words:'mbs sands skypark singapore hotel infinity pool',city:'Singapore',country:'Singapore',
 at:[1.283581,103.860579],heading:293.5,year:2010,foot:{w:290,l:80},sea:3,
 source:'Safdie Architects and Arup (three towers of 55 storeys, 206.9 m with the SkyPark, which is 340 m long and 38 m wide, 65 m of it in the air beyond the northern tower); place, width and turn of each tower from OpenStreetMap',
 dims:[{what:'height',m:206.9,along:'y'},{what:'length of the SkyPark',m:340,along:'u',from:193,to:200},{what:'width of the SkyPark',m:38,along:'v',in:{u:[20,50]},from:197.5,to:199.6}],
 view:{eye:[120,2,640],look:[0,100,0],lens:35,hour:19,near:[108,1.7,44]},
 build(k){
   const near=k.level>0,n=near?16:3
   for(const [m,ahead,turn,W,spread] of towers)k.at(m,0,ahead,turn,()=>{
     // Ahead: a slab with a soft bend. Behind: one that leans on it, steeper towards the ground.
     const front=y=>8+4*(1-y/T)**2*2.2,back=y=>-5-(y<88?spread*((88-y)/88)**1.45:0)
     for(let i=0;i<n;i++){
       const y=T*i/n,Y=T*(i+1)/n,q=(y+Y)/2,f=front(q),b=back(q)
       k.wall(0,f-5,y,Y,W,10.4,near?fins:glass,{style:'curtain',rise:3.4,pitch:2.6,use:'hotel'})
       if(near){k.loft([[[-W/2,y,front(y)+.35],[W/2,y,front(y)+.35]],[[-W/2,Y,front(Y)+.35],[W/2,Y,front(Y)+.35]]],glass,{closed:false})
         for(let j=1;j<4;j++)k.box(0,front(y+(Y-y)*j/4)+.4,y+(Y-y)*j/4-.22,y+(Y-y)*j/4+.22,W,.4,fins)
         for(const s of [-1,1]){k.beam([s*W/2,y,front(y)-5],[s*W/2,Y,front(Y)-5],1,white,11);k.beam([s*W/2,y,back(y)-4],[s*W/2,Y,back(Y)-4],1,white,9.4)}
         // Balconies with plants on the side to the sea.
         for(let j=0;j<4;j++){const h=y+(Y-y)*(j+.5)/4;k.box(0,back(h)-8.3,h-1,h-.6,W,1.8,white);if(j%2)k.box(0,back(h)-8.9,h-.6,h,W-2,.5,plant)}}
       k.beam([0,y,back(y)-4],[0,Y,back(Y)-4],W-1,near?'glass-tinted #54666b':grey,8.4)
     }
     if(!near)return
     // Upright fins of glass that stand out from the front.
     for(let j=0;j<=12;j++){const u=(j/12-.5)*W;for(let i=0;i<8;i++){const y=T*i/8,Y=T*(i+1)/8;k.beam([u,y,front(y)+.7],[u,Y,front(Y)+.7],.16,fins,1)}}
     // The hall between the slabs, and the way in.
     k.box(0,-14,0,22,W-3,spread*.75,'glass-tinted #586d74');k.box(0,15.6,0,7.4,W*.7,9,'glass-tinted #42525a');k.box(0,17,7.4,8.2,W*.8,13,white);for(let i=0;i<7;i++)k.cyl((i-3)*W*.11,22,0,7.4,.4,white);k.box(0,20.3,0,3,7,.3,'glass-clear')
     // Struts that carry the ship.
     for(const s of [-1,1])for(const t of [-1,1]){k.beam([s*W*.3,T,t*6],[s*W*.42,196,t*11],1.4,white)}
     k.box(0,1,T,T+3,W*.8,16,grey)
   })
   // The ship: a belly of silver panels, a white edge, the deck with its pool and palms.
   const m=near?40:4,cut=u=>{const h=Math.max(half(u),near?0:4),c=mid(u);return !near?[[u,200,c+h],[u,193,c+h*.5],[u,193,c-h*.5],[u,200,c-h]]:[[u,200,c+h],[u,197.2,c+h],[u,194,c+h*.72],[u,192.6,c+h*.3],[u,192.6,c-h*.3],[u,194,c-h*.72],[u,197.2,c-h],[u,200,c-h]]},at=i=>33+170*Math.sin((i/m-.5)*Math.PI)
   for(let i=0;i<m;i++){const a=at(i),b=at(i+1);k.loft([cut(a),cut(b)],hull,{closed:false});const [p,q]=[cut(a),cut(b)];k.quad(p[0],p.at(-1),q.at(-1),q[0],near?'oak #a18a69':white)
     if(near){for(const s of [-1,1]){k.beam([a,200.6,mid(a)+s*half(a)],[b,200.6,mid(b)+s*half(b)],.3,white,1.3);k.beam([a,201.8,mid(a)+s*(half(a)-.4)],[b,201.8,mid(b)+s*(half(b)-.4)],.05,'glass-clear',1.1)}}}
   for(const u of near?[-85,-35,15]:[-70])k.beam([u-25,200.5,mid(u-25)+12],[u+25,200.5,mid(u+25)+12],near?8:16,near?pool:plant,1)
   if(!near)return
   for(const u of [-85,-35,15])k.beam([u-25,200.4,mid(u-25)+6],[u+25,200.4,mid(u+25)+6],3,'oak #9a8464',.9)
   for(let i=0;i<44;i++){const u=-116+i*6.4,v=mid(u)-half(u)*.55+(i%3)*3;k.cyl(u,v,200,205,.17,trunk);k.ball(u,205.5,v,2.1,1.3,2.1,plant);if(i%2)k.ball(u+3,201.4,v-2,2.2,1.4,1.8,'leaf #5b7a3f')}
   for(const [u,W] of [[108,22],[6,20],[-108,22]]){const v=mid(u)-5;k.box(u,v,200,206,W,10,'glass-tinted #5a6d74');k.box(u,v,206,206.9,W+3,12,white)}
   // The deck for visitors at the northern point.
   k.cyl(172,mid(172),200,204.4,8,'glass-tinted #5a6d74');k.cyl(172,mid(172),204.4,205.2,10,white)
 }
}
