// A still life in a moving city. All elements are editable street props.
import {frameBasis,place} from './stage.js?v=a2675409e454';
export function afterRain(s){
 if(s.key!=='tokyo')return s;
 Object.assign(s,{preset:'after-rain',lens:52,stop:2.4,blades:8,focus:1.24,pitch:.024,shutter:1/160,
   time:3.64,ev:-.06,rain:.95,neon:1.17,fill:.76,objects:[]});
 const [f,r,u]=frameBasis(s);
 function put(material,x,y,d,radius,gel=0,energy=0){
   const o=place(s,1200,630,600,315,null,material);
   [o.x,o.y,o.z]=s.target.map((a,j)=>a+d*(f[j]+x*r[j]+y*u[j]));
   Object.assign(o,{gel,energy,r:radius})
 }
 put('Crystal',-.035,.012,1.42,.184);
 put('Chrome',.132,-.055,1.83,.062);
 put('Crystal',.215,.104,2.45,.055);
 put('Crystal',-.225,-.065,1.61,.046);
 put('Chrome',-.16,.126,1.96,.043);
 put('Crystal',-.19,.082,1.47,.015);
 put('Crystal',.104,.089,1.53,.022);
 put('Light',-.305,.062,1.36,.038,4,4.5);
 put('Light',.273,-.047,1.37,.048,5,4.6);
 put('Light',.138,.137,2.9,.024,2,3);
 return s
}
