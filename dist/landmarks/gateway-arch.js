// The Gateway Arch. A weighted catenary of stainless steel: a triangle of 54 feet at the foot
// and 17 at the crown, one edge of which points inwards.
const steel=['stainless-steel #c4c9cb','stainless-steel #cbd0d1'],stone='concrete-cast #b3aea3',dark='glass-tinted #20252a'
const F=.3048,C=68.7672,L=299.2239,top=625.0925,A=1262.6651,B=125.1406
// The place of the middle of a section: t from -1 to 1 from foot to foot, and its triangle.
function section(t){
 const x=L*t,y=top-C*(Math.cosh(3.0022*x/L)-1),area=A-(A-B)*y/top,side=Math.sqrt(area*4/Math.sqrt(3)),high=side*Math.sqrt(3)/2
 // The normal of the curve, outwards.
 const d=-C*3.0022/L*Math.sinh(3.0022*x/L),n=Math.hypot(d,1),N=[-d/n,1/n],p=(o,v)=>[(x+N[0]*o)*F,(y+N[1]*o)*F,v*F]
 return [p(high/3,-side/2),p(high/3,side/2),p(-high*2/3,0)]
}
export default {
 id:'gateway-arch',name:'Gateway Arch',words:'st louis arch gateway to the west saarinen',city:'St. Louis',country:'USA',
 at:[38.624626,-90.184964],heading:289,year:1965,foot:{w:194,l:18},sea:142,
 source:'National Park Service, mathematical equation of the arch by Hannskarl Bandel (630 feet high and wide, sections of 54 and 17 feet); HAER MO-314',
 dims:[{what:'height',m:192,along:'y'},{what:'width',m:192,along:'u',from:1,to:20},{what:'side of the triangle at the foot',m:16.46,along:'v',from:.4,to:20}],
 view:{eye:[-60,1.7,300],look:[0,92,0],lens:26,hour:18,near:[-91,1.7,14]},
 build(k){
   const near=k.level>0,n=near?142:8
   // Points at the same distance along the curve.
   const at=i=>{const s=2*i/n-1;return Math.asinh(s*Math.sinh(3.0022))/3.0022}
   for(let i=0;i<n;i++){const a=section(at(i)),b=section(at(i+1));k.loft([a,b],steel[near?i%2:0])}
   if(!near){for(const s of [-1,1])k.box(s*91,0,-.5,.4,34,40,stone);return}
   k.box(0,0,-.5,.25,60,10,stone)
   for(const s of [-1,1]){k.box(s*91,0,-.6,.18,22,24,stone);k.box(s*91,0,-.6,.05,34,40,'granite-grey #9a958b')}
   // 32 small windows in the crown, 16 on each side.
   for(let i=0;i<16;i++)for(const s of [-1,1]){const p=section((i-7.5)*.0105),e=p[s>0?1:0],q=p[2],m=.3,c=e.map((v,j)=>v+(q[j]-v)*m);k.box(c[0],c[2]+s*.03,c[1]-.09,c[1]+.09,.69,.12,dark,{tilt:0})}
   // Seams of the plates near the ground, and the doors.
   k.close(-91,2,8,()=>{for(let i=1;i<9;i++){const a=section(-.998+i*.006),b=section(-.998+i*.006);k.bar(a[0],b[1],.012,'stainless-steel #8f9597');k.bar(a[1],b[2],.012,'stainless-steel #8f9597');for(let j=1;j<12;j++){const p=a[0].map((v,q)=>v+(a[1][q]-v)*j/12),c=section(-.998+(i+1)*.006),P=c[0].map((v,q)=>v+(c[1][q]-v)*j/12);k.bar(p,P,.008,'stainless-steel #8f9597')}}},40)
 }
}
