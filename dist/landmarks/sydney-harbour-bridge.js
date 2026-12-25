// The Sydney Harbour Bridge. An arch of 28 fields between two pairs of pylons that carry
// nothing, a deck that hangs from it, and five spans of approach on either side.
const steel='steel-painted #6d7375|697072',dark='steel-painted #575d5f',granite='granite-grey #b3a48c|ab9c85|bbad95',trim='granite-grey #9c8f7a',road='asphalt-worn #555451'
const half=251.5,plane=15,low=u=>12+104*(1-(u/half)**2),high=u=>{const t=Math.abs(u)/half;return 134-58*t**1.75-5*t**8+(t>.8?16*(t-.8)**1.4:0)},deck=u=>59-2.6*(u/half)**2
export default {
 id:'sydney-harbour-bridge',name:'Sydney Harbour Bridge',words:'harbour bridge coathanger sydney',city:'Sydney',country:'Australia',
 at:[-33.852282,151.210676],heading:117.5,year:1932,afloat:true,foot:{w:1150,l:56},sea:0,
 source:'Institution of Engineers Australia and J. J. C. Bradfield (span of 503 m, top of the arch 134 m above the sea, 48.8 m wide, pylons of 89 m, 1,149 m long with its approaches)',
 dims:[{what:'height above the sea',m:134,along:'y'},{what:'length with the approaches',m:1149,along:'u',from:40,to:62},{what:'width of the deck',m:48.8,along:'v',in:{u:[-200,200]},from:56,to:59.5}],
 view:{eye:[330,4,560],look:[20,62,0],lens:28,hour:8.5,near:[-262,60.5,17]},
 build(k){
   const near=k.level>0,n=near?28:6,at=i=>-half+i*2*half/n
   for(const s of [-1,1]){
     const v=s*plane,L=i=>[at(i),low(at(i)),v],H=i=>[at(i),high(at(i)),v]
     for(let i=0;i<n;i++){
       k.beam(L(i),L(i+1),near?2.6:4,steel,near?1.5:3);k.beam(H(i),H(i+1),near?1.9:3,steel,near?1.3:2.4)
       // The diagonals of a Pratt truss fall towards the middle.
       if(i<n/2)k.beam(H(i),L(i+1),near?1:2.2,steel,1);else k.beam(L(i),H(i+1),near?1:2.2,steel,1)
     }
     for(let i=0;i<=n;i++){
       const u=at(i);if(!near)continue
       k.beam(L(i),H(i),1,steel,1.5)
       // Hangers where the arch is above the road, posts where it is below.
       if(i&&i<n){const y=low(u),d=deck(u)-2;if(Math.abs(y-d)>1.5)k.beam([u,Math.min(y,d),v],[u,Math.max(y,d),v],y>d?.8:1.3,steel,y>d?.8:1.3)}
       k.close(u,60,v,()=>{for(let j=0;j<40;j++)for(const m of [-1,1])k.ball(u+m*.35,deck(u)+.2+j*.35,v+s*-.78,.035,.035,.035,dark)},14)
     }
   }
   // Between the two trusses: struts and crosses of wind bracing.
   if(near)for(let i=0;i<n;i++)for(const f of [low,high]){
     const a=at(i),b=at(i+1);if(f===low&&Math.abs(f(a)-57)<6&&Math.abs(f(b)-57)<6)continue
     k.beam([a,f(a),-plane],[b,f(b),plane],.7,steel,.6);k.beam([b,f(b),-plane],[a,f(a),plane],.7,steel,.6);k.beam([a,f(a),-plane],[a,f(a),plane],.9,steel,.9)
   }
   // Deck, footpaths, fence, rails of the trains.
   const cuts=near?Array.from({length:29},(_,i)=>at(i)):[-half,0,half]
   for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],y=deck(a),Y=deck(b)
     k.beam([a,y-.6,0],[b,Y-.6,0],near?47:48.8,near?road:steel,1.2);if(!near)continue
     k.box(a,0,y-3.4,y-1,1.2,46,steel)
     for(const s of [-1,1]){k.beam([a,y-1,s*23.9],[b,Y-1,s*23.9],.9,steel,2);k.beam([a,y+.3,s*22.6],[b,Y+.3,s*22.6],3,'concrete-cast #a7a39b',.2);k.beam([a,y+1.6,s*24.2],[b,Y+1.6,s*24.2],.05,dark,1.9);k.beam([a,y-2.4,s*plane],[b,Y-2.4,s*plane],.8,steel,1.4)}}
   k.mirror(()=>{
     // The approach: girders on pairs of piers of granite.
     const l=(574.5-half-26)/5
     k.box((574.5+half)/2,0,55,56.4,574.5-half,48.8,near?road:steel)
     for(let i=0;i<5;i++){const a=half+26+i*l,b=a+l,m=(a+b)/2
       if(near)for(const s of [-1,1]){k.beam([a,46,s*plane],[b,46,s*plane],1,steel,1);k.beam([a,54.4,s*plane],[b,54.4,s*plane],1,steel,1);k.lattice([a,46,s*plane],[b,46,s*plane],[a,54.4,s*plane],[b,54.4,s*plane],6,.34,steel,'z');for(let j=0;j<=6;j++)k.box(a+(b-a)*j/6,s*plane,46,54.4,.5,.5,steel);k.box(m,s*24.2,56.4,58.2,l,.08,dark)}
       else if(!i)k.box((574.5+half+26)/2,0,46,55,574.5-half-26,30,steel)
       if(i<4&&!near)k.box(b,0,0,44.6,6,38,granite);if(i<4&&near)for(const s of [-1,1]){k.box(b,s*plane,0,44.6,near?4.6:6,8.4,granite);if(near){k.box(b,s*plane,0,16,6.4,10,granite);k.box(b,s*plane,44,45.6,6,9.6,trim)}}}
     // Abutment tower with its two pylons.
     k.box(half+13,0,0,52,26,49,granite)
     for(const s of [-1,1])k.at(half+13,0,s*21,0,()=>{
       k.box(0,0,0,56,20,12.8,granite);k.box(0,0,56,80,near?16.4:17,10.4,granite)
       if(!near){k.box(0,0,80,89,14,9,granite);return}
       k.box(0,0,55,57.4,21.6,14.2,trim)
       // The shaft tapers in steps, with ribs, a cornice and a small attic.
       for(const [w,d,h] of [[14.6,11.2,79],[12,11.9,77.4],[17.2,8,79],[17.9,5.6,77.4]])k.box(0,0,57,h,w,d,granite)
       k.box(0,0,80,82,18.8,12.6,trim);k.box(0,0,82,86.6,15,9.4,granite);k.box(0,0,86.6,87.6,15.8,10.2,trim);k.box(0,0,87.6,89,13,7.8,granite)
       for(const [t,L,w] of [[0,5.97,3.2],[180,5.97,3.2],[90,8.97,1.9],[270,8.97,1.9]])k.at(0,0,0,t,()=>{k.box(0,L,60,73.4,w,.2,'glass-tinted #2b2a27');for(const m of [-1,1])k.box(m*w*.18,L+.1,60,73.4,.35,.3,granite);k.box(0,L+.1,73.4,74.6,w+1.4,.6,trim)})
       for(let y=6;y<55;y+=3.2)k.box(0,0,y,y+.14,20.06,12.86,trim)
       // The arch of the foot, dark, over the quay.
       k.at(0,0,s>0?6.45:-6.45,s>0?0:180,()=>k.filled(0,0,0,26,7,'granite-grey #4c463c',{deep:.12}))
     })
   })
 }
}
