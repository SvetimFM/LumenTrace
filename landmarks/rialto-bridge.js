// The Rialto Bridge. One flat arch of Istrian stone over the Grand Canal, three
// stairs side by side over it, and between them two rows of shops under arches
// that climb to an open portico in the middle. y=0 is the water.
import {archLine} from '../landmark-kit.js?v=a24778a34563'
const stone='limestone #ddd5c5|d5ccba|e2dbcd',white='limestone #e2dbcd',old='limestone #b9b1a2|a9a294',weed='limestone #6f7263',deep='limestone #1f1c19',lead='lead #8b908f',shut='painted-wood #4a3b2c|3d4a3f|5b4632',relief='marble-white #d9d2c4'
// The floor: level for four metres to both sides, down to a landing on each bank, and
// from there to the quay in front and beside it.
const top=8.1,land=2.5,quay=1.25,ends=[4,23.6,26.2,29]
const floor=(u,a=Math.abs(u))=>a<4?top:a<ends[1]?top-(a-4)*(top-land)/(ends[1]-4):a<ends[2]?land:Math.max(quay,land-(a-ends[2])*(land-quay)/(ends[3]-ends[2]))
// The steps on one side: where, how deep and how high.
const flight=(a,b,y,Y,n,rises=n,first=0)=>Array.from({length:n},(_,i)=>[a+(i+.5)*(b-a)/n,(b-a)/n,y+(Y-y)*(i+first)/rises])
// The Ruga dei Oresi passes between the last steps and the Palazzo dei
// Camerlenghi. Set that corner back along the mapped lane after the arch.
const inset=u=>Math.max(0,(u-ends[1])*.24)
const side=(s,u)=>s*11.2+(s<0?inset(u):0)
const treads=near=>[...flight(4,ends[1],top,land,near?38:2),...flight(ends[1],ends[2],land,land,near?5:1),...near?flight(ends[2],29,land,quay,7,8,1):[]].flatMap(([u,l,y])=>[[u,l,y],[-u,l,y]])
const half=28.8/2,spring=.92,rise=6.4,R=(half*half+rise*rise)/(2*rise)
// The underside at a given distance from the crown, down to the water at the piers.
const vault=u=>Math.abs(u)<half?spring+rise-R+Math.sqrt(R*R-u*u):0
const arc=(n,r=R)=>Array.from({length:n+1},(_,i)=>{const e=Math.asin(half/R)*(2*i/n-1);return [r*Math.sin(e),spring+rise-R+r*Math.cos(e)]})
export default {
 id:'rialto-bridge',name:'Rialto Bridge',words:'ponte di rialto venice grand canal bridge',city:'Venice',country:'Italy',afloat:true,
 at:[45.438053,12.33593],heading:220.2,year:1591,sea:0,foot:{w:58.4,l:23.6},
 source:'Structurae, Rialto Bridge (span 28.80 m, rise 6.4 m, crown 7.32 m above the water, 22.90 m wide); Wikipedia (48 m long). The height of the portico is assumed, from its proportion to the span in elevations. The taper at the palace is estimated from the lane on the map',
 dims:[{what:'height (assumed)',m:17.4,along:'y'},{what:'width',m:22.9,along:'v',from:0,to:.8},{what:'length',m:48,along:'u',from:0,to:.8}],
 // A quay lies so far above the water. On a map without heights both are at nought.
 quay,channel:{half:24,depth:11.65,vault},walk:{half:11,treads:[[0,8.1,top],...treads(true).map(([u,l,y])=>[u,l,y,inset(u)/2,11-inset(u)/2])]},
 view:{eye:[24,1.9,62],look:[0,7,0],lens:35,hour:16,near:[-4,9.8,13.2]},
 build(k){
   const near=k.level>0,line=arc(near?20:5)
   // ---- the arch: its under side, its two faces, the abutments
   for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[A,B]=line[i];k.quad([a,b,-11.3],[A,B,-11.3],[A,B,11.3],[a,b,11.3],old)}
   for(const s of [-1,1])k.box(s*(half+24)/2,0,-.6,near?1.2:1.3,24-half,22.9,weed)
   for(const s of [-1,1]){
     const shape=[[-24,1.1],[-half,1.1],...line.slice(1,-1),[half,1.1],[24,1.1],[24,floor(24)-.2],[4,top-.2],[-4,top-.2],[-24,floor(24)-.2]]
     k.flat(shape,([u,y])=>[u,y,s*11.3],stone)
   }
   // The three stairs are one flight, the shops stand on it.
   for(const [i,[u,l,y]] of treads(near).entries()){
     // The inner edge is the highest point of the arch under each tread.
     const below=vault(Math.max(0,Math.abs(u)-l/2-.01))
     k.box(u,inset(u)/2,Math.max(.82,below,y-(near?1.4:1.9)),y,l+(y===land?0:.02),22.5-inset(u),i>>1&1?old:stone)
   }
   k.box(0,0,top-.7,top,8.1,22.5,old)
   // ---- the parapets, on a moulding that follows the slope
   const edge=(near?[...ends.map(u=>-u).reverse(),...ends]:[-29,-4,4,29]).map(u=>[u,floor(u)])
   for(const s of [-1,1])for(let i=1;i<edge.length;i++){
     const [a,b]=edge[i-1],[A,B]=edge[i]
     // Stairs lead down along the canal from the landings, but for one of the four corners.
     if(Math.abs(a+A)/2>ends[1]&&Math.abs(a+A)/2<ends[2]&&!(a>0&&s<0))continue
     k.beam([a,b-.12,side(s,a)],[A,B-.12,side(s,A)],.5,white,.42);k.beam([a,b+1.08,side(s,a)],[A,B+1.08,side(s,A)],.4,white,.2)
     if(!near){k.beam([a,b+.5,side(s,a)],[A,B+.5,side(s,A)],.14,white,.8);continue}
     k.beam([a,b+.14,side(s,a)],[A,B+.14,side(s,A)],.32,white,.14)
     const m=Math.round((A-a)/.56);for(let j=0;j<m;j++){const u=a+(A-a)*(j+.5)/m,y=floor(u);j%9===4?k.box(u,side(s,u),y,y+1.05,.42,.36,white):k.cyl(u,side(s,u),y+.12,y+1.02,.1,white,{top:.085})}
   }
   // ---- the two rows of shops, six arches on each side of the portico
   const rows=[[1,7.9],[-1,-7.9],[-1,3.25],[1,-3.25]]
   for(const s of [-1,1])for(const m of [-1,1]){
     const mid=m*5.57
     if(near)for(let i=0;i<6;i++){const u=s*(5.05+i*2.95),y=floor(5.05+i*2.95);k.box(u,mid,Math.max(y-.9,vault(5.05+i*2.95-1.475)),y+3.9,2.95,3.6,shut)}
     else k.beam([s*3.6,floor(3.6)+2,mid],[s*22,floor(22)+2,mid],4.65,stone,5.2)
     k.box(s*21.6,mid,1.5,floor(21.4)+4.6,.5,4.65,stone)
     // One roof of lead along each row.
     const a=[s*3.6,floor(3.6)+5.15,mid],b=[s*22,floor(22)+5.05,mid];k.beam(a,b,5.2,lead,.22);k.beam([a[0],a[1]+.3,mid],[b[0],b[1]+.3,mid],3,lead,.3)
   }
   if(near)for(const [f,v] of rows)for(const s of [-1,1]){
     for(let i=0;i<6;i++){
       const u=s*(5.05+i*2.95),y=floor(5.05+i*2.95),z=v
       // Seen from the canal: an arch, its sill, its keystone and the pilasters between.
       k.at(u,0,z,f>0?0:180,()=>{
         k.arch(0,0,y-.9,y+2.55,y+4.4,2.95,2.05,.5,stone,{n:4})
         k.box(0,.06,y+2.35,y+2.55,.01+2.95,.14,white);k.outline(0,.03,y+2.55,y+2.56,2.25,.09,white,{n:4});k.box(0,.12,y+3.45,y+4.1,.32,.3,white)
         k.box(-1.475,.08,y-.9,y+4.4,.42,.2,white)
         if(Math.abs(z)>5)k.box(0,-.32,y-.4,y+1.0,2.05,.16,stone)
         k.box(0,-.42,y+1,y+3.4,1.7,.08,i%3?'glass-tinted #2a2f30':shut)
       })
     }
     // The cornice climbs with the stairs.
     for(const [h,o,t] of [[4.45,.12,.4],[4.85,.26,.34]])k.beam([s*3.6,floor(3.6)+h,v+f*o],[s*22,floor(22)+h,v+f*o],.42,white,t)
     const m=30;for(let i=0;i<m;i++){const u=3.8+i*18/m;k.box(s*u,v+f*.32,floor(u)+4.62,floor(u)+4.78,.2,.3,white)}
   }
   // ---- the portico: a high arch each way, pilasters, a pediment to the water
   for(const s of [-1,1])k.at(0,0,0,s>0?0:180,()=>{
     if(!near){k.arch(0,7.95,top,12.6,15.4,6.9,3.7,4.7,stone,{n:2});return}
     k.arch(0,8,top,12.55,15.1,6.9,3.7,.75,stone,{n:7});k.arch(0,3.9,top,12.55,15.1,6.9,3.7,.75,stone,{n:6})
     for(const m of [-1,1]){k.at(0,0,5.6,90*m,()=>k.arch(0,3.45,top,11,15.1,4.7,2.3,.6,stone,{n:5}))
       for(const u of [2.2,3.18]){k.box(m*u,8.08,top,top+.5,.62,.3,white);k.box(m*u,8.06,top+.5,14,.46,.24,white);k.box(m*u,8.1,14,14.45,.62,.34,white)}}
     k.outline(0,8.04,12.55,12.56,3.95,.14,white,{n:7});k.box(0,8.1,12.35,12.6,6.9,.16,white);k.box(0,8.15,14.3,15,.5,.4,white)
     k.box(0,8.1,15,15.35,7.2,.5,white)
   })
   k.box(0,0,15.1,15.75,7.6,17,white);k.gable(0,0,15.75,1.65,8,17.3,lead,{turn:0});for(const s of [-1,1])k.gable(0,s*8.45,15.75,1.45,7.3,.55,white)
   if(!near)return
   k.at(0,0,0,0,()=>{for(const s of [-1,1])for(const m of [-1,1]){k.beam([m*4,15.8,s*8.75],[0,17.28,s*8.75],.3,white,.22);k.ball(0,16.4,s*8.75,.42,.42,.12,relief)}})
   // ---- the ring of the arch, its keystone, the angel, Mary and the dove
   for(const s of [-1,1]){
     for(let i=1;i<line.length;i++){const [a,b]=arc(20,R+.62)[i-1],[A,B]=arc(20,R+.62)[i];k.beam([a,b,s*11.32],[A,B,s*11.32],.24,white,1.2)}
     const o=arc(20,R+1.32);for(let i=1;i<o.length;i++)k.beam([o[i-1][0],o[i-1][1],s*11.4],[o[i][0],o[i][1],s*11.4],.3,white,.16)
     for(let i=1;i<20;i++){const [a,b]=line[i],[A,B]=o[i];k.bar([a,b,s*11.45],[A,B,s*11.45],.018,old)}
     k.box(0,s*11.45,7.32,8.0,.8,.4,relief);k.ball(0,7.75,s*11.65,.42,.24,.2,relief)
     for(const m of [-1,1])k.at(m*13.4,0,s*11.36,s>0?0:180,()=>{
       k.box(0,.06,2.5,3,1.9,.4,white);k.figure(0,3,.15,2.2,relief,{turn:-m*s*35,left:[-.12,.68,.16],right:[.2,.62,.18]})
       if(m*s>0)for(const q of [-1,1])k.limb([q*.2,4.6,0],[q*.85,3.7,0],.24,relief,{top:.08})
     })
     for(const m of [-1,1])for(let j=0;j<4;j++)k.box(m*(19.6+j*.02),s*11.33,1.5+j*.72,1.54+j*.72,8.6,.04,old)
     k.box(-21,s*11.36,2.1,2.9,3,.1,relief);k.box(21,s*11.36,2.1,2.9,3,.1,relief)
   }
   // A lamp at each landing and the joints of the paving.
   for(const s of [-1,1])for(const m of [-1,1]){k.cyl(s*3.9,m*10.7,top,top+2.6,.05,'cast-iron');k.lamp(s*3.9,top+2.8,m*10.7,.16)}
   k.close(-4,9.8,13,()=>{for(const [u,l,y] of treads(true))for(const v of [-9.6,0,9.6])k.box(u-Math.sign(u)*(l/2-.07),v+(v<0?inset(u)/2:0),y-.05,y+.012,.14,v<0?2.8-inset(u):v?2.8:6,white)},45)
 }
}
