// The Shanghai World Financial Center. A square prism that two great curves cut to an edge
// along its diagonal, with an opening like that of a bottle opener below the top.
const tints=['glass-tinted #6f8896','glass-tinted #7992a0'],belt='glass-tinted #42525d',steel='aluminium #bfc8cc',dark='glass-tinted #364249'
const top=492,h=29,D=h*Math.SQRT2,y0=36
// Half the thickness across the diagonal at a height. The edge lies along u.
const thick=y=>y<=y0?D:Math.max(5.2,D-(D-5.2)*((y-y0)/(top-y0))**1.18)
// Six corners: the two ends of the diagonal, and four where the curves cut the sides.
const plan=(y,s=1)=>{const t=thick(y)*s,d=D*s;return [[-d,y,0],[-(d-t),y,-t],[d-t,y,-t],[d,y,0],[d-t,y,t],[-(d-t),y,t]]}
export default {
 id:'shanghai-world-financial-center',name:'Shanghai World Financial Center',words:'swfc bottle opener shanghai pudong lujiazui',city:'Shanghai',country:'China',
 at:[31.236577,121.503041],heading:310,year:2008,foot:{w:84,l:84},sea:4,
 source:'Kohn Pedersen Fox and Council on Tall Buildings and Urban Habitat (492 m, square plan of 58 m, 101 storeys, walk at 474 m)',
 dims:[{what:'height',m:492,along:'y'},{what:'diagonal of the square of 58 m',m:82,along:'u',from:40,to:400}],
 view:{eye:[-130,1.7,560],look:[0,240,0],lens:24,hour:9.5,near:[0,1.7,46]},
 build(k){
   const near=k.level>0,n=near?44:3,low=428,sill=434
   for(let i=0;i<n;i++){const y=low*i/n,Y=low*(i+1)/n;k.loft([plan(y),plan(Y)],near?i%11===10?belt:tints[i%2]:tints[0],{cap:i===n-1})}
   // Around the opening: two posts that widen downwards, a bridge over it. It is 50 m wide at the top.
   const gap=y=>17+(y-sill)*.2
   k.loft([plan(low),plan(sill)],belt,{cap:true})
   const m=near?6:1,Y1=474
   for(const s of [-1,1])for(let i=0;i<m;i++){const y=sill+(Y1-sill)*i/m,Y=sill+(Y1-sill)*(i+1)/m,f=q=>{const t=thick(q),g=gap(q);return [[s*g,q,-t],[s*Math.max(g+.5,D-t),q,-t],[s*D,q,0],[s*Math.max(g+.5,D-t),q,t],[s*g,q,t]]};k.loft([f(y),f(Y)],tints[near?i%2:0])}
   k.loft([plan(Y1),plan(top)],tints[1],{cap:true});k.flat(plan(Y1).map(([u,,v])=>[u,v]),([u,v])=>[u,Y1,v],dark)
   if(!near)return
   // Bars: the edges, the floors, and the walk of glass under the top.
   for(let i=0;i<48;i++){const y=top*i/48,Y=top*(i+1)/48,a=plan(y,1.002),b=plan(Y,1.002);for(let j=0;j<6;j++)k.bar(a[j],b[j],j%3?.22:.42,steel)}
   for(let y=8.4;y<low;y+=8.4){const p=plan(y,1.002);for(let j=0;j<6;j++)k.bar(p[j],p[(j+1)%6],.1,steel)}
   for(const y of [Y1,Y1+4.4,top]){const p=plan(y,1.004);for(let j=0;j<6;j++)k.bar(p[j],p[(j+1)%6],.3,steel)}
   for(let i=-7;i<=7;i++)for(const s of [-1,1])k.bar([i*4.4,30,s*(Math.min(thick(30),D-Math.abs(i*4.4))+.05)],[i*4.4,low,s*(Math.min(thick(low),D-Math.abs(i*4.4))+.05)],.001+.07,steel)
   // The foot: a wall of stone with a tall hall towards the avenue.
   for(let t=0;t<4;t++)k.at(0,0,0,45+90*t,()=>{k.box(0,h+.1,0,13,58.6,.5,'granite-grey #8c867c');k.box(0,h+.3,0,9.4,34,.5,dark);for(let i=0;i<=8;i++)k.box((i-4)*4.2,h+.5,0,9.4,.3,.5,steel);k.box(0,h+2.4,9.4,10.2,38,5,steel);k.box(0,h+.6,0,3.2,6,.3,'glass-clear')})
 }
}
