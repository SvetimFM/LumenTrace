// Pont du Gard: three rows of arches, one on the other, that carried water to Nimes.
// The blocks are laid without mortar, and the stones that held the scaffolds still
// stand out of the piers.
const stone='limestone #cdb488|c2a87c|d6bf95|b89e74',dark='limestone #a88f68',light='limestone #dac6a0',foot='limestone #9f8a68',road='limestone #c8b38c'
export default {
 id:'pont-du-gard',name:'Pont du Gard',words:'pont du gard aqueduct roman bridge nimes gardon remoulins',city:'Vers-Pont-du-Gard',country:'France',
 at:[43.947255,4.535307],heading:221.7,year:50,sea:19,afloat:true,deep:true,foot:{w:276,l:15},
 source:'Site du Pont du Gard; Wikipedia, Pont du Gard (48.8 m high, 275 m long on top; 6 arches over 142 m, 11 over 242 m, 35 on top; 6.4, 4.6 and 3.1 m wide; widest span 24.5 m); widths of the single bays estimated',
 dims:[{what:'height over the river',m:48.8,along:'y',from:0},{what:'length of the channel on top',m:275,along:'u',from:46,to:48.8},{what:'length of the middle row',m:242,along:'u',from:30,to:35}],
 view:{eye:[74,2,118],look:[-6,24,0],lens:26,hour:17,near:[30,2,60]},
 build(k){
   const near=k.level>0,A=21.9,B=41.4,T=48.8
   // Bays from pier to pier: the six in the middle have an arch below as well.
   const bays=[20,20.2,21.5,22.6,28.9,23.6,23,22.3,20.2,20,19.7],from=[];let u=-121
   for(const b of bays){from.push(u);u+=b}
   from.push(u)
   const arch=(i,y0,top,deep,p)=>{const w=bays[i]-p,c=(from[i]+from[i+1])/2,spring=top-1.7-w/2;k.arch(c,deep/2,y0,spring,top,bays[i],w,deep,stone,{n:near?8:1,piers:false})
     if(!near)return
     // The ring of wedge-shaped blocks and the ledge where the arch begins.
     for(const s of [-1,1])for(let j=0;j<9;j++){const a=(j+.5)*Math.PI/18,r=w/2+.75;for(const f of k.level>1?[-1,1]:[1])k.beam([c+s*(r*Math.cos(a+.082)),spring+r*Math.sin(a+.082),f*(deep/2+.03)],[c+s*(r*Math.cos(a-.082)),spring+r*Math.sin(a-.082),f*(deep/2+.03)],1.4,j%2?light:dark,.16)}
     for(const s of [-1,1])k.box(c+s*(w/2-.1),0,spring-.7,spring,.9,deep+.7,light)}
   // ---- the lowest row, 6.4 m wide, its piers with sharp feet against the river
   for(let i=2;i<=8;i++){k.box(from[i],0,-6,A,4.9,6.4,stone);if(near||i===5)k.wedge(from[i],5.2,-6,3.4,4.9,3.4,foot);if(near){k.box(from[i],0,-6,2.4,6,7.6,foot);for(const [y,s] of [[6.4,1],[8.4,1],[10.4,1]])for(const e of [-1.5,1.5])k.box(from[i]+e,3.3,y,y+.5,.5,.8,light)}}
   for(let i=2;i<8;i++)arch(i,-6,A,6.4,4.9)
   if(near)k.box(from[5],0,A-.8,A,142.6,7.2,light)
   // ---- the middle row, 4.6 m wide, one pier over the other; at the ends on the slopes
   for(let i=0;i<=11;i++){const y=i<2||i>8?A-9-(i===0||i===11?-5:0):A;k.box(from[i]+(i===0?2.1:i===11?-2.1:0),0,y,B,4.2,4.6,stone);if(near)for(const e of [-1.3,1.3])for(const h of [27,29])k.box(from[i]+(i===0?2.1:i===11?-2.1:0)+e,2.4,h,h+.5,.5,.8,light)}
   for(let i=0;i<11;i++)arch(i,A-9,B,4.6,4.2)
   if(near)k.box(0,0,B-.7,B,242,5.3,light)
   // ---- the row on top: three small arches over each large one, four over the widest
   
   if(near)for(let i=0;i<11;i++){const m=bays[i]>28?4:3,b=bays[i]/m;for(let j=0;j<m;j++){k.arch(from[i]+(j+.5)*b,1.5,B,43,47,b,4.8,3,stone,{n:4});k.box(from[i]+j*b,0,42.7,43,b-4.4,3.4,light)}}
   else for(let i=0;i<8;i++)k.box(-121+242*(i+.5)/8,0,B,47,5,3,stone)
   // The channel: two walls and flat stones over it; its ends run on into the hills.
   for(const s of [-1,1])k.box(s*129.2,0,A+14,47,16.6,3,stone)
   k.box(0,0,46.9,near?48.3:T,274.6,3.1,stone)
   if(near)for(let i=0;i<72;i++)if(i%23!==17)k.box(-137.5+(i+.5)*275/72,0,48.3,T-(i%5?0:.06),275/72-.12,3.5,i%3?light:stone)
   // ---- the road bridge of 1743 that leans on the downstream side
   if(near)for(let i=2;i<=8;i++)k.box(from[i],-6.6,-6,A-1.4,4.9,7,stone)
   if(near){for(let i=2;i<8;i++){const w=bays[i]-4.9;k.arch((from[i]+from[i+1])/2,-3.2,-6,A-1.7-w/2-.4,A-.6,bays[i],w,7,stone,{n:6,piers:false})}
     k.box(from[5],-6.7,A-.7,A-.2,150,7.4,road);k.box(from[5],-10.2,A-.2,A+.9,150,.5,light)}
   else k.box(from[5],-6.7,A-2.4,A-.2,146,7,stone)
 }
}
