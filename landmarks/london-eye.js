// The London Eye. A wheel of 120 m that hangs in cables like that of a bicycle, held from one
// side only by two leaning legs, with 32 capsules of glass outside of its rim.
const white='steel-painted #eceded|e6e8e8',rope='galvanized-steel #b9bcbb',glass='glass-tinted #7f969f',dark='glass-tinted #39464d',grey='concrete-cast #a8a59c',deck='granite-grey #8f8c85'
const hub=69,rim=61.2,inner=56.4
export default {
 id:'london-eye',name:'London Eye',words:'millennium wheel ferris wheel south bank lastminute coca cola',city:'London',country:'United Kingdom',
 at:[51.503341,-.119676],heading:280.9,year:2000,foot:{w:140,l:90},sea:4,
 source:'Marks Barfield Architects and the operator (135 m high, 120 m across the rim, 32 capsules, hub and spindle 23 m long); axis at 69 m and capsules on a circle of 65.5 m in OpenStreetMap',
 dims:[{what:'height',m:135,along:'y'},{what:'width of the wheel with its capsules (OpenStreetMap)',m:135,along:'u',from:55,to:85}],
 view:{eye:[95,8,330],look:[0,66,0],lens:35,hour:18.5,near:[0,3.5,9]},
 build(k){
   const near=k.level>0,n=near?64:16,P=(i,r,v)=>{const a=i*2*Math.PI/n;return [r*Math.cos(a),hub+r*Math.sin(a),v]}
   for(let i=0;i<n;i++){
     if(!near){k.bar(P(i,60,0),P(i+1,60,0),1.7,white);if(i%4===0)k.bar(P(i,0,0),P(i,56,0),.3,rope);continue}
     // The rim is a triangle of three tubes, two outside and one inside, laced.
     for(const [r,v,b] of [[rim,-3.4,.3],[rim,3.4,.3],[inner,0,.38]])k.bar(P(i,r,v),P(i+1,r,v),b,white)
     k.bar(P(i,rim,-3.4),P(i,rim,3.4),.16,white);k.bar(P(i,rim,-3.4),P(i+1,rim,3.4),.09,white)
     for(const v of [-3.4,3.4]){k.bar(P(i,inner,0),P(i,rim,v),.13,white);k.bar(P(i+.5,inner,0),P(i,rim,v),.12,white);k.bar(P(i+.5,inner,0),P(i+1,rim,v),.12,white)}
     // The spokes are pairs of ropes. Some leave the hub sideways, to turn the wheel.
     k.bar(P(i,1.6,i%2?3.6:-3.6),P(i,inner,0),.055,rope);if(i%4===0)for(const s of [-1,1])k.bar(P(i+s*14,1.9,s*1.2),P(i,inner,0),.05,rope)
   }
   // The capsules stay level. Each is an egg of glass in two rings of steel.
   for(let i=0;i<(near?32:8);i++){
     const [u,y]=P((i+.25)*n/(near?32:8),65.4,0)
     k.ball(u,y,0,1.95,1.95,3.9,near?glass:white)
     if(!near)continue
     for(const v of [-1.45,1.45])k.disc(u,y,v,2.12,.3,white,{hole:.86})
     k.box(u,0,y-1.42,y-1.2,2.5,6,'aluminium #b9bcbc');k.box(u,0,y-.9,y-.5,.7,2.4,'oak #8a6a48');k.ball(u,y-1.35,0,1.4,.62,3,white)
     const a=(i+.25)*Math.PI/16,c=Math.cos(a),e=Math.sin(a);for(const v of [-1.45,1.45])k.bar([u-c*2.1,y-e*2.1,v],[u-c*4.1,y-e*4.1,v*2.2],.17,white)
   }
   // The hub, the spindle, and the legs that lean out from the bank behind.
   const back=-1
   k.bar([0,hub,5],[0,hub,-5],2,white);if(near)for(const v of [-4.4,4.4])k.disc(0,hub,v,2.7,.6,white);k.bar([0,hub,-5],[0,hub,back*19],1.05,white);k.ball(0,hub,5,1.7,1.7,.8,white)
   for(const m of [-1,1]){
     k.bar([m*.6,hub-.4,back*5.6],[m*12.4,0,back*35.8],1.5,white,{top:1.2});k.ball(m*12.4,.6,back*35.8,1.9,1.2,1.9,white);k.box(m*12.4,back*35.8,0,.9,5.4,5.4,grey)
     for(const o of near?[0,.7,1.4]:[0])k.bar([m*(.6+o),hub+.6,back*18],[m*(5+o*2),0,back*72],near?.09:.3,rope)
     k.box(m*6,back*72,0,2.2,4,6,grey)
     if(near)for(const t of [.33,.66])k.disc(m*(.6+11.8*t),(hub-.4)*(1-t),back*(5.6+30.2*t),1.62,.4,rope)
   }
   if(near)k.bar([-6.2,34,back*20.6],[6.2,34,back*20.6],.7,white)
   // The platform over the river, with the drives that turn the rim by rubber wheels.
   k.box(0,0,1,2.6,near?64:60,17,near?deck:grey);k.box(0,back*30,0,.35,42,26,deck)
   if(!near)return
   for(const s of [-1,1]){k.box(s*27,0,2.6,6.4,3,9,white);k.beam([s*27,2.6,4],[s*24,13.4,4],.8,white);k.beam([s*27,2.6,-4],[s*24,13.4,-4],.8,white);k.box(s*24,0,12.6,14.4,3,8,'steel-painted #8d9396');for(const v of [-3.4,3.4])for(let i=0;i<4;i++)k.disc(s*(22.8+i*.9),13.7+i*.45,v+.6,.42,.3,'rubber #2a2a2a')
     k.balustrade([s*31.8,-8.4],[s*4,-8.4],2.6,'stainless-steel #b9bebf',{high:1.1,every:1.4});k.balustrade([s*4,8.4],[s*31.8,8.4],2.6,'stainless-steel #b9bebf',{high:1.1,every:1.4})}
   for(let i=0;i<5;i++){k.cyl((i-2)*14,5.5,-3,1,.7,grey);k.cyl((i-2)*14,-5.5,-3,1,.7,grey)}
   k.box(0,back*11,2.6,5.6,12,3,dark);k.box(0,back*11,5.6,5.9,13,4.4,white)
 }
}
