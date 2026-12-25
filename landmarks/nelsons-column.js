// Nelson's Column: one Corinthian column on a square foot with four battles in bronze,
// the admiral on top, and Landseer's four lions, all alike, on long blocks around it.
const stone='granite-grey #c3baa8|bbb2a0|ccc3b1',light='limestone #d6ccb8',shade='granite-grey #a39a89',bronze='bronze #3f4038',relief='bronze #55513f',dark='bronze #2c2d28',{PI,sin,cos}=Math
export default {
 id:'nelsons-column',name:"Nelson's Column",words:'nelsons column trafalgar square lions admiral horatio nelson london',city:'London',country:'United Kingdom',
 at:[51.507757,-.127928],heading:164.7,year:1843,sea:12,foot:{w:25.3,l:25.3},
 source:"Wikipedia, Nelson's Column (51.6 m from the foot of the pedestal to the top of the hat after the survey of 2006, statue 5.5 m, lions 1867); outline of the steps from OpenStreetMap; lions about 6 m long",
 dims:[{what:'height to the top of the hat',m:51.6,along:'y'},{what:'height of the statue',m:5.5,along:'y',from:46.1},{what:'side of the lowest step',m:25.3,along:'u',from:0,to:.2}],
 view:{eye:[18,1.7,46],look:[-1.5,18.4,0],lens:22,hour:15,near:[-4.4,1.7,23]},
 build(k){
   const near=k.level>0
   // ---- steps, the foot with its four pictures
   for(let i=0;i<4;i++)k.box(0,0,i*.32,i*.32+.32,25.3-i*1.1,25.3-i*1.1,i%2?light:stone)
   const F=1.28
   k.box(0,0,F,F+1.7,8.6,8.6,stone);k.box(0,0,F+1.7,F+2.1,8.2,8.2,light);k.box(0,0,F+2.1,8.6,6.7,6.7,stone);k.box(0,0,8.6,9.1,7.4,7.4,light);k.box(0,0,9.1,9.6,8,8,light);k.box(0,0,9.6,10.4,6.6,6.6,stone);k.box(0,0,10.4,11,5.6,5.6,light)
   if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
     // A relief: a frame, a deck, men in three rows, smoke and a mast behind them.
     k.box(0,3.38,3.9,8,5.5,.2,dark);k.box(0,3.46,4.1,7.8,5.1,.1,relief)
     for(let i=0;i<13;i++){const u=(i-6)*.37,y=4.3+(i%3)*.42;k.ball(u,y+.6,3.52,.2,.72,.13,relief);k.ball(u+.03,y+1.42,3.56,.14,.17,.12,relief)}
     k.box(0,3.52,4.1,4.4,5.1,.2,dark);k.bar([-1.4,5,3.52],[-1,7.8,3.52],.07,dark);k.bar([1.3,5,3.52],[1.8,7.8,3.52],.07,dark);k.bar([-2.4,6.9,3.52],[.6,7.5,3.52],.05,dark)
     for(const [y,h,q] of [[3.7,.2,5.8],[8,.2,5.8]])k.box(0,3.5,y,y+h,q,.3,light)
     for(let i=0;i<14;i++)k.box((i-6.5)*.5,3.82,8.72,9,.24,.24,light)
     // Laurel under the capital of the foot.
     for(let i=0;i<9;i++)k.ball((i-4)*.62,10,3.32,.24,.2,.12,shade)
   })
   // ---- the lions: long blocks to the corners, each looks outwards from the column
   for(let i=0;i<4;i++)k.at(0,0,0,45+90*i,()=>k.at(0,0,10.1,0,()=>{
     k.box(0,0,F-1,F+2.4,2.9,7,stone);k.box(0,0,F+2.4,F+2.8,3.3,7.4,light);if(near)k.box(0,0,F,F+.5,3.3,7.4,light)
     const y=F+2.8
     k.ball(0,y+1.15,-.9,.95,1.05,2.35,bronze);k.ball(0,y+2.55,1.5,.82,.95,.9,bronze)
     if(!near)return
     // A long back, haunches, a deep chest with its mane, the head high and quiet.
     k.box(0,.3,y,y+.24,2.5,6.2,bronze);k.ball(0,y+1.5,.7,1,1.45,1.35,bronze);k.ball(0,y+2.35,1,1.12,1.25,1.05,bronze)
     for(let j=0;j<9;j++){const a=(j-4)*.5;k.ball(1.02*sin(a),y+2.45+.75*cos(a),1.42,.36,.42,.4,dark)}for(let j=0;j<7;j++)k.ball((j-3)*.28,y+1.35-.07*Math.abs(j-3),1.7,.24,.62,.3,dark)
     k.ball(0,y+2.42,2.2,.46,.42,.5,bronze);k.ball(0,y+2.9,1.98,.58,.36,.42,bronze);k.box(0,2.62,y+2.5,y+2.66,.34,.16,dark)
     for(const s of [-1,1]){
       k.ball(s*.27,y+2.84,2.34,.1,.08,.08,dark);k.ball(s*.62,y+3.3,1.3,.2,.24,.14,bronze)
       k.ball(s*.82,y+.95,-2,.5,.98,1.05,bronze);k.limb([s*.98,y+.36,-2.2],[s*1.02,y+.34,-.7],.3,bronze);k.ball(s*1.02,y+.32,-.5,.33,.3,.46,bronze)
       k.limb([s*.78,y+1.3,.9],[s*.82,y+.44,1.5],.4,bronze);k.limb([s*.82,y+.4,1.3],[s*.84,y+.38,3],.32,bronze);k.ball(s*.84,y+.36,3.15,.38,.32,.5,bronze);for(const e of [-.18,0,.18])k.ball(s*.84+e,y+.28,3.56,.09,.18,.14,dark)
     }
     k.limb([.5,y+.8,-3],[1.25,y+.3,-2.6],.13,bronze);k.limb([1.25,y+.3,-2.6],[1.4,y+.28,-1.4],.11,bronze)
   }))
   // ---- the column: 24 flutes, leaves of bronze cast from old guns
   const low=11,cap=40.9
   k.cyl(0,0,low,low+.5,2.3,light);k.cyl(0,0,low+.5,low+1.1,2.05,stone);k.cyl(0,0,low+1.1,low+1.5,2.12,light);k.cyl(0,0,low+1.5,cap,1.62,stone,{top:1.42})
   if(near)k.ring(24,0,()=>k.bar([0,low+1.6,1.6],[0,cap-.3,1.4],.11,light,{top:.1}))
   k.cyl(0,0,cap-.1,cap+.2,1.58,bronze);k.cyl(0,0,cap+.2,cap+2.5,1.36,bronze,{top:1.7})
   if(near)for(const [m,y,h,o] of [[8,cap+.2,1,0],[8,cap+.9,1.1,22.5]])k.ring(m,1.5,()=>{k.ball(0,y+h*.5,.08,.42,h*.55,.16,bronze);k.ball(0,y+h,.3,.3,.18,.24,bronze)},{from:o,to:o+360})
   if(near)for(let i=0;i<4;i++)k.at(0,0,0,45+90*i,()=>{k.ball(0,cap+2.2,2.1,.34,.34,.34,bronze);k.limb([0,cap+1.2,1.5],[0,cap+2.1,2],.14,bronze)})
   k.box(0,0,cap+2.5,cap+2.9,3.7,3.7,bronze);k.box(0,0,cap+2.9,cap+3.2,3.2,3.2,light);k.cyl(0,0,cap+3.2,cap+4.7,1.25,stone);k.cyl(0,0,cap+4.7,46.1,1.45,light,{top:1.1})
   // ---- the admiral, 5.5 m with his hat, a coil of rope at his back
   const y=46.1,body='limestone #bfb5a2',edge='limestone #cfc5b1'
   for(const s of [-1,1]){k.limb([s*.3,y+.25,.05],[s*.34,y+2.5,0],.27,body,{top:.36});k.ball(s*.3,y+.16,.24,.24,.17,.44,body)}
   k.ball(0,y+3.2,0,.74,1.15,.5,body);k.ball(0,y+4.72,.05,.34,.42,.38,body);k.cyl(0,0,y+4.1,y+4.5,.24,body)
   k.ball(0,y+5.14,.02,.84,.24,.3,edge);k.ball(0,y+5.28,.02,.42,.22,.24,edge)
   if(near){
     k.ball(0,y+3.75,0,.86,.42,.46,body);for(const s of [-1,1]){k.ball(s*.8,y+4,0,.26,.16,.3,edge);k.beam([s*.44,y+1.3,-.34],[s*.4,y+3.1,-.3],.62,body,.16)}
     // His left hand on the sword, the right sleeve empty and pinned to the coat.
     k.limb([-.82,y+3.9,0],[-1,y+2.9,.1],.2,body);k.limb([-1,y+2.9,.1],[-.72,y+2.2,.5],.17,body);k.bar([-.72,y+2.3,.52],[-.86,y+.1,.62],.06,edge)
     k.limb([.82,y+3.9,0],[.92,y+3,.12],.2,body);k.limb([.92,y+3,.12],[.2,y+3.05,.52],.15,body)
     k.cyl(0,-.62,y,y+1.3,.46,body);for(let i=0;i<4;i++)k.cyl(0,-.62,y+.1+i*.32,y+.24+i*.32,.54,edge);for(let i=0;i<4;i++)k.ball(0,y+2.7+i*.36,.5,.06,.06,.06,edge)
   }
 }
}
