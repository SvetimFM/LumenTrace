// The Dome of the Rock: an octagon of marble and blue tiles, a drum with sixteen windows and a
// dome of gold. Ahead is the southern porch. Its platform with the stairs is not drawn.
const marble='marble-white #ddd8cc|d2ccbe|e4dfd4',plain='marble-white #d8d3c6',vein='marble-dark #8d8b88|a19c94',blue='ceramic-tile #2a67a3|1f5690|3a83b5|2f74a0',far='ceramic-tile #2f6ea3',sky='ceramic-tile #59a9bd|6bb4b8',navy='ceramic-tile #173a72',cream='ceramic-tile #e8e2cc',yellow='ceramic-tile #d2a640',green='ceramic-tile #3d8a6c',lead='lead #8d949a',gold='gold #dba637',bright='gold #ecc057',dark='glass-tinted #1c2633',wood='bronze #6a4d2c'
const {PI,sin,cos,tan}=Math
const A=24.65,side=2*A*tan(PI/8),ring=a=>Array.from({length:8},(_,i)=>{const t=(i+.5)*PI/4,r=a/cos(PI/8);return [r*sin(t),r*cos(t)]})
export default {
 id:'dome-of-the-rock',name:'Dome of the Rock',words:'dome of the rock qubbat as-sakhra jerusalem haram al-sharif temple mount golden dome',city:'Jerusalem',country:'Jerusalem',
 at:[31.778016,35.235296],heading:171.7,year:691,foot:{r:29},sea:740,
 source:'Madain Project (35.3 m from the base, sides of 20.6 m); Wikipedia (dome 20.20 m across); outline from OpenStreetMap (49.3 m); the heights of wall and drum are assumed',
 dims:[{what:'height with the crescent',m:35.3,along:'y'},{what:'width of the octagon',m:49.3,along:'u',from:9.5,to:11},{what:'diameter of the dome',m:20.2,along:'u',from:22,to:30}],
 view:{eye:[-25,1.7,58],look:[0,13.4,0],lens:35,hour:16,near:[3,1.7,33]},
 build(k){
   const near=k.level>0,o=ring(A)
   k.prism(o,0,near?5.6:6,near?plain:'marble-white #cfcbc0',{open:true});k.prism(o,near?5.6:6,12.2,far,{open:true})
   k.prism(ring(A-.7),11.4,11.5,lead);k.loft([ring(A-.8).map(([u,v])=>[u,11.4,v]),ring(10.9).map(([u,v])=>[u,14.6,v])],lead)
   if(near){k.prism(ring(A+.35),0,.7,plain);for(let q=0;q<8;q++)k.at(0,0,0,45*q+22.5,()=>k.bar([0,11.5,A/cos(PI/8)-1],[0,14.7,11.7],.12,lead))}
   for(let q=0;q<8;q++)k.at(0,0,0,45*q,()=>{
     const b=A,p=side/7,door=q%2===0
     if(!near){k.box(0,b,6.4,9.8,side*.8,.1,navy);if(door)k.box(0,b+1,0,5.6,5,2.4,plain);return}
     // The lower part: slabs of marble with veins, set like open books, in blind arches.
     k.box(0,b+.05,5.2,5.6,side,.24,marble);k.box(0,b+.05,.7,1,side,.2,marble)
     for(let i=0;i<7;i++){const u=(i-3)*p;k.box(u-p/2,b+.08,.7,10.6,.36,.26,i?marble:plain)
       if(!(door&&i===3))for(const s of [-1,1]){k.box(u+s*p*.2,b+.04,1.2,3,p*.37,.1,s>0===!!(i%2)?vein:marble);k.box(u+s*p*.2,b+.04,3.15,5.05,p*.37,.1,marble)}
       // Windows with round heads in frames of tiles. Those next to the corners are blind.
       const blind=i===0||i===6;k.box(u,b+.03,5.7,10.5,p-.36,.1,blue)
       k.box(u,b+.1,6.1,8.75,1.62,.08,cream);k.disc(u,8.75,b+.1,.81,.08,cream);k.box(u,b+.15,6.2,8.75,1.34,.1,blind?sky:dark);k.disc(u,8.75,b+.15,.67,.1,blind?sky:dark)
       if(!blind){for(let j=0;j<4;j++)k.box(u,b+.21,6.6+j*.62,6.68+j*.62,1.3,.04,sky);for(let j=0;j<3;j++)k.box(u+(j-1)*.34,b+.21,6.2,9.2,.07,.04,sky)}
       for(const s of [-1,1])k.at(u+s*.98,10,b+.09,0,()=>k.box(0,0,-.2,.2,.4,.06,i%2?yellow:green,{turn:0}))}
     k.box(side/2-.1,b+.02,.7,10.6,.3,.2,plain)
     // The parapet: small arches below a band of writing.
     k.box(0,b+.06,10.45,10.7,side+.1,.26,cream);k.box(0,b+.05,10.7,11.55,side,.18,navy);for(let i=0;i<34;i++)k.box((i-16.5)*.59+.12*sin(i*5),b+.16,10.85+.12*(i%3),11.2+.09*((i*7)%4),i%4?.1:.34,.05,cream)
     for(let i=0;i<13;i++){k.box((i-6)*side/13,b+.12,11.6,11.95,.95,.06,i%2?sky:yellow)}k.box(0,b,12,12.25,side+.1,.5,marble)
     if(!door)return
     // Four porches. The one ahead stands on a row of columns.
     k.box(0,b+.12,.7,4.3,2.5,.16,wood);for(let j=0;j<4;j++)for(const s of [-1,1])k.box(s*.6,b+.21,.95+j*.82,1.6+j*.82,.9,.05,'bronze #8a6a3c');k.box(0,b+.1,4.3,4.75,3.4,.24,marble)
     const W=q?4.4:14.6,D=q?3:3.4,n=q?2:8,Y=q?4.4:4.6
     for(let i=0;i<n;i++)if(q||i!==-1)k.column((i/(n-1)-.5)*(W-.9),b+D-.5,.3,Y,.27,i%2?vein:marble,{order:'corinthian',slim:.88})
     k.box(0,b+D/2,0,.3,W+.6,D+.6,plain)
     if(q){for(const s of [-1,1])k.box(s*(W/2-.45),b+D/2,Y,Y+.7,.9,D,marble);k.arch(0,b+D,Y,Y+.7,Y+3.1,W,W-1.7,D,marble,{n:5,piers:false});k.bar([0,Y+.75,b],[0,Y+.75,b+D-.05],W/2+.1,lead)}
     else{k.box(0,b+D/2,Y,Y+.75,W,D,marble);k.box(0,b+D/2,Y+.75,Y+1,W+.6,D+.6,marble);k.arch(0,b+D,Y+.1,Y+.9,Y+2.7,4.6,3,D,marble,{n:4});k.bar([0,Y+.95,b],[0,Y+.95,b+D+.1],1.95,lead);for(let i=0;i<7;i++)if(i!==3)k.filled((i-3)*(W-.9)/7*1,b+D+.02,Y-.6,Y-.1,1.1,vein,{n:2,deep:.04})}
   })
   // ---- the drum: tiles and windows between buttresses, a band of writing at its top
   k.cyl(0,0,13.6,20.2,10.55,far);if(near){
     k.cyl(0,0,13.6,14.9,11,lead,{top:10.7});k.cyl(0,0,19,19.9,10.72,navy);k.cyl(0,0,18.8,19,10.8,cream);k.cyl(0,0,19.9,20.4,11,marble);k.cyl(0,0,14.7,15,10.85,cream)
     k.ring(20,10.6,i=>{if(i%5===0){k.box(0,.12,14.9,18.8,2.6,.5,blue);for(const [u,y] of [[0,16],[0,17.8],[-.6,16.9],[.6,16.9]])k.disc(u,y,.4,.3,.08,yellow);return}
       k.box(0,.02,15.1,18.7,2.9,.14,blue);k.box(0,.12,15.5,17.5,1.5,.08,cream);k.disc(0,17.5,.12,.75,.08,cream);k.box(0,.17,15.6,17.5,1.2,.08,dark);k.disc(0,17.5,.17,.6,.08,dark);for(let j=0;j<3;j++)k.box(0,.23,15.9+j*.6,15.98+j*.6,1.2,.04,sky)})
     k.ring(56,10.75,i=>k.box(0,0,19.2+.1*(i%3),19.55+.07*((i*5)%4),i%4?.14:.5,.05,cream))
   }
   // ---- the dome: a little higher than half a ball, with a point, and ribs of its plates
   const r=10.1,line=near?[[20.2,.965],[21.2,.99],[22.4,1],[23.8,.985],[25.2,.935],[26.5,.85],[27.7,.73],[28.7,.58],[29.5,.4],[30.1,.21],[30.5,.03]]:[[20.2,.97],[22.8,1],[26,.88],[28.6,.6],[30.5,.03]]
   k.revolve(0,0,line.map(([y,t])=>[y,r*t]),gold)
   if(near)k.ring(32,0,()=>{for(let i=1;i<line.length-1;i++)k.bar([0,line[i-1][0],r*line[i-1][1]-.03],[0,line[i][0],r*line[i][1]-.03],.07,bright)})
   if(!near){k.cone(0,0,30.3,35.3,.4,gold);return}
   k.cyl(0,0,30.3,31.4,.3,gold,{top:.16});k.ball(0,31.6,0,.5,.45,.5,bright);k.cyl(0,0,31.9,32.5,.16,gold);k.ball(0,32.6,0,.34,.32,.34,bright);k.cyl(0,0,32.8,33.4,.1,gold)
   // The crescent is almost a full ring.
   for(let i=0;i<14;i++){const f=t=>[(.9)*sin(t),34.4-.9*cos(t),0],t0=-2.75+i*5.5/14,t1=t0+5.5/14;k.bar(f(t0),f(t1),.07+.07*cos((t0+t1)/4),bright)}
 }
}
