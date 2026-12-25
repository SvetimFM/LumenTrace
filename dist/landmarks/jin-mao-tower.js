// The Jin Mao Tower. A pagoda of steel and glass: thirteen steps that grow shorter as they
// rise, each with a flared rim, corners cut into notches, and a crown like a lotus bud.
const glass=['glass-tinted #6f7c80','glass-tinted #7a878a'],steel='aluminium #c3c3bb',fin='aluminium #d2d1c8',dark='glass-tinted #3e484c',stone='granite-grey #8d867a'
const top=370,steps=[0,56,106,149,186,218,246,271,293,312,328,342,355,366]
// Half the width of a step. The middle is wide, the notched corners stay behind it.
const half=i=>26.5-[0,.5,1.1,1.8,2.6,3.5,4.6,5.8,7.2,8.8,10.8,13.2,16.2][i]
export default {
 id:'jin-mao-tower',name:'Jin Mao Tower',words:'jin mao tower shanghai pudong lujiazui pagoda grand hyatt',city:'Shanghai',country:'China',
 at:[31.237250,121.501420],heading:270,year:1999,foot:{w:58,l:58},sea:4,
 source:'Skidmore, Owings & Merrill and Council on Tall Buildings and Urban Habitat (420.5 m, 88 storeys, about 53 m a side at the foot)',
 dims:[{what:'height',m:420.5,along:'y'},{what:'width of the lower storeys',m:53,along:'u',from:20,to:50}],
 view:{eye:[-110,1.7,480],look:[0,205,0],lens:24,hour:9.5,near:[0,1.7,40]},
 build(k){
   const near=k.level>0
   // A square with corners cut twice is five boxes through one another.
   const slab=(w,y,Y,look)=>{for(const [p,q] of [[.5*w,w],[.72*w,w-.8],[.86*w,.86*w]]){k.box(0,0,y,Y,2*p,2*q,look);if(p<q)k.box(0,0,y,Y-.01,2*q,2*p,look)}}
   for(let i=0;i<13;i++){
     const y=steps[i],Y=steps[i+1],w=half(i)
     if(!near){if(i%2===0)k.box(0,0,y,steps[Math.min(13,i+2)],w*2,w*2,glass[0]);continue}
     slab(w-.3,y,Y-2.4,glass[i%2])
     // The rim leans out like the eaves of a pagoda.
     for(const [h,s] of [[2.4,1],[1.5,1.022],[.7,1.045]])slab(w*s,Y-h,Y-h+.8,steel)
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{
       const n=Math.max(2,Math.round(w/3));for(let j=-n;j<=n;j++){const u=j*w*.5/n;k.box(u,w-.15,y,Y-2.4,j%n===0||j===0?.5:.2,.5,fin)}
       for(const s of [-1,1]){k.box(s*w*.61,w-.9,y,Y-2.4,.22,.4,fin);k.box(s*w*.72,w-.85,y,Y-1,.4,.5,fin);k.box(s*w*.86,w*.86,y,Y-1,.45,.45,fin)}
       const m=Math.max(1,Math.round((Y-y)/8));for(let j=1;j<m;j++)k.box(0,w-.12,y+(Y-2.4-y)*j/m,y+(Y-2.4-y)*j/m+.35,w,.36,steel)})
   }
   // The crown: four rings of leaves that open, and the needle.
   if(near)for(const [y,h,r,n] of [[366,9,8.6,12],[373,10,6.6,12],[381,11,4.6,8],[390,10,2.8,8]]){k.cone(0,0,y,y+h,r*.86,dark,{top:r*.6,turn:0});k.ring(n,0,()=>{k.tri([-r*.27,y,r*.86],[r*.27,y,r*.86],[0,y+h+1.4,r*1.16],steel);k.bar([0,y,r*.88],[0,y+h+1.4,r*1.16],.16,fin)})}
   else k.cone(0,0,366,392,9,steel,{top:3})
   k.cone(0,0,398,top+44,1.5,steel,{top:.6});k.cyl(0,0,400,420.5,.4,fin);if(!near){k.box(0,0,0,10,16,63,glass[1]);k.box(0,0,0,9.9,63,16,glass[1]);return}
   for(const y of [402,407,412])k.ball(0,y,0,1.3-(y-402)*.05,.7,1.3-(y-402)*.05,fin)
   // The foot in stone, with an entrance under a roof of glass on each side.
   for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>{k.box(0,26.6,0,4.2,20,.6,stone);k.box(0,27,0,9.5,13,.7,dark);k.box(0,29,9.5,10.2,16,5.4,steel);for(const u of [-6.6,-2.2,2.2,6.6])k.box(u,27.4,0,9.5,.4,.5,fin);for(const s of [-1,1])k.cyl(s*7,31,0,9.5,.35,steel);k.box(0,27.42,0,3.2,4,.2,'glass-clear')});k.box(0,0,-.2,.2,57,57,stone)
 }
}
