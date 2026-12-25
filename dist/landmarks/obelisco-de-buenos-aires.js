// The Obelisk of Buenos Aires: a plain white needle on the widest avenue, with a small room and
// four windows under its point.
const white='concrete-cast #e9e6df|e4e1da',plain='concrete-cast #e9e6df',line='concrete-cast #cfcbc3',dark='glass-tinted #2b3036',floor='granite-grey #aaa69d',letters='bronze #7b776d'
const mix=(a,b,t)=>a+(b-a)*t
export default {
 id:'obelisco-de-buenos-aires',name:'Obelisco de Buenos Aires',words:'obelisco buenos aires obelisk avenida 9 de julio corrientes plaza de la republica argentina',city:'Buenos Aires',country:'Argentina',
 at:[-34.603709,-58.38163],heading:179.5,year:1936,foot:{w:11,l:11},sea:20,
 source:'Wikipedia, Obelisco de Buenos Aires (67.5 m high, 63 m to the start of the point, 3.5 m wide there, four windows); OpenStreetMap (place, direction, 7.3 by 6.9 m at the foot)',
 dims:[{what:'height',m:67.5,along:'y'},{what:'width at the foot, above the plinth',m:7.3,along:'u',from:1.3,to:1.5},{what:'width where the point begins',m:3.5,along:'u',from:62.9,to:63}],
 view:{eye:[24,1.7,74],look:[0,30,0],lens:28,hour:15,near:[7,1.7,14]},
 build(k){
   const near=k.level>0,a=[3.65,3.45],b=[1.75,1.75],h=63
   k.box(0,0,0,near?.35:1.2,10.4,10,near?floor:plain)
   if(near){k.box(0,0,.35,.7,9.4,9,floor);k.box(0,0,.7,1.25,7.9,7.5,plain)}
   const y=near?[.9,9,18,27,36,45,54,63]:[.9,63]
   for(let i=0;i<4;i++)k.at(0,0,0,i*90,()=>{
     const s=i%2,w=t=>mix(a[s],b[s],t),d=t=>mix(a[1-s],b[1-s],t)
     for(let j=1;j<y.length;j++){const p=y[j-1]/h,q=y[j]/h;k.quad([-w(p),y[j-1],d(p)],[w(p),y[j-1],d(p)],[w(q),y[j],d(q)],[-w(q),y[j],d(q)],near?white:plain);if(near&&j<y.length-1)k.beam([-w(q),y[j],d(q)],[w(q),y[j],d(q)],.07,line,.05)}
     k.tri([-b[s],h,b[1-s]],[b[s],h,b[1-s]],[0,near?66.7:67.5,0],near?white:plain)
     if(!near)return
     k.box(0,b[1-s]-.16,63.5,65,.75,.5,dark);k.box(0,b[1-s]-.12,65,65.15,1.05,.55,line);k.box(0,b[1-s]-.05,63.3,63.5,1,.4,line)
     // Words cut into each side tell of the foundings of the city and of the flag.
     const o=t=>d(t/h)+.02;for(let r=0;r<(i?5:6);r++)k.word(0,7.4-r*.72,o(7.4-r*.72),i?3.6-(r%2)*.9:4.2-(r%3)*.7,.34,.04,['PRIMERA FUNDACION','POR PEDRO DE MENDOZA','EN EL DIA III','DE FEBRERO','DE MDXXXVI','BUENOS AIRES'][(r+i)%6],letters)
     if(i===2)k.box(0,o(2.2),.9,3.2,1.1,.12,'steel-painted #6d6f6c')
   })
   if(near){k.cyl(0,0,66.4,67,.14,line);k.limb([0,66.6,0],[0,67.5,0],.05,line);for(const s of [-1,1])for(let i=0;i<5;i++)k.cyl(s*5.6,(i-2)*2.6,0,.9,.09,'cast-iron #3b3d3d')}
 }
}
