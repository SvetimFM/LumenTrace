// The Bank of China Tower. A square cut by its diagonals into four shafts of three sides that
// end one after the other under slanting roofs of glass, with a frame of white crosses.
const tints=['glass-tinted #5d7382','glass-tinted #687f8e'],white='aluminium #dfe2e2',roof='glass-tinted #7b93a1',stone='granite-grey #9a958b',dark='glass-tinted #2f3b44',mast='steel-painted #dcdfdf'
const h=25.4,M=52,y0=17
export default {
 id:'bank-of-china-tower',name:'Bank of China Tower',words:'hong kong bank of china pei triangles central',city:'Hong Kong',country:'China',
 at:[22.279268,114.161569],heading:15.8,year:1990,foot:{w:54,l:54},sea:14,
 source:'I. M. Pei & Partners and Council on Tall Buildings and Urban Habitat (367.4 m with the masts, 315 m to the roof, square of 52 m, 72 storeys, crosses 13 storeys high)',
 dims:[{what:'height with the masts',m:367.4,along:'y'},{what:'width',m:52,along:'u',from:20,to:80},{what:'depth',m:52,along:'v',from:20,to:80}],
 view:{eye:[-120,1.7,420],look:[0,170,0],lens:24,hour:15,near:[0,1.7,40]},
 build(k){
   const near=k.level>0,R=near?.75:1
   // Every shaft stands on one side of the square: its turn, the height of its wall, of its point in the middle.
   const shafts=[[0,121,147],[90,173,199],[270,225,251],[180,289,315]]
   for(const [turn,H,P] of shafts)k.at(0,0,0,turn,()=>{
     const a=[-h,0,h],b=[h,0,h],up=(p,y)=>[p[0],y,p[2]],c=[0,0,0]
     k.quad(up(a,y0),up(b,y0),up(b,H),up(a,H),tints[0])
     k.quad(up(b,y0),up(c,y0),up(c,P),up(b,H),tints[1]);k.quad(up(c,y0),up(a,y0),up(a,H),up(c,P),tints[1])
     k.tri(up(a,H),up(b,H),up(c,P),roof)
     for(const [p,q] of [[up(a,H),up(b,H)],[up(a,H),up(c,P)],[up(b,H),up(c,P)],[up(a,0),up(a,H)],[up(b,0),up(b,H)],[up(c,Math.min(P,121)),up(c,P)]])k.bar(p,q,R,white)
     // The crosses: one for every 13 storeys, 52 m high.
     for(let y=y0;y<H-1;y+=M){const Y=Math.min(H,y+M),f=(Y-y)/M,o=h+.12;if(!near&&f<1)continue;k.bar([-h,y,o],[-h+2*h*f,Y,o],R*.9,white);k.bar([h,y,o],[h-2*h*f,Y,o],R*.9,white)}
     if(!near)return
     for(let y=y0+4;y<H;y+=4)k.box(0,h+.04,y,y+.22,2*h-.6,.16,'aluminium #7e8d97')
     for(let i=1;i<16;i++)k.box(-h+i*h/8,h+.04,y0,H,i%4?.1:.22,.2,'aluminium #8b99a2')
     for(let i=1;i<6;i++){const t=i/6,q=p=>[p[0]*(1-t),H+(P-H)*t+.05,h*(1-t)];k.bar(q(a),q(b),.12,white)}
     // The foot is of granite, set with squares, an arched hall in the middle of the front.
     k.box(0,h-.3,0,y0,M+.6,1.2,stone);k.box(0,h+.35,y0-1.4,y0,M+1,.7,'granite-grey #aaa59a')
     for(let i=0;i<6;i++)for(let j=0;j<2;j++)if(i<2||i>3)k.box((i-2.5)*8,h+.32,3+j*6.6,7.6+j*6.6,4.6,.12,dark)
     for(let i=1;i<4;i++)k.box(0,h+.32,i*4,i*4+.1,M+.5,.06,'granite-grey #726d64')
     k.arch(0,h+.7,0,5,11,16,12,1.4,stone,{kind:'round'});k.box(0,h+.3,0,10.8,11.8,.1,dark);k.box(0,h+.36,0,2.8,4,.1,'glass-clear')
   })
   // The two masts on the highest shaft.
   for(const s of [-1,1]){k.cyl(s*5,-12,near?296:300,340,near?.9:1.2,mast);k.cyl(s*5,-12,340,367.4,near?.5:.9,mast);if(near){k.cyl(s*5,-12,339.6,340.6,1.2,mast);k.cyl(s*5,-12,322,322.6,1.2,mast)}}
   if(near)k.box(0,0,-.2,.25,54,54,stone)
 }
}
