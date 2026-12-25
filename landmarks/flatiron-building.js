// The Flatiron Building. A triangle between Fifth Avenue and Broadway, built like a column: a
// base of limestone, a shaft of pale terracotta with soft bays, a capital of arches and a cornice.
const lime='limestone #cbbfa8',clay='terracotta #cdbfa6|c8b99f|d2c5ad',carved='terracotta #d6c9b0|cfc1a7',shade='terracotta #a8977c',dark='glass-tinted #262a2d',iron='copper-patina #6f8478'
// The plan: the prow in the north, then the corners on 22nd Street. u right, v ahead (north).
const prow=[[-1.6,31.4],[1.6,31.4]],plan=[[3.1,29.6],[13.7,-28.7],[-12.6,-23],[-3.1,29.6]]
export default {
 id:'flatiron-building',name:'Flatiron Building',words:'flatiron fuller building fifth avenue broadway new york',city:'New York',country:'USA',
 at:[40.741038,-73.989641],heading:17.7,year:1902,foot:{p:[[-1.8,32],[1.8,32],[3.6,29.8],[14.4,-29.9],[-13.6,-24],[-3.6,29.8]]},sea:12,
 source:'Landmarks Preservation Commission, LP-0219, 1966, and Historic American Buildings Survey (285 feet to the roof, 22 storeys, 87 feet on 22nd Street, prow of 6 feet)',
 dims:[{what:'height',m:86.9,along:'y'},{what:'width with its trim (OpenStreetMap)',m:28.3,along:'u',from:22,to:60}],
 view:{eye:[9,1.7,140],look:[0,40,0],lens:24,hour:17,near:[1.5,1.7,35]},
 build(k){
   const near=k.level>0,out=[[1.55,31.45],...plan,[-1.55,31.45]],grow=(d)=>{const c=[.1,-3];return [[1.9+d*.55,29.4+d*1.1],[13.4+d,-28.6-d*1.2],[-12.4-d*1.2,-23-d],[-1.9-d*.55,29.4+d*1.1]]}
   const slab=(d,y0,y1,look)=>{k.prism(grow(d),y0,y1,look);k.cyl(0,29.4,y0,y1,1.95+d,look)}
   if(!near){slab(0,0,86.9,clay);slab(1.3,81,84,shade);slab(.3,0,15.6,lime);return}
   slab(-.6,0,86,dark);slab(1.4,82.2,83.4,carved);slab(1.9,83.4,84.2,shade);slab(.3,84.2,86.4,carved);slab(.5,86.4,86.9,carved)
   for(const [d,y0,y1] of [[.45,4.7,5.6],[.5,13.8,15.4],[.35,23.4,24],[.5,64.8,66],[.35,69.6,70.2],[.55,79.4,80.4],[.95,80.4,82.2]])slab(d,y0,y1,y0<16?lime:carved)
   // One front: piers between windows for 21 storeys. n bays, from corner to corner of the plan.
   const front=([a,b],[c,d],n,bays)=>{
     const turn=Math.atan2(-(d-b),c-a)*180/Math.PI,l=Math.hypot(c-a,d-b)
     k.at((a+c)/2,0,(b+d)/2,turn,()=>{
       const w=l/n
       for(let i=0;i<=n;i++){const e=i===0||i===n,u=(i-n/2)*w;k.box(u,-.2,15.4,79.4,e?1.9:1.25,.9,clay);k.box(u,-.1,0,13.8,e?2:1.5,1,lime)}
       for(let f=0;f<21;f++){
         const y=f<3?[5.6,9.7,15.4][f]:19.4+(f-3)*3.52,h=f<2?4.1:f===2?4:3.52
         if(y>79)continue
         // A sill and a lintel of clay across all windows of a storey.
         k.box(0,-.3,y-.1,y+.95,l-.4,.72,f<2?lime:f%2?carved:clay);k.box(0,-.22,y+.85,y+1.05,l,.86,f<2?lime:shade)
         if(f>1)k.box(0,-.26,y+h-.45,y+h-.05,l,.74,clay)
       }
       for(let i=0;i<n;i++)k.box((i+.5-n/2)*w,-.32,15.4,79.4,.18,.5,iron)
       // Three soft bays of eight storeys on each long side.
       for(let j=0;j<bays;j++){const u=((j+.5)/bays-.5)*l*.86,W=w*1.75;k.box(u,.05,28.6,57,W,.5,clay);k.box(u,.3,28.6,57,W*.55,.5,clay);for(let f=0;f<8;f++){const y=29.2+f*3.52;for(const s of [-1,0,1]){k.box(u+s*W*.31,s?.32:.57,y+.7,y+2.7,W*.2,.1,dark)}k.box(u,.4,y+2.9,y+3.15,W+.1,.5,carved)}k.box(u,.3,57,57.7,W+.3,1,carved);k.box(u,.3,27.9,28.6,W+.2,.9,carved)}
       // The capital: arches two storeys high under the cornice, and lions' heads.
       for(let i=0;i<n;i++){const u=(i+.5-n/2)*w;k.arch(u,.42,70.2,76.6,79.4,w+.02,w*.62,.5,carved,{n:4});k.box(u,.62,78.2,79.5,.7,.3,shade)}
       const m=Math.round(l/1.25);for(let i=0;i<m;i++)k.box((i+.5-m/2)*l/m,1.15,81.3,82.2,.42,1.1,carved)
       const q=Math.round(l/.9);for(let i=0;i<q;i++)k.box((i+.5-q/2)*l/q,.32,84.6,86.4,.3,.25,shade)
       // Shops.
       for(let i=0;i<n;i++){const u=(i+.5-n/2)*w;k.box(u,-.42,.5,3.7,w-1.5,.1,'glass-tinted #3a4448');k.box(u,-.3,3.7,4.7,w-1.4,.4,iron);k.box(u,-.35,0,.5,w-1.5,.5,'granite-grey #6f6a62');k.box(u,-.34,.5,3.7,.1,.2,iron)}
       k.close(0,3,0,()=>{for(let i=0;i<=n;i++)for(let y=.9;y<13.6;y+=.92)k.box((i-n/2)*w,.41,y,y+.05,1.52,.02,'limestone #8f836e')},40)
     })
   }
   front([13.4,-28.6],[1.9,29.2],18,3);front([-1.9,29.2],[-12.4,-23],17,3);front([-12.4,-23],[13.4,-28.6],8,1)
   // The round prow, six feet wide, with one window on each storey.
   k.cyl(0,29.4,0,80,1.75,clay);for(let f=0;f<21;f++){const y=f<3?[5.6,9.7,15.4][f]:19.4+(f-3)*3.52;if(y<79){k.box(0,31.12,y+1.1,y+3,1.1,.12,dark);k.cyl(0,29.4,y-.1,y+.95,1.95,f<2?lime:carved)}}
   // The glass house of one storey before the prow, the cowcatcher, and two figures on the roof.
   k.box(0,31.6,0,3.6,3.2,1.5,'glass-tinted #46525a');k.box(0,31.6,3.6,4.3,3.7,1.9,iron);for(const s of [-1,1])k.box(s*1.6,31.6,0,3.6,.16,1.6,iron)
   k.flat(grow(-.5),([u,v])=>[u,86.42,v],'roof-gravel #8f8a80')
 }
}
