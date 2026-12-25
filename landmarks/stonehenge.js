// Stonehenge as it stands: of thirty sarsens in the ring seventeen are upright, with six
// lintels, and of the five trilithons three and a half. The axis looks to the midsummer sunrise.
const tones=['sandstone #a39d8e','sandstone #989284','sandstone #aca594','sandstone #8f8a7e'],lichen='sandstone #b3ac8e',blue=['slate-cladding #7c8283','slate-cladding #878b88','slate-cladding #72787c'],turf='lawn #7d8a4e'
const {sin,cos,PI,abs,hypot}=Math
// Numbered from the entrance clockwise, 12 degrees apart.
const up=[1,2,3,4,5,6,7,10,11,16,21,22,23,27,28,29,30],over=[30,1,2,4,6,21]
export default {
 id:'stonehenge',name:'Stonehenge',words:'stonehenge henge standing stones salisbury plain wiltshire druids solstice',city:'Amesbury',country:'United Kingdom',
 at:[51.178864,-1.826167],heading:49.9,year:-2500,foot:{r:17.6},mound:turf,sea:101,
 source:'R. M. J. Cleal and others, Stonehenge in its landscape, English Heritage 1995 (sarsen ring 33 m across, uprights 4.1 m high; stone 56 stands 6.7 m above the grass)',
 dims:[{what:'height of stone 56',m:6.7,along:'y'},{what:'height of the ring with its lintels',m:4.9,along:'y',from:0,to:4.94},{what:'width of the ring',m:33,along:'u',from:3,to:4.94}],
 view:{eye:[14,1.7,33],look:[-1,2.8,0],lens:32,hour:7.5,near:[2.4,1.7,20]},
 build(k){
   const near=k.level>0,pick=a=>a[Math.floor(k.random()*a.length)]
   // A stone: outlines with blunt corners, each one a little off, with flats of its own.
   const stone=(u,y,v,turn,w,d,h,{taper=.86,n=8,m=4,lean=0,looks=tones,rough=.09}={})=>k.at(u,y,v,turn,()=>{
     if(!near){k.box(0,0,0,h,w*.95,d*.95,looks[0]);return}
     const off=Array.from({length:n},()=>1+rough*(2*k.random()-1)),look=pick(looks)
     const rings=Array.from({length:m},(_,j)=>{
       const t=j/(m-1),s=(1+(taper-1)*t)*(j===m-1?.93:1),x=(k.random()-.5)*rough*w*.5
       return Array.from({length:n},(_,i)=>{const a=2*PI*(i+.5)/n,c=cos(a),q=sin(a),r=off[i]*(1+rough*(k.random()-.5));return [x+w/2*1.08*s*r*Math.sign(q)*abs(q)**.5,t*h*(j===m-1?1-.04*k.random():1),lean*t+d/2*1.08*s*r*Math.sign(c)*abs(c)**.5]})
     })
     for(let j=1;j<m;j++)for(let i=0;i<n;i++)k.quad(rings[j-1][i],rings[j-1][(i+1)%n],rings[j][(i+1)%n],rings[j][i],k.random()<.1&&looks===tones?lichen:look)
     const r=rings.at(-1);for(let i=2;i<n;i++)k.tri(r[0],r[i-1],r[i],look)
   })
   // A stone that lies: the same, from end to end along u.
   const lying=(u,y,v,turn,l,w,h,{looks=tones,n=6}={})=>k.at(u,y,v,turn,()=>{
     if(!near){k.box(0,0,0,h,l,w,looks[0]);return}
     const look=pick(looks),m=4,rings=Array.from({length:m},(_,j)=>Array.from({length:n},(_,i)=>{const a=2*PI*(i+.5)/n,s=(j===0||j===m-1?.86:1)*(1+.07*(k.random()-.5)),c=cos(a),q=sin(a);return [(j/(m-1)-.5)*l*(1+.02*q),h/2+h/2*1.12*s*Math.sign(c)*abs(c)**.55,w/2*1.12*s*Math.sign(q)*abs(q)**.55]}))
     for(let j=1;j<m;j++)for(let i=0;i<n;i++)k.quad(rings[j-1][i],rings[j-1][(i+1)%n],rings[j][(i+1)%n],rings[j][i],k.random()<.12?lichen:look)
     for(const r of [rings[0],rings.at(-1)])for(let i=2;i<n;i++)k.tri(r[0],r[i-1],r[i],look)
   })
   const place=(i,r,draw)=>{const a=(i-.5)*12;k.at(r*sin(a*PI/180),0,r*cos(a*PI/180),a,draw)}
   k.cyl(0,0,-.3,.02,17.5,turf)
   // ---- the ring
   for(const i of up)place(i,15.95,()=>i===11?stone(0,0,0,4,1.2,.75,2.5):i===10||i===16?stone(0,0,0,3-k.random()*6,i===16?1.75:2.1,1.35,4.15,{taper:.8}):stone(0,0,0,k.random()*4-2,2.12,1.1,4.12,{taper:.9,lean:i===22||i===28?.12:0}))
   for(const i of over)place(i+.5,15.95,()=>lying(0,4.1,.05,0,3.42,1.05,.8))
   // ---- five trilithons in a horseshoe that opens to the front, the highest at the back
   const pair=(u,v,turn,h,stand,lintel)=>k.at(u,0,v,turn,()=>{
     for(const s of [-1,1])if(stand.includes(s))stone(s*1.42,0,0,k.random()*4-2,2.35,1.2,h,{taper:.88,rough:.075,lean:h>6.4?-.1:0})
     if(lintel)lying(0,h-.03,0,0,4.7,1.25,1)
   })
   pair(6.3,1.3,-75,5,[-1,1],true);pair(4.6,-4.6,-38,5.45,[-1,1],true);pair(-4.6,-4.6,38,5.45,[-1,1],true)
   // Stone 56 with its tenon. Its neighbour lies broken over the Altar Stone.
   k.at(0,0,-7.2,0,()=>{stone(-1.45,0,0,2,2.4,1.1,6.52,{taper:.84,rough:.07});k.dome(-1.45,0,6.42,.26,.28,tones[2]);lying(1.7,0,1.2,68,3.6,1.5,.8);lying(1.1,.1,4.2,80,3.9,1.4,.9)})
   k.at(-6.3,0,1.3,75,()=>{stone(-1.42,0,0,2,2.3,1.2,5.1);lying(1.6,0,1.6,40,4.2,1.7,.7)})
   lying(0,0,-1.2,6,4.9,1,.35,{looks:['sandstone #8b8a7c']})
   // Stones that fell out of the ring.
   for(const [i,r,t,l] of [[8,14.6,20,2.6],[9,15.8,70,3.2],[12,14,85,4],[14,13.4,80,4.2],[15,16.2,30,2.2],[19,14.8,60,2.4],[25,15.6,75,3.8],[26,14.6,15,2.8]])place(i,r,()=>lying(0,0,0,t,l,1.7,.55+.3*k.random()))
   // ---- the bluestones from Wales: a ring within, and a second horseshoe of dressed ones
   const lay={n:5,m:3,looks:blue,rough:.12}
   if(near){
     for(const a of [6,18,30,42,54,68,92,118,140,206,232,262,281,299,318,336,350])k.at(11.9*sin(a*PI/180),0,11.9*cos(a*PI/180),a,()=>stone(0,0,0,40*k.random()-20,.7+.4*k.random(),.5+.25*k.random(),.8+1.1*k.random(),lay))
     for(const [a,h] of [[-128,2],[-150,2.4],[-172,2.7],[165,2.6],[143,2.2],[118,1.9],[96,1.6]])k.at(5.4*sin(a*PI/180),0,1.6+5.6*cos(a*PI/180),a,()=>stone(0,0,0,0,.68,.6,h,lay))
     for(let i=0;i<6;i++)k.at(11.6*sin(i*1.05+.4),0,11.6*cos(i*1.05+.4),0,()=>lying(0,0,0,360*k.random(),1.5,.7,.35,{looks:blue,n:5}))
   }else for(const a of [20,60,140,240,300])k.at(11.9*sin(a*PI/180),0,11.9*cos(a*PI/180),a,()=>k.box(0,0,0,1.5,.8,.6,blue[0]))
   // Worn earth around the feet of the stones.
   if(near)for(const i of up)place(i,15.95,()=>k.cyl(0,0,0,.035,1.9,'soil #8f8463',{deep:.72}))
   // Pits and lichen on the stones at the entrance.
   for(const i of [30,1,2])place(i,15.95,()=>k.close(0,2,0,()=>{for(let j=0;j<26;j++)k.ball((k.random()-.5)*1.7,.4+3.4*k.random(),.5+.03*k.random(),.05+.09*k.random(),.05+.1*k.random(),.05,j%3?tones[3]:lichen)},14))
 }
}
